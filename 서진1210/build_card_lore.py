import json
import re
import time
import urllib.request
from pathlib import Path

card_files = list(Path(".").rglob("pokemon_cards.js"))
if not card_files:
    raise FileNotFoundError("pokemon_cards.js 파일을 찾지 못했습니다.")

src_path = card_files[0]
print(f"대상 파일: {src_path}")

raw = src_path.read_text(encoding="utf-8").strip()
json_str = re.sub(r"^window\.POKEMON_CARD_POOL\s*=\s*", "", raw).rstrip(";")
pool = json.loads(json_str)

SPECIAL_SLUGS = {
    "nidoran ♀": "nidoran-f",
    "nidoran ♂": "nidoran-m",
    "mr. mime": "mr-mime",
    "mime jr.": "mime-jr",
    "farfetch'd": "farfetchd",
    "sirfetch'd": "sirfetchd",
    "type: null": "type-null",
    "jangmo-o": "jangmo-o",
    "hakamo-o": "hakamo-o",
    "kommo-o": "kommo-o",
    "tapu koko": "tapu-koko",
    "tapu lele": "tapu-lele",
    "tapu bulu": "tapu-bulu",
    "tapu fini": "tapu-fini",
    "ho-oh": "ho-oh",
    "porygon-z": "porygon-z",
}

TYPE_KO = {
    "normal": "노말",
    "fire": "불꽃",
    "water": "물",
    "electric": "전기",
    "grass": "풀",
    "ice": "얼음",
    "fighting": "격투",
    "poison": "독",
    "ground": "땅",
    "flying": "비행",
    "psychic": "에스퍼",
    "bug": "벌레",
    "rock": "바위",
    "ghost": "고스트",
    "dragon": "드래곤",
    "dark": "악",
    "steel": "강철",
    "fairy": "페어리",
}

def fetch_json(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": "SeojinCardNote/1.1"})
    with urllib.request.urlopen(req, timeout=8) as resp:
        return json.loads(resp.read().decode("utf-8"))

unique_mons = set()
for cards in pool.values():
    for c in cards:
        nm = (c.get("name") or "").lower().strip()
        nm = re.sub(
            r"\b(ex|gx|v|vmax|vstar|radiant|shining|dark|light|team rocket's|misty's|brock's|erika's|blaine's|koga's|giovanni's|sabrina's|cynthia's|steven's|marnie's|arven's|iono's|lillie's|hop's|ethan's|n's|alolan|galarian|hisuian|paldean)\b",
            "",
            nm,
        )
        nm = re.sub(r"\s+", " ", nm).strip()
        if nm in SPECIAL_SLUGS:
            unique_mons.add(SPECIAL_SLUGS[nm])
        else:
            cleaned = re.sub(r"[^a-z0-9\s-]", "", nm).strip()
            if cleaned:
                unique_mons.add(cleaned.split()[-1])

lore_by_species = {}
total = len(unique_mons)
for idx, slug in enumerate(sorted(unique_mons), 1):
    try:
        sp = fetch_json(f"https://pokeapi.co/api/v2/pokemon-species/{slug}")
        dex_no = sp.get("id")
        ko_entries = [
            e["flavor_text"].replace("\n", " ").replace("\f", " ").strip()
            for e in sp.get("flavor_text_entries", [])
            if e.get("language", {}).get("name") == "ko"
        ]
        lore_text = ko_entries[-1] if ko_entries else ""

        types_ko = []
        try:
            poke = fetch_json(f"https://pokeapi.co/api/v2/pokemon/{slug}")
            for t in poke.get("types", []):
                t_name = (t.get("type") or {}).get("name", "")
                if t_name in TYPE_KO:
                    types_ko.append(TYPE_KO[t_name])
        except Exception:
            pass

        if dex_no or lore_text or types_ko:
            lore_by_species[slug] = {
                "dexNo": dex_no,
                "types": types_ko,
                "lore": lore_text,
            }
    except Exception:
        pass

    if idx % 100 == 0 or idx == total:
        print(f"진행 중: {idx}/{total} ({len(lore_by_species)}종 수집)")
    time.sleep(0.05)

out_path = src_path.parent / "card_lore.js"
with out_path.open("w", encoding="utf-8") as out:
    out.write("window.POKEMON_SPECIES_LORE = ")
    json.dump(lore_by_species, out, ensure_ascii=False, indent=2)
    out.write(";\n")

print(f"완료! 저장 위치: {out_path} (총 {len(lore_by_species)}종)")