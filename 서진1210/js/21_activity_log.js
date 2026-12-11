// 21. 학습 활동 로그 · 카드 앨범/비밀 금고 체류 시간 제한 · 하루 5과목 라운드 한도 · 심층 학습 분석실 플러그인
// - 기존 코드와 충돌 없이 독립 동작하며 state.activityLogs / state.albumLimit / state.dailyRoundLimit에 저장되어 클라우드 동기화됩니다.
// - 학습 현황(dashboard) 화면에서 중복 카드를 제거하고 [상단 요약 제어 바 + 일일 활동/체류 로그 + 심층 학습 분석실]로 통합 표시합니다.
(function initActivityLogModule() {
  const MAX_DAYS_KEEP = 60;
  const VAULT_SESSION_LIMIT_SEC = 5 * 60; // 비밀 금고 1회 입장 시 연속 5분(300초) 경과 시 홈으로 이동
  const VAULT_DAILY_LIMIT_SEC = 30 * 60;  // 비밀 금고 하루 누적 30분(1,800초) 초과 시 제한
  const DAILY_ROUND_BASE_LIMIT = 5;       // 하루 5과목 라운드 기본 최대 완료 횟수
  const ROUND_LOCKED_TABS = new Set(['practice', 'idiom', 'english', 'korean', 'gugudan', 'flags', 'history', 'check250']);

  let albumEnteredAt = null;
  let albumSessionStartedAtStr = '';
  let albumLiveTickId = null;

  let vaultEnteredAt = null;
  let vaultSessionStartedAtStr = '';
  let vaultLiveTickId = null;
  let vaultSessionRedirected = false;
  let vaultDailyRedirectedDate = '';

  // 구구단 세션 단위 정확도 추적
  let trackedGugudanRef = null;
  let trackedGugudanSolved = 0;
  let trackedGugudanCorrect = 0;

  // 스펠 빌더 중복 로그 방지
  let lastLoggedSpellRef = null;

  // 심층 학습 분석실 UI 상태 ('overview' | 'subjects' | 'gugudan' | 'weakness' | 'exams')
  let deepAnalyticsTab = 'overview';
  let deepWeaknessFilter = 'ALL';

  function getTodayKeySafe() {
    return typeof getTodayKey === 'function' ? getTodayKey() : new Date().toISOString().slice(0, 10);
  }

  function getNowTimeStr() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function formatDurationKo(totalSec) {
    const sec = Math.max(0, Math.round(totalSec || 0));
    if (sec === 0) return '0초';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h}시간 ${m}분`;
    if (m > 0) return s > 0 ? `${m}분 ${s}초` : `${m}분`;
    return `${s}초`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function requestAdminAuthLocal({ title, subtitle, confirmLabel, onSuccess }) {
    if (typeof window.openAdminPasswordModal === 'function') {
      window.openAdminPasswordModal({ title, subtitle, confirmLabel: confirmLabel || '확인', onVerified: onSuccess });
      return;
    }
    if (typeof window.openAdminPasswordGate === 'function') {
      window.openAdminPasswordGate({ title, description: subtitle, confirmText: confirmLabel || '확인', onSuccess });
      return;
    }
    if (typeof showToast === 'function') showToast('관리자 인증 모달을 찾을 수 없어요.', 'rose');
  }

  // ---------------------------------------------------------------------------
  // 1. 활동 로그 저장소 & 이벤트 기록
  // ---------------------------------------------------------------------------
  function ensureActivityLogStore() {
    if (typeof state !== 'object' || !state) return {};
    if (!state.activityLogs || typeof state.activityLogs !== 'object') {
      state.activityLogs = {};
    }
    return state.activityLogs;
  }

  function ensureDayLog(dateStr) {
    const store = ensureActivityLogStore();
    const key = dateStr || getTodayKeySafe();
    if (!store[key] || typeof store[key] !== 'object') {
      store[key] = {
        events: [],        // [{ time, icon, subject, title, solved, correct, score }]
        albumSec: 0,       // 오늘 카드 앨범 총 체류 초
        albumSessions: [], // [{ startTime, endTime, sec }]
        vaultSec: 0,       // 오늘 비밀 금고 총 체류 초
        vaultSessions: [], // [{ startTime, endTime, sec }]
      };
    }
    const day = store[key];
    if (!Array.isArray(day.events)) day.events = [];
    if (typeof day.albumSec !== 'number' || day.albumSec < 0) day.albumSec = 0;
    if (!Array.isArray(day.albumSessions)) day.albumSessions = [];
    if (typeof day.vaultSec !== 'number' || day.vaultSec < 0) day.vaultSec = 0;
    if (!Array.isArray(day.vaultSessions)) day.vaultSessions = [];

    const keys = Object.keys(store).sort();
    while (keys.length > MAX_DAYS_KEEP) {
      const oldest = keys.shift();
      delete store[oldest];
    }
    return day;
  }

  function recordActivityEvent({ icon, subject, title, solved, correct, score }) {
    const today = getTodayKeySafe();
    const day = ensureDayLog(today);
    day.events.unshift({
      time: getNowTimeStr(),
      icon: icon || '✏️',
      subject: subject || '학습',
      title: title || '문제 풀이',
      solved: Number(solved) || 0,
      correct: typeof correct === 'number' ? correct : null,
      score: typeof score === 'number' ? score : null,
    });
    day.events = day.events.slice(0, 80);
    if (typeof saveState === 'function') saveState();
  }

  function inferEventMeta(sessionObj) {
    const mode = String(sessionObj?.mode || '');
    if (mode === 'practice') return { icon: '✏️', subject: '한자 연습' };
    if (mode === 'idiom') return { icon: '🏮', subject: '사자·고사성어' };
    if (mode === 'english') return { icon: '🔤', subject: '영어 단어' };
    if (mode === 'korean' || mode === 'koreanMulti') return { icon: '🇰🇷', subject: '국어 맞춤법·독해' };
    if (mode === 'history') return { icon: '🏛️', subject: '초등 한국사' };
    if (mode === 'flags') return { icon: '🌍', subject: '세계 국기' };
    if (mode === 'wrong') return { icon: '📝', subject: '오답노트 복습' };
    if (mode === 'dailyReview') return { icon: '🔁', subject: '오늘의 복습' };
    if (mode === 'dailyExam') return { icon: '🏅', subject: '데일리 20문항 시험' };
    if (mode === 'virtualMock' || mode === 'mock') return { icon: '📄', subject: '한자 5급 모의고사' };
    if (mode.startsWith('daily_')) return { icon: '🌟', subject: '오늘의 데일리 미션' };
    return { icon: '📚', subject: '학습 세션' };
  }

  function flushGugudanSessionIfEnded() {
    if (trackedGugudanRef && trackedGugudanSolved > 0) {
      const stillSameActive = typeof gugudanSession !== 'undefined' && gugudanSession === trackedGugudanRef;
      if (!stillSameActive) {
        const solved = trackedGugudanSolved;
        const correct = trackedGugudanCorrect;
        const score = Math.round((correct / Math.max(1, solved)) * 100);
        const label = trackedGugudanRef.modeLabel || '구구단 챌린지';
        trackedGugudanRef = null;
        trackedGugudanSolved = 0;
        trackedGugudanCorrect = 0;
        recordActivityEvent({
          icon: '✖️',
          subject: '구구단',
          title: `구구단 · ${label}`,
          solved,
          correct,
          score,
        });
      }
    }
    if (typeof gugudanSession !== 'undefined' && gugudanSession) {
      trackedGugudanRef = gugudanSession;
      trackedGugudanSolved = Number(gugudanSession.sessionTotal) || 0;
      trackedGugudanCorrect = Number(gugudanSession.sessionCorrect) || 0;
    }
  }

  function checkSpellBuilderCompletionLog() {
    if (typeof spellBuilderSession === 'undefined' || !spellBuilderSession) return;
    const s = spellBuilderSession;
    if (s.completed && s !== lastLoggedSpellRef) {
      lastLoggedSpellRef = s;
      const total = Array.isArray(s.words) ? s.words.length : (Number(s.total) || 10);
      const correct = typeof s.correctCount === 'number' ? s.correctCount : total;
      const score = Math.min(100, Math.round((correct / Math.max(1, total)) * 100));
      recordActivityEvent({
        icon: '🧩',
        subject: '영어 스펠 빌더',
        title: s.title || `영어 스펠 빌더 (${total}단어)`,
        solved: total,
        correct,
        score,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 2-A. 카드 앨범 체류 시간 추적 & 하루 시간 제한
  // ---------------------------------------------------------------------------
  function ensureAlbumLimitState() {
    const defaults = {
      enabled: false,
      dailyLimitMin: 15,
      extraMinToday: 0,
      extraDate: '',
      updatedAt: 0,
    };
    if (typeof state !== 'object' || !state) return defaults;
    if (!state.albumLimit || typeof state.albumLimit !== 'object') {
      state.albumLimit = { ...defaults };
    }
    const lim = state.albumLimit;
    if (typeof lim.enabled !== 'boolean') lim.enabled = false;
    if (typeof lim.dailyLimitMin !== 'number' || lim.dailyLimitMin < 1) lim.dailyLimitMin = 15;
    if (typeof lim.extraMinToday !== 'number' || lim.extraMinToday < 0) lim.extraMinToday = 0;
    if (typeof lim.extraDate !== 'string') lim.extraDate = '';
    if (typeof lim.updatedAt !== 'number') lim.updatedAt = 0;
    return lim;
  }

  function getTodayAlbumLimitMin() {
    const lim = ensureAlbumLimitState();
    const today = getTodayKeySafe();
    const extra = lim.extraDate === today ? (lim.extraMinToday || 0) : 0;
    return Math.max(1, (lim.dailyLimitMin || 15) + extra);
  }

  function getTodayAlbumElapsedSec() {
    const today = getTodayKeySafe();
    const day = ensureDayLog(today);
    const liveSec = albumEnteredAt ? Math.max(0, Math.floor((Date.now() - albumEnteredAt) / 1000)) : 0;
    return (day.albumSec || 0) + liveSec;
  }

  function stopAlbumLiveTick() {
    if (albumLiveTickId) {
      clearInterval(albumLiveTickId);
      albumLiveTickId = null;
    }
  }

  function flushAlbumTimerSession() {
    if (!albumEnteredAt) return;
    const elapsedSec = Math.floor((Date.now() - albumEnteredAt) / 1000);
    const startStr = albumSessionStartedAtStr || getNowTimeStr();
    albumEnteredAt = null;
    albumSessionStartedAtStr = '';

    if (elapsedSec >= 3) {
      const today = getTodayKeySafe();
      const day = ensureDayLog(today);
      day.albumSec = (day.albumSec || 0) + elapsedSec;
      day.albumSessions.unshift({
        startTime: startStr,
        endTime: getNowTimeStr(),
        sec: elapsedSec,
      });
      day.albumSessions = day.albumSessions.slice(0, 40);
      if (typeof saveState === 'function') saveState();
    }
  }

  function renderAlbumTimerAndLockUI() {
    if (typeof currentTab === 'undefined' || currentTab !== 'album') return;
    const secEl = document.getElementById('albumSection');
    if (!secEl) return;

    const lim = ensureAlbumLimitState();
    const elapsedSec = getTodayAlbumElapsedSec();
    const limitSec = getTodayAlbumLimitMin() * 60;
    const isOver = lim.enabled && elapsedSec >= limitSec;

    let bar = document.getElementById('album-timer-status-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'album-timer-status-bar';
      secEl.insertBefore(bar, secEl.firstChild);
    }

    if (lim.enabled) {
      const remainSec = Math.max(0, limitSec - elapsedSec);
      bar.className = `mb-4 px-4 py-2.5 rounded-2xl border flex items-center justify-between flex-wrap gap-2 text-xs font-extrabold ${
        isOver
          ? 'bg-rose-50 border-rose-300 text-rose-800'
          : remainSec <= 180
            ? 'bg-amber-50 border-amber-300 text-amber-900'
            : 'bg-skyNote-50 border-skyNote-200 text-skyNote-800'
      }`;
      bar.innerHTML = `
        <span>⏱️ 오늘 카드 앨범 구경: <b>${formatDurationKo(elapsedSec)}</b> / ${getTodayAlbumLimitMin()}분 (남은 시간: <b>${formatDurationKo(remainSec)}</b>)</span>
        <button type="button" onclick="extendAlbumLimitTodayWithAdminPw()" class="px-3 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 cursor-pointer">
          🔐 +10분 연장
        </button>
      `;
    } else {
      bar.className = 'mb-4 px-4 py-2 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between flex-wrap gap-2 text-xs font-extrabold text-slate-600';
      bar.innerHTML = `
        <span>⏱️ 오늘 카드 앨범 구경 시간: <b>${formatDurationKo(elapsedSec)}</b></span>
        <span class="text-slate-400">시간 제한 OFF (학습 현황에서 설정 가능)</span>
      `;
    }

    if (isOver && !secEl.querySelector('#album-time-over-wall')) {
      const grid = document.getElementById('albumGrid');
      const pag = document.getElementById('albumPagination');
      const ctrl = document.getElementById('albumFlatControls');
      if (grid) grid.style.display = 'none';
      if (pag) pag.style.display = 'none';
      if (ctrl) ctrl.style.display = 'none';

      const wall = document.createElement('div');
      wall.id = 'album-time-over-wall';
      wall.className = 'my-6 p-8 rounded-3xl bg-amber-50 border-2 border-amber-300 text-center';
      wall.innerHTML = `
        <div class="text-5xl mb-3">⏰🃏</div>
        <h3 class="text-2xl font-extrabold text-slate-800 mb-2">오늘 카드 앨범 구경 시간이 다 되었어요!</h3>
        <p class="text-sm font-bold text-slate-600 mb-6">
          오늘 카드 앨범을 <b>${formatDurationKo(elapsedSec)}</b> 동안 멋지게 감상했어요.<br/>
          이제 눈도 잠깐 쉬고, 재미있는 퀴즈나 오늘의 미션을 이어가 볼까요?
        </p>
        <div class="flex items-center justify-center gap-3 flex-wrap">
          <button type="button" onclick="switchTab('dailyHub')" class="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold shadow cursor-pointer">
            🌟 오늘의 미션으로 이동
          </button>
          <button type="button" onclick="extendAlbumLimitTodayWithAdminPw()" class="px-5 py-3 rounded-2xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-sm font-extrabold cursor-pointer">
            🔐 부모님 암호로 +10분 연장
          </button>
        </div>
      `;
      secEl.appendChild(wall);
    }
  }

  function syncAlbumTrackingState() {
    const isAlbumVisible =
      typeof currentTab !== 'undefined' &&
      currentTab === 'album' &&
      document.visibilityState === 'visible' &&
      !(typeof quizSession !== 'undefined' && quizSession);

    if (isAlbumVisible) {
      if (!albumEnteredAt) {
        albumEnteredAt = Date.now();
        albumSessionStartedAtStr = getNowTimeStr();
      }
      renderAlbumTimerAndLockUI();
      if (!albumLiveTickId) {
        albumLiveTickId = setInterval(() => {
          if (typeof currentTab !== 'undefined' && currentTab === 'album' && document.visibilityState === 'visible') {
            renderAlbumTimerAndLockUI();
          } else {
            stopAlbumLiveTick();
            flushAlbumTimerSession();
          }
        }, 1000);
      }
    } else {
      stopAlbumLiveTick();
      flushAlbumTimerSession();
    }
  }

  window.openAlbumLimitSettingsModal = function () {
    const lim = ensureAlbumLimitState();
    requestAdminAuthLocal({
      title: '⏱️ 카드 앨범 하루 시간 제한 설정',
      subtitle: '설정 변경을 위해 부모님 비밀번호를 입력해 주세요.',
      confirmLabel: '확인 후 설정 열기',
      onSuccess: () => {
        if (typeof openModal !== 'function') return;
        const toggleId = `alb-lim-en-${Date.now()}`;
        const minId = `alb-lim-min-${Date.now()}`;
        openModal(`
          <div class="text-center">
            <div class="text-5xl mb-2">⏱️</div>
            <h3 class="text-2xl font-extrabold text-slate-800 mb-2">카드 앨범 하루 구경 시간 제한</h3>
            <p class="text-sm font-bold text-slate-500 mb-5">
              설정한 시간이 지나면 부드러운 휴식 안내와 함께 앨범 열람이 멈춥니다.
            </p>
            <div class="max-w-xs mx-auto space-y-4 mb-6 text-left">
              <label class="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                <span class="text-sm font-extrabold text-slate-800">시간 제한 사용</span>
                <input id="${toggleId}" type="checkbox" ${lim.enabled ? 'checked' : ''} class="w-5 h-5 accent-amber-500" />
              </label>
              <div>
                <label class="block text-xs font-extrabold text-slate-500 mb-1.5">하루 허용 시간 (분)</label>
                <div class="flex gap-1.5 mb-2">
                  ${[10, 15, 20, 30].map((m) => `
                    <button type="button" onclick="document.getElementById('${minId}').value='${m}'"
                      class="flex-1 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-extrabold cursor-pointer">
                      ${m}분
                    </button>
                  `).join('')}
                </div>
                <input id="${minId}" type="number" min="1" max="120" value="${lim.dailyLimitMin || 15}"
                  class="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-center text-lg font-extrabold text-slate-800" />
              </div>
            </div>
            <div class="flex justify-center gap-3">
              <button type="button" onclick="closeModal()" class="px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold cursor-pointer">취소</button>
              <button type="button" onclick="saveAlbumLimitSettings(document.getElementById('${toggleId}').checked, document.getElementById('${minId}').value)"
                class="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold shadow cursor-pointer">저장하기</button>
            </div>
          </div>
        `);
      },
    });
  };

  window.saveAlbumLimitSettings = function (enabled, rawMin) {
    const mins = Math.max(1, Math.min(120, Math.round(Number(rawMin) || 15)));
    const lim = ensureAlbumLimitState();
    lim.enabled = Boolean(enabled);
    lim.dailyLimitMin = mins;
    lim.updatedAt = Date.now();
    if (typeof saveState === 'function') saveState();
    if (typeof closeModal === 'function') closeModal();
    if (typeof showToast === 'function') {
      showToast(lim.enabled ? `⏱️ 카드 앨범 하루 제한이 ${mins}분으로 설정되었어요!` : '⏱️ 카드 앨범 시간 제한을 껐어요.', 'green');
    }
    if (typeof renderStage === 'function') renderStage();
  };

  window.extendAlbumLimitTodayWithAdminPw = function () {
    requestAdminAuthLocal({
      title: '🔐 카드 앨범 오늘 +10분 연장',
      subtitle: '오늘 카드 앨범 구경 시간을 10분 더 연장하려면 부모님 비밀번호를 입력하세요.',
      confirmLabel: '+10분 연장하기',
      onSuccess: () => {
        const lim = ensureAlbumLimitState();
        const today = getTodayKeySafe();
        if (lim.extraDate !== today) {
          lim.extraDate = today;
          lim.extraMinToday = 0;
        }
        lim.extraMinToday += 10;
        lim.updatedAt = Date.now();
        if (typeof saveState === 'function') saveState();
        if (typeof showToast === 'function') showToast('🎉 오늘 카드 앨범 시간이 +10분 연장되었어요!', 'green');
        if (typeof renderStage === 'function') renderStage();
      },
    });
  };

  // ---------------------------------------------------------------------------
  // 2-B. 비밀 금고 체류 시간 추적 (1회 입장 5분 -> 자동 잠금·홈 이동 / 하루 누적 30분)
  // ---------------------------------------------------------------------------
  function getTodayVaultElapsedSec() {
    const today = getTodayKeySafe();
    const day = ensureDayLog(today);
    const liveSec = vaultEnteredAt ? Math.max(0, Math.floor((Date.now() - vaultEnteredAt) / 1000)) : 0;
    return (day.vaultSec || 0) + liveSec;
  }

  function stopVaultLiveTick() {
    if (vaultLiveTickId) {
      clearInterval(vaultLiveTickId);
      vaultLiveTickId = null;
    }
  }

  function flushVaultTimerSession() {
    if (!vaultEnteredAt) return;
    const elapsedSec = Math.floor((Date.now() - vaultEnteredAt) / 1000);
    const startStr = vaultSessionStartedAtStr || getNowTimeStr();
    vaultEnteredAt = null;
    vaultSessionStartedAtStr = '';

    if (elapsedSec >= 3) {
      const today = getTodayKeySafe();
      const day = ensureDayLog(today);
      day.vaultSec = (day.vaultSec || 0) + elapsedSec;
      day.vaultSessions.unshift({
        startTime: startStr,
        endTime: getNowTimeStr(),
        sec: elapsedSec,
      });
      day.vaultSessions = day.vaultSessions.slice(0, 40);
      if (typeof saveState === 'function') saveState();
    }
  }

  function updateVaultLiveBannerAndCheckLimits() {
    if (typeof currentTab === 'undefined' || currentTab !== 'vault') return;
    const stage = document.getElementById('main-stage');
    if (!stage) return;

    const today = getTodayKeySafe();
    const sessionElapsedSec = vaultEnteredAt ? Math.max(0, Math.floor((Date.now() - vaultEnteredAt) / 1000)) : 0;
    const dailyElapsedSec = getTodayVaultElapsedSec();

    let banner = document.getElementById('vault-stay-timer-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'vault-stay-timer-banner';
      stage.insertBefore(banner, stage.firstChild);
    }

    const sessionWarn = sessionElapsedSec >= VAULT_SESSION_LIMIT_SEC - 60;
    banner.className = `max-w-4xl mx-auto mb-3 px-4 py-2.5 rounded-2xl border flex items-center justify-between flex-wrap gap-2 text-xs font-extrabold ${
      sessionWarn
        ? 'bg-rose-50 border-rose-300 text-rose-800'
        : 'bg-indigo-50 border-indigo-200 text-indigo-800'
    }`;
    banner.innerHTML = `
      <span>🔐 비밀 금고 체류: 이번 방문 <b>${formatDurationKo(sessionElapsedSec)} / 5분</b> · 오늘 누적 <b>${formatDurationKo(dailyElapsedSec)} / 30분</b></span>
      <span class="opacity-80">5분 연속 이용 시 자동으로 홈으로 이동해요</span>
    `;

    // 1) 하루 누적 30분 도달 시
    if (dailyElapsedSec >= VAULT_DAILY_LIMIT_SEC && vaultDailyRedirectedDate !== today) {
      vaultDailyRedirectedDate = today;
      stopVaultLiveTick();
      flushVaultTimerSession();
      if (typeof window.lockSeojinVault === 'function') window.lockSeojinVault();
      if (typeof showToast === 'function') {
        showToast('⏰ 오늘 비밀 금고 누적 30분을 모두 사용했어요! 홈 화면으로 이동합니다.', 'amber');
      }
      if (typeof switchTab === 'function') switchTab('dailyHub');
      return;
    }

    // 2) 한 번 입장 시 연속 5분 경과 시 자동 잠금 후 홈 화면 이동
    if (sessionElapsedSec >= VAULT_SESSION_LIMIT_SEC && !vaultSessionRedirected) {
      vaultSessionRedirected = true;
      stopVaultLiveTick();
      flushVaultTimerSession();
      if (typeof window.lockSeojinVault === 'function') window.lockSeojinVault();
      if (typeof showToast === 'function') {
        showToast('⏰ 비밀 금고에 5분 동안 머물러서 눈 휴식을 위해 홈 화면으로 이동했어요!', 'amber');
      }
      if (typeof switchTab === 'function') switchTab('dailyHub');
    }
  }

  function syncVaultTrackingState() {
    const isVaultVisible =
      typeof currentTab !== 'undefined' &&
      currentTab === 'vault' &&
      document.visibilityState === 'visible' &&
      !(typeof quizSession !== 'undefined' && quizSession);

    if (isVaultVisible) {
      if (!vaultEnteredAt) {
        vaultEnteredAt = Date.now();
        vaultSessionStartedAtStr = getNowTimeStr();
        vaultSessionRedirected = false;
      }
      updateVaultLiveBannerAndCheckLimits();
      if (!vaultLiveTickId) {
        vaultLiveTickId = setInterval(() => {
          if (typeof currentTab !== 'undefined' && currentTab === 'vault' && document.visibilityState === 'visible') {
            updateVaultLiveBannerAndCheckLimits();
          } else {
            stopVaultLiveTick();
            flushVaultTimerSession();
          }
        }, 1000);
      }
    } else {
      stopVaultLiveTick();
      flushVaultTimerSession();
    }
  }

  // ---------------------------------------------------------------------------
  // 2-C. 하루 5과목 라운드 최대 5회 제한 & 부모님 암호로 +1라운드 추가
  // ---------------------------------------------------------------------------
  function ensureDailyRoundLimitState() {
    const today = getTodayKeySafe();
    const defaults = {
      date: today,
      completed: 0,
      baseLimit: DAILY_ROUND_BASE_LIMIT,
      extraToday: 0,
      updatedAt: 0,
    };
    if (typeof state !== 'object' || !state) return defaults;
    if (!state.dailyRoundLimit || typeof state.dailyRoundLimit !== 'object') {
      state.dailyRoundLimit = { ...defaults };
    }
    const drl = state.dailyRoundLimit;
    if (drl.date !== today) {
      drl.date = today;
      drl.completed = 0;
      drl.extraToday = 0;
      drl.updatedAt = Date.now();
    }
    if (typeof drl.completed !== 'number' || drl.completed < 0) drl.completed = 0;
    if (typeof drl.baseLimit !== 'number' || drl.baseLimit < 1) drl.baseLimit = DAILY_ROUND_BASE_LIMIT;
    if (typeof drl.extraToday !== 'number' || drl.extraToday < 0) drl.extraToday = 0;
    return drl;
  }

  function getTodayMaxRounds() {
    const drl = ensureDailyRoundLimitState();
    return (drl.baseLimit || DAILY_ROUND_BASE_LIMIT) + (drl.extraToday || 0);
  }

  function isDailyRoundLimitReached() {
    const drl = ensureDailyRoundLimitState();
    return drl.completed >= getTodayMaxRounds();
  }

  window.unlockExtraRoundWithAdminPw = function () {
    requestAdminAuthLocal({
      title: '🔐 오늘 5과목 라운드 +1 추가 허용',
      subtitle: '서진이가 오늘 5과목 공부를 1라운드 더 풀 수 있도록 허용하려면 부모님 비밀번호를 입력하세요.',
      confirmLabel: '+1라운드 추가 허용',
      onSuccess: () => {
        const drl = ensureDailyRoundLimitState();
        drl.extraToday += 1;
        drl.updatedAt = Date.now();
        if (typeof saveState === 'function') saveState();
        updateSidebarDailyRoundBadge();
        if (typeof showToast === 'function') {
          showToast(`🔓 오늘 5과목 라운드 한도가 ${getTodayMaxRounds()}라운드로 +1 추가되었어요!`, 'green');
        }
        if (typeof renderStage === 'function') renderStage();
      },
    });
  };

  function updateSidebarDailyRoundBadge() {
    const el = document.getElementById('sidebar-cycle-count');
    if (!el || typeof state !== 'object' || !state) return;
    const cyc = state.sectionCycle || {};
    const doneCnt = ['hanja', 'english', 'korean', 'math', 'social'].filter((k) => Boolean(cyc[k])).length;
    const drl = ensureDailyRoundLimitState();
    const maxR = getTodayMaxRounds();
    el.textContent = `${doneCnt}/5 · 오늘 ${drl.completed}/${maxR}R`;
  }

  function renderDailyRoundLimitLockView(root) {
    const drl = ensureDailyRoundLimitState();
    const maxR = getTodayMaxRounds();
    root.innerHTML = `
      <section class="max-w-2xl mx-auto bg-white rounded-3xl border-2 border-amber-300 p-8 shadow-sm text-center">
        <div class="inline-block px-3.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold mb-3">
          🌙 오늘 목표 달성 · ${drl.completed} / ${maxR}라운드 완료!
        </div>
        <div class="text-6xl mb-3">🏆🎉</div>
        <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-800 mb-2">
          오늘 5과목 공부를 ${drl.completed}라운드나 끝냈어요!
        </h2>
        <p class="text-sm sm:text-base font-bold text-slate-600 leading-relaxed mb-6">
          너무 무리하지 않고 꾸준히 하는 게 최고예요!<br/>
          오늘은 새로운 문제 대신 <b>오답노트 복습</b>이나 <b>오늘의 데일리 미션</b>을 이용해 보세요.
        </p>

        <div class="flex items-center justify-center gap-3 flex-wrap mb-5">
          <button type="button" onclick="switchTab('wrong')"
            class="px-6 py-3.5 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold shadow cursor-pointer">
            📝 오답노트 복습하러 가기
          </button>
          <button type="button" onclick="switchTab('dailyHub')"
            class="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold shadow cursor-pointer">
            🌟 오늘의 데일리 미션으로
          </button>
        </div>

        <div class="pt-4 border-t border-slate-200">
          <button type="button" onclick="unlockExtraRoundWithAdminPw()"
            class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-extrabold cursor-pointer">
            🔐 부모님 암호로 오늘 +1라운드 추가하기
          </button>
        </div>
      </section>
    `;
  }

  // ---------------------------------------------------------------------------
  // 3. 학습 현황(dashboard) 상단 요약 · 날짜별 로그 리포트 UI (중복 제거)
  // ---------------------------------------------------------------------------
  let selectedLogDate = null;

  window.selectActivityLogDate = function (dateStr, scrollToLog = false) {
    selectedLogDate = dateStr;
    if (typeof renderStage === 'function') renderStage();
    if (scrollToLog) {
      setTimeout(() => {
        document.getElementById('activity-log-report-box')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    }
  };

  function getOffsetDateKey(offsetDays) {
    if (typeof addDaysKey === 'function') return addDaysKey(offsetDays);
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getWeekdayKo(dateStr) {
    const names = ['일', '월', '화', '수', '목', '금', '토'];
    const parts = String(dateStr || '').split('-').map(Number);
    if (parts.length !== 3) return '';
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return names[d.getDay()] || '';
  }

  function buildDashboardTopControlBarHtml() {
    const drl = ensureDailyRoundLimitState();
    const maxR = getTodayMaxRounds();
    const lim = ensureAlbumLimitState();
    const limitMin = getTodayAlbumLimitMin();
    const streakDays = typeof getStudyStreakDays === 'function' ? getStudyStreakDays() : 0;
    const totalSolved = typeof state === 'object' && state ? (Number(state.totalSolved) || 0) : 0;
    const isRoundLocked = drl.completed >= maxR;

    return `
      <div class="bg-white rounded-3xl border-2 border-slate-200 p-5 sm:p-6 shadow-sm">
        <div class="flex items-center justify-between flex-wrap gap-3 pb-4 mb-4 border-b border-slate-200">
          <div>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-800">📈 학습 현황 & 정밀 분석</h2>
            <p class="text-xs sm:text-sm font-bold text-slate-500 mt-0.5">일일 활동 기록부터 과목별 숙달·구구단 반응속도·시험 추이까지 한곳에서 확인하세요.</p>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <button type="button" onclick="unlockExtraRoundWithAdminPw()"
              class="px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                isRoundLocked
                  ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm'
                  : 'bg-slate-800 hover:bg-slate-900 text-amber-200'
              }">
              🔐 5과목 라운드 +1 추가 (${drl.completed}/${maxR}R)
            </button>
            <button type="button" onclick="openAlbumLimitSettingsModal()"
              class="px-3.5 py-2 rounded-xl border text-xs font-extrabold cursor-pointer transition ${
                lim.enabled
                  ? 'bg-amber-100 hover:bg-amber-200 border-amber-300 text-amber-900'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
              }">
              ⏱️ 앨범 제한: ${lim.enabled ? `ON (${limitMin}분)` : 'OFF'}
            </button>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="p-3.5 rounded-2xl bg-orange-50/80 border border-orange-200">
            <div class="text-xs font-extrabold text-orange-700">🔥 연속 학습일</div>
            <div class="text-xl sm:text-2xl font-extrabold text-slate-800 mt-0.5">${streakDays}일 연속</div>
          </div>
          <div class="p-3.5 rounded-2xl bg-skyNote-50 border border-skyNote-200">
            <div class="text-xs font-extrabold text-skyNote-700">✏️ 누적 풀이 문제</div>
            <div class="text-xl sm:text-2xl font-extrabold text-slate-800 mt-0.5">${totalSolved.toLocaleString()}문제</div>
          </div>
          <div class="p-3.5 rounded-2xl border ${isRoundLocked ? 'bg-rose-50 border-rose-300' : 'bg-emerald-50/80 border-emerald-200'}">
            <div class="text-xs font-extrabold ${isRoundLocked ? 'text-rose-700' : 'text-emerald-700'}">🔄 오늘 5과목 라운드</div>
            <div class="text-xl sm:text-2xl font-extrabold text-slate-800 mt-0.5">${drl.completed} / ${maxR}R</div>
          </div>
          <div class="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200">
            <div class="text-xs font-extrabold text-amber-700">🃏·🔐 오늘 앨범 / 금고</div>
            <div class="text-base sm:text-lg font-extrabold text-slate-800 mt-1">
              ${formatDurationKo(getTodayAlbumElapsedSec())} / ${formatDurationKo(getTodayVaultElapsedSec())}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function buildActivityLogSectionHtml() {
    const today = getTodayKeySafe();
    const store = ensureActivityLogStore();
    ensureDayLog(today);

    const allDates = Object.keys(store).sort().reverse();
    const targetDate = (selectedLogDate && store[selectedLogDate]) ? selectedLogDate : today;
    const day = ensureDayLog(targetDate);

    const totalAlbumSec = targetDate === today ? getTodayAlbumElapsedSec() : (day.albumSec || 0);
    const totalVaultSec = targetDate === today ? getTodayVaultElapsedSec() : (day.vaultSec || 0);
    const totalSolvedInEvents = day.events.reduce((s, e) => s + (e.solved || 0), 0);
    const lim = ensureAlbumLimitState();
    const limitMin = getTodayAlbumLimitMin();
    const warnThresholdSec = lim.enabled ? limitMin * 60 : 900;
    const isAlbumWarning = totalAlbumSec >= warnThresholdSec && totalAlbumSec > 0;
    const isVaultWarning = totalVaultSec >= VAULT_DAILY_LIMIT_SEC;

    return `
      <div id="activity-log-report-box" class="bg-white rounded-3xl border-2 border-skyNote-200 p-6 sm:p-7 shadow-sm">
        <div class="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div>
            <h3 class="text-xl sm:text-2xl font-extrabold text-slate-800">📋 날짜별 활동 로그 & 체류 기록</h3>
            <p class="text-xs sm:text-sm font-bold text-slate-500 mt-0.5">
              선택한 날짜의 문제 풀이 내역과 카드 앨범·비밀 금고 이용 시간입니다.
            </p>
          </div>
          <label class="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-extrabold text-slate-700">
            <span>📅 날짜</span>
            <select onchange="selectActivityLogDate(this.value, false)" class="bg-transparent font-extrabold text-slate-800 focus:outline-none">
              ${allDates.map((d) => `<option value="${d}" ${d === targetDate ? 'selected' : ''}>${d}${d === today ? ' (오늘)' : ''}</option>`).join('')}
            </select>
          </label>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <div class="p-3.5 rounded-2xl bg-skyNote-50 border border-skyNote-200">
            <div class="text-xs font-extrabold text-skyNote-700">📚 완료한 학습 세션</div>
            <div class="text-xl font-extrabold text-slate-800 mt-0.5">${day.events.length}회 <span class="text-xs font-bold text-slate-500">(총 ${totalSolvedInEvents}문제)</span></div>
          </div>

          <div class="p-3.5 rounded-2xl border ${isAlbumWarning ? 'bg-rose-50 border-rose-300' : 'bg-amber-50 border-amber-200'}">
            <div class="text-xs font-extrabold ${isAlbumWarning ? 'text-rose-700' : 'text-amber-700'}">
              🃏 카드 앨범 체류 ${isAlbumWarning ? '⚠️' : ''}
            </div>
            <div class="text-xl font-extrabold ${isAlbumWarning ? 'text-rose-700' : 'text-slate-800'} mt-0.5">
              ${formatDurationKo(totalAlbumSec)} <span class="text-xs font-bold text-slate-500">(${day.albumSessions.length}회 열람)</span>
            </div>
          </div>

          <div class="p-3.5 rounded-2xl border ${isVaultWarning ? 'bg-rose-50 border-rose-300' : 'bg-indigo-50 border-indigo-200'}">
            <div class="text-xs font-extrabold ${isVaultWarning ? 'text-rose-700' : 'text-indigo-700'}">
              🔐 비밀 금고 체류 ${isVaultWarning ? '⚠️' : ''}
            </div>
            <div class="text-xl font-extrabold ${isVaultWarning ? 'text-rose-700' : 'text-slate-800'} mt-0.5">
              ${formatDurationKo(totalVaultSec)} <span class="text-xs font-bold text-slate-500">(${day.vaultSessions.length}회 열람)</span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div class="lg:col-span-2">
            <div class="text-xs font-extrabold text-slate-500 mb-2">✏️ 문제 풀이 활동 내역 (최신순)</div>
            ${day.events.length === 0 ? `
              <div class="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs font-bold text-slate-400">
                이 날짜에 완료된 문제 풀이 기록이 아직 없어요.
              </div>
            ` : `
              <div class="space-y-2 max-h-64 overflow-y-auto pr-1">
                ${day.events.map((ev) => `
                  <div class="px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 flex-wrap">
                    <div class="flex items-center gap-2.5 min-w-0">
                      <span class="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-xs font-extrabold text-slate-500 shrink-0">${escapeHtml(ev.time)}</span>
                      <span class="text-lg shrink-0">${escapeHtml(ev.icon)}</span>
                      <div class="min-w-0">
                        <div class="text-sm font-extrabold text-slate-800 truncate">${escapeHtml(ev.title)}</div>
                        <div class="text-xs font-bold text-slate-500">${escapeHtml(ev.subject)} · ${ev.solved}문제</div>
                      </div>
                    </div>
                    <div class="shrink-0 text-right">
                      ${ev.score !== null ? `
                        <span class="px-2.5 py-1 rounded-full text-xs font-extrabold ${
                          ev.score >= 80 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                        }">
                          ${ev.correct}/${ev.solved}정답 (${ev.score}점)
                        </span>
                      ` : `
                        <span class="px-2.5 py-1 rounded-full bg-skyNote-100 text-skyNote-700 text-xs font-extrabold">
                          ${ev.solved}문제 완료
                        </span>
                      `}
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>

          <div class="space-y-3">
            <div>
              <div class="text-xs font-extrabold text-slate-500 mb-1.5">🃏 카드 앨범 체류 기록</div>
              ${day.albumSessions.length === 0 ? `
                <div class="p-3.5 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs font-bold text-slate-400">
                  앨범 열람 기록 없음
                </div>
              ` : `
                <div class="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                  ${day.albumSessions.map((ses) => `
                    <div class="px-3 py-1.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between text-xs font-extrabold">
                      <span class="text-slate-700">${escapeHtml(ses.startTime)} ~ ${escapeHtml(ses.endTime)}</span>
                      <span class="text-amber-800">${formatDurationKo(ses.sec)}</span>
                    </div>
                  `).join('')}
                </div>
              `}
            </div>

            <div>
              <div class="text-xs font-extrabold text-slate-500 mb-1.5">🔐 비밀 금고 체류 기록</div>
              ${day.vaultSessions.length === 0 ? `
                <div class="p-3.5 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs font-bold text-slate-400">
                  비밀 금고 열람 기록 없음
                </div>
              ` : `
                <div class="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                  ${day.vaultSessions.map((ses) => `
                    <div class="px-3 py-1.5 rounded-xl bg-indigo-50/70 border border-indigo-200 flex items-center justify-between text-xs font-extrabold">
                      <span class="text-slate-700">${escapeHtml(ses.startTime)} ~ ${escapeHtml(ses.endTime)}</span>
                      <span class="text-indigo-800">${formatDurationKo(ses.sec)}</span>
                    </div>
                  `).join('')}
                </div>
              `}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ---------------------------------------------------------------------------
  // 3-B. 🔬 초정밀 학습 분석실 (5개 전문 분석 탭 모두 유지)
  // ---------------------------------------------------------------------------
  function isItemMasteredSafe(st) {
    if (!st) return false;
    if (typeof isMasteredStat === 'function') {
      try { return Boolean(isMasteredStat(st)); } catch {}
    }
    const seen = Number(st.seen) || 0;
    const correct = Number(st.correct) || 0;
    return (Number(st.box) || 0) >= 3 || (correct >= 2 && seen > 0 && correct / seen >= 0.8);
  }

  function getLeitnerBoxSafe(st) {
    if (!st || !(Number(st.seen) > 0)) return -1;
    if (typeof st.box === 'number') return st.box;
    const seen = Number(st.seen) || 1;
    const acc = (Number(st.correct) || 0) / seen;
    if (acc >= 0.85 && seen >= 3) return 4;
    if (acc >= 0.7 && seen >= 2) return 2;
    return 1;
  }

  function collectDeepSubjectMetrics() {
    const today = getTodayKeySafe();
    const s = typeof state === 'object' && state ? state : {};

    const hanjaPool = typeof HANJA_180 !== 'undefined' && Array.isArray(HANJA_180) ? HANJA_180 : [];
    const idiomPool = typeof IDIOM_LIST !== 'undefined' && Array.isArray(IDIOM_LIST) ? IDIOM_LIST : [];
    const engPool = typeof ENGLISH_WORDS !== 'undefined' && Array.isArray(ENGLISH_WORDS) ? ENGLISH_WORDS : [];
    const korPool = typeof getAllKoreanItems === 'function' ? (getAllKoreanItems() || []) : [];
    const histPool = typeof KOREAN_HISTORY !== 'undefined' && Array.isArray(KOREAN_HISTORY) ? KOREAN_HISTORY : [];
    const flagPool = typeof getCountriesPool === 'function'
      ? (getCountriesPool() || [])
      : (Array.isArray(window.COUNTRIES_DATA) ? window.COUNTRIES_DATA : []);

    function analyzePool({ key, icon, name, items, statsMap, keyFn, labelFn }) {
      const map = statsMap && typeof statsMap === 'object' ? statsMap : {};
      let seenItems = 0;
      let masteredItems = 0;
      let totalSeen = 0;
      let totalCorrect = 0;
      let dueCount = 0;
      let boxWeak = 0;
      let boxMid = 0;
      let boxStrong = 0;
      const weakCandidates = [];

      items.forEach((item) => {
        const id = keyFn(item);
        const st = map[id];
        if (!st || !(Number(st.seen) > 0)) return;
        const sn = Number(st.seen) || 0;
        const cr = Math.min(sn, Number(st.correct) || 0);
        const wr = Math.max(0, sn - cr);

        seenItems += 1;
        totalSeen += sn;
        totalCorrect += cr;
        if (isItemMasteredSafe(st)) masteredItems += 1;
        if (st.nextDue && st.nextDue <= today) dueCount += 1;

        const box = getLeitnerBoxSafe(st);
        if (box >= 4) boxStrong += 1;
        else if (box >= 2) boxMid += 1;
        else boxWeak += 1;

        if (wr > 0) {
          const acc = Math.round((cr / sn) * 100);
          const weaknessScore = (100 - acc) * 1.15 + wr * 14 + (box <= 1 ? 15 : 0);
          weakCandidates.push({
            subjectKey: key,
            subjectIcon: icon,
            subjectName: name,
            label: labelFn(item),
            seen: sn,
            correct: cr,
            wrong: wr,
            accuracy: acc,
            box,
            weaknessScore,
          });
        }
      });

      const total = items.length;
      const unseen = Math.max(0, total - seenItems);
      return {
        key,
        icon,
        name,
        total,
        seenItems,
        unseen,
        masteredItems,
        coveragePct: total > 0 ? Math.round((seenItems / total) * 100) : 0,
        masteryPct: total > 0 ? Math.round((masteredItems / total) * 100) : 0,
        totalSeen,
        totalCorrect,
        accuracyPct: totalSeen > 0 ? Math.round((totalCorrect / totalSeen) * 100) : null,
        dueCount,
        boxWeak,
        boxMid,
        boxStrong,
        weakCandidates,
      };
    }

    const pairStats = s.gugudanStats?.pairStats || {};
    const guguItems = [];
    for (let a = 2; a <= 9; a++) {
      for (let b = 2; b <= 9; b++) guguItems.push({ a, b, id: `${a}x${b}` });
    }
    let gSeenItems = 0, gMastered = 0, gTotalSeen = 0, gTotalCorrect = 0, gBoxWeak = 0, gBoxMid = 0, gBoxStrong = 0;
    const gWeakCandidates = [];
    guguItems.forEach(({ a, b, id }) => {
      const st = pairStats[id];
      if (!st || !(Number(st.seen) > 0)) return;
      const sn = Number(st.seen) || 0;
      const cr = Math.min(sn, Number(st.correct) || 0);
      const wr = Math.max(0, sn - cr);
      const avgMs = Number(st.avgMs) || 0;
      const acc = Math.round((cr / sn) * 100);
      gSeenItems += 1;
      gTotalSeen += sn;
      gTotalCorrect += cr;
      if (acc >= 90 && avgMs > 0 && avgMs <= 2600 && sn >= 2) {
        gMastered += 1;
        gBoxStrong += 1;
      } else if (acc >= 75 && avgMs <= 3600) {
        gBoxMid += 1;
      } else {
        gBoxWeak += 1;
      }
      if (wr > 0 || avgMs >= 3400) {
        const weaknessScore = (100 - acc) * 1.1 + wr * 12 + (avgMs / 120);
        gWeakCandidates.push({
          subjectKey: 'gugudan',
          subjectIcon: '✖️',
          subjectName: '구구단',
          label: `${a} × ${b} = ${a * b} (평균 ${(avgMs / 1000).toFixed(1)}초)`,
          seen: sn,
          correct: cr,
          wrong: wr,
          accuracy: acc,
          avgMs,
          box: acc >= 85 ? 3 : 1,
          weaknessScore,
        });
      }
    });

    const gugudanMetric = {
      key: 'gugudan',
      icon: '✖️',
      name: '구구단 (64조합)',
      total: 64,
      seenItems: gSeenItems,
      unseen: Math.max(0, 64 - gSeenItems),
      masteredItems: gMastered,
      coveragePct: Math.round((gSeenItems / 64) * 100),
      masteryPct: Math.round((gMastered / 64) * 100),
      totalSeen: gTotalSeen,
      totalCorrect: gTotalCorrect,
      accuracyPct: gTotalSeen > 0 ? Math.round((gTotalCorrect / gTotalSeen) * 100) : null,
      dueCount: 0,
      boxWeak: gBoxWeak,
      boxMid: gBoxMid,
      boxStrong: gBoxStrong,
      weakCandidates: gWeakCandidates,
    };

    const subjects = [
      analyzePool({
        key: 'hanja', icon: '✏️', name: '한자 (180자)', items: hanjaPool, statsMap: s.hanjaStats,
        keyFn: (h) => h.char,
        labelFn: (h) => `${h.char} (${h.meaning || h.hun || ''} ${h.reading || h.eum || ''})`.trim(),
      }),
      analyzePool({
        key: 'idiom', icon: '🏮', name: '사자·고사성어', items: idiomPool, statsMap: s.idiomStats,
        keyFn: (i) => i.id,
        labelFn: (i) => `${i.hanja || i.idiom || i.id} (${i.reading || i.korean || i.meaning || ''})`.trim(),
      }),
      analyzePool({
        key: 'english', icon: '🔤', name: '영어 단어', items: engPool, statsMap: s.englishStats,
        keyFn: (w) => w.word,
        labelFn: (w) => `${w.word} (${w.meaning || w.ko || ''})`.trim(),
      }),
      analyzePool({
        key: 'korean', icon: '🇰🇷', name: '국어 맞춤법·독해', items: korPool, statsMap: s.koreanStats,
        keyFn: (k) => k.id,
        labelFn: (k) => String(k.title || k.question || k.id).replace(/<[^>]*>/g, '').slice(0, 34),
      }),
      gugudanMetric,
      analyzePool({
        key: 'history', icon: '🏛️', name: '초등 한국사', items: histPool, statsMap: s.historyStats,
        keyFn: (h) => h.id,
        labelFn: (h) => `[${h.era || h.category || '역사'}] ${String(h.title || h.question || h.id).replace(/<[^>]*>/g, '').slice(0, 28)}`,
      }),
      analyzePool({
        key: 'flags', icon: '🌍', name: '세계 국기·수도', items: flagPool, statsMap: s.flagStats,
        keyFn: (c) => c.code,
        labelFn: (c) => `${c.nameKo} (수도: ${c.capitalKo || '-'})`,
      }),
    ];

    const eraMap = new Map();
    histPool.forEach((h) => {
      const era = h.era || h.category || '기타';
      if (!eraMap.has(era)) eraMap.set(era, { label: era, total: 0, mastered: 0, seen: 0, correct: 0 });
      const e = eraMap.get(era);
      e.total += 1;
      const st = s.historyStats?.[h.id];
      if (st && st.seen > 0) {
        e.seen += st.seen;
        e.correct += st.correct || 0;
        if (isItemMasteredSafe(st)) e.mastered += 1;
      }
    });

    const contMap = new Map();
    flagPool.forEach((c) => {
      const ct = c.continent || '기타';
      if (!contMap.has(ct)) contMap.set(ct, { label: ct, total: 0, mastered: 0, seen: 0, correct: 0 });
      const e = contMap.get(ct);
      e.total += 1;
      const st = s.flagStats?.[c.code];
      if (st && st.seen > 0) {
        e.seen += st.seen;
        e.correct += st.correct || 0;
        if ((st.correct || 0) >= 1) e.mastered += 1;
      }
    });

    return {
      subjects,
      allWeaknesses: subjects.flatMap((sub) => sub.weakCandidates).sort((a, b) => b.weaknessScore - a.weaknessScore),
      historyEras: Array.from(eraMap.values()),
      flagContinents: Array.from(contMap.values()),
    };
  }

  function analyzeTimeAndRhythm() {
    const actStore = ensureActivityLogStore();
    const dailyLog = typeof state === 'object' && state?.dailyLog ? state.dailyLog : {};
    const today = getTodayKeySafe();

    const slots = [
      { key: 'morning', label: '🌅 오전 (06~12시)', solved: 0, sessions: 0, scoreSum: 0, scoreCnt: 0 },
      { key: 'afternoon', label: '☀️ 오후 (12~18시)', solved: 0, sessions: 0, scoreSum: 0, scoreCnt: 0 },
      { key: 'evening', label: '🌆 저녁 (18~21시)', solved: 0, sessions: 0, scoreSum: 0, scoreCnt: 0 },
      { key: 'night', label: '🌙 밤 (21~06시)', solved: 0, sessions: 0, scoreSum: 0, scoreCnt: 0 },
    ];

    Object.values(actStore).forEach((day) => {
      (day?.events || []).forEach((ev) => {
        const hh = Number(String(ev.time || '').split(':')[0]);
        if (!Number.isFinite(hh)) return;
        let idx = 3;
        if (hh >= 6 && hh < 12) idx = 0;
        else if (hh >= 12 && hh < 18) idx = 1;
        else if (hh >= 18 && hh < 21) idx = 2;
        slots[idx].solved += Number(ev.solved) || 0;
        slots[idx].sessions += 1;
        if (typeof ev.score === 'number') {
          slots[idx].scoreSum += ev.score;
          slots[idx].scoreCnt += 1;
        }
      });
    });

    const timeSlots = slots.map((sl) => ({
      ...sl,
      avgScore: sl.scoreCnt > 0 ? Math.round(sl.scoreSum / sl.scoreCnt) : null,
    }));

    const dowOrder = [1, 2, 3, 4, 5, 6, 0];
    const dowNames = ['일', '월', '화', '수', '목', '금', '토'];
    const dowBuckets = Array.from({ length: 7 }, (_, i) => ({
      dow: i, label: dowNames[i], days: 0, solved: 0, correct: 0,
    }));

    Object.entries(dailyLog).forEach(([dKey, rec]) => {
      const parts = dKey.split('-').map(Number);
      if (parts.length !== 3 || !(rec?.solved > 0)) return;
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      const b = dowBuckets[d.getDay()];
      b.days += 1;
      b.solved += Number(rec.solved) || 0;
      b.correct += Number(rec.correct) || 0;
    });

    const weekdayStats = dowOrder.map((dow) => {
      const b = dowBuckets[dow];
      return {
        ...b,
        avgSolved: b.days > 0 ? Math.round(b.solved / b.days) : 0,
        accPct: b.solved > 0 ? Math.round((b.correct / b.solved) * 100) : null,
      };
    });

    const last30 = [];
    let solved7 = 0, correct7 = 0, rewardSec7 = 0;
    for (let offset = -29; offset <= 0; offset++) {
      const dKey = getOffsetDateKey(offset);
      const rec = dailyLog[dKey] || { solved: 0, correct: 0, wrong: 0 };
      const act = actStore[dKey] || { albumSec: 0, vaultSec: 0, events: [] };
      const solved = Math.max(Number(rec.solved) || 0, (act.events || []).reduce((a, e) => a + (e.solved || 0), 0));
      const correct = Number(rec.correct) || 0;
      const acc = (rec.solved || 0) > 0 ? Math.round((correct / rec.solved) * 100) : null;
      const albumSec = dKey === today ? getTodayAlbumElapsedSec() : (Number(act.albumSec) || 0);
      const vaultSec = dKey === today ? getTodayVaultElapsedSec() : (Number(act.vaultSec) || 0);
      last30.push({ date: dKey, dow: getWeekdayKo(dKey), solved, acc, rewardSec: albumSec + vaultSec });

      if (offset >= -6) {
        solved7 += solved;
        correct7 += correct;
        rewardSec7 += albumSec + vaultSec;
      }
    }

    const activeDays30 = last30.filter((d) => d.solved > 0).length;
    const totalSolved30 = last30.reduce((sum, d) => sum + d.solved, 0);
    const rewardSecPer10Solved = solved7 > 0 ? Math.round((rewardSec7 / solved7) * 10) : 0;

    return {
      timeSlots,
      weekdayStats,
      last30,
      activeDays30,
      totalSolved30,
      solved7,
      acc7: solved7 > 0 && correct7 > 0 ? Math.min(100, Math.round((correct7 / solved7) * 100)) : null,
      rewardSec7,
      rewardSecPer10Solved,
    };
  }

  function buildDeepOverviewTabHtml(metrics, rhythm) {
    const activeSlots = rhythm.timeSlots.filter((t) => t.sessions > 0);
    const bestSlot = [...activeSlots].filter((t) => t.avgScore !== null).sort((a, b) => b.avgScore - a.avgScore || b.solved - a.solved)[0];
    const scoredSubjects = metrics.subjects.filter((s) => s.accuracyPct !== null);
    const bestSubject = [...scoredSubjects].sort((a, b) => b.accuracyPct - a.accuracyPct)[0];
    const weakSubject = [...scoredSubjects].sort((a, b) => a.accuracyPct - b.accuracyPct)[0];
    const totalDue = metrics.subjects.reduce((sum, s) => sum + s.dueCount, 0);
    const totalLongTerm = metrics.subjects.reduce((sum, s) => sum + s.boxStrong, 0);
    const topWeak = metrics.allWeaknesses[0];
    const maxDowAvg = Math.max(1, ...rhythm.weekdayStats.map((w) => w.avgSolved));

    const insights = [];
    if (bestSlot) {
      insights.push(`⏰ <b>집중 골든타임:</b> <b>${bestSlot.label}</b>에 평균 <b>${bestSlot.avgScore}점</b> (${bestSlot.sessions}세션 · ${bestSlot.solved}문제)으로 가장 높은 정답률을 보여요.`);
    } else {
      insights.push('⏰ <b>집중 골든타임:</b> 학습 세션이 쌓이면 오전·오후·저녁·밤 중 언제 집중력이 최고인지 자동 분석해 드려요.');
    }
    if (bestSubject && weakSubject && bestSubject.key !== weakSubject.key) {
      insights.push(`⚖️ <b>과목 편차 진단:</b> 최강 과목은 <b>${bestSubject.icon} ${bestSubject.name} (${bestSubject.accuracyPct}%)</b>, 가장 보완이 필요한 과목은 <b>${weakSubject.icon} ${weakSubject.name} (${weakSubject.accuracyPct}%)</b>예요.`);
    }
    insights.push(`🧠 <b>기억 유지력:</b> 장기기억(Box 4+)에 완전 안착한 지식이 <b>${totalLongTerm}개</b>이며, 오늘 망각 직전 복습 대상(Due)이 <b>${totalDue}개</b> 있어요.`);
    if (topWeak) {
      insights.push(`🎯 <b>최우선 약점 경보:</b> 현재 전 과목 중 가장 취약한 항목은 <b>[${topWeak.subjectName}] ${escapeHtml(topWeak.label)}</b> (정답률 ${topWeak.accuracy}% · ${topWeak.wrong}회 오답)입니다.`);
    }
    insights.push(`🃏 <b>공부 vs 보상 밸런스 (최근 7일):</b> 총 <b>${rhythm.solved7}문제</b> 풀이 동안 앨범·금고를 총 <b>${formatDurationKo(rhythm.rewardSec7)}</b> 구경했어요${rhythm.solved7 > 0 ? ` (10문제당 약 <b>${formatDurationKo(rhythm.rewardSecPer10Solved)}</b>)` : ''}.`);

    return `
      <div class="space-y-5">
        <div class="p-5 rounded-2xl bg-indigo-50/70 border border-indigo-200">
          <div class="text-xs font-extrabold text-indigo-700 mb-2.5">🧬 데이터 자동 정밀 진단서</div>
          <ul class="space-y-2 text-xs sm:text-sm font-bold text-slate-700 leading-relaxed">
            ${insights.map((line) => `<li class="flex items-start gap-2"><span class="text-indigo-500 shrink-0">▸</span><span>${line}</span></li>`).join('')}
          </ul>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="p-5 rounded-2xl bg-slate-50 border border-slate-200">
            <div class="text-xs font-extrabold text-slate-600 mb-3">⏰ 시간대별 집중도 & 평균 점수</div>
            <div class="space-y-2.5">
              ${rhythm.timeSlots.map((sl) => {
                const pct = sl.avgScore !== null ? sl.avgScore : 0;
                const barCls = pct >= 85 ? 'bg-emerald-500' : pct >= 70 ? 'bg-amber-400' : 'bg-rose-400';
                return `
                  <div>
                    <div class="flex items-center justify-between text-xs font-extrabold mb-1">
                      <span class="text-slate-700">${sl.label}</span>
                      <span class="text-slate-600">
                        ${sl.sessions > 0 ? `${sl.solved}문제 · 평균 <b>${sl.avgScore !== null ? `${sl.avgScore}점` : '-'}</b>` : '기록 없음'}
                      </span>
                    </div>
                    <div class="w-full h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
                      <div class="h-full ${barCls} rounded-full transition-all" style="width:${pct}%"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="p-5 rounded-2xl bg-slate-50 border border-slate-200">
            <div class="text-xs font-extrabold text-slate-600 mb-3">📅 요일별 평균 학습량 & 정답률 (누적)</div>
            <div class="grid grid-cols-7 gap-1.5 items-end h-36 pt-2">
              ${rhythm.weekdayStats.map((w) => {
                const hPct = w.avgSolved > 0 ? Math.max(14, Math.round((w.avgSolved / maxDowAvg) * 100)) : 6;
                const barCls = w.avgSolved === 0 ? 'bg-slate-200' : (w.accPct >= 85 ? 'bg-emerald-500' : w.accPct >= 70 ? 'bg-skyNote-500' : 'bg-amber-500');
                return `
                  <div class="flex flex-col items-center justify-end h-full">
                    <div class="text-[10px] font-extrabold text-slate-600 mb-1">${w.avgSolved > 0 ? w.avgSolved : '-'}</div>
                    <div class="w-full max-w-[30px] rounded-t-lg ${barCls} transition-all" style="height:${hPct}%"
                      title="${w.label}요일 평균 ${w.avgSolved}문제 · 정답률 ${w.accPct !== null ? `${w.accPct}%` : '-'} (${w.days}일 기록)"></div>
                    <div class="text-[11px] font-extrabold mt-1.5 ${w.dow === 0 ? 'text-rose-500' : w.dow === 6 ? 'text-skyNote-600' : 'text-slate-600'}">${w.label}</div>
                    <div class="text-[9px] font-bold text-slate-400">${w.accPct !== null ? `${w.accPct}%` : ''}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="p-5 rounded-2xl bg-slate-50 border border-slate-200">
          <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
            <div class="text-xs font-extrabold text-slate-600">🟩 최근 30일 학습 꾸준함 히트맵 (출석 ${rhythm.activeDays30}/30일 · 총 ${rhythm.totalSolved30.toLocaleString()}문제 · 날짜 클릭 시 상세 로그 보기)</div>
            <div class="flex items-center gap-1 text-[10px] font-bold text-slate-400">
              <span>적음</span>
              <span class="w-3 h-3 rounded bg-slate-200 inline-block"></span>
              <span class="w-3 h-3 rounded bg-emerald-200 inline-block"></span>
              <span class="w-3 h-3 rounded bg-emerald-400 inline-block"></span>
              <span class="w-3 h-3 rounded bg-emerald-600 inline-block"></span>
              <span>많음</span>
            </div>
          </div>
          <div class="grid grid-cols-10 sm:grid-cols-15 gap-1.5">
            ${rhythm.last30.map((d) => {
              const cls = d.solved === 0
                ? 'bg-slate-200/80 text-slate-400 border-slate-300/60'
                : d.solved < 15
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : d.solved < 40
                    ? 'bg-emerald-300 text-emerald-950 border-emerald-400'
                    : d.solved < 80
                      ? 'bg-emerald-500 text-white border-emerald-600'
                      : 'bg-emerald-700 text-white border-emerald-800';
              return `
                <button type="button" onclick="selectActivityLogDate('${d.date}', true)"
                  title="${d.date} (${d.dow}) · ${d.solved}문제${d.acc !== null ? ` · 정답률 ${d.acc}%` : ''} · 앨범/금고 ${formatDurationKo(d.rewardSec)}"
                  class="p-1.5 rounded-lg border text-center cursor-pointer transition hover:scale-105 ${cls}">
                  <div class="text-[10px] font-extrabold leading-none">${d.date.slice(8)}</div>
                  <div class="text-[9px] font-bold opacity-85 mt-0.5 leading-none">${d.solved > 0 ? d.solved : '·'}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function buildDeepSubjectsTabHtml(metrics) {
    return `
      <div class="space-y-5">
        <div class="text-xs font-bold text-slate-500">
          7개 전체 학습 영역의 <b>노출률 · 완전 숙달률 · 누적 정답률 · 라이트너 기억 단계(장기/정착/취약)</b>를 해부합니다.
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          ${metrics.subjects.map((sub) => {
            const total = Math.max(1, sub.total);
            const wStrong = Math.round((sub.boxStrong / total) * 100);
            const wMid = Math.round((sub.boxMid / total) * 100);
            const wWeak = Math.round((sub.boxWeak / total) * 100);
            return `
              <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div class="flex items-center justify-between gap-2">
                  <div class="font-extrabold text-sm text-slate-800">${sub.icon} ${sub.name}</div>
                  <div class="flex items-center gap-1.5">
                    ${sub.dueCount > 0 ? `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">복습 ${sub.dueCount}</span>` : ''}
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                      sub.accuracyPct === null
                        ? 'bg-slate-200 text-slate-500'
                        : sub.accuracyPct >= 85
                          ? 'bg-emerald-100 text-emerald-700'
                          : sub.accuracyPct >= 70
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-700'
                    }">정답률 ${sub.accuracyPct !== null ? `${sub.accuracyPct}%` : '-'}</span>
                  </div>
                </div>

                <div class="grid grid-cols-3 gap-2 text-center">
                  <div class="p-2 rounded-xl bg-white border border-slate-200">
                    <div class="text-[10px] font-bold text-slate-400">노출(경험)</div>
                    <div class="text-xs font-extrabold text-slate-800">${sub.seenItems}/${sub.total} (${sub.coveragePct}%)</div>
                  </div>
                  <div class="p-2 rounded-xl bg-white border border-slate-200">
                    <div class="text-[10px] font-bold text-slate-400">완전 숙달</div>
                    <div class="text-xs font-extrabold text-emerald-700">${sub.masteredItems} (${sub.masteryPct}%)</div>
                  </div>
                  <div class="p-2 rounded-xl bg-white border border-slate-200">
                    <div class="text-[10px] font-bold text-slate-400">총 풀이</div>
                    <div class="text-xs font-extrabold text-skyNote-700">${sub.totalSeen.toLocaleString()}회</div>
                  </div>
                </div>

                <div>
                  <div class="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1">
                    <span>🟢 장기 ${sub.boxStrong} · 🟡 정착 ${sub.boxMid} · 🔴 취약 ${sub.boxWeak}</span>
                    <span>⚪ 미학습 ${sub.unseen}</span>
                  </div>
                  <div class="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden flex">
                    <div class="bg-emerald-500 h-full" style="width:${wStrong}%"></div>
                    <div class="bg-amber-400 h-full" style="width:${wMid}%"></div>
                    <div class="bg-rose-500 h-full" style="width:${wWeak}%"></div>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200">
            <div class="text-xs font-extrabold text-indigo-800 mb-2.5">🏛️ 한국사 시대별 숙달률</div>
            <div class="space-y-2">
              ${metrics.historyEras.map((e) => {
                const pct = e.total > 0 ? Math.round((e.mastered / e.total) * 100) : 0;
                const acc = e.seen > 0 ? Math.round((e.correct / e.seen) * 100) : null;
                return `
                  <div>
                    <div class="flex justify-between text-xs font-extrabold mb-0.5">
                      <span class="text-slate-700">${escapeHtml(e.label)}</span>
                      <span class="text-indigo-700">${e.mastered}/${e.total} (${pct}%)${acc !== null ? ` · 정답 ${acc}%` : ''}</span>
                    </div>
                    <div class="w-full h-2 bg-white rounded-full overflow-hidden">
                      <div class="h-full bg-indigo-500 rounded-full" style="width:${pct}%"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200">
            <div class="text-xs font-extrabold text-emerald-800 mb-2.5">🌍 세계 국기 대륙별 숙달률</div>
            <div class="space-y-2">
              ${metrics.flagContinents.map((c) => {
                const pct = c.total > 0 ? Math.round((c.mastered / c.total) * 100) : 0;
                const acc = c.seen > 0 ? Math.round((c.correct / c.seen) * 100) : null;
                return `
                  <div>
                    <div class="flex justify-between text-xs font-extrabold mb-0.5">
                      <span class="text-slate-700">${escapeHtml(c.label)}</span>
                      <span class="text-emerald-700">${c.mastered}/${c.total} (${pct}%)${acc !== null ? ` · 정답 ${acc}%` : ''}</span>
                    </div>
                    <div class="w-full h-2 bg-white rounded-full overflow-hidden">
                      <div class="h-full bg-emerald-500 rounded-full" style="width:${pct}%"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function buildDeepGugudanHeatmapTabHtml() {
    const ps = (typeof state === 'object' && state?.gugudanStats?.pairStats) ? state.gugudanStats.pairStats : {};
    const dans = [2, 3, 4, 5, 6, 7, 8, 9];

    const danSummaries = dans.map((a) => {
      let seen = 0, correct = 0, msWeighted = 0;
      dans.forEach((b) => {
        const st = ps[`${a}x${b}`];
        if (!st || !(st.seen > 0)) return;
        seen += st.seen;
        correct += st.correct || 0;
        msWeighted += (st.avgMs || 0) * st.seen;
      });
      return {
        dan: a,
        seen,
        acc: seen > 0 ? Math.round((correct / seen) * 100) : null,
        avgSec: seen > 0 ? (msWeighted / seen / 1000).toFixed(2) : null,
      };
    });

    const allPairs = Object.values(ps).filter((p) => p && p.seen > 0);
    const slowestTop5 = [...allPairs].sort((a, b) => (b.avgMs || 0) - (a.avgMs || 0)).slice(0, 5);
    const lowestAccTop5 = [...allPairs]
      .filter((p) => (p.correct || 0) < p.seen)
      .sort((a, b) => ((a.correct || 0) / a.seen) - ((b.correct || 0) / b.seen) || b.seen - a.seen)
      .slice(0, 5);

    return `
      <div class="space-y-5">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <div class="text-xs font-bold text-slate-500">
            2×2부터 9×9까지 <b>64개 전체 곱셈 조합</b>의 정답률과 평균 반응 속도(초)를 2D 히트맵으로 분석합니다.
          </div>
          <div class="flex items-center gap-2 text-[10px] font-extrabold">
            <span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">🟢 빠름·정확</span>
            <span class="px-2 py-0.5 rounded bg-skyNote-100 text-skyNote-800">🔵 양호</span>
            <span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800">🟡 느림·주의</span>
            <span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800">🔴 취약</span>
          </div>
        </div>

        <div class="overflow-x-auto">
          <div class="min-w-[520px] grid grid-cols-9 gap-1.5 text-center">
            <div class="p-2 rounded-xl bg-slate-200 text-xs font-extrabold text-slate-700">×</div>
            ${dans.map((b) => `<div class="p-2 rounded-xl bg-slate-100 text-xs font-extrabold text-slate-700">${b}</div>`).join('')}

            ${dans.map((a) => `
              <div class="p-2 rounded-xl bg-slate-100 text-xs font-extrabold text-slate-700 flex items-center justify-center">${a}단</div>
              ${dans.map((b) => {
                const st = ps[`${a}x${b}`];
                if (!st || !(st.seen > 0)) {
                  return `<div class="p-1.5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-[10px] font-bold text-slate-300 flex flex-col justify-center">${a}×${b}<br/>-</div>`;
                }
                const acc = Math.round(((st.correct || 0) / st.seen) * 100);
                const sec = ((st.avgMs || 0) / 1000).toFixed(1);
                let cellCls = 'bg-rose-100 border-rose-300 text-rose-900';
                if (acc >= 90 && st.avgMs <= 2500) cellCls = 'bg-emerald-100 border-emerald-300 text-emerald-900';
                else if (acc >= 80 && st.avgMs <= 3400) cellCls = 'bg-skyNote-100 border-skyNote-300 text-skyNote-900';
                else if (acc >= 65) cellCls = 'bg-amber-100 border-amber-300 text-amber-900';

                return `
                  <div title="${a} × ${b} = ${a * b} · ${st.correct}/${st.seen}정답 (${acc}%) · 평균 ${sec}초"
                    class="p-1.5 rounded-xl border ${cellCls} flex flex-col justify-center leading-tight">
                    <div class="text-[11px] font-extrabold">${sec}s</div>
                    <div class="text-[9px] font-bold opacity-85">${acc}% (${st.seen})</div>
                  </div>
                `;
              }).join('')}
            `).join('')}
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div class="text-xs font-extrabold text-slate-700 mb-2">📊 단별 평균 속도 & 정답률</div>
            <div class="grid grid-cols-4 gap-1.5 text-center">
              ${danSummaries.map((d) => `
                <div class="p-2 rounded-xl bg-white border border-slate-200">
                  <div class="text-xs font-extrabold text-slate-800">${d.dan}단</div>
                  <div class="text-[11px] font-extrabold ${d.avgSec && Number(d.avgSec) >= 3.2 ? 'text-rose-600' : 'text-skyNote-700'}">${d.avgSec ? `${d.avgSec}s` : '-'}</div>
                  <div class="text-[10px] font-bold text-slate-400">${d.acc !== null ? `${d.acc}%` : '-'}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
            <div class="text-xs font-extrabold text-amber-800 mb-2">🐢 반응 속도 느린 TOP 5</div>
            ${slowestTop5.length === 0 ? '<div class="text-xs font-bold text-slate-400 py-4 text-center">기록 없음</div>' : `
              <div class="space-y-1.5">
                ${slowestTop5.map((p, i) => `
                  <div class="flex items-center justify-between text-xs font-extrabold px-2.5 py-1.5 rounded-lg bg-white border border-amber-200">
                    <span>#${i + 1} ${p.a} × ${p.b} = ${p.a * p.b}</span>
                    <span class="text-amber-700">${((p.avgMs || 0) / 1000).toFixed(2)}초</span>
                  </div>
                `).join('')}
              </div>
            `}
          </div>

          <div class="p-4 rounded-2xl bg-rose-50/70 border border-rose-200">
            <div class="text-xs font-extrabold text-rose-800 mb-2">❌ 오답률 높은 TOP 5</div>
            ${lowestAccTop5.length === 0 ? '<div class="text-xs font-bold text-slate-400 py-4 text-center">틀린 곱셈이 없어요! 🎉</div>' : `
              <div class="space-y-1.5">
                ${lowestAccTop5.map((p, i) => {
                  const acc = Math.round(((p.correct || 0) / p.seen) * 100);
                  return `
                    <div class="flex items-center justify-between text-xs font-extrabold px-2.5 py-1.5 rounded-lg bg-white border border-rose-200">
                      <span>#${i + 1} ${p.a} × ${p.b} = ${p.a * p.b}</span>
                      <span class="text-rose-700">${acc}% (${p.correct}/${p.seen})</span>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function buildDeepWeaknessTabHtml(metrics) {
    const filterKeys = [
      { key: 'ALL', label: '전체' },
      { key: 'hanja', label: '✏️ 한자' },
      { key: 'idiom', label: '🏮 성어' },
      { key: 'english', label: '🔤 영어' },
      { key: 'korean', label: '🇰🇷 국어' },
      { key: 'gugudan', label: '✖️ 구구단' },
      { key: 'history', label: '🏛️ 한국사' },
      { key: 'flags', label: '🌍 국기' },
    ];

    const filtered = (deepWeaknessFilter === 'ALL'
      ? metrics.allWeaknesses
      : metrics.allWeaknesses.filter((w) => w.subjectKey === deepWeaknessFilter)
    ).slice(0, 20);

    const wrongNotes = (typeof state === 'object' && Array.isArray(state?.wrongNotes)) ? state.wrongNotes : [];
    const unrev = wrongNotes.filter((w) => !w.reviewed);
    const wrongBySub = new Map();
    unrev.forEach((w) => {
      const k = w.subject || w.type || '기타';
      wrongBySub.set(k, (wrongBySub.get(k) || 0) + 1);
    });

    return `
      <div class="space-y-5">
        <div class="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 flex items-center justify-between flex-wrap gap-3">
          <div>
            <div class="text-xs font-extrabold text-rose-800">📝 오답노트 병목 현황</div>
            <div class="text-sm font-extrabold text-slate-800 mt-0.5">
              미복습 <b>${unrev.length}개</b> / 전체 오답 기록 <b>${wrongNotes.length}개</b>
              ${wrongBySub.size > 0 ? ` · ${Array.from(wrongBySub.entries()).map(([k, v]) => `${escapeHtml(k)} ${v}`).join(', ')}` : ''}
            </div>
          </div>
          <button type="button" onclick="switchTab('wrong')"
            class="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold cursor-pointer">
            오답노트 바로가기 →
          </button>
        </div>

        <div class="flex flex-wrap gap-1.5">
          ${filterKeys.map((f) => `
            <button type="button" onclick="setDeepWeaknessFilter('${f.key}')"
              class="px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                deepWeaknessFilter === f.key
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }">${f.label}</button>
          `).join('')}
        </div>

        ${filtered.length === 0 ? `
          <div class="p-8 rounded-2xl bg-emerald-50/60 border border-dashed border-emerald-300 text-center text-sm font-extrabold text-emerald-700">
            🎉 선택한 영역에 두드러진 오답·약점 항목이 아직 없어요!
          </div>
        ` : `
          <div class="space-y-2 max-h-96 overflow-y-auto pr-1">
            ${filtered.map((item, idx) => `
              <div class="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 flex-wrap">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-7 h-7 rounded-lg bg-rose-100 text-rose-700 text-xs font-extrabold flex items-center justify-center shrink-0">#${idx + 1}</span>
                  <span class="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-extrabold text-slate-600 shrink-0">${item.subjectIcon} ${item.subjectName}</span>
                  <span class="text-sm font-extrabold text-slate-800 truncate">${escapeHtml(item.label)}</span>
                </div>
                <div class="flex items-center gap-2 shrink-0 text-xs font-extrabold">
                  <span class="text-rose-600">오답 ${item.wrong}회</span>
                  <span class="px-2.5 py-0.5 rounded-full ${item.accuracy < 50 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}">
                    정답률 ${item.accuracy}% (${item.correct}/${item.seen})
                  </span>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  }

  function buildDeepExamsTabHtml() {
    const ex = typeof state === 'object' && state?.dailyExam ? state.dailyExam : { history: [], mockHistory: [], passScore: 80 };
    const dailyHist = Array.isArray(ex.history) ? ex.history : [];
    const mockHist = Array.isArray(ex.mockHistory) ? ex.mockHistory : [];

    function aggregateBreakdown(records) {
      const map = new Map();
      records.forEach((rec) => {
        (rec?.analysis?.breakdown || []).forEach((b) => {
          if (!map.has(b.category)) map.set(b.category, { category: b.category, total: 0, correct: 0 });
          const cur = map.get(b.category);
          cur.total += Number(b.total) || 0;
          cur.correct += Number(b.correct) || 0;
        });
      });
      return Array.from(map.values())
        .map((c) => ({ ...c, acc: c.total > 0 ? Math.round((c.correct / c.total) * 100) : 0 }))
        .sort((a, b) => a.acc - b.acc);
    }

    const dailyCats = aggregateBreakdown(dailyHist);
    const mockCats = aggregateBreakdown(mockHist);
    const recentDaily = [...dailyHist].slice(0, 10).reverse();

    return `
      <div class="space-y-5">
        <div class="p-5 rounded-2xl bg-slate-50 border border-slate-200">
          <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
            <div class="text-xs font-extrabold text-slate-700">📈 데일리 시험 최근 점수 추이 (최근 ${recentDaily.length}회 · 기준 ${ex.passScore || 80}점)</div>
            <button type="button" onclick="switchTab('dailyExamBoard')" class="text-xs font-extrabold text-skyNote-600 underline cursor-pointer">데일리 시험 바로가기 →</button>
          </div>
          ${recentDaily.length === 0 ? `
            <div class="py-6 text-center text-xs font-bold text-slate-400">아직 데일리 시험 응시 기록이 없어요.</div>
          ` : `
            <div class="grid grid-cols-${Math.min(10, Math.max(4, recentDaily.length))} gap-2 items-end h-36 pt-3">
              ${recentDaily.map((h) => {
                const sc = Math.min(100, Math.max(0, Number(h.score) || 0));
                const passed = sc >= (h.passScore || 80);
                return `
                  <div class="flex flex-col items-center justify-end h-full">
                    <div class="text-[11px] font-extrabold ${passed ? 'text-emerald-700' : 'text-rose-600'} mb-1">${sc}점</div>
                    <div class="w-full max-w-[34px] rounded-t-xl ${passed ? 'bg-emerald-500' : 'bg-rose-400'} transition-all" style="height:${Math.max(12, sc)}%"></div>
                    <div class="text-[10px] font-bold text-slate-500 mt-1">${String(h.date || '').slice(5)}</div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="p-4 rounded-2xl bg-skyNote-50/70 border border-skyNote-200">
            <div class="text-xs font-extrabold text-skyNote-800 mb-2.5">📝 데일리 시험 영역별 누적 정답률 (취약 순)</div>
            ${dailyCats.length === 0 ? '<div class="text-xs font-bold text-slate-400 py-4 text-center">누적 분석 데이터 없음</div>' : `
              <div class="space-y-2">
                ${dailyCats.map((c) => `
                  <div>
                    <div class="flex justify-between text-xs font-extrabold mb-0.5">
                      <span class="text-slate-700">${escapeHtml(c.category)}</span>
                      <span class="${c.acc >= 80 ? 'text-emerald-700' : 'text-rose-600'}">${c.correct}/${c.total} (${c.acc}%)</span>
                    </div>
                    <div class="w-full h-2 bg-white rounded-full overflow-hidden">
                      <div class="h-full ${c.acc >= 80 ? 'bg-emerald-500' : c.acc >= 65 ? 'bg-amber-400' : 'bg-rose-500'} rounded-full" style="width:${c.acc}%"></div>
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>

          <div class="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200">
            <div class="text-xs font-extrabold text-indigo-800 mb-2.5">📄 한자 5급 모의고사 유형별 누적 정답률 (취약 순)</div>
            ${mockCats.length === 0 ? '<div class="text-xs font-bold text-slate-400 py-4 text-center">모의고사 분석 데이터 없음</div>' : `
              <div class="space-y-2">
                ${mockCats.map((c) => `
                  <div>
                    <div class="flex justify-between text-xs font-extrabold mb-0.5">
                      <span class="text-slate-700">${escapeHtml(c.category)}</span>
                      <span class="${c.acc >= 80 ? 'text-emerald-700' : 'text-rose-600'}">${c.correct}/${c.total} (${c.acc}%)</span>
                    </div>
                    <div class="w-full h-2 bg-white rounded-full overflow-hidden">
                      <div class="h-full ${c.acc >= 80 ? 'bg-emerald-500' : c.acc >= 65 ? 'bg-amber-400' : 'bg-rose-500'} rounded-full" style="width:${c.acc}%"></div>
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function buildDeepAnalyticsLabHtml() {
    const metrics = collectDeepSubjectMetrics();
    const rhythm = analyzeTimeAndRhythm();
    const tabs = [
      { key: 'overview', label: '🧬 종합 진단·골든타임' },
      { key: 'subjects', label: '📊 7과목·기억단계' },
      { key: 'gugudan', label: '✖️ 구구단 8×8 히트맵' },
      { key: 'weakness', label: '🎯 전 과목 약점 TOP 20' },
      { key: 'exams', label: '📝 시험·모의고사 추이' },
    ];

    let bodyHtml = '';
    if (deepAnalyticsTab === 'subjects') bodyHtml = buildDeepSubjectsTabHtml(metrics);
    else if (deepAnalyticsTab === 'gugudan') bodyHtml = buildDeepGugudanHeatmapTabHtml();
    else if (deepAnalyticsTab === 'weakness') bodyHtml = buildDeepWeaknessTabHtml(metrics);
    else if (deepAnalyticsTab === 'exams') bodyHtml = buildDeepExamsTabHtml();
    else bodyHtml = buildDeepOverviewTabHtml(metrics, rhythm);

    return `
      <div id="deep-analytics-lab-box" class="bg-white rounded-3xl border-2 border-indigo-200 p-6 sm:p-7 shadow-sm">
        <div class="flex items-start justify-between flex-wrap gap-3 mb-4">
          <div>
            <h3 class="text-xl sm:text-2xl font-extrabold text-slate-800">🔬 심층 학습 분석실</h3>
            <p class="text-xs font-bold text-slate-500 mt-0.5">시간대 패턴 · 라이트너 기억 단계 · 구구단 64조합 속도 · 약점 TOP 20 · 시험 추이를 정밀 해부합니다.</p>
          </div>
        </div>

        <div class="flex flex-wrap gap-1.5 mb-5 pb-3 border-b border-slate-200">
          ${tabs.map((t) => `
            <button type="button" onclick="setDeepAnalyticsTab('${t.key}')"
              class="px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                deepAnalyticsTab === t.key
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }">${t.label}</button>
          `).join('')}
        </div>

        ${bodyHtml}
      </div>
    `;
  }

  function refreshDeepAnalyticsLabInPlace() {
    const existing = document.getElementById('deep-analytics-lab-box');
    if (!existing || !existing.parentNode) return;
    const holder = document.createElement('div');
    holder.innerHTML = buildDeepAnalyticsLabHtml();
    if (holder.firstElementChild) {
      existing.parentNode.replaceChild(holder.firstElementChild, existing);
    }
  }

  window.setDeepAnalyticsTab = function (tabKey) {
    deepAnalyticsTab = tabKey;
    refreshDeepAnalyticsLabInPlace();
  };

  window.setDeepWeaknessFilter = function (subKey) {
    deepWeaknessFilter = subKey;
    refreshDeepAnalyticsLabInPlace();
  };

  // ---------------------------------------------------------------------------
  // 4. 기존 함수 후킹 (충돌 0%)
  // ---------------------------------------------------------------------------
  function hookLifecycle() {
    if (typeof window.markSectionCompleted === 'function' && !window.markSectionCompleted._roundLimitHooked) {
      const origMark = window.markSectionCompleted;
      window.markSectionCompleted = function () {
        const prevRounds = typeof state === 'object' && state ? (Number(state.cycleRounds) || 0) : 0;
        const res = origMark.apply(this, arguments);
        const nextRounds = typeof state === 'object' && state ? (Number(state.cycleRounds) || 0) : 0;
        if (nextRounds > prevRounds) {
          const drl = ensureDailyRoundLimitState();
          drl.completed += (nextRounds - prevRounds);
          drl.updatedAt = Date.now();
          if (typeof saveState === 'function') saveState();
          if (drl.completed >= getTodayMaxRounds() && typeof showToast === 'function') {
            showToast(`🌙 대단해요! 오늘 5과목 ${drl.completed}라운드를 모두 완주했어요! 오늘은 오답노트·데일리만 가능해요.`, 'amber');
          }
        }
        return res;
      };
      window.markSectionCompleted._roundLimitHooked = true;
    }

    if (typeof window.nextGugudanQuestion === 'function' && !window.nextGugudanQuestion._roundLimitHooked) {
      const origNextGugu = window.nextGugudanQuestion;
      window.nextGugudanQuestion = function () {
        if (isDailyRoundLimitReached()) {
          flushGugudanSessionIfEnded();
          if (typeof window.exitGugudanSession === 'function') window.exitGugudanSession();
          return;
        }
        return origNextGugu.apply(this, arguments);
      };
      window.nextGugudanQuestion._roundLimitHooked = true;
    }

    [
      'startPracticeSession',
      'startIdiomSession',
      'startEnglishSession',
      'startSpellBuilderSession',
      'startKoreanSession',
      'startKoreanMultiSession',
      'startGugudanSession',
      'startHistorySession',
      'startFlagStudyThenQuiz',
      'startFlagDirectQuiz',
      'startVirtualMockExam',
    ].forEach((fnName) => {
      if (typeof window[fnName] === 'function' && !window[fnName]._roundLimitGuarded) {
        const origFn = window[fnName];
        window[fnName] = function () {
          if (isDailyRoundLimitReached()) {
            if (typeof showToast === 'function') {
              showToast('🌙 오늘 5과목 라운드 한도에 도달했어요! 오답노트나 데일리 미션을 이용해 주세요.', 'amber');
            }
            if (typeof renderStage === 'function') renderStage();
            return;
          }
          return origFn.apply(this, arguments);
        };
        window[fnName]._roundLimitGuarded = true;
      }
    });

    if (typeof window.updateSidebarUI === 'function' && !window.updateSidebarUI._roundLimitHooked) {
      const origSidebar = window.updateSidebarUI;
      window.updateSidebarUI = function () {
        const res = origSidebar.apply(this, arguments);
        updateSidebarDailyRoundBadge();
        return res;
      };
      window.updateSidebarUI._roundLimitHooked = true;
    }

    if (typeof window.completeCurrentQuizSession === 'function' && !window.completeCurrentQuizSession._actLogHooked) {
      const origComplete = window.completeCurrentQuizSession;
      window.completeCurrentQuizSession = function () {
        const s = typeof quizSession !== 'undefined' ? quizSession : null;
        const alreadyLogged = Boolean(s && s._actLogRecorded);
        const res = origComplete.apply(this, arguments);

        if (s && s.completed && !alreadyLogged) {
          s._actLogRecorded = true;
          const total = (s.questions || []).filter((q) => !q.isDelayedRetry).length || (s.questions || []).length || 1;
          const correct = s.firstTryCorrectCount || 0;
          const score = Math.min(100, Math.round((correct / total) * 100));
          const meta = inferEventMeta(s);

          recordActivityEvent({
            icon: meta.icon,
            subject: meta.subject,
            title: s.title || meta.subject,
            solved: total,
            correct,
            score,
          });
        }
        return res;
      };
      window.completeCurrentQuizSession._actLogHooked = true;
    }

    if (typeof window.exitGugudanSession === 'function' && !window.exitGugudanSession._actLogHooked) {
      const origExitGugu = window.exitGugudanSession;
      window.exitGugudanSession = function () {
        flushGugudanSessionIfEnded();
        return origExitGugu.apply(this, arguments);
      };
      window.exitGugudanSession._actLogHooked = true;
    }

    if (typeof window.switchTab === 'function' && !window.switchTab._actLogHooked) {
      const origSwitchTab = window.switchTab;
      window.switchTab = function () {
        flushGugudanSessionIfEnded();
        const res = origSwitchTab.apply(this, arguments);
        syncAlbumTrackingState();
        syncVaultTrackingState();
        return res;
      };
      window.switchTab._actLogHooked = true;
    }

    if (typeof window.renderStage === 'function' && !window.renderStage._actLogHooked) {
      const origRender = window.renderStage;
      window.renderStage = function () {
        const curTabName = typeof currentTab !== 'undefined' ? currentTab : '';
        const hasAllowedQuiz =
          typeof quizSession !== 'undefined' &&
          quizSession &&
          (quizSession.completed ||
            String(quizSession.mode || '').startsWith('daily') ||
            quizSession.mode === 'wrong' ||
            quizSession.mode === 'dailyReview');

        if (!hasAllowedQuiz && ROUND_LOCKED_TABS.has(curTabName) && isDailyRoundLimitReached()) {
          const root = document.getElementById('main-stage');
          if (root) {
            if (typeof stopGugudanTimer === 'function') stopGugudanTimer();
            if (typeof gugudanSession !== 'undefined') gugudanSession = null;
            if (typeof spellBuilderSession !== 'undefined') spellBuilderSession = null;
            if (typeof flagStudySession !== 'undefined') flagStudySession = null;
            if (typeof updateSidebarUI === 'function') updateSidebarUI();
            renderDailyRoundLimitLockView(root);
            syncAlbumTrackingState();
            syncVaultTrackingState();
            return;
          }
        }

        const res = origRender.apply(this, arguments);
        checkSpellBuilderCompletionLog();
        syncAlbumTrackingState();
        syncVaultTrackingState();

        // 학습 현황(dashboard) 화면을 중복 없는 통합 뷰(상단 요약 제어 바 + 활동/체류 로그 + 심층 학습 분석실)로 구성
        if (typeof currentTab !== 'undefined' && currentTab === 'dashboard' && !(typeof quizSession !== 'undefined' && quizSession)) {
          const root = document.getElementById('main-stage');
          if (root) {
            root.innerHTML = `
              <section class="space-y-6 max-w-5xl mx-auto">
                ${buildDashboardTopControlBarHtml()}
                ${buildActivityLogSectionHtml()}
                ${buildDeepAnalyticsLabHtml()}
              </section>
            `;
          }
        }
        return res;
      };
      window.renderStage._actLogHooked = true;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      stopAlbumLiveTick();
      stopVaultLiveTick();
      flushAlbumTimerSession();
      flushVaultTimerSession();
      flushGugudanSessionIfEnded();
    } else {
      syncAlbumTrackingState();
      syncVaultTrackingState();
    }
  });

  window.addEventListener('pagehide', () => {
    stopAlbumLiveTick();
    stopVaultLiveTick();
    flushAlbumTimerSession();
    flushVaultTimerSession();
    flushGugudanSessionIfEnded();
  });

  window.addEventListener('load', () => {
    ensureAlbumLimitState();
    ensureDailyRoundLimitState();
    hookLifecycle();
    updateSidebarDailyRoundBadge();
    syncAlbumTrackingState();
    syncVaultTrackingState();
  });
})();