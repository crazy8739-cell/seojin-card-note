// 9-4. 250자 점검 · 모의고사
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    // ---------- 9-4. 누적 250자 점검 · 5급 모의고사 (통합 화면) ----------
    let hanjaExamSubTab = 'MOCK'; // 'MOCK' | 'CHECK250'
    function renderCheck250View(root) {
      if (hanjaExamSubTab === 'MOCK') {
        renderMockHome(root, true);
        return;
      }
      const filtered = HANJA_250.filter(h => {
        if (check250Filter !== 'ALL' && h.level !== check250Filter) return false;
        if (check250Search.trim()) {
          const q = check250Search.trim();
          return h.char.includes(q) || h.huneum.includes(q);
        }
        return true;
      });

      const masteredCount = HANJA_250.filter(h => isMasteredStat(state.hanjaStats?.[h.char])).length;
      const learningCount = HANJA_250.filter(h => isLearningStat(state.hanjaStats?.[h.char])).length;

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-skyNote-200 p-7 shadow-sm">
          <div class="grid grid-cols-2 gap-3 mb-6 p-1.5 rounded-2xl bg-slate-100 border border-slate-200">
            <button onclick="hanjaExamSubTab='MOCK'; renderStage();" class="py-3 px-4 rounded-xl text-base font-extrabold transition cursor-pointer ${
              hanjaExamSubTab === 'MOCK' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-white/70'
            }">📄 5급 모의고사 (50문항)</button>
            <button onclick="hanjaExamSubTab='CHECK250'; renderStage();" class="py-3 px-4 rounded-xl text-base font-extrabold transition cursor-pointer ${
              hanjaExamSubTab === 'CHECK250' ? 'bg-skyNote-600 text-white shadow-md' : 'text-slate-600 hover:bg-white/70'
            }">📊 250자 점검</button>
          </div>

          <div class="flex items-center justify-between flex-wrap gap-4 mb-5">
            <div>
              <h2 class="text-3xl font-extrabold text-slate-800">📊 5급 누적 250자 점검</h2>
              <p class="text-sm font-bold text-slate-500 mt-1">
                6급 이하 70자 + 준5급 30자 + 5급 150자 · 112·113회 기출 등장 횟수 표시
              </p>
            </div>
            <div class="flex gap-2 text-xs font-extrabold">
              <span class="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700">익힘 ${masteredCount}</span>
              <span class="px-3 py-1.5 rounded-full bg-amber-100 text-amber-700">학습중 ${learningCount}</span>
              <span class="px-3 py-1.5 rounded-full bg-slate-100 text-slate-600">미학습 ${250 - masteredCount - learningCount}</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div class="flex flex-wrap gap-2">
              ${['ALL', '5급', '준5급', '6급이하'].map(lv => `
                <button onclick="check250Filter='${lv}'; renderStage();" class="px-4 py-2 rounded-full text-sm font-extrabold border-2 cursor-pointer ${
                  check250Filter === lv ? 'bg-skyNote-500 border-skyNote-500 text-white' : 'bg-skyNote-50 border-skyNote-200 text-skyNote-700'
                }">${lv === 'ALL' ? '전체 250자' : lv}</button>
              `).join('')}
            </div>
            <input type="text" value="${check250Search}" oninput="check250Search=this.value; renderStage();" placeholder="한자 또는 훈음 검색..." class="px-4 py-2 rounded-xl border-2 border-skyNote-200 text-sm font-bold focus:outline-none focus:border-skyNote-500 w-56" />
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
            ${filtered.map(h => {
              const st = state.hanjaStats[h.char] || { seen: 0, correct: 0, wrong: 0 };
              const status = isMasteredStat(st) ? '익힘' : isLearningStat(st) ? '학습중' : '미학습';
              const badgeCls = status === '익힘'
                ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
                : status === '학습중'
                  ? 'bg-amber-100 text-amber-700 border-amber-300'
                  : 'bg-slate-50 text-slate-500 border-slate-200';
              return `
                <div class="p-3.5 rounded-2xl border-2 ${badgeCls} flex flex-col justify-between">
                  <div class="flex items-start justify-between gap-1">
                    <span class="text-3xl font-extrabold text-slate-800">${h.char}</span>
                    <span class="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-white/80">${h.level}</span>
                  </div>
                  <div class="mt-2">
                    <div class="text-sm font-extrabold text-slate-800">${h.huneum}</div>
                    <div class="text-[11px] font-bold text-slate-500 mt-0.5">출제 ${st.seen || 0} · 정답 ${st.correct || 0}</div>
                    ${h.examCount > 0 ? `<div class="text-[11px] font-extrabold text-indigo-600 mt-0.5">기출 ${h.examCount}회 (112:${h.c112}/113:${h.c113})</div>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      `;
    }

    // ---------- 9-5. 모의고사 & 헷갈리는 유형 집중 연습 ----------
    function renderMockHome(root, showSubTabs = false) {
      const r112 = state.mockRecords.mock112;
      const r113 = state.mockRecords.mock113;
      const rVirt = state.mockRecords.virtualMock;
      const nextRound = (rVirt?.attempts || 0) + 1;

      root.innerHTML = `
        <section class="space-y-6">
          <div class="bg-white rounded-3xl border-2 border-skyNote-200 p-7 shadow-sm">
            ${showSubTabs ? `
              <div class="grid grid-cols-2 gap-3 mb-6 p-1.5 rounded-2xl bg-slate-100 border border-slate-200">
                <button onclick="hanjaExamSubTab='MOCK'; renderStage();" class="py-3 px-4 rounded-xl text-base font-extrabold transition cursor-pointer ${
                  hanjaExamSubTab === 'MOCK' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-white/70'
                }">📄 5급 모의고사 (50문항)</button>
                <button onclick="hanjaExamSubTab='CHECK250'; renderStage();" class="py-3 px-4 rounded-xl text-base font-extrabold transition cursor-pointer ${
                  hanjaExamSubTab === 'CHECK250' ? 'bg-skyNote-600 text-white shadow-md' : 'text-slate-600 hover:bg-white/70'
                }">📊 250자 점검</button>
              </div>
            ` : ''}
            ${renderSectionLockBanner('hanja')}<h2 class="text-3xl font-extrabold text-slate-800 mb-1">📄 대한검정회 5급 가형 모의고사 (50문항)</h2>
            <p class="text-base font-bold text-slate-500 mb-6">
              112회·113회 정규 5급 가형 순서와 구성(훈음 8 · 한자 선택 7 · 어휘·문장 22 · 나머지 유형 13)을 그대로 맞춘 실전 모의고사예요.
            </p>

            <!-- 무한 생성 가상 모의고사 배너 카드 -->
            <div class="mb-5 p-6 rounded-3xl bg-gradient-to-r from-emerald-50 via-teal-50 to-skyNote-50 border-2 border-emerald-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
              <div>
                <div class="flex items-center gap-2 mb-2 flex-wrap">
                  <span class="px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold">🎲 무한 생성</span>
                  <span class="px-3 py-1 rounded-full bg-white text-emerald-700 border border-emerald-200 text-xs font-extrabold">5급·준5급 180자 기반</span>
                </div>
                <h3 class="text-2xl font-extrabold text-slate-800">제${nextRound}회 가상 5급 모의고사 (매번 새 50문항)</h3>
                <p class="text-sm font-bold text-slate-600 mt-1">
                  누를 때마다 덜 만난 준5급·5급 한자와 어휘를 조합해 실제 시험과 똑같은 50문항을 새로 만들어요! · 80% 이상 완료 시 카드팩 2팩 지급!
                </p>
                ${rVirt ? `<div class="text-xs font-extrabold text-emerald-700 mt-2">누적 ${rVirt.attempts}회 완료 · 최고 ${rVirt.bestScore}점 (최근 ${rVirt.lastScore}점 · ${rVirt.date})</div>` : ''}
              </div>
              <button onclick="startVirtualMockExam()" class="shrink-0 px-7 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-base shadow-md cursor-pointer">
                🎲 새 가상 모의고사 시작하기
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div class="p-6 rounded-3xl bg-gradient-to-br from-skyNote-50 to-white border-2 border-skyNote-200 flex flex-col justify-between">
                <div>
                  <span class="inline-block px-3 py-1 rounded-full bg-skyNote-500 text-white text-xs font-extrabold mb-3">112회 가형 유형</span>
                  <h3 class="text-2xl font-extrabold text-slate-800 mb-2">제112회형 5급 모의고사</h3>
                  <p class="text-sm font-bold text-slate-500 mb-4">총 50문항 · 80% 이상 완료 시 카드팩 2팩 지급!</p>
                  ${r112 ? `<div class="text-xs font-extrabold text-emerald-700 mb-4">최고 점수: ${r112.bestScore}점 (최근 ${r112.lastScore}점 · ${r112.date})</div>` : ''}
                </div>
                <button onclick="startMockExam('mock112')" class="w-full py-3.5 rounded-2xl bg-skyNote-600 hover:bg-skyNote-700 text-white font-extrabold text-base shadow cursor-pointer">
                  112회형 50문항 시작하기
                </button>
              </div>

              <div class="p-6 rounded-3xl bg-gradient-to-br from-indigo-50 to-white border-2 border-indigo-200 flex flex-col justify-between">
                <div>
                  <span class="inline-block px-3 py-1 rounded-full bg-indigo-500 text-white text-xs font-extrabold mb-3">113회 가형 유형</span>
                  <h3 class="text-2xl font-extrabold text-slate-800 mb-2">제113회형 5급 모의고사</h3>
                  <p class="text-sm font-bold text-slate-500 mb-4">총 50문항 · 80% 이상 완료 시 카드팩 2팩 지급!</p>
                  ${r113 ? `<div class="text-xs font-extrabold text-emerald-700 mb-4">최고 점수: ${r113.bestScore}점 (최근 ${r113.lastScore}점 · ${r113.date})</div>` : ''}
                </div>
                <button onclick="startMockExam('mock113')" class="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-base shadow cursor-pointer">
                  113회형 50문항 시작하기
                </button>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-3xl border-2 border-skyNote-200 p-7 shadow-sm">
            <h3 class="text-2xl font-extrabold text-slate-800 mb-1">🎯 헷갈리는 유형 집중 연습</h3>
            <p class="text-sm font-bold text-slate-500 mb-5">시험에서 자주 헷갈리는 유형만 골라서 짧게 연습할 수 있어요.</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <button onclick="startFocusSession('dict')" class="p-5 rounded-2xl bg-amber-50 border-2 border-amber-200 hover:border-amber-400 text-left cursor-pointer transition">
                <div class="text-2xl mb-2">📖</div>
                <div class="font-extrabold text-slate-800">자전 찾기</div>
                <div class="text-xs font-bold text-slate-500 mt-1">부수·총획·자음 (${FOCUS_DICTIONARY.length}문제)</div>
              </button>
              <button onclick="startFocusSession('plant')" class="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-200 hover:border-emerald-400 text-left cursor-pointer transition">
                <div class="text-2xl mb-2">🌿</div>
                <div class="font-extrabold text-slate-800">식물·자연 분류</div>
                <div class="text-xs font-bold text-slate-500 mt-1">성격이 다른 한자 (${FOCUS_PLANTS.length}문제)</div>
              </button>
              <button onclick="startFocusSession('sent')" class="p-5 rounded-2xl bg-skyNote-50 border-2 border-skyNote-200 hover:border-skyNote-400 text-left cursor-pointer transition">
                <div class="text-2xl mb-2">✍️</div>
                <div class="font-extrabold text-slate-800">문장 속 한자 표기</div>
                <div class="text-xs font-bold text-slate-500 mt-1">알맞은 한자어 (${FOCUS_SENTENCE_HANJA.length}문제)</div>
              </button>
              <button onclick="startFocusSession('rel')" class="p-5 rounded-2xl bg-purple-50 border-2 border-purple-200 hover:border-purple-400 text-left cursor-pointer transition">
                <div class="text-2xl mb-2">🔗</div>
                <div class="font-extrabold text-slate-800">유의·반의·사자성어</div>
                <div class="text-xs font-bold text-slate-500 mt-1">관계와 속뜻 (${FOCUS_RELATIONS.length}문제)</div>
              </button>
            </div>
          </div>
        </section>
      `;
    }

    function startMockExam(version) {
      if (isSectionLocked('hanja')) {
        const rem = getRemainingSections().map(k => SECTION_META[k].label).join(', ');
        showToast(`🔒 이번 라운드 [한문] 완료! 남은 섹션(${rem})을 먼저 풀어 주세요.`, 'amber');
        return;
      }
      quizSession = {
        mode: version,
        title: version === 'mock112' ? '제112회형 5급 모의고사' : '제113회형 5급 모의고사',
        questions: buildMockExam(version),
        index: 0,
        selected: null,
        isAnswered: false,
        isRetrying: false,
        firstTryCorrectCount: 0,
        wrongIndices: new Set(),
        completed: false,
        earnedPacks: 0,
        timeLimitSec: MOCK_EXAM_TIME_LIMIT_SEC,
        remainingSec: MOCK_EXAM_TIME_LIMIT_SEC,
        timedOut: false,
      };
      startMockTimer();
      renderStage();
    }

    function startVirtualMockExam() {
      if (isSectionLocked('hanja')) {
        const rem = getRemainingSections().map(k => SECTION_META[k].label).join(', ');
        showToast(`🔒 이번 라운드 [한문] 완료! 남은 섹션(${rem})을 먼저 풀어 주세요.`, 'amber');
        return;
      }
      const nextRound = (state.mockRecords.virtualMock?.attempts || 0) + 1;
      quizSession = {
        mode: 'virtualMock',
        title: `제${nextRound}회 가상 5급 모의고사`,
        questions: buildVirtualMockExam(nextRound),
        index: 0,
        selected: null,
        isAnswered: false,
        isRetrying: false,
        firstTryCorrectCount: 0,
        wrongIndices: new Set(),
        completed: false,
        earnedPacks: 0,
        timeLimitSec: MOCK_EXAM_TIME_LIMIT_SEC,
        remainingSec: MOCK_EXAM_TIME_LIMIT_SEC,
        timedOut: false,
      };
      startMockTimer();
      showToast(`🎲 제${nextRound}회 가상 5급 모의고사 50문항 (제한시간 ${Math.floor(MOCK_EXAM_TIME_LIMIT_SEC / 60)}분) 시작!`, 'green');
      renderStage();
    }

    function startFocusSession(kind) {
      if (isSectionLocked('hanja')) {
        const rem = getRemainingSections().map(k => SECTION_META[k].label).join(', ');
        showToast(`🔒 이번 라운드 [한문] 완료! 남은 섹션(${rem})을 먼저 풀어 주세요.`, 'amber');
        return;
      }
      const map = {
        dict: { title: '집중 연습: 자전 찾기', list: FOCUS_DICTIONARY },
        plant: { title: '집중 연습: 식물·자연 분류', list: FOCUS_PLANTS },
        sent: { title: '집중 연습: 문장 속 한자 표기', list: FOCUS_SENTENCE_HANJA },
        rel: { title: '집중 연습: 유의·반의·사자성어', list: FOCUS_RELATIONS },
      };
      const picked = map[kind];
      quizSession = {
        mode: 'focus',
        title: picked.title,
        questions: shuffle(picked.list).map((q, i) => {
          const mixed = shuffleChoices(q.choices, q.answer);
          return { ...q, choices: mixed.choices, answer: mixed.answer, id: `focus_${kind}_${i}` };
        }),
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

