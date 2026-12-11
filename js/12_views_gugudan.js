// 9-1E. 구구단 챌린지
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    // ---------- 9-1E. 구구단 5초 스피드 챌린지 (숫자패드 + 5연속 정답 시 카드 1팩) ----------
    let gugudanDanFilter = 'ALL'; // 'ALL' | 'HARD' (6~9단) | 2..9
    let recentGugudanPairs = [];
    let gugudanSession = null;
    let gugudanTimerId = null;
    let gugudanAutoNextId = null;
    const GUGUDAN_TIME_LIMIT_MS = 5500;
    const GUGUDAN_SEC_STORAGE_KEY = 'seojin_gugudan_limit_sec_v1';

    function getGugudanLimitSec() {
      try {
        const saved = parseFloat(localStorage.getItem(GUGUDAN_SEC_STORAGE_KEY));
        if (Number.isFinite(saved) && saved >= 1 && saved <= 60) {
          return Math.round(saved * 10) / 10;
        }
      } catch {}
      return GUGUDAN_TIME_LIMIT_MS / 1000;
    }

    function getGugudanLimitMs() {
      return Math.round(getGugudanLimitSec() * 1000);
    }

    function saveGugudanLimitSec(rawVal) {
      const num = parseFloat(rawVal);
      if (!Number.isFinite(num) || num < 1 || num > 60) {
        showToast('1초에서 60초 사이의 숫자를 입력해 주세요.', 'rose');
        return;
      }
      const rounded = Math.round(num * 10) / 10;
      try { localStorage.setItem(GUGUDAN_SEC_STORAGE_KEY, String(rounded)); } catch {}
      closeModal();
      showToast(`⏱️ 구구단 제한 시간이 ${rounded}초로 변경되었어요!`, 'green');
      renderStage();
    }

    function openGugudanAdminSecModal() {
      const showSettingModal = () => {
        const curSec = getGugudanLimitSec();
        const inpId = `gugudan-sec-inp-${Date.now()}`;
        openModal(`
          <div class="text-center">
            <div class="text-5xl mb-3">⏱️</div>
            <h3 class="text-2xl font-extrabold text-slate-800 mb-2">구구단 제한 시간 설정</h3>
            <p class="text-sm font-bold text-slate-500 mb-4">
              문제당 제한 시간을 <b>1초 ~ 60초</b> 사이로 조절할 수 있어요. (기본 5.5초)
            </p>
            <div class="flex items-center justify-center gap-2 mb-4">
              ${[3, 5.5, 8, 10, 15].map(preset => `
                <button type="button" onclick="document.getElementById('${inpId}').value='${preset}'"
                  class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-extrabold cursor-pointer">
                  ${preset}초
                </button>
              `).join('')}
            </div>
            <input
              id="${inpId}"
              type="number"
              step="0.5"
              min="1"
              max="60"
              value="${curSec}"
              onkeydown="if(event.key === 'Enter'){ event.preventDefault(); saveGugudanLimitSec(this.value); }"
              class="w-full max-w-[180px] mx-auto block px-4 py-3 rounded-2xl border-2 border-rose-200 focus:border-rose-500 focus:outline-none text-center text-2xl font-extrabold mb-5"
            />
            <div class="flex justify-center gap-3">
              <button type="button" onclick="closeModal()" class="px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold cursor-pointer">취소</button>
              <button type="button" onclick="saveGugudanLimitSec(document.getElementById('${inpId}').value)" class="px-6 py-3 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold cursor-pointer">저장하기</button>
            </div>
          </div>
        `);
        setTimeout(() => {
          const inp = document.getElementById(inpId);
          if (inp) { inp.focus(); inp.select(); }
        }, 50);
      };

      if (typeof isAdminAuthenticated === 'function' && isAdminAuthenticated()) {
        showSettingModal();
        return;
      }

      if (typeof openAdminPasswordGate === 'function') {
        openAdminPasswordGate({
          title: '구구단 시간 설정 잠금',
          description: '구구단 제한 시간을 변경하려면 관리자 비밀번호가 필요해요.',
          confirmText: '확인 후 설정 열기',
          onSuccess: showSettingModal,
        });
      }
    }

    function stopGugudanTimer() {
      if (gugudanTimerId) {
        clearInterval(gugudanTimerId);
        gugudanTimerId = null;
      }
      if (gugudanAutoNextId) {
        clearTimeout(gugudanAutoNextId);
        gugudanAutoNextId = null;
      }
    }

    function renderGugudanHome(root) {
      stopGugudanTimer();
      gugudanDanFilter = 'ALL';
      const gs = state.gugudanStats || { bestStreak: 0, totalSolved: 0, totalCorrect: 0, earnedPacks: 0 };
      const limitSec = getGugudanLimitSec();

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-rose-200 p-8 shadow-sm">
          <div class="flex items-start justify-between flex-wrap gap-4 mb-6">
            <div>
              <span class="inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-extrabold mb-2">전체 2~9단 · ${limitSec}초 제한 · 5연속 정답 시 수학 클리어 & 정답 +5</span>
              ${renderSectionLockBanner('math')}<h2 class="text-3xl font-extrabold text-slate-800">✖️ 구구단 챌린지</h2>
              <p class="text-base font-bold text-slate-500 mt-1">전체(2~9단) 문제가 무작위로 출제돼요! <b>5연속 정답마다 수학 클리어 & 정답 횟수 +5 추가!</b></p>
            </div>
            <div class="flex flex-col items-end gap-2">
              <div class="bg-rose-50 border border-rose-200 rounded-2xl px-5 py-3 text-right">
                <div class="text-xs font-extrabold text-rose-600">최고 연속 정답</div>
                <div class="text-2xl font-extrabold text-slate-800">🔥 ${gs.bestStreak}연속</div>
                <div class="text-[11px] font-bold text-slate-500 mt-0.5">정답 ${gs.totalCorrect || 0} / 풀이 ${gs.totalSolved || 0}</div>
              </div>
              <button id="gugudan-admin-sec-btn" type="button" onclick="openGugudanAdminSecModal()" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer transition">
                🔐 관리자 시간 설정 (${limitSec}초)
              </button>
            </div>
          </div>

          <div class="mb-7">
            <button onclick="gugudanDanFilter='ALL'; startGugudanSession();" class="w-full py-7 rounded-3xl bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white font-extrabold text-2xl shadow-lg hover:shadow-xl transition cursor-pointer">
              🚀 구구단 챌린지 바로 시작하기!
            </button>
          </div>

          ${(() => {
            const weakTop10 = getWeakGugudanPairs(10);
            if (weakTop10.length === 0) return '';
            return `
              <div class="mb-7 p-5 rounded-3xl bg-slate-50 border-2 border-slate-200">
                <div class="mb-4">
                  <h3 class="text-lg font-extrabold text-slate-800">🐢 내가 느리거나 자주 틀리는 곱셈 TOP ${weakTop10.length}</h3>
                  <p class="text-xs font-bold text-slate-500 mt-0.5">오답률과 평균 응답 시간을 함께 분석해 가장 약한 곱셈부터 보여줘요.</p>
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  ${weakTop10.map((p, idx) => {
                    const acc = Math.round((p.correct / p.seen) * 100);
                    return `
                      <div class="p-3 rounded-2xl bg-white border border-slate-200 text-center">
                        <div class="text-[11px] font-extrabold text-rose-500">#${idx + 1}</div>
                        <div class="text-lg font-extrabold text-slate-800">${p.a} × ${p.b} = ${p.a * p.b}</div>
                        <div class="text-[11px] font-bold text-slate-500 mt-0.5">정답 ${acc}% · ${(p.avgMs / 1000).toFixed(1)}초</div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            `;
          })()}

          <div class="bg-rose-50/70 rounded-2xl p-5 border border-rose-100">
            <div class="font-extrabold text-slate-700 mb-2">💡 구구단 챌린지 규칙</div>
            <ul class="text-sm font-bold text-slate-600 space-y-1.5">
              <li>• 2단부터 9단까지 전체 구구단이 골고루 무작위로 출제돼요.</li>
              <li>• <b>5연속 정답</b>을 달성하면 이번 라운드 <b>수학 섹션이 클리어</b>돼요.</li>
              <li>• <b>5연속 정답</b>을 달성할 때마다 정답 횟수가 +5 추가돼요!</li>
            </ul>
          </div>
        </section>
      `;
    }

    function pickNextGugudanPair(prevA, prevB) {
      if (gugudanDanFilter === 'WEAK') {
        const weakList = getWeakGugudanPairs(10);
        if (weakList.length > 0) {
          const nonRec = weakList.filter(x => !recentGugudanPairs.includes(`${x.a}x${x.b}`));
          const pool = nonRec.length > 0 ? nonRec : weakList.filter(x => x.a !== prevA || x.b !== prevB);
          const src = pool.length > 0 ? pool : weakList;
          const chosen = src[Math.floor(Math.random() * src.length)];
          recentGugudanPairs = [...recentGugudanPairs, `${chosen.a}x${chosen.b}`].slice(-Math.min(5, Math.max(1, weakList.length - 1)));
          return { a: chosen.a, b: chosen.b, answer: chosen.a * chosen.b };
        }
      }

      let aCandidates;
      if (gugudanDanFilter === 'ALL' || gugudanDanFilter === 'WEAK') aCandidates = [2, 3, 4, 5, 6, 7, 8, 9];
      else if (gugudanDanFilter === 'HARD') aCandidates = [6, 7, 8, 9];
      else aCandidates = [Number(gugudanDanFilter)];

      const allPairs = [];
      for (const a of aCandidates) {
        for (let b = 2; b <= 9; b++) allPairs.push({ a, b });
      }
      const maxMem = Math.min(6, Math.max(1, allPairs.length - 2));
      const fresh = allPairs.filter(p => !recentGugudanPairs.includes(`${p.a}x${p.b}`));
      const src = fresh.length > 0 ? fresh : allPairs.filter(p => p.a !== prevA || p.b !== prevB);
      const chosen = (src.length > 0 ? src : allPairs)[Math.floor(Math.random() * (src.length > 0 ? src.length : allPairs.length))];
      recentGugudanPairs = [...recentGugudanPairs, `${chosen.a}x${chosen.b}`].slice(-maxMem);
      return { a: chosen.a, b: chosen.b, answer: chosen.a * chosen.b };
    }

    function startGugudanSession() {
      if (isSectionLocked('math')) {
        const rem = getRemainingSections().map(k => SECTION_META[k].label).join(', ');
        showToast(`🔒 이번 라운드 [수학] 완료! 남은 섹션(${rem})을 먼저 풀어 주세요.`, 'amber');
        return;
      }
      stopGugudanTimer();
      const first = pickNextGugudanPair(null, null);
      const isPackEligible = (gugudanDanFilter === 'ALL' || gugudanDanFilter === 'HARD');
      const modeLabel = gugudanDanFilter === 'ALL' ? '전체 (2~9단)' : gugudanDanFilter === 'HARD' ? '어려운 단 (6~9단)' : gugudanDanFilter === 'WEAK' ? '약한 곱셈 TOP 10 집중 (연습 전용)' : `${gugudanDanFilter}단 (연습 전용)`;
      gugudanSession = {
        modeLabel,
        isPackEligible,
        a: first.a,
        b: first.b,
        answer: first.answer,
        inputStr: '',
        streak: 0,
        justEarnedPack: false,
        sessionBestStreak: 0,
        sessionEarnedPacks: 0,
        sessionCorrect: 0,
        sessionTotal: 0,
        isAnswered: false,
        lastResult: null,
        deadline: Date.now() + getGugudanLimitMs(),
      };
      renderStage();
      startGugudanCountdown();
    }

    function startGugudanCountdown() {
      stopGugudanTimer();
      if (!gugudanSession || gugudanSession.isAnswered) return;
      gugudanSession.questionStartedAt = Date.now();
      const limitMs = getGugudanLimitMs();
      gugudanSession.deadline = gugudanSession.questionStartedAt + limitMs;

      gugudanTimerId = setInterval(() => {
        if (!gugudanSession || gugudanSession.isAnswered) {
          stopGugudanTimer();
          return;
        }
        const remaining = Math.max(0, gugudanSession.deadline - Date.now());
        const pct = (remaining / Math.max(1, limitMs)) * 100;

        const bar = document.getElementById('gugudan-timer-bar');
        const txt = document.getElementById('gugudan-timer-text');
        if (bar) {
          bar.style.width = `${pct}%`;
          bar.className = `h-full rounded-full transition-none ${
            remaining <= 1300 ? 'bg-rose-500' : remaining <= 2400 ? 'bg-amber-400' : 'bg-emerald-500'
          }`;
        }
        if (txt) {
          txt.textContent = `${(remaining / 1000).toFixed(1)}초`;
          txt.className = `text-xl font-extrabold tabular-nums ${
            remaining <= 1300 ? 'text-rose-600' : remaining <= 2400 ? 'text-amber-600' : 'text-emerald-600'
          }`;
        }

        if (remaining <= 0) {
          handleGugudanTimeout();
        }
      }, 50);
    }

    function pressGugudanDigit(digit) {
      const g = gugudanSession;
      if (!g || g.isAnswered) return;
      if (g.inputStr.length >= 2) return;
      g.inputStr += String(digit);
      updateGugudanInputDisplay();
    }

    function backspaceGugudanDigit() {
      const g = gugudanSession;
      if (!g || g.isAnswered) return;
      g.inputStr = g.inputStr.slice(0, -1);
      updateGugudanInputDisplay();
    }

    function updateGugudanInputDisplay() {
      const el = document.getElementById('gugudan-answer-display');
      if (el && gugudanSession) {
        el.textContent = gugudanSession.inputStr || '?';
      }
    }

    function submitGugudanAnswer() {
      const g = gugudanSession;
      if (!g || g.isAnswered) return;
      if (!g.inputStr) {
        showToast('숫자패드로 답을 눌러 주세요!', 'amber');
        return;
      }
      stopGugudanTimer();
      g.isAnswered = true;
      g.sessionTotal += 1;

      if (!state.gugudanStats) state.gugudanStats = { bestStreak: 0, totalSolved: 0, totalCorrect: 0, earnedPacks: 0 };
      state.gugudanStats.totalSolved += 1;
      state.totalSolved += 1;

      const elapsedMs = Math.min(getGugudanLimitMs(), Math.max(100, Date.now() - (g.questionStartedAt || Date.now())));
      const typedNum = Number(g.inputStr);
      const isGuguCorrect = typedNum === g.answer;
      recordGugudanPairStat(g.a, g.b, isGuguCorrect, elapsedMs);
      recordDailyActivity(isGuguCorrect, isGuguCorrect ? null : {
        key: `gugudan|${g.a}x${g.b}`,
        label: `구구단 ${g.a} × ${g.b} (= ${g.answer})`,
        type: '구구단',
      });
      if (isGuguCorrect) {
        g.lastResult = 'correct';
        g.streak += 1;
        g.sessionCorrect += 1;
        g.sessionBestStreak = Math.max(g.sessionBestStreak, g.streak);
        state.gugudanStats.totalCorrect += 1;
        state.gugudanStats.bestStreak = Math.max(state.gugudanStats.bestStreak || 0, g.streak);

        if (g.streak > 0 && g.streak % 5 === 0) {
          state.gugudanStats.totalCorrect += 5;
          markSectionCompleted('math');
          showToast(`⚡ ${g.streak}연속 정답! 수학 클리어 + 정답 횟수 +5 추가!`, 'green');
        }
        g.justEarnedPack = false;
        saveState();
        renderStage();

        gugudanAutoNextId = setTimeout(() => {
          if (gugudanSession && gugudanSession.isAnswered && gugudanSession.lastResult === 'correct') {
            nextGugudanQuestion();
          }
        }, g.justEarnedPack ? 1300 : 650);
      } else {
        g.lastResult = 'wrong';
        g.streak = 0;
        g.justEarnedPack = false;
        saveState();
        renderStage();
      }
    }

    function handleGugudanTimeout() {
      const g = gugudanSession;
      if (!g || g.isAnswered) return;
      stopGugudanTimer();
      g.isAnswered = true;
      g.lastResult = 'timeout';
      g.streak = 0;
      g.justEarnedPack = false;
      g.sessionTotal += 1;

      if (!state.gugudanStats) state.gugudanStats = { bestStreak: 0, totalSolved: 0, totalCorrect: 0, earnedPacks: 0 };
      state.gugudanStats.totalSolved += 1;
      state.totalSolved += 1;
      recordGugudanPairStat(g.a, g.b, false, getGugudanLimitMs());
      recordDailyActivity(false, {
        key: `gugudan|${g.a}x${g.b}`,
        label: `구구단 ${g.a} × ${g.b} (= ${g.answer})`,
        type: '구구단(시간초과)',
      });
      saveState();
      renderStage();
    }

    function nextGugudanQuestion() {
      const g = gugudanSession;
      if (!g) return;
      stopGugudanTimer();
      const next = pickNextGugudanPair(g.a, g.b);
      g.a = next.a;
      g.b = next.b;
      g.answer = next.answer;
      g.inputStr = '';
      g.isAnswered = false;
      g.lastResult = null;
      g.justEarnedPack = false;
      renderStage();
      startGugudanCountdown();
    }

    function exitGugudanSession() {
      stopGugudanTimer();
      gugudanSession = null;
      renderStage();
    }

    function renderGugudanRunner(root) {
      const g = gugudanSession;
      const streakInCycle = (g.streak > 0 && g.streak % 5 === 0) ? 5 : (g.streak % 5);
      const limitSec = getGugudanLimitSec();

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-rose-200 p-7 lg:p-8 shadow-sm max-w-[760px] mx-auto">
          <div class="flex items-center justify-between flex-wrap gap-3 mb-4">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-3.5 py-1.5 rounded-full bg-rose-100 text-rose-700 text-sm font-extrabold">✖️ 구구단 · ${g.modeLabel}</span>
              <span class="px-3.5 py-1.5 rounded-full bg-amber-100 text-amber-700 text-sm font-extrabold">🔥 ${g.streak}연속</span>
              ${g.sessionEarnedPacks > 0 ? `<span class="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-sm font-extrabold">🎁 이번 판 +${g.sessionEarnedPacks}팩</span>` : ''}
            </div>
            <div class="flex items-center gap-2">
              ${state.packs > 0 ? `
                <button onclick="stopGugudanTimer(); gugudanSession=null; switchTab('pack');" class="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-extrabold cursor-pointer">
                  🎁 팩 열기 (${state.packs})
                </button>
              ` : ''}
              <button onclick="exitGugudanSession()" class="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-extrabold cursor-pointer">나가기</button>
            </div>
          </div>

          <div class="mb-5 p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 flex items-center justify-between flex-wrap gap-2">
            <span class="text-sm font-extrabold ${g.isPackEligible ? 'text-amber-800' : 'text-slate-600'}">
              ⚡ 5연속 정답마다 수학 클리어 + 정답 횟수 +5 추가!
            </span>
            <div class="flex items-center gap-2">
              ${[1, 2, 3, 4, 5].map(n => `
                <span class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-extrabold transition ${
                  n <= streakInCycle
                    ? 'bg-amber-500 text-white shadow-sm scale-105'
                    : 'bg-white border-2 border-amber-200 text-amber-300'
                }">${n <= streakInCycle ? '★' : n}</span>
              `).join('')}
            </div>
          </div>

          <div class="mb-6">
            <div class="flex items-center justify-between mb-1.5">
              <span class="text-xs font-extrabold text-slate-400">남은 시간 (${limitSec}초 안에 답을 누르세요!)</span>
              <span id="gugudan-timer-text" class="text-xl font-extrabold tabular-nums ${g.lastResult === 'timeout' ? 'text-rose-600' : 'text-emerald-600'}">
                ${g.isAnswered ? (g.lastResult === 'timeout' ? '0.0초' : '완료') : `${limitSec}초`}
              </span>
            </div>
            <div class="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
              <div id="gugudan-timer-bar" class="h-full ${g.lastResult === 'timeout' ? 'bg-rose-500' : 'bg-emerald-500'} rounded-full" style="width: ${g.lastResult === 'timeout' ? '0%' : '100%'};"></div>
            </div>
          </div>

          <div class="py-7 px-6 rounded-3xl bg-skyNote-50 border-2 border-skyNote-200 text-center mb-6">
            <div class="flex items-center justify-center gap-4 flex-wrap text-6xl sm:text-7xl font-extrabold text-slate-900 tracking-wide">
              <span>${g.a}</span>
              <span class="text-skyNote-500">×</span>
              <span>${g.b}</span>
              <span class="text-slate-400">=</span>
              <span id="gugudan-answer-display" class="min-w-[110px] px-4 py-1 rounded-2xl border-4 ${
                g.isAnswered
                  ? (g.lastResult === 'correct' ? 'bg-emerald-100 border-emerald-500 text-emerald-700' : 'bg-rose-100 border-rose-500 text-rose-700')
                  : 'bg-white border-skyNote-400 text-skyNote-700'
              }">${g.inputStr || '?'}</span>
            </div>
          </div>

          ${g.isAnswered ? `
            <div class="p-5 rounded-2xl border-2 mb-6 text-center ${
              g.lastResult === 'correct'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-rose-50 border-rose-300 text-rose-900'
            }">
              <div class="text-2xl font-extrabold">
                ${g.lastResult === 'correct'
                  ? (g.justEarnedPack ? `🎉 25연속 정답!! 카드팩 +1팩 획득! (${g.a} × ${g.b} = ${g.answer})` : `⭕ 정답! (${g.a} × ${g.b} = ${g.answer})`)
                  : (g.lastResult === 'timeout'
                      ? `⏰ 시간 초과! 정답은 [${g.answer}]예요. (연속 기록 초기화)`
                      : `❌ 아쉬워요! 정답은 [${g.answer}]예요. (연속 기록 초기화)`)}
              </div>
              <div class="mt-4">
                <button onclick="nextGugudanQuestion()" class="px-9 py-3.5 rounded-2xl bg-skyNote-600 hover:bg-skyNote-700 text-white font-extrabold text-lg shadow cursor-pointer">
                  다음 문제 (Enter) →
                </button>
              </div>
            </div>
          ` : `
            <div class="grid grid-cols-3 gap-3 max-w-[380px] mx-auto select-none">
              ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => `
                <button onclick="pressGugudanDigit(${num})" class="py-5 rounded-2xl bg-white border-2 border-skyNote-200 hover:border-skyNote-500 hover:bg-skyNote-50 active:scale-95 text-3xl font-extrabold text-slate-800 shadow-sm transition cursor-pointer">
                  ${num}
                </button>
              `).join('')}
              <button onclick="backspaceGugudanDigit()" class="py-5 rounded-2xl bg-slate-100 border-2 border-slate-200 hover:bg-slate-200 active:scale-95 text-xl font-extrabold text-slate-700 shadow-sm transition cursor-pointer">
                ⌫ 지우기
              </button>
              <button onclick="pressGugudanDigit(0)" class="py-5 rounded-2xl bg-white border-2 border-skyNote-200 hover:border-skyNote-500 hover:bg-skyNote-50 active:scale-95 text-3xl font-extrabold text-slate-800 shadow-sm transition cursor-pointer">
                0
              </button>
              <button onclick="submitGugudanAnswer()" class="py-5 rounded-2xl bg-skyNote-600 hover:bg-skyNote-700 active:scale-95 text-xl font-extrabold text-white shadow-md transition cursor-pointer">
                ✔ 확인
              </button>
            </div>
            <div class="text-center text-xs font-bold text-slate-400 mt-4">
              화면 숫자패드를 누르거나 키보드 숫자 키 + Enter로 바로 입력할 수 있어요
            </div>
          `}
        </section>
      `;
    }