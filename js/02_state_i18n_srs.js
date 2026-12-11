// 3~3-2. 상태 관리 · 카드 이름 번역 · 간격 반복
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    /*************************************************************************
     * 3. 상태 관리 (localStorage 자동 저장 & 새로고침 복원)
     *************************************************************************/
    const STATE_STORAGE_KEY = 'seojin_hanja_note_state_v2';
    const ALBUM_STORAGE_KEY = 'seojin_hanja_card_album_v1';
    const USD_TO_KRW = 1400; // 달러 -> 원화 환율
    const EUR_TO_KRW = 1520; // 유로 -> 원화 환율
    const HIGH_VALUE_TIERS = new Set(['RR', 'AR', 'SR', 'SAR', 'UR']);

    function formatKrw(amount) {
      return `${Math.round(amount || 0).toLocaleString('ko-KR')}원`;
    }

    function getEstimatedPriceKrw(card) {
      if (!HIGH_VALUE_TIERS.has(card.tier)) return 0;
      const seedStr = String(card.id || card.name || '0');
      let hash = 0;
      for (let i = 0; i < seedStr.length; i++) hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;

      const ranges = {
        RR:  [1500, 7500],
        AR:  [3500, 18000],
        SR:  [12000, 48000],
        SAR: [38000, 190000],
        UR:  [120000, 550000],
      };
      const [min, max] = ranges[card.tier] || [3000, 10000];
      const raw = min + (hash % (max - min + 1));
      return Math.round(raw / 100) * 100;
    }

    async function fetchCardPriceKrw(card) {
      if (!HIGH_VALUE_TIERS.has(card.tier)) return { priceKrw: 0, priceSource: 'none' };
      if (card.priceKrw > 0) return { priceKrw: card.priceKrw, priceSource: card.priceSource || 'live' };

      try {
        const apiId = String(card.id || '').replace('_', '-');
        const res = await fetch(`https://api.pokemontcg.io/v2/cards/${apiId}?select=tcgplayer,cardmarket`);
        if (!res.ok) throw new Error('API 응답 오류');
        const json = await res.json();
        const data = json.data || {};

        const tcgPrices = data.tcgplayer?.prices || {};
        const priceObj = tcgPrices.holofoil || tcgPrices.reverseHolofoil || tcgPrices.normal || Object.values(tcgPrices)[0];
        const usd = priceObj?.market || priceObj?.mid || priceObj?.low;
        if (usd > 0) {
          return { priceKrw: Math.round((usd * USD_TO_KRW) / 100) * 100, priceSource: 'live' };
        }

        const eur = data.cardmarket?.prices?.averageSellPrice || data.cardmarket?.prices?.trendPrice;
        if (eur > 0) {
          return { priceKrw: Math.round((eur * EUR_TO_KRW) / 100) * 100, priceSource: 'live' };
        }
      } catch (e) {
        // API 지연/오프라인 시 추정 시세로 폴백
      }
      return { priceKrw: getEstimatedPriceKrw(card), priceSource: 'est' };
    }

    function getAlbumTotalValueKrw() {
      const album = loadAlbum();
      return Object.values(album).reduce((sum, c) => {
        if (!HIGH_VALUE_TIERS.has(c.tier)) return sum;
        const unit = c.priceKrw || getEstimatedPriceKrw(c);
        return sum + unit * (c.count || 1);
      }, 0);
    }


    /*************************************************************************
     * 3-1. 카드 이름 · 확장팩 · 등급 한글 번역 (정적 사전 + PokeAPI 실시간 캐시)
     *************************************************************************/
    const POKE_KO_CACHE_KEY = 'seojin_poke_ko_cache_v1';
    let pokeKoCache = {};
    try { pokeKoCache = JSON.parse(localStorage.getItem(POKE_KO_CACHE_KEY)) || {}; } catch { pokeKoCache = {}; }

    const TIER_KO_LABEL = {
      C: 'C · 커먼',
      U: 'U · 언커먼',
      R: 'R · 레어',
      RR: 'RR · 더블레어',
      AR: 'AR · 아트레어',
      SR: 'SR · 슈퍼레어',
      SAR: 'SAR · 스페셜아트',
      UR: 'UR · 울트라레어',
    };

    // [분리됨] POKEMON_NAME_KO → content/pokemon_names.js

    const SET_NAME_KO = {
      '151': '포켓몬 카드 151',
      'base': '기본 확장팩 (Base)',
      'jungle': '정글',
      'fossil': '화석의 비밀',
      'team rocket': '로켓단',
      'dragons exalted': '드래곤즈 이그절티드 (드래곤 블레이드)',
      'black & white': '블랙 & 화이트',
      'emerging powers': '이머징 파워즈',
      'noble victories': '노블 빅토리즈',
      'next destinies': '넥스트 데스티니즈',
      'dark explorers': '다크 익스플로러즈',
      'boundaries crossed': '바운더리즈 크로스드',
      'plasma storm': '플라스마 스톰',
      'plasma freeze': '플라스마 프리즈',
      'plasma blast': '플라스마 블래스트',
      'legendary treasures': '레전더리 트레저스',
      'xy': 'XY 확장팩',
      'flashfire': '와일드블레이즈 (Flashfire)',
      'furious fists': '라이징피스트 (Furious Fists)',
      'phantom forces': '팬텀게이트 (Phantom Forces)',
      'primal clash': '가이아볼케이노·타이달스톰',
      'roaring skies': '에메랄드브레이크',
      'ancient origins': '밴디트링',
      'breakthrough': '푸른 충격·붉은 섬광',
      'breakpoint': '천공의 분노',
      'fates collide': '초능력의 제왕',
      'steam siege': '폭열의 투사·냉혹의 반역자',
      'evolutions': '20주년 복각팩 (Evolutions)',
      'generations': '제너레이션즈',
      'sun & moon': '썬 & 문',
      'guardians rising': '알로라의 햇빛·달빛',
      'burning shadows': '빛을 삼킨 어둠',
      'shining legends': '빛나는 전설',
      'crimson invasion': '초차원의 폭수',
      'ultra prism': '울트라썬·울트라문',
      'forbidden light': '금단의 빛',
      'celestial storm': '챔피언로드·창공의 카리스마',
      'dragon majesty': '드래곤스톰',
      'lost thunder': '초폭발 임팩트',
      'team up': '태그볼트',
      'unbroken bonds': '더블블레이즈',
      'unified minds': '미라클트윈',
      'hidden fates': 'GX 울트라샤이니',
      'cosmic eclipse': '얼터제네시스',
      'sword & shield': '소드 & 실드',
      'rebel clash': '반역크래시',
      'darkness ablaze': '무한존',
      'champion\'s path': '챔피언스 패스',
      'vivid voltage': '앙천의 볼트태클',
      'shining fates': '샤이니스타 V',
      'battle styles': '일격·연격 마스터',
      'chilling reign': '백은의 랜스·칠흑의 가이스트',
      'evolving skies': '창공스트림·이브이 히어로즈',
      'celebrations': '25주년 컬렉션',
      'fusion strike': '퓨전아츠',
      'brilliant stars': '스타버스',
      'astral radiance': '타임게이저·스페이스저글러',
      'pokémon go': '포켓몬 GO',
      'lost origin': '로스트어비스',
      'silver tempest': '패러다임 트리거',
      'crown zenith': 'VSTAR 유니버스',
      'scarlet & violet': '스칼렛 & 바이올렛',
      'paldea evolved': '클레이버스트·스노해저드',
      'obsidian flames': '흑염의 지배자',
      'paradox rift': '고대의 포효·미래의 일섬',
      'paldean fates': '샤이니트레저 ex',
      'temporal forces': '와일드포스·사이버저지',
      'twilight masquerade': '변환의 가면',
      'shrouded fable': '나이트원더러',
      'stellar crown': '스텔라미라클',
      'surging sparks': '초전 브레이커',
      'prismatic evolutions': '테라스탈 페스타 ex',
      'journey together': '배틀 파트너즈',
      'destined rivals': '로켓단의 영광',
    };

    const NAME_PREFIX_RULES = [
      [/^M\s+/i, '메가 '],
      [/^Mega\s+/i, '메가 '],
      [/^Alolan\s+/i, '알로라 '],
      [/^Galarian\s+/i, '가라르 '],
      [/^Hisuian\s+/i, '히스이 '],
      [/^Paldean\s+/i, '팔데아 '],
      [/^Origin Forme\s+/i, '오리진폼 '],
      [/^Radiant\s+/i, '찬란한 '],
      [/^Shining\s+/i, '빛나는 '],
      [/^Dark\s+/i, '어둠의 '],
      [/^Light\s+/i, '빛의 '],
      [/^Shadow Rider\s+/i, '흑마 '],
      [/^Ice Rider\s+/i, '백마 '],
      [/^Single Strike\s+/i, '일격 '],
      [/^Rapid Strike\s+/i, '연격 '],
      [/^Bloodmoon\s+/i, '붉은달 '],
      [/^Teal Mask\s+/i, '벽록의 가면 '],
      [/^Wellspring Mask\s+/i, '우물의 가면 '],
      [/^Hearthflame Mask\s+/i, '화덕의 가면 '],
      [/^Cornerstone Mask\s+/i, '주춧돌의 가면 '],
      [/^Team Rocket's\s+/i, '로켓단의 '],
      [/^Cynthia's\s+/i, '난천의 '],
      [/^N's\s+/i, 'N의 '],
      [/^Iono's\s+/i, '모야모의 '],
      [/^Lillie's\s+/i, '릴리에의 '],
      [/^Marnie's\s+/i, '마리의 '],
      [/^Hop's\s+/i, '호브의 '],
      [/^Giovanni's\s+/i, '비주기의 '],
      [/^Brock's\s+/i, '웅의 '],
      [/^Misty's\s+/i, '이슬의 '],
      [/^Erika's\s+/i, '민화의 '],
    ];

    const NAME_SUFFIX_RULES = [
      [/\s+V-UNION$/i, ' V-UNION'],
      [/\s+VMAX$/i, ' VMAX'],
      [/\s+VSTAR$/i, ' VSTAR'],
      [/\s+BREAK$/i, ' BREAK'],
      [/\s+LEGEND$/i, ' 레전드'],
      [/\s+Prime$/i, ' 프라임'],
      [/\s+LV\.X$/i, ' LV.X'],
      [/\s+Prism Star$/i, ' 프리즘스타'],
      [/-EX$/, ' EX'],
      [/\s+EX$/, ' EX'],
      [/-GX$/, ' GX'],
      [/\s+GX$/, ' GX'],
      [/\s+ex$/, ' ex'],
      [/\s+V$/, ' V'],
      [/\s+★$/, ' ★'],
    ];

    function translateSingleNamePart(part) {
      let text = String(part || '').trim();
      if (!text || /[가-힣]/.test(text)) return { ko: text, unresolvedSlug: null };

      let prefixKo = '';
      for (const [re, ko] of NAME_PREFIX_RULES) {
        if (re.test(text)) {
          prefixKo += ko;
          text = text.replace(re, '').trim();
        }
      }

      let suffixKo = '';
      for (const [re, ko] of NAME_SUFFIX_RULES) {
        if (re.test(text)) {
          suffixKo = ko + suffixKo;
          text = text.replace(re, '').trim();
        }
      }

      const lower = text.toLowerCase();
      if (POKEMON_NAME_KO[lower]) {
        return { ko: `${prefixKo}${POKEMON_NAME_KO[lower]}${suffixKo}`, unresolvedSlug: null };
      }
      if (pokeKoCache[lower]) {
        return { ko: `${prefixKo}${pokeKoCache[lower]}${suffixKo}`, unresolvedSlug: null };
      }
      // 못 찾은 경우 영문 유지 + PokeAPI 조회용 슬러그 반환
      const slug = lower.replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-');
      return { ko: `${prefixKo}${text}${suffixKo}`, unresolvedSlug: slug || null };
    }

    function getKoreanCardName(rawName) {
      const name = String(rawName || '포켓몬 카드').trim();
      if (/[가-힣]/.test(name)) return name;
      if (name.includes(' & ')) {
        return name.split(' & ').map(p => translateSingleNamePart(p).ko).join(' & ');
      }
      return translateSingleNamePart(name).ko;
    }

    function getKoreanSetName(rawSet) {
      const setStr = String(rawSet || '').trim();
      if (!setStr) return '포켓몬 카드 확장팩';
      if (/[가-힣]/.test(setStr)) return setStr;
      const lower = setStr.toLowerCase();
      if (SET_NAME_KO[lower]) return `확장팩 · ${SET_NAME_KO[lower]}`;
      // 부분 매칭 (예: "Scarlet & Violet Promos")
      for (const [eng, ko] of Object.entries(SET_NAME_KO)) {
        if (lower.includes(eng) && eng.length >= 5) {
          return `확장팩 · ${ko}`;
        }
      }
      return `확장팩 · ${setStr}`;
    }

    function getKoreanTierLabel(tier) {
      return TIER_KO_LABEL[tier] || tier || 'C · 커먼';
    }

    // 사전에 없는 포켓몬 영문 이름은 PokeAPI에서 공식 한글명을 비동기로 가져와 캐시 및 화면 즉시 반영
    async function resolveKoreanNameAsync(rawName, domId) {
      if (!rawName || /[가-힣]/.test(rawName)) return;
      const parts = rawName.includes(' & ') ? rawName.split(' & ') : [rawName];
      let updated = false;

      for (const p of parts) {
        const { unresolvedSlug } = translateSingleNamePart(p);
        if (!unresolvedSlug || pokeKoCache[unresolvedSlug]) continue;
        try {
          const res = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${unresolvedSlug}`);
          if (!res.ok) continue;
          const data = await res.json();
          const koEntry = (data.names || []).find(n => n.language?.name === 'ko');
          if (koEntry?.name) {
            const cleanLower = p.replace(/^M\s+|^Mega\s+|^Alolan\s+|^Galarian\s+|^Hisuian\s+|^Paldean\s+/i, '')
              .replace(/(-EX|-GX|\s+EX|\s+GX|\s+ex|\s+VMAX|\s+VSTAR|\s+V|\s+BREAK|\s+LV\.X)$/i, '')
              .trim().toLowerCase();
            pokeKoCache[cleanLower] = koEntry.name;
            pokeKoCache[unresolvedSlug] = koEntry.name;
            localStorage.setItem(POKE_KO_CACHE_KEY, JSON.stringify(pokeKoCache));
            updated = true;
          }
        } catch {
          // 오프라인이거나 트레이너 카드인 경우 무시
        }
      }

      if (updated && domId) {
        const el = document.getElementById(domId);
        if (el) el.textContent = getKoreanCardName(rawName);
      }
    }


    /*************************************************************************
     * 3-2. 라이트너 간격 반복 (B2) & 익힘 기준 강화 (B3)
     *************************************************************************/
    function getTodayKey() {
      return new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Seoul', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
    }

    function addDaysKey(days) {
      const d = new Date(getTodayKey() + 'T12:00:00Z');
      d.setUTCDate(d.getUTCDate() + days);
      return d.toISOString().slice(0, 10);
    }

    // 라이트너 간격: 1일 -> 3일 -> 7일 -> 14일 -> 30일(졸업)
    function applyLeitnerIntervalUpdate(statObj, isCorrect, hinted = false) {
      const today = getTodayKey();
      const cur = statObj || { seen: 0, correct: 0, wrong: 0 };
      cur.seen = (cur.seen || 0) + 1;
      const effectiveCorrect = Boolean(isCorrect) && !hinted;
      cur.lastResult = effectiveCorrect;
      cur.lastSeenDate = today;
      if (!Array.isArray(cur.correctDates)) cur.correctDates = [];

      if (effectiveCorrect) {
        cur.correct = (cur.correct || 0) + 1;
        cur.wrong = Math.max(0, (cur.wrong || 0) - 1); // 정답 시 누적 오답 감쇠
        if (!cur.correctDates.includes(today)) {
          cur.correctDates.push(today);
        }
        const nextBox = Math.min(5, (cur.box || 0) + 1);
        cur.box = nextBox;
        const intervalMap = { 1: 1, 2: 3, 3: 7, 4: 14, 5: 30 };
        const intervalDays = intervalMap[nextBox] || 30;
        cur.nextDue = addDaysKey(intervalDays);
      } else {
        cur.wrong = (cur.wrong || 0) + 1;
        cur.box = isCorrect ? Math.max(1, cur.box || 1) : 1;
        cur.nextDue = addDaysKey(1);
      }
      return cur;
    }

    // 기존 (statObj, isCorrect) 및 신규 (statsMap, key, isCorrect, hinted) 호출 모두 호환
    function updateLeitnerStat(arg1, arg2, arg3, arg4 = false) {
      if (typeof arg2 === 'string' && arg1 && typeof arg1 === 'object') {
        const statsMap = arg1;
        const key = arg2;
        const firstExposure = !(statsMap[key]?.seen > 0);
        statsMap[key] = applyLeitnerIntervalUpdate(statsMap[key], arg3, arg4);
        return firstExposure;
      }
      return applyLeitnerIntervalUpdate(arg1, arg2, false);
    }

    // 서로 다른 날 2회 이상 정답 + 최근 결과가 정답일 때만 '익힘'
    function isMasteredStat(st) {
      return Boolean(st && ((st.box || 0) >= 4 || (Array.isArray(st.correctDates) && st.correctDates.length >= 2 && st.lastResult === true)));
    }

    function isLearningStat(st) {
      return Boolean(st && (st.correct || 0) >= 1 && !isMasteredStat(st));
    }

    // 출제 우선순위 (보조 정렬용: 랜덤성 포함)
    function compareByLeitnerPriority(statA, statB) {
      const seenA = statA?.seen || 0;
      const seenB = statB?.seen || 0;
      if (seenA !== seenB) return seenA - seenB;
      return Math.random() - 0.5;
    }

    // 전 과목 공통 균등 무작위 출제기:
    // - 최근 출제 이력(localStorage 저장) 제외 -> 새로고침해도 같은 문제 반복 차단
    // - 복습(직전 오답 / 기한 도래)은 최대 25%만 랜덤 배정 -> 특정 문제 영구 고정 원천 차단
    // - 미출제(seen=0) 우선 랜덤 -> 덜 본(seen 적은) 그룹 내 랜덤 순환
    // - 최종 결과를 shuffle()하여 첫 문제부터 매번 완전히 새롭게 출제
    function pickBalancedRandomItems(pool, statsMap, keyFn, count, bucketKey, opts = {}) {
      if (!Array.isArray(pool) || pool.length === 0) return [];
      const targetCount = Math.min(count, pool.length);
      if (!state.recentAsked || typeof state.recentAsked !== 'object') state.recentAsked = {};

      const maxRecent = opts.maxRecent || Math.max(targetCount, Math.min(Math.floor(pool.length * 0.6), 40));
      const recentArr = Array.isArray(state.recentAsked[bucketKey]) ? state.recentAsked[bucketKey] : [];
      const recentSet = new Set(recentArr);

      const nonRecent = pool.filter(item => !recentSet.has(keyFn(item)));
      const basePool = nonRecent.length >= targetCount ? nonRecent : pool;

      const selected = [];
      const used = new Set();
      const takeFrom = (arr, limit) => {
        for (const item of arr) {
          if (selected.length >= targetCount || limit <= 0) break;
          const k = keyFn(item);
          if (!used.has(k)) {
            used.add(k);
            selected.push(item);
            limit--;
          }
        }
      };

      // 0) 선택적 우선 후보군 (예: 스펠 빌더 승급 단어, 최대 30%)
      if (typeof opts.boostPredicate === 'function') {
        const maxBoost = Math.max(1, Math.floor(targetCount * 0.3));
        const boosted = shuffle(basePool.filter(item => opts.boostPredicate(item)));
        takeFrom(boosted, maxBoost);
      }

      // 1) 직전 오답 또는 복습 기한 도래 문제: 최대 25%만 랜덤 배정 (고정 반복 차단)
      const today = getTodayKey();
      const maxReview = Math.floor(targetCount * 0.25);
      if (maxReview > 0 && statsMap) {
        const reviewCandidates = shuffle(basePool.filter(item => {
          const st = statsMap[keyFn(item)];
          return st && (st.lastResult === false || (st.nextDue && st.nextDue <= today));
        }));
        takeFrom(reviewCandidates, maxReview);
      }

      // 2) 아직 한 번도 안 나온 미출제 문제 우선 랜덤 배정
      if (statsMap) {
        const unseen = shuffle(basePool.filter(item => !used.has(keyFn(item)) && (statsMap[keyFn(item)]?.seen || 0) === 0));
        takeFrom(unseen, targetCount - selected.length);
      }

      // 3) 남은 자리는 seen(출제 횟수)이 적은 그룹부터 랜덤 섞어 채우기
      const remaining = shuffle(basePool.filter(item => !used.has(keyFn(item))));
      if (statsMap) {
        remaining.sort((a, b) => {
          const sa = statsMap[keyFn(a)]?.seen || 0;
          const sb = statsMap[keyFn(b)]?.seen || 0;
          return sa - sb; // 이미 shuffle 된 상태라 동점자는 랜덤 순서 유지
        });
      }
      takeFrom(remaining, targetCount - selected.length);

      // 4) nonRecent만으로 모자랐다면 전체 pool에서 가장 오래전에 나온 순으로 보충
      if (selected.length < targetCount) {
        const fallback = shuffle(pool.filter(item => !used.has(keyFn(item))));
        takeFrom(fallback, targetCount - selected.length);
      }

      // 최근 출제 이력 갱신 및 저장
      const newKeys = selected.map(keyFn);
      const dedupedHistory = recentArr.filter(k => !newKeys.includes(k)).concat(newKeys).slice(-maxRecent);
      state.recentAsked[bucketKey] = dedupedHistory;
      try { localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state)); } catch {}

      return shuffle(selected);
    }

    function skillsText(arg) {
      const map = { hanja: '한자', idiom: '사자·고사성어', english: '영어', korean: '국어', math: '수학', gugudan: '구구단', social: '사회', history: '한국사', flags: '세계 국기' };
      if (!arg) return '기본 학습';
      if (typeof arg === 'string') return map[arg] || arg;
      if (typeof arg === 'object') {
        return Object.entries(arg).map(([k, v]) => {
          const label = map[k] || k;
          if (v && typeof v === 'object' && typeof v.seen === 'number') return v.seen > 0 ? `${label} ${v.correct || 0}/${v.seen}` : '';
          return label;
        }).filter(Boolean).join(' · ') || '학습 진행 중';
      }
      return String(arg);
    }

    function dailyText(arg) {
      const map = { news: '오늘의 신문', math: '오늘의 사고력 수학', history: '오늘의 역사', hanja: '오늘의 신문 한자어', world: '오늘의 세계 탐험' };
      if (typeof arg === 'string') return map[arg] || arg;
      const dl = (arg && typeof arg === 'object') ? arg : (typeof state === 'object' && state?.dailyLearning ? state.dailyLearning : {});
      return Object.entries(dl).map(([k, v]) => {
        const label = map[k] || k;
        if (v && typeof v === 'object' && typeof v.seen === 'number') return v.seen > 0 ? `${label} ${v.correct || 0}/${v.seen}` : '';
        return label;
      }).filter(Boolean).join(' · ') || '아직 데일리 기록 없음';
    }