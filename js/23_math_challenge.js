// 23. 초등 종합 수학 훈련 플러그인 (100% 직접 입력형 · 주관식 능동 풀이)
// - 영역: 🕒 시계 보기 · 💰 동전/지폐 돈 계산 · 📐 기초 도형 · 📖 문장제 추론 · 🔢 10~100 인수분해
// - 구구단(gugudan)과 라운드별로 번갈아가며(1R: 구구단→종합수학, 2R: 종합수학→구구단) 둘 다 클리어해야 수학 섹션이 완료됩니다.
(function initMathChallengeModule() {
  let selectedMathCat = 'ALL';

  const MATH_CATS = [
    { key: 'ALL',    icon: '🧩', label: '전체 혼합 (5영역)' },
    { key: 'CLOCK',  icon: '🕒', label: '시계 보기' },
    { key: 'MONEY',  icon: '💰', label: '동전·지폐 돈 계산' },
    { key: 'SHAPE',  icon: '📐', label: '기초 도형' },
    { key: 'WORD',   icon: '📖', label: '문장제 추론' },
    { key: 'FACTOR', icon: '🔢', label: '10~100 인수분해' },
  ];

  window.getRequiredMathSubMode = function () {
    if (typeof state !== 'object' || !state) return 'gugudan';
    const r = state.cycleRounds || 0;
    const doneList = Array.isArray(state.mathRoundSubDone) ? state.mathRoundSubDone : [];
    const firstSub = (r % 2 === 0) ? 'gugudan' : 'mathChallenge';
    const secondSub = (firstSub === 'gugudan') ? 'mathChallenge' : 'gugudan';
    if (!doneList.includes(firstSub)) return firstSub;
    if (!doneList.includes(secondSub)) return secondSub;
    return null;
  };

  window.canStartMathSubMode = function (subKey) {
    if (typeof isSectionLocked === 'function' && isSectionLocked('math')) return false;
    const req = window.getRequiredMathSubMode();
    return !req || req === subKey;
  };

  window.recordMathSubClear = function (subKey) {
    if (typeof state !== 'object' || !state) return;
    if (!Array.isArray(state.mathRoundSubDone)) state.mathRoundSubDone = [];
    if (!state.mathRoundSubDone.includes(subKey)) {
      state.mathRoundSubDone.push(subKey);
    }
    const r = state.cycleRounds || 0;
    const firstSub = (r % 2 === 0) ? 'gugudan' : 'mathChallenge';
    const secondSub = (firstSub === 'gugudan') ? 'mathChallenge' : 'gugudan';
    if (state.mathRoundSubDone.includes(firstSub) && state.mathRoundSubDone.includes(secondSub)) {
      if (typeof markSectionCompleted === 'function') markSectionCompleted('math');
    } else {
      const nextLabel = window.getRequiredMathSubMode() === 'gugudan' ? '✖️ 구구단 챌린지' : '🧮 종합 수학 훈련';
      if (typeof saveState === 'function') saveState();
      if (typeof showToast === 'function') {
        showToast(`✅ 1단계 수학 클리어! 이제 [${nextLabel}]까지 완료하면 수학 섹션이 완성돼요!`, 'sky');
      }
    }
  };

  window.getMathOrderNoticeHtml = function (activeSub) {
    if (typeof isSectionLocked === 'function' && isSectionLocked('math')) return '';
    const req = window.getRequiredMathSubMode();
    if (!req) return '';
    const labelMap = { gugudan: '✖️ 구구단 챌린지', mathChallenge: '🧮 종합 수학 훈련' };
    const rNum = (typeof state === 'object' && state ? (state.cycleRounds || 0) : 0) + 1;
    const seqText = ((typeof state === 'object' && state ? (state.cycleRounds || 0) : 0) % 2 === 0)
      ? '구구단 → 종합 수학 훈련'
      : '종합 수학 훈련 → 구구단';
    const isMatch = req === activeSub;
    return `
      <div class="mb-5 p-4 rounded-2xl border-2 ${isMatch ? 'bg-rose-50 border-rose-300 text-rose-800' : 'bg-amber-50 border-amber-300 text-amber-800'} text-sm font-extrabold">
        🔄 ${rNum}라운드 수학 순서 (${seqText}): 지금은 <b>${labelMap[req]}</b>을(를) 먼저 클리어해야 해요!
      </div>
    `;
  };

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffleArr(arr) {
    if (typeof shuffle === 'function') return shuffle(arr);
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function ensureMathExtraStats() {
    if (typeof state !== 'object' || !state) return { solved: 0, correct: 0 };
    if (!state.mathChallengeStats || typeof state.mathChallengeStats !== 'object') {
      state.mathChallengeStats = { solved: 0, correct: 0 };
    }
    return state.mathChallengeStats;
  }

  function makeClockQuestion(idx) {
    const h = randInt(1, 11);
    const mins = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
    const m = mins[randInt(0, mins.length - 1)];
    const mode = idx % 2;

    if (mode === 0) {
      const nextH = h === 12 ? 1 : h + 1;
      const mText = m === 0 ? '숫자 12를' : `숫자 ${m / 5}을(를)`;
      const correctText = m === 0 ? `${h}시 정각` : `${h}시 ${m}분`;
      const acceptAnswers = m === 0
        ? [`${h}시 정각`, `${h}시정각`, `${h}시`, `${h}시 0분`, `${h}시0분`, `${h}:00`]
        : [`${h}시 ${m}분`, `${h}시${m}분`, `${h}:${String(m).padStart(2, '0')}`];

      return {
        id: `math_clock_in_${h}_${m}_${idx}`,
        subject: 'math',
        inputType: 'hanja_text',
        type: '🕒 시계 바늘 읽기 (직접 입력)',
        question: `짧은바늘(시침)이 숫자 ${h}${m >= 35 ? `과 ${nextH} 사이` : ''}에 있고, 긴바늘(분침)이 ${mText} 가리킬 때 몇 시 몇 분인지 직접 입력하세요. (예: 3시 25분)`,
        correctText,
        acceptAnswers,
        choices: [correctText],
        answer: 0,
        hints: [`긴바늘이 가리키는 숫자에 5를 곱하면 분을 구할 수 있어요!`],
        explain: `짧은바늘은 ${h}시, 긴바늘은 ${m === 0 ? '정각(0분)' : `${m}분`}을 가리키므로 [${correctText}]이에요!`,
      };
    } else {
      const addM = [15, 20, 25, 30, 40, 45][randInt(0, 5)];
      const totalM = m + addM;
      const resH = h + Math.floor(totalM / 60);
      const resM = totalM % 60;
      const startStr = m === 0 ? `${h}시 정각` : `${h}시 ${m}분`;
      const correctText = resM === 0 ? `${resH}시 정각` : `${resH}시 ${resM}분`;
      const acceptAnswers = resM === 0
        ? [`${resH}시 정각`, `${resH}시정각`, `${resH}시`, `${resH}시 0분`, `${resH}:00`]
        : [`${resH}시 ${resM}분`, `${resH}시${resM}분`, `${resH}:${String(resM).padStart(2, '0')}`];

      return {
        id: `math_clock_add_in_${h}_${m}_${addM}_${idx}`,
        subject: 'math',
        inputType: 'hanja_text',
        type: '⏰ 시간 계산하기 (직접 입력)',
        question: `지금 시각이 [${startStr}]일 때, ${addM}분 뒤는 몇 시 몇 분인지 직접 입력하세요. (예: 4시 10분)`,
        correctText,
        acceptAnswers,
        choices: [correctText],
        answer: 0,
        hints: [`분이 60분을 넘어가면 1시간이 올라가고 남은 분을 적어요.`],
        explain: `${startStr}에서 ${addM}분이 지나면 [${correctText}]이 됩니다!`,
      };
    }
  }

  function makeMoneyQuestion(idx) {
    if (idx % 2 === 0) {
      const c1000 = randInt(1, 4);
      const c500 = randInt(1, 3);
      const c100 = randInt(2, 7);
      const c50 = randInt(0, 1);
      const total = c1000 * 1000 + c500 * 500 + c100 * 100 + c50 * 50;
      const commaStr = total.toLocaleString();
      return {
        id: `math_money_sum_in_${total}_${idx}`,
        subject: 'math',
        inputType: 'hanja_text',
        type: '💰 동전·지폐 합계 (직접 입력)',
        question: `지갑에 1000원 지폐 ${c1000}장, 500원 동전 ${c500}개, 100원 동전 ${c100}개${c50 ? ', 50원 동전 1개' : ''}가 있어요. 모두 얼마인지 입력하세요. (예: 3500원)`,
        correctText: `${commaStr}원`,
        acceptAnswers: [`${total}`, `${total}원`, `${commaStr}`, `${commaStr}원`],
        choices: [`${commaStr}원`],
        answer: 0,
        hints: [`1000원짜리(${c1000 * 1000}원)와 500원짜리(${c500 * 500}원)부터 먼저 더해 보세요!`],
        explain: `${c1000 * 1000} + ${c500 * 500} + ${c100 * 100}${c50 ? ' + 50' : ''} = 모두 ${commaStr}원이에요!`,
      };
    } else {
      const pay = [2000, 3000, 5000][randInt(0, 2)];
      const price = pay === 2000
        ? [650, 800, 1150, 1300, 1450][randInt(0, 4)]
        : pay === 3000
          ? [1200, 1650, 2100, 2350][randInt(0, 3)]
          : [2400, 3150, 3700, 4250][randInt(0, 3)];
      const change = pay - price;
      const commaStr = change.toLocaleString();
      return {
        id: `math_money_change_in_${pay}_${price}_${idx}`,
        subject: 'math',
        inputType: 'hanja_text',
        type: '🛒 거스름돈 계산 (직접 입력)',
        question: `가게에서 ${price.toLocaleString()}원짜리 학용품을 사고 ${pay.toLocaleString()}원을 냈어요. 거스름돈은 얼마인지 입력하세요.`,
        correctText: `${commaStr}원`,
        acceptAnswers: [`${change}`, `${change}원`, `${commaStr}`, `${commaStr}원`],
        choices: [`${commaStr}원`],
        answer: 0,
        hints: [`낸 돈 ${pay.toLocaleString()}원에서 물건 값 ${price.toLocaleString()}원을 빼 보세요.`],
        explain: `${pay.toLocaleString()}원 - ${price.toLocaleString()}원 = 거스름돈 ${commaStr}원이에요!`,
      };
    }
  }

  function makeShapeQuestion(idx) {
    const shapes = [
      {
        q: '변이 3개이고 꼭짓점이 3개인 뾰족한 모양의 도형 이름을 입력하세요.',
        ans: '삼각형',
        accept: ['삼각형', '세모', '세모꼴'],
        hint: '변과 꼭짓점이 3개인 다각형이에요.',
        exp: '세 개의 선분으로 둘러싸인 도형은 [삼각형]이에요!',
      },
      {
        q: '네 각이 모두 직각이고 네 변의 길이가 모두 똑같은 사각형의 이름을 입력하세요.',
        ans: '정사각형',
        accept: ['정사각형'],
        hint: '네 변의 길이가 모두 바르게(정) 같은 사각형이에요.',
        exp: '네 각이 직각이고 네 변의 길이가 모두 같은 사각형은 [정사각형]이에요!',
      },
      {
        q: '오각형의 꼭짓점 수와 삼각형의 변의 수를 모두 더하면 몇 개인지 숫자로 입력하세요.',
        ans: '8개',
        accept: ['8', '8개'],
        hint: '오각형은 5개, 삼각형은 3개예요.',
        exp: '오각형 꼭짓점 5개 + 삼각형 변 3개 = 8개예요!',
      },
      {
        q: '꼭짓점과 곧은 변이 하나도 없고 어느 방향에서 보아도 둥근 도형 이름을 입력하세요.',
        ans: '원',
        accept: ['원', '동그라미'],
        hint: '한 글자 이름의 둥근 도형이에요.',
        exp: '둥근 모양으로 곧은 변과 꼭짓점이 없는 도형은 [원]이에요!',
      },
      {
        q: '벌집 모양처럼 변이 6개, 꼭짓점이 6개인 도형 이름을 입력하세요.',
        ans: '육각형',
        accept: ['육각형', '6각형'],
        hint: '숫자 6을 뜻하는 한자 육(六)이 들어가요.',
        exp: '변과 꼭짓점이 각각 6개인 다각형은 [육각형]이에요!',
      },
      {
        q: '사각형 2개와 삼각형 1개의 꼭짓점을 모두 합하면 몇 개인지 숫자로 입력하세요.',
        ans: '11개',
        accept: ['11', '11개'],
        hint: '사각형 꼭짓점은 4개씩 2개, 삼각형은 3개예요.',
        exp: '(4 × 2) + 3 = 8 + 3 = 11개예요!',
      },
    ];
    const picked = shapes[idx % shapes.length];
    return {
      id: `math_shape_in_${idx}`,
      subject: 'math',
      inputType: 'hanja_text',
      type: '📐 기초 도형 탐구 (직접 입력)',
      question: picked.q,
      correctText: picked.ans,
      acceptAnswers: picked.accept,
      choices: [picked.ans],
      answer: 0,
      hints: [picked.hint],
      explain: picked.exp,
    };
  }

  function makeWordProblemQuestion(idx) {
    const a = randInt(4, 9);
    const b = randInt(5, 11);
    const templates = [
      () => {
        const total = a + b + 1;
        return {
          q: `한 줄로 줄을 섰는데 서진이 앞에 ${a}명, 서진이 뒤에 ${b}명이 서 있어요. 줄을 선 사람은 모두 몇 명인지 입력하세요.`,
          ans: `${total}명`,
          accept: [`${total}`, `${total}명`],
          hint: `앞의 ${a}명과 뒤의 ${b}명, 그리고 서진이 본인(1명)도 꼭 더해야 해요!`,
          exp: `앞의 ${a}명 + 서진이 본인 1명 + 뒤의 ${b}명 = 모두 ${total}명이에요!`,
        };
      },
      () => {
        const total = a * 4;
        return {
          q: `포켓몬 카드 앨범 한 페이지에 카드를 4장씩 꽂을 수 있어요. ${a}페이지를 가득 채우면 카드는 모두 몇 장인지 입력하세요.`,
          ans: `${total}장`,
          accept: [`${total}`, `${total}장`, `${total}개`],
          hint: `4장씩 ${a}묶음이니까 곱셈식으로 계산해 보세요!`,
          exp: `4장씩 ${a}페이지이므로 4 × ${a} = ${total}장이에요!`,
        };
      },
      () => {
        const diff = randInt(3, 8);
        const sister = a + 5;
        const seojin = sister + diff;
        return {
          q: `동생은 구슬을 ${sister}개 가지고 있고, 서진이는 동생보다 ${diff}개 더 많이 가지고 있어요. 서진이의 구슬은 몇 개인지 입력하세요.`,
          ans: `${seojin}개`,
          accept: [`${seojin}`, `${seojin}개`],
          hint: `동생이 가진 ${sister}개보다 ${diff}개 더 많아요.`,
          exp: `${sister} + ${diff} = ${seojin}개예요!`,
        };
      },
      () => {
        return {
          q: `토끼 ${a}마리가 모여 있어요. 토끼 한 마리에 귀가 2개, 다리가 4개라면 토끼 ${a}마리의 다리는 모두 몇 개인지 입력하세요.`,
          ans: `${a * 4}개`,
          accept: [`${a * 4}`, `${a * 4}개`],
          hint: `귀가 아니라 '다리'의 수예요! 한 마리에 다리 4개씩 ${a}마리입니다.`,
          exp: `다리 4개씩 ${a}마리이므로 4 × ${a} = ${a * 4}개예요!`,
        };
      },
    ];
    const built = templates[idx % templates.length]();
    return {
      id: `math_word_in_${a}_${b}_${idx}`,
      subject: 'math',
      inputType: 'hanja_text',
      type: '📖 수학 문장제 추론 (직접 입력)',
      question: built.q,
      correctText: built.ans,
      acceptAnswers: built.accept,
      choices: [built.ans],
      answer: 0,
      hints: [built.hint],
      explain: built.exp,
    };
  }

  function getPrimeFactors(n) {
    const factors = [];
    let num = n;
    let d = 2;
    while (d * d <= num) {
      while (num % d === 0) {
        factors.push(d);
        num = Math.floor(num / d);
      }
      d += 1;
    }
    if (num > 1) factors.push(num);
    return factors;
  }

  function getFactorPairs(n) {
    const pairs = [];
    for (let i = 2; i * i <= n; i++) {
      if (n % i === 0) pairs.push([i, n / i]);
    }
    return pairs;
  }

  const COMPOSITE_10_TO_100 = [];
  for (let n = 10; n <= 100; n++) {
    if (getPrimeFactors(n).length >= 2) COMPOSITE_10_TO_100.push(n);
  }

  function makeFactorizationQuestion(idx) {
    const n = COMPOSITE_10_TO_100[randInt(0, COMPOSITE_10_TO_100.length - 1)];
    const primes = getPrimeFactors(n);
    const pairs = getFactorPairs(n);
    const primeStr = primes.join(' × ');

    const acceptSet = new Set();
    const addVariants = (numsArr) => {
      acceptSet.add(numsArr.join('×'));
      acceptSet.add(numsArr.join('x'));
      acceptSet.add(numsArr.join('*'));
      acceptSet.add(numsArr.join(' × '));
    };

    addVariants(primes);
    addVariants([...primes].reverse());
    pairs.forEach(([p1, p2]) => {
      addVariants([p1, p2]);
      addVariants([p2, p1]);
    });

    const samplePair = pairs[pairs.length - 1];
    const pairGuide = pairs.map(([p1, p2]) => `${p1} × ${p2}`).join(', ');

    return {
      id: `math_factor_${n}_${idx}`,
      subject: 'math',
      inputType: 'hanja_text',
      type: '🔢 10~100 인수분해 (직접 입력)',
      question: `숫자 [ ${n} ]을(를) 1보다 큰 수들의 곱셈식으로 인수분해해 보세요!\n(예: 12 → 3 × 4 또는 2 × 2 × 3 / 곱셈 기호는 x 나 * 로 입력해도 돼요)`,
      correctText: primeStr,
      acceptAnswers: Array.from(acceptSet),
      choices: [primeStr],
      answer: 0,
      hints: [
        `${n}은(는) ${samplePair[0]}단 구구단이나 ${samplePair[0]}로 나누어떨어지는 수예요! (${samplePair[0]} × ? = ${n})`,
      ],
      explain: `${n}의 소인수분해는 [${primeStr}]이고, 두 수의 곱으로는 [${pairGuide}]로 분해할 수 있어요!`,
    };
  }

  function generateMathChallengeQuestions(count = 10, cat = 'ALL') {
    const generators = {
      CLOCK: makeClockQuestion,
      MONEY: makeMoneyQuestion,
      SHAPE: makeShapeQuestion,
      WORD: makeWordProblemQuestion,
      FACTOR: makeFactorizationQuestion,
    };
    const keys = ['CLOCK', 'MONEY', 'SHAPE', 'WORD', 'FACTOR'];
    const list = [];
    for (let i = 0; i < count; i++) {
      const targetKey = cat === 'ALL' ? keys[i % keys.length] : cat;
      list.push(generators[targetKey](i + randInt(1, 80)));
    }
    return shuffleArr(list);
  }

  window.selectMathChallengeCat = function (catKey) {
    selectedMathCat = catKey;
    if (typeof renderStage === 'function') renderStage();
  };

  window.startMathChallengeSession = function (count = 10) {
    if (typeof isSectionLocked === 'function' && isSectionLocked('math')) {
      const rem = typeof getRemainingSections === 'function'
        ? getRemainingSections().map((k) => SECTION_META[k].label).join(', ')
        : '';
      if (typeof showToast === 'function') {
        showToast(`🔒 이번 라운드 [수학] 완료! 남은 섹션(${rem})을 먼저 풀어 주세요.`, 'amber');
      }
      return;
    }

    if (typeof canStartMathSubMode === 'function' && !canStartMathSubMode('mathChallenge')) {
      if (typeof showToast === 'function') {
        showToast('🔄 이번 라운드 수학은 [✖️ 구구단 챌린지]를 먼저 클리어해야 해요!', 'amber');
      }
      return;
    }

    const questions = generateMathChallengeQuestions(count, selectedMathCat);
    const catMeta = MATH_CATS.find((c) => c.key === selectedMathCat) || MATH_CATS[0];

    quizSession = {
      mode: 'mathChallenge',
      title: `🧮 종합 수학 훈련 · ${catMeta.label} (${count}문제)`,
      questions,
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

  function renderMathChallengeHome(root) {
    const st = ensureMathExtraStats();
    const lockBanner = typeof renderSectionLockBanner === 'function' ? renderSectionLockBanner('math') : '';
    const orderNotice = typeof getMathOrderNoticeHtml === 'function' ? getMathOrderNoticeHtml('mathChallenge') : '';
    const allowed = typeof canStartMathSubMode === 'function' ? canStartMathSubMode('mathChallenge') : true;

    root.innerHTML = `
      <section class="bg-white rounded-3xl border-2 border-rose-200 p-7 sm:p-8 shadow-sm">
        <div class="flex items-start justify-between flex-wrap gap-4 mb-6">
          <div>
            <span class="inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-extrabold mb-2">
              100% 직접 입력형 · 시계 · 돈 계산 · 기초 도형 · 문장제 · 10~100 인수분해
            </span>
            ${lockBanner}
            ${orderNotice}
            <h2 class="text-3xl font-extrabold text-slate-800">🧮 종합 수학 훈련 (직접 입력형)</h2>
            <p class="text-base font-bold text-slate-500 mt-1">
              찍기 없이 스스로 생각해서 답을 직접 입력하는 능동형 수학 훈련이에요! (<b>80% 이상 정답 시 종합 수학 클리어!</b>)
            </p>
          </div>
          <div class="bg-rose-50 border border-rose-200 rounded-2xl px-5 py-3 text-right">
            <div class="text-xs font-extrabold text-rose-600">종합 수학 누적</div>
            <div class="text-2xl font-extrabold text-slate-800">${st.correct || 0} / ${st.solved || 0}정답</div>
          </div>
        </div>

        <div class="mb-6">
          <div class="text-xs font-extrabold text-slate-400 mb-2">훈련 영역 선택</div>
          <div class="flex flex-wrap gap-2">
            ${MATH_CATS.map((c) => `
              <button type="button" onclick="selectMathChallengeCat('${c.key}')"
                class="px-4 py-2.5 rounded-full text-sm font-extrabold border-2 cursor-pointer transition ${
                  selectedMathCat === c.key
                    ? 'bg-rose-600 border-rose-600 text-white shadow-sm'
                    : 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100'
                }">${c.icon} ${c.label}</button>
            `).join('')}
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
          ${[5, 10, 15].map((n) => `
            <button type="button" ${!allowed ? 'disabled' : ''} onclick="startMathChallengeSession(${n})"
              class="group p-6 rounded-3xl bg-gradient-to-b from-rose-50 to-white border-2 border-rose-200 ${allowed ? 'hover:border-rose-500 hover:shadow-lg cursor-pointer' : 'opacity-50 cursor-not-allowed'} transition text-center">
              <div class="text-4xl font-extrabold text-rose-600 ${allowed ? 'group-hover:scale-110' : ''} transition mb-2">${n}문제</div>
              <div class="text-sm font-extrabold text-skyNote-600">✍️ 직접 입력형 풀이</div>
              <div class="text-xs font-bold text-slate-400 mt-1">80%↑ 종합 수학 클리어</div>
            </button>
          `).join('')}
        </div>

        <div class="bg-rose-50/70 rounded-2xl p-5 border border-rose-100 flex items-center justify-between flex-wrap gap-3">
          <div class="text-sm font-bold text-slate-600">
            💡 <b>인수분해 입력 팁:</b> 예를 들어 <b>24</b>는 <code>2 x 2 x 2 x 3</code> 또는 <code>4 x 6</code>, <code>3 x 8</code>처럼 곱셈 기호(<code>x</code> 또는 <code>*</code>)로 자유롭게 분해해 입력하면 모두 정답으로 인정돼요!
          </div>
          <button type="button" onclick="switchTab('gugudan')"
            class="px-4 py-2 rounded-xl bg-white hover:bg-rose-100 border border-rose-300 text-rose-700 text-xs font-extrabold cursor-pointer">
            ✖️ 구구단 챌린지로 이동 →
          </button>
        </div>
      </section>
    `;
  }

  function hookMathChallengeLifecycle() {
    if (typeof window.markSectionCompleted === 'function' && !window.markSectionCompleted._mathRoundResetHooked) {
      const origMark = window.markSectionCompleted;
      window.markSectionCompleted = function () {
        const prevRounds = typeof state === 'object' && state ? (state.cycleRounds || 0) : 0;
        const res = origMark.apply(this, arguments);
        const nextRounds = typeof state === 'object' && state ? (state.cycleRounds || 0) : 0;
        if (nextRounds > prevRounds && typeof state === 'object' && state) {
          state.mathRoundSubDone = [];
          if (typeof saveState === 'function') saveState();
        }
        return res;
      };
      window.markSectionCompleted._mathRoundResetHooked = true;
    }

    if (typeof window.renderStage === 'function' && !window.renderStage._mathChallengeHooked) {
      const origRender = window.renderStage;
      window.renderStage = function () {
        if (typeof currentTab !== 'undefined' && currentTab === 'mathChallenge' && !(typeof quizSession !== 'undefined' && quizSession)) {
          const root = document.getElementById('main-stage');
          if (root) {
            if (typeof updateSidebarUI === 'function') updateSidebarUI();
            renderMathChallengeHome(root);
            return;
          }
        }
        return origRender.apply(this, arguments);
      };
      window.renderStage._mathChallengeHooked = true;
    }

    if (typeof window.completeCurrentQuizSession === 'function' && !window.completeCurrentQuizSession._mathChallengeHooked) {
      const origComplete = window.completeCurrentQuizSession;
      window.completeCurrentQuizSession = function () {
        const s = typeof quizSession !== 'undefined' ? quizSession : null;
        const alreadyDone = Boolean(s && s._mathChallengeProcessed);
        const res = origComplete.apply(this, arguments);

        if (s && s.completed && s.mode === 'mathChallenge' && !alreadyDone) {
          s._mathChallengeProcessed = true;
          const total = (s.questions || []).filter((q) => !q.isDelayedRetry).length || (s.questions || []).length || 1;
          const correct = s.firstTryCorrectCount || 0;
          const st = ensureMathExtraStats();
          st.solved += total;
          st.correct += correct;
          if (correct / total >= 0.8 && typeof recordMathSubClear === 'function') {
            recordMathSubClear('mathChallenge');
          }
          if (typeof saveState === 'function') saveState();
        }
        return res;
      };
      window.completeCurrentQuizSession._mathChallengeHooked = true;
    }
  }

  window.addEventListener('load', () => {
    ensureMathExtraStats();
    hookMathChallengeLifecycle();
    if (typeof currentTab !== 'undefined' && currentTab === 'mathChallenge' && typeof renderStage === 'function') {
      renderStage();
    }
  });
})();