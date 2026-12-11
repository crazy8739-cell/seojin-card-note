#!/usr/bin/env python3
"""
pokemon_cards.js 하이브리드 등급 재분류기 (원본 Rarity + 실제 시세 USD)
- 대상: 현재 폴더의 pokemon_cards.js (자동 백업: pokemon_cards.backup.js)
- 처리 범위:
  1) PokemonTCG.io (18,700+장): 세트 단위 일괄 조회로 공식 rarity + tcgplayer/cardmarket 시세 수집
  2) TCGdex (1,400+장): 병렬 조회로 공식 rarity(포켓몬 카드 포켓 Crown/Star/Diamond 포함) 수집
  3) Scrydex / 특수 기념 카드 (me55 RGB 뮤 등): 특수 코드·이름·세트 규칙 적용
- 특징:
  - card_meta_cache.json에 조회 결과를 캐시하므로 중간에 멈춰도 이어서 실행 가능
  - RR 이상 카드에는 실제 환산 시세(priceKrw, priceSource: "live")를 함께 저장
"""

import concurrent.futures
import json
import os
import re
import shutil
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CARDS_JS_PATH = os.path.join(BASE_DIR, "pokemon_cards.js")
BACKUP_JS_PATH = os.path.join(BASE_DIR, "pokemon_cards.backup.js")
CACHE_PATH = os.path.join(BASE_DIR, "card_meta_cache.json")

USD_TO_KRW = 1400
EUR_TO_USD = 1.09
TIERS = ["C", "U", "R", "RR", "AR", "SR", "SAR", "UR"]
TIER_RANK = {t: i for i, t in enumerate(TIERS)}
HIGH_VALUE_TIERS = {"RR", "AR", "SR", "SAR", "UR"}

# 명확히 알고 있는 초희귀 특수 카드 수동 지정 (ID 기준)
EXPLICIT_ID_OVERRIDES = {
    "me55-R": "UR",  # 30th Celebration RGB Mew (Red)
    "me55-G": "UR",  # 30th Celebration RGB Mew (Green)
    "me55-B": "UR",  # 30th Celebration RGB Mew (Blue)
}


def load_cache():
    if os.path.exists(CACHE_PATH):
        try:
            with open(CACHE_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {"ptcg_sets": {}, "tcgdex": {}}


def save_cache(cache):
    tmp = CACHE_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(cache, f, ensure_ascii=False)
    os.replace(tmp, CACHE_PATH)


def http_get_json(url, headers=None, timeout=20, retries=3):
    hdrs = {"User-Agent": "SeojinPokemonReclassifier/1.0"}
    if headers:
        hdrs.update(headers)
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=hdrs)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                time.sleep(1.5 * (attempt + 1))
                continue
            return None
        except Exception:
            if attempt < retries - 1:
                time.sleep(1.2 * (attempt + 1))
                continue
            return None
    return None


def extract_usd_price(card_obj):
    tcg = (card_obj.get("tcgplayer") or {}).get("prices") or {}
    rarity_l = str(card_obj.get("rarity") or "").lower()
    if rarity_l in ("common", "uncommon"):
        key_order = ("normal", "unlimited", "holofoil", "reverseHolofoil")
    else:
        key_order = ("holofoil", "normal", "reverseHolofoil", "unlimitedHolofoil", "1stEditionHolofoil")
    for key in key_order:
        p = tcg.get(key)
        if isinstance(p, dict):
            val = p.get("market") or p.get("mid") or p.get("low")
            if isinstance(val, (int, float)) and val > 0:
                return float(val)
    for p in tcg.values():
        if isinstance(p, dict):
            val = p.get("market") or p.get("mid") or p.get("low")
            if isinstance(val, (int, float)) and val > 0:
                return float(val)

    cm = (card_obj.get("cardmarket") or {}).get("prices") or {}
    eur = cm.get("averageSellPrice") or cm.get("trendPrice") or cm.get("avg30")
    if isinstance(eur, (int, float)) and eur > 0:
        return round(float(eur) * EUR_TO_USD, 2)
    return 0.0


def fetch_ptcg_set(set_id, api_key=""):
    headers = {"X-Api-Key": api_key} if api_key else {}
    out = {}
    page = 1
    while True:
        q = urllib.parse.quote(f"set.id:{set_id}")
        url = (
            f"https://api.pokemontcg.io/v2/cards?q={q}&page={page}&pageSize=250"
            f"&select=id,rarity,number,set,tcgplayer,cardmarket"
        )
        data = http_get_json(url, headers=headers, timeout=25)
        if not data or not isinstance(data.get("data"), list):
            break
        cards = data["data"]
        if not cards:
            break
        for c in cards:
            cid = c.get("id")
            if not cid:
                continue
            printed_total = (c.get("set") or {}).get("printedTotal") or 0
            num_str = str(c.get("number") or "")
            is_secret = False
            if num_str.isdigit() and isinstance(printed_total, int) and printed_total > 0:
                is_secret = int(num_str) > printed_total
            out[cid] = {
                "rarity": str(c.get("rarity") or ""),
                "priceUsd": extract_usd_price(c),
                "isSecret": is_secret,
            }
        if len(cards) < 250:
            break
        page += 1
        time.sleep(0.15)
    return out


def fetch_tcgdex_card(tcgdex_id):
    # 예: "tcgdex-sv04.5-181" -> "sv04.5-181"
    raw_id = tcgdex_id[len("tcgdex-"):] if tcgdex_id.startswith("tcgdex-") else tcgdex_id
    url = f"https://api.tcgdex.net/v2/en/cards/{urllib.parse.quote(raw_id)}"
    data = http_get_json(url, timeout=12, retries=2)
    if not data or not isinstance(data, dict):
        return tcgdex_id, {"rarity": "", "priceUsd": 0.0, "isSecret": False}
    rarity = str(data.get("rarity") or "")
    pricing = data.get("pricing") or {}
    usd = 0.0
    if isinstance(pricing, dict):
        tcgp = pricing.get("tcgplayer") or {}
        if isinstance(tcgp, dict):
            for v in tcgp.values():
                if isinstance(v, dict):
                    mp = v.get("marketPrice") or v.get("midPrice")
                    if isinstance(mp, (int, float)) and mp > 0:
                        usd = float(mp)
                        break
        if usd == 0.0:
            cm = pricing.get("cardmarket") or {}
            if isinstance(cm, dict):
                eur = cm.get("avg") or cm.get("trend")
                if isinstance(eur, (int, float)) and eur > 0:
                    usd = round(float(eur) * EUR_TO_USD, 2)
    return tcgdex_id, {"rarity": rarity, "priceUsd": usd, "isSecret": False}


def map_official_rarity(raw_rarity):
    """공식 API rarity 문자열을 C~UR로 정밀 매핑. 불명확/프로모면 None 반환."""
    r = str(raw_rarity or "").strip().lower()
    if not r or r in ("none", "promo", "classic collection", "special", "unknown"):
        return None

    # UR (최상위)
    if any(k in r for k in (
        "hyper rare", "crown", "three star", "gold", "mega hyper", "mur", "mhr"
    )):
        return "UR"

    # SAR (스페셜 아트 / 시크릿 / 레인보우 / 샤이닝 / 골드스타)
    if any(k in r for k in (
        "special illustration", "rare secret", "secret rare", "rare rainbow",
        "rare shining", "shining", "star", "two star", "two shiny", "sar", "sir"
    )) and "one star" not in r and "one shiny" not in r and "black star" not in r:
        return "SAR"

    # SR (울트라 / 풀아트 / VMAX / VSTAR / 샤이니 울트라 / ACE SPEC)
    if any(k in r for k in (
        "ultra rare", "rare ultra", "vmax", "vstar", "shiny ultra",
        "ace spec", "rare prime", "legend", "lv.x", "full art", "two star"
    )):
        return "SR"

    # AR (일러스트 레어 / 트레이너 갤러리 / 샤이니 / 어메이징 / 래디언트)
    if any(k in r for k in (
        "illustration rare", "one star", "one shiny", "shiny rare", "rare shiny",
        "amazing rare", "radiant rare", "trainer gallery", "character", "art rare"
    )):
        return "AR"

    # RR (더블 레어 / 일반 ex, EX, GX, V, Four Diamond)
    if any(k in r for k in (
        "double rare", "four diamond", "rare holo ex", "rare holo gx",
        "rare holo v", "rare break", "prism star"
    )):
        return "RR"

    # R (일반 레어 / 홀로 레어 / Three Diamond)
    if "rare" in r or "three diamond" in r or "holo" in r:
        return "R"

    # U (언커먼 / Two Diamond)
    if "uncommon" in r or "two diamond" in r:
        return "U"

    # C (커먼 / One Diamond)
    if "common" in r or "one diamond" in r:
        return "C"

    return None


def tier_from_price_usd(usd, is_promo=False):
    if usd >= 60:
        return "UR"
    if usd >= 25:
        return "SAR"
    if usd >= 10:
        return "SR"
    if usd >= 4:
        return "AR"
    if usd >= 1.5:
        return "RR"
    return "R" if is_promo else None


def heuristic_min_tier(card):
    """API 정보가 없거나 프로모일 때 이름/ID/세트 패턴으로 최소 등급을 보정."""
    cid = str(card.get("id") or "")
    name = str(card.get("name") or "")
    set_name = str(card.get("setName") or "").lower()
    lower_name = name.lower()

    if cid in EXPLICIT_ID_OVERRIDES:
        return EXPLICIT_ID_OVERRIDES[cid]

    # 특수 코드 번호 (예: me55-R, swsh-TG01, GG01, SV01, SH1)
    num_part = cid.split("-")[-1]
    if re.match(r"^(TG|GG|SV|SH|SL)\d+", num_part, re.I):
        return "AR"
    if re.match(r"^RC\d+", num_part, re.I):
        return "R"

    # 이름 기반 고등급 판별
    if "★" in name or "gold star" in lower_name or lower_name.startswith("shining "):
        return "SAR"
    if re.search(r"\b(vmax|vstar|v-union|legend|lv\.x|prime)\b", lower_name):
        return "SR"
    if lower_name.startswith("radiant "):
        return "AR"
    if re.search(r"(\bex|\bgx|\bv|-ex|-gx)$", lower_name):
        return "RR"

    # 특수/기념 세트 (일반 커먼으로 떨어지면 어색한 세트들)
    special_sets = (
        "black star promo", "southern islands", "pokémon rumble", "pokemon rumble",
        "best of game", "celebrations", "30th celebration", "classic collection",
        "mcdonald's", "pop series", "dragon vault", "double crisis"
    )
    if any(s in set_name for s in special_sets):
        return "R"

    return None


def max_tier(t1, t2):
    if not t1:
        return t2
    if not t2:
        return t1
    return t1 if TIER_RANK[t1] >= TIER_RANK[t2] else t2


def classify_card(card, meta):
    cid = str(card.get("id") or "")
    if cid in EXPLICIT_ID_OVERRIDES:
        return EXPLICIT_ID_OVERRIDES[cid]

    rarity_str = (meta or {}).get("rarity", "")
    is_secret = bool((meta or {}).get("isSecret"))

    official = map_official_rarity(rarity_str)
    heur = heuristic_min_tier(card)

    # 1) 공식 등급(C/U/R/RR/AR/SR/SAR/UR)이 명확한 경우 그대로 존중
    if official:
        tier = official
        if is_secret and TIER_RANK[tier] < TIER_RANK["AR"]:
            tier = "AR"
        if heur and TIER_RANK[heur] > TIER_RANK[tier] and heur in ("RR", "AR", "SR", "SAR", "UR"):
            tier = heur
        return tier

    # 2) 공식 등급이 없거나 Promo / Classic Collection 등인 경우:
    #    구판 프로모(나무지기, 이브이 등)가 오래돼서 비싸다는 이유만으로 UR/SAR로 올라가지 않도록
    #    시세 기반 승격을 제거하고, 카드 종류(ex/V/VMAX/★ 등)와 특수 세트 규칙으로만 분류
    tier = heur or "R"
    if is_secret and TIER_RANK[tier] < TIER_RANK["AR"]:
        tier = "AR"
    return tier


def main():
    if not os.path.exists(CARDS_JS_PATH):
        print(f"❌ {CARDS_JS_PATH} 파일을 찾을 수 없습니다.")
        sys.exit(1)

    with open(CARDS_JS_PATH, "r", encoding="utf-8") as f:
        raw = f.read()

    m = re.search(r"window\.POKEMON_CARD_POOL\s*=\s*(\{.*\})\s*;?\s*$", raw, re.S)
    if not m:
        print("❌ pokemon_cards.js에서 window.POKEMON_CARD_POOL JSON을 찾지 못했습니다.")
        sys.exit(1)

    old_pool = json.loads(m.group(1))
    all_cards = []
    before_counts = Counter()
    for t, arr in old_pool.items():
        if isinstance(arr, list):
            before_counts[t] = len(arr)
            all_cards.extend(arr)

    print(f"📦 총 {len(all_cards):,}장 로드 완료")

    # 자동 백업 (최초 1회)
    if not os.path.exists(BACKUP_JS_PATH):
        shutil.copy2(CARDS_JS_PATH, BACKUP_JS_PATH)
        print(f"💾 원본 백업 생성: {BACKUP_JS_PATH}")

    cache = load_cache()
    api_key = os.environ.get("POKEMONTCG_API_KEY", "").strip()

    # 1) PokemonTCG.io 세트 목록 추출 및 미캐시 세트 일괄 조회
    ptcg_sets = sorted({
        c["id"].split("-")[0]
        for c in all_cards
        if "pokemontcg.io" in c.get("image", "") and "-" in c.get("id", "")
    })
    missing_sets = [s for s in ptcg_sets if s not in cache["ptcg_sets"]]
    print(f"🔎 PokemonTCG.io 세트: 전체 {len(ptcg_sets)}개 (미조회 {len(missing_sets)}개)")

    for idx, set_id in enumerate(missing_sets, 1):
        res = fetch_ptcg_set(set_id, api_key=api_key)
        cache["ptcg_sets"][set_id] = res
        if idx % 10 == 0 or idx == len(missing_sets):
            save_cache(cache)
            print(f"   · PokemonTCG.io 진행: {idx}/{len(missing_sets)} 세트 ({set_id}: {len(res)}장)")
        time.sleep(0.15 if api_key else 0.35)

    # 2) TCGdex 카드 조회 (병렬 10스레드)
    tcgdex_ids = [c["id"] for c in all_cards if "tcgdex.net" in c.get("image", "")]
    missing_tcgdex = [cid for cid in tcgdex_ids if cid not in cache["tcgdex"]]
    print(f"🔎 TCGdex 카드: 전체 {len(tcgdex_ids)}장 (미조회 {len(missing_tcgdex)}장)")

    if missing_tcgdex:
        done = 0
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
            futures = [ex.submit(fetch_tcgdex_card, cid) for cid in missing_tcgdex]
            for fut in concurrent.futures.as_completed(futures):
                cid, info = fut.result()
                cache["tcgdex"][cid] = info
                done += 1
                if done % 150 == 0 or done == len(missing_tcgdex):
                    save_cache(cache)
                    print(f"   · TCGdex 진행: {done}/{len(missing_tcgdex)}장")

    # 3) 재분류 수행
    ptcg_lookup = {}
    for set_map in cache["ptcg_sets"].values():
        ptcg_lookup.update(set_map)
    tcgdex_lookup = cache["tcgdex"]

    new_pool = {t: [] for t in TIERS}
    moved_samples = []
    moved_count = 0

    for card in all_cards:
        cid = card.get("id", "")
        old_tier = card.get("tier", "C")
        meta = ptcg_lookup.get(cid) or tcgdex_lookup.get(cid) or {}
        new_tier = classify_card(card, meta)

        updated = dict(card)
        updated["tier"] = new_tier

        usd = float(meta.get("priceUsd") or 0.0)
        if new_tier in HIGH_VALUE_TIERS and usd > 0:
            updated["priceKrw"] = int(round((usd * USD_TO_KRW) / 100.0) * 100)
            updated["priceSource"] = "live"
        elif new_tier not in HIGH_VALUE_TIERS:
            updated.pop("priceKrw", None)
            updated.pop("priceSource", None)

        if old_tier != new_tier:
            moved_count += 1
            if len(moved_samples) < 20 and TIER_RANK[new_tier] - TIER_RANK.get(old_tier, 0) >= 2:
                moved_samples.append((cid, updated.get("name"), updated.get("setName"), old_tier, new_tier, usd))

        new_pool[new_tier].append(updated)

    # 4) pokemon_cards.js 저장
    out_text = "window.POKEMON_CARD_POOL = " + json.dumps(new_pool, ensure_ascii=False, separators=(",", ":")) + ";\n"
    tmp_out = CARDS_JS_PATH + ".tmp"
    with open(tmp_out, "w", encoding="utf-8") as f:
        f.write(out_text)
    os.replace(tmp_out, CARDS_JS_PATH)

    print("\n✅ 재분류 완료! 등급별 카드 수 변화:")
    print(f"{'등급':<6} {'변경 전':>10} {'변경 후':>10} {'차이':>10}")
    print("-" * 40)
    for t in TIERS:
        b = before_counts.get(t, 0)
        a = len(new_pool[t])
        diff = a - b
        sign = "+" if diff > 0 else ""
        print(f"{t:<6} {b:>10,} {a:>10,} {sign}{diff:>9,}")
    print("-" * 40)
    print(f"총 이동된 카드: {moved_count:,}장")

    if moved_samples:
        print("\n🌟 주요 승격 예시:")
        for cid, name, sname, ot, nt, usd in moved_samples[:12]:
            p_str = f" (${usd:.2f})" if usd > 0 else ""
            print(f"   · [{cid}] {name} ({sname}): {ot} → {nt}{p_str}")


if __name__ == "__main__":
    main()
