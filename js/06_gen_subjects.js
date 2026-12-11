// 6-2~6-6. 영어·맞춤법·독해·사자성어·한국사 생성기
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    /*************************************************************************
     * 6-2. 영어 단어 데이터베이스 (초등 필수 100단어) & 문제 생성기
     *************************************************************************/
    // [분리됨] ENGLISH_WORDS → content/english_words.js

    let cachedEnUsVoice = null;
    let ttsVoicesLoaded = false;

    function loadPreferredEnVoice() {
      if (!('speechSynthesis' in window)) return null;
      const voices = window.speechSynthesis.getVoices() || [];
      if (voices.length > 0) ttsVoicesLoaded = true;
      cachedEnUsVoice =
        voices.find(v => v.lang === 'en-US' && /google|samantha|aria|jenny|zira|natural/i.test(v.name)) ||
        voices.find(v => v.lang === 'en-US') ||
        voices.find(v => /^en[-_]/i.test(v.lang)) ||
        null;
      return cachedEnUsVoice;
    }

    if ('speechSynthesis' in window) {
      loadPreferredEnVoice();
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        loadPreferredEnVoice();
      });
    }

    function isEnglishTtsAvailable() {
      if (!('speechSynthesis' in window)) return false;
      const voices = window.speechSynthesis.getVoices() || [];
      if (!ttsVoicesLoaded && voices.length === 0) return true; // 아직 로딩 전일 수 있음
      return Boolean(loadPreferredEnVoice());
    }

    function speakEnglishWord(text, rate = 0.9) {
      if (!('speechSynthesis' in window) || !text) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        const voice = cachedEnUsVoice || loadPreferredEnVoice();
        if (voice) utter.voice = voice;
        utter.lang = 'en-US';
        utter.rate = rate;
        window.speechSynthesis.speak(utter);
      } catch (e) {
        console.error('TTS 오류:', e);
      }
    }

    function getSpellBuilderWordsPool() {
      if (Array.isArray(window.WORDS_LEVEL_DATA) && window.WORDS_LEVEL_DATA.length > 0) {
        return window.WORDS_LEVEL_DATA;
      }
      // content/words_level.js 미로드 시 기존 ENGLISH_WORDS 폴백
      return ENGLISH_WORDS.map(w => ({
        ...w,
        word: w.word.toLowerCase(),
        level: w.word.length <= 3 ? 1 : w.word.length <= 5 ? 2 : w.word.length <= 7 ? 3 : 4,
        emoji: '✨',
        syllables: w.word.length <= 4 ? [w.word] : [w.word.slice(0, Math.floor(w.word.length/2)), w.word.slice(Math.floor(w.word.length/2))],
      }));
    }

    function generateEnglishQuestions(count, category = 'ALL', modeType = 'MIX', customPool = null) {
      const rawPool = Array.isArray(customPool) && customPool.length > 0
        ? customPool
        : (category === 'ALL' ? ENGLISH_WORDS : ENGLISH_WORDS.filter(w => w.cat === category));
      const pool = Array.isArray(customPool) && customPool.length > 0
        ? rawPool
        : applyDailyNewCap(rawPool, state.englishStats, w => w.word, 'english');
      const pickedWords = pickBalancedRandomItems(
        pool,
        state.englishStats,
        w => w.word,
        count,
        `english_${category}_${modeType}`,
        modeType === 'SPELLING'
          ? { boostPredicate: w => Boolean(state.englishStats?.[w.word]?.spellBuild?.promotedToSpelling) }
          : {}
      );
      const list = [];
      for (let i = 0; i < count; i++) {
        const target = pickedWords[i % pickedWords.length];
        const st = state.englishStats?.[target.word];
        const box = st?.box || 1;
        const promoted = Boolean(st?.spellBuild?.promotedToSpelling);
        let mode;
        if (modeType === 'SPELLING') {
          mode = 3;
        } else if (promoted || box >= 3) {
          mode = Math.random() < 0.5 ? 3 : 2;
        } else if (box === 2) {
          mode = 1;
        } else {
          mode = 0;
        }
        if (mode === 3) {
          // 스펠링 직접 입력 (한 글자씩 정확하게 입력)
          list.push({
            id: `eng_spell_${target.word}_${i}`,
            subject: 'english',
            inputType: 'spelling',
            engWord: target.word,
            type: `✍️ 스펠링 받아쓰기 (${target.cat})`,
            question: `다음 뜻에 알맞은 영어 단어를 스펠링 그대로 입력하세요.`,
            highlight: target.mean,
            speakText: target.word,
            correctText: target.word,
            choices: [target.word],
            answer: 0,
            explain: `[${target.mean}]의 정확한 스펠링은 '${target.word}'예요. 예문: ${target.ex.replace('___', target.word)} (${target.exKo})`
          });
        } else if (mode === 0) {
          // 영 -> 한
          const dist = pickDistractors(target, ENGLISH_WORDS, 3, x => x.mean);
          const raw = shuffle([target, ...dist]);
          list.push({
            id: `eng_e2k_${target.word}_${i}`,
            subject: 'english',
            engWord: target.word,
            type: `영단어 뜻 (${target.cat})`,
            question: '다음 영어 단어의 뜻으로 알맞은 것은?',
            highlight: target.word,
            speakText: target.word,
            choices: raw.map(x => x.mean),
            answer: raw.findIndex(x => x.word === target.word),
            explain: `'${target.word}'는 [${target.mean}]이라는 뜻이에요. 예문: ${target.ex.replace('___', target.word)} (${target.exKo})`
          });
        } else if (mode === 1) {
          // 한 -> 영
          const dist = pickDistractors(target, ENGLISH_WORDS, 3, x => x.word);
          const raw = shuffle([target, ...dist]);
          list.push({
            id: `eng_k2e_${target.word}_${i}`,
            subject: 'english',
            engWord: target.word,
            type: `영어 단어 고르기 (${target.cat})`,
            question: `'${target.mean}'을(를) 영어로 바르게 쓴 것은?`,
            highlight: target.mean,
            speakText: target.word,
            speakAfterAnswer: true,
            choices: raw.map(x => x.word),
            answer: raw.findIndex(x => x.word === target.word),
            explain: `[${target.mean}]은 영어로 '${target.word}'라고 써요.`
          });
        } else {
          // 예문 빈칸
          const dist = pickDistractors(target, ENGLISH_WORDS, 3, x => x.word);
          const raw = shuffle([target, ...dist]);
          list.push({
            id: `eng_ex_${target.word}_${i}`,
            subject: 'english',
            engWord: target.word,
            type: `예문 빈칸 (${target.cat})`,
            question: '빈칸에 들어갈 알맞은 영어 단어는?',
            subBox: `${target.ex}<div class="text-base text-slate-500 mt-2 font-bold">💡 뜻: ${target.exKo}</div>`,
            speakText: target.ex.replace('___', target.word),
            speakAfterAnswer: true,
            choices: raw.map(x => x.word),
            answer: raw.findIndex(x => x.word === target.word),
            explain: `문장에 들어갈 말은 '${target.word}(${target.mean})'예요.`
          });
        }
      }
      return shuffle(list);
    }

    /*************************************************************************
     * 6-3. 국어 맞춤법 데이터베이스 (초등 필수 50문제) & 문제 생성기
     *************************************************************************/
    // [분리됨] KOREAN_SPELLING → content/korean_spelling.js


    /*************************************************************************
     * 6-4. 국어 기초독해 데이터베이스 (초등 1~3학년 눈높이 30문제)
     *************************************************************************/
    // [분리됨] KOREAN_READING → content/korean_reading.js

    /*************************************************************************
     * 6-5. 사자성어 · 고사성어 데이터베이스 (초등 필수 50개) & 문제 생성기
     *************************************************************************/
    // [분리됨] IDIOM_LIST → content/idioms.js

    function generateIdiomQuestions(count, category = 'ALL', customPool = null) {
      const rawPool = Array.isArray(customPool) && customPool.length > 0
        ? customPool
        : (category === 'ALL' ? IDIOM_LIST : IDIOM_LIST.filter(x => x.cat === category));
      const pool = Array.isArray(customPool) && customPool.length > 0
        ? rawPool
        : applyDailyNewCap(rawPool, state.idiomStats, x => x.id, 'idiom');
      const pickedIdioms = pickBalancedRandomItems(pool, state.idiomStats, x => x.id, count, `idiom_${category}`);
      const modeOrder = shuffle([0, 1, 2]);
      const list = [];
      for (let i = 0; i < count; i++) {
        const target = pickedIdioms[i % pickedIdioms.length];
        const mode = modeOrder[i % modeOrder.length];
        if (mode === 0) {
          // 1) 사자성어 -> 속뜻 맞히기
          const dist = pickDistractors(target, IDIOM_LIST, 3, x => x.mean);
          const raw = shuffle([target, ...dist]);
          list.push({
            id: `idiom_m_${target.id}_${i}`,
            idiomId: target.id,
            subject: 'idiom',
            type: `사자성어 뜻 (${target.cat})`,
            question: `다음 성어의 속뜻으로 알맞은 것은?`,
            highlight: `${target.hanja} (${target.reading})`,
            choices: raw.map(x => x.mean),
            answer: raw.findIndex(x => x.id === target.id),
            explain: `${target.hanja}(${target.reading}): ${target.mean}. 💡 ${target.story}`
          });
        } else if (mode === 1) {
          // 2) 상황/이야기 -> 알맞은 성어 고르기
          const dist = pickDistractors(target, IDIOM_LIST, 3, x => x.reading);
          const raw = shuffle([target, ...dist]);
          list.push({
            id: `idiom_s_${target.id}_${i}`,
            idiomId: target.id,
            subject: 'idiom',
            type: `상황에 맞는 성어 (${target.cat})`,
            question: `다음 상황에 가장 잘 어울리는 사자·고사성어는?`,
            subBox: target.situation,
            choices: raw.map(x => `${x.reading} (${x.hanja})`),
            answer: raw.findIndex(x => x.id === target.id),
            explain: `정답은 '${target.reading}(${target.hanja})'예요! (${target.mean}) 💡 ${target.story}`
          });
        } else {
          // 3) 빈칸 음(글자) 채우기
          const chars = Array.from(target.reading);
          const pos = Math.min(target.blankPos || 0, chars.length - 1);
          const ansChar = chars[pos];
          const masked = chars.map((ch, idx) => idx === pos ? '□' : ch).join('');
          const allReadingChars = Array.from(new Set(IDIOM_LIST.flatMap(x => Array.from(x.reading)))).filter(c => c !== ansChar);
          const distChars = shuffle(allReadingChars).slice(0, 3);
          const choices = shuffle([ansChar, ...distChars]);
          list.push({
            id: `idiom_b_${target.id}_${i}`,
            idiomId: target.id,
            subject: 'idiom',
            type: `성어 빈칸 채우기 (${target.cat})`,
            question: `뜻풀이: "${target.mean}" — 빈칸(□)에 들어갈 알맞은 글자는?`,
            highlight: `${masked} (${target.hanja})`,
            choices,
            answer: choices.indexOf(ansChar),
            explain: `완성된 성어는 '${target.reading}(${target.hanja})'예요. 💡 ${target.story}`
          });
        }
      }
      return shuffle(list);
    }


    /*************************************************************************
     * 6-4B. 국어 심화: 접속어 · 속담/관용표현 · 어휘 문맥 (30문제)
     *************************************************************************/
    // [분리됨] KOREAN_VOCAB_LOGIC → content/korean_practice.js

    /*************************************************************************
     * 6-4C. 국어 심화독해: 1지문 3문항 미니 세트 (8지문 × 3문항 = 24문제)
     *       - ① 어휘 확인 → ② 사실 확인 → ③ 중심 생각/추론
     *       - 각 문항에 정답 근거 문장(evidence) 포함 → 채점 시 지문에 형광펜 표시
     *************************************************************************/
    // [분리됨] KOREAN_MULTI_SETS → content/korean_practice.js

    function getFlattenedMultiReadingItems() {
      const items = [];
      KOREAN_MULTI_SETS.forEach(set => {
        set.questions.forEach(q => {
          items.push({
            id: q.id,
            cat: '심화독해 · 1지문 3문항',
            setId: set.setId,
            setTitle: set.title,
            setStep: q.step,
            passage: set.passage,
            evidence: q.evidence,
            question: q.question,
            choices: q.choices,
            answer: q.answer,
            explain: q.explain,
          });
        });
      });
      return items;
    }

    function highlightPassageEvidence(passageText, q) {
      if (!passageText) return '';
      // 1) 명시된 evidence 문구가 지문에 있으면 정확히 하이라이트
      if (q.evidence && passageText.includes(q.evidence)) {
        return passageText.replace(q.evidence, `<mark class="kor-evidence-hl">${q.evidence}</mark>`);
      }
      // 2) 기존 기초독해(evidence 미지정)는 해설/정답 키워드와 가장 많이 겹치는 문장을 자동 하이라이트
      const sentences = passageText.match(/[^.!?]+[.!?]*/g) || [passageText];
      if (sentences.length <= 1) return passageText;
      const ansText = Array.isArray(q.choices) ? String(q.choices[q.answer] || '') : '';
      const keywords = (String(q.explain || '') + ' ' + ansText)
        .replace(/[^가-힣a-zA-Z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length >= 2 && !['입니다', '때문입니다', '나와', '있어요', '글에', '문장에', '뜻해요', '설명되어'].includes(w));
      let bestIdx = -1;
      let bestScore = 0;
      sentences.forEach((sent, idx) => {
        let score = 0;
        keywords.forEach(kw => {
          if (sent.includes(kw)) score += kw.length;
        });
        if (score > bestScore) {
          bestScore = score;
          bestIdx = idx;
        }
      });
      if (bestIdx >= 0 && bestScore >= 4) {
        return sentences.map((s, i) => i === bestIdx ? `<mark class="kor-evidence-hl">${s}</mark>` : s).join('');
      }
      return passageText;
    }


    /*************************************************************************
     * 6-4D. HME 실전 국어 유형 (초등 1~2학년 실용 자료·문장부호·발음·어휘·짧은 대화 30문제)
     *       - 긴 지문 대신 한눈에 보는 표/시간표/안내문/짧은 대화 중심
     *************************************************************************/
    // [분리됨] KOREAN_HME_PRACTICAL → content/korean_practice.js

    function getAllKoreanItems() {
      return [...KOREAN_SPELLING, ...KOREAN_READING, ...KOREAN_VOCAB_LOGIC, ...KOREAN_HME_PRACTICAL, ...getFlattenedMultiReadingItems()];
    }

    function generateKoreanQuestions(count, category = 'ALL', customPool = null) {
      // 1지문 3문항 심화독해 모드: 지문 단위로 묶어서 1→2→3 순서 유지
      if (category === 'MULTI_SET' && (!customPool || customPool.length === 0)) {
        const setsNeeded = Math.max(1, Math.ceil(count / 3));
        const pickedSets = shuffle(KOREAN_MULTI_SETS).slice(0, Math.min(setsNeeded, KOREAN_MULTI_SETS.length));
        const list = [];
        pickedSets.forEach(set => {
          set.questions.forEach((q, qIdx) => {
            const mixed = shuffleChoices(q.choices, q.answer);
            list.push({
              ...q,
              cat: '심화독해 · 1지문 3문항',
              setId: set.setId,
              setTitle: set.title,
              setStep: q.step,
              passage: set.passage,
              evidence: q.evidence,
              choices: mixed.choices,
              answer: mixed.answer,
              id: `${q.id}_${Date.now()}_${qIdx}`,
              korId: q.id,
              subject: 'korean',
              subBox: set.passage,
              type: `📚 [${set.title}] ${q.step}`,
            });
          });
        });
        return list.slice(0, Math.min(count, list.length));
      }

      let pool;
      if (Array.isArray(customPool) && customPool.length > 0) {
        pool = customPool;
      } else {
        let rawPool;
        if (category === 'ALL') rawPool = getAllKoreanItems();
        else if (category === 'SPELLING_ONLY') rawPool = KOREAN_SPELLING;
        else if (category === 'READING_ONLY') rawPool = [...KOREAN_READING, ...getFlattenedMultiReadingItems()];
        else if (category === 'VOCAB_LOGIC_ONLY') rawPool = KOREAN_VOCAB_LOGIC;
        else if (category === 'HME_ONLY') rawPool = KOREAN_HME_PRACTICAL;
        else rawPool = getAllKoreanItems().filter(k => k.cat === category);
        pool = applyDailyNewCap(rawPool, state.koreanStats, k => k.id, 'korean');
      }

      const pickedKor = pickBalancedRandomItems(pool, state.koreanStats, k => k.id, count, `korean_${category}`);
      const list = [];
      for (let i = 0; i < count; i++) {
        const item = pickedKor[i % pickedKor.length];
        const isReading = Boolean(item.passage);
        const mixed = shuffleChoices(item.choices, item.answer);
        list.push({
          ...item,
          choices: mixed.choices,
          answer: mixed.answer,
          id: `${item.id}_${i}`,
          korId: item.id,
          subject: 'korean',
          subBox: isReading ? item.passage : (item.subBox || null),
          type: item.setTitle
            ? `📚 [${item.setTitle}] ${item.setStep}`
            : (isReading ? `📖 ${item.cat}` : `국어 (${item.cat})`),
        });
      }
      return shuffle(list);
    }


    /*************************************************************************
     * 6-6. 초등 한국사 데이터베이스 (5개 시대 · 60문제) & 문제 생성기
     *************************************************************************/
    // [분리됨] KOREAN_HISTORY → content/korean_history.js

    function generateHistoryQuestions(count, category = 'ALL', customPool = null) {
      const rawPool = Array.isArray(customPool) && customPool.length > 0
        ? customPool
        : (category === 'ALL' ? KOREAN_HISTORY : KOREAN_HISTORY.filter(h => h.cat === category));
      const pool = Array.isArray(customPool) && customPool.length > 0
        ? rawPool
        : applyDailyNewCap(rawPool, state.historyStats, h => h.id, 'history');
      const pickedHist = pickBalancedRandomItems(pool, state.historyStats, h => h.id, count, `history_${category}`);
      const list = [];
      for (let i = 0; i < count; i++) {
        const item = pickedHist[i % pickedHist.length];
        const mixed = shuffleChoices(item.choices, item.answer);
        list.push({
          ...item,
          choices: mixed.choices,
          answer: mixed.answer,
          id: `${item.id}_${i}`,
          histId: item.id,
          subject: 'history',
          type: `🏛️ 한국사 (${item.cat})`,
        });
      }
      return shuffle(list);
    }

