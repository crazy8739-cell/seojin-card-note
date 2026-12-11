// 9-1C~D. 국어 · 사자성어 홈
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    // ---------- 9-1C. 국어 맞춤법 · 기초독해 홈 ----------
    let koreanCatFilter = 'ALL';
    function renderKoreanHome(root) {
      const allKor = getAllKoreanItems();
      const learnedKor = allKor.filter(k => isMasteredStat(state.koreanStats?.[k.id])).length;
      const learnedSpell = KOREAN_SPELLING.filter(k => (state.koreanStats?.[k.id]?.correct || 0) >= 1).length;
      const learnedRead = KOREAN_READING.filter(k => (state.koreanStats?.[k.id]?.correct || 0) >= 1).length;

      const multiCount = getFlattenedMultiReadingItems().length;
      const filterBtns = [
        { key: 'ALL', label: `전체 (${allKor.length}문제)` },
        { key: 'HME_ONLY', label: `🏆 HME 실전 유형 (${KOREAN_HME_PRACTICAL.length}문제)` },
        { key: 'MULTI_SET', label: `📚 1지문 3문항 심화독해 (${KOREAN_MULTI_SETS.length}세트)` },
        { key: 'VOCAB_LOGIC_ONLY', label: `🔗 접속어·속담·어휘 (${KOREAN_VOCAB_LOGIC.length}문제)` },
        { key: 'READING_ONLY', label: `📖 독해 전체 (${KOREAN_READING.length + multiCount}문제)` },
        { key: 'SPELLING_ONLY', label: `✍️ 맞춤법만 (${KOREAN_SPELLING.length}문제)` },
        { key: '접속어 · 문장 연결', label: '접속어 · 문장 연결' },
        { key: '속담 · 관용표현', label: '속담 · 관용표현' },
        { key: '어휘 문맥 쓰임', label: '어휘 문맥 쓰임' },
        { key: '기초독해 · 사실/까닭', label: '독해: 사실·까닭' },
        { key: '기초독해 · 중심생각/추론', label: '독해: 중심생각·추론' },
        { key: '되/돼 · 안/않', label: '되/돼 · 안/않' },
        { key: '자주 틀리는 말', label: '자주 틀리는 말' },
        { key: '헷갈리는 표현', label: '헷갈리는 표현' },
        { key: '소리 vs 표기', label: '소리 vs 표기' },
        { key: '기초 띄어쓰기', label: '기초 띄어쓰기' },
      ];

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-amber-200 p-8 shadow-sm">
          <div class="flex items-start justify-between flex-wrap gap-4 mb-6">
            <div>
              <span class="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-extrabold mb-2">맞춤법 100 + 기초독해 100 + HME 실전 30 + 접속어·속담·어휘 30 + 심화독해 18 (총 ${allKor.length}문제)</span>
              ${renderSectionLockBanner('korean')}<h2 class="text-3xl font-extrabold text-slate-800">🇰🇷 국어 맞춤법 · 기초독해</h2>
              <p class="text-base font-bold text-slate-500 mt-1">헷갈리는 맞춤법과 짧은 글 읽기(사실 확인·까닭·중심 생각)를 풀고 포켓몬 카드팩을 받아요!</p>
            </div>
            <div class="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-3 text-right">
              <div class="text-xs font-extrabold text-amber-700">익힌 국어 문제</div>
              <div class="text-2xl font-extrabold text-slate-800">${learnedKor} / ${allKor.length}문제</div>
              <div class="text-[11px] font-bold text-slate-500 mt-0.5">맞춤법 ${learnedSpell}/${KOREAN_SPELLING.length} · 독해 ${learnedRead}/${KOREAN_READING.length}</div>
            </div>
          </div>

          <div class="mb-6">
            <div class="text-xs font-extrabold text-slate-400 mb-2">영역 · 유형 선택</div>
            <div class="flex flex-wrap gap-2">
              ${filterBtns.map(b => `
                <button onclick="koreanCatFilter='${b.key}'; renderStage();" class="px-4 py-2 rounded-full text-sm font-extrabold border-2 cursor-pointer transition ${
                  koreanCatFilter === b.key ? 'bg-amber-500 border-amber-500 text-white shadow-sm' : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                }">${b.label}</button>
              `).join('')}
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-7">
            ${[5, 10, 15, 20].map(n => `
              <button onclick="startKoreanSession(${n})" class="group p-6 rounded-3xl bg-gradient-to-b from-amber-50 to-white border-2 border-amber-200 hover:border-amber-500 hover:shadow-lg transition text-center cursor-pointer">
                <div class="text-4xl font-extrabold text-amber-600 group-hover:scale-110 transition mb-2">${n}문제</div>
                <div class="text-sm font-extrabold text-skyNote-600">🎁 ${n >= QUESTIONS_PER_PACK ? `🎁 +${Math.floor(n / QUESTIONS_PER_PACK)}팩 지급` : `📈 누적 +${n}/${QUESTIONS_PER_PACK} 진행`}</div>
                <div class="text-xs font-bold text-slate-400 mt-1">쉬운 해설 포함</div>
              </button>
            `).join('')}
          </div>

          <div class="bg-amber-50/70 rounded-2xl p-5 border border-amber-100">
            <div class="font-extrabold text-slate-700 mb-2">💡 국어 학습 팁</div>
            <ul class="text-sm font-bold text-slate-600 space-y-1.5">
              <li>• <b>기초독해</b>에서는 짧은 글을 끝까지 천천히 읽고, 글 속에 숨어 있는 힌트를 찾아보세요.</li>
              <li>• 한문·영어·국어 어느 과목을 풀어도 <b>누적 25문제마다 카드팩 1개</b>가 똑같이 쌓여요!</li>
            </ul>
          </div>
        </section>
      `;
    }

    function startKoreanSession(count) {
      if (isSectionLocked('korean')) {
        const rem = getRemainingSections().map(k => SECTION_META[k].label).join(', ');
        showToast(`🔒 이번 라운드 [국어] 완료! 남은 섹션(${rem})을 먼저 풀어 주세요.`, 'amber');
        return;
      }
      const questions = generateKoreanQuestions(count, koreanCatFilter);
      const labelMap = { ALL: '전체', MULTI_SET: '1지문 3문항 심화독해', HME_ONLY: 'HME 실전 유형', VOCAB_LOGIC_ONLY: '접속어·속담·어휘', READING_ONLY: '독해 전체', SPELLING_ONLY: '맞춤법' };
      const catLabel = labelMap[koreanCatFilter] || koreanCatFilter;
      quizSession = {
        mode: 'korean',
        title: `국어 · ${catLabel} (${count}문제)`,
        questions,
        index: 0,
        selected: null,
        isAnswered: false,
        isRetrying: false,
        firstTryCorrectCount: 0,
        wrongIndices: new Set(),
        completed: false,
        earnedPacks: 0,
      };
      renderStage();
    }

    // ---------- 9-1D. 사자성어 · 고사성어 홈 ----------
    let idiomCatFilter = 'ALL';
    function renderIdiomHome(root) {
      const learnedIdiom = IDIOM_LIST.filter(x => isMasteredStat(state.idiomStats?.[x.id])).length;
      const cats = [
        { key: 'ALL', label: `전체 (${IDIOM_LIST.length}개)` },
        { key: '고사성어', label: '📜 유래가 있는 고사성어' },
        { key: '동물·자연', label: '🐯 동물·자연 사자성어' },
        { key: '생활·관계', label: '🤝 생활·인간관계' },
        { key: '노력·교훈', label: '🔥 노력·교훈' },
      ];

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-orange-200 p-8 shadow-sm">
          <div class="flex items-start justify-between flex-wrap gap-4 mb-6">
            <div>
              <span class="inline-block px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-extrabold mb-2">초등 필수 사자성어 · 고사성어 100선</span>
              ${renderSectionLockBanner('hanja')}${getHanjaOrderNoticeHtml('idiom')}<h2 class="text-3xl font-extrabold text-slate-800">🏮 사자성어 · 고사성어</h2>
              <p class="text-base font-bold text-slate-500 mt-1">모순, 어부지리, 일석이조, 역지사지 등 재미있는 옛이야기와 함께 사자성어를 익혀요!</p>
            </div>
            <div class="bg-orange-50 border border-orange-200 rounded-2xl px-5 py-3 text-right">
              <div class="text-xs font-extrabold text-orange-700">익힌 사자성어</div>
              <div class="text-2xl font-extrabold text-slate-800">${learnedIdiom} / ${IDIOM_LIST.length}개</div>
            </div>
          </div>

          <div class="mb-6">
            <div class="text-xs font-extrabold text-slate-400 mb-2">주제 선택</div>
            <div class="flex flex-wrap gap-2">
              ${cats.map(c => `
                <button onclick="idiomCatFilter='${c.key}'; renderStage();" class="px-4 py-2 rounded-full text-sm font-extrabold border-2 cursor-pointer transition ${
                  idiomCatFilter === c.key ? 'bg-orange-500 border-orange-500 text-white shadow-sm' : 'bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100'
                }">${c.label}</button>
              `).join('')}
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-7">
            ${[5, 10, 15, 20].map(n => `
              <button onclick="startIdiomSession(${n})" class="group p-6 rounded-3xl bg-gradient-to-b from-orange-50 to-white border-2 border-orange-200 hover:border-orange-500 hover:shadow-lg transition text-center cursor-pointer">
                <div class="text-4xl font-extrabold text-orange-600 group-hover:scale-110 transition mb-2">${n}문제</div>
                <div class="text-sm font-extrabold text-amber-600">🎁 ${n >= QUESTIONS_PER_PACK ? `🎁 +${Math.floor(n / QUESTIONS_PER_PACK)}팩 지급` : `📈 누적 +${n}/${QUESTIONS_PER_PACK} 진행`}</div>
                <div class="text-xs font-bold text-slate-400 mt-1">뜻·상황·빈칸 3유형</div>
              </button>
            `).join('')}
          </div>

          <div class="bg-orange-50/70 rounded-2xl p-5 border border-orange-100">
            <div class="font-extrabold text-slate-700 mb-2">💡 사자성어 학습 팁</div>
            <ul class="text-sm font-bold text-slate-600 space-y-1.5">
              <li>• <b>속뜻 맞히기 · 상황에 맞는 성어 고르기 · 빈칸 글자 채우기</b> 3가지 유형이 골고루 나와요.</li>
              <li>• 문제를 풀고 나면 해설에 <b>옛이야기(유래)</b>가 함께 나와 오래 기억할 수 있어요!</li>
            </ul>
          </div>
        </section>
      `;
    }

    function startIdiomSession(count) {
      if (isSectionLocked('hanja')) {
        const rem = getRemainingSections().map(k => SECTION_META[k].label).join(', ');
        showToast(`🔒 이번 라운드 [한문] 완료! 남은 섹션(${rem})을 먼저 풀어 주세요.`, 'amber');
        return;
      }
      if (!canStartHanjaSubMode('idiom')) {
        showToast('🔒 이번 라운드 한문은 [한자 연습]을 먼저 클리어해야 해요!', 'amber');
        return;
      }
      const questions = generateIdiomQuestions(count, idiomCatFilter);
      const catLabel = idiomCatFilter === 'ALL' ? '전체' : idiomCatFilter;
      quizSession = {
        mode: 'idiom',
        title: `사자·고사성어 · ${catLabel} (${count}문제)`,
        questions,
        index: 0,
        selected: null,
        isAnswered: false,
        isRetrying: false,
        firstTryCorrectCount: 0,
        wrongIndices: new Set(),
        completed: false,
        earnedPacks: 0,
      };
      renderStage();
    }


