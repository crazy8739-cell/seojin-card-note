// 9-1F~. 한국사 · 국기 퀴즈
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    // ---------- 9-1F. 초등 한국사 홈 (순환 잠금 없음 · 자유 도전) ----------
    let historyCatFilter = 'ALL';
    function renderHistoryHome(root) {
      const learnedHist = KOREAN_HISTORY.filter(h => isMasteredStat(state.historyStats?.[h.id])).length;
      const cats = [
        { key: 'ALL', label: `전체 시대 (${KOREAN_HISTORY.length}문제)` },
        { key: '선사·고조선', label: '🪨 선사·고조선' },
        { key: '삼국·발해', label: '⚔️ 삼국·발해' },
        { key: '고려', label: '🏺 고려' },
        { key: '조선', label: '👑 조선' },
        { key: '근현대', label: '🇰🇷 근현대' },
      ];

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-indigo-200 p-8 shadow-sm">
          <div class="flex items-start justify-between flex-wrap gap-4 mb-6">
            <div>
              <span class="inline-block px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-extrabold mb-2">초등 한국사 · 한능검 기초 60문제 · 자유 도전</span>
              <h2 class="text-3xl font-extrabold text-slate-800">🏛️ 초등 한국사 연습</h2>
              <p class="text-base font-bold text-slate-500 mt-1">선사 시대부터 근현대까지 우리 역사의 핵심 인물과 사건을 재미있게 익혀요! (순환 잠금 없이 언제든 도전 가능)</p>
            </div>
            <div class="bg-indigo-50 border border-indigo-200 rounded-2xl px-5 py-3 text-right">
              <div class="text-xs font-extrabold text-indigo-600">익힌 한국사</div>
              <div class="text-2xl font-extrabold text-slate-800">${learnedHist} / ${KOREAN_HISTORY.length}문제</div>
            </div>
          </div>

          <div class="mb-6">
            <div class="text-xs font-extrabold text-slate-400 mb-2">시대 선택</div>
            <div class="flex flex-wrap gap-2">
              ${cats.map(c => `
                <button onclick="historyCatFilter='${c.key}'; renderStage();" class="px-4 py-2 rounded-full text-sm font-extrabold border-2 cursor-pointer transition ${
                  historyCatFilter === c.key ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm' : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                }">${c.label}</button>
              `).join('')}
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-7">
            ${[5, 10, 15, 20].map(n => `
              <button onclick="startHistorySession(${n})" class="group p-6 rounded-3xl bg-gradient-to-b from-indigo-50 to-white border-2 border-indigo-200 hover:border-indigo-500 hover:shadow-lg transition text-center cursor-pointer">
                <div class="text-4xl font-extrabold text-indigo-600 group-hover:scale-110 transition mb-2">${n}문제</div>
                <div class="text-sm font-extrabold text-skyNote-600">📈 누적 +${n}/${QUESTIONS_PER_PACK} (80%↑)</div>
                <div class="text-xs font-bold text-slate-400 mt-1">시대별 핵심 정리</div>
              </button>
            `).join('')}
          </div>

          <div class="bg-indigo-50/70 rounded-2xl p-5 border border-indigo-100">
            <div class="font-extrabold text-slate-700 mb-2">💡 한국사 학습 팁</div>
            <ul class="text-sm font-bold text-slate-600 space-y-1.5">
              <li>• 한국사 섹션은 <b>5과목 순환 잠금 없이</b> 언제든지 자유롭게 풀 수 있어요.</li>
              <li>• 세션 <b>정답률 80% 이상</b> 시 풀이 문항 수가 카드팩 누적 게이지(25문제당 1팩)에 반영돼요.</li>
            </ul>
          </div>
        </section>
      `;
    }

    function startHistorySession(count) {
      const questions = generateHistoryQuestions(count, historyCatFilter);
      const catLabel = historyCatFilter === 'ALL' ? '전체 시대' : historyCatFilter;
      quizSession = {
        mode: 'history',
        title: `초등 한국사 · ${catLabel} (${count}문제)`,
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

    // ---------- 9-1G. 사회: 세계 국기 퀴즈 (100개국 · 배우기→퀴즈 · 7가지 유형 · 짝 맞추기) ----------
    const FLAG_CONTINENTS = ['아시아', '유럽', '아프리카', '북미·남미', '오세아니아'];
    let flagSelectedContinent = 'ALL';
    let flagSelectedLevel = 3;
    let flagSelectedType = 'MIX';
    let flagSpeedMode = false;
    let flagStudySession = null;
    let flagMatchSession = null;
    let flagTimerId = null;

    function stopFlagTimer() {
      if (flagTimerId) {
        clearInterval(flagTimerId);
        flagTimerId = null;
      }
    }

    function getCountriesPool() {
      if (Array.isArray(window.COUNTRIES_DATA) && window.COUNTRIES_DATA.length > 0) {
        return window.COUNTRIES_DATA;
      }
      return [];
    }

    function renderFlagImgHtml(code, className = 'w-40 aspect-[4/3] rounded-xl border border-slate-200 object-cover') {
      const c = String(code || '').toLowerCase();
      const upper = c.toUpperCase();
      const cdnUrl = `https://cdn.jsdelivr.net/gh/lipis/flag-icons@7.2.3/flags/4x3/${c}.svg`;
      return `
        <div class="relative inline-flex items-center justify-center overflow-hidden bg-slate-100 ${className}">
          <img src="./flags/${c}.svg" data-cdn="${cdnUrl}" alt="${upper}" class="w-full h-full object-cover"
            onerror="if(!this.dataset.triedCdn){ this.dataset.triedCdn='1'; this.src=this.dataset.cdn; } else { this.style.display='none'; this.nextElementSibling.style.display='flex'; }" />
          <div style="display:none;" class="w-full h-full items-center justify-center flex-col bg-slate-200 text-slate-700 font-extrabold text-2xl tracking-widest">
            <span>${upper}</span>
            <span class="text-[11px] font-bold text-slate-500 mt-1">flags/${c}.svg</span>
          </div>
        </div>
      `;
    }

    function getSimilarGroupCodes(code) {
      const groups = Array.isArray(window.FLAG_SIMILAR_GROUPS) ? window.FLAG_SIMILAR_GROUPS : [];
      const found = groups.find(g => g.includes(code));
      return found ? found.filter(c => c !== code) : [];
    }

    function pickFlagDistractors(target, allPool, count = 3, isCapital = false) {
      const picked = [];
      const usedCodes = new Set([target.code]);
      const usedCapPrefixes = new Set([String(target.capitalKo || '').slice(0, 2)]);

      const canAdd = (cand) => {
        if (!cand || usedCodes.has(cand.code)) return false;
        if (isCapital) {
          const pref = String(cand.capitalKo || '').slice(0, 2);
          if (pref.length >= 2 && usedCapPrefixes.has(pref)) return false;
          if (cand.capitalKo === target.capitalKo) return false;
        }
        return true;
      };

      const pushCand = (cand) => {
        usedCodes.add(cand.code);
        usedCapPrefixes.add(String(cand.capitalKo || '').slice(0, 2));
        picked.push(cand);
      };

      if (flagSelectedLevel >= 3 && !isCapital) {
        const simCodes = shuffle(getSimilarGroupCodes(target.code));
        for (const sc of simCodes) {
          const obj = allPool.find(x => x.code === sc);
          if (canAdd(obj)) pushCand(obj);
          if (picked.length >= count) return picked;
        }
      }

      const sameCont = shuffle(allPool.filter(x => x.continent === target.continent));
      for (const cand of sameCont) {
        if (canAdd(cand)) pushCand(cand);
        if (picked.length >= count) return picked;
      }

      for (const cand of shuffle(allPool)) {
        if (canAdd(cand)) pushCand(cand);
        if (picked.length >= count) return picked;
      }
      return picked;
    }

    function buildFlagExplanation(c) {
      return `<b>${c.nameKo}(${c.nameEn})</b> · 대륙: ${c.continent} · ${c.capitalRole || '수도'}: <b>${c.capitalKo}</b> · 인사말: ${c.greeting || '-'}<br/>🏳️ ${c.flagDesc || ''}`;
    }

    function josa(word, withBatchim, withoutBatchim) {
      if (!word) return withoutBatchim;
      const lastChar = String(word).trim().slice(-1);
      const code = lastChar.charCodeAt(0);
      if (code >= 0xAC00 && code <= 0xD7A3) {
        return (code - 0xAC00) % 28 !== 0 ? withBatchim : withoutBatchim;
      }
      return withoutBatchim;
    }

    function generateFlagQuestions(targetList, typeMode = 'MIX') {
      const allPool = getCountriesPool();
      const modes = shuffle(['F2N', 'N2C', 'F2C', 'C2N', 'C_INPUT', 'CONT']);
      const list = [];

      targetList.forEach((c, idx) => {
        const mode = typeMode === 'MIX' ? modes[idx % modes.length] : typeMode;
        const explain = buildFlagExplanation(c);

        if (mode === 'F2N') {
          const dist = pickFlagDistractors(c, allPool, 3, false);
          const raw = shuffle([c, ...dist]);
          list.push({
            id: `flag_f2n_${c.code}_${idx}`,
            subject: 'flags',
            countryCode: c.code,
            flagCode: c.code,
            type: '🌍 국기 → 나라 이름',
            question: '이 국기는 어느 나라의 국기인가요?',
            choices: raw.map(x => x.nameKo),
            answer: raw.findIndex(x => x.code === c.code),
            explain,
          });
        } else if (mode === 'N2C') {
          const dist = pickFlagDistractors(c, allPool, 3, true);
          const raw = shuffle([c, ...dist]);
          list.push({
            id: `flag_n2c_${c.code}_${idx}`,
            subject: 'flags',
            countryCode: c.code,
            flagCode: null,
            type: '🏛️ 나라 → 수도',
            question: `${c.nameKo}의 ${c.capitalRole || '수도'}는 어디인가요?`,
            choices: raw.map(x => x.capitalKo),
            answer: raw.findIndex(x => x.code === c.code),
            explain,
          });
        } else if (mode === 'F2C') {
          const dist = pickFlagDistractors(c, allPool, 3, true);
          const raw = shuffle([c, ...dist]);
          list.push({
            id: `flag_f2c_${c.code}_${idx}`,
            subject: 'flags',
            countryCode: c.code,
            flagCode: c.code,
            type: '🔥 국기 → 수도 (고난도)',
            question: `이 국기를 쓰는 나라의 ${c.capitalRole || '수도'}는 어디인가요?`,
            choices: raw.map(x => x.capitalKo),
            answer: raw.findIndex(x => x.code === c.code),
            explain,
          });
        } else if (mode === 'C2N') {
          const dist = pickFlagDistractors(c, allPool, 3, false);
          const raw = shuffle([c, ...dist]);
          list.push({
            id: `flag_c2n_${c.code}_${idx}`,
            subject: 'flags',
            countryCode: c.code,
            flagCode: null,
            type: '🗺️ 수도 → 나라',
            question: `${c.capitalKo}${josa(c.capitalKo, '을', '를')} ${c.capitalRole || '수도'}로 하는 나라는 어디인가요?`,
            choices: raw.map(x => x.nameKo),
            answer: raw.findIndex(x => x.code === c.code),
            explain,
          });
        } else if (mode === 'C_INPUT') {
          const accepts = [c.capitalKo, ...(c.capitalAliases || [])];
          list.push({
            id: `flag_cin_${c.code}_${idx}`,
            subject: 'flags',
            countryCode: c.code,
            inputType: 'hanja_text',
            flagCode: c.code,
            type: '✍️ 수도 직접 입력',
            question: `${c.nameKo}의 ${c.capitalRole || '수도'} 이름을 한글로 입력하세요.`,
            correctText: c.capitalKo,
            acceptAnswers: accepts,
            choices: [c.capitalKo],
            answer: 0,
            explain,
          });
        } else {
          const contChoices = shuffle(FLAG_CONTINENTS.filter(ct => ct !== c.continent)).slice(0, 3);
          const choices = shuffle([c.continent, ...contChoices]);
          list.push({
            id: `flag_cont_${c.code}_${idx}`,
            subject: 'flags',
            countryCode: c.code,
            flagCode: c.code,
            type: '🧭 대륙 고르기',
            question: `${c.nameKo}${josa(c.nameKo, '은', '는')} 어느 대륙에 있나요?`,
            choices,
            answer: choices.indexOf(c.continent),
            explain,
          });
        }
      });

      return list;
    }

    function renderFlagQuizHome(root) {
      flagSelectedContinent = 'ALL';
      flagSelectedLevel = 3;
      const allC = getCountriesPool();
      const learnedFlags = allC.filter(c => (state.flagStats?.[c.code]?.correct || 0) >= 1).length;

      const typeOpts = [
        { key: 'MIX',     label: '🧩 전체 혼합' },
        { key: 'F2N',     label: '🏳️ 국기→나라' },
        { key: 'N2C',     label: '🏛️ 나라→수도' },
        { key: 'F2C',     label: '🔥 국기→수도' },
        { key: 'C2N',     label: '🗺️ 수도→나라' },
        { key: 'C_INPUT', label: '✍️ 수도 입력' },
        { key: 'CONT',    label: '🧭 대륙 고르기' },
      ];

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-emerald-200 p-8 shadow-sm">
          <div class="flex items-start justify-between flex-wrap gap-4 mb-6">
            <div>
              <span class="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-extrabold mb-2">사회 · 전체 ${allC.length}개국 무작위 출제</span>
              ${renderSectionLockBanner('social')}
              <h2 class="text-3xl font-extrabold text-slate-800">🌍 세계 국기 · 수도 퀴즈</h2>
              <p class="text-base font-bold text-slate-500 mt-1">전체 ${allC.length}개국에서 무작위로 출제돼요! 원하는 문제 유형을 고르고 바로 도전해 보세요.</p>
            </div>
            <div class="bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3 text-right">
              <div class="text-xs font-extrabold text-emerald-700">익힌 나라</div>
              <div class="text-2xl font-extrabold text-slate-800">${learnedFlags} / ${allC.length}개국</div>
            </div>
          </div>

          <div class="mb-5">
            <div class="text-xs font-extrabold text-slate-400 mb-2">문제 유형 선택</div>
            <div class="flex flex-wrap gap-2">
              ${typeOpts.map(o => `
                <button onclick="flagSelectedType='${o.key}'; renderStage();" class="px-4 py-2.5 rounded-full text-sm font-extrabold border-2 cursor-pointer transition ${
                  flagSelectedType === o.key ? 'bg-amber-500 border-amber-500 text-white shadow-sm' : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                }">${o.label}</button>
              `).join('')}
            </div>
          </div>

          <div class="mb-6 flex flex-wrap items-center gap-3">
            <button onclick="flagSpeedMode=!flagSpeedMode; renderStage();" class="px-4 py-2 rounded-xl text-sm font-extrabold border-2 cursor-pointer ${
              flagSpeedMode ? 'bg-rose-500 border-rose-500 text-white' : 'bg-slate-100 border-slate-200 text-slate-700'
            }">${flagSpeedMode ? '⚡ 스피드 모드 (제한시간)' : '🌿 편안한 모드 (시간 없음)'}</button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <button onclick="startFlagStudyThenQuiz(10)" class="p-6 rounded-3xl bg-gradient-to-b from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold text-center shadow-lg cursor-pointer transition">
              <div class="text-3xl mb-1">📖 → ✏️</div>
              <div class="text-xl">10개국 배우고 퀴즈!</div>
              <div class="text-xs text-emerald-100 mt-1">카드로 익힌 뒤 바로 시험 (📈 누적 +10/25 · 80%↑)</div>
            </button>
            <button onclick="startFlagDirectQuiz(10)" class="p-6 rounded-3xl bg-gradient-to-b from-skyNote-500 to-indigo-600 hover:from-skyNote-600 hover:to-indigo-700 text-white font-extrabold text-center shadow-lg cursor-pointer transition">
              <div class="text-3xl mb-1">🚀</div>
              <div class="text-xl">바로 10문제 퀴즈</div>
              <div class="text-xs text-sky-100 mt-1">전체 ${allC.length}개국 무작위 출제 (📈 누적 +10/25 · 80%↑)</div>
            </button>
          </div>
        </section>
      `;
    }

    function pickTargetCountriesForSession(count = 10) {
      const allC = getCountriesPool();
      return pickBalancedRandomItems(
        allC,
        state.flagStats,
        c => c.code,
        count,
        'flags_ALL_all'
      );
    }

    function startFlagStudyThenQuiz(count = 10) {
      if (isSectionLocked('social')) {
        const rem = getRemainingSections().map(k => SECTION_META[k].label).join(', ');
        showToast(`🔒 이번 라운드 [사회] 완료! 남은 섹션(${rem})을 먼저 풀어 주세요.`, 'amber');
        return;
      }
      const list = pickTargetCountriesForSession(count);
      if (list.length === 0) {
        showToast('countries.js 데이터를 불러오지 못했어요. content/countries.js를 확인해 주세요.', 'rose');
        return;
      }
      flagStudySession = { countries: list, index: 0 };
      renderStage();
    }

    function renderFlagStudyRunner(root) {
      const s = flagStudySession;
      const c = s.countries[s.index];
      const total = s.countries.length;

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-emerald-200 p-8 shadow-sm max-w-[780px] mx-auto text-center">
          <div class="flex items-center justify-between mb-5">
            <span class="px-4 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-sm font-extrabold">📖 먼저 배우기 (${s.index + 1} / ${total})</span>
            <button onclick="flagStudySession=null; renderStage();" class="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-extrabold cursor-pointer">나가기</button>
          </div>

          <div class="my-4 flex justify-center">
            ${renderFlagImgHtml(c.code, 'w-72 sm:w-80 aspect-[4/3] rounded-2xl shadow-lg border-4 border-slate-200')}
          </div>

          <h3 class="text-4xl font-extrabold text-slate-900 mt-4">${c.nameKo} <span class="text-xl text-slate-400">(${c.nameEn})</span></h3>
          <div class="flex items-center justify-center gap-2.5 flex-wrap mt-3">
            <span class="px-4 py-1.5 rounded-full bg-skyNote-100 text-skyNote-800 font-extrabold text-base">🧭 ${c.continent}</span>
            <span class="px-4 py-1.5 rounded-full bg-amber-100 text-amber-800 font-extrabold text-base">🏛️ ${c.capitalRole || '수도'}: ${c.capitalKo}</span>
            <span class="px-4 py-1.5 rounded-full bg-purple-100 text-purple-800 font-extrabold text-base">👋 ${c.greeting || '-'}</span>
          </div>
          <p class="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-base font-bold text-slate-700">${c.flagDesc || ''}</p>

          <div class="mt-7 flex items-center justify-between gap-3">
            <button onclick="if(flagStudySession.index>0){ flagStudySession.index--; renderStage(); }" ${s.index === 0 ? 'disabled' : ''} class="px-6 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-extrabold text-base cursor-pointer">← 이전</button>
            ${s.index + 1 < total ? `
              <button onclick="flagStudySession.index++; renderStage();" class="px-8 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-lg shadow cursor-pointer">다음 나라 →</button>
            ` : `
              <button onclick="launchFlagQuizFromStudy()" class="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold text-lg shadow-lg cursor-pointer">🚀 방금 배운 ${total}개국 퀴즈 시작!</button>
            `}
          </div>
        </section>
      `;
    }

    function launchFlagQuizFromStudy() {
      const list = flagStudySession ? flagStudySession.countries : [];
      flagStudySession = null;
      startFlagQuizWithList(list);
    }

    function startFlagDirectQuiz(count = 10) {
      if (isSectionLocked('social')) {
        const rem = getRemainingSections().map(k => SECTION_META[k].label).join(', ');
        showToast(`🔒 이번 라운드 [사회] 완료! 남은 섹션(${rem})을 먼저 풀어 주세요.`, 'amber');
        return;
      }
      const list = pickTargetCountriesForSession(count);
      startFlagQuizWithList(list);
    }

    function startFlagQuizWithList(list) {
      if (!list || list.length === 0) return;
      const questions = generateFlagQuestions(list, flagSelectedType);
      const contIdx = FLAG_CONTINENTS.indexOf(flagSelectedContinent);
      quizSession = {
        mode: 'flags',
        flagContinentIdx: contIdx >= 0 ? contIdx : null,
        title: `세계 국기 퀴즈 · ${flagSelectedContinent === 'ALL' ? '전체' : flagSelectedContinent} (${questions.length}문제)`,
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
        remainingSec: flagSpeedMode ? questions.length * 12 : null,
      };
      if (flagSpeedMode) startMockTimer();
      renderStage();
    }