// 24. 오답노트 자동 복구·중복 정리 · 균등 랜덤 추가 복습 · N회 복습(최대 3회) · 포켓몬 카드 진화 미션 플러그인
// - 오답노트에서 문제를 맞힐 때마다 진화 에너지 충전 (10문제 정답마다 카드 진화권 +1, 문제당 최대 3회 복습까지만 카운팅)
// - 보유 중인 C / U / R 카드를 동일한 포켓몬 이름의 상위 등급(RR / AR / SR / SAR) 카드 중 랜덤 1장으로 진화 + 풀스크린 변신 모션
// - 기존에 쌓인 중복 오답 및 정답이 NaN/undefined로 깨진 오답을 자동으로 복구·정리
(function initCardEvolutionAndWrongReview() {
  const EVO_TARGET_PER_TICKET = 10; // 오답노트 10문제 정답마다 진화권 +1
  const MAX_COUNTED_REVIEWS = 3;    // 문제당 최대 3회 복습까지만 복습 횟수 및 진화 에너지 카운팅
  const SOURCE_TIERS = new Set(['C', 'U', 'R']);
  const TARGET_TIERS = new Set(['RR', 'AR', 'SR', 'SAR']);
  const TARGET_TIER_WEIGHTS = { RR: 48, AR: 26, SR: 17, SAR: 9 };

  let evoFilterTier = 'ALL';
  let evoFilterMatch = 'ALL'; // 'ALL' | 'same_pokemon' | 'same_set' | 'mystery'
  let evoSearchQuery = '';
  let evoSelectedSourceId = '';
  let isEvolutionPlaying = false;
  let evoPoolLoading = false;
  let wrongAdminMode = false; // 관리자 모드 ON 시 오답 복습 횟수(+/-) 및 상태 직접 조절 가능

  // ---------------------------------------------------------------------------
  // 1. 상태 관리 & 안전한 유틸리티
  // ---------------------------------------------------------------------------
  function ensureCardEvoState() {
    const defaults = {
      tickets: 0,
      progress: 0,
      totalEvolved: 0,
      history: [],
      updatedAt: 0,
    };
    if (typeof state !== 'object' || !state) return defaults;
    if (!state.cardEvo || typeof state.cardEvo !== 'object') {
      state.cardEvo = { ...defaults };
    }
    const ev = state.cardEvo;
    if (typeof ev.tickets !== 'number' || ev.tickets < 0) ev.tickets = 0;
    if (typeof ev.progress !== 'number' || ev.progress < 0) ev.progress = 0;
    if (typeof ev.totalEvolved !== 'number' || ev.totalEvolved < 0) ev.totalEvolved = 0;
    if (!Array.isArray(ev.history)) ev.history = [];
    if (typeof ev.updatedAt !== 'number') ev.updatedAt = 0;
    return ev;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cleanExplainText(raw) {
    const plain = String(raw || '')
      .replace(/<br\s*\/?>/gi, ' · ')
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return escapeHtml(plain);
  }

  function formatFullDateTime(ts) {
    const d = ts ? new Date(ts) : new Date();
    if (Number.isNaN(d.getTime())) return '';
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}.${mm}.${dd} ${hh}:${mi}`;
  }

  function formatDateOnlyFull(dateStr) {
    const s = String(dateStr || '').trim();
    const m = s.match(/(\d{4})[-./\s]+(\d{1,2})[-./\s]+(\d{1,2})/);
    if (m) return `${m[1]}.${String(m[2]).padStart(2, '0')}.${String(m[3]).padStart(2, '0')}`;
    return s;
  }

  // 기존 오답 ID(w_1765..._xxxx)에 저장된 생성 타임스탬프까지 역추적해 정확한 오답 일시 복원
  function extractWrongCreatedTs(w) {
    if (!w || typeof w !== 'object') return null;
    if (typeof w.lastWrongAt === 'number' && w.lastWrongAt > 0) return w.lastWrongAt;
    if (typeof w.createdAt === 'number' && w.createdAt > 0) return w.createdAt;
    const m = String(w.id || '').match(/^w_(\d{12,14})(?:_|$)/);
    if (m) {
      const parsed = Number(m[1]);
      if (Number.isFinite(parsed) && parsed > 1577836800000) return parsed;
    }
    return null;
  }

  // 기존/신규 오답 데이터에서 풀이 소요 시간(ms)을 폭넓게 추출
  function getWrongElapsedMs(w) {
    if (!w || typeof w !== 'object') return 0;
    const msCandidates = [w.elapsedMs, w.timeMs, w.spentMs, w.durationMs, w.responseMs, w.solveMs, w.answerMs];
    for (const v of msCandidates) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) return n;
    }
    const secCandidates = [w.elapsedSec, w.timeSec, w.spentSec, w.durationSec, w.seconds];
    for (const v of secCandidates) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) return Math.round(n * 1000);
    }
    return 0;
  }

  function formatSecBrief(ms) {
    const n = Number(ms);
    if (!Number.isFinite(n) || n <= 0) return '';
    return `${(n / 1000).toFixed(1)}초`;
  }

  // 눌렀던 오답을 "N번 · 보기 내용" 형태로 깔끔하게 포맷 (번호 미저장 시 choices에서 자동 역추적)
  function formatWrongChoiceDisplay(w, overrideAns = null, overrideIdx = null) {
    if (!w || typeof w !== 'object') return '';
    const rawText = String(
      overrideAns !== null && overrideAns !== undefined
        ? overrideAns
        : (w.userAnswer || w.selectedAnswer || w.wrongAnswer || w.pickedAnswer || w.myAnswer || '')
    ).trim();
    if (!rawText || rawText === 'undefined' || rawText === 'null') return '';
    if (/^\d+번/.test(rawText)) return rawText;

    let idx = null;
    const idxCandidates = overrideIdx !== null && overrideIdx !== undefined
      ? [overrideIdx]
      : [w.selectedIdx, w.userChoiceIdx, w.userAnswerIdx, w.pickedIdx, w.chosenIdx, w.wrongChoiceIdx, w.selected];
    for (const c of idxCandidates) {
      if (typeof c === 'number' && !Number.isNaN(c) && c >= 0) {
        idx = c;
        break;
      }
    }
    if (idx === null && Array.isArray(w.choices) && w.choices.length > 0) {
      const found = w.choices.findIndex((ch) => String(ch || '').trim() === rawText);
      if (found >= 0) idx = found;
    }
    return idx !== null ? `${idx + 1}번 · ${rawText}` : rawText;
  }

  function shuffleList(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function normalizeCardTier(card, fallbackTier = '') {
    const raw = String(card?.tier || card?.grade || card?.t || fallbackTier || '').trim().toUpperCase();
    return raw;
  }

  function normalizeCardSetKey(card) {
    const rawSet = typeof card?.set === 'object' && card?.set
      ? (card.set.name || card.set.id || '')
      : (card?.set || card?.setName || card?.pack || '');
    return String(rawSet || '').trim().toLowerCase();
  }

  function normalizePoolCard(card, fallbackTier = '') {
    if (!card || typeof card !== 'object') return null;
    const tier = normalizeCardTier(card, fallbackTier);
    const id = card.id || card.cardId || `${card.name || 'card'}_${tier}`;
    const image = card.image || card.img || card.images?.small || card.images?.large || '';
    if (!id || !card.name) return null;
    if (card.tier === tier && card.image === image && card.id === id) return card;
    return { ...card, id, tier, image };
  }

  // 배열 형식 · 등급별 객체({ C:[], RR:[], ... }) · ID 맵 형식 모두 자동 인식
  function extractCardsFromSource(src) {
    if (!src) return [];
    const out = [];
    if (Array.isArray(src)) {
      for (const item of src) {
        const norm = normalizePoolCard(item);
        if (norm) out.push(norm);
      }
      return out;
    }
    if (typeof src === 'object') {
      if (Array.isArray(src.cards)) return extractCardsFromSource(src.cards);
      for (const [k, val] of Object.entries(src)) {
        if (Array.isArray(val)) {
          const upperK = String(k || '').toUpperCase();
          const tierHint = ['C', 'U', 'R', 'RR', 'AR', 'SR', 'SAR', 'UR'].includes(upperK) ? upperK : '';
          for (const item of val) {
            const norm = normalizePoolCard(item, tierHint);
            if (norm) out.push(norm);
          }
        } else if (val && typeof val === 'object' && (val.name || val.image || val.img)) {
          const norm = normalizePoolCard({ id: k, ...val });
          if (norm) out.push(norm);
        }
      }
    }
    return out;
  }

  function getCardPoolSafe() {
    const candidates = [
      typeof window.getActiveCardPool === 'function' ? (() => { try { return window.getActiveCardPool(); } catch { return null; } })() : null,
      typeof window.getCardPool === 'function' ? (() => { try { return window.getCardPool(); } catch { return null; } })() : null,
      window.POKEMON_CARD_POOL,
      typeof POKEMON_CARD_POOL !== 'undefined' ? POKEMON_CARD_POOL : null,
      window.CARD_POOL,
      typeof CARD_POOL !== 'undefined' ? CARD_POOL : null,
    ];

    let bestList = [];
    for (const src of candidates) {
      const extracted = extractCardsFromSource(src);
      if (extracted.length > bestList.length) {
        bestList = extracted;
      }
    }
    return bestList;
  }

  // 오답노트에서 바로 진화 연구소를 열어도 21,098종 전체 도감을 자동 로드
  function ensurePokemonPoolLoadedForEvo() {
    if (getCardPoolSafe().length > 0 || evoPoolLoading) return;
    evoPoolLoading = true;

    const refreshAfterPoolReady = () => {
      evoPoolLoading = false;
      cachedUpperIndex = null;
      cachedPoolLen = -1;
      if (document.getElementById('card-evo-lab-modal')) {
        renderCardEvolutionLabModal();
      }
      if (typeof currentTab !== 'undefined' && currentTab === 'wrong' && typeof renderStage === 'function') {
        renderStage();
      }
    };

    const startPollingPool = (triesLeft = 12) => {
      if (getCardPoolSafe().length > 0) {
        refreshAfterPoolReady();
        return;
      }
      if (triesLeft <= 0) {
        evoPoolLoading = false;
        return;
      }
      setTimeout(() => startPollingPool(triesLeft - 1), 400);
    };

    const existing = document.querySelector('script[src*="pokemon_cards.js"]');
    if (existing) {
      existing.addEventListener('load', refreshAfterPoolReady, { once: true });
      startPollingPool(12);
      return;
    }

    const script = document.createElement('script');
    script.src = './pokemon_cards.js';
    script.async = true;
    script.onload = () => startPollingPool(8);
    script.onerror = () => { evoPoolLoading = false; };
    document.head.appendChild(script);
  }

  function loadAlbumSafe() {
    if (typeof loadAlbum === 'function') return loadAlbum() || {};
    try {
      const key = typeof ALBUM_STORAGE_KEY !== 'undefined' ? ALBUM_STORAGE_KEY : 'seojin_hanja_card_album_v1';
      return JSON.parse(localStorage.getItem(key) || '{}') || {};
    } catch {
      return {};
    }
  }

  function saveAlbumSafe(albumObj) {
    try {
      const key = typeof ALBUM_STORAGE_KEY !== 'undefined' ? ALBUM_STORAGE_KEY : 'seojin_hanja_card_album_v1';
      localStorage.setItem(key, JSON.stringify(albumObj));
    } catch {}
  }

  function normalizeWrongNoteReviewCount(w) {
    if (!w || typeof w !== 'object') return 0;
    if (typeof w.reviewCount === 'number' && !Number.isNaN(w.reviewCount) && w.reviewCount >= 0) {
      w.reviewCount = Math.min(MAX_COUNTED_REVIEWS, Math.floor(w.reviewCount));
      return w.reviewCount;
    }
    const logsLen = Array.isArray(w.reviewLogs) ? w.reviewLogs.length : 0;
    w.reviewCount = Math.min(MAX_COUNTED_REVIEWS, logsLen);
    return w.reviewCount;
  }

  // ---------------------------------------------------------------------------
  // 2. 오답노트 자동 복구(NaN/undefined 정답 수리) & 중복 항목 병합
  // ---------------------------------------------------------------------------
  function repairWrongNoteItem(w) {
    if (!w || typeof w !== 'object') return false;
    normalizeWrongNoteReviewCount(w);

    // 직접 입력형(스펠 빌더 / 한자·수학 주관식)
    if (w.inputType === 'spelling' || w.inputType === 'hanja_text') {
      const txt = String(w.correctText || w.correctAnswer || '').trim();
      if (!txt || txt === 'undefined') return false;
      w.correctText = txt;
      w.correctAnswer = txt;
      return true;
    }

    // 객관식 보기 & 정답 인덱스 복구
    if (Array.isArray(w.choices) && w.choices.length >= 2) {
      let resolvedIdx = -1;

      if (typeof w.answer === 'number' && !Number.isNaN(w.answer) && w.choices[w.answer] !== undefined) {
        resolvedIdx = w.answer;
      } else if (typeof w.answerIdx === 'number' && !Number.isNaN(w.answerIdx) && w.choices[w.answerIdx] !== undefined) {
        resolvedIdx = w.answerIdx;
      }

      // correctAnswer 텍스트와 일치하는 보기 탐색
      if (resolvedIdx < 0 && w.correctAnswer && String(w.correctAnswer) !== 'undefined') {
        const target = String(w.correctAnswer).trim();
        resolvedIdx = w.choices.findIndex((c) => String(c || '').trim() === target);
      }

      // 해설 문장 / 성어 빈칸(□)에서 정답 보기 역추적
      if (resolvedIdx < 0 && w.explain) {
        const expStr = String(w.explain);
        // 예: "완성된 성어는 '오합지졸(烏合之衆)'예요" + highlight "□합지졸"
        const blankMatch = String(w.highlight || w.question || '').match(/([가-힣□○◯]{4})/);
        const quoteMatch = expStr.match(/['"‘“]([가-힣]{4})/);
        if (blankMatch && quoteMatch) {
          const blankPos = blankMatch[1].search(/[□○◯]/);
          if (blankPos >= 0) {
            const missingChar = quoteMatch[1][blankPos];
            const charIdx = w.choices.findIndex((c) => String(c || '').trim() === missingChar);
            if (charIdx >= 0) resolvedIdx = charIdx;
          }
        }
        // 해설의 따옴표/대괄호 안에 들어있는 보기 텍스트 매칭
        if (resolvedIdx < 0) {
          resolvedIdx = w.choices.findIndex((c) => {
            const cs = String(c || '').trim();
            return cs.length >= 2 && (expStr.includes(`'${cs}'`) || expStr.includes(`"${cs}"`) || expStr.includes(`[${cs}]`));
          });
        }
      }

      if (resolvedIdx >= 0 && resolvedIdx < w.choices.length) {
        w.answer = resolvedIdx;
        w.answerIdx = resolvedIdx;
        w.correctAnswer = w.choices[resolvedIdx];
        return true;
      }
    }

    return Boolean(w.correctAnswer && String(w.correctAnswer).trim() && String(w.correctAnswer) !== 'undefined');
  }

  function sanitizeAndDeduplicateWrongNotes() {
    if (typeof state !== 'object' || !state || !Array.isArray(state.wrongNotes)) return;
    const origLen = state.wrongNotes.length;
    if (origLen === 0) return;
    const map = new Map();
    const deduped = [];
    let changed = false;

    for (const raw of state.wrongNotes) {
      if (!raw || typeof raw !== 'object') {
        changed = true;
        continue;
      }
      repairWrongNoteItem(raw);
      const inferredTs = extractWrongCreatedTs(raw);
      if (inferredTs && !raw.createdAt) {
        raw.createdAt = inferredTs;
        changed = true;
      }
      const key = `${String(raw.question || '').trim()}|${String(raw.highlight || '').trim()}|${String(raw.flagCode || '').trim()}`;
      const prev = map.get(key);
      if (!prev) {
        map.set(key, raw);
        deduped.push(raw);
      } else {
        changed = true;
        // 중복 항목 병합: 복습 횟수/날짜 및 정상 정답 데이터 보존
        const prevCount = normalizeWrongNoteReviewCount(prev);
        const rawCount = normalizeWrongNoteReviewCount(raw);
        prev.reviewCount = Math.min(MAX_COUNTED_REVIEWS, Math.max(prevCount, rawCount));
        prev.reviewed = Boolean(prev.reviewed || raw.reviewed) || prev.reviewCount > 0;
        const dates = new Set([...(Array.isArray(prev.reviewedDates) ? prev.reviewedDates : []), ...(Array.isArray(raw.reviewedDates) ? raw.reviewedDates : [])]);
        prev.reviewedDates = Array.from(dates);
        const mergedLogs = [
          ...(Array.isArray(prev.reviewLogs) ? prev.reviewLogs : []),
          ...(Array.isArray(raw.reviewLogs) ? raw.reviewLogs : []),
        ].filter((l) => l && typeof l === 'object');
        if (mergedLogs.length > 0) {
          const logMap = new Map();
          mergedLogs.forEach((l) => logMap.set(`${l.round || ''}_${l.at || l.label || ''}`, l));
          prev.reviewLogs = Array.from(logMap.values())
            .sort((a, b) => (a.at || 0) - (b.at || 0))
            .slice(-MAX_COUNTED_REVIEWS);
        }
        if ((typeof prev.answer !== 'number' || Number.isNaN(prev.answer)) && typeof raw.answer === 'number' && !Number.isNaN(raw.answer)) {
          prev.choices = raw.choices ? [...raw.choices] : prev.choices;
          prev.answer = raw.answer;
          prev.answerIdx = raw.answer;
          prev.correctAnswer = raw.correctAnswer;
        }
        if (!getWrongElapsedMs(prev) && getWrongElapsedMs(raw)) {
          prev.elapsedMs = getWrongElapsedMs(raw);
        }
        if (!prev.userAnswer && raw.userAnswer) {
          prev.userAnswer = raw.userAnswer;
          if (typeof raw.selectedIdx === 'number') prev.selectedIdx = raw.selectedIdx;
        }
        const combinedWrongHist = [
          ...(Array.isArray(prev.wrongHistory) ? prev.wrongHistory : []),
          ...(Array.isArray(raw.wrongHistory) ? raw.wrongHistory : []),
        ].filter((h) => h && typeof h === 'object');
        if (combinedWrongHist.length > 0) {
          const histMap = new Map();
          combinedWrongHist.forEach((h) => histMap.set(`${h.at || 0}_${h.userAnswer || ''}`, h));
          prev.wrongHistory = Array.from(histMap.values()).sort((a, b) => (a.at || 0) - (b.at || 0)).slice(-10);
        }
      }
    }

    if (changed || deduped.length !== origLen) {
      state.wrongNotes = deduped;
      if (typeof saveState === 'function') saveState();
    }
  }

  // 기존 오답노트 항목들을 1회에 한해 랜덤 복습 0회로 자동 초기화
  // (주의: 빈 초기 기기에서 saveState()를 호출하면 클라우드 동기화 충돌을 유발하므로 실제 오답이 있을 때만 실행)
  function migrateExistingWrongNotesToZeroOnce() {
    if (typeof state !== 'object' || !state || !Array.isArray(state.wrongNotes)) return;
    if (state.wrongReviewZeroMigratedV1) return;
    if (state.wrongNotes.length === 0) return;
    state.wrongNotes.forEach((w) => {
      if (!w || typeof w !== 'object') return;
      w.reviewCount = 0;
      w.reviewLogs = [];
      w.lastReviewedAt = null;
    });
    state.wrongReviewZeroMigratedV1 = true;
    if (typeof saveState === 'function') saveState();
  }

  // ---------------------------------------------------------------------------
  // 3. 포켓몬 이름·진화 계열 정규화 & 상위 등급(RR/AR/SR/SAR) 매칭 인덱스
  // ---------------------------------------------------------------------------
  const POKEMON_EVOLUTION_FAMILIES = [
    ['bulbasaur', 'ivysaur', 'venusaur'],
    ['charmander', 'charmeleon', 'charizard'],
    ['squirtle', 'wartortle', 'blastoise'],
    ['caterpie', 'metapod', 'butterfree'],
    ['weedle', 'kakuna', 'beedrill'],
    ['pidgey', 'pidgeotto', 'pidgeot'],
    ['pichu', 'pikachu', 'raichu'],
    ['vulpix', 'ninetales'],
    ['igglybuff', 'jigglypuff', 'wigglytuff'],
    ['zubat', 'golbat', 'crobat'],
    ['oddish', 'gloom', 'vileplume', 'bellossom'],
    ['meowth', 'persian', 'perrserker'],
    ['psyduck', 'golduck'],
    ['growlithe', 'arcanine'],
    ['poliwag', 'poliwhirl', 'poliwrath', 'politoed'],
    ['abra', 'kadabra', 'alakazam'],
    ['machop', 'machoke', 'machamp'],
    ['geodude', 'graveler', 'golem'],
    ['slowpoke', 'slowbro', 'slowking'],
    ['magnemite', 'magneton', 'magnezone'],
    ['gastly', 'haunter', 'gengar'],
    ['onix', 'steelix'],
    ['scyther', 'scizor', 'kleavor'],
    ['magikarp', 'gyarados'],
    ['eevee', 'vaporeon', 'jolteon', 'flareon', 'espeon', 'umbreon', 'leafeon', 'glaceon', 'sylveon'],
    ['porygon', 'porygon2', 'porygon-z'],
    ['munchlax', 'snorlax'],
    ['dratini', 'dragonair', 'dragonite'],
    ['chikorita', 'bayleef', 'meganium'],
    ['cyndaquil', 'quilava', 'typhlosion'],
    ['totodile', 'croconaw', 'feraligatr'],
    ['togepi', 'togetic', 'togekiss'],
    ['mareep', 'flaaffy', 'ampharos'],
    ['marill', 'azumarill'],
    ['wooper', 'quagsire', 'clodsire'],
    ['sneasel', 'weavile', 'sneasler'],
    ['swinub', 'piloswine', 'mamoswine'],
    ['larvitar', 'pupitar', 'tyranitar'],
    ['treecko', 'grovyle', 'sceptile'],
    ['torchic', 'combusken', 'blaziken'],
    ['mudkip', 'marshtomp', 'swampert'],
    ['ralts', 'kirlia', 'gardevoir', 'gallade'],
    ['aron', 'lairon', 'aggron'],
    ['trapinch', 'vibrava', 'flygon'],
    ['feebas', 'milotic'],
    ['bagon', 'shelgon', 'salamence'],
    ['beldum', 'metang', 'metagross'],
    ['turtwig', 'grotle', 'torterra'],
    ['chimchar', 'monferno', 'infernape'],
    ['piplup', 'prinplup', 'empoleon'],
    ['shinx', 'luxio', 'luxray'],
    ['gible', 'gabite', 'garchomp'],
    ['riolu', 'lucario'],
    ['snivy', 'servine', 'serperior'],
    ['tepig', 'pignite', 'emboar'],
    ['oshawott', 'dewott', 'samurott'],
    ['zorua', 'zoroark'],
    ['litwick', 'lampent', 'chandelure'],
    ['axew', 'fraxure', 'haxorus'],
    ['deino', 'zweilous', 'hydreigon'],
    ['larvesta', 'volcarona'],
    ['chespin', 'quilladin', 'chesnaught'],
    ['fennekin', 'braixen', 'delphox'],
    ['froakie', 'frogadier', 'greninja'],
    ['honedge', 'doublade', 'aegislash'],
    ['goomy', 'sliggoo', 'goodra'],
    ['rowlet', 'dartrix', 'decidueye'],
    ['litten', 'torracat', 'incineroar'],
    ['popplio', 'brionne', 'primarina'],
    ['rockruff', 'lycanroc'],
    ['jangmo-o', 'hakamo-o', 'kommo-o'],
    ['cosmog', 'cosmoem', 'solgaleo', 'lunala'],
    ['grookey', 'thwackey', 'rillaboom'],
    ['scorbunny', 'raboot', 'cinderace'],
    ['sobble', 'drizzile', 'inteleon'],
    ['rookidee', 'corvisquire', 'corviknight'],
    ['toxel', 'toxtricity'],
    ['hatenna', 'hattrem', 'hatterene'],
    ['impidimp', 'morgrem', 'grimmsnarl'],
    ['dreepy', 'drakloak', 'dragapult'],
    ['sprigatito', 'floragato', 'meowscarada'],
    ['fuecoco', 'crocalor', 'skeledirge'],
    ['quaxly', 'quaxwell', 'quaquaval'],
    ['charcadet', 'armarouge', 'ceruledge'],
    ['tinkatink', 'tinkatuff', 'tinkaton'],
    ['frigibax', 'arctibax', 'baxcalibur'],
    ['gimmighoul', 'gholdengo'],
  ];

  const POKEMON_TO_FAMILY_ID = new Map();
  POKEMON_EVOLUTION_FAMILIES.forEach((fam, idx) => {
    fam.forEach((name) => POKEMON_TO_FAMILY_ID.set(name, idx));
  });

  function extractBasePokemonKeys(rawName) {
    const raw = String(rawName || '').trim();
    if (!raw) return [];
    const parts = raw.includes(' & ') ? raw.split(' & ') : [raw];
    const keys = [];

    for (const part of parts) {
      let s = part.trim();
      s = s.replace(/^(M|Mega|Alolan|Galarian|Hisuian|Paldean|Origin Forme|Radiant|Shining|Dark|Light|Shadow Rider|Ice Rider|Single Strike|Rapid Strike|Bloodmoon|Teal Mask|Wellspring Mask|Hearthflame Mask|Cornerstone Mask|Team Rocket's|Cynthia's|N's|Iono's|Lillie's|Marnie's|Hop's|Giovanni's|Brock's|Misty's|Erika's|Rocket's|Blaine's|Sabrina's|Lt\. Surge's|Koga's)\s+/i, '');
      s = s.replace(/(\s+V-UNION|\s+VMAX|\s+VSTAR|\s+BREAK|\s+LEGEND|\s+Prime|\s+LV\.X|\s+Prism Star|-EX|\s+EX|-GX|\s+GX|\s+ex|\s+V|\s+★|\s+δ)$/i, '');
      s = s.replace(/\(.*?\)/g, '').trim().toLowerCase();
      if (s) keys.push(s);
    }
    return Array.from(new Set(keys));
  }

  let cachedUpperIndex = null;
  let cachedPoolLen = -1;

  function getUpperTierIndex() {
    const pool = getCardPoolSafe();
    if (cachedUpperIndex && cachedPoolLen === pool.length) return cachedUpperIndex;

    const byKey = new Map();
    const byFamily = new Map();
    const bySet = new Map();
    const all = [];

    for (const card of pool) {
      const tier = normalizeCardTier(card);
      if (!card || !TARGET_TIERS.has(tier)) continue;
      const normCard = card.tier === tier ? card : { ...card, tier };
      all.push(normCard);

      const keys = extractBasePokemonKeys(normCard.name);
      for (const k of keys) {
        if (!byKey.has(k)) byKey.set(k, []);
        byKey.get(k).push(normCard);

        const famId = POKEMON_TO_FAMILY_ID.get(k);
        if (famId !== undefined) {
          if (!byFamily.has(famId)) byFamily.set(famId, []);
          byFamily.get(famId).push(normCard);
        }
      }

      const setKey = normalizeCardSetKey(normCard);
      if (setKey) {
        if (!bySet.has(setKey)) bySet.set(setKey, []);
        bySet.get(setKey).push(normCard);
      }
    }

    cachedUpperIndex = { byKey, byFamily, bySet, all };
    cachedPoolLen = pool.length;
    return cachedUpperIndex;
  }

  function getEvolvableOwnedCards() {
    const album = loadAlbumSafe();
    const { byKey, byFamily, bySet, all } = getUpperTierIndex();
    if (all.length === 0) return [];

    const list = [];
    for (const rawCard of Object.values(album)) {
      const tier = normalizeCardTier(rawCard);
      const cardCount = typeof rawCard?.count === 'number' ? rawCard.count : 1;
      if (!rawCard || !SOURCE_TIERS.has(tier) || cardCount <= 0) continue;

      const card = rawCard.tier === tier ? rawCard : { ...rawCard, tier };
      const keys = extractBasePokemonKeys(card.name);

      // 1순위: 동일 포켓몬 또는 같은 진화 계열 (예: 파이리 → 리자몽, 이브이 → 블래키)
      const samePokeMap = new Map();
      for (const k of keys) {
        const direct = byKey.get(k);
        if (direct) {
          for (const m of direct) {
            if (m.id !== card.id) samePokeMap.set(m.id, m);
          }
        }
        const famId = POKEMON_TO_FAMILY_ID.get(k);
        if (famId !== undefined) {
          const famCards = byFamily.get(famId);
          if (famCards) {
            for (const m of famCards) {
              if (m.id !== card.id) samePokeMap.set(m.id, m);
            }
          }
        }
      }

      let matchType = 'same_pokemon';
      let matchBadge = '🧬 포켓몬·계열';
      let matchDesc = '같은 포켓몬 또는 진화 계열의 RR · AR · SR · SAR 카드로 진화해요!';
      let targets = Array.from(samePokeMap.values());

      // 2순위: 같은 확장팩 내 상위 등급 (RR · AR · SR · SAR)
      if (targets.length === 0) {
        const setKey = normalizeCardSetKey(card);
        const setTargets = setKey && bySet.has(setKey)
          ? bySet.get(setKey).filter((m) => m.id !== card.id)
          : [];
        if (setTargets.length > 0) {
          matchType = 'same_set';
          matchBadge = '📦 같은 확장팩';
          const koSet = typeof getKoreanSetName === 'function' ? getKoreanSetName(card.set || card.setName) : (card.set || '같은 확장팩');
          matchDesc = `[${koSet}]의 상위 등급(RR · AR · SR · SAR) 카드로 진화해요!`;
          targets = setTargets;
        }
      }

      // 3순위: 미스터리 초진화 (전체 도감 RR · AR · SR · SAR 풀에서 랜덤!)
      if (targets.length === 0) {
        matchType = 'mystery';
        matchBadge = '🌌 미스터리';
        matchDesc = '전체 도감의 RR · AR · SR · SAR 카드 중 어떤 카드가 나올지 모르는 미스터리 초진화예요!';
        targets = all;
      }

      const tierCounts = { RR: 0, AR: 0, SR: 0, SAR: 0 };
      targets.forEach((t) => {
        if (tierCounts[t.tier] !== undefined) tierCounts[t.tier] += 1;
      });

      list.push({
        source: card,
        targets,
        tierCounts,
        matchType,
        matchBadge,
        matchDesc,
        koName: typeof getKoreanCardName === 'function' ? getKoreanCardName(card.name) : card.name,
      });
    }

    const matchOrder = { same_pokemon: 3, same_set: 2, mystery: 1 };
    const tierOrder = { R: 3, U: 2, C: 1 };
    list.sort((a, b) => {
      if (matchOrder[b.matchType] !== matchOrder[a.matchType]) {
        return matchOrder[b.matchType] - matchOrder[a.matchType];
      }
      const aDup = (a.source.count || 1) > 1 ? 1 : 0;
      const bDup = (b.source.count || 1) > 1 ? 1 : 0;
      if (aDup !== bDup) return bDup - aDup;
      if ((b.source.count || 1) !== (a.source.count || 1)) return (b.source.count || 1) - (a.source.count || 1);
      return (tierOrder[b.source.tier] || 0) - (tierOrder[a.source.tier] || 0);
    });
    return list;
  }

  function pickWeightedEvolutionTarget(targets, album) {
    const byTier = { RR: [], AR: [], SR: [], SAR: [] };
    targets.forEach((t) => {
      if (byTier[t.tier]) byTier[t.tier].push(t);
    });

    const availableTiers = Object.keys(byTier).filter((t) => byTier[t].length > 0);
    if (availableTiers.length === 0) return targets[Math.floor(Math.random() * targets.length)];

    let totalWeight = 0;
    const weighted = availableTiers.map((t) => {
      const w = TARGET_TIER_WEIGHTS[t] || 15;
      totalWeight += w;
      return { tier: t, weight: w };
    });

    let roll = Math.random() * totalWeight;
    let chosenTier = weighted[0].tier;
    for (const item of weighted) {
      roll -= item.weight;
      if (roll <= 0) {
        chosenTier = item.tier;
        break;
      }
    }

    const candidates = byTier[chosenTier];
    const unowned = candidates.filter((c) => !album[c.id]);
    const finalPool = unowned.length > 0 && Math.random() < 0.75 ? unowned : candidates;
    return finalPool[Math.floor(Math.random() * finalPool.length)];
  }

  // ---------------------------------------------------------------------------
  // 4. 오답노트 고른 분산 랜덤 추가 복습 출제기 (편중 방지 + 3회 미만 우선)
  // ---------------------------------------------------------------------------
  function getWrongNoteSubjectBucket(w) {
    if (w.hanjaChar) return 'hanja';
    if (w.idiomId) return 'idiom';
    if (w.engWord) return 'english';
    if (w.korId) return 'korean';
    if (w.histId) return 'history';
    if (w.flagCode) return 'flags';
    const t = String(w.type || '');
    if (t.includes('한자')) return 'hanja';
    if (t.includes('성어')) return 'idiom';
    if (t.includes('영어') || t.includes('스펠')) return 'english';
    if (t.includes('국어') || t.includes('맞춤법') || t.includes('독해')) return 'korean';
    if (t.includes('역사') || t.includes('한국사')) return 'history';
    if (t.includes('국기') || t.includes('수도') || t.includes('세계')) return 'flags';
    if (t.includes('수학') || t.includes('구구단') || t.includes('시계') || t.includes('인수분해')) return 'math';
    return 'etc';
  }

  function pickBalancedWrongNotes(allNotes, count, mode = 'all') {
    const validNotes = allNotes.filter((w) => repairWrongNoteItem(w));
    const basePool = mode === 'unreviewed'
      ? validNotes.filter((w) => !w.reviewed)
      : validNotes;

    if (basePool.length === 0) return [];
    const targetCount = Math.min(count, basePool.length);

    if (!Array.isArray(state.wrongRecentPicked)) state.wrongRecentPicked = [];
    const recentLimit = Math.max(targetCount, Math.min(Math.floor(basePool.length * 0.5), 20));
    const recentSet = new Set(state.wrongRecentPicked);

    // 0) 3회 복습 미만(카운팅 가능) 문제를 우선 후보군으로 분리
    const countablePool = basePool.filter((w) => (w.reviewCount || 0) < MAX_COUNTED_REVIEWS);
    const activePool = countablePool.length >= targetCount ? countablePool : basePool;

    // 1) 직전에 출제되지 않은 풀 우선
    const freshPool = activePool.filter((w) => !recentSet.has(w.id));
    const primaryPool = freshPool.length >= targetCount ? freshPool : activePool;

    // 2) 과목/유형 버킷별로 그룹핑 (한 과목 편중 방지)
    const bucketsMap = new Map();
    primaryPool.forEach((w) => {
      const bKey = getWrongNoteSubjectBucket(w);
      if (!bucketsMap.has(bKey)) bucketsMap.set(bKey, []);
      bucketsMap.get(bKey).push(w);
    });

    const bucketQueues = [];
    for (const [bKey, items] of bucketsMap.entries()) {
      const shuffled = shuffleList(items).sort((a, b) => {
        const aCapped = (a.reviewCount || 0) >= MAX_COUNTED_REVIEWS ? 1 : 0;
        const bCapped = (b.reviewCount || 0) >= MAX_COUNTED_REVIEWS ? 1 : 0;
        if (aCapped !== bCapped) return aCapped - bCapped;
        const rcDiff = (a.reviewCount || 0) - (b.reviewCount || 0);
        if (rcDiff !== 0) return rcDiff;
        return (a.lastReviewedAt || 0) - (b.lastReviewedAt || 0);
      });
      bucketQueues.push({ key: bKey, queue: shuffled });
    }

    // 3) 라운드 로빈으로 과목별 1문제씩 골고루 추출
    const orderedBuckets = shuffleList(bucketQueues);
    const picked = [];
    const usedIds = new Set();

    while (picked.length < targetCount) {
      let progressed = false;
      for (const b of orderedBuckets) {
        if (picked.length >= targetCount) break;
        while (b.queue.length > 0) {
          const item = b.queue.shift();
          if (!usedIds.has(item.id)) {
            usedIds.add(item.id);
            picked.push(item);
            progressed = true;
            break;
          }
        }
      }
      if (!progressed) break;
    }

    // 4) 모자라는 자리는 전체 풀에서 복습 적은 순으로 보충
    if (picked.length < targetCount) {
      const fallback = shuffleList(basePool)
        .filter((w) => !usedIds.has(w.id))
        .sort((a, b) => (a.reviewCount || 0) - (b.reviewCount || 0));
      for (const item of fallback) {
        if (picked.length >= targetCount) break;
        usedIds.add(item.id);
        picked.push(item);
      }
    }

    const pickedIds = picked.map((w) => w.id);
    state.wrongRecentPicked = state.wrongRecentPicked
      .filter((id) => !pickedIds.includes(id))
      .concat(pickedIds)
      .slice(-recentLimit);
    if (typeof saveState === 'function') saveState();

    return shuffleList(picked);
  }

  function convertWrongNoteToQuestion(w, idx) {
    repairWrongNoteItem(w);
    const revCount = normalizeWrongNoteReviewCount(w);
    const revTag = revCount >= MAX_COUNTED_REVIEWS
      ? '3회 마스터 · 자율 복습'
      : revCount > 0
        ? `${revCount + 1}회차 복습`
        : '첫 오답 복습';

    if (w.inputType === 'spelling' || w.inputType === 'hanja_text') {
      return {
        id: `wrong_bal_${w.id}_${idx}_${Date.now()}`,
        wrongNoteId: w.id,
        type: `📕 오답 복습 (${revTag}) · ${w.type}`,
        question: w.question,
        highlight: w.highlight || null,
        flagCode: w.flagCode || null,
        passage: w.passage || null,
        subBox: w.subBox || w.passage || null,
        inputType: w.inputType,
        correctText: w.correctText || w.correctAnswer,
        acceptAnswers: Array.isArray(w.acceptAnswers) ? [...w.acceptAnswers] : [w.correctText || w.correctAnswer],
        choices: [w.correctText || w.correctAnswer],
        answer: 0,
        explain: w.explain,
      };
    }

    if (Array.isArray(w.choices) && w.choices.length >= 2 && typeof w.answer === 'number' && w.choices[w.answer] !== undefined) {
      const mixed = typeof shuffleChoices === 'function'
        ? shuffleChoices(w.choices, w.answer)
        : { choices: [...w.choices], answer: w.answer };
      return {
        id: `wrong_bal_${w.id}_${idx}_${Date.now()}`,
        wrongNoteId: w.id,
        type: `📕 오답 복습 (${revTag}) · ${w.type}`,
        question: w.question,
        highlight: w.highlight || null,
        flagCode: w.flagCode || null,
        passage: w.passage || null,
        subBox: w.subBox || w.passage || null,
        choices: mixed.choices,
        answer: mixed.answer,
        explain: w.explain,
      };
    }

    const fallbackChoices = [w.correctAnswer, w.userAnswer, '다시 확인 필요', '해당 없음']
      .filter((v) => v && String(v) !== 'undefined');
    const uniq = Array.from(new Set(fallbackChoices));
    while (uniq.length < 4) uniq.push(`보기 ${uniq.length + 1}`);
    const mixed = typeof shuffleChoices === 'function'
      ? shuffleChoices(uniq.slice(0, 4), 0)
      : { choices: uniq.slice(0, 4), answer: 0 };

    return {
      id: `wrong_bal_${w.id}_${idx}_${Date.now()}`,
      wrongNoteId: w.id,
      type: `📕 오답 복습 (${revTag}) · ${w.type}`,
      question: w.question,
      highlight: w.highlight || null,
      flagCode: w.flagCode || null,
      choices: mixed.choices,
      answer: mixed.answer,
      explain: w.explain,
    };
  }

  window.startBalancedWrongReview = function (count = 10, mode = 'all') {
    sanitizeAndDeduplicateWrongNotes();
    const notes = Array.isArray(state?.wrongNotes) ? state.wrongNotes : [];
    const picked = pickBalancedWrongNotes(notes, count, mode);
    if (picked.length === 0) {
      if (typeof showToast === 'function') {
        showToast(mode === 'unreviewed' ? '미복습 오답이 없어요! [랜덤 추가 복습]으로 복습해 보세요.' : '아직 오답노트에 문제가 없어요!', 'amber');
      }
      return;
    }

    const qs = picked.map((w, idx) => convertWrongNoteToQuestion(w, idx));
    const isRandomMode = mode === 'all';
    const modeLabel = isRandomMode ? '오답 랜덤 추가 복습' : '미복습 오답 재도전';

    if (typeof stopGugudanTimer === 'function') stopGugudanTimer();
    if (typeof stopMockTimer === 'function') stopMockTimer();
    if (typeof stopFlagTimer === 'function') stopFlagTimer();
    if (typeof gugudanSession !== 'undefined') gugudanSession = null;
    if (typeof spellBuilderSession !== 'undefined') spellBuilderSession = null;
    if (typeof flagStudySession !== 'undefined') flagStudySession = null;

    quizSession = {
      mode: 'wrong',
      wrongReviewKind: isRandomMode ? 'random' : 'unreviewed',
      title: isRandomMode
        ? `📕 ${modeLabel} (${qs.length}문제 · 1~3회 카운팅 & 진화 충전!)`
        : `📕 ${modeLabel} (${qs.length}문제 · 미복습 해결)`,
      questions: qs,
      index: 0,
      selected: null,
      typedAnswer: '',
      showHint: false,
      isAnswered: false,
      isRetrying: false,
      firstTryCorrectCount: 0,
      wrongIndices: new Set(),
      completed: false,
      earnedPacks: 0,
    };
    if (typeof renderStage === 'function') renderStage();
  };

  // 오답노트 문제 1개 정답 처리:
  // - 미복습 첫 풀이('unreviewed'): 복습 완료(reviewed=true)만 처리하고 복습 횟수는 0회 유지
  // - 랜덤 복습('random'): 1회 -> 2회 -> 3회 카운팅 & 복습 로그 기록 & 진화 에너지 충전(10문제 = 진화권 1회)
  function rewardWrongNoteSolve(wrongNoteId, reviewKind = 'unreviewed', elapsedMs = 0) {
    const today = typeof getTodayKey === 'function' ? getTodayKey() : new Date().toISOString().slice(0, 10);
    const isRandomReview = reviewKind === 'random';
    const cleanElapsedMs = Number.isFinite(Number(elapsedMs)) && Number(elapsedMs) > 0 ? Math.round(Number(elapsedMs)) : 0;
    let note = null;
    if (wrongNoteId && Array.isArray(state?.wrongNotes)) {
      note = state.wrongNotes.find((w) => w.id === wrongNoteId) || null;
    }

    // 1) 미복습 다시 풀기(처음 복습): 복습 완료로만 바꾸고 횟수는 0회 유지
    if (!isRandomReview) {
      if (note) {
        normalizeWrongNoteReviewCount(note);
        note.reviewed = true;
        note.firstClearedAt = note.firstClearedAt || Date.now();
        if (cleanElapsedMs > 0) note.firstClearMs = cleanElapsedMs;
        if (!Array.isArray(note.reviewedDates)) note.reviewedDates = [];
        if (!note.reviewedDates.includes(today)) note.reviewedDates.push(today);
      }
      if (typeof saveState === 'function') saveState();
      if (typeof showToast === 'function') {
        showToast('✅ 미복습 해결! (복습 완료 · 랜덤 복습으로 풀 때부터 1~3회 카운팅돼요)', 'green');
      }
      return;
    }

    // 2) 랜덤 복습으로 풀 때부터 1회·2회·3회 카운팅 & 진화 에너지 충전
    if (note) {
      const cur = normalizeWrongNoteReviewCount(note);
      if (cur >= MAX_COUNTED_REVIEWS) {
        note.reviewed = true;
        note.lastReviewedAt = Date.now();
        if (typeof saveState === 'function') saveState();
        if (typeof showToast === 'function') {
          showToast('⭐ 이미 3회 복습을 마친 문제예요! (진화 카운트 미포함)', 'sky');
        }
        return;
      }

      note.reviewCount = Math.min(MAX_COUNTED_REVIEWS, cur + 1);
      note.reviewed = true;
      const nowTs = Date.now();
      note.lastReviewedAt = nowTs;
      if (!Array.isArray(note.reviewedDates)) note.reviewedDates = [];
      if (!note.reviewedDates.includes(today)) note.reviewedDates.push(today);
      if (!Array.isArray(note.reviewLogs)) note.reviewLogs = [];
      note.reviewLogs.push({
        round: note.reviewCount,
        label: formatFullDateTime(nowTs),
        source: '랜덤',
        at: nowTs,
        elapsedMs: cleanElapsedMs || null,
      });
      note.reviewLogs = note.reviewLogs.slice(-MAX_COUNTED_REVIEWS);
    }

    const ev = ensureCardEvoState();
    ev.progress += 1;
    ev.updatedAt = Date.now();
    if (ev.progress >= EVO_TARGET_PER_TICKET) {
      const gained = Math.floor(ev.progress / EVO_TARGET_PER_TICKET);
      ev.progress = ev.progress % EVO_TARGET_PER_TICKET;
      ev.tickets += gained;
      if (typeof playSfx === 'function') {
        try { playSfx('achieve'); } catch {}
      }
      if (typeof launchConfetti === 'function') {
        try { launchConfetti(false, 'SR'); } catch {}
      }
      if (typeof showToast === 'function') {
        showToast(`🧬 랜덤 오답 복습 ${EVO_TARGET_PER_TICKET}문제 완료! 포켓몬 [카드 진화권 +${gained}개] 획득! (보유 ${ev.tickets}개)`, 'amber');
      }
    } else if (typeof showToast === 'function') {
      const revSuffix = note ? ` · ${note.reviewCount}회 복습` : '';
      showToast(`✨ 진화 에너지 충전! (${ev.progress}/${EVO_TARGET_PER_TICKET}${revSuffix})`, 'sky');
    }
    if (typeof saveState === 'function') saveState();
  }

  // ---------------------------------------------------------------------------
  // 4-1. 관리자 모드: 오답 복습 횟수 직접 조절 (+/-) · 미복습 전환 · 일괄 0회 초기화
  // ---------------------------------------------------------------------------
  window.toggleWrongAdminMode = function () {
    if (wrongAdminMode) {
      wrongAdminMode = false;
      if (typeof showToast === 'function') showToast('🔒 오답노트 관리자 모드를 껐어요.', 'sky');
      if (typeof renderStage === 'function') renderStage();
      return;
    }
    requestEvoAdminAuth({
      title: '🔐 오답노트 관리자 모드 켜기',
      subtitle: '관리자 비밀번호를 입력하면 각 오답 문제의 복습 횟수(0~3회)와 상태를 직접 조절할 수 있습니다.',
      confirmLabel: '관리자 모드 ON',
      onSuccess: () => {
        wrongAdminMode = true;
        if (typeof showToast === 'function') showToast('🔓 관리자 모드 ON! 각 문제의 복습 횟수를 +/-로 조절할 수 있어요.', 'green');
        if (typeof renderStage === 'function') renderStage();
      },
    });
  };

  window.adjustWrongNoteReviewCount = function (encodedId, delta) {
    if (!wrongAdminMode || !Array.isArray(state?.wrongNotes)) return;
    const id = decodeURIComponent(encodedId);
    const note = state.wrongNotes.find((w) => w.id === id);
    if (!note) return;

    const cur = normalizeWrongNoteReviewCount(note);
    const next = Math.max(0, Math.min(MAX_COUNTED_REVIEWS, cur + Number(delta || 0)));
    if (next === cur) return;

    note.reviewCount = next;
    if (!Array.isArray(note.reviewLogs)) note.reviewLogs = [];

    if (next > cur) {
      note.reviewed = true;
      const nowTs = Date.now();
      note.lastReviewedAt = nowTs;
      note.reviewLogs = note.reviewLogs.filter((l) => l && l.round < next);
      note.reviewLogs.push({
        round: next,
        label: formatFullDateTime(nowTs),
        source: '관리자',
        at: nowTs,
      });
    } else {
      note.reviewLogs = note.reviewLogs.filter((l) => l && l.round <= next);
      if (next === 0) {
        note.lastReviewedAt = null;
      }
    }

    if (typeof saveState === 'function') saveState();
    if (window.CloudSync && typeof window.CloudSync.push === 'function') {
      window.CloudSync.push(false);
    }
    if (typeof renderStage === 'function') renderStage();
  };

  window.toggleWrongNoteReviewedAdmin = function (encodedId) {
    if (!wrongAdminMode || !Array.isArray(state?.wrongNotes)) return;
    const id = decodeURIComponent(encodedId);
    const note = state.wrongNotes.find((w) => w.id === id);
    if (!note) return;

    note.reviewed = !note.reviewed;
    if (!note.reviewed) {
      note.reviewCount = 0;
      note.reviewLogs = [];
      note.lastReviewedAt = null;
    }
    if (typeof saveState === 'function') saveState();
    if (window.CloudSync && typeof window.CloudSync.push === 'function') {
      window.CloudSync.push(false);
    }
    if (typeof renderStage === 'function') renderStage();
  };

  window.resetAllWrongReviewCountsAdmin = function () {
    if (!wrongAdminMode || !Array.isArray(state?.wrongNotes)) return;
    state.wrongNotes.forEach((w) => {
      w.reviewCount = 0;
      w.reviewLogs = [];
      w.lastReviewedAt = null;
    });
    if (typeof saveState === 'function') saveState();
    if (window.CloudSync && typeof window.CloudSync.push === 'function') {
      window.CloudSync.push(false);
    }
    if (typeof showToast === 'function') showToast('🔄 전체 오답 문제의 랜덤 복습 횟수를 0회로 초기화했어요!', 'sky');
    if (typeof renderStage === 'function') renderStage();
  };

  window.deleteWrongNoteItemAdmin = function (encodedId) {
    if (!wrongAdminMode || !Array.isArray(state?.wrongNotes)) return;
    const id = decodeURIComponent(encodedId);
    const beforeLen = state.wrongNotes.length;
    state.wrongNotes = state.wrongNotes.filter((w) => w.id !== id);
    if (state.wrongNotes.length === beforeLen) return;

    if (typeof saveState === 'function') saveState();
    if (window.CloudSync && typeof window.CloudSync.push === 'function') {
      window.CloudSync.push(false);
    }
    if (typeof showToast === 'function') showToast('🗑️ 선택한 오답노트 항목을 삭제했어요.', 'sky');
    if (typeof renderStage === 'function') renderStage();
  };

  // ---------------------------------------------------------------------------
  // 5. 카드 진화 연구소 모달 & 풀스크린 3단계 진화 변신 애니메이션
  // ---------------------------------------------------------------------------
  function injectEvolutionCss() {
    if (document.getElementById('card-evo-style-tag')) return;
    const style = document.createElement('style');
    style.id = 'card-evo-style-tag';
    style.textContent = `
      @keyframes evoPulseGlow {
        0%, 100% { transform: scale(1) rotate(0deg); filter: brightness(1) drop-shadow(0 0 12px rgba(56,189,248,0.6)); }
        25% { transform: scale(1.06) rotate(-2.5deg); filter: brightness(1.55) drop-shadow(0 0 28px rgba(250,204,21,0.95)); }
        50% { transform: scale(0.96) rotate(2.5deg); filter: brightness(2.2) drop-shadow(0 0 40px rgba(255,255,255,1)); }
        75% { transform: scale(1.09) rotate(-2deg); filter: brightness(2.8) saturate(0.2) drop-shadow(0 0 55px rgba(255,255,255,1)); }
      }
      @keyframes evoMorphFast {
        0% { transform: scale(1) rotateY(0deg); filter: brightness(4) contrast(0.3) drop-shadow(0 0 60px #fff); }
        25% { transform: scale(0.62) rotateY(180deg); filter: brightness(6) contrast(0.1) drop-shadow(0 0 90px #38bdf8); }
        50% { transform: scale(1.22) rotateY(360deg); filter: brightness(8) contrast(0.1) drop-shadow(0 0 110px #facc15); }
        75% { transform: scale(0.75) rotateY(540deg); filter: brightness(6) contrast(0.2) drop-shadow(0 0 90px #f472b6); }
        100% { transform: scale(1.16) rotateY(720deg); filter: brightness(10) drop-shadow(0 0 140px #ffffff); }
      }
      @keyframes evoRevealPop {
        0% { transform: scale(0.45) rotateY(-180deg); opacity: 0.2; filter: brightness(3.5); }
        60% { transform: scale(1.12) rotateY(12deg); opacity: 1; filter: brightness(1.3); }
        82% { transform: scale(0.97) rotateY(-4deg); filter: brightness(1.08); }
        100% { transform: scale(1) rotateY(0deg); opacity: 1; filter: brightness(1); }
      }
      @keyframes evoSpinRing {
        0% { transform: translate(-50%, -50%) rotate(0deg) scale(0.85); opacity: 0.35; }
        50% { transform: translate(-50%, -50%) rotate(180deg) scale(1.15); opacity: 0.9; }
        100% { transform: translate(-50%, -50%) rotate(360deg) scale(0.85); opacity: 0.35; }
      }
      @keyframes evoFlashBoom {
        0% { opacity: 0; }
        22% { opacity: 0.98; }
        100% { opacity: 0; }
      }
      .evo-stage-overlay {
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: radial-gradient(circle at center, #1e1b4b 0%, #090d1f 62%, #020617 100%);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 20px;
        overflow-y: auto;
      }
      .evo-ring {
        position: absolute;
        top: 50%;
        left: 50%;
        border-radius: 9999px;
        pointer-events: none;
        animation: evoSpinRing 2.2s linear infinite;
      }
      .evo-card-phase-1 {
        animation: evoPulseGlow 0.9s ease-in-out infinite;
      }
      .evo-card-phase-2 {
        animation: evoMorphFast 1.25s cubic-bezier(0.4, 0, 0.2, 1) forwards;
      }
      .evo-card-phase-3 {
        animation: evoRevealPop 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      .evo-flash-layer {
        position: fixed;
        inset: 0;
        background: #ffffff;
        pointer-events: none;
        opacity: 0;
        z-index: 10000;
      }
      .evo-flash-layer.boom {
        animation: evoFlashBoom 0.75s ease-out forwards;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function playEvolutionSynthSound(phase) {
    try {
      const ctx = typeof getAudioCtx === 'function' ? getAudioCtx() : new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;

      if (phase === 'charge') {
        const notes = [392, 440, 392, 523.25, 440, 587.33, 523.25, 659.25];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.16);
          gain.gain.setValueAtTime(0.001, now + i * 0.16);
          gain.gain.linearRampToValueAtTime(0.14, now + i * 0.16 + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.15);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.16);
          osc.stop(now + i * 0.16 + 0.16);
        });
      } else if (phase === 'morph') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(1240, now + 1.15);
        gain.gain.setValueAtTime(0.03, now);
        gain.gain.linearRampToValueAtTime(0.16, now + 0.9);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.22);
      } else if (phase === 'fanfare') {
        const fanfare = [
          { f: 523.25, t: 0, d: 0.14 },
          { f: 659.25, t: 0.12, d: 0.14 },
          { f: 783.99, t: 0.24, d: 0.16 },
          { f: 1046.5, t: 0.4, d: 0.55 },
        ];
        fanfare.forEach((n) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(n.f, now + n.t);
          gain.gain.setValueAtTime(0.18, now + n.t);
          gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + n.t);
          osc.stop(now + n.t + n.d + 0.02);
        });
      }
    } catch {}
  }

  function requestEvoAdminAuth({ title, subtitle, confirmLabel, onSuccess }) {
    if (typeof window.openAdminPasswordModal === 'function') {
      window.openAdminPasswordModal({
        title,
        subtitle,
        confirmLabel: confirmLabel || '확인',
        onVerified: onSuccess,
      });
      return;
    }
    if (typeof window.openAdminPasswordGate === 'function') {
      window.openAdminPasswordGate({
        title,
        description: subtitle,
        confirmText: confirmLabel || '확인',
        onSuccess,
      });
      return;
    }
    if (typeof showToast === 'function') {
      showToast('관리자 인증 모달을 찾을 수 없어요.', 'rose');
    }
  }

  // 관리자 비밀번호 인증으로 테스트/보너스용 카드 진화권 +1회 지급
  window.grantCardEvoTicketWithAdminPw = function (delta = 1, reopenLab = false) {
    const amount = Math.max(1, Number(delta) || 1);
    requestEvoAdminAuth({
      title: '🔐 관리자: 카드 진화권 지급',
      subtitle: `관리자 비밀번호를 입력하면 테스트·보너스용 포켓몬 카드 진화권이 +${amount}회 추가됩니다.`,
      confirmLabel: `진화권 +${amount}회 지급`,
      onSuccess: () => {
        const ev = ensureCardEvoState();
        ev.tickets += amount;
        ev.updatedAt = Date.now();
        if (typeof saveState === 'function') saveState();
        if (window.CloudSync && typeof window.CloudSync.push === 'function') {
          window.CloudSync.push(false);
        }
        if (typeof playSfx === 'function') {
          try { playSfx('achieve'); } catch {}
        }
        if (typeof showToast === 'function') {
          showToast(`🧬 관리자 권한으로 카드 진화권 +${amount}회를 지급했어요! (보유 ${ev.tickets}회)`, 'green');
        }
        if (typeof renderStage === 'function') renderStage();
        if (reopenLab) {
          setTimeout(() => renderCardEvolutionLabModal(), 60);
        }
      },
    });
  };

  window.openCardEvolutionLabModal = function () {
    evoFilterTier = 'ALL';
    evoFilterMatch = 'ALL';
    evoSearchQuery = '';
    evoSelectedSourceId = '';
    ensurePokemonPoolLoadedForEvo();
    renderCardEvolutionLabModal();
  };

  window.setEvoFilter = function (tier, query, matchType) {
    if (typeof tier === 'string') evoFilterTier = tier;
    if (typeof query === 'string') evoSearchQuery = query;
    if (typeof matchType === 'string') evoFilterMatch = matchType;
    renderCardEvolutionLabModal();
  };

  window.selectEvoSourceCard = function (encodedId) {
    evoSelectedSourceId = decodeURIComponent(encodedId);
    renderCardEvolutionLabModal();
  };

  function renderCardEvolutionLabModal() {
    if (typeof openModal !== 'function') return;
    const ev = ensureCardEvoState();
    const evolvable = getEvolvableOwnedCards();
    const q = evoSearchQuery.trim().toLowerCase();

    const cntPoke = evolvable.filter((i) => i.matchType === 'same_pokemon').length;
    const cntSet = evolvable.filter((i) => i.matchType === 'same_set').length;
    const cntMyst = evolvable.filter((i) => i.matchType === 'mystery').length;

    const filtered = evolvable.filter((item) => {
      if (evoFilterTier !== 'ALL' && item.source.tier !== evoFilterTier) return false;
      if (evoFilterMatch !== 'ALL' && item.matchType !== evoFilterMatch) return false;
      if (!q) return true;
      return item.koName.toLowerCase().includes(q) || String(item.source.name || '').toLowerCase().includes(q);
    });

    const selectedEntry = filtered.find((item) => item.source.id === evoSelectedSourceId)
      || evolvable.find((item) => item.source.id === evoSelectedSourceId)
      || null;

    const canEvolveNow = ev.tickets > 0 && Boolean(selectedEntry);

    openModal(`
      <div id="card-evo-lab-modal">
        <div class="flex items-start justify-between flex-wrap gap-2 mb-4">
          <div>
            <span class="inline-block px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-extrabold mb-1.5">
              🧬 오답노트 복습 전용 보상 · 브로드 진화 (포켓몬/계열 · 같은 팩 · 미스터리 RR~SAR!)
            </span>
            <h3 class="text-2xl font-extrabold text-slate-800">✨ 포켓몬 카드 진화 연구소</h3>
            <p class="text-xs font-bold text-slate-500 mt-0.5">
              보유 중인 모든 <b>C · U · R</b> 카드를 <b>RR · AR · SR · SAR</b> 카드로 멋지게 진화시킬 수 있어요!
            </p>
          </div>
          <div class="px-4 py-2 rounded-2xl border-2 ${ev.tickets > 0 ? 'bg-amber-50 border-amber-400 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-600'} text-right">
            <div class="text-[11px] font-extrabold">보유 진화권</div>
            <div class="text-xl font-extrabold">${ev.tickets}회 <span class="text-xs font-bold opacity-75">(${ev.progress}/${EVO_TARGET_PER_TICKET})</span></div>
          </div>
        </div>

        ${selectedEntry ? `
          <div class="mb-4 p-4 rounded-2xl bg-gradient-to-r from-indigo-50 via-purple-50 to-amber-50 border-2 border-purple-300 flex items-center justify-between flex-wrap gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <img src="${selectedEntry.source.image}" alt="${escapeHtml(selectedEntry.source.name)}" class="w-16 h-22 object-cover rounded-xl border-2 border-purple-300 shadow shrink-0" />
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap mb-0.5">
                  <span class="px-2 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-extrabold">${selectedEntry.matchBadge}</span>
                  <span class="text-xs font-extrabold text-purple-700">보유 ${selectedEntry.source.count || 1}장</span>
                </div>
                <div class="text-lg font-extrabold text-slate-800 truncate">${escapeHtml(selectedEntry.koName)} <span class="text-xs text-slate-500">(${selectedEntry.source.tier})</span></div>
                <div class="flex flex-wrap gap-1 mt-1">
                  ${['RR', 'AR', 'SR', 'SAR'].filter((t) => selectedEntry.tierCounts[t] > 0).map((t) => `
                    <span class="px-2 py-0.5 rounded-md bg-white border border-purple-200 text-[11px] font-extrabold text-purple-800">
                      ${t} ${selectedEntry.tierCounts[t].toLocaleString()}종
                    </span>
                  `).join('')}
                </div>
                <div class="text-[11px] font-bold text-slate-500 mt-1">
                  ※ ${escapeHtml(selectedEntry.matchDesc)}
                </div>
              </div>
            </div>
            <button type="button" ${!canEvolveNow ? 'disabled' : ''}
              onclick="executeSelectedCardEvolution('${encodeURIComponent(selectedEntry.source.id)}')"
              class="px-6 py-3.5 rounded-2xl font-extrabold text-base shadow-lg transition ${
                canEvolveNow
                  ? 'bg-gradient-to-r from-purple-600 via-pink-500 to-amber-500 hover:from-purple-700 hover:to-amber-600 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }">
              ${ev.tickets > 0 ? '⚡ 지금 진화시키기! (진화권 -1)' : `🔒 오답 ${EVO_TARGET_PER_TICKET}문제 풀어 진화권 모으기`}
            </button>
          </div>
        ` : `
          <div class="mb-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-extrabold text-slate-600 text-center">
            👇 아래에서 진화시킬 <b>C · U · R</b> 카드를 선택해 주세요! (총 <b>${evolvable.length}종</b> 가능 · 포켓몬/계열 ${cntPoke} · 같은 팩 ${cntSet} · 미스터리 ${cntMyst})
          </div>
        `}

        <div class="flex flex-wrap gap-1.5 mb-2.5">
          ${[
            { key: 'ALL', label: `전체 (${evolvable.length})` },
            { key: 'same_pokemon', label: `🧬 포켓몬·계열 (${cntPoke})` },
            { key: 'same_set', label: `📦 같은 팩 (${cntSet})` },
            { key: 'mystery', label: `🌌 미스터리 (${cntMyst})` },
          ].map((m) => `
            <button type="button" onclick="setEvoFilter('${evoFilterTier}', '${escapeHtml(evoSearchQuery)}', '${m.key}')"
              class="px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                evoFilterMatch === m.key ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }">${m.label}</button>
          `).join('')}
        </div>

        <div class="flex flex-wrap gap-2 mb-3">
          <input type="search" value="${escapeHtml(evoSearchQuery)}"
            oninput="setEvoFilter('${evoFilterTier}', this.value, '${evoFilterMatch}')"
            placeholder="🔍 진화할 포켓몬 이름 검색 (예: 피카츄, 파이리, 이브이...)"
            class="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-800" />
          <div class="flex gap-1">
            ${['ALL', 'R', 'U', 'C'].map((t) => `
              <button type="button" onclick="setEvoFilter('${t}', '${escapeHtml(evoSearchQuery)}', '${evoFilterMatch}')"
                class="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                  evoFilterTier === t ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }">${t === 'ALL' ? '전체' : t}</button>
            `).join('')}
          </div>
        </div>

        ${filtered.length === 0 ? `
          <div class="py-10 text-center text-sm font-bold text-slate-400">
            ${getCardPoolSafe().length === 0
              ? '⏳ 전체 카드 도감(pokemon_cards.js)을 불러오는 중이에요! 잠시만 기다려 주세요...'
              : evolvable.length === 0
                ? '보유 중인 C·U·R 카드가 아직 없어요. 카드팩을 열어 카드를 모아 보세요!'
                : '검색 조건에 맞는 진화 가능 카드가 없어요.'}
          </div>
        ` : `
          <div class="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-[42vh] overflow-y-auto pr-1">
            ${filtered.slice(0, 80).map((item) => {
              const isSel = item.source.id === evoSelectedSourceId;
              const badgeCls = item.matchType === 'same_pokemon'
                ? 'bg-amber-400 text-slate-950'
                : item.matchType === 'same_set'
                  ? 'bg-sky-400 text-slate-950'
                  : 'bg-purple-500 text-white';
              const shortTag = item.matchType === 'same_pokemon' ? '🧬계열' : item.matchType === 'same_set' ? '📦동일팩' : '🌌랜덤';
              return `
                <button type="button" onclick="selectEvoSourceCard('${encodeURIComponent(item.source.id)}')"
                  class="p-2 rounded-2xl border-2 text-center transition cursor-pointer relative ${
                    isSel ? 'bg-purple-50 border-purple-500 ring-2 ring-purple-300 shadow' : 'bg-white border-slate-200 hover:border-purple-300'
                  }">
                  <span class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-slate-900/85 text-white text-[10px] font-extrabold">${item.source.tier} ×${item.source.count || 1}</span>
                  <span class="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md ${badgeCls} text-[10px] font-extrabold">${shortTag}</span>
                  <img src="${item.source.image}" alt="${escapeHtml(item.source.name)}" loading="lazy" class="w-full aspect-[5/7] object-cover rounded-lg mb-1.5" />
                  <div class="text-[11px] font-extrabold text-slate-800 truncate">${escapeHtml(item.koName)}</div>
                  <div class="text-[10px] font-bold text-purple-600">후보 ${item.targets.length.toLocaleString()}종</div>
                </button>
              `;
            }).join('')}
          </div>
        `}

        <div class="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between flex-wrap gap-2">
          <span class="text-xs font-bold text-slate-400">누적 진화 성공: ${ev.totalEvolved}회</span>
          <div class="flex items-center gap-2">
            <button type="button" onclick="grantCardEvoTicketWithAdminPw(1, true)"
              class="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-xs font-extrabold cursor-pointer">
              🔐 관리자: 진화권 +1
            </button>
            <button type="button" onclick="closeModal()" class="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer">닫기</button>
          </div>
        </div>
      </div>
    `);
  }

  window.executeSelectedCardEvolution = function (encodedId) {
    if (isEvolutionPlaying) return;
    const ev = ensureCardEvoState();
    if (ev.tickets <= 0) {
      if (typeof showToast === 'function') showToast(`진화권이 부족해요! 오답노트에서 ${EVO_TARGET_PER_TICKET}문제를 맞혀 진화권을 모아 보세요.`, 'amber');
      return;
    }

    const sourceId = decodeURIComponent(encodedId);
    const evolvable = getEvolvableOwnedCards();
    const entry = evolvable.find((item) => item.source.id === sourceId);
    if (!entry) {
      if (typeof showToast === 'function') showToast('선택한 카드를 찾을 수 없어요.', 'rose');
      return;
    }

    const album = loadAlbumSafe();
    const ownedSrc = album[sourceId];
    if (!ownedSrc || (ownedSrc.count || 0) <= 0) {
      if (typeof showToast === 'function') showToast('보유 중인 카드가 아니에요.', 'rose');
      return;
    }

    const targetCard = pickWeightedEvolutionTarget(entry.targets, album);
    const isNewCard = !album[targetCard.id];
    const sourceSnapshot = { ...ownedSrc };

    ev.tickets = Math.max(0, ev.tickets - 1);
    ev.totalEvolved += 1;
    ev.updatedAt = Date.now();

    if ((ownedSrc.count || 1) > 1) {
      ownedSrc.count -= 1;
    } else {
      delete album[sourceId];
    }

    const nowIso = new Date().toISOString();
    if (album[targetCard.id]) {
      album[targetCard.id].count = (album[targetCard.id].count || 1) + 1;
      album[targetCard.id].lastObtainedAt = nowIso;
    } else {
      album[targetCard.id] = {
        ...targetCard,
        count: 1,
        firstObtainedAt: nowIso,
        lastObtainedAt: nowIso,
      };
    }

    ev.history.unshift({
      date: typeof getTodayKey === 'function' ? getTodayKey() : nowIso.slice(0, 10),
      fromName: sourceSnapshot.name,
      fromTier: sourceSnapshot.tier,
      toName: targetCard.name,
      toTier: targetCard.tier,
      toId: targetCard.id,
      at: Date.now(),
    });
    ev.history = ev.history.slice(0, 30);

    saveAlbumSafe(album);
    if (typeof saveState === 'function') saveState();
    if (window.CloudSync && typeof window.CloudSync.push === 'function') {
      window.CloudSync.push(false);
    }

    if (typeof closeModal === 'function') closeModal();
    playEvolutionCinematic(sourceSnapshot, targetCard, isNewCard);
  };

  function playEvolutionCinematic(sourceCard, targetCard, isNewCard) {
    injectEvolutionCss();
    isEvolutionPlaying = true;

    const srcKo = typeof getKoreanCardName === 'function' ? getKoreanCardName(sourceCard.name) : sourceCard.name;
    const dstKo = typeof getKoreanCardName === 'function' ? getKoreanCardName(targetCard.name) : targetCard.name;
    const dstTierLabel = typeof getKoreanTierLabel === 'function' ? getKoreanTierLabel(targetCard.tier) : targetCard.tier;
    const estPrice = typeof getEstimatedPriceKrw === 'function' ? getEstimatedPriceKrw(targetCard) : 0;
    const priceStr = estPrice > 0 && typeof formatKrw === 'function' ? formatKrw(estPrice) : '';

    const overlay = document.createElement('div');
    overlay.id = 'pokemon-evo-cinematic-overlay';
    overlay.className = 'evo-stage-overlay';
    overlay.innerHTML = `
      <div class="evo-flash-layer" id="evo-flash-layer"></div>

      <div class="relative w-full max-w-md flex flex-col items-center text-center">
        <div id="evo-phase-badge" class="mb-4 px-4 py-1.5 rounded-full bg-sky-500/20 border border-sky-400/50 text-sky-200 text-xs sm:text-sm font-extrabold tracking-wide">
          ✨ EVOLUTION · 진화 시작!
        </div>

        <div class="relative w-64 sm:w-72 h-92 flex items-center justify-center my-2">
          <div class="evo-ring w-72 h-72 border-4 border-sky-400/40 border-t-amber-300"></div>
          <div class="evo-ring w-56 h-56 border-4 border-pink-400/35 border-b-sky-300" style="animation-direction: reverse; animation-duration: 1.5s;"></div>
          <img id="evo-card-visual" src="${sourceCard.image}" alt="${escapeHtml(sourceCard.name)}"
            class="relative z-10 w-56 sm:w-64 rounded-2xl shadow-2xl border-4 border-sky-300/80 evo-card-phase-1" />
        </div>

        <h3 id="evo-stage-headline" class="mt-5 text-2xl sm:text-3xl font-extrabold text-white drop-shadow">
          어라...? ${escapeHtml(srcKo)}의 상태가...!
        </h3>
        <p id="evo-stage-sub" class="mt-2 text-sm sm:text-base font-bold text-sky-200/90">
          ${sourceCard.tier} 등급 카드가 눈부신 빛을 내기 시작했어요!
        </p>

        <div id="evo-result-actions" class="hidden mt-6 flex items-center justify-center gap-3 flex-wrap">
          <button type="button" id="evo-close-btn"
            class="px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-extrabold text-lg shadow-xl cursor-pointer transition">
            🎉 멋져요! 앨범에 담기
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    playEvolutionSynthSound('charge');

    setTimeout(() => {
      const img = document.getElementById('evo-card-visual');
      const head = document.getElementById('evo-stage-headline');
      const sub = document.getElementById('evo-stage-sub');
      if (img) img.className = 'relative z-10 w-56 sm:w-64 rounded-2xl shadow-2xl border-4 border-amber-300 evo-card-phase-2';
      if (head) head.textContent = '⚡ 눈부신 빛에 감싸여 진화하는 중!!';
      if (sub) sub.textContent = '과연 어떤 상위 등급 카드로 변신할까요?!';
      playEvolutionSynthSound('morph');
    }, 1500);

    setTimeout(() => {
      const flash = document.getElementById('evo-flash-layer');
      const img = document.getElementById('evo-card-visual');
      const badge = document.getElementById('evo-phase-badge');
      const head = document.getElementById('evo-stage-headline');
      const sub = document.getElementById('evo-stage-sub');
      const actions = document.getElementById('evo-result-actions');

      if (flash) flash.classList.add('boom');
      if (img) {
        img.src = targetCard.image;
        img.alt = targetCard.name;
        img.className = `relative z-10 w-60 sm:w-68 rounded-2xl shadow-2xl border-4 ${
          targetCard.tier === 'SAR' ? 'border-pink-400' : targetCard.tier === 'SR' ? 'border-amber-300' : 'border-sky-300'
        } evo-card-phase-3`;
      }
      if (badge) {
        badge.className = 'mb-4 px-4 py-1.5 rounded-full bg-amber-400 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg';
        badge.textContent = `${isNewCard ? '✨ NEW 도감 등록! · ' : ''}${dstTierLabel} 진화 성공!`;
      }
      if (head) {
        head.innerHTML = `🎊 축하해요! <span class="text-amber-300">${escapeHtml(dstKo)}</span>(으)로 진화했어요!`;
      }
      if (sub) {
        sub.innerHTML = `<b>${sourceCard.tier}</b> → <b class="text-amber-300">${targetCard.tier}</b> 등급 업그레이드 완료! ${priceStr ? `· 추정 가치 <b>${priceStr}</b>` : ''}`;
      }
      if (actions) actions.classList.remove('hidden');

      playEvolutionSynthSound('fanfare');
      if (typeof launchConfetti === 'function') {
        try { launchConfetti(targetCard.tier === 'SAR', targetCard.tier); } catch {}
      }

      const closeBtn = document.getElementById('evo-close-btn');
      if (closeBtn) {
        closeBtn.onclick = () => {
          overlay.remove();
          isEvolutionPlaying = false;
          if (typeof updateSidebarUI === 'function') updateSidebarUI();
          if (typeof renderStage === 'function') renderStage();
        };
      }
    }, 2750);
  }

  // ---------------------------------------------------------------------------
  // 6. 오답노트 화면 업그레이드 (미복습 정답 가림막 유지 + 스펠 빌더 복습 + 진화 배너 + 균등 랜덤 복습)
  // ---------------------------------------------------------------------------
  function getSpellBuilderWrongCount() {
    const notes = Array.isArray(state?.wrongNotes) ? state.wrongNotes : [];
    return notes.filter((w) => !w.reviewed && (w.inputType === 'spelling' || String(w.type || '').includes('스펠'))).length;
  }

  function buildWrongReviewLogHtml(w, rc) {
    const dotsHtml = [1, 2, 3].map((step) => {
      const done = rc >= step;
      const cls = done
        ? (step === 3 ? 'bg-purple-400 border-purple-300 shadow-sm' : step === 2 ? 'bg-amber-400 border-amber-300 shadow-sm' : 'bg-emerald-400 border-emerald-300 shadow-sm')
        : 'bg-slate-400/20 border-slate-400/40';
      return `<span class="w-2.5 h-2.5 rounded-full border ${cls} inline-block" title="랜덤 ${step}회 복습"></span>`;
    }).join('');

    const rows = [];
    const wrongMs = getWrongElapsedMs(w);
    const wrongSecStr = formatSecBrief(wrongMs);
    const wrongChoiceStr = formatWrongChoiceDisplay(w);

    // 1) 오답 발생 일시 + 소요 시간 + 눌렀던 오답
    const wrongTs = extractWrongCreatedTs(w);
    const wrongTimeStr = wrongTs
      ? formatFullDateTime(wrongTs)
      : (w.date ? `${formatDateOnlyFull(w.date)} --:--` : '기록 없음');
    rows.push(`
      <div class="flex items-center justify-between gap-2 text-[11px] font-bold">
        <span class="text-rose-500 shrink-0">📌 오답</span>
        <span class="opacity-90 tabular-nums text-right">${escapeHtml(wrongTimeStr)}${wrongSecStr ? ` <span class="text-indigo-400 font-extrabold">(${escapeHtml(wrongSecStr)})</span>` : ''}</span>
      </div>
    `);
    if (w.reviewed && wrongChoiceStr) {
      rows.push(`
        <div class="text-[10.5px] font-bold text-rose-400 pl-3 truncate" title="${escapeHtml(wrongChoiceStr)}">
          ↳ 선택: ${escapeHtml(wrongChoiceStr)}
        </div>
      `);
    }

    // 1-2) 재오답 이력(2회 이상 틀린 기록이 있는 경우 최근 2건 표시)
    const retryWrongs = Array.isArray(w.wrongHistory) ? w.wrongHistory.slice(1).slice(-2) : [];
    retryWrongs.forEach((rw) => {
      const rwTime = rw.at ? formatFullDateTime(rw.at) : '';
      const rwSec = formatSecBrief(rw.elapsedMs);
      const rwChoice = w.reviewed ? formatWrongChoiceDisplay(w, rw.userAnswer, rw.selectedIdx) : '';
      rows.push(`
        <div class="flex items-center justify-between gap-2 text-[10.5px] font-bold">
          <span class="text-rose-400 shrink-0">❌ 재오답</span>
          <span class="opacity-85 tabular-nums text-right">${escapeHtml(rwTime)}${rwSec ? ` <span class="text-indigo-400 font-extrabold">(${escapeHtml(rwSec)})</span>` : ''}</span>
        </div>
      `);
      if (rwChoice) {
        rows.push(`
          <div class="text-[10px] font-bold text-rose-400/90 pl-3 truncate" title="${escapeHtml(rwChoice)}">
            ↳ 선택: ${escapeHtml(rwChoice)}
          </div>
        `);
      }
    });

    // 2) 미복습 1차 해결 일시 + 소요 시간
    if (w.reviewed) {
      const clearTimeStr = w.firstClearedAt
        ? formatFullDateTime(w.firstClearedAt)
        : (Array.isArray(w.reviewedDates) && w.reviewedDates.length > 0
          ? `${formatDateOnlyFull(w.reviewedDates[0])} --:--`
          : '해결 완료');
      const clearSecStr = formatSecBrief(w.firstClearMs);
      rows.push(`
        <div class="flex items-center justify-between gap-2 text-[11px] font-bold">
          <span class="text-sky-500 shrink-0">✅ 1차</span>
          <span class="opacity-90 tabular-nums text-right">${escapeHtml(clearTimeStr)}${clearSecStr ? ` <span class="text-sky-400 font-extrabold">(${escapeHtml(clearSecStr)})</span>` : ''}</span>
        </div>
      `);
    }

    // 3) 랜덤 복습 1~3회 상세 일시 + 소요 시간 로그
    const logs = Array.isArray(w.reviewLogs)
      ? w.reviewLogs.filter((l) => l && typeof l === 'object')
      : [];
    if (logs.length > 0) {
      logs.forEach((l) => {
        const round = Number(l.round) || 1;
        const rIcon = round >= 3 ? '⭐' : round === 2 ? '🔥' : '🎲';
        const rColor = round >= 3 ? 'text-purple-500' : round === 2 ? 'text-amber-500' : 'text-emerald-500';
        const timeStr = l.at ? formatFullDateTime(l.at) : String(l.label || '').replace(/^관리자\s*/, '');
        const secStr = formatSecBrief(l.elapsedMs);
        const isAdmin = l.source === '관리자' || String(l.label || '').startsWith('관리자');
        rows.push(`
          <div class="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span class="${rColor} shrink-0">${rIcon} ${round}회${isAdmin ? '<span class="opacity-65 text-[10px]">(관)</span>' : ''}</span>
            <span class="opacity-90 tabular-nums text-right">${escapeHtml(timeStr)}${secStr ? ` <span class="text-emerald-400 font-extrabold">(${escapeHtml(secStr)})</span>` : ''}</span>
          </div>
        `);
      });
    } else if (rc > 0) {
      const fallbackStr = w.lastReviewedAt
        ? formatFullDateTime(w.lastReviewedAt)
        : (Array.isArray(w.reviewedDates) && w.reviewedDates.length > 0
          ? `${formatDateOnlyFull(w.reviewedDates[w.reviewedDates.length - 1])} --:--`
          : '완료');
      rows.push(`
        <div class="flex items-center justify-between gap-2 text-[11px] font-bold">
          <span class="text-emerald-500 shrink-0">🎲 ${rc}회</span>
          <span class="opacity-90 tabular-nums">${escapeHtml(fallbackStr)}</span>
        </div>
      `);
    } else {
      rows.push(`
        <div class="flex items-center justify-between gap-2 text-[11px] font-bold opacity-65">
          <span class="shrink-0">🎲 랜덤</span>
          <span>0회 (복습 대기)</span>
        </div>
      `);
    }

    const encId = encodeURIComponent(w.id);
    const adminControlsHtml = wrongAdminMode ? `
      <div class="mt-1.5 pt-1.5 border-t border-slate-400/30 flex items-center justify-between gap-1">
        <button type="button" onclick="adjustWrongNoteReviewCount('${encId}', -1)" ${rc <= 0 ? 'disabled' : ''}
          class="w-6 h-6 rounded-md bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-500 text-xs font-extrabold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed">−</button>
        <span class="text-[11px] font-extrabold tabular-nums px-1">${rc}회</span>
        <button type="button" onclick="adjustWrongNoteReviewCount('${encId}', 1)" ${rc >= MAX_COUNTED_REVIEWS ? 'disabled' : ''}
          class="w-6 h-6 rounded-md bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-500 text-xs font-extrabold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed">+</button>
        <button type="button" onclick="toggleWrongNoteReviewedAdmin('${encId}')"
          class="ml-0.5 px-1.5 h-6 rounded-md bg-slate-500/20 hover:bg-slate-500/35 border border-slate-400/40 text-[10px] font-extrabold cursor-pointer">
          ${w.reviewed ? '미복습' : '완료'}
        </button>
        <button type="button" onclick="deleteWrongNoteItemAdmin('${encId}')" title="이 오답 삭제"
          class="px-1.5 h-6 rounded-md bg-rose-500/20 hover:bg-rose-500/40 border border-rose-400/50 text-rose-500 text-[10px] font-extrabold cursor-pointer">
          🗑️
        </button>
      </div>
    ` : '';

    return `
      <div class="shrink-0 w-full sm:w-auto sm:min-w-[248px] sm:max-w-[275px] px-3.5 py-2.5 rounded-2xl border ${wrongAdminMode ? 'border-amber-400/60 bg-amber-500/10' : 'border-slate-300/40 bg-slate-500/10'} flex flex-col gap-1.5">
        <div class="flex items-center justify-between gap-2 pb-1 border-b border-slate-400/25">
          <span class="text-[11px] font-extrabold opacity-85">📋 상세 복습 로그 · ${rc}/${MAX_COUNTED_REVIEWS}</span>
          <span class="flex items-center gap-1">${dotsHtml}</span>
        </div>
        <div class="space-y-1 leading-tight">
          ${rows.join('')}
        </div>
        ${adminControlsHtml}
      </div>
    `;
  }

  window.triggerSpellWrongReviewFromEvo = function () {
    if (typeof window.startWrongSpellBuilderReview === 'function') return window.startWrongSpellBuilderReview();
    if (typeof window.startSpellBuilderWrongReview === 'function') return window.startSpellBuilderWrongReview();
    if (typeof window.retrySpellBuilderWrongNotes === 'function') return window.retrySpellBuilderWrongNotes();
    // 별도 함수가 없으면 스펠 오답만 모아서 바로 복습 시작
    const spellNotes = (state?.wrongNotes || []).filter((w) => !w.reviewed && (w.inputType === 'spelling' || String(w.type || '').includes('스펠')));
    if (spellNotes.length === 0) {
      if (typeof showToast === 'function') showToast('복습할 스펠 빌더 오답이 없어요!', 'green');
      return;
    }
    const qs = spellNotes.slice(0, 10).map((w, i) => convertWrongNoteToQuestion(w, i));
    quizSession = {
      mode: 'wrong',
      wrongReviewKind: 'unreviewed',
      title: `🧩 스펠 빌더 오답 복습 (${qs.length}문제)`,
      questions: qs,
      index: 0,
      selected: null,
      typedAnswer: '',
      showHint: false,
      isAnswered: false,
      isRetrying: false,
      firstTryCorrectCount: 0,
      wrongIndices: new Set(),
      completed: false,
      earnedPacks: 0,
    };
    if (typeof renderStage === 'function') renderStage();
  };

  function renderEnhancedWrongNotes(root) {
    try { migrateExistingWrongNotesToZeroOnce(); } catch (e) { console.warn('[CardEvolution] migrate skip:', e); }
    try { sanitizeAndDeduplicateWrongNotes(); } catch (e) { console.warn('[CardEvolution] sanitize skip:', e); }
    try { ensurePokemonPoolLoadedForEvo(); } catch (e) { console.warn('[CardEvolution] pool load skip:', e); }

    const notes = Array.isArray(state?.wrongNotes) ? state.wrongNotes : [];
    const unrevCount = notes.filter((n) => !n.reviewed).length;
    const revCount = notes.length - unrevCount;
    const countableCount = notes.filter((n) => (n.reviewCount || 0) < MAX_COUNTED_REVIEWS).length;
    const spellWrongCount = getSpellBuilderWrongCount();

    const ev = ensureCardEvoState();
    const evoPct = Math.min(100, Math.round((ev.progress / EVO_TARGET_PER_TICKET) * 100));
    let poolReady = false;
    let evolvableCount = 0;
    try {
      poolReady = getCardPoolSafe().length > 0;
      evolvableCount = poolReady ? getEvolvableOwnedCards().length : 0;
    } catch (e) {
      console.warn('[CardEvolution] 진화 후보 계산 경고:', e);
    }
    const evolvableText = poolReady ? `진화 가능 ${evolvableCount}종` : '도감 불러오는 중...';

    root.innerHTML = `
      <section class="space-y-5">
        <!-- 🧬 오답노트 전용 포켓몬 카드 진화 미션 배너 -->
        <div class="bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900 text-white rounded-3xl border-2 border-purple-400/60 p-6 shadow-md">
          <div class="flex items-center justify-between flex-wrap gap-4">
            <div class="min-w-0 flex-1">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/30 border border-purple-300/40 text-purple-100 text-xs font-extrabold mb-2">
                <span>🧬 오답노트 전용 진화 미션</span>
                <span class="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">보유 진화권 ${ev.tickets}회</span>
              </div>
              <h3 class="text-xl sm:text-2xl font-extrabold text-white">오답노트 ${EVO_TARGET_PER_TICKET}문제 복습마다 내 포켓몬 카드 진화!</h3>
              <p class="text-xs sm:text-sm font-bold text-purple-100/85 mt-1">
                <b>랜덤 복습</b>으로 문제를 맞힐 때부터 <b>1회 · 2회 · 3회</b> 카운팅 & 진화 에너지가 차올라요! (처음 미복습 풀이는 0회 · ${evolvableText})
              </p>
              <div class="mt-3 max-w-md">
                <div class="flex items-center justify-between text-xs font-extrabold text-amber-200 mb-1">
                  <span>다음 진화권까지 오답 복습 에너지</span>
                  <span>${ev.progress} / ${EVO_TARGET_PER_TICKET}문제</span>
                </div>
                <div class="w-full h-2.5 bg-slate-950/60 rounded-full overflow-hidden border border-purple-400/30">
                  <div class="h-full bg-gradient-to-r from-sky-400 via-pink-400 to-amber-300 rounded-full transition-all duration-300" style="width:${evoPct}%"></div>
                </div>
              </div>
            </div>
            <div class="shrink-0 flex flex-col items-stretch gap-2">
              <button type="button" onclick="openCardEvolutionLabModal()"
                class="px-6 py-4 rounded-2xl font-extrabold text-base shadow-lg transition cursor-pointer ${
                  ev.tickets > 0
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 animate-pulse'
                    : 'bg-white/15 hover:bg-white/25 border border-purple-300/50 text-white'
                }">
                ${ev.tickets > 0 ? `⚡ 카드 진화하기! (${ev.tickets}회)` : '🧬 진화 연구소 구경하기'}
              </button>
              <button type="button" onclick="grantCardEvoTicketWithAdminPw(1, false)"
                class="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-purple-300/40 text-purple-100 text-xs font-extrabold cursor-pointer transition">
                🔐 관리자: 진화권 +1
              </button>
            </div>
          </div>
        </div>

        <!-- 📕 오답노트 본문 + 편중 없는 랜덤 추가 복습 -->
        <div class="bg-white rounded-3xl border-2 border-skyNote-200 p-7 shadow-sm">
          <div class="flex items-center justify-between flex-wrap gap-3 mb-5">
            <div>
              <h2 class="text-3xl font-extrabold text-slate-800">📕 오답노트 (${notes.length}개)</h2>
              <p class="text-sm font-bold text-slate-500 mt-1">
                미복습 <b class="text-rose-600">${unrevCount}개</b> · 복습 완료 <b class="text-emerald-600">${revCount}개</b> · 카운트 가능(3회 미만) <b class="text-indigo-600">${countableCount}개</b>
              </p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              ${wrongAdminMode ? `
                <button type="button" onclick="resetAllWrongReviewCountsAdmin()"
                  class="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-xs font-extrabold cursor-pointer">
                  🔄 전체 횟수 0회로
                </button>
              ` : ''}
              <button type="button" onclick="toggleWrongAdminMode()"
                class="px-3.5 py-2 rounded-xl border text-xs font-extrabold cursor-pointer transition ${
                  wrongAdminMode
                    ? 'bg-amber-500 hover:bg-amber-600 border-amber-400 text-white shadow'
                    : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                }">
                ${wrongAdminMode ? '🔓 관리자 모드: ON' : '🔐 관리자 모드: OFF'}
              </button>
            </div>
          </div>

          ${notes.length > 0 ? `
            <div class="mb-6 p-4 rounded-2xl bg-skyNote-50/80 border border-skyNote-200 flex items-center justify-between flex-wrap gap-3">
              <div class="text-xs sm:text-sm font-extrabold text-slate-700">
                🎲 <b>편중 없는 고른 랜덤 복습:</b> 처음 미복습 풀이는 0회, <b>랜덤 복습</b>으로 풀 때부터 1·2·3회 카운팅돼요!
              </div>
              <div class="flex items-center gap-2 flex-wrap">
                ${spellWrongCount > 0 ? `
                  <button type="button" onclick="triggerSpellWrongReviewFromEvo()"
                    class="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs sm:text-sm font-extrabold shadow cursor-pointer">
                    🧩 스펠 빌더 오답 ${spellWrongCount}문제 복습
                  </button>
                ` : ''}
                ${unrevCount > 0 ? `
                  <button type="button" onclick="startBalancedWrongReview(${Math.min(10, unrevCount)}, 'unreviewed')"
                    class="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-extrabold shadow cursor-pointer">
                    🔥 미복습 ${Math.min(10, unrevCount)}문제 다시 풀기
                  </button>
                ` : ''}
                <button type="button" onclick="startBalancedWrongReview(5, 'all')"
                  class="px-4 py-2.5 rounded-xl bg-skyNote-600 hover:bg-skyNote-700 text-white text-xs sm:text-sm font-extrabold shadow cursor-pointer">
                  🎲 랜덤 추가 복습 (5문제)
                </button>
                ${notes.length >= 6 ? `
                  <button type="button" onclick="startBalancedWrongReview(${Math.min(10, notes.length)}, 'all')"
                    class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-extrabold shadow cursor-pointer">
                    🎲 랜덤 집중 복습 (${Math.min(10, notes.length)}문제${notes.length >= 10 ? ' · 진화권 1회!' : ''})
                  </button>
                ` : ''}
              </div>
            </div>
          ` : ''}

          ${notes.length === 0 ? `
            <div class="text-center py-14 text-slate-400 font-bold">
              <div class="text-5xl mb-3">✨</div>
              <p class="text-lg">아직 틀린 문제가 없어요! 대단해요!</p>
            </div>
          ` : `
            <div class="space-y-3">
              ${notes.map((w) => {
                const rc = normalizeWrongNoteReviewCount(w);
                let revBadgeCls = 'bg-rose-100 text-rose-700';
                let revBadgeLabel = '📌 미복습';
                if (!w.reviewed) {
                  revBadgeCls = 'bg-rose-100 text-rose-700';
                  revBadgeLabel = '📌 미복습';
                } else if (rc >= MAX_COUNTED_REVIEWS) {
                  revBadgeCls = 'bg-purple-100 text-purple-800 border border-purple-200';
                  revBadgeLabel = `⭐ ${MAX_COUNTED_REVIEWS}회 마스터`;
                } else if (rc === 2) {
                  revBadgeCls = 'bg-amber-100 text-amber-800 border border-amber-200';
                  revBadgeLabel = '🔥 2회 복습';
                } else if (rc === 1) {
                  revBadgeCls = 'bg-emerald-100 text-emerald-700';
                  revBadgeLabel = '✅ 1회 복습';
                } else {
                  revBadgeCls = 'bg-sky-100 text-sky-800 border border-sky-200';
                  revBadgeLabel = '✅ 복습 완료 · 0회';
                }

                const metaParts = [w.type || ''].filter(Boolean);
                const wrongChoiceDisp = formatWrongChoiceDisplay(w);
                const wrongElapsedDisp = formatSecBrief(getWrongElapsedMs(w));
                const cleanExplain = cleanExplainText(w.explain);
                let logBoxHtml = '';
                try {
                  logBoxHtml = buildWrongReviewLogHtml(w, rc);
                } catch (e) {
                  console.warn('[CardEvolution] 복습 로그 렌더 경고:', e);
                }

                return `
                  <div class="p-4 rounded-2xl border ${w.reviewed ? 'bg-emerald-50/35 border-emerald-200' : 'bg-rose-50/40 border-rose-200'} flex items-center justify-between gap-3 sm:gap-4 flex-wrap sm:flex-nowrap">
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-2 flex-wrap mb-1">
                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${revBadgeCls}">${revBadgeLabel}</span>
                        ${metaParts.length > 0 ? `<span class="text-xs font-extrabold text-slate-500">${escapeHtml(metaParts.join(' · '))}</span>` : ''}
                        ${w.reviewed && wrongChoiceDisp ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-rose-100 text-rose-700 border border-rose-200">❌ 누른 오답: ${escapeHtml(wrongChoiceDisp)}</span>` : ''}
                        ${wrongElapsedDisp ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-indigo-100 text-indigo-700 border border-indigo-200">⏱️ ${escapeHtml(wrongElapsedDisp)} 소요</span>` : ''}
                      </div>
                      <div class="text-base font-extrabold text-slate-800 leading-snug">
                        ${w.question} ${w.highlight ? `<span class="text-skyNote-600">[${escapeHtml(w.highlight)}]</span>` : ''}
                      </div>
                      ${w.reviewed ? `
                        <div class="text-sm font-bold text-slate-600 mt-1">
                          정답: <span class="text-emerald-700">${escapeHtml(w.correctAnswer)}</span>
                        </div>
                        ${cleanExplain ? `<div class="text-xs font-bold text-slate-500 mt-1 leading-relaxed">${cleanExplain}</div>` : ''}
                      ` : `
                        <div class="text-xs font-extrabold text-amber-600 mt-1.5">🔒 미복습 문제 — 다시 풀어 맞혀야 누른 오답 · 정답 · 해설이 공개돼요!</div>
                      `}
                    </div>
                    ${logBoxHtml}
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </section>
    `;
  }

  // ---------------------------------------------------------------------------
  // 7. 생명주기 후킹 (renderStage 직접 가로채기 + NaN 정답 방어 + 진화 카운트 연동)
  // ---------------------------------------------------------------------------
  function hookEvolutionAndWrongNotes() {
    // 1) renderStage 후킹으로 어떤 파일이 오답노트를 그리든 항상 업그레이드된 오답노트 표시
    if (typeof window.renderStage === 'function' && !window.renderStage._evoWrongHooked) {
      const origRender = window.renderStage;
      window.renderStage = function () {
        if (typeof currentTab !== 'undefined' && currentTab === 'wrong' && !(typeof quizSession !== 'undefined' && quizSession)) {
          const root = document.getElementById('main-stage');
          if (root) {
            try {
              if (typeof updateSidebarUI === 'function') updateSidebarUI();
              renderEnhancedWrongNotes(root);
              return;
            } catch (err) {
              console.error('[CardEvolution] 오답노트 렌더링 오류:', err);
            }
          }
        }
        return origRender.apply(this, arguments);
      };
      window.renderStage._evoWrongHooked = true;
    }

    if (typeof window.renderWrongNotes === 'function' && !window.renderWrongNotes._evoHooked) {
      window.renderWrongNotes = function (root) {
        return renderEnhancedWrongNotes(root);
      };
      window.renderWrongNotes._evoHooked = true;
    }

    if (typeof window.retryUnreviewedWrongNotes === 'function' && !window.retryUnreviewedWrongNotes._evoHooked) {
      window.retryUnreviewedWrongNotes = function () {
        return window.startBalancedWrongReview(10, 'unreviewed');
      };
      window.retryUnreviewedWrongNotes._evoHooked = true;
    }

    // 2) 선택지 제출 시 혹시라도 answer가 undefined/NaN인 문제가 들어오면 즉시 자동 복구 후 채점
    if (typeof window.submitQuizChoice === 'function' && !window.submitQuizChoice._evoGuardHooked) {
      const origSubmit = window.submitQuizChoice;
      window.submitQuizChoice = function (idx) {
        const s = typeof quizSession !== 'undefined' ? quizSession : null;
        const q = s?.questions?.[s.index];
        if (q && Array.isArray(q.choices) && (typeof q.answer !== 'number' || Number.isNaN(q.answer) || q.choices[q.answer] === undefined)) {
          repairWrongNoteItem(q);
        }
        return origSubmit.apply(this, arguments);
      };
      window.submitQuizChoice._evoGuardHooked = true;
    }

    // 3) 퀴즈 정답 평가 시 오답노트 정답이면 복습 횟수 +1 (최대 3회) & 진화 에너지 충전
    if (typeof window.processQuizEvaluation === 'function' && !window.processQuizEvaluation._evoHooked) {
      const origEval = window.processQuizEvaluation;
      window.processQuizEvaluation = function (q, isCorrect, userWrongText) {
        const s = typeof quizSession !== 'undefined' ? quizSession : null;
        const wasRetrying = Boolean(s && s.isRetrying);
        const isWrongMode = Boolean(s && s.mode === 'wrong');

        const res = origEval.apply(this, arguments);

        if (isWrongMode && isCorrect && q && !q._evoCounted) {
          q._evoCounted = true;
          if (!wasRetrying || !q._evoFirstCredited) {
            q._evoFirstCredited = true;
            const respObj = s.responses && typeof s.responses.get === 'function' ? s.responses.get(q) : null;
            const solveMs = q.elapsedMs || respObj?.elapsedMs || 0;
            rewardWrongNoteSolve(q.wrongNoteId, s.wrongReviewKind || 'unreviewed', solveMs);
          }
        }
        return res;
      };
      window.processQuizEvaluation._evoHooked = true;
    }
  }

  window.CardEvolution = {
    openLab: () => window.openCardEvolutionLabModal(),
    renderWrongNotes: (root) => renderEnhancedWrongNotes(root),
    getEvolvableCount: () => getEvolvableOwnedCards().length,
    getState: () => ensureCardEvoState(),
    sanitizeWrongNotes: sanitizeAndDeduplicateWrongNotes,
  };

  function bootCardEvolutionModule() {
    try {
      ensureCardEvoState();
      if (typeof state === 'object' && state && Array.isArray(state.wrongNotes) && state.wrongNotes.length > 0) {
        migrateExistingWrongNotesToZeroOnce();
        sanitizeAndDeduplicateWrongNotes();
      }
      injectEvolutionCss();
      hookEvolutionAndWrongNotes();
      if (typeof currentTab !== 'undefined' && currentTab === 'wrong' && !(typeof quizSession !== 'undefined' && quizSession) && typeof renderStage === 'function') {
        renderStage();
      }
    } catch (err) {
      console.error('[CardEvolution] 초기화 오류:', err);
    }
  }

  // load 이벤트를 기다리지 않고 스크립트 로드 즉시 훅 등록 (외부 리소스 지연·순서 꼬임 방지)
  bootCardEvolutionModule();

  window.addEventListener('seojin:cloud-synced', () => {
    migrateExistingWrongNotesToZeroOnce();
    sanitizeAndDeduplicateWrongNotes();
    if (typeof currentTab !== 'undefined' && currentTab === 'wrong' && typeof renderStage === 'function') {
      renderStage();
    }
  });

  window.addEventListener('DOMContentLoaded', bootCardEvolutionModule);
  window.addEventListener('load', bootCardEvolutionModule);
})();