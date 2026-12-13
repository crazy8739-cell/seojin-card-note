// 12. 화면 렌더링: 구구단 챌린지 (5.5초 제한 · 5연속 정답 클리어 · 종합 수학 훈련 교차 연동)
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    /*************************************************************************
     * 6-3. 구구단 챌린지 (전체 2~9단 · 5.5초 제한 · 연속 정답 보너스)
     *************************************************************************/
    const GUGUDAN_TIME_LIMIT_MS = 5500; // 문제당 제한 시간 (5.5초)
    let gugudanSession = null;
    let gugudanTimerId = null;

    function guguRandInt(min, max) {
      return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function getGugudanTimeLimitMs() {
      const custom = Number(state.gugudanTimeLimitMs);
      return Number.isFinite(custom) && custom >= 2000 && custom <= 15000 ? custom : GUGUDAN_TIME_LIMIT_MS;
    }

    function setGugudanTimeLimitSec(secVal) {
      const sec = Number(secVal);
      if (!Number.isFinite(sec) || sec < 2 || sec > 15) return;
      state.gugudanTimeLimitMs = Math.round(sec * 1000);
      saveState();
      showToast(`⏱️ 구구단 제한 시간이 ${sec}초로 변경되었어요!`, 'sky');
      renderStage();
    }

    function stopGugudanTimer() {
      if (gugudanTimerId) {
        clearInterval(gugudanTimerId);
        gugudanTimerId = null;
      }
    }

    function renderGugudanHome(root) {
      const gStats = state.gugudanStats || { bestStreak: 0, totalSolved: 0, totalCorrect: 0, earnedPacks: 0 };
      const acc = gStats.totalSolved > 0 ? Math.round((gStats.totalCorrect / gStats.totalSolved) * 100) : 0;
      const limitSec = (getGugudanTimeLimitMs() / 1000).toFixed(1).replace(/\.0$/, '');
      const weakPairs = getWeakGugudanPairs(10);
      const allowed = typeof canStartMathSubMode === 'function' ? canStartMathSubMode('gugudan') : true;

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-rose-200 p-8 shadow-sm">
          <div class="flex items-start justify-between flex-wrap gap-4 mb-6">
            <div>
              <span class="inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-extrabold mb-2">전체 2~9단 · ${limitSec}초 제한 · 5연속 정답 시 구구단 클리어 & 정답 +5</span>
              ${renderSectionLockBanner('math')}${typeof getMathOrderNoticeHtml === 'function' ? getMathOrderNoticeHtml('gugudan') : ''}<h2 class="text-3xl font-extrabold text-slate-800">✖️ 구구단 챌린지</h2>
              <p class="text-base font-bold text-slate-500 mt-1">전체(2~9단) 문제가 무작위로 출제돼요! <b>5연속 정답마다 구구단 클리어 & 정답 횟수 +5 추가!</b></p>
            </div>
            <div class="flex items-center gap-3 flex-wrap">
              <div class="bg-rose-50 border border-rose-200 rounded-2xl px-4 py-3 text-right">
                <div class="text-xs font-extrabold text-rose-600">최고 연속 정답</div>
                <div class="text-2xl font-extrabold text-slate-800">${gStats.bestStreak}연속</div>
              </div>
              <div class="bg-skyNote-50 border border-skyNote-200 rounded-2xl px-4 py-3 text-right">
                <div class="text-xs font-extrabold text-skyNote-600">누적 정답률</div>
                <div class="text-2xl font-extrabold text-slate-800">${acc}%</div>
              </div>
              <div class="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-right">
                <div class="text-xs font-extrabold text-amber-700">구구단 누적</div>
                <div class="text-2xl font-extrabold text-slate-800">${gStats.totalCorrect}정답</div>
              </div>
            </div>
          </div>

          <div class="mb-6 p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between flex-wrap gap-3">
            <div class="text-sm font-extrabold text-slate-700">⏱️ 문제당 제한 시간 설정 (현재 <b>${limitSec}초</b>)</div>
            <div class="flex flex-wrap gap-1.5">
              ${[3, 4, 5.5, 7, 10].map(sec => {
                const active = Math.abs(getGugudanTimeLimitMs() - sec * 1000) < 50;
                return `
                  <button onclick="setGugudanTimeLimitSec(${sec})"
                    class="px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer transition ${
                      active ? 'bg-rose-600 border-rose-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-rose-300'
                    }">${sec}초</button>
                `;
              }).join('')}
            </div>
          </div>

          ${weakPairs.length > 0 ? `
            <div class="mb-6 p-5 rounded-3xl bg-amber-50/80 border-2 border-amber-200">
              <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
                <div class="text-sm font-extrabold text-amber-900">🎯 취약 곱셈 TOP ${weakPairs.length} (오답률·풀이속도 분석 · 자동 집중 출제 반영)</div>
                <span class="text-xs font-bold text-amber-700">틀리거나 오래 걸린 문제가 챌린지에서 더 자주 나와요!</span>
              </div>
              <div class="flex flex-wrap gap-2">
                ${weakPairs.map((wp, idx) => {
                  const pAcc = Math.round(((wp.correct || 0) / wp.seen) * 100);
                  const secStr = ((wp.avgMs || 0) / 1000).toFixed(1);
                  return `
                    <div class="px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-xs font-extrabold text-slate-700 shadow-xs">
                      <span class="text-rose-600">#${idx + 1}</span> <b>${wp.a} × ${wp.b}</b>
                      <span class="text-slate-400 ml-1">(${pAcc}% · ${secStr}초)</span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}

          <div class="flex items-center gap-3 flex-wrap">
            <button ${!allowed ? 'disabled' : ''} onclick="startGugudanSession()"
              class="flex-1 min-w-[240px] py-6 rounded-3xl bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500 ${allowed ? 'hover:from-rose-600 hover:to-amber-600 cursor-pointer' : 'opacity-50 cursor-not-allowed'} text-white font-extrabold text-2xl shadow-lg transition">
              🚀 전체 구구단 챌린지 시작하기 (2~9단 · ${limitSec}초 제한)
            </button>
            <button type="button" onclick="switchTab('mathChallenge')"
              class="px-5 py-6 rounded-3xl bg-rose-50 hover:bg-rose-100 border-2 border-rose-200 text-rose-700 font-extrabold text-base cursor-pointer transition">
              🧮 종합 수학 훈련으로 →
            </button>
          </div>
        </section>
      `;
    }

    function pickNextGugudanPair(prevA, prevB) {
      const ps = state.gugudanStats?.pairStats || {};
      const weightedPool = [];
      for (let a = 2; a <= 9; a++) {
        for (let b = 2; b <= 9; b++) {
          if (a === prevA && b === prevB) continue;
          const st = ps[`${a}x${b}`];
          let weight = 1;
          if (st && st.seen > 0) {
            const wrongRate = 1 - ((st.correct || 0) / st.seen);
            if (wrongRate >= 0.5) weight += 4;
            else if (wrongRate > 0) weight += 2;
            if ((st.avgMs || 0) >= 3500) weight += 2;
          }
          for (let w = 0; w < weight; w++) weightedPool.push([a, b]);
        }
      }
      if (weightedPool.length === 0) return [guguRandInt(2, 9), guguRandInt(2, 9)];
      return weightedPool[guguRandInt(0, weightedPool.length - 1)];
    }

    function startGugudanSession() {
      if (isSectionLocked('math')) {
        const rem = getRemainingSections().map(k => SECTION_META[k].label).join(', ');
        showToast(`🔒 이번 라운드 [수학] 완료! 남은 섹션(${rem})을 먼저 풀어 주세요.`, 'amber');
        return;
      }
      if (typeof canStartMathSubMode === 'function' && !canStartMathSubMode('gugudan')) {
        showToast('🔄 이번 라운드 수학은 [🧮 종합 수학 훈련]을 먼저 풀어야 해요!', 'amber');
        return;
      }
      stopGugudanTimer();
      gugudanSession = {
        a: 2,
        b: 2,
        input: '',
        streak: 0,
        sessionSolved: 0,
        sessionCorrect: 0,
        sessionPacks: 0,
        state: 'PLAYING', // 'PLAYING' | 'RESULT'
        lastStatus: null, // 'CORRECT' | 'WRONG' | 'TIMEOUT'
        questionStartedAt: Date.now(),
        remainingMs: getGugudanTimeLimitMs(),
        justEarnedPack: false,
      };
      nextGugudanQuestion();
    }

    function nextGugudanQuestion() {
      if (!gugudanSession) return;
      stopGugudanTimer();

      const [nextA, nextB] = pickNextGugudanPair(gugudanSession.a, gugudanSession.b);
      gugudanSession.a = nextA;
      gugudanSession.b = nextB;
      gugudanSession.input = '';
      gugudanSession.state = 'PLAYING';
      gugudanSession.lastStatus = null;
      gugudanSession.questionStartedAt = Date.now();
      gugudanSession.remainingMs = getGugudanTimeLimitMs();
      gugudanSession.justEarnedPack = false;

      renderStage();

      const limitMs = getGugudanTimeLimitMs();
      gugudanTimerId = setInterval(() => {
        if (!gugudanSession || gugudanSession.state !== 'PLAYING') {
          stopGugudanTimer();
          return;
        }
        const elapsed = Date.now() - gugudanSession.questionStartedAt;
        const remain = Math.max(0, limitMs - elapsed);
        gugudanSession.remainingMs = remain;

        const barEl = document.getElementById('gugudan-timer-bar');
        const textEl = document.getElementById('gugudan-timer-text');
        if (barEl) {
          const pct = (remain / limitMs) * 100;
          barEl.style.width = `${pct}%`;
          if (remain <= 1500) {
            barEl.className = 'h-full bg-rose-500 rounded-full transition-none';
          } else if (remain <= 3000) {
            barEl.className = 'h-full bg-amber-400 rounded-full transition-none';
          }
        }
        if (textEl) {
          textEl.textContent = `${(remain / 1000).toFixed(1)}초`;
        }

        if (remain <= 0) {
          stopGugudanTimer();
          finishGugudanQuestion('TIMEOUT');
        }
      }, 60);
    }

    function pressGugudanDigit(digit) {
      if (!gugudanSession || gugudanSession.state !== 'PLAYING') return;
      if (gugudanSession.input.length >= 2) return;
      gugudanSession.input += String(digit);
      const disp = document.getElementById('gugudan-answer-display');
      if (disp) disp.textContent = gugudanSession.input;
    }

    function backspaceGugudanDigit() {
      if (!gugudanSession || gugudanSession.state !== 'PLAYING') return;
      gugudanSession.input = gugudanSession.input.slice(0, -1);
      const disp = document.getElementById('gugudan-answer-display');
      if (disp) disp.textContent = gugudanSession.input || '?';
    }

    function submitGugudanAnswer() {
      if (!gugudanSession || gugudanSession.state !== 'PLAYING') return;
      if (!gugudanSession.input) {
        showToast('숫자 패드로 정답을 먼저 눌러 주세요!', 'amber');
        return;
      }
      const userVal = Number(gugudanSession.input);
      const ans = gugudanSession.a * gugudanSession.b;
      finishGugudanQuestion(userVal === ans ? 'CORRECT' : 'WRONG');
    }

    function finishGugudanQuestion(status) {
      if (!gugudanSession || gugudanSession.state !== 'PLAYING') return;
      stopGugudanTimer();

      const g = gugudanSession;
      const elapsedMs = Math.min(getGugudanTimeLimitMs(), Math.max(200, Date.now() - g.questionStartedAt));
      g.state = 'RESULT';
      g.lastStatus = status;
      g.sessionSolved += 1;
      state.gugudanStats.totalSolved += 1;

      if (status === 'CORRECT') {
        playSfx('correct');
        g.streak += 1;
        g.sessionCorrect += 1;
        state.gugudanStats.totalCorrect += 1;
        recordDailyActivity(true);
        recordGugudanPairStat(g.a, g.b, true, elapsedMs);
        if (g.streak > state.gugudanStats.bestStreak) {
          state.gugudanStats.bestStreak = g.streak;
        }
        if (g.streak > 0 && g.streak % 5 === 0) {
          state.gugudanStats.totalCorrect += 5;
          if (typeof recordMathSubClear === 'function') {
            recordMathSubClear('gugudan');
          } else {
            markSectionCompleted('math');
          }
          showToast(`⚡ ${g.streak}연속 정답! 구구단 클리어 + 정답 횟수 +5 추가!`, 'green');
        }
        g.justEarnedPack = false;
        addSolvedAndMaybeReward(1, true);
      } else {
        playSfx('wrong');
        g.streak = 0;
        g.justEarnedPack = false;
        recordDailyActivity(false, { key: `gugu_${g.a}x${g.b}`, label: `${g.a} × ${g.b} = ${g.a * g.b}`, type: '구구단' });
        recordGugudanPairStat(g.a, g.b, false, elapsedMs);
        saveState();
      }

      renderStage();
    }

    function exitGugudanSession() {
      stopGugudanTimer();
      gugudanSession = null;
      renderStage();
    }

    function renderGugudanRunner(root) {
      const g = gugudanSession;
      if (!g) return;
      const ans = g.a * g.b;
      const limitMs = getGugudanTimeLimitMs();
      const pct = Math.max(0, Math.min(100, (g.remainingMs / limitMs) * 100));
      const nextBonusLeft = 5 - (g.streak % 5);

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-rose-200 p-7 shadow-sm max-w-2xl mx-auto">
          <div class="flex items-center justify-between flex-wrap gap-2 mb-4">
            <span class="px-3.5 py-1.5 rounded-full bg-rose-100 text-rose-700 text-xs font-extrabold">
              ✖️ 구구단 챌린지 (전체 2~9단)
            </span>
            <div class="flex items-center gap-2">
              <span class="px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                🔥 ${g.streak}연속 (5연속 보너스까지 ${nextBonusLeft}문제)
              </span>
              <button onclick="exitGugudanSession()" class="text-xs font-bold text-slate-400 hover:text-slate-600 underline cursor-pointer">종료</button>
            </div>
          </div>

          <div class="mb-6">
            <div class="flex items-center justify-between text-xs font-extrabold text-slate-500 mb-1">
              <span>⏱️ 제한 시간 ${(limitMs / 1000).toFixed(1).replace(/\.0$/, '')}초</span>
              <span id="gugudan-timer-text" class="text-rose-600">${(g.remainingMs / 1000).toFixed(1)}초</span>
            </div>
            <div class="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
              <div id="gugudan-timer-bar" class="h-full bg-emerald-500 rounded-full transition-none" style="width: ${pct}%;"></div>
            </div>
          </div>

          <div class="text-center py-7 px-4 rounded-3xl bg-gradient-to-b from-rose-50 to-white border-2 border-rose-200 mb-6">
            <div class="text-6xl font-extrabold text-slate-800 tracking-wider mb-3">
              ${g.a} × ${g.b} = <span id="gugudan-answer-display" class="text-rose-600 underline decoration-rose-300">${g.input || '?'}</span>
            </div>
            <div class="text-xs font-bold text-slate-400">
              ${g.state === 'PLAYING' ? '아래 숫자 버튼을 눌러 정답을 입력하세요!' : ''}
            </div>
          </div>

          ${g.state === 'PLAYING' ? `
            <div class="grid grid-cols-3 gap-2.5 max-w-sm mx-auto select-none">
              ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `
                <button onclick="pressGugudanDigit(${n})"
                  class="py-5 rounded-2xl bg-slate-50 hover:bg-rose-50 border-2 border-slate-200 hover:border-rose-400 active:scale-95 text-3xl font-extrabold text-slate-800 transition cursor-pointer">
                  ${n}
                </button>
              `).join('')}
              <button onclick="backspaceGugudanDigit()"
                class="py-5 rounded-2xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-200 active:scale-95 text-lg font-extrabold text-slate-700 transition cursor-pointer">
                ⌫ 지우기
              </button>
              <button onclick="pressGugudanDigit(0)"
                class="py-5 rounded-2xl bg-slate-50 hover:bg-rose-50 border-2 border-slate-200 hover:border-rose-400 active:scale-95 text-3xl font-extrabold text-slate-800 transition cursor-pointer">
                0
              </button>
              <button onclick="submitGugudanAnswer()"
                class="py-5 rounded-2xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-xl font-extrabold text-white shadow-md transition cursor-pointer">
                확인 ✓
              </button>
            </div>
          ` : `
            <div class="p-6 rounded-3xl border-2 mb-5 text-center ${
              g.lastStatus === 'CORRECT' ? 'bg-emerald-50 border-emerald-300' : 'bg-rose-50 border-rose-300'
            }">
              <div class="text-2xl font-extrabold mb-1 ${g.lastStatus === 'CORRECT' ? 'text-emerald-700' : 'text-rose-700'}">
                ${g.lastStatus === 'CORRECT'
                  ? `⭕ 정답! (${g.a} × ${g.b} = ${ans})`
                  : g.lastStatus === 'TIMEOUT'
                    ? `⏰ 시간 초과! 정답은 ${g.a} × ${g.b} = ${ans} 이에요.`
                    : `❌ 아쉬워요! 입력: ${g.input} → 정답은 ${g.a} × ${g.b} = ${ans}`}
              </div>
              ${g.justEarnedPack ? `
                <div class="mt-2 inline-block px-4 py-1.5 rounded-full bg-amber-400 text-slate-900 text-sm font-extrabold">
                  🎁 5연속 정답 보너스 카드 +1팩 획득!
                </div>
              ` : ''}
            </div>

            <div class="flex justify-center gap-3">
              <button onclick="nextGugudanQuestion()" class="px-8 py-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-lg shadow cursor-pointer">
                다음 문제 → (Enter)
              </button>
              <button onclick="exitGugudanSession()" class="px-6 py-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-lg cursor-pointer">
                그만하기
              </button>
            </div>
          `}
        </section>
      `;
    }
