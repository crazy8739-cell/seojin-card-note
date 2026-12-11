// 9. 사이드바 · 탭 전환 · 연습 홈
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
/*************************************************************************
 * 9. 화면 렌더링 (사이드바 + 중앙 스테이지)
 *************************************************************************/
function updateSidebarUI() {
  try {
    const safeState = (typeof state === 'object' && state) ? state : {};
    const album = typeof loadAlbum === 'function' ? (loadAlbum() || {}) : {};
    const albumKinds = Object.keys(album || {}).length;
    const notesList = Array.isArray(safeState.wrongNotes) ? safeState.wrongNotes : [];
    const unreviewedWrong = notesList.filter(w => w && !w.reviewed).length;
    const learned250 = (typeof HANJA_250 !== 'undefined' && Array.isArray(HANJA_250) && typeof isMasteredStat === 'function')
      ? HANJA_250.filter(h => isMasteredStat(safeState.hanjaStats?.[h.char])).length
      : 0;

    const qPerPack = (typeof QUESTIONS_PER_PACK === 'number' && QUESTIONS_PER_PACK > 0) ? QUESTIONS_PER_PACK : 25;
    const solvedSince = Number(safeState.solvedSinceLastPack) || 0;
    const progText = document.getElementById('sidebar-pack-progress-text');
    const progBar = document.getElementById('sidebar-pack-progress-bar');
    if (progText) progText.textContent = `${solvedSince} / ${qPerPack}문제`;
    if (progBar) progBar.style.width = `${Math.min(100, (solvedSince / qPerPack) * 100)}%`;

    const newsBadge = document.getElementById('sidebar-daily-news-badge');
    const newsTitle = document.getElementById('sidebar-daily-news-title');
    if (newsBadge && newsTitle && typeof getDailyDoneMap === 'function' && typeof DAILY_MODULE_META !== 'undefined' && Array.isArray(DAILY_MODULE_META)) {
      const doneMap = getDailyDoneMap() || {};
      const doneCnt = DAILY_MODULE_META.filter(m => doneMap[m.key]).length;
      const m = typeof getTodayNewsMission === 'function' ? (getTodayNewsMission() || { title: '오늘의 미션' }) : { title: '오늘의 미션' };
      newsBadge.textContent = doneMap.news ? `${doneCnt}/5 ✅` : `필수 ${doneCnt}/5`;
      newsBadge.className = `px-2 py-0.5 rounded-full text-xs font-extrabold ${doneMap.news ? 'bg-emerald-600 text-white' : 'bg-rose-500 text-white animate-pulse'}`;
      newsTitle.textContent = doneMap.news ? `신문 완료 · 보너스 ${Math.max(0, doneCnt - 1)}/4` : `📌 ${m.title}`;
    }

    const packCountEl = document.getElementById('sidebar-pack-count');
    const packCtaEl = document.getElementById('sidebar-pack-cta');
    if (packCountEl) {
      packCountEl.textContent = safeState.activePack && Array.isArray(safeState.activePack.flipped) && safeState.activePack.flipped.some(f => !f)
        ? `개봉 중! (+${safeState.packs || 0}팩)`
        : `${safeState.packs || 0}팩`;
    }
    if (packCtaEl) {
      packCtaEl.textContent = safeState.activePack && Array.isArray(safeState.activePack.flipped) && safeState.activePack.flipped.some(f => !f) ? '이어서!' : '열기!';
    }

    const wrongBadge = document.getElementById('sidebar-wrong-badge');
    if (wrongBadge) wrongBadge.textContent = `${unreviewedWrong}`;

    const badge250 = document.getElementById('sidebar-250-badge');
    if (badge250) badge250.textContent = `${learned250}/250`;

    const engBadge = document.getElementById('sidebar-eng-badge');
    if (engBadge && typeof ENGLISH_WORDS !== 'undefined' && Array.isArray(ENGLISH_WORDS) && typeof isMasteredStat === 'function') {
      const learnedEng = ENGLISH_WORDS.filter(w => isMasteredStat(safeState.englishStats?.[w.word])).length;
      engBadge.textContent = `${learnedEng}/${ENGLISH_WORDS.length}`;
    }

    const sbBadge = document.getElementById('sidebar-sb-badge');
    if (sbBadge) {
      sbBadge.textContent = `Lv${safeState.spellBuilderUnlockedLevel || 1}`;
    }

    const korBadge = document.getElementById('sidebar-kor-badge');
    if (korBadge && typeof getAllKoreanItems === 'function' && typeof isMasteredStat === 'function') {
      const allKor = getAllKoreanItems() || [];
      const learnedKor = allKor.filter(k => isMasteredStat(safeState.koreanStats?.[k.id])).length;
      korBadge.textContent = `${learnedKor}/${allKor.length}`;
    }

    const idiomBadge = document.getElementById('sidebar-idiom-badge');
    if (idiomBadge && typeof IDIOM_LIST !== 'undefined' && Array.isArray(IDIOM_LIST) && typeof isMasteredStat === 'function') {
      const learnedIdiom = IDIOM_LIST.filter(x => isMasteredStat(safeState.idiomStats?.[x.id])).length;
      idiomBadge.textContent = `${learnedIdiom}/${IDIOM_LIST.length}`;
    }

    const guguBadge = document.getElementById('sidebar-gugudan-badge');
    if (guguBadge) {
      const best = safeState.gugudanStats?.bestStreak || 0;
      guguBadge.textContent = `최고 ${best}연속`;
    }

    const histBadge = document.getElementById('sidebar-hist-badge');
    if (histBadge && typeof KOREAN_HISTORY !== 'undefined' && Array.isArray(KOREAN_HISTORY) && typeof isMasteredStat === 'function') {
      const learnedHist = KOREAN_HISTORY.filter(h => isMasteredStat(safeState.historyStats?.[h.id])).length;
      histBadge.textContent = `${learnedHist}/${KOREAN_HISTORY.length}`;
    }

    const flagBadge = document.getElementById('sidebar-flag-badge');
    if (flagBadge && typeof getCountriesPool === 'function') {
      const allC = getCountriesPool() || [];
      const learnedFlags = allC.filter(c => (safeState.flagStats?.[c.code]?.correct || 0) >= 1).length;
      flagBadge.textContent = `${learnedFlags}/${allC.length}`;
    }

    if (typeof getSectionCycle === 'function' && typeof SECTION_META !== 'undefined' && SECTION_META) {
      const cyc = getSectionCycle() || {};
      const doneCount = Object.keys(SECTION_META).filter(k => cyc[k]).length;
      const cycCountEl = document.getElementById('sidebar-cycle-count');
      if (cycCountEl) cycCountEl.textContent = `${doneCount}/5 · ${safeState.cycleRounds || 0}R`;

      Object.keys(SECTION_META).forEach(k => {
        const pill = document.getElementById(`cycle-pill-${k}`);
        if (pill) {
          pill.className = cyc[k]
            ? 'py-1 rounded-lg bg-emerald-500 text-white font-extrabold cursor-pointer'
            : 'py-1 rounded-lg bg-white border border-slate-200 text-slate-500 hover:border-skyNote-400 cursor-pointer';
          pill.textContent = cyc[k] ? `${SECTION_META[k].label}✓` : SECTION_META[k].label;
        }
        const stEl = document.getElementById(`sec-status-${k}`);
        if (stEl) {
          if (cyc[k]) {
            stEl.textContent = '완료✓';
            stEl.className = 'text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700';
          } else {
            stEl.textContent = k === 'hanja' ? '도전 가능' : '';
            stEl.className = k === 'hanja'
              ? 'text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-skyNote-100 text-skyNote-700'
              : 'hidden';
          }
        }
      });
    }

    const albumBadge = document.getElementById('sidebar-album-badge');
    if (albumBadge && typeof getAlbumTotalValueKrw === 'function' && typeof formatKrw === 'function') {
      const totalVal = getAlbumTotalValueKrw();
      albumBadge.textContent = (safeState.showCardPrices !== false && totalVal > 0) ? `${albumKinds}종 · ${formatKrw(totalVal)}` : `${albumKinds}종`;
    }

    const drTotalEl = document.getElementById('sidebar-daily-review-total');
    const drDetailEl = document.getElementById('sidebar-daily-review-detail');
    if (drTotalEl && drDetailEl && typeof getDueItemsBySubject === 'function') {
      const due = getDueItemsBySubject() || { hanja: [], english: [], korean: [], idiom: [], history: [], flags: [], daily: [] };
      const totalDue = (due.hanja?.length || 0) + (due.english?.length || 0) + (due.korean?.length || 0) + (due.idiom?.length || 0) + (due.history?.length || 0) + (due.flags?.length || 0) + (due.daily?.length || 0);
      drTotalEl.textContent = `${totalDue}`;
      if (totalDue === 0) {
        drDetailEl.textContent = '오늘 복습할 문제가 없어요';
      } else {
        const parts = [];
        if (due.hanja?.length) parts.push(`한자 ${due.hanja.length}`);
        if (due.english?.length) parts.push(`영어 ${due.english.length}`);
        if (due.korean?.length) parts.push(`국어 ${due.korean.length}`);
        if (due.idiom?.length) parts.push(`성어 ${due.idiom.length}`);
        if (due.history?.length) parts.push(`한국사 ${due.history.length}`);
        if (due.daily?.length) parts.push(`데일리 ${due.daily.length}`);
        if (due.flags?.length) parts.push(`국기 ${due.flags.length}`);
        drDetailEl.textContent = parts.join(' · ');
      }
    }

    const autoBkBtn = document.getElementById('sidebar-autobackup-btn');
    if (autoBkBtn && autoBkBtn.parentNode && !document.getElementById('sidebar-admin-mode-btn')) {
      const adminBtn = document.createElement('button');
      adminBtn.id = 'sidebar-admin-mode-btn';
      adminBtn.type = 'button';
      adminBtn.onclick = () => { if (typeof toggleGlobalAdminMode === 'function') toggleGlobalAdminMode(); };
      autoBkBtn.parentNode.insertBefore(adminBtn, autoBkBtn);
    }
    const adminModeBtn = document.getElementById('sidebar-admin-mode-btn');
    if (adminModeBtn) {
      const activeAdmin = typeof isAdminAuthenticated === 'function' && isAdminAuthenticated();
      adminModeBtn.textContent = activeAdmin ? '🛠️ 관리자 모드: ON (클릭 시 OFF)' : '🔐 관리자 모드: OFF';
      adminModeBtn.className = `w-full mb-1.5 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer transition ${
        activeAdmin
          ? 'bg-amber-100 hover:bg-amber-200 border-amber-400 text-amber-900'
          : 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'
      }`;
    }
    if (autoBkBtn) {
      autoBkBtn.textContent = `💾 세션 완료 시 자동 백업: ${safeState.autoBackupOnFinish ? 'ON' : 'OFF'}`;
      autoBkBtn.className = `w-full mb-1.5 py-1 rounded-xl border text-xs font-extrabold cursor-pointer transition ${
        safeState.autoBackupOnFinish
          ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
      }`;
    }

    const poolStatusEl = document.getElementById('sidebar-pool-status');
    if (poolStatusEl) {
      poolStatusEl.textContent = (typeof usingExternalJsPool !== 'undefined' && usingExternalJsPool) ? 'pokemon_cards.js 연동' : '자동 저장 중';
    }

    const totalSolvedEl = document.getElementById('sidebar-total-solved');
    if (totalSolvedEl) totalSolvedEl.textContent = `누적 ${safeState.totalSolved || 0}문제`;

    const streakBadge = document.getElementById('sidebar-streak-badge');
    if (streakBadge && typeof getStudyStreakDays === 'function') streakBadge.textContent = `🔥 ${getStudyStreakDays()}일`;

    const backupAlertEl = document.getElementById('sidebar-backup-alert');
    if (backupAlertEl && typeof getDaysSinceLastBackup === 'function' && typeof BACKUP_REMIND_DAYS !== 'undefined') {
      const days = getDaysSinceLastBackup();
      if (days >= BACKUP_REMIND_DAYS) {
        backupAlertEl.textContent = safeState.lastBackupAt
          ? `⚠️ 백업한 지 ${days}일 지났어요!`
          : `⚠️ ${days}일째 백업 전이에요! 백업을 권장해요`;
        backupAlertEl.classList.remove('hidden');
      } else {
        backupAlertEl.classList.add('hidden');
      }
    }

    const curTab = typeof currentTab !== 'undefined' ? currentTab : '';
    document.querySelectorAll('#sidebar-nav .nav-btn').forEach(btn => {
      const active = btn.dataset.tab === curTab;
      btn.className = `nav-btn w-full flex items-center justify-between px-3 py-2 rounded-xl font-extrabold text-[13px] transition cursor-pointer ${
        active
          ? 'bg-skyNote-500 text-white shadow-sm'
          : 'bg-transparent hover:bg-white text-slate-700'
      }`;
      const badge = btn.querySelector('.nav-badge');
      if (badge) {
        const isWrongAlert = btn.dataset.tab === 'wrong' && unreviewedWrong > 0;
        if (active) {
          badge.className = 'nav-badge text-[11px] px-2 py-0.5 rounded-full bg-white/20 text-white';
        } else if (isWrongAlert) {
          badge.className = 'nav-badge text-[11px] px-2 py-0.5 rounded-full bg-rose-500 text-white';
        } else {
          badge.className = 'nav-badge text-[11px] px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-600';
        }
      }
    });
  } catch (err) {
    console.warn('[Shell] 사이드바 UI 갱신 중 오류:', err);
  }
}

function switchTab(tab) {
  try {
    if (typeof stopGugudanTimer === 'function') stopGugudanTimer();
    if (typeof stopMockTimer === 'function') stopMockTimer();
    if (typeof stopFlagTimer === 'function') stopFlagTimer();
  } catch {}
  if (typeof gugudanSession !== 'undefined') gugudanSession = null;
  if (typeof spellBuilderSession !== 'undefined') spellBuilderSession = null;
  if (typeof flagStudySession !== 'undefined') flagStudySession = null;
  if (typeof flagMatchSession !== 'undefined') flagMatchSession = null;
  currentTab = tab;
  if (typeof quizSession !== 'undefined') quizSession = null;
  document.body.classList.remove('tablet-drawer-open');
  updateSidebarUI();
  renderStage();
}

function renderStage() {
  const root = document.getElementById('main-stage');
  if (!root) return;
  updateSidebarUI();

  if (typeof gugudanSession !== 'undefined' && gugudanSession) {
    if (typeof renderGugudanRunner === 'function') renderGugudanRunner(root);
    return;
  }

  if (typeof spellBuilderSession !== 'undefined' && spellBuilderSession) {
    if (typeof renderSpellBuilderRunner === 'function') renderSpellBuilderRunner(root);
    return;
  }

  if (typeof flagStudySession !== 'undefined' && flagStudySession) {
    if (typeof renderFlagStudyRunner === 'function') renderFlagStudyRunner(root);
    return;
  }

  if (typeof flagMatchSession !== 'undefined' && flagMatchSession) {
    if (typeof renderFlagMatchRunner === 'function') renderFlagMatchRunner(root);
    return;
  }

  if (typeof quizSession !== 'undefined' && quizSession) {
    if (typeof renderQuizRunner === 'function') renderQuizRunner(root);
    return;
  }

  const curTab = typeof currentTab !== 'undefined' ? currentTab : '';
  const newsDone = typeof isDailyNewsDoneToday === 'function' ? isDailyNewsDoneToday() : true;
  const bypassed = typeof dailyNewsBypassedForSession !== 'undefined' ? Boolean(dailyNewsBypassedForSession) : false;

  if (!curTab || curTab === 'home' || curTab === 'dailyHub') {
    if (typeof renderDailyHub === 'function') {
      renderDailyHub(root, !newsDone && !bypassed);
    }
    return;
  }

  if (!newsDone && !bypassed && curTab !== 'album' && curTab !== 'dashboard') {
    if (typeof renderDailyNewsGate === 'function') renderDailyNewsGate(root);
    return;
  }

  if (['album', 'pack'].includes(curTab) && typeof cardPoolReady !== 'undefined' && !cardPoolReady) {
    if (typeof loadCardPoolForTab === 'function') loadCardPoolForTab(root);
    return;
  }
  if (curTab === 'practice') renderPracticeHome(root);
  else if (curTab === 'english' && typeof renderEnglishHome === 'function') renderEnglishHome(root);
  else if (curTab === 'spellbuilder' && typeof renderEnglishHome === 'function') { englishSubTab = 'SPELLBUILDER'; renderEnglishHome(root); }
  else if (curTab === 'flags' && typeof renderFlagQuizHome === 'function') renderFlagQuizHome(root);
  else if (curTab === 'korean' && typeof renderKoreanHome === 'function') renderKoreanHome(root);
  else if (curTab === 'idiom' && typeof renderIdiomHome === 'function') renderIdiomHome(root);
  else if (curTab === 'gugudan' && typeof renderGugudanHome === 'function') renderGugudanHome(root);
  else if (curTab === 'history' && typeof renderHistoryHome === 'function') renderHistoryHome(root);
  else if (curTab === 'dashboard' && typeof renderDashboardView === 'function') renderDashboardView(root);
  else if (curTab === 'wrong') {
    if (typeof renderWrongNotes === 'function') renderWrongNotes(root);
    else if (typeof renderWrongNoteView === 'function') renderWrongNoteView(root);
  }
  else if (curTab === 'check250' && typeof renderCheck250View === 'function') renderCheck250View(root);
  else if (curTab === 'mock' && typeof renderMockHome === 'function') renderMockHome(root);
  else if (curTab === 'pack' && typeof renderPackOpeningView === 'function') renderPackOpeningView(root);
  else if (curTab === 'album' && typeof renderAlbumView === 'function') renderAlbumView(root);
}

function renderPracticeHome(root) {
  const seen180 = (typeof HANJA_180 !== 'undefined' && Array.isArray(HANJA_180))
    ? HANJA_180.filter(h => (state.hanjaStats?.[h.char]?.seen || 0) > 0).length
    : 0;
  const qPerPack = (typeof QUESTIONS_PER_PACK === 'number' && QUESTIONS_PER_PACK > 0) ? QUESTIONS_PER_PACK : 25;
  root.innerHTML = `
    <section class="bg-white rounded-3xl border-2 border-skyNote-200 p-8 shadow-sm">
      <div class="flex items-start justify-between flex-wrap gap-4 mb-6">
        <div>
          <span class="inline-block px-3 py-1 rounded-full bg-skyNote-100 text-skyNote-700 text-xs font-extrabold mb-2">준5급 30자 + 5급 150자 · 총 180자 전용</span>
          ${typeof renderSectionLockBanner === 'function' ? renderSectionLockBanner('hanja') : ''}${typeof getHanjaOrderNoticeHtml === 'function' ? getHanjaOrderNoticeHtml('practice') : ''}<h2 class="text-3xl font-extrabold text-slate-800">✏️ 서진이의 한자 연습</h2>
          <p class="text-base font-bold text-slate-500 mt-1">덜 만난 한자부터 자동으로 나오고, 25문제를 풀 때마다 포켓몬 카드팩 1개를 받아요!</p>
        </div>
        <div class="bg-skyNote-50 border border-skyNote-200 rounded-2xl px-5 py-3 text-right">
          <div class="text-xs font-extrabold text-skyNote-600">180자 만난 진도</div>
          <div class="text-2xl font-extrabold text-slate-800">${seen180} / 180자</div>
        </div>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-7">
        ${[5, 10, 15, 20].map(n => `
          <button onclick="startPracticeSession(${n})" class="group p-6 rounded-3xl bg-gradient-to-b from-skyNote-50 to-white border-2 border-skyNote-200 hover:border-skyNote-500 hover:shadow-lg transition text-center cursor-pointer">
            <div class="text-4xl font-extrabold text-skyNote-600 group-hover:scale-110 transition mb-2">${n}문제</div>
            <div class="text-sm font-extrabold text-amber-600">🎁 ${n >= qPerPack ? `🎁 +${Math.floor(n / qPerPack)}팩 지급` : `📈 누적 +${n}/${qPerPack} 진행`}</div>
            <div class="text-xs font-bold text-slate-400 mt-1">6가지 유형 골고루</div>
          </button>
        `).join('')}
      </div>

      <div class="bg-skyNote-50/70 rounded-2xl p-5 border border-skyNote-100">
        <div class="font-extrabold text-slate-700 mb-2">💡 서진이 연습 규칙</div>
        <ul class="text-sm font-bold text-slate-600 space-y-1.5">
          <li>• 숫자 키 <b>1 ~ 4</b>로 보기를 고르고, <b>Enter / Space</b>로 다음 문제로 넘어갈 수 있어요.</li>
          <li>• 틀리면 정답과 쉬운 이유를 보고 <b>같은 문제를 바로 다시 풀기</b> 할 수 있어요.</li>
          <li>• 틀린 문제는 자동으로 <b>오답노트</b>에 저장되어 언제든 복습할 수 있어요.</li>
        </ul>
      </div>
    </section>
  `;
}

function startPracticeSession(count) {
  if (typeof isSectionLocked === 'function' && isSectionLocked('hanja')) {
    const rem = getRemainingSections().map(k => SECTION_META[k].label).join(', ');
    showToast(`🔒 이번 라운드 [한문] 완료! 남은 섹션(${rem})을 먼저 풀어 주세요.`, 'amber');
    return;
  }
  if (typeof canStartHanjaSubMode === 'function' && !canStartHanjaSubMode('practice')) {
    showToast('🔒 이번 라운드 한문은 [사자·고사성어]를 먼저 클리어해야 해요!', 'amber');
    return;
  }
  const questions = generatePracticeQuestions(count);
  quizSession = {
    mode: 'practice',
    title: `한자 연습 (${count}문제)`,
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