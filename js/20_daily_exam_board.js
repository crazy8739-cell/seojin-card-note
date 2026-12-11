// 20. 날짜 선택 데일리 시험(20문항 · 3:2:2:2:2 비율) · 부모님 시험 응시권 · 50칸 칭찬스티커 보드 · 모의고사 정밀 분석 플러그인
// - 기존 js/14_views_quiz.js 및 js/16_views_hanja_exam.js(좌측 5급 모의고사 · 우측 250자 점검)를 그대로 유지하며 안전하게 동작합니다.
// - 데일리 시험과 칭찬스티커 보드는 각각 독립 화면(dailyExamBoard / stickerBoard)으로 분리되어 있습니다.
// - 스티커별 코멘트(사유) 기록, 귀여운 스티커 아이콘, 시험 외 칭찬 스티커 부여 기능이 모두 state에 저장되어 클라우드 동기화됩니다.
(function initDailyExamBoardModule() {
  const EXAM_TOTAL_QUESTIONS = 20;
  const MAX_STAMPS = 50;

  // 신문 3 : 사고력 수학 2 : 역사 2 : 신문 한자어 2 : 세계 탐험 2 (20문항 배분: 6, 4, 4, 3, 3)
  const MODULE_WEIGHTS = [
    { key: 'news',    label: '📰 오늘의 신문', weight: 3, targetCount: 6, subject: 'korean' },
    { key: 'math',    label: '🧮 사고력 수학', weight: 2, targetCount: 4, subject: 'math' },
    { key: 'history', label: '🏛️ 오늘의 역사', weight: 2, targetCount: 4, subject: 'history' },
    { key: 'hanja',   label: '🏮 신문 한자어', weight: 2, targetCount: 3, subject: 'hanja' },
    { key: 'world',   label: '🌍 세계 탐험',   weight: 2, targetCount: 3, subject: 'social' },
  ];

  // 귀여운 칭찬스티커 아이콘 팔레트
  const CUTE_STICKERS = ['🐣', '🐥', '🐻', '🐰', '🦊', '🦄', '🌈', '🍓', '🍭', '👑'];

  // 보드 하단 성적표 탭 상태 ('daily' | 'mock')
  let boardHistoryTab = 'daily';
  const SEEN_GIFTS_STORAGE_KEY = 'seojin_seen_parent_gifts_v1';

  // ---------------------------------------------------------------------------
  // 1. 상태 초기화 및 안전한 관리자 인증 헬퍼
  // ---------------------------------------------------------------------------
  function ensureExamBoardState() {
    const defaultObj = {
      passScore: 80,
      passScoreUpdatedAt: 0,
      stamps: 0,
      stampsUpdatedAt: 0,
      lastStickerAction: '',
      stickerLogs: [], // [{ num, icon, comment, source, date, updatedAt }]
      tickets: 0,
      ticketsUpdatedAt: 0,
      lastParentGift: null, // { id, type: 'sticker' | 'ticket', num, icon, comment, tickets, date, at }
      totalAttempts: 0,
      lastScore: null,
      lastDate: null,
      history: [],
      mockHistory: [],
      rangeStart: '',
      rangeEnd: '',
    };

    if (typeof state !== 'object' || !state) return defaultObj;
    if (!state.dailyExam || typeof state.dailyExam !== 'object') {
      state.dailyExam = { ...defaultObj };
    }
    const ex = state.dailyExam;
    if (typeof ex.passScore !== 'number' || ex.passScore < 50 || ex.passScore > 100) ex.passScore = 80;
    if (typeof ex.passScoreUpdatedAt !== 'number') ex.passScoreUpdatedAt = 0;
    if (typeof ex.stamps !== 'number' || ex.stamps < 0) ex.stamps = 0;
    if (ex.stamps > MAX_STAMPS) ex.stamps = MAX_STAMPS;
    if (typeof ex.stampsUpdatedAt !== 'number') ex.stampsUpdatedAt = 0;
    if (typeof ex.lastStickerAction !== 'string') ex.lastStickerAction = '';
    if (!Array.isArray(ex.stickerLogs)) ex.stickerLogs = [];
    if (typeof ex.tickets !== 'number' || ex.tickets < 0) ex.tickets = 0;
    if (typeof ex.ticketsUpdatedAt !== 'number') ex.ticketsUpdatedAt = 0;
    if (typeof ex.totalAttempts !== 'number') ex.totalAttempts = 0;
    if (!Array.isArray(ex.history)) ex.history = [];
    if (!Array.isArray(ex.mockHistory)) ex.mockHistory = [];
    return ex;
  }

  window.ensureDailyExamState = ensureExamBoardState;

  function getTodayStrSafe() {
    return typeof getTodayKey === 'function' ? getTodayKey() : new Date().toISOString().slice(0, 10);
  }

  function getSeenGiftIds() {
    try {
      const parsed = JSON.parse(localStorage.getItem(SEEN_GIFTS_STORAGE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function markGiftSeenLocally(giftId) {
    if (!giftId) return;
    try {
      const list = getSeenGiftIds();
      if (!list.includes(giftId)) {
        list.push(giftId);
        localStorage.setItem(SEEN_GIFTS_STORAGE_KEY, JSON.stringify(list.slice(-30)));
      }
    } catch {}
  }

  function addStickerEntry(comment, source = '칭찬 보너스') {
    const ex = ensureExamBoardState();
    if (ex.stamps >= MAX_STAMPS) return false;
    const nextNum = ex.stamps + 1;
    const icon = nextNum % 10 === 0 ? '👑' : CUTE_STICKERS[(nextNum - 1) % CUTE_STICKERS.length];
    const cleanComment = String(comment || '').trim() || (source === '시험 달성' ? `${ex.passScore}점 이상 시험 통과 칭찬!` : '오늘도 열심히 공부한 칭찬 스티커!');
    const nowTs = Date.now();

    ex.stamps = nextNum;
    ex.stampsUpdatedAt = nowTs;
    ex.lastStickerAction = 'add';
    // 기존 동일 번호 기록 제거 후 최신 기록 반영
    ex.stickerLogs = ex.stickerLogs.filter((item) => item.num !== nextNum);
    ex.stickerLogs.push({
      num: nextNum,
      icon,
      comment: cleanComment,
      source,
      date: getTodayStrSafe(),
      updatedAt: nowTs,
    });
    ex.stickerLogs.sort((a, b) => a.num - b.num);
    return true;
  }

  function removeLastStickerEntry() {
    const ex = ensureExamBoardState();
    if (ex.stamps <= 0) return false;
    const removedNum = ex.stamps;
    ex.stamps = removedNum - 1;
    ex.stampsUpdatedAt = Date.now();
    ex.lastStickerAction = 'remove';
    ex.stickerLogs = ex.stickerLogs.filter((item) => item.num !== removedNum);
    return true;
  }

  function getStickerLogByNum(num) {
    const ex = ensureExamBoardState();
    const found = ex.stickerLogs.find((item) => item.num === num);
    if (found) return found;
    if (ex.stamps >= num) {
      return {
        num,
        icon: num % 10 === 0 ? '👑' : CUTE_STICKERS[(num - 1) % CUTE_STICKERS.length],
        comment: '칭찬 스티커 획득!',
        source: '칭찬 스티커',
        date: '',
      };
    }
    return null;
  }

  function requestAdminAuth({ title, subtitle, confirmLabel, onSuccess }) {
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

  function escapeHtmlSafe(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------------------------------------------------------------------------
  // 2. 날짜 범위 선택 및 3:2:2:2:2 비율 20문항 출제 엔진
  // ---------------------------------------------------------------------------
  function getAvailableDailyDatesSorted() {
    const today = getTodayStrSafe();
    const archiveMap = typeof getDailyArchiveMap === 'function' ? getDailyArchiveMap() : {};
    const dates = Object.keys(archiveMap)
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today)
      .sort();
    if (!dates.includes(today)) dates.push(today);
    return dates;
  }

  function getSelectedDateRange() {
    const ex = ensureExamBoardState();
    const dates = getAvailableDailyDatesSorted();
    const minDate = dates[0] || getTodayStrSafe();
    const maxDate = dates[dates.length - 1] || minDate;

    let start = ex.rangeStart && /^\d{4}-\d{2}-\d{2}$/.test(ex.rangeStart) ? ex.rangeStart : minDate;
    let end = ex.rangeEnd && /^\d{4}-\d{2}-\d{2}$/.test(ex.rangeEnd) ? ex.rangeEnd : maxDate;
    if (start > end) {
      const tmp = start;
      start = end;
      end = tmp;
    }
    return { start, end, minDate, maxDate, allDates: dates };
  }

  window.setDailyExamDateRange = function (start, end) {
    const ex = ensureExamBoardState();
    if (start) ex.rangeStart = start;
    if (end) ex.rangeEnd = end;
    if (typeof saveState === 'function') saveState();
    if (typeof renderStage === 'function') renderStage();
  };

  window.applyDailyExamQuickRange = function (mode) {
    const { minDate, maxDate, allDates } = getSelectedDateRange();
    if (mode === 'ALL') {
      window.setDailyExamDateRange(minDate, maxDate);
      return;
    }
    if (mode === 'TODAY') {
      window.setDailyExamDateRange(maxDate, maxDate);
      return;
    }
    const n = Number(mode) || 7;
    const sliceStart = allDates[Math.max(0, allDates.length - n)] || minDate;
    window.setDailyExamDateRange(sliceStart, maxDate);
  };

  function collectDailyQuestionsByRange(startDate, endDate) {
    const archiveMap = typeof getDailyArchiveMap === 'function' ? getDailyArchiveMap() : {};
    const dates = getAvailableDailyDatesSorted().filter((d) => d >= startDate && d <= endDate);
    const buckets = { news: [], math: [], history: [], hanja: [], world: [] };

    dates.forEach((dKey) => {
      const raw = archiveMap[dKey] || (typeof getTodayAllDailyData === 'function' ? getTodayAllDailyData(true, dKey) : null);
      if (!raw) return;

      const modSources = {
        news: raw.news || (Array.isArray(raw.questions) ? raw : null),
        math: raw.math || raw.extras?.math,
        history: raw.history || raw.extras?.history,
        hanja: raw.hanja || raw.extras?.hanja,
        world: raw.world || raw.extras?.world,
      };

      MODULE_WEIGHTS.forEach((meta) => {
        const mod = modSources[meta.key];
        if (!mod || !Array.isArray(mod.questions)) return;
        const hasPassage = Boolean(mod.passage);

        mod.questions.forEach((q, idx) => {
          if (!Array.isArray(q.choices) || q.choices.length < 2) return;
          const mixed = typeof shuffleChoices === 'function'
            ? shuffleChoices(q.choices, q.answer)
            : { choices: [...q.choices], answer: q.answer };

          buckets[meta.key].push({
            ...q,
            id: `exam_${meta.key}_${dKey}_${idx}`,
            dailyKey: `daily_${meta.key}_${dKey}_${idx}`,
            dailyModule: meta.key,
            examCategoryLabel: meta.label,
            subject: meta.subject,
            passage: hasPassage ? mod.passage : (q.passage || null),
            subBox: hasPassage ? mod.passage : (q.subBox || null),
            choices: mixed.choices,
            answer: mixed.answer,
            type: `${meta.label} · ${dKey}`,
          });
        });
      });
    });

    return { buckets, matchedDates: dates };
  }

  function buildRatio20Questions(startDate, endDate) {
    const { buckets, matchedDates } = collectDailyQuestionsByRange(startDate, endDate);
    const picked = [];
    const usedIds = new Set();

    MODULE_WEIGHTS.forEach((meta) => {
      const shuffled = typeof shuffle === 'function' ? shuffle(buckets[meta.key]) : [...buckets[meta.key]];
      shuffled.slice(0, meta.targetCount).forEach((q) => {
        picked.push(q);
        usedIds.add(q.id);
      });
    });

    if (picked.length < EXAM_TOTAL_QUESTIONS) {
      const remainderPool = [];
      MODULE_WEIGHTS.forEach((meta) => {
        buckets[meta.key].forEach((q) => {
          if (!usedIds.has(q.id)) remainderPool.push(q);
        });
      });
      (typeof shuffle === 'function' ? shuffle(remainderPool) : remainderPool)
        .slice(0, EXAM_TOTAL_QUESTIONS - picked.length)
        .forEach((q) => {
          picked.push(q);
          usedIds.add(q.id);
        });
    }

    if (picked.length > 0 && picked.length < EXAM_TOTAL_QUESTIONS) {
      const allPool = MODULE_WEIGHTS.flatMap((m) => buckets[m.key]);
      while (picked.length < EXAM_TOTAL_QUESTIONS) {
        const randQ = allPool[Math.floor(Math.random() * allPool.length)];
        const mixed = typeof shuffleChoices === 'function'
          ? shuffleChoices(randQ.choices, randQ.answer)
          : { choices: [...randQ.choices], answer: randQ.answer };
        picked.push({
          ...randQ,
          id: `${randQ.id}_dup_${picked.length}`,
          choices: mixed.choices,
          answer: mixed.answer,
        });
      }
    }

    return {
      questions: typeof shuffle === 'function' ? shuffle(picked) : picked,
      matchedDates,
      buckets,
    };
  }

  // ---------------------------------------------------------------------------
  // 3. 부모님 시험 응시권 관리 & 시험 시작 게이트
  // ---------------------------------------------------------------------------
  window.grantExamTicketWithAdminPw = function (delta = 1) {
    requestAdminAuth({
      title: delta > 0 ? '🎟️ 시험 응시권 열어주기' : '🎟️ 시험 응시권 회수하기',
      subtitle: delta > 0
        ? '비밀번호를 입력하면 서진이가 20문항 데일리 시험을 1회 볼 수 있도록 응시권이 열립니다.'
        : '열려 있는 시험 응시권을 1회 회수하려면 관리자 비밀번호를 입력하세요.',
      confirmLabel: delta > 0 ? '응시권 +1회 열기' : '응시권 회수',
      onSuccess: () => {
        const ex = ensureExamBoardState();
        const nowTs = Date.now();
        ex.tickets = Math.max(0, (ex.tickets || 0) + delta);
        ex.ticketsUpdatedAt = nowTs;
        if (delta > 0) {
          const giftId = `ticket_${nowTs}`;
          ex.lastParentGift = {
            id: giftId,
            type: 'ticket',
            tickets: ex.tickets,
            delta,
            date: getTodayStrSafe(),
            at: nowTs,
          };
          // 서진이 비밀 금고 쪽지함으로 전달 (아무나 열었을 때 바로 노출되지 않도록 보호)
          if (window.SeojinVault && typeof window.SeojinVault.pushNote === 'function') {
            window.SeojinVault.pushNote({
              id: giftId,
              type: 'ticket',
              icon: '🎟️',
              title: '데일리 20문항 시험 응시권이 도착했어요!',
              message: `부모님이 시험 응시권을 열어주셨어요! (사용 가능: ${ex.tickets}회 · ${ex.passScore}점 이상 칭찬스티커)`,
              from: '부모님 시험 응시권',
              date: getTodayStrSafe(),
              at: nowTs,
            });
          }
          // 보낸 기기(부모님 PC)에서는 도착 팝업이 뜨지 않도록 로컬 읽음 처리
          markGiftSeenLocally(giftId);
        }
        if (typeof saveState === 'function') saveState();
        if (typeof showToast === 'function') {
          showToast(
            delta > 0
              ? `🎟️ 시험 응시권이 열렸어요! (현재 보유 응시권: ${ex.tickets}회 · 클라우드 자동 공유)`
              : `🔒 시험 응시권을 회수했어요. (남은 응시권: ${ex.tickets}회)`,
            delta > 0 ? 'green' : 'sky'
          );
        }
        if (typeof renderStage === 'function') renderStage();
      },
    });
  };

  function launchDailyExamNow(consumeTicket = false) {
    const { start, end } = getSelectedDateRange();
    const { questions, matchedDates } = buildRatio20Questions(start, end);
    if (!questions || questions.length === 0) {
      if (typeof showToast === 'function') {
        showToast('선택한 날짜 범위에 출제할 데일리 문제가 없어요. 날짜 범위를 넓혀 주세요!', 'rose');
      }
      return;
    }

    const ex = ensureExamBoardState();
    if (consumeTicket) {
      ex.tickets = Math.max(0, (ex.tickets || 0) - 1);
      ex.ticketsUpdatedAt = Date.now();
      if (typeof saveState === 'function') saveState();
    }

    if (typeof stopGugudanTimer === 'function') stopGugudanTimer();
    if (typeof stopMockTimer === 'function') stopMockTimer();
    if (typeof stopFlagTimer === 'function') stopFlagTimer();
    if (typeof gugudanSession !== 'undefined') gugudanSession = null;
    if (typeof spellBuilderSession !== 'undefined') spellBuilderSession = null;
    if (typeof flagStudySession !== 'undefined') flagStudySession = null;
    if (typeof flagMatchSession !== 'undefined') flagMatchSession = null;

    quizSession = {
      mode: 'dailyExam',
      title: `📝 데일리 시험 (${start} ~ ${end} · ${questions.length}문항)`,
      examRangeLabel: `${start} ~ ${end} (${matchedDates.length}일분)`,
      examPassScore: ex.passScore,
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
  }

  window.startDailyCumulativeExam = function (forceAdminPrompt = false) {
    const ex = ensureExamBoardState();
    if (!forceAdminPrompt && ex.tickets > 0) {
      launchDailyExamNow(true);
      return;
    }
    requestAdminAuth({
      title: '🔐 부모님(관리자) 시험 시작 승인',
      subtitle: '데일리 20문항 시험을 시작하려면 부모님 비밀번호를 입력해 주세요.',
      confirmLabel: '승인 후 시험 시작',
      onSuccess: () => launchDailyExamNow(false),
    });
  };

  window.setDailyExamPassScorePrompt = function () {
    const ex = ensureExamBoardState();
    const openScoreModal = () => {
      const inpId = `daily-exam-pass-inp-${Date.now()}`;
      if (typeof openModal !== 'function') return;
      openModal(`
        <div class="text-center">
          <div class="text-5xl mb-3">🎯</div>
          <h3 class="text-2xl font-extrabold text-slate-800 mb-2">칭찬스티커 기준 점수 설정</h3>
          <p class="text-sm font-bold text-slate-500 mb-4">
            20문항(100점 만점) 시험에서 몇 점 이상 받으면 칭찬스티커를 찍어줄까요?
          </p>
          <div class="flex items-center justify-center gap-2 mb-4 flex-wrap">
            ${[70, 75, 80, 85, 90, 95].map((sc) => `
              <button type="button" onclick="document.getElementById('${inpId}').value='${sc}'"
                class="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 text-xs font-extrabold cursor-pointer">
                ${sc}점
              </button>
            `).join('')}
          </div>
          <input id="${inpId}" type="number" min="50" max="100" step="5" value="${ex.passScore}"
            class="w-full max-w-[180px] mx-auto block px-4 py-3 rounded-2xl border-2 border-amber-300 text-center text-2xl font-extrabold mb-5" />
          <div class="flex justify-center gap-3">
            <button type="button" onclick="closeModal()" class="px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold cursor-pointer">취소</button>
            <button type="button" onclick="saveDailyExamPassScore(document.getElementById('${inpId}').value)" class="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold cursor-pointer">저장하기</button>
          </div>
        </div>
      `);
    };

    requestAdminAuth({
      title: '🎯 칭찬스티커 기준 점수 설정',
      subtitle: '기준 점수를 바꾸려면 부모님 비밀번호가 필요해요.',
      confirmLabel: '확인 후 설정 열기',
      onSuccess: openScoreModal,
    });
  };

  window.saveDailyExamPassScore = function (rawVal) {
    const val = Math.round(Number(rawVal));
    if (!Number.isFinite(val) || val < 50 || val > 100) {
      if (typeof showToast === 'function') showToast('50점 ~ 100점 사이로 입력해 주세요.', 'rose');
      return;
    }
    const ex = ensureExamBoardState();
    ex.passScore = val;
    ex.passScoreUpdatedAt = Date.now();
    if (typeof saveState === 'function') saveState();
    if (typeof closeModal === 'function') closeModal();
    if (typeof showToast === 'function') showToast(`🎯 칭찬스티커 기준 점수가 ${val}점으로 설정되었어요!`, 'green');
    if (typeof renderStage === 'function') renderStage();
  };

  // ---------------------------------------------------------------------------
  // 4. 칭찬스티커 부여 (코멘트 필수/권장 입력) · 코멘트 수정 · 1칸 삭제
  // ---------------------------------------------------------------------------
  window.openGiveStickerModal = function () {
    const ex = ensureExamBoardState();
    if (ex.stamps >= MAX_STAMPS) {
      if (typeof showToast === 'function') showToast('50칸 칭찬스티커 보드를 이미 가득 채웠어요!', 'amber');
      return;
    }
    const nextNum = ex.stamps + 1;
    const defaultIcon = nextNum % 10 === 0 ? '👑' : CUTE_STICKERS[(nextNum - 1) % CUTE_STICKERS.length];

    const showStickerGiveDialog = () => {
      if (typeof openModal !== 'function') return;
      const inpId = `sticker-comment-inp-${Date.now()}`;
      const presets = [
        '오늘 데일리 미션 5종 올클리어!',
        '스스로 책 읽고 정리한 칭찬!',
        '영어·한자 집중해서 끝까지 완료!',
        '동생/가족에게 다정하게 행동한 칭찬!',
      ];

      openModal(`
        <div class="text-center">
          <div class="text-6xl mb-2">${defaultIcon}</div>
          <h3 class="text-2xl font-extrabold text-slate-800 mb-1">${nextNum}번째 칭찬스티커 붙여주기</h3>
          <p class="text-sm font-bold text-slate-500 mb-4">
            시험 외 일상·학습 칭찬에도 스티커를 줄 수 있어요! 어떤 일로 스티커를 주는지 코멘트를 남겨 주세요.
          </p>

          <div class="flex flex-wrap justify-center gap-1.5 mb-3">
            ${presets.map((txt) => `
              <button type="button" onclick="document.getElementById('${inpId}').value='${escapeHtmlSafe(txt)}'"
                class="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-extrabold cursor-pointer">
                + ${escapeHtmlSafe(txt)}
              </button>
            `).join('')}
          </div>

          <input id="${inpId}" type="text" maxlength="80"
            placeholder="예: 오늘 아침 구구단·한자 연습을 집중해서 잘했어요!"
            onkeydown="if(event.key === 'Enter'){ event.preventDefault(); confirmGiveStickerWithComment(document.getElementById('${inpId}').value); }"
            class="w-full px-4 py-3 rounded-2xl border-2 border-amber-300 focus:border-amber-500 focus:outline-none text-sm font-extrabold text-slate-800 mb-5" />

          <div class="flex justify-center gap-3">
            <button type="button" onclick="closeModal()" class="px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold cursor-pointer">취소</button>
            <button type="button" onclick="confirmGiveStickerWithComment(document.getElementById('${inpId}').value)" class="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold shadow cursor-pointer">
              ${defaultIcon} 스티커 붙이기
            </button>
          </div>
        </div>
      `);

      setTimeout(() => {
        const inp = document.getElementById(inpId);
        if (inp) inp.focus();
      }, 40);
    };

    requestAdminAuth({
      title: '🔐 부모님 칭찬스티커 붙여주기',
      subtitle: '칭찬스티커를 부여하려면 부모님 비밀번호를 입력해 주세요.',
      confirmLabel: '확인 후 코멘트 작성',
      onSuccess: showStickerGiveDialog,
    });
  };

  window.confirmGiveStickerWithComment = function (commentVal) {
    const trimmed = String(commentVal || '').trim();
    if (!trimmed) {
      if (typeof showToast === 'function') showToast('무엇 때문에 주는 스티커인지 코멘트를 입력해 주세요!', 'amber');
      return;
    }
    const added = addStickerEntry(trimmed, '부모님 칭찬');
    if (!added) return;
    const ex = ensureExamBoardState();
    const latest = getStickerLogByNum(ex.stamps);
    const nowTs = Date.now();
    const giftId = `sticker_${nowTs}`;
    ex.lastParentGift = {
      id: giftId,
      type: 'sticker',
      num: ex.stamps,
      icon: latest ? latest.icon : '🌟',
      comment: trimmed,
      date: getTodayStrSafe(),
      at: nowTs,
    };
    // 서진이만 열 수 있는 비밀 금고 쪽지함에 1회용 축하 쪽지 발송
    if (window.SeojinVault && typeof window.SeojinVault.pushNote === 'function') {
      window.SeojinVault.pushNote({
        id: giftId,
        type: 'sticker',
        icon: latest ? latest.icon : '🌟',
        title: `${ex.stamps}번째 칭찬스티커가 도착했어요!`,
        message: trimmed,
        from: '부모님 칭찬스티커',
        date: getTodayStrSafe(),
        at: nowTs,
      });
    }
    // 보낸 기기(부모님 PC)에서는 도착 팝업이 뜨지 않도록 로컬 읽음 처리
    markGiftSeenLocally(giftId);

    if (typeof saveState === 'function') saveState();
    if (typeof closeModal === 'function') closeModal();
    if (typeof playSfx === 'function') playSfx('achieve');
    if (typeof launchConfetti === 'function') launchConfetti(false, 'SR');
    if (typeof showToast === 'function') {
      showToast(`🌟 ${ex.stamps}번째 칭찬스티커를 붙이고, 서진이 비밀 금고에 축하 쪽지를 넣어두었어요!`, 'amber');
    }
    if (typeof renderStage === 'function') renderStage();
  };

  window.removeLastStickerWithAdminPw = function () {
    requestAdminAuth({
      title: '🔐 마지막 칭찬스티커 1개 취소',
      subtitle: '가장 최근에 찍힌 칭찬스티커 1개를 취소하려면 관리자 비밀번호를 입력하세요.',
      confirmLabel: '스티커 1개 취소',
      onSuccess: () => {
        const ok = removeLastStickerEntry();
        if (!ok) return;
        const ex = ensureExamBoardState();
        if (typeof saveState === 'function') saveState();
        if (typeof showToast === 'function') {
          showToast(`칭찬스티커가 ${ex.stamps} / ${MAX_STAMPS}개로 조정되었어요.`, 'sky');
        }
        if (typeof renderStage === 'function') renderStage();
      },
    });
  };

  window.openStickerDetailModal = function (num) {
    const ex = ensureExamBoardState();
    const targetNum = Number(num);
    const filled = ex.stamps >= targetNum;
    const log = getStickerLogByNum(targetNum);
    if (typeof openModal !== 'function') return;

    if (!filled) {
      openModal(`
        <div class="text-center py-2">
          <div class="text-5xl mb-3">🤍</div>
          <h3 class="text-xl font-extrabold text-slate-800 mb-2">${targetNum}번째 스티커 칸 (빈칸)</h3>
          <p class="text-sm font-bold text-slate-500 mb-5">
            데일리 시험에서 <b>${ex.passScore}점 이상</b>을 받거나 부모님이 칭찬스티커를 주시면 이 칸에 귀여운 스티커와 칭찬 코멘트가 남아요!
          </p>
          <button type="button" onclick="closeModal()" class="px-6 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-extrabold cursor-pointer">닫기</button>
        </div>
      `);
      return;
    }

    const editInpId = `edit-sticker-comment-${targetNum}-${Date.now()}`;
    openModal(`
      <div class="text-center">
        <div class="text-6xl mb-2">${log.icon}</div>
        <h3 class="text-2xl font-extrabold text-slate-800 mb-1">${targetNum}번째 칭찬스티커</h3>
        <div class="text-xs font-extrabold text-amber-700 mb-4">
          ${escapeHtmlSafe(log.source || '칭찬')} ${log.date ? `· ${escapeHtmlSafe(log.date)}` : ''}
        </div>

        <div class="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm font-extrabold text-slate-800 mb-4">
          💬 "${escapeHtmlSafe(log.comment)}"
        </div>

        <div class="text-left mb-4">
          <label class="block text-xs font-extrabold text-slate-500 mb-1">코멘트 수정 (부모님 확인)</label>
          <input id="${editInpId}" type="text" maxlength="80" value="${escapeHtmlSafe(log.comment)}"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-800" />
        </div>

        <div class="flex justify-center gap-2.5 flex-wrap">
          <button type="button" onclick="saveStickerCommentWithAdminPw(${targetNum}, document.getElementById('${editInpId}').value)"
            class="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-extrabold cursor-pointer">
            🔐 코멘트 저장
          </button>
          <button type="button" onclick="closeModal()"
            class="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-extrabold cursor-pointer">
            닫기
          </button>
        </div>
      </div>
    `);
  };

  window.saveStickerCommentWithAdminPw = function (num, newComment) {
    const trimmed = String(newComment || '').trim();
    if (!trimmed) {
      if (typeof showToast === 'function') showToast('코멘트 내용을 입력해 주세요.', 'amber');
      return;
    }
    requestAdminAuth({
      title: '🔐 칭찬스티커 코멘트 수정',
      subtitle: `${num}번째 스티커의 칭찬 코멘트를 수정하려면 관리자 비밀번호를 입력하세요.`,
      confirmLabel: '코멘트 저장',
      onSuccess: () => {
        const ex = ensureExamBoardState();
        const targetNum = Number(num);
        const nowTs = Date.now();
        const existing = ex.stickerLogs.find((item) => item.num === targetNum);
        if (existing) {
          existing.comment = trimmed;
          existing.updatedAt = nowTs;
        } else {
          ex.stickerLogs.push({
            num: targetNum,
            icon: targetNum % 10 === 0 ? '👑' : CUTE_STICKERS[(targetNum - 1) % CUTE_STICKERS.length],
            comment: trimmed,
            source: '칭찬 스티커',
            date: getTodayStrSafe(),
            updatedAt: nowTs,
          });
          ex.stickerLogs.sort((a, b) => a.num - b.num);
        }
        ex.stampsUpdatedAt = nowTs;
        ex.lastStickerAction = 'edit';
        if (typeof saveState === 'function') saveState();
        if (typeof closeModal === 'function') closeModal();
        if (typeof showToast === 'function') showToast('💬 칭찬 코멘트가 저장되었어요!', 'green');
        if (typeof renderStage === 'function') renderStage();
      },
    });
  };

  window.setBoardHistoryTab = function (tab) {
    boardHistoryTab = tab === 'mock' ? 'mock' : 'daily';
    if (typeof renderStage === 'function') renderStage();
  };

  // ---------------------------------------------------------------------------
  // 5. 데일리 시험 & 5급 모의고사 정밀 분석 엔진
  // ---------------------------------------------------------------------------
  function isMockExamSession(s) {
    if (!s) return false;
    const m = String(s.mode || '').toLowerCase();
    const t = String(s.title || '');
    return m === 'virtualmock' || m === 'mock' || m === 'mockexam' || t.includes('모의고사');
  }

  function extractQuestionCategory(q, isDailyExam) {
    if (isDailyExam) {
      if (q.examCategoryLabel) return q.examCategoryLabel;
      const found = MODULE_WEIGHTS.find((m) => m.key === q.dailyModule);
      if (found) return found.label;
    }
    const rawType = String(q.type || '종합 문항').trim();
    return rawType.split('·')[0].trim() || rawType;
  }

  function getCorrectAnswerDisplay(q) {
    if (q.inputType === 'spelling' || q.inputType === 'hanja_text') {
      return q.correctText || (Array.isArray(q.acceptAnswers) ? q.acceptAnswers[0] : '') || '';
    }
    if (Array.isArray(q.choices) && typeof q.answer === 'number' && q.choices[q.answer] !== undefined) {
      return String(q.choices[q.answer]);
    }
    return '';
  }

  function buildExamAnalysisReport(s) {
    const baseQuestions = (s.questions || []).filter((q) => !q.isDelayedRetry);
    const total = baseQuestions.length || 1;
    const isDailyExam = s.mode === 'dailyExam';
    const catMap = new Map();
    const wrongItems = [];

    baseQuestions.forEach((q, idx) => {
      const cat = extractQuestionCategory(q, isDailyExam);
      if (!catMap.has(cat)) {
        catMap.set(cat, { category: cat, total: 0, correct: 0, wrong: 0 });
      }
      const stat = catMap.get(cat);
      stat.total += 1;

      let wasWrong = false;
      if (s.wrongIndices && typeof s.wrongIndices.has === 'function' && s.wrongIndices.has(idx)) {
        wasWrong = true;
      } else if (s.responses && typeof s.responses.get === 'function') {
        const resp = s.responses.get(q);
        if (!resp || !resp.isCorrect) wasWrong = true;
      }

      if (wasWrong) {
        stat.wrong += 1;
        wrongItems.push({
          num: idx + 1,
          category: cat,
          question: String(q.question || q.prompt || '').replace(/<[^>]*>/g, '').slice(0, 90),
          answerText: getCorrectAnswerDisplay(q),
          explain: String(q.explain || '').replace(/<[^>]*>/g, '').slice(0, 120),
        });
      } else {
        stat.correct += 1;
      }
    });

    const breakdown = Array.from(catMap.values())
      .map((item) => ({
        ...item,
        accuracy: item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0,
      }))
      .sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong);

    const score = Math.min(100, Math.round((s.firstTryCorrectCount / total) * 100));
    const weakAreas = breakdown.filter((b) => b.accuracy < 75).slice(0, 2);
    const strongAreas = [...breakdown].sort((a, b) => b.accuracy - a.accuracy).filter((b) => b.accuracy >= 85).slice(0, 2);

    let coachTip = '';
    if (score === 100) {
      coachTip = '완벽한 만점이에요! 모든 영역을 흔들림 없이 마스터했어요. 최고예요!';
    } else if (score >= 90) {
      coachTip = weakAreas.length > 0
        ? `최상위 실력이에요! [${weakAreas.map((w) => w.category).join(', ')}] 영역에서 실수한 문제만 한 번 더 확인하면 완벽해요.`
        : '아주 탄탄한 실력이에요! 지금 페이스를 꾸준히 유지해 보세요.';
    } else if (score >= 80) {
      coachTip = weakAreas.length > 0
        ? `합격권의 훌륭한 점수예요! 다음엔 [${weakAreas.map((w) => w.category).join(', ')}] 유형을 집중 복습하면 90점 이상도 거뜬해요.`
        : '안정적으로 잘 풀었어요! 틀린 문제만 오답노트에서 다시 확인해 보세요.';
    } else if (score >= 65) {
      coachTip = weakAreas.length > 0
        ? `조금만 더 다듬으면 바로 80점을 넘길 수 있어요! [${weakAreas.map((w) => w.category).join(', ')}] 영역을 먼저 복습해 보세요.`
        : '핵심 개념은 잘 잡고 있어요. 틀린 문제 해설을 꼼꼼히 읽고 다시 도전해 보세요!';
    } else {
      coachTip = weakAreas.length > 0
        ? `이번 시험으로 약점을 정확히 찾아냈어요! [${weakAreas.map((w) => w.category).join(', ')}] 영역부터 차근차근 연습한 뒤 다시 도전해 봐요.`
        : '처음이 가장 어려워요! 틀린 문제 해설을 보며 천천히 익히면 다음 시험에서 점수가 쑥 오를 거예요.';
    }

    return {
      score,
      correct: s.firstTryCorrectCount,
      total,
      breakdown,
      weakAreas,
      strongAreas,
      wrongItems,
      coachTip,
    };
  }

  function renderAnalysisReportHtml(report, titleLabel = '📊 시험 정밀 분석 리포트') {
    if (!report) return '';
    return `
      <div class="mt-6 text-left p-6 rounded-3xl bg-slate-50 border-2 border-indigo-200 space-y-5">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <h3 class="text-xl font-extrabold text-slate-800">${titleLabel}</h3>
          <span class="px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-extrabold">
            정답 ${report.correct} / ${report.total}문항 (${report.score}점)
          </span>
        </div>

        <div class="p-4 rounded-2xl bg-white border border-indigo-200">
          <div class="text-xs font-extrabold text-indigo-600 mb-1">💡 맞춤 학습 분석 코멘트</div>
          <p class="text-sm font-extrabold text-slate-700 leading-relaxed">${escapeHtmlSafe(report.coachTip)}</p>
          <div class="mt-2.5 flex flex-wrap gap-2 text-xs font-extrabold">
            ${report.strongAreas.length > 0 ? `
              <span class="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">
                🌟 강점: ${report.strongAreas.map((a) => `${escapeHtmlSafe(a.category)}(${a.accuracy}%)`).join(', ')}
              </span>
            ` : ''}
            ${report.weakAreas.length > 0 ? `
              <span class="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
                🎯 보완 필요: ${report.weakAreas.map((a) => `${escapeHtmlSafe(a.category)}(${a.accuracy}%)`).join(', ')}
              </span>
            ` : ''}
          </div>
        </div>

        <div>
          <div class="text-xs font-extrabold text-slate-500 mb-2.5">📈 영역·유형별 정답률 분석 (낮은 순)</div>
          <div class="space-y-2.5">
            ${report.breakdown.map((b) => {
              const barColor = b.accuracy >= 85 ? 'bg-emerald-500' : b.accuracy >= 65 ? 'bg-amber-400' : 'bg-rose-500';
              const textColor = b.accuracy >= 85 ? 'text-emerald-700' : b.accuracy >= 65 ? 'text-amber-700' : 'text-rose-700';
              return `
                <div class="p-3 rounded-2xl bg-white border border-slate-200">
                  <div class="flex items-center justify-between text-xs font-extrabold mb-1.5">
                    <span class="text-slate-800">${escapeHtmlSafe(b.category)}</span>
                    <span class="${textColor}">${b.correct} / ${b.total}정답 (${b.accuracy}%)</span>
                  </div>
                  <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div class="h-full ${barColor} rounded-full transition-all" style="width:${b.accuracy}%"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        ${report.wrongItems.length > 0 ? `
          <div>
            <div class="text-xs font-extrabold text-rose-600 mb-2">📝 틀린 문제 핵심 복습 (${report.wrongItems.length}문항)</div>
            <div class="space-y-2 max-h-64 overflow-y-auto pr-1">
              ${report.wrongItems.map((w) => `
                <div class="p-3 rounded-xl bg-white border border-rose-200 text-xs">
                  <div class="flex items-center justify-between gap-2 mb-1">
                    <span class="font-extrabold text-rose-700">${w.num}번 · ${escapeHtmlSafe(w.category)}</span>
                    <span class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-extrabold">정답: ${escapeHtmlSafe(w.answerText)}</span>
                  </div>
                  <div class="font-bold text-slate-700">${escapeHtmlSafe(w.question)}</div>
                  ${w.explain ? `<div class="text-slate-500 mt-1">💬 ${escapeHtmlSafe(w.explain)}</div>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        ` : `
          <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center text-xs font-extrabold text-emerald-700">
            🎉 틀린 문제가 단 하나도 없어요!
          </div>
        `}
      </div>
    `;
  }

  window.openExamAnalysisDetailModal = function (type, idx) {
    const ex = ensureExamBoardState();
    const list = type === 'mock' ? ex.mockHistory : ex.history;
    const rec = list[idx];
    if (!rec || typeof openModal !== 'function') return;

    const report = rec.analysis || {
      score: rec.score,
      correct: rec.correct,
      total: rec.total,
      breakdown: [],
      weakAreas: [],
      strongAreas: [],
      wrongItems: [],
      coachTip: '상세 영역 분석이 도입되기 전에 저장된 기록이에요.',
    };

    openModal(`
      <div>
        <div class="flex items-center justify-between flex-wrap gap-2 mb-2">
          <h3 class="text-2xl font-extrabold text-slate-800">${escapeHtmlSafe(rec.title || (type === 'mock' ? '한자 5급 모의고사 분석' : '데일리 시험 분석'))}</h3>
          <span class="text-xs font-extrabold text-slate-500">${escapeHtmlSafe(rec.date)}</span>
        </div>
        ${renderAnalysisReportHtml(report, '📊 상세 성적 · 영역별 정밀 분석')}
        <div class="mt-5 text-right">
          <button type="button" onclick="closeModal()" class="px-6 py-2.5 rounded-xl bg-skyNote-600 hover:bg-skyNote-700 text-white font-extrabold cursor-pointer">닫기</button>
        </div>
      </div>
    `);
  };

  // ---------------------------------------------------------------------------
  // 6. 전용 뷰 ①: 데일리 시험 & 시험 응시권 & 성적/분석 기록 (dailyExamBoard)
  // ---------------------------------------------------------------------------
  function renderDailyExamView(root) {
    const ex = ensureExamBoardState();
    const { start, end, minDate, maxDate } = getSelectedDateRange();
    const { buckets, matchedDates } = collectDailyQuestionsByRange(start, end);
    const totalAvailable = MODULE_WEIGHTS.reduce((s, m) => s + buckets[m.key].length, 0);
    const hasTicket = (ex.tickets || 0) > 0;

    root.innerHTML = `
      <section class="space-y-6 max-w-4xl mx-auto">
        <div class="bg-white rounded-3xl border-2 ${hasTicket ? 'border-emerald-400' : 'border-skyNote-300'} p-7 shadow-sm">
          <div class="flex items-start justify-between flex-wrap gap-4 mb-5">
            <div>
              <span class="inline-block px-3 py-1 rounded-full bg-skyNote-100 text-skyNote-800 text-xs font-extrabold mb-2">
                신문(3) : 수학(2) : 역사(2) : 한자어(2) : 세계(2) 비율 · 총 20문항 · 100점 만점
              </span>
              <h2 class="text-3xl font-extrabold text-slate-800">📝 데일리 시험</h2>
              <p class="text-sm font-bold text-slate-500 mt-1">
                부모님이 <b>시험 응시권</b>을 열어주시거나 관리자 승인을 해 주시면 20문항 시험을 볼 수 있어요!
              </p>
            </div>
            <button type="button" onclick="switchTab('stickerBoard')"
              class="px-4 py-2.5 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 text-xs font-extrabold cursor-pointer">
              🌟 칭찬스티커 보드 (${ex.stamps}/50) →
            </button>
          </div>

          <!-- 시험 응시권 상태 배너 -->
          <div class="p-4 rounded-2xl mb-5 border-2 flex items-center justify-between flex-wrap gap-3 ${
            hasTicket
              ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
              : 'bg-slate-50 border-slate-300 text-slate-700'
          }">
            <div>
              <div class="text-base font-extrabold">
                ${hasTicket
                  ? `🎟️ 부모님이 열어주신 시험 응시권: ${ex.tickets}회 사용 가능!`
                  : '🔒 현재 시험이 잠겨 있어요 (부모님 시험 응시권 필요)'}
              </div>
              <div class="text-xs font-bold opacity-80 mt-0.5">
                ${hasTicket
                  ? '지금 바로 시험을 시작할 수 있어요! 시작하면 응시권이 1회 사용되고 완료 후 다시 잠깁니다.'
                  : '부모님이 PC나 패드에서 응시권을 열어주시거나, 아래 버튼으로 비밀번호 승인 후 응시하세요.'}
              </div>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" onclick="grantExamTicketWithAdminPw(1)"
                class="px-4 py-2 rounded-xl bg-skyNote-600 hover:bg-skyNote-700 text-white text-xs font-extrabold shadow cursor-pointer">
                🔐 부모님: 응시권 +1회 열기
              </button>
              ${hasTicket ? `
                <button type="button" onclick="grantExamTicketWithAdminPw(-1)"
                  class="px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-extrabold cursor-pointer">
                  회수
                </button>
              ` : ''}
            </div>
          </div>

          <!-- 날짜 범위 선택기 -->
          <div class="p-5 rounded-2xl bg-slate-50 border border-slate-200 mb-5">
            <div class="flex items-center justify-between flex-wrap gap-3 mb-3">
              <div class="text-sm font-extrabold text-slate-700">📅 출제할 데일리 미션 날짜 선택</div>
              <div class="flex items-center gap-1.5 flex-wrap">
                <button type="button" onclick="applyDailyExamQuickRange('TODAY')" class="px-3 py-1 rounded-lg bg-white hover:bg-skyNote-50 border border-slate-300 text-xs font-extrabold text-slate-700 cursor-pointer">오늘만</button>
                <button type="button" onclick="applyDailyExamQuickRange(7)" class="px-3 py-1 rounded-lg bg-white hover:bg-skyNote-50 border border-slate-300 text-xs font-extrabold text-slate-700 cursor-pointer">최근 7일</button>
                <button type="button" onclick="applyDailyExamQuickRange(14)" class="px-3 py-1 rounded-lg bg-white hover:bg-skyNote-50 border border-slate-300 text-xs font-extrabold text-slate-700 cursor-pointer">최근 14일</button>
                <button type="button" onclick="applyDailyExamQuickRange('ALL')" class="px-3 py-1 rounded-lg bg-skyNote-600 text-white text-xs font-extrabold cursor-pointer">전체 기간</button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <label class="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300">
                <span class="text-xs font-extrabold text-slate-500">시작 날짜</span>
                <input type="date" value="${start}" min="${minDate}" max="${maxDate}"
                  onchange="setDailyExamDateRange(this.value, '${end}')"
                  class="text-sm font-extrabold text-slate-800 bg-transparent focus:outline-none" />
              </label>
              <label class="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300">
                <span class="text-xs font-extrabold text-slate-500">종료 날짜</span>
                <input type="date" value="${end}" min="${minDate}" max="${maxDate}"
                  onchange="setDailyExamDateRange('${start}', this.value)"
                  class="text-sm font-extrabold text-slate-800 bg-transparent focus:outline-none" />
              </label>
            </div>

            <div class="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between flex-wrap gap-2">
              <div class="flex flex-wrap gap-1.5">
                ${MODULE_WEIGHTS.map((m) => `
                  <span class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-extrabold text-slate-700">
                    ${m.label} <b>${m.targetCount}문항</b> <span class="text-slate-400">(보유 ${buckets[m.key].length})</span>
                  </span>
                `).join('')}
              </div>
              <span class="text-xs font-extrabold text-skyNote-700">선택 구간 ${matchedDates.length}일 · 총 ${totalAvailable}문제 풀</span>
            </div>
          </div>

          <button type="button" onclick="startDailyCumulativeExam(false)"
            class="w-full py-5 rounded-3xl font-extrabold text-xl shadow-lg transition cursor-pointer ${
              hasTicket
                ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 hover:from-emerald-600 hover:to-sky-600 text-white'
                : 'bg-gradient-to-r from-slate-700 to-slate-800 hover:from-slate-800 hover:to-slate-900 text-amber-200 border-2 border-amber-400/50'
            }">
            ${hasTicket
              ? `🚀 응시권 사용하여 20문항 시험 시작! (남은 응시권 ${ex.tickets}회 · ${ex.passScore}점↑ 스티커 +1)`
              : `🔐 부모님 비밀번호로 20문항 시험 바로 시작하기 (${ex.passScore}점↑ 스티커 +1)`}
          </button>
        </div>

        <!-- 시험 성적표 & 정밀 분석 기록 -->
        <div class="bg-white rounded-3xl border-2 border-slate-200 p-7 shadow-sm">
          <div class="flex items-center justify-between flex-wrap gap-3 mb-4">
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" onclick="setBoardHistoryTab('daily')"
                class="px-4 py-2 rounded-xl text-sm font-extrabold cursor-pointer transition ${
                  boardHistoryTab === 'daily'
                    ? 'bg-skyNote-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }">
                📝 데일리 시험 기록 (${ex.history.length})
              </button>
              <button type="button" onclick="setBoardHistoryTab('mock')"
                class="px-4 py-2 rounded-xl text-sm font-extrabold cursor-pointer transition ${
                  boardHistoryTab === 'mock'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }">
                📄 한자 5급 모의고사 분석 (${ex.mockHistory.length})
              </button>
            </div>
            <span class="text-xs font-bold text-slate-400">기록을 누르면 영역별 상세 분석표를 볼 수 있어요</span>
          </div>

          ${boardHistoryTab === 'daily' ? (
            ex.history.length === 0 ? `
              <div class="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-sm font-bold text-slate-400">
                아직 응시한 데일리 시험 기록이 없어요.
              </div>
            ` : `
              <div class="space-y-2.5">
                ${ex.history.slice(0, 15).map((h, i) => `
                  <button type="button" onclick="openExamAnalysisDetailModal('daily', ${i})"
                    class="w-full text-left px-4 py-3.5 rounded-2xl border transition hover:border-skyNote-400 cursor-pointer ${
                      h.stamped ? 'bg-amber-50/60 border-amber-200' : 'bg-slate-50 border-slate-200'
                    } flex items-center justify-between flex-wrap gap-2">
                    <div class="flex items-center gap-2.5 flex-wrap">
                      <span class="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 text-xs font-extrabold text-slate-600">#${ex.history.length - i}</span>
                      <span class="text-sm font-extrabold text-slate-800">${escapeHtmlSafe(h.date)}</span>
                      <span class="text-xs font-bold text-slate-500">${h.rangeLabel ? `(${escapeHtmlSafe(h.rangeLabel)})` : ''}</span>
                    </div>
                    <div class="flex items-center gap-2.5">
                      <span class="text-sm font-extrabold ${h.stamped ? 'text-emerald-700' : 'text-slate-700'}">
                        ${h.correct}/${h.total}문항 (<b>${h.score}점</b>)
                      </span>
                      <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold ${h.stamped ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-600'}">
                        ${h.stamped ? '🌟 스티커 +1' : `기준 ${h.passScore}점`}
                      </span>
                      <span class="text-xs font-extrabold text-skyNote-600">📊 분석 →</span>
                    </div>
                  </button>
                `).join('')}
              </div>
            `
          ) : (
            ex.mockHistory.length === 0 ? `
              <div class="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-sm font-bold text-slate-400">
                아직 응시한 한자 5급 모의고사 분석 기록이 없어요. 모의고사를 완료하면 유형별 분석표가 여기에 자동 저장돼요!
              </div>
            ` : `
              <div class="space-y-2.5">
                ${ex.mockHistory.slice(0, 15).map((m, i) => `
                  <button type="button" onclick="openExamAnalysisDetailModal('mock', ${i})"
                    class="w-full text-left px-4 py-3.5 rounded-2xl border bg-indigo-50/40 border-indigo-200 hover:border-indigo-400 transition cursor-pointer flex items-center justify-between flex-wrap gap-2">
                    <div class="flex items-center gap-2.5 flex-wrap">
                      <span class="px-2.5 py-0.5 rounded-lg bg-white border border-indigo-200 text-xs font-extrabold text-indigo-700">#${ex.mockHistory.length - i}</span>
                      <span class="text-sm font-extrabold text-slate-800">${escapeHtmlSafe(m.title || '한자 5급 모의고사')}</span>
                      <span class="text-xs font-bold text-slate-500">${escapeHtmlSafe(m.date)}</span>
                    </div>
                    <div class="flex items-center gap-2.5">
                      <span class="text-sm font-extrabold ${m.score >= 80 ? 'text-emerald-700' : 'text-slate-700'}">
                        ${m.correct}/${m.total}문항 (<b>${m.score}점</b>)
                      </span>
                      ${m.analysis?.weakAreas?.length ? `
                        <span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-extrabold">
                          약점: ${escapeHtmlSafe(m.analysis.weakAreas[0].category)}
                        </span>
                      ` : ''}
                      <span class="text-xs font-extrabold text-indigo-600">📊 정밀 분석 →</span>
                    </div>
                  </button>
                `).join('')}
              </div>
            `
          )}
        </div>
      </section>
    `;
  }

  // ---------------------------------------------------------------------------
  // 7. 전용 뷰 ②: 50칸 칭찬스티커 보드 + 개별 스티커 코멘트 기록 (stickerBoard)
  // ---------------------------------------------------------------------------
  function renderStickerBoardView(root) {
    const ex = ensureExamBoardState();
    const stampPct = Math.min(100, Math.round((ex.stamps / MAX_STAMPS) * 100));
    const recentLogs = [...ex.stickerLogs].sort((a, b) => b.num - a.num);

    root.innerHTML = `
      <section class="space-y-6 max-w-4xl mx-auto">
        <div class="bg-white rounded-3xl border-2 border-amber-300 p-7 shadow-sm">
          <div class="flex items-start justify-between flex-wrap gap-3 mb-5">
            <div>
              <span class="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold mb-2">
                시험 통과(${ex.passScore}점↑) + 부모님 칭찬 보너스 · 스티커별 사유 코멘트 기록
              </span>
              <h2 class="text-3xl font-extrabold text-slate-800">🌟 50칸 칭찬스티커 보드 (${ex.stamps} / ${MAX_STAMPS}개)</h2>
              <p class="text-sm font-bold text-slate-500 mt-1">
                스티커를 누르면 <b>어떤 칭찬으로 받은 스티커인지 코멘트</b>를 보고 수정할 수 있어요!
              </p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" onclick="openGiveStickerModal()"
                class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-extrabold shadow cursor-pointer">
                🐣 칭찬스티커 찍어주기 (+1)
              </button>
              <button type="button" onclick="if(window.SeojinVault){ window.SeojinVault.openSendParentNoteModal(); }"
                class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs font-extrabold shadow cursor-pointer">
                📮 비밀 편지 쓰기
              </button>
              <button type="button" onclick="setDailyExamPassScorePrompt()"
                class="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer">
                🎯 시험 기준 (${ex.passScore}점)
              </button>
              <button type="button" onclick="removeLastStickerWithAdminPw()"
                class="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-extrabold cursor-pointer">
                -1 취소
              </button>
            </div>
          </div>

          <!-- 50칸 진행률 바 -->
          <div class="mb-5">
            <div class="flex items-center justify-between text-xs font-extrabold text-amber-800 mb-1.5">
              <span>50칸 칭찬스티커 완성도</span>
              <span>${ex.stamps} / ${MAX_STAMPS}개 (${stampPct}%)</span>
            </div>
            <div class="w-full h-3 bg-amber-100 rounded-full overflow-hidden">
              <div class="h-full bg-gradient-to-r from-pink-400 via-amber-400 to-orange-500 rounded-full transition-all duration-300" style="width:${stampPct}%"></div>
            </div>
          </div>

          <!-- 1~50번 귀여운 칭찬스티커 그리드 (모바일 5열, 태블릿/PC 10열 x 5행) -->
          <div class="p-4 rounded-2xl bg-gradient-to-b from-amber-50/90 to-pink-50/50 border border-amber-200 mb-6">
            <div class="grid grid-cols-5 sm:grid-cols-10 gap-2 text-center">
              ${Array.from({ length: MAX_STAMPS }, (_, idx) => {
                const num = idx + 1;
                const filled = ex.stamps >= num;
                const isMilestone = num % 10 === 0;
                const log = getStickerLogByNum(num);
                return `
                  <button type="button" onclick="openStickerDetailModal(${num})"
                    title="${filled ? `${num}번: ${escapeHtmlSafe(log.comment)}` : `${num}번 빈칸`}"
                    class="aspect-square rounded-2xl border-2 flex flex-col items-center justify-center transition cursor-pointer ${
                      filled
                        ? (isMilestone
                            ? 'bg-gradient-to-br from-pink-400 via-amber-300 to-yellow-200 border-pink-400 text-slate-900 shadow-md scale-105'
                            : 'bg-white border-amber-400 text-slate-800 shadow-sm hover:scale-105')
                        : (isMilestone
                            ? 'bg-amber-100/70 border-dashed border-amber-500 text-amber-700'
                            : 'bg-white/80 border-dashed border-amber-300 text-amber-400')
                    }">
                    <span class="${filled ? 'text-2xl' : 'text-sm font-extrabold'} leading-none">${filled ? log.icon : num}</span>
                    <span class="text-[10px] font-extrabold mt-0.5 ${filled ? 'text-amber-800' : ''}">${filled ? `#${num}` : (isMilestone ? '★' : '')}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- 매 스티커별 칭찬 코멘트 로그 -->
          <div>
            <h3 class="text-lg font-extrabold text-slate-800 mb-3">💬 칭찬스티커 코멘트 기록 (${recentLogs.length}개)</h3>
            ${recentLogs.length === 0 ? `
              <div class="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-sm font-bold text-slate-400">
                아직 찍힌 칭찬스티커 코멘트가 없어요. 시험을 통과하거나 [칭찬스티커 찍어주기]로 첫 스티커를 남겨 보세요!
              </div>
            ` : `
              <div class="space-y-2 max-h-80 overflow-y-auto pr-1">
                ${recentLogs.map((item) => `
                  <button type="button" onclick="openStickerDetailModal(${item.num})"
                    class="w-full text-left px-4 py-3 rounded-2xl bg-amber-50/60 hover:bg-amber-100/70 border border-amber-200 transition cursor-pointer flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                      <span class="text-2xl shrink-0">${item.icon}</span>
                      <div class="min-w-0">
                        <div class="text-xs font-extrabold text-amber-800">
                          #${item.num} 스티커 · ${escapeHtmlSafe(item.source || '칭찬')} ${item.date ? `(${escapeHtmlSafe(item.date)})` : ''}
                        </div>
                        <div class="text-sm font-extrabold text-slate-800 truncate">${escapeHtmlSafe(item.comment)}</div>
                      </div>
                    </div>
                    <span class="text-xs font-extrabold text-amber-700 shrink-0">✏️ 수정/보기</span>
                  </button>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      </section>
    `;
  }

  // ---------------------------------------------------------------------------
  // 8. 기존 앱 생명주기 안전 후킹 (충돌 없이 독립 동작)
  // ---------------------------------------------------------------------------
  function hookQuizCompletionAndRenderer() {
    if (typeof window.completeCurrentQuizSession === 'function' && !window.completeCurrentQuizSession._examAnalysisHooked) {
      const origComplete = window.completeCurrentQuizSession;
      window.completeCurrentQuizSession = function () {
        const s = typeof quizSession !== 'undefined' ? quizSession : null;
        const alreadyProcessed = Boolean(s && s._examBoardProcessed);
        const res = origComplete.apply(this, arguments);

        if (s && s.completed && !alreadyProcessed) {
          s._examBoardProcessed = true;
          const isDailyExam = s.mode === 'dailyExam';
          const isMock = isMockExamSession(s);

          if (isDailyExam || isMock) {
            const report = buildExamAnalysisReport(s);
            s._analysisReport = report;
            const ex = ensureExamBoardState();
            const today = getTodayStrSafe();

            if (isDailyExam) {
              const passScore = typeof s.examPassScore === 'number' ? s.examPassScore : ex.passScore;
              const stampEarned = report.score >= passScore;
              if (stampEarned && ex.stamps < MAX_STAMPS) {
                addStickerEntry(`데일리 시험 ${report.score}점 달성! (기준 ${passScore}점 통과)`, '데일리 시험');
                if (typeof playSfx === 'function') playSfx('achieve');
                if (typeof launchConfetti === 'function') launchConfetti(false, 'SR');
                if (typeof showToast === 'function') {
                  showToast(`🌟 ${report.score}점 달성! 칭찬스티커 +1 (${ex.stamps}/${MAX_STAMPS})`, 'amber');
                }
              } else if (typeof showToast === 'function') {
                showToast(`📊 ${report.score}점 기록 완료! (스티커 기준 ${passScore}점)`, 'sky');
              }

              ex.totalAttempts += 1;
              ex.lastScore = report.score;
              ex.lastDate = today;
              ex.history.unshift({
                date: today,
                title: s.title,
                rangeLabel: s.examRangeLabel || '',
                score: report.score,
                correct: report.correct,
                total: report.total,
                passScore,
                stamped: stampEarned,
                analysis: report,
              });
              ex.history = ex.history.slice(0, 30);
              s.examPassScore = passScore;
              s.stampEarned = stampEarned;
              s.totalStampsNow = ex.stamps;
            } else if (isMock) {
              ex.mockHistory.unshift({
                date: today,
                title: s.title || '한자 5급 모의고사',
                score: report.score,
                correct: report.correct,
                total: report.total,
                analysis: report,
              });
              ex.mockHistory = ex.mockHistory.slice(0, 20);
            }

            if (typeof saveState === 'function') saveState();
            if (typeof renderStage === 'function') renderStage();
          }
        }
        return res;
      };
      window.completeCurrentQuizSession._examAnalysisHooked = true;
    }

    if (typeof window.renderQuizRunner === 'function' && !window.renderQuizRunner._examAnalysisHooked) {
      const origRenderQuiz = window.renderQuizRunner;
      window.renderQuizRunner = function (root) {
        const res = origRenderQuiz.apply(this, arguments);
        const s = typeof quizSession !== 'undefined' ? quizSession : null;
        if (!s || !s.completed || !root) return res;

        const isDailyExam = s.mode === 'dailyExam';
        const isMock = isMockExamSession(s);
        if (!isDailyExam && !isMock) return res;

        const section = root.querySelector('section');
        if (!section || section.querySelector('#exam-analysis-injected')) return res;

        const report = s._analysisReport || buildExamAnalysisReport(s);
        const wrapper = document.createElement('div');
        wrapper.id = 'exam-analysis-injected';
        wrapper.className = 'my-6';

        const stampBannerHtml = isDailyExam ? `
          <div class="max-w-xl mx-auto mb-5 p-5 rounded-3xl border-2 ${
            s.stampEarned ? 'bg-amber-50 border-amber-400 text-amber-900' : 'bg-slate-50 border-slate-300 text-slate-700'
          }">
            <div class="text-2xl font-extrabold mb-1">
              ${s.stampEarned
                ? `🌟 칭찬스티커 +1개 획득!! (현재 ${s.totalStampsNow || 0} / ${MAX_STAMPS}개)`
                : `칭찬스티커 미획득 (${report.score}점 / 기준 ${s.examPassScore || 80}점)`}
            </div>
            <p class="text-sm font-bold opacity-85">
              ${s.stampEarned
                ? '축하해요! 50칸 칭찬스티커 보드에 귀여운 스티커가 붙었어요!'
                : `${Math.max(0, (s.examPassScore || 80) - report.score)}점만 더 높이면 칭찬스티커를 받을 수 있어요!`}
            </p>
            <div class="mt-3 flex items-center justify-center gap-2 flex-wrap">
              <button type="button" onclick="quizSession = null; switchTab('stickerBoard');"
                class="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-extrabold shadow cursor-pointer">
                🌟 칭찬스티커 보드 보기 →
              </button>
              <button type="button" onclick="quizSession = null; switchTab('dailyExamBoard');"
                class="px-4 py-2.5 rounded-xl bg-skyNote-600 hover:bg-skyNote-700 text-white text-sm font-extrabold cursor-pointer">
                📝 데일리 시험 화면으로
              </button>
            </div>
          </div>
        ` : '';

        wrapper.innerHTML = `
          ${stampBannerHtml}
          ${renderAnalysisReportHtml(report, isMock ? '📊 한자 5급 모의고사 정밀 분석 리포트' : '📊 데일리 시험 영역별 분석 리포트')}
        `;

        const actionRow = section.querySelector('div.flex.justify-center.gap-3, div.flex.flex-wrap.justify-center');
        if (actionRow && actionRow.parentNode === section) {
          section.insertBefore(wrapper, actionRow);
        } else {
          section.appendChild(wrapper);
        }
        return res;
      };
      window.renderQuizRunner._examAnalysisHooked = true;
    }

    if (typeof window.updateSidebarUI === 'function' && !window.updateSidebarUI._examHooked) {
      const origUpdate = window.updateSidebarUI;
      window.updateSidebarUI = function () {
        const res = origUpdate.apply(this, arguments);
        const ex = ensureExamBoardState();
        const examBadge = document.getElementById('sidebar-stamp-badge');
        if (examBadge) {
          examBadge.textContent = ex.tickets > 0 ? `🎟️응시권 · ${ex.totalAttempts}회` : `${ex.totalAttempts}회`;
        }
        const stickerBadge = document.getElementById('sidebar-sticker-badge');
        if (stickerBadge) {
          stickerBadge.textContent = `${ex.stamps}/50`;
        }
        return res;
      };
      window.updateSidebarUI._examHooked = true;
    }

    if (typeof window.renderStage === 'function' && !window.renderStage._examHooked) {
      const origRender = window.renderStage;
      window.renderStage = function () {
        if (typeof currentTab !== 'undefined' && !(typeof quizSession !== 'undefined' && quizSession)) {
          if (currentTab === 'dailyExamBoard') {
            const root = document.getElementById('main-stage');
            if (root) {
              if (typeof updateSidebarUI === 'function') updateSidebarUI();
              renderDailyExamView(root);
              return;
            }
          }
          if (currentTab === 'stickerBoard') {
            const root = document.getElementById('main-stage');
            if (root) {
              if (typeof updateSidebarUI === 'function') updateSidebarUI();
              renderStickerBoardView(root);
              return;
            }
          }
        }
        return origRender.apply(this, arguments);
      };
      window.renderStage._examHooked = true;
    }
  }

  // ---------------------------------------------------------------------------
  // 9. 부모님 칭찬스티커 · 시험 응시권 도착 실시간 축하 팝업 (PC → 패드)
  // ---------------------------------------------------------------------------
  function isBusyForGiftPopup() {
    if (typeof quizSession !== 'undefined' && quizSession && !quizSession.completed) return true;
    if (typeof gugudanSession !== 'undefined' && gugudanSession) return true;
    if (typeof spellBuilderSession !== 'undefined' && spellBuilderSession && !spellBuilderSession.completed) return true;
    if (typeof state === 'object' && state?.activePack) return true;
    const modal = document.getElementById('app-modal');
    if (modal && !modal.classList.contains('hidden')) return true;
    return false;
  }

  function checkAndShowParentGiftPopup() {
    // 서진이 비밀 금고(22_seojin_vault.js)가 연결되어 있으면 전체 화면 자동 노출 대신 비밀 금고 쪽지함에만 보관
    if (window.SeojinVault && typeof window.SeojinVault.syncFromLegacyGift === 'function') {
      window.SeojinVault.syncFromLegacyGift();
      return;
    }
    if (typeof openModal !== 'function') return;
    if (isBusyForGiftPopup()) return;

    const ex = ensureExamBoardState();
    const gift = ex.lastParentGift;
    if (!gift || !gift.id) return;
    if (getSeenGiftIds().includes(gift.id)) return;

    // 7일 이상 지난 오래된 선물은 자동 읽음 처리
    if (gift.at && Date.now() - gift.at > 7 * 24 * 60 * 60 * 1000) {
      markGiftSeenLocally(gift.id);
      return;
    }

    markGiftSeenLocally(gift.id);
    if (typeof playSfx === 'function') {
      try { playSfx('achieve'); } catch {}
    }
    if (typeof launchConfetti === 'function') {
      try { launchConfetti(false, 'SR'); } catch {}
    }

    if (gift.type === 'sticker') {
      openModal(`
        <div class="text-center py-3">
          <div class="inline-block px-3.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold mb-3">
            💌 부모님으로부터 반짝이는 칭찬 도착!
          </div>
          <div class="text-7xl mb-3 animate-bounce">${escapeHtmlSafe(gift.icon || '🌟')}</div>
          <h3 class="text-2xl font-extrabold text-slate-800 mb-2">
            ${Number(gift.num || ex.stamps)}번째 칭찬스티커를 받았어요!
          </h3>
          <div class="max-w-md mx-auto my-4 p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-pink-50 border-2 border-amber-300 text-base font-extrabold text-slate-800">
            💬 "${escapeHtmlSafe(gift.comment || '오늘도 정말 잘했어요!')}"
          </div>
          <p class="text-xs font-bold text-slate-500 mb-5">
            현재 칭찬스티커 보드: <b>${ex.stamps} / ${MAX_STAMPS}개</b> (${escapeHtmlSafe(gift.date || '')})
          </p>
          <div class="flex items-center justify-center gap-2.5 flex-wrap">
            <button type="button" onclick="closeModal(); switchTab('stickerBoard');"
              class="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold shadow cursor-pointer">
              🌟 칭찬스티커 보드 보러 가기
            </button>
            <button type="button" onclick="closeModal();"
              class="px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold cursor-pointer">
              고마워요! 닫기
            </button>
          </div>
        </div>
      `);
    } else if (gift.type === 'ticket') {
      openModal(`
        <div class="text-center py-3">
          <div class="inline-block px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold mb-3">
            💌 부모님으로부터 시험 응시권 도착!
          </div>
          <div class="text-7xl mb-3 animate-bounce">🎟️</div>
          <h3 class="text-2xl font-extrabold text-slate-800 mb-2">
            데일리 20문항 시험 응시권이 열렸어요!
          </h3>
          <div class="max-w-md mx-auto my-4 p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-sm font-extrabold text-emerald-900">
            현재 사용 가능한 응시권: <b>${ex.tickets}회</b><br/>
            기준 점수(<b>${ex.passScore}점</b>) 이상이면 귀여운 칭찬스티커를 받을 수 있어요!
          </div>
          <div class="flex items-center justify-center gap-2.5 flex-wrap">
            <button type="button" onclick="closeModal(); switchTab('dailyExamBoard');"
              class="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-extrabold shadow cursor-pointer">
              📝 데일리 시험 보러 가기
            </button>
            <button type="button" onclick="closeModal();"
              class="px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold cursor-pointer">
              나중에 보기
            </button>
          </div>
        </div>
      `);
    }
  }

  window.addEventListener('seojin:cloud-synced', () => {
    setTimeout(checkAndShowParentGiftPopup, 450);
  });

  window.addEventListener('load', () => {
    ensureExamBoardState();
    hookQuizCompletionAndRenderer();
    if (typeof updateSidebarUI === 'function') updateSidebarUI();
    if (typeof currentTab !== 'undefined' && (currentTab === 'dailyExamBoard' || currentTab === 'stickerBoard') && typeof renderStage === 'function') {
      renderStage();
    }
    setTimeout(checkAndShowParentGiftPopup, 1400);
  });
})();