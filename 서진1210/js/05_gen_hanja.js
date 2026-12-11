// 5~6-1. 한자 문제 생성기 · 모의고사
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    /*************************************************************************
     * 5. 일반 한자 연습 문제 생성기 (준5급 30자 + 5급 150자 = 180자 제한, 덜 만난 글자 우선)
     *************************************************************************/
    function getPrioritizedHanja180(count, customPool = null) {
      const pool = Array.isArray(customPool) && customPool.length > 0
        ? customPool
        : applyDailyNewCap(HANJA_180, state.hanjaStats, h => h.char, 'hanja');
      return pickBalancedRandomItems(pool, state.hanjaStats, h => h.char, count, 'hanja_180');
    }

    function makeHuneumQuestion(h) {
      const distractors = pickDistractors(h, HANJA_180, 3, x => x.huneum);
      const raw = shuffle([h, ...distractors]);
      return {
        id: `huneum_${h.char}`,
        type: '훈음 맞히기',
        char: h.char,
        question: `다음 한자의 훈음으로 알맞은 것은?`,
        highlight: h.char,
        choices: raw.map(x => x.huneum),
        answer: raw.findIndex(x => x.char === h.char),
        explain: `'${h.char}'는 [${h.huneum}]이라고 읽고 뜻해요. (${h.level} 신출 한자)`
      };
    }

    function makePickHanjaQuestion(h) {
      const distractors = pickDistractors(h, HANJA_180, 3, x => x.char);
      const raw = shuffle([h, ...distractors]);
      return {
        id: `pick_${h.char}`,
        type: '한자 고르기',
        char: h.char,
        question: `훈음 '${h.huneum}'에 알맞은 한자는?`,
        highlight: h.huneum,
        choices: raw.map(x => x.char),
        answer: raw.findIndex(x => x.char === h.char),
        explain: `[${h.huneum}]에 해당하는 한자는 '${h.char}'예요.`
      };
    }

    function makeVocabCompleteQuestion(v) {
      const distractors = pickDistractors(v, VOCAB_180, 3, x => x.word);
      const raw = shuffle([v, ...distractors]);
      return {
        id: `vocab_${v.word}`,
        type: '어휘 완성',
        char: v.word[0],
        question: `뜻풀이: "${v.mean}"에 알맞은 한자어는?`,
        highlight: v.reading,
        choices: raw.map(x => x.word),
        answer: raw.findIndex(x => x.word === v.word),
        explain: `${v.word}(${v.reading})은 "${v.mean}"이라는 뜻이에요. ${v.reason}`
      };
    }

    function makeSentenceUseQuestion(v) {
      const distractors = pickDistractors(v, VOCAB_180, 3, x => x.word);
      const raw = shuffle([v, ...distractors]);
      return {
        id: `sent_${v.word}`,
        type: '문장 속 쓰임',
        char: v.word[0],
        question: `빈칸에 들어갈 알맞은 한자어를 고르세요.`,
        subBox: v.sentence,
        choices: raw.map(x => x.word),
        answer: raw.findIndex(x => x.word === v.word),
        explain: `문맥상 "${v.mean}"을 뜻하는 ${v.word}(${v.reading})이(가) 알맞아요.`
      };
    }

    function makeWrongExprQuestion(v) {
      const others = pickDistractors(v, VOCAB_180, 3, x => x.word);
      const items = shuffle([
        { label: `${v.wrong} (${v.reading})`, isWrong: true },
        ...others.map(o => ({ label: `${o.word} (${o.reading})`, isWrong: false }))
      ]);
      return {
        id: `wrongexpr_${v.word}`,
        type: '틀린 표현 찾기',
        char: v.word[0],
        question: `다음 중 한자 표기가 바르지 않은 것은?`,
        choices: items.map(i => i.label),
        answer: items.findIndex(i => i.isWrong),
        explain: `'${v.wrong}'은 잘못된 표기예요. 바르게는 '${v.word}(${v.reading})'로 써요. (${v.reason})`
      };
    }

    function makeShortReadingQuestion(r, idx) {
      const mixed = shuffleChoices(r.choices, r.answer);
      return {
        id: `reading_${idx}_${Date.now()}`,
        type: '짧은 글 읽기',
        char: null,
        question: r.question,
        subBox: r.passage,
        choices: mixed.choices,
        answer: mixed.answer,
        explain: r.explain
      };
    }

    function makeHanjaHuneumInputQuestion(h) {
      return {
        id: `huneum_in_${h.char}`,
        type: '✍️ 훈음 직접 입력',
        inputType: 'hanja_text',
        char: h.char,
        question: '다음 한자의 훈음(뜻과 음)을 직접 입력하세요. (예: 새 신)',
        highlight: h.char,
        correctText: h.huneum,
        acceptAnswers: [h.huneum, `${h.hun}${h.eum}`],
        choices: [h.huneum],
        answer: 0,
        explain: `'${h.char}'의 훈음은 [${h.huneum}]이에요. (${h.level} 신출 한자)`
      };
    }

    function makeVocabReadingInputQuestion(v) {
      return {
        id: `vocab_in_${v.word}`,
        type: '✍️ 한자어 독음 입력',
        inputType: 'hanja_text',
        char: v.word[0],
        question: `다음 한자어의 독음(읽는 소리)을 직접 입력하세요.`,
        highlight: v.word,
        subBox: `💡 뜻: ${v.mean}`,
        correctText: v.reading,
        acceptAnswers: [v.reading],
        choices: [v.reading],
        answer: 0,
        explain: `${v.word}는 [${v.reading}]이라고 읽어요. (${v.mean})`
      };
    }

    function generatePracticeQuestions(count, customHanjaPool = null) {
      const isCustom = Array.isArray(customHanjaPool) && customHanjaPool.length > 0;
      const prioritized = getPrioritizedHanja180(count, customHanjaPool);
      const vocabs = pickBalancedRandomItems(VOCAB_180, null, v => v.word, Math.min(count, VOCAB_180.length), 'hanja_vocab');
      const readings = pickBalancedRandomItems(SHORT_READINGS_180, null, r => r.question, Math.min(count, SHORT_READINGS_180.length), 'hanja_reading');
      const modeOrder = isCustom ? [0] : shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
      const list = [];
      let hIdx = 0;
      let vIdx = 0;
      let rIdx = 0;

      const makeByBox = (h) => {
        const box = state.hanjaStats?.[h.char]?.box || 1;
        if (box >= 3) return makeHanjaHuneumInputQuestion(h);
        if (box === 2) return makePickHanjaQuestion(h);
        return makeHuneumQuestion(h);
      };

      for (let i = 0; i < count; i++) {
        const mode = modeOrder[i % modeOrder.length];
        if (isCustom || mode <= 2) {
          list.push(makeByBox(prioritized[hIdx++ % prioritized.length]));
        } else if (mode === 3) {
          list.push(makeVocabCompleteQuestion(vocabs[vIdx++ % vocabs.length]));
        } else if (mode === 4) {
          list.push(makeVocabReadingInputQuestion(vocabs[vIdx++ % vocabs.length]));
        } else if (mode === 5) {
          list.push(makeSentenceUseQuestion(vocabs[vIdx++ % vocabs.length]));
        } else if (mode === 6) {
          list.push(makeWrongExprQuestion(vocabs[vIdx++ % vocabs.length]));
        } else {
          list.push(makeShortReadingQuestion(readings[rIdx++ % readings.length], rIdx));
        }
      }
      return shuffle(list);
    }

    /*************************************************************************
     * 6. 112회·113회 정규 5급 가형 순서·유형 맞춤 새 50문항 모의고사 & 집중 연습
     *************************************************************************/
    const FOCUS_DICTIONARY = [
      { type: '자전 찾기', question: "'區(지경 구)'를 자전에서 찾는 방법으로 바르지 않은 것은?", choices: ["자음으로 찾을 때는 '구' 음에서 찾는다.", "부수로 찾을 때는 '匚' 부수 9획에서 찾는다.", "부수로 찾을 때는 '口' 부수 8획에서 찾는다.", "총획으로 찾을 때는 '11획'에서 찾는다."], answer: 2, explain: "'區'의 부수는 '匚(상자 방)'이고 나머지 획수가 9획, 총획은 11획이에요." },
      { type: '자전 찾기', question: "'對(대할 대)'를 자전에서 찾는 방법으로 바른 것은?", choices: ["부수로 찾을 때는 '玉' 부수 10획에서 찾는다.", "자음으로 찾을 때는 '도' 음에서 찾는다.", "총획으로 찾을 때는 '13획'에서 찾는다.", "부수로 찾을 때는 '寸' 부수 11획에서 찾는다."], answer: 3, explain: "'對'는 '寸(마디 촌)' 부수(3획)에 나머지 11획을 더해 총 14획이에요." },
      { type: '자전 찾기', question: "'休(쉴 휴)'를 자전에서 찾는 방법으로 바른 것은?", choices: ["부수로 찾을 때는 '亻(사람 인)' 부수 4획에서 찾는다.", "부수로 찾을 때는 '木(나무 목)' 부수 4획에서 찾는다.", "총획으로 찾을 때는 '8획'에서 찾는다.", "자음으로 찾을 때는 '수' 음에서 찾는다."], answer: 0, explain: "'休'는 사람 인(亻, 2획) 부수에 나무 목(木, 4획)이 더해져 총 6획이에요." },
      { type: '자전 찾기', question: "'新(새 신)'을 자전에서 찾는 방법으로 바르지 않은 것은?", choices: ["자음으로 찾을 때는 '신' 음에서 찾는다.", "부수로 찾을 때는 '斤(도끼 근)' 부수 9획에서 찾는다.", "총획으로 찾을 때는 '13획'에서 찾는다.", "부수로 찾을 때는 '木(나무 목)' 부수 9획에서 찾는다."], answer: 3, explain: "'新'의 부수는 오른쪽의 '斤(도끼 근, 4획)'이며 나머지 9획, 총 13획이에요." },
      { type: '자전 찾기', question: "'聞(들을 문)'을 자전에서 찾는 방법으로 바른 것은?", choices: ["부수로 찾을 때는 '門' 부수 6획에서 찾는다.", "부수로 찾을 때는 '耳(귀 이)' 부수 8획에서 찾는다.", "총획으로 찾을 때는 '12획'에서 찾는다.", "자음으로 찾을 때는 '분' 음에서 찾는다."], answer: 1, explain: "'聞'은 소리를 듣는 '耳(귀 이, 6획)'가 부수이고, 바깥의 門(8획)을 더해 총 14획이에요." }
    ];

    const FOCUS_PLANTS = [
      { type: '식물·자연 분류', question: '다음 중 식물을 나타내는 한자가 아닌 것은?', choices: ['木', '草', '火', '花'], answer: 2, explain: '木(나무 목), 草(풀 초), 花(꽃 화)는 모두 식물이지만 火(불 화)는 불을 뜻해요.' },
      { type: '식물·자연 분류', question: '다음 중 식물과 관련이 깊은 한자로만 짝지어진 것은?', choices: ['竹 - 林', '雪 - 雲', '魚 - 牛', '電 - 海'], answer: 0, explain: '竹(대나무)과 林(나무가 모인 숲)은 모두 식물과 관련 있어요.' },
      { type: '식물·자연 분류', question: '다음 중 하늘이나 날씨와 관련된 한자가 아닌 것은?', choices: ['雪', '雲', '電', '米'], answer: 3, explain: '米(쌀 미)는 벼에서 얻는 곡식을 뜻해요.' },
      { type: '식물·자연 분류', question: '다음 중 동물을 나타내는 한자가 아닌 것은?', choices: ['牛', '魚', '犬', '樹'], answer: 3, explain: '樹(나무 수)는 큰 나무를 뜻하는 식물 한자예요.' }
    ];

    const FOCUS_SENTENCE_HANJA = [
      { type: '문장 속 한자 표기', question: '두 개의 점을 연결하는 [직선]을 그었다. 밑줄 친 말을 한자로 바르게 쓴 것은?', choices: ['植線', '線讀', '直線', '直讀'], answer: 2, explain: '곧을 직(直) + 줄 선(線) = 直線(직선)이에요.' },
      { type: '문장 속 한자 표기', question: '그는 [혈육]의 정이 깊다. 밑줄 친 말을 한자로 바르게 쓴 것은?', choices: ['血內', '四肉', '血肉', '四內'], answer: 2, explain: '피 혈(血) + 고기 육(肉) = 血肉(혈육)이에요.' },
      { type: '문장 속 한자 표기', question: '독서는 우리의 [심신]을 성장시키는 데 도움을 준다. 알맞은 한자는?', choices: ['心身', '身心', '身身', '心心'], answer: 0, explain: '마음 심(心) + 몸 신(身) = 心身(심신)이에요.' },
      { type: '문장 속 한자 표기', question: '우리 형제는 서당에서 [한문]을 배운다. 알맞은 한자는?', choices: ['英文', '漢詩', '英詩', '漢文'], answer: 3, explain: '한수 한(漢) + 글월 문(文) = 漢文(한문)이에요.' },
      { type: '문장 속 한자 표기', question: '얼굴에 차츰 [화색]이 돌기 시작했다. 알맞은 한자는?', choices: ['和色', '火色', '死色', '花色'], answer: 0, explain: '온화할 화(和) + 빛 색(色) = 和色(화색)은 부드럽고 밝은 얼굴빛이에요.' },
      { type: '문장 속 한자 표기', question: '새로운 [개명] 시대가 도래하다. 알맞은 한자는?', choices: ['開明', '開局', '開國', '開名'], answer: 0, explain: '열 개(開) + 밝을 명(明) = 開明(개명)이에요.' }
    ];

    const FOCUS_RELATIONS = [
      { type: '유의·반의·사자성어', question: "'文(글월 문)'의 유의자(뜻이 비슷한 한자)는?", choices: ['時', '中', '字', '里'], answer: 2, explain: '文(글월 문)과 字(글자 자)는 뜻이 비슷한 유의자예요.' },
      { type: '유의·반의·사자성어', question: "'安(편안할 안)'의 유의자는?", choices: ['自', '成', '便', '友'], answer: 2, explain: '安(편안할 안)과 便(편할 편)은 뜻이 비슷해요.' },
      { type: '유의·반의·사자성어', question: "'身(몸 신)'의 반의자(뜻이 반대인 한자)는?", choices: ['毛', '火', '中', '心'], answer: 3, explain: '몸(身)과 마음(心)은 서로 짝을 이루는 반의자예요.' },
      { type: '유의·반의·사자성어', question: "'學(배울 학)'의 반의자는?", choices: ['行', '米', '林', '敎'], answer: 3, explain: '배우는 것(學)의 반대는 가르치는 것(敎)이에요.' },
      { type: '유의·반의·사자성어', question: "'樂山樂水(요산요수)'의 속뜻으로 알맞은 것은?", choices: ['산에 올라가서 물을 마시고 쉼', '산과 강의 아름다움을 그림으로 그림', '자연을 즐기고 좋아함', '산과 바다를 번갈아 다님'], answer: 2, explain: '산을 좋아하고 물을 좋아한다는 뜻으로, 자연을 즐긴다는 말이에요.' },
      { type: '유의·반의·사자성어', question: "'九牛一毛(구우일모)'의 속뜻으로 알맞은 것은?", choices: ['죽을 고비를 넘기고 겨우 살아남', '매우 많은 것 가운데 극히 적은 수', '두려워 몸의 털이 곤두섬', '쇠귀에 경 읽기'], answer: 1, explain: '아홉 마리 소의 털 중 한 가닥이라는 뜻으로, 아주 적은 양을 비유해요.' }
    ];

    function buildMockExam(version) {
      const is112 = version === 'mock112';
      const qs = [];

      const huneumChars = is112
        ? ['共','友','工','時','長','無','電','答']
        : ['英','米','方','家','學','書','作','校'];
      huneumChars.forEach((ch, idx) => {
        const q = makeHuneumQuestion(HANJA_MAP[ch]);
        q.num = idx + 1;
        q.type = '① 훈음 고르기';
        qs.push(q);
      });

      const pickChars = is112
        ? ['形','身','米','室','計','番','等']
        : ['巾','首','每','時','樂','洞','夜'];
      pickChars.forEach((ch, idx) => {
        const q = makePickHanjaQuestion(HANJA_MAP[ch]);
        q.num = 9 + idx;
        q.type = '② 한자 선택';
        qs.push(q);
      });

      const extraFront = is112 ? [
        { type: '③ 한자의 원리', question: '"입을 벌리고 노래를 부른다"는 데서 "노래하다"의 뜻을 나타내는 한자는?', choices: ['歌', '頭', '合', '開'], answer: 0, explain: '歌(노래 가)는 입을 벌려 노래 부르는 모습에서 나왔어요.' },
        { type: '③ 문맥 훈음', question: '"대통령의 親書를 전달하다"에서 "親"의 훈음으로 가장 알맞은 것은?', choices: ['친할 친', '어버이 친', '혼인 친', '몸소 친'], answer: 3, explain: '親書는 직접(몸소) 쓴 편지라는 뜻이에요.' },
        { type: '③ 문맥 훈음', question: '"그 부채 공예는 合竹 방식을 사용한다"에서 "竹"의 훈음은?', choices: ['피리 죽', '대나무 죽', '합할 죽', '편지 죽'], answer: 1, explain: '合竹은 대나무(竹)를 겹쳐 붙이는 부채 제작 방식이에요.' },
        { ...FOCUS_DICTIONARY[0], type: '③ 자전 찾기' },
        { ...FOCUS_RELATIONS[0], type: '③ 유의자' },
        { ...FOCUS_RELATIONS[2], type: '③ 반의자' },
        { type: '③ 공통 한자', question: '"□日, □作, □人"의 빈칸에 공통으로 들어갈 한자는?', choices: ['中', '重', '新', '班'], answer: 2, explain: '新日(새날), 新作(새 작품), 新人(새 사람) 모두 新(새 신)이 들어가요.' }
      ] : [
        { type: '③ 한자의 원리', question: '"사람이 나무 밑 그늘에서 쉰다"에서 "쉬다"를 뜻하는 한자는?', choices: ['男', '木', '植', '休'], answer: 3, explain: '사람(亻)과 나무(木)가 합쳐진 休(쉴 휴)예요.' },
        { type: '③ 문맥 훈음', question: '"고려는 開國한 뒤에 도읍을 옮겼다"에서 "開"의 훈음은?', choices: ['깨우칠 개', '열 개', '다시 개', '고칠 개'], answer: 1, explain: '開國은 나라를 열었다(세웠다)는 뜻이에요.' },
        { type: '③ 문맥 훈음', question: '"채송화가 半日이 지나 시들었다"에서 "半"의 훈음은?', choices: ['절반 반', '그림자 반', '여덟 반', '가장 반'], answer: 0, explain: '半日은 하루의 절반(반나절)을 뜻해요.' },
        { ...FOCUS_DICTIONARY[1], type: '③ 자전 찾기' },
        { ...FOCUS_RELATIONS[1], type: '③ 유의자' },
        { ...FOCUS_RELATIONS[3], type: '③ 반의자' },
        { type: '③ 공통 한자', question: '"□色, □水, □魚"의 빈칸에 공통으로 들어갈 한자는?', choices: ['用', '玉', '靑', '銀'], answer: 2, explain: '靑色(푸른빛), 靑水(푸른 물), 靑魚(청어) 모두 靑(푸를 청)이 들어가요.' }
      ];
      extraFront.forEach((q, idx) => qs.push({ ...q, id: `${version}_q${16 + idx}`, num: 16 + idx }));

      const readPairs = is112 ? [
        ['前月','전월',['잔월','정월','일월','전월']],
        ['每年','매년',['매달','해년','해월','매년']],
        ['安樂','안락',['안요','안약','안악','안락']],
        ['新聞','신문',['신문','조간','신간','석간']],
        ['上京','상경',['상경','하교','지소','상소']],
        ['言語','언어',['어문','언문','어학','언어']],
        ['物理','물리',['물리','문리','우매','물량']],
        ['校內','교내',['지병','안내','효병','교내']],
        ['英才','영재',['영수','영재','양재','영우']]
      ] : [
        ['和合','화합',['화합','화급','구급','화회']],
        ['先頭','선두',['형두','선두','선혈','산두']],
        ['形便','형편',['형편','합편','항편','형변']],
        ['正信','정신',['정언','지신','정신','정화']],
        ['社友','사우',['시우','사우','교우','사교']],
        ['分校','분교',['분별','분화','분교','분가']],
        ['所聞','소문',['소민','소문','수문','소수']],
        ['問安','문안',['문화','문답','문하','문안']],
        ['春秋','춘추',['춘분','춘추','춘복','춘하']]
      ];
      readPairs.forEach(([word, ans, choices], idx) => {
        qs.push({
          id: `${version}_q${23 + idx}`,
          num: 23 + idx,
          type: '④ 어휘 독음',
          question: `다음 한자어의 독음으로 바른 것은?`,
          highlight: word,
          choices,
          answer: choices.indexOf(ans),
          explain: `'${word}'는 [${ans}]이라고 읽어요.`
        });
      });

      const meanItems = is112 ? [
        { word: '近代', choices: ['같은 나라','무겁게 매긴 세금','가까운 시대','간절히 그리워함'], answer: 2, explain: '近代(근대)는 지금에서 가까운 시대를 뜻해요.' },
        { word: '民意', choices: ['국민의 뜻','백성들의 함성 소리','신하의 의리','의지가 강한 사람'], answer: 0, explain: '民(백성 민) + 意(뜻 의) = 국민의 뜻이에요.' },
        { word: '萬世', choices: ['오래된 사람','많은 사람들의 모임','세상이 혼란스러움','아주 오랜 세대'], answer: 3, explain: '萬世(만세)는 아주 오랜 세대를 뜻해요.' }
      ] : [
        { word: '後代', choices: ['일정한 때 이후','아주 잘 대접함','뒤에 오는 세대나 시대','일이 끝난 후'], answer: 2, explain: '後代(후대)는 뒤에 오는 세대나 시대를 뜻해요.' },
        { word: '本末', choices: ['일이 마무리되는 끝','사물이나 일의 처음과 끝','사물이 전하여 내려옴','한 해의 마지막 무렵'], answer: 1, explain: '本末(본말)은 일의 처음과 끝을 뜻해요.' },
        { word: '面上', choices: ['만나 봄','보고 있는 앞','얼굴','이름난 작품'], answer: 1, explain: '面上(면상)은 얼굴 앞, 보고 있는 앞을 뜻해요.' }
      ];
      meanItems.forEach((m, idx) => {
        qs.push({
          id: `${version}_q${32 + idx}`,
          num: 32 + idx,
          type: '④ 어휘의 뜻',
          question: `어휘 '${m.word}'의 뜻으로 알맞은 것은?`,
          highlight: m.word,
          choices: m.choices,
          answer: m.answer,
          explain: m.explain
        });
      });

      const writeItems = is112 ? [
        { q: '동문: 같은 학교나 같은 스승에게서 배운 사람', choices: ['洞問','同問','同門','洞門'], answer: 2, explain: '한가지 동(同) + 문 문(門) = 同門이에요.' },
        { q: '정서: 글씨를 또박또박 바르게 씀', choices: ['正書','正月','正面','正答'], answer: 0, explain: '바를 정(正) + 글 서(書) = 正書예요.' },
        { q: '당면: 바로 눈앞에 닥침', choices: ['長面','當面','長目','當目'], answer: 1, explain: '마땅 당(當) + 낯 면(面) = 當面이에요.' }
      ] : [
        { q: '가수: 노래 부르는 것이 직업인 사람', choices: ['歌手','歌首','歌水','歌家'], answer: 0, explain: '노래 가(歌) + 손 수(手) = 歌手예요.' },
        { q: '형성: 어떤 형상을 이룸', choices: ['形性','兄成','形姓','形成'], answer: 3, explain: '모양 형(形) + 이룰 성(成) = 形成이에요.' },
        { q: '성공: 목적하는 바를 이룸', choices: ['成共','成工','場面','成功'], answer: 3, explain: '이룰 성(成) + 공 공(功) = 成功이에요.' }
      ];
      writeItems.forEach((w, idx) => {
        qs.push({
          id: `${version}_q${35 + idx}`,
          num: 35 + idx,
          type: '④ 낱말 한자 표기',
          question: `다음 낱말을 한자로 바르게 쓴 것은?`,
          subBox: w.q,
          choices: w.choices,
          answer: w.answer,
          explain: w.explain
        });
      });

      const sentReadItems = is112 ? [
        { s: '중·고등학교도 남녀 <b>共學</b>이 된 곳이 많다.', choices: ['학기','공학','공교','수학'], answer: 1, explain: '共學은 [공학]이라고 읽어요.' },
        { s: '<b>秋夜</b>에 보름달이 둥실 떠 있다.', choices: ['추외','주야','춘외','추야'], answer: 3, explain: '秋夜(가을 밤)는 [추야]라고 읽어요.' },
        { s: '그 영화는 고전 <b>名作</b>이다.', choices: ['명품','명작','수작','걸작'], answer: 1, explain: '名作은 [명작]이라고 읽어요.' },
        { s: '학년별로 현장 학습 <b>場所</b>가 다르다.', choices: ['지점','장면','장소','현지'], answer: 2, explain: '場所는 [장소]라고 읽어요.' }
      ] : [
        { s: '다친 <b>部位</b>를 깨끗하게 소독해야 한다.', choices: ['부분','부위','부근','부이'], answer: 1, explain: '部位는 [부위]라고 읽어요.' },
        { s: '오늘은 내가 <b>當直</b>을 서는 날이다.', choices: ['상번','당번','상직','당직'], answer: 3, explain: '當直은 [당직]이라고 읽어요.' },
        { s: '방법은 <b>意外</b>로 간단했다.', choices: ['이의','외의','의외','이외'], answer: 2, explain: '意外는 [의외]라고 읽어요.' },
        { s: '나는 그 <b>作家</b>의 소설을 전부 읽었다.', choices: ['작사','작전','작가','작품'], answer: 2, explain: '作家는 [작가]라고 읽어요.' }
      ];
      sentReadItems.forEach((sr, idx) => {
        qs.push({
          id: `${version}_q${38 + idx}`,
          num: 38 + idx,
          type: '④ 문장 속 독음',
          question: `밑줄(굵은 글씨) 친 어휘의 알맞은 독음은?`,
          subBox: sr.s,
          choices: sr.choices,
          answer: sr.answer,
          explain: sr.explain
        });
      });

      const sentWriteItems = is112
        ? [FOCUS_SENTENCE_HANJA[0], FOCUS_SENTENCE_HANJA[4], FOCUS_SENTENCE_HANJA[3]]
        : [FOCUS_SENTENCE_HANJA[1], FOCUS_SENTENCE_HANJA[2], FOCUS_SENTENCE_HANJA[5]];
      sentWriteItems.forEach((sw, idx) => {
        qs.push({ ...sw, id: `${version}_q${42 + idx}`, num: 42 + idx, type: '④ 문장 속 한자 표기' });
      });

      const extraBack = is112 ? [
        { type: '⑤ 어휘의 짜임', question: '앞 글자가 뒤 글자를 꾸며주는(수식) 어휘는?', choices: ['手足','强弱','農業','有用'], answer: 2, explain: '農業(농사짓는 업)은 앞 글자 農(농사)이 뒤 글자 業(업)을 꾸며줘요.' },
        { type: '⑤ 유의어', question: "'生前(생전)'의 유의어(비슷한 말)는?", choices: ['死生','生色','死前','死色'], answer: 2, explain: '살아 있는 동안(生前)과 죽기 전(死前)은 뜻이 비슷해요.' },
        { type: '⑤ 반의어', question: "'入口(입구)'의 반의어(반대말)는?", choices: ['食口','八口','出口','人口'], answer: 2, explain: '들어가는 문(入口)의 반대는 나가는 문(出口)이에요.' },
        { ...FOCUS_RELATIONS[4], type: '⑤ 사자성어' },
        { ...FOCUS_PLANTS[0], type: '⑤ 식물 분류' },
        { type: '⑤ 바른 태도', question: '우리 조상들이 남긴 문화유산을 대하는 태도로 바르지 않은 것은?', choices: ['소중하게 다룬다.','보이지 않는 데 숨긴다.','담겨진 정신을 배운다.','후손에게 잘 물려준다.'], answer: 1, explain: '문화유산은 숨기지 않고 아끼며 잘 보존해서 물려줘야 해요.' }
      ] : [
        { type: '⑤ 어휘의 짜임', question: '앞 글자가 뒤 글자를 꾸며주는(수식) 어휘는?', choices: ['竹田','中央','東西','左右'], answer: 0, explain: '竹田(대나무 밭)은 竹(대나무)이 田(밭)을 꾸며주는 짜임이에요.' },
        { type: '⑤ 유의어', question: "'農地(농지)'의 유의어는?", choices: ['農作','農夫','農事','農土'], answer: 3, explain: '農地(농사짓는 땅)와 農土(농사짓는 흙/땅)는 뜻이 비슷해요.' },
        { type: '⑤ 반의어', question: "'入力(입력)'의 반의어는?", choices: ['大力','出力','力士','力入'], answer: 1, explain: '들어가는 힘(入力)의 반대는 나오는 힘(出力)이에요.' },
        { ...FOCUS_RELATIONS[5], type: '⑤ 사자성어' },
        { type: '⑤ 문장 속 한자', question: '"문화의 교류가 밀접하면 [신어]가 많이 생긴다"에서 "신어"의 한자는?', choices: ['神語','入語','新立','新語'], answer: 3, explain: '새 신(新) + 말씀 어(語) = 新語(신어)예요.' },
        { type: '⑤ 바른 예절', question: '전화를 받는 예절로 바르지 않은 것은?', choices: ['부드럽고 밝은 목소리로 받는다.','상대방을 존중해 공손하게 받는다.','메모를 준비하고 용건을 듣는다.','잘못 걸린 전화의 경우 화를 낸다.'], answer: 3, explain: '잘못 걸린 전화라도 친절하게 안내해 주는 것이 바른 예절이에요.' }
      ];
      extraBack.forEach((q, idx) => qs.push({ ...q, id: `${version}_q${45 + idx}`, num: 45 + idx }));

      return qs;
    }

    /*************************************************************************
     * 6-1. 무한 생성 가상 모의고사 (5급·준5급 180자 기반, 실제 50문항 가형 구성)
     *************************************************************************/
    const VIRTUAL_PRINCIPLES = [
      { question: '"입을 벌리고 노래를 부른다"는 데서 "노래하다"의 뜻을 나타내는 한자는?', choices: ['歌', '頭', '合', '開'], answer: 0, explain: '歌(노래 가)는 입을 벌려 노래 부르는 모습에서 나왔어요.' },
      { question: '"사람이 나무 밑 그늘에서 쉰다"는 뜻으로 "쉬다"를 나타내는 한자는?', choices: ['男', '木', '植', '休'], answer: 3, explain: '사람(亻)과 나무(木)가 합쳐진 休(쉴 휴)예요.' },
      { question: '"문(門) 사이로 귀(耳)를 대고 소리를 듣는다"에서 나온 한자는?', choices: ['問', '聞', '開', '間'], answer: 1, explain: '門(문 문) 안에 耳(귀 이)가 들어가 聞(들을 문)이 되었어요.' },
      { question: '"문(門) 앞에서 입(口)으로 길을 묻는다"에서 나온 한자는?', choices: ['聞', '間', '問', '開'], answer: 2, explain: '門(문 문) 안에 口(입 구)가 들어가 問(물을 문)이 되었어요.' },
      { question: '"사람(亻)의 말(言)은 믿을 수 있어야 한다"에서 나온 한자는?', choices: ['信', '語', '話', '詩'], answer: 0, explain: '사람(亻)과 말씀(言)이 합쳐져 信(믿을 신)이 되었어요.' },
      { question: '"해(日)와 달(月)이 함께 있어 아주 밝다"에서 나온 한자는?', choices: ['朝', '夜', '明', '陽'], answer: 2, explain: '日(날 일)과 月(달 월)이 합쳐져 明(밝을 명)이 되었어요.' },
      { question: '"나무(木) 두 그루가 나란히 서서 숲을 이룬다"에서 나온 한자는?', choices: ['草', '竹', '林', '花'], answer: 2, explain: '나무 목(木) 두 개가 모여 林(수풀 림)이 되었어요.' },
      { question: '"집(宀) 안에 여자가 편안하게 앉아 있다"에서 나온 한자는?', choices: ['室', '家', '安', '字'], answer: 2, explain: '집(宀) 아래 女(여자)가 있어 安(편안할 안)이 되었어요.' }
    ];

    const VIRTUAL_CONTEXT_HUNEUM = [
      { question: '"대통령의 親書를 전달하다"에서 "親"의 훈음으로 가장 알맞은 것은?', choices: ['친할 친', '어버이 친', '혼인 친', '몸소 친'], answer: 3, explain: '親書는 직접(몸소) 쓴 편지라는 뜻이에요.' },
      { question: '"고려는 開國한 뒤에 도읍을 옮겼다"에서 "開"의 훈음은?', choices: ['깨우칠 개', '열 개', '다시 개', '고칠 개'], answer: 1, explain: '開國은 나라를 열었다(세웠다)는 뜻이에요.' },
      { question: '"채송화가 半日이 지나 시들었다"에서 "半"의 훈음은?', choices: ['절반 반', '그림자 반', '여덟 반', '가장 반'], answer: 0, explain: '半日은 하루의 절반(반나절)을 뜻해요.' },
      { question: '"그 부채 공예는 合竹 방식을 사용한다"에서 "竹"의 훈음은?', choices: ['피리 죽', '대나무 죽', '합할 죽', '편지 죽'], answer: 1, explain: '合竹은 대나무(竹)를 겹쳐 붙이는 제작 방식이에요.' },
      { question: '"아침마다 新聞을 읽으며 소식을 듣는다"에서 "新"의 훈음은?', choices: ['믿을 신', '몸 신', '새 신', '귀신 신'], answer: 2, explain: '新聞은 새로운(新) 소식을 전하는 종이예요.' },
      { question: '"공원에서 잠깐 休息을 취했다"에서 "休"의 훈음은?', choices: ['아름다울 휴', '쉴 휴', '일어날 휴', '다닐 휴'], answer: 1, explain: '休息은 하던 일을 멈추고 쉰다(休)는 뜻이에요.' },
      { question: '"친구와 오래도록 友情을 나누었다"에서 "友"의 훈음은?', choices: ['소 우', '비 우', '벗 우', '오른 우'], answer: 2, explain: '友情은 벗(友) 사이의 깊은 정을 뜻해요.' },
      { question: '"도서관에서 조용히 讀書를 했다"에서 "讀"의 훈음은?', choices: ['홀로 독', '읽을 독', '쓸 독', '배울 독'], answer: 1, explain: '讀書는 책(書)을 읽는다(讀)는 뜻이에요.' }
    ];

    const VIRTUAL_SYNONYM_CHAR = [
      { question: "'文(글월 문)'의 유의자(뜻이 비슷한 한자)는?", choices: ['時', '中', '字', '里'], answer: 2, explain: '文(글월 문)과 字(글자 자)는 뜻이 비슷한 유의자예요.' },
      { question: "'安(편안할 안)'의 유의자는?", choices: ['自', '成', '便', '友'], answer: 2, explain: '安(편안할 안)과 便(편할 편)은 뜻이 비슷해요.' },
      { question: "'言(말씀 언)'의 유의자는?", choices: ['語', '魚', '衣', '意'], answer: 0, explain: '言(말씀 언)과 語(말씀 어)는 모두 말씀을 뜻해요.' },
      { question: "'頭(머리 두)'의 유의자는?", choices: ['手', '足', '首', '面'], answer: 2, explain: '頭(머리 두)와 首(머리 수)는 모두 머리를 뜻해요.' },
      { question: "'木(나무 목)'의 유의자는?", choices: ['草', '樹', '花', '米'], answer: 1, explain: '木(나무 목)과 樹(나무 수)는 모두 나무를 뜻해요.' },
      { question: "'大(큰 대)'의 유의자는?", choices: ['太', '小', '短', '弱'], answer: 0, explain: '大(큰 대)와 太(클 태)는 크다는 뜻이 비슷해요.' }
    ];

    const VIRTUAL_ANTONYM_CHAR = [
      { question: "'身(몸 신)'의 반의자(뜻이 반대인 한자)는?", choices: ['毛', '火', '中', '心'], answer: 3, explain: '몸(身)과 마음(心)은 서로 짝을 이루는 반의자예요.' },
      { question: "'近(가까울 근)'의 반의자는?", choices: ['遠', '前', '後', '內'], answer: 0, explain: '가까울 근(近)의 반대는 멀 원(遠)이에요.' },
      { question: "'强(강할 강)'의 반의자는?", choices: ['高', '重', '弱', '短'], answer: 2, explain: '강할 강(强)의 반대는 약할 약(弱)이에요.' },
      { question: "'前(앞 전)'의 반의자는?", choices: ['內', '外', '後', '末'], answer: 2, explain: '앞 전(前)의 반대는 뒤 후(後)예요.' },
      { question: "'內(안 내)'의 반의자는?", choices: ['外', '間', '央', '方'], answer: 0, explain: '안 내(內)의 반대는 바깥 외(外)예요.' },
      { question: "'長(긴 장)'의 반의자는?", choices: ['多', '短', '廣', '速'], answer: 1, explain: '긴 장(長)의 반대는 짧을 단(短)이에요.' },
      { question: "'有(있을 유)'의 반의자는?", choices: ['不', '失', '無', '空'], answer: 2, explain: '있을 유(有)의 반대는 없을 무(無)예요.' }
    ];

    const VIRTUAL_COMMON_CHAR = [
      { question: '"□日, □作, □人"의 빈칸에 공통으로 들어갈 한자는?', choices: ['中', '重', '新', '班'], answer: 2, explain: '新日(새날), 新作(새 작품), 新人(새 사람) 모두 新(새 신)이 들어가요.' },
      { question: '"□色, □水, □魚"의 빈칸에 공통으로 들어갈 한자는?', choices: ['用', '玉', '靑', '銀'], answer: 2, explain: '靑色(푸른빛), 靑水(푸른 물), 靑魚(청어) 모두 靑(푸를 청)이 들어가요.' },
      { question: '"□業, □土, □夫"의 빈칸에 공통으로 들어갈 한자는?', choices: ['工', '商', '農', '軍'], answer: 2, explain: '農業(농업), 農土(농토), 農夫(농부) 모두 農(농사 농)이 들어가요.' },
      { question: '"□書, □室, □門"의 빈칸에 공통으로 들어갈 한자는?', choices: ['讀', '同', '問', '開'], answer: 1, explain: '同書(같은 책), 同室(같은 방), 同門(같은 문하) 모두 同(한가지 동)이 들어가요.' },
      { question: '"□國, □明, □校"의 빈칸에 공통으로 들어갈 한자는?', choices: ['開', '合', '出', '入'], answer: 0, explain: '開國(개국), 開明(개명), 開校(개교) 모두 開(열 개)가 들어가요.' },
      { question: '"□氣, □車, □線"의 빈칸에 공통으로 들어갈 한자는?', choices: ['電', '雲', '雪', '海'], answer: 0, explain: '電氣(전기), 電車(전차), 電線(전선) 모두 電(번개 전)이 들어가요.' }
    ];

    const VIRTUAL_WORD_STRUCTURE = [
      { question: '앞 글자가 뒤 글자를 꾸며주는(수식) 어휘는?', choices: ['手足', '强弱', '農業', '有用'], answer: 2, explain: '農業(농사짓는 업)은 앞 글자 農(농사)이 뒤 글자 業(업)을 꾸며줘요.' },
      { question: '앞 글자가 뒤 글자를 꾸며주는(수식) 어휘는?', choices: ['竹田', '中央', '東西', '左右'], answer: 0, explain: '竹田(대나무 밭)은 竹(대나무)이 田(밭)을 꾸며주는 짜임이에요.' },
      { question: '서로 뜻이 반대되는 한자가 합쳐진(대립) 어휘는?', choices: ['新聞', '强弱', '直線', '漢文'], answer: 1, explain: '强(강할 강)과 弱(약할 약)은 서로 반대되는 뜻이에요.' },
      { question: '서로 뜻이 비슷한 한자가 합쳐진(유사) 어휘는?', choices: ['言語', '前後', '出入', '內外'], answer: 0, explain: '言(말씀 언)과 語(말씀 어)는 뜻이 비슷한 글자가 합쳐졌어요.' },
      { question: '서로 뜻이 반대되는 한자가 합쳐진(대립) 어휘는?', choices: ['和合', '休息', '本末', '讀書'], answer: 2, explain: '本(근본·처음)과 末(끝)은 서로 반대되는 뜻이 짝을 이뤄요.' },
      { question: '앞 글자가 뒤 글자를 꾸며주는(수식) 어휘는?', choices: ['心身', '名作', '上下', '有無'], answer: 1, explain: '名作(이름난 작품)은 名(이름난)이 作(작품)을 꾸며줘요.' }
    ];

    const VIRTUAL_SYNONYM_WORD = [
      { question: "'生前(생전)'의 유의어(비슷한 말)는?", choices: ['死生', '生色', '死前', '死色'], answer: 2, explain: '살아 있는 동안(生前)과 죽기 전(死前)은 뜻이 비슷해요.' },
      { question: "'農地(농지)'의 유의어는?", choices: ['農作', '農夫', '農事', '農土'], answer: 3, explain: '農地(농사짓는 땅)와 農土(농사짓는 흙/땅)는 뜻이 비슷해요.' },
      { question: "'場所(장소)'의 유의어는?", choices: ['長所', '位置', '時間', '場面'], answer: 1, explain: '場所(어떤 일이 벌어지는 곳)와 位置(자리)는 뜻이 비슷해요.' },
      { question: "'言語(언어)'의 유의어는?", choices: ['말씀', '글씨', '노래', '물건'], answer: 0, explain: '言語(언어)는 생각과 느낌을 전하는 말(말씀)을 뜻해요.' },
      { question: "'安樂(안락)'의 유의어는?", choices: ['근심', '편안', '위험', '고생'], answer: 1, explain: '安樂(안락)은 몸과 마음이 편안하고 즐겁다는 뜻이에요.' }
    ];

    const VIRTUAL_ANTONYM_WORD = [
      { question: "'入口(입구)'의 반의어(반대말)는?", choices: ['食口', '八口', '出口', '人口'], answer: 2, explain: '들어가는 문(入口)의 반대는 나가는 문(出口)이에요.' },
      { question: "'入力(입력)'의 반의어는?", choices: ['大力', '出力', '力士', '力入'], answer: 1, explain: '들어가는 힘(入力)의 반대는 나오는 힘(出力)이에요.' },
      { question: "'成功(성공)'의 반의어는?", choices: ['形成', '失敗', '完成', '開明'], answer: 1, explain: '목적을 이룸(成功)의 반대는 뜻을 이루지 못함(失敗)이에요.' },
      { question: "'直線(직선)'의 반의어는?", choices: ['곡선', '전선', '선두', '직전'], answer: 0, explain: '곧은 선(直線)의 반대는 굽은 선(곡선)이에요.' },
      { question: "'近代(근대)'와 뜻이 가장 먼 시대 말은?", choices: ['현대', '고대', '당대', '후대'], answer: 1, explain: '가까운 시대(近代)의 반대는 아주 옛날 시대(고대)예요.' }
    ];

    const VIRTUAL_IDIOMS = [
      { question: "'樂山樂水(요산요수)'의 속뜻으로 알맞은 것은?", choices: ['산에 올라가서 물을 마시고 쉼', '산과 강의 아름다움을 그림으로 그림', '자연을 즐기고 좋아함', '산과 바다를 번갈아 다님'], answer: 2, explain: '산을 좋아하고 물을 좋아한다는 뜻으로, 자연을 즐긴다는 말이에요.' },
      { question: "'九牛一毛(구우일모)'의 속뜻으로 알맞은 것은?", choices: ['죽을 고비를 넘기고 겨우 살아남', '매우 많은 것 가운데 극히 적은 수', '두려워 몸의 털이 곤두섬', '쇠귀에 경 읽기'], answer: 1, explain: '아홉 마리 소의 털 중 한 가닥이라는 뜻으로, 아주 적은 양을 비유해요.' },
      { question: "'大同小異(대동소이)'의 속뜻으로 알맞은 것은?", choices: ['큰 차이가 있고 조금만 같음', '큰 줄기는 같고 작은 것만 조금 다름', '모두가 서로 다르게 생각함', '작은 일이 모여 큰일이 됨'], answer: 1, explain: '大(큰) 同(같음) 小(작은) 異(다름) — 거의 비슷하고 조금만 다르다는 뜻이에요.' },
      { question: "'朝三暮四(조삼모사)'의 속뜻으로 알맞은 것은?", choices: ['아침과 저녁에 열심히 공부함', '눈앞의 작은 차이만 보고 속아 넘어감', '하루에 세 번 인사하고 네 번 감사함', '계절이 빠르게 바뀜'], answer: 1, explain: '당장의 차이에만 신경 쓰고 결과는 같음을 모른다는 뜻이에요.' },
      { question: "'先公後私(선공후사)'의 속뜻으로 알맞은 것은?", choices: ['개인의 일을 먼저 하고 공적인 일을 나중에 함', '공적인 일을 먼저 하고 개인의 일은 뒤에 함', '먼저 공부하고 나중에 쉬어라', '항상 친구를 먼저 도와주라'], answer: 1, explain: '先(먼저) 公(공적인 일) 後(뒤) 私(개인 일)의 뜻이에요.' }
    ];

    const VIRTUAL_MANNERS = [
      { question: '우리 조상들이 남긴 문화유산을 대하는 태도로 바르지 않은 것은?', choices: ['소중하게 다룬다.', '보이지 않는 데 숨긴다.', '담겨진 정신을 배운다.', '후손에게 잘 물려준다.'], answer: 1, explain: '문화유산은 숨기지 않고 아끼며 잘 보존해서 물려줘야 해요.' },
      { question: '전화를 받는 예절로 바르지 않은 것은?', choices: ['부드럽고 밝은 목소리로 받는다.', '상대방을 존중해 공손하게 받는다.', '메모를 준비하고 용건을 듣는다.', '잘못 걸린 전화의 경우 화를 낸다.'], answer: 3, explain: '잘못 걸린 전화라도 친절하게 안내해 주는 것이 바른 예절이에요.' },
      { question: '웃어른께 인사하는 예절로 가장 바른 것은?', choices: ['모르는 척 지나간다.', '밝은 얼굴로 공손하게 인사드린다.', '손을 주머니에 넣고 고개만 끄덕인다.', '큰 소리로 장난치며 부른다.'], answer: 1, explain: '웃어른을 만나면 바른 자세로 공손하게 인사드려요.' },
      { question: '도서관이나 공공장소에서 지켜야 할 태도로 바르지 않은 것은?', choices: ['조용히 걸어 다닌다.', '읽은 책은 제자리에 꽂는다.', '큰 소리로 친구와 떠든다.', '쓰레기는 쓰레기통에 버린다.'], answer: 2, explain: '공공장소에서는 다른 사람에게 피해가 가지 않게 조용히 해요.' },
      { question: '친구와 대화할 때의 바른 태도로 알맞은 것은?', choices: ['친구의 말을 끝까지 잘 듣는다.', '내 이야기만 계속한다.', '친구 말을 중간에 끊고 놀린다.', '딴청을 피우며 대답하지 않는다.'], answer: 0, explain: '상대방의 말을 끝까지 경청하는 것이 바른 대화 예절이에요.' }
    ];

    function pickRandomOne(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }

    function buildVirtualMockExam(roundNum = 1) {
      const qs = [];
      const tag = `vmock_${Date.now()}_${roundNum}`;

      // 최근 출제 제외 + 균등 랜덤으로 15자 확보 (1~8번 훈음 8자, 9~15번 한자선택 7자)
      const chosen15 = pickBalancedRandomItems(HANJA_180, state.hanjaStats, h => h.char, 15, 'vmock_hanja');

      // 1~8번: ① 훈음 고르기 (8문항)
      chosen15.slice(0, 8).forEach((h, idx) => {
        const q = makeHuneumQuestion(h);
        q.id = `${tag}_q${idx + 1}`;
        q.num = idx + 1;
        q.type = '① 훈음 고르기';
        qs.push(q);
      });

      // 9~15번: ② 한자 선택 (7문항)
      chosen15.slice(8, 15).forEach((h, idx) => {
        const q = makePickHanjaQuestion(h);
        q.id = `${tag}_q${9 + idx}`;
        q.num = 9 + idx;
        q.type = '② 한자 선택';
        qs.push(q);
      });

      // 16~22번: ③ 원리·문맥·자전·유의·반의·공통 (7문항)
      const ctxTwo = shuffle(VIRTUAL_CONTEXT_HUNEUM).slice(0, 2);
      const front7 = [
        { ...pickRandomOne(VIRTUAL_PRINCIPLES), type: '③ 한자의 원리' },
        { ...ctxTwo[0], type: '③ 문맥 훈음' },
        { ...ctxTwo[1], type: '③ 문맥 훈음' },
        { ...pickRandomOne(FOCUS_DICTIONARY), type: '③ 자전 찾기' },
        { ...pickRandomOne(VIRTUAL_SYNONYM_CHAR), type: '③ 유의자' },
        { ...pickRandomOne(VIRTUAL_ANTONYM_CHAR), type: '③ 반의자' },
        { ...pickRandomOne(VIRTUAL_COMMON_CHAR), type: '③ 공통 한자' },
      ];
      front7.forEach((q, idx) => {
        const mixed = shuffleChoices(q.choices, q.answer);
        qs.push({ ...q, choices: mixed.choices, answer: mixed.answer, id: `${tag}_q${16 + idx}`, num: 16 + idx });
      });

      // 23~44번: ④ 어휘·문장 (22문항) — VOCAB_180(40개)에서 중복 없이 22개 추출
      const vocabs22 = shuffle(VOCAB_180).slice(0, 22);

      // 23~31번 (9문항): 어휘 독음
      vocabs22.slice(0, 9).forEach((v, idx) => {
        const dist = pickDistractors(v, VOCAB_180, 3, x => x.reading).map(x => x.reading);
        const choices = shuffle([v.reading, ...dist]);
        qs.push({
          id: `${tag}_q${23 + idx}`,
          num: 23 + idx,
          type: '④ 어휘 독음',
          char: v.word[0],
          question: '다음 한자어의 독음으로 바른 것은?',
          highlight: v.word,
          choices,
          answer: choices.indexOf(v.reading),
          explain: `'${v.word}'는 [${v.reading}]이라고 읽고 "${v.mean}"이라는 뜻이에요.`
        });
      });

      // 32~34번 (3문항): 어휘의 뜻
      vocabs22.slice(9, 12).forEach((v, idx) => {
        const dist = pickDistractors(v, VOCAB_180, 3, x => x.mean).map(x => x.mean);
        const choices = shuffle([v.mean, ...dist]);
        qs.push({
          id: `${tag}_q${32 + idx}`,
          num: 32 + idx,
          type: '④ 어휘의 뜻',
          char: v.word[0],
          question: `어휘 '${v.word}'의 뜻으로 알맞은 것은?`,
          highlight: v.word,
          choices,
          answer: choices.indexOf(v.mean),
          explain: `${v.word}(${v.reading})은 "${v.mean}"이라는 뜻이에요. ${v.reason}`
        });
      });

      // 35~37번 (3문항): 낱말 한자 표기
      vocabs22.slice(12, 15).forEach((v, idx) => {
        const distWords = pickDistractors(v, VOCAB_180, 2, x => x.word).map(x => x.word);
        const rawSet = Array.from(new Set([v.word, v.wrong, ...distWords]));
        while (rawSet.length < 4) {
          const extra = pickRandomOne(VOCAB_180).word;
          if (!rawSet.includes(extra)) rawSet.push(extra);
        }
        const choices = shuffle(rawSet.slice(0, 4));
        qs.push({
          id: `${tag}_q${35 + idx}`,
          num: 35 + idx,
          type: '④ 낱말 한자 표기',
          char: v.word[0],
          question: '다음 낱말을 한자로 바르게 쓴 것은?',
          subBox: `${v.reading}: ${v.mean}`,
          choices,
          answer: choices.indexOf(v.word),
          explain: `${v.word}(${v.reading}) — ${v.reason}`
        });
      });

      // 38~41번 (4문항): 문장 속 독음
      vocabs22.slice(15, 19).forEach((v, idx) => {
        const dist = pickDistractors(v, VOCAB_180, 3, x => x.reading).map(x => x.reading);
        const choices = shuffle([v.reading, ...dist]);
        const filledSentence = v.sentence.replace('___', `<b>${v.word}</b>`);
        qs.push({
          id: `${tag}_q${38 + idx}`,
          num: 38 + idx,
          type: '④ 문장 속 독음',
          char: v.word[0],
          question: '굵은 글씨로 표시된 한자어의 알맞은 독음은?',
          subBox: filledSentence,
          choices,
          answer: choices.indexOf(v.reading),
          explain: `문장 속 '${v.word}'는 [${v.reading}]이라고 읽어요. (${v.mean})`
        });
      });

      // 42~44번 (3문항): 문장 속 한자 표기
      vocabs22.slice(19, 22).forEach((v, idx) => {
        const distWords = pickDistractors(v, VOCAB_180, 2, x => x.word).map(x => x.word);
        const rawSet = Array.from(new Set([v.word, v.wrong, ...distWords]));
        while (rawSet.length < 4) {
          const extra = pickRandomOne(VOCAB_180).word;
          if (!rawSet.includes(extra)) rawSet.push(extra);
        }
        const choices = shuffle(rawSet.slice(0, 4));
        const filledSentence = v.sentence.replace('___', `<b>[${v.reading}]</b>`);
        qs.push({
          id: `${tag}_q${42 + idx}`,
          num: 42 + idx,
          type: '④ 문장 속 한자 표기',
          char: v.word[0],
          question: '괄호 안의 말을 한자로 바르게 쓴 것은?',
          subBox: filledSentence,
          choices,
          answer: choices.indexOf(v.word),
          explain: `문맥상 "${v.mean}"을 뜻하는 ${v.word}(${v.reading})이(가) 알맞아요. ${v.reason}`
        });
      });

      // 45~50번: ⑤ 어휘 짜임·유의어·반의어·사자성어·분류·바른 태도 (6문항)
      const back6 = [
        { ...pickRandomOne(VIRTUAL_WORD_STRUCTURE), type: '⑤ 어휘의 짜임' },
        { ...pickRandomOne(VIRTUAL_SYNONYM_WORD), type: '⑤ 유의어' },
        { ...pickRandomOne(VIRTUAL_ANTONYM_WORD), type: '⑤ 반의어' },
        { ...pickRandomOne(VIRTUAL_IDIOMS), type: '⑤ 사자성어' },
        { ...pickRandomOne(FOCUS_PLANTS), type: '⑤ 식물·자연 분류' },
        { ...pickRandomOne(VIRTUAL_MANNERS), type: '⑤ 바른 태도' },
      ];
      back6.forEach((q, idx) => {
        const mixed = shuffleChoices(q.choices, q.answer);
        qs.push({ ...q, choices: mixed.choices, answer: mixed.answer, id: `${tag}_q${45 + idx}`, num: 45 + idx });
      });

      return qs;
    }


