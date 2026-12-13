// 19. 태블릿(아이패드 프로 · 샤오신패드) & 모바일 전용 독립 최적화 플러그인
// - 아이패드 프로(iPadOS Safari)와 샤오신패드(Android Chrome/태블릿) 양쪽 모두 좌측 메뉴판 상시 고정
// - 태블릿 메뉴 버튼/배지 강제 한 줄 정렬(줄바꿈 방지)
// - 안드로이드 당겨서 새로고침(pull-to-refresh) · 가로 스와이프 뒤로가기 실수 방지
// - 구구단 숫자패드 0ms 즉시 터치 반응, 가상 키보드 자동 스크롤, 슬립 복귀 자동 클라우드 동기화
(function initTabletOptimize() {
  function injectTabletStyles() {
    if (document.getElementById('tablet-optimize-inline-css')) return;
    const style = document.createElement('style');
    style.id = 'tablet-optimize-inline-css';
    style.textContent = `
      .tablet-topbar,
      .tablet-sidebar-backdrop,
      .mobile-bottom-nav {
        display: none;
      }
      .tablet-topbar-title-short {
        display: none;
      }

      /* 태블릿/모바일 터치 하이라이트 제거 및 300ms 클릭 딜레이 차단 */
      html.is-tablet-device,
      html.is-tablet-device body {
        overscroll-behavior-y: contain;
        overscroll-behavior-x: none;
        -webkit-tap-highlight-color: transparent;
      }
      html.is-tablet-device button,
      html.is-tablet-device a,
      html.is-tablet-device label,
      html.is-tablet-device [onclick] {
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }

      #tablet-top-vault-btn.vault-has-note {
        background: rgba(244, 63, 94, 0.28) !important;
        border-color: rgba(251, 113, 133, 0.8) !important;
        color: #ffe4e6 !important;
      }
      #tablet-top-vault-btn.vault-is-active {
        background: rgba(245, 158, 11, 0.35) !important;
        border-color: rgba(251, 191, 36, 0.85) !important;
        color: #fef3c7 !important;
      }

      /* 태블릿 & 모바일 공통 상단 1줄 바 (iOS 스크롤 안개/블러 차단용 fixed 고정 + Android 0px safe-area 호환) */
      html.is-tablet-device {
        background-color: #0f172a;
      }
      html.is-tablet-device .tablet-topbar {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        flex-wrap: nowrap !important;
        gap: 8px !important;
        box-sizing: border-box !important;
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        right: 0 !important;
        z-index: 70 !important;
        width: 100% !important;
        min-height: calc(48px + env(safe-area-inset-top, 0px)) !important;
        padding: calc(6px + env(safe-area-inset-top, 0px)) 14px 6px !important;
        background: #0f172a !important;
        border-bottom: 1px solid rgba(56, 189, 248, 0.32) !important;
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.3) !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        transform: translateZ(0);
        -webkit-transform: translateZ(0);
      }
      html.is-tablet-device .app-shell {
        padding-top: calc(48px + env(safe-area-inset-top, 0px)) !important;
      }

      body:not(.theme-arcade) .tablet-topbar {
        background: #ffffff !important;
        border-bottom: 1px solid #bae6fd !important;
        box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08) !important;
      }
      body:not(.theme-arcade) .tablet-topbar .tablet-topbar-title-full,
      body:not(.theme-arcade) .tablet-topbar .tablet-topbar-title-short {
        color: #0f172a !important;
      }
      body:not(.theme-arcade) #tablet-menu-toggle-btn {
        background: #e0f2fe !important;
        border-color: #7dd3fc !important;
        color: #0369a1 !important;
      }
      body:not(.theme-arcade) #tablet-top-vault-btn {
        background: #eef2ff !important;
        border-color: #a5b4fc !important;
        color: #3730a3 !important;
      }
      body:not(.theme-arcade) #tablet-top-vault-btn.vault-has-note {
        background: #ffe4e6 !important;
        border-color: #fb7185 !important;
        color: #be123c !important;
      }

      /* iOS / Android 입력창 자동 확대 방지 및 터치 선택 제한 */
      html.is-tablet-device input,
      html.is-tablet-device textarea,
      html.is-tablet-device select {
        font-size: 16px !important;
      }
      html.is-tablet-device .q-choice,
      html.is-tablet-device .flip-card,
      html.is-tablet-device .album-card-frame,
      html.is-tablet-device .album-card-frame img,
      html.is-tablet-device .gugudan-tablet-numpad-btn,
      html.is-tablet-device #pack-rip-strip {
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
      }
      html.is-tablet-device .pack-rip-wrapper,
      html.is-tablet-device #pack-rip-strip {
        touch-action: none !important;
      }
      html.is-tablet-device #pack-rip-strip {
        min-height: 52px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      html.is-tablet-device .pack-fullscreen-overlay {
        min-height: 100dvh !important;
        height: 100dvh !important;
        overflow-y: auto !important;
        padding-top: calc(14px + env(safe-area-inset-top, 0px)) !important;
        padding-bottom: calc(28px + env(safe-area-inset-bottom, 0px)) !important;
      }
      html.is-tablet-device body.tablet-gugudan-active #main-stage section {
        padding: 16px 18px !important;
      }
      html.is-tablet-device body.tablet-gugudan-active .gugudan-tablet-numpad-btn {
        padding-top: 13px !important;
        padding-bottom: 13px !important;
        touch-action: manipulation;
        transition: transform 0.06s ease, background-color 0.06s ease;
      }
      html.is-tablet-device body.tablet-gugudan-active .gugudan-tablet-numpad-btn.is-pressed {
        transform: scale(0.94);
        filter: brightness(0.92);
      }

      /* 태블릿 가로 모드 10장 카드팩 5열 x 2행 정렬 */
      @media (any-pointer: coarse) and (min-width: 900px) and (max-width: 1440px) {
        .pack-stage-10 {
          grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
          gap: 12px !important;
        }
      }

      /* ======================================================================
         태블릿 전용 (680px 이상: 아이패드 프로 · 샤오신패드 가로/세로 모두 포함)
         - 좌측 메뉴판(.app-sidebar) 항상 고정 표시 + 메뉴 항목 1줄 강제 정렬
         ====================================================================== */
      @media (min-width: 680px) {
        html.is-tablet-device #tablet-menu-toggle-btn,
        html.is-tablet-device .tablet-sidebar-backdrop,
        html.is-tablet-device .mobile-bottom-nav {
          display: none !important;
        }
        html.is-tablet-device body.tablet-drawer-open {
          overflow: auto !important;
        }
        html.is-tablet-device .app-shell {
          display: flex !important;
          flex-direction: row !important;
          align-items: flex-start !important;
          max-width: 100% !important;
        }
        html.is-tablet-device .app-sidebar {
          position: sticky !important;
          top: calc(48px + env(safe-area-inset-top, 0px)) !important;
          left: auto !important;
          bottom: auto !important;
          z-index: 30 !important;
          width: clamp(304px, 28vw, 336px) !important;
          min-width: 304px !important;
          max-width: 336px !important;
          height: calc(100dvh - 48px - env(safe-area-inset-top, 0px)) !important;
          min-height: 0 !important;
          overflow-y: auto !important;
          -webkit-overflow-scrolling: touch;
          transform: none !important;
          transition: none !important;
          box-shadow: none !important;
          flex-shrink: 0 !important;
          padding: 10px 10px calc(20px + env(safe-area-inset-bottom, 0px)) !important;
        }
        html.is-tablet-device .app-sidebar .sidebar-title {
          font-size: 14px !important;
          white-space: nowrap !important;
        }
        html.is-tablet-device .app-sidebar .sidebar-sub {
          font-size: 11px !important;
          white-space: nowrap !important;
        }
        html.is-tablet-device #sidebar-nav .nav-btn {
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          flex-wrap: nowrap !important;
          padding: 6px 8px !important;
          font-size: 12px !important;
          line-height: 1.2 !important;
          gap: 4px !important;
          white-space: nowrap !important;
          min-width: 0 !important;
        }
        html.is-tablet-device #sidebar-nav .nav-btn > span:first-child {
          display: inline-flex !important;
          align-items: center !important;
          gap: 5px !important;
          white-space: nowrap !important;
          flex-wrap: nowrap !important;
          min-width: 0 !important;
          flex: 1 1 auto !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
        }
        html.is-tablet-device #sidebar-nav .nav-btn > span:first-child > span {
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
        }
        html.is-tablet-device #sidebar-nav .nav-badge {
          white-space: nowrap !important;
          flex-shrink: 0 !important;
          font-size: 10px !important;
          padding: 2px 5px !important;
          line-height: 1.1 !important;
        }
        html.is-tablet-device main {
          flex: 1 1 auto !important;
          width: auto !important;
          min-width: 0 !important;
          padding: 12px 16px calc(24px + env(safe-area-inset-bottom, 0px)) !important;
        }
      }

      /* ======================================================================
         스마트폰 전용 (679px 이하): 슬라이드 서랍 메뉴 + 하단 빠른 탭 바
         ====================================================================== */
      @media (max-width: 679px) {
        html.is-tablet-device .tablet-topbar {
          padding: calc(6px + env(safe-area-inset-top, 0px)) 10px 6px !important;
          gap: 6px !important;
        }
        html.is-tablet-device .app-sidebar {
          position: fixed !important;
          top: 0 !important;
          left: 0 !important;
          bottom: 0 !important;
          z-index: 80 !important;
          width: min(290px, 85vw) !important;
          max-width: 290px !important;
          height: 100dvh !important;
          min-height: 100dvh !important;
          overflow-y: auto !important;
          -webkit-overflow-scrolling: touch;
          transform: translateX(-105%) !important;
          transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1) !important;
          padding: calc(12px + env(safe-area-inset-top, 0px)) 10px calc(20px + env(safe-area-inset-bottom, 0px)) !important;
        }
        html.is-tablet-device body.tablet-drawer-open .app-sidebar {
          transform: translateX(0) !important;
          box-shadow: 12px 0 40px rgba(0, 0, 0, 0.48) !important;
        }
        html.is-tablet-device body.tablet-drawer-open {
          overflow: hidden !important;
        }
        html.is-tablet-device .tablet-sidebar-backdrop {
          display: block !important;
          position: fixed !important;
          inset: 0 !important;
          z-index: 75 !important;
          background: rgba(2, 6, 23, 0.58);
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.22s ease;
        }
        html.is-tablet-device body.tablet-drawer-open .tablet-sidebar-backdrop {
          opacity: 1 !important;
          pointer-events: auto !important;
        }
        html.is-tablet-device .app-shell {
          display: block !important;
          max-width: 100% !important;
        }
        html.is-tablet-device main {
          width: 100% !important;
          padding: 8px 8px calc(76px + env(safe-area-inset-bottom, 0px)) !important;
        }
        body.mobile-focus-mode main {
          padding-bottom: 16px !important;
        }
        .mobile-bottom-nav {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 65;
          display: flex !important;
          align-items: center;
          justify-content: space-around;
          gap: 4px;
          padding: 6px 8px calc(6px + env(safe-area-inset-bottom, 0px));
          background: #0f172a;
          border-top: 1px solid rgba(56, 189, 248, 0.3);
          box-shadow: 0 -6px 20px rgba(0, 0, 0, 0.35);
          color: #cbd5e1;
        }
        body:not(.theme-arcade) .mobile-bottom-nav {
          background: #ffffff;
          border-top: 1px solid #bae6fd;
          box-shadow: 0 -4px 16px rgba(15, 23, 42, 0.08);
          color: #475569;
        }
        body.mobile-focus-mode .mobile-bottom-nav,
        body.tablet-drawer-open .mobile-bottom-nav {
          display: none !important;
        }
        .mobile-bottom-nav .mob-nav-item.is-active {
          background: rgba(14, 165, 233, 0.22);
          color: #38bdf8;
        }
        body:not(.theme-arcade) .mobile-bottom-nav .mob-nav-item.is-active {
          background: #e0f2fe;
          color: #0284c7;
        }
        #toast-container {
          top: calc(56px + env(safe-area-inset-top, 0px)) !important;
          bottom: auto !important;
          left: 12px !important;
          right: 12px !important;
          align-items: center !important;
        }
        .tablet-topbar-title-full {
          display: none !important;
        }
        .tablet-topbar-title-short {
          display: inline-block !important;
        }
        #app-modal {
          padding: 10px !important;
        }
        #app-modal-box {
          padding: 16px !important;
          border-radius: 22px !important;
          max-height: 88dvh !important;
        }
        #albumGrid.album-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          gap: 10px !important;
        }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  injectTabletStyles();

  // 아이패드 프로(iPadOS Safari 데스크톱 모드 포함) & 샤오신패드(Android 태블릿) 정밀 감지
  function isTabletOrTouchDevice() {
    try {
      const ua = navigator.userAgent || '';
      const isIPadDesktopMode = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
      const isAndroidTabletOrMobile = /Android/i.test(ua);
      const isMobileOrTabletUA = /iPad|iPhone|iPod|Tablet|Silk|Lenovo|TB-|Xiaoxin/i.test(ua);
      const isPrimaryCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      const isAnyCoarseNoHover = window.matchMedia && window.matchMedia('(any-pointer: coarse) and (hover: none)').matches;
      return Boolean(
        isIPadDesktopMode ||
        isAndroidTabletOrMobile ||
        isMobileOrTabletUA ||
        isPrimaryCoarse ||
        isAnyCoarseNoHover ||
        window.innerWidth < 1024
      );
    } catch {
      return false;
    }
  }

  function disablePcQhdScalingOnTablet() {
    try {
      document.documentElement.style.zoom = '1';
      if (typeof window.applyUiScaleMode === 'function' && !window.applyUiScaleMode._tabletGuarded) {
        const origApply = window.applyUiScaleMode;
        window.applyUiScaleMode = function () {
          if (document.documentElement.classList.contains('is-tablet-device')) {
            document.documentElement.style.zoom = '1';
            document.body.style.zoom = '1';
            return;
          }
          return origApply.apply(this, arguments);
        };
        window.applyUiScaleMode._tabletGuarded = true;
      }
    } catch {}
  }

  function closeTabletDrawer() {
    document.body.classList.remove('tablet-drawer-open');
  }

  function toggleTabletDrawer() {
    document.body.classList.toggle('tablet-drawer-open');
  }

  function injectTopbarAndBackdrop() {
    try {
      if (!document.getElementById('tablet-topbar')) {
        const topbar = document.createElement('header');
        topbar.id = 'tablet-topbar';
        topbar.className = 'tablet-topbar';
        topbar.innerHTML = `
          <div class="flex items-center gap-2 min-w-0">
            <button type="button" id="tablet-menu-toggle-btn"
              class="px-3 py-1.5 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-200 font-extrabold text-xs sm:text-sm cursor-pointer active:scale-95 whitespace-nowrap shrink-0">
              ☰ 메뉴
            </button>
            <span class="tablet-topbar-title-full font-extrabold text-sm text-white truncate">📘 서진이의 만능 카드 노트</span>
            <span class="tablet-topbar-title-short font-extrabold text-sm text-white truncate">📘 SEAN</span>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" id="tablet-top-pack-btn"
              class="px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500/25 border border-amber-400/50 text-amber-200 text-xs font-extrabold cursor-pointer active:scale-95 whitespace-nowrap">
              🎁 <span id="tablet-top-packs">0팩</span>
            </button>
            <button type="button" id="tablet-top-vault-btn"
              class="relative px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-500/25 border border-indigo-300/50 text-indigo-100 text-xs font-extrabold cursor-pointer active:scale-95 whitespace-nowrap inline-flex items-center gap-1"
              title="서진이 비밀 금고 바로 열기">
              <span>🔐 금고</span>
              <span id="tablet-top-vault-badge" class="hidden px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] leading-none font-extrabold animate-pulse"></span>
            </button>
            <button type="button" id="tablet-top-sync-btn"
              class="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-extrabold cursor-pointer active:scale-95"
              title="클라우드 최신 데이터 불러오기">
              ☁️
            </button>
          </div>
        `;

        const shell = document.querySelector('.app-shell');
        if (shell) {
          document.body.insertBefore(topbar, shell);
        } else {
          document.body.prepend(topbar);
        }
      }

      if (!document.getElementById('tablet-sidebar-backdrop')) {
        const backdrop = document.createElement('div');
        backdrop.id = 'tablet-sidebar-backdrop';
        backdrop.className = 'tablet-sidebar-backdrop';
        backdrop.addEventListener('click', (e) => {
          e.stopPropagation();
          closeTabletDrawer();
        });
        const shell = document.querySelector('.app-shell');
        if (shell) {
          shell.appendChild(backdrop);
        } else {
          document.body.appendChild(backdrop);
        }
      }

      const toggleBtn = document.getElementById('tablet-menu-toggle-btn');
      if (toggleBtn && !toggleBtn._drawerBound) {
        toggleBtn._drawerBound = true;
        toggleBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleTabletDrawer();
        });
      }

      const packBtn = document.getElementById('tablet-top-pack-btn');
      if (packBtn && !packBtn._navBound) {
        packBtn._navBound = true;
        packBtn.addEventListener('click', () => {
          closeTabletDrawer();
          if (typeof switchTab === 'function') switchTab('pack');
        });
      }

      const vaultBtn = document.getElementById('tablet-top-vault-btn');
      if (vaultBtn && !vaultBtn._navBound) {
        vaultBtn._navBound = true;
        vaultBtn.addEventListener('click', () => {
          closeTabletDrawer();
          if (typeof switchTab === 'function') switchTab('vault');
        });
      }

      const syncBtn = document.getElementById('tablet-top-sync-btn');
      if (syncBtn && !syncBtn._navBound) {
        syncBtn._navBound = true;
        syncBtn.addEventListener('click', () => {
          if (window.CloudSync && typeof window.CloudSync.pull === 'function') {
            window.CloudSync.pull(false);
          }
        });
      }

      injectMobileBottomNav();
    } catch (err) {
      console.warn('[TabletOptimize] 상단바 구성 오류:', err);
    }
  }

  function injectMobileBottomNav() {
    if (document.getElementById('mobile-bottom-nav')) return;
    const nav = document.createElement('nav');
    nav.id = 'mobile-bottom-nav';
    nav.className = 'mobile-bottom-nav';
    nav.setAttribute('aria-label', '모바일 빠른 메뉴');

    const items = [
      { tab: 'dailyHub', icon: '🌟', label: '미션' },
      { tab: 'dailyExamBoard', icon: '📝', label: '시험', hasDot: true },
      { tab: 'stickerBoard', icon: '🐣', label: '스티커' },
      { tab: 'album', icon: '🃏', label: '앨범' },
      { tab: 'dashboard', icon: '📈', label: '현황' },
    ];

    nav.innerHTML = items.map((it) => `
      <button type="button" data-mob-tab="${it.tab}"
        class="mob-nav-item relative flex flex-col items-center justify-center flex-1 py-1.5 rounded-xl transition cursor-pointer active:scale-95">
        <span class="text-lg leading-none">${it.icon}</span>
        <span class="text-[11px] font-extrabold mt-1 leading-none">${it.label}</span>
        ${it.hasDot ? '<span id="mob-exam-ticket-dot" class="hidden absolute top-1 right-3 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900"></span>' : ''}
      </button>
    `).join('');

    nav.querySelectorAll('.mob-nav-item').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tab = btn.dataset.mobTab;
        closeTabletDrawer();
        if (tab && typeof switchTab === 'function') switchTab(tab);
      });
    });

    document.body.appendChild(nav);
  }

  function updateMobileFocusMode() {
    try {
      const inQuiz = typeof quizSession !== 'undefined' && Boolean(quizSession) && !quizSession.completed;
      const inGugudan = typeof gugudanSession !== 'undefined' && Boolean(gugudanSession);
      const inSpell = typeof spellBuilderSession !== 'undefined' && Boolean(spellBuilderSession) && !spellBuilderSession.completed;
      const inFlagStudy = typeof flagStudySession !== 'undefined' && Boolean(flagStudySession);
      const inPack = typeof state === 'object' && Boolean(state && state.activePack);
      document.body.classList.toggle('mobile-focus-mode', inQuiz || inGugudan || inSpell || inFlagStudy || inPack);
    } catch {}
  }

  function syncTabletTopbarStats() {
    try {
      const packEl = document.getElementById('tablet-top-packs');
      if (packEl && typeof state === 'object' && state) {
        packEl.textContent = `${state.packs || 0}팩`;
      }

      const vaultBtn = document.getElementById('tablet-top-vault-btn');
      const vaultBadge = document.getElementById('tablet-top-vault-badge');
      const unreadNotes = Array.isArray(state?.seojinVault?.notes) ? state.seojinVault.notes.length : 0;
      const isVaultTab = typeof currentTab !== 'undefined' && currentTab === 'vault';

      if (vaultBadge) {
        if (unreadNotes > 0) {
          vaultBadge.textContent = `💌${unreadNotes}`;
          vaultBadge.classList.remove('hidden');
        } else {
          vaultBadge.classList.add('hidden');
        }
      }
      if (vaultBtn) {
        vaultBtn.classList.toggle('vault-has-note', unreadNotes > 0);
        vaultBtn.classList.toggle('vault-is-active', isVaultTab);
      }

      const activeTab = typeof currentTab !== 'undefined' ? currentTab : '';
      document.querySelectorAll('#mobile-bottom-nav .mob-nav-item').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.mobTab === activeTab);
      });
      const ticketDot = document.getElementById('mob-exam-ticket-dot');
      if (ticketDot) {
        const hasTickets = (state?.dailyExam?.tickets || 0) > 0;
        ticketDot.classList.toggle('hidden', !hasTickets);
      }
    } catch {}
  }

  function decorateGugudanForTablet() {
    updateMobileFocusMode();
    syncTabletTopbarStats();
    const isGugudanActive = Boolean(document.getElementById('gugudan-answer-display'));
    document.body.classList.toggle('tablet-gugudan-active', isGugudanActive);
    if (!isGugudanActive) return;

    const stage = document.getElementById('main-stage');
    if (!stage) return;

    stage.querySelectorAll('button[onclick]').forEach((btn) => {
      const code = btn.getAttribute('onclick') || '';
      if (
        code.startsWith('pressGugudanDigit(') ||
        code.startsWith('backspaceGugudanDigit(') ||
        code.startsWith('submitGugudanAnswer(')
      ) {
        btn.classList.add('gugudan-tablet-numpad-btn');
        if (!code.startsWith('pressGugudanDigit(')) {
          btn.classList.add('is-action');
        }
      }
    });
  }

  function bindInstantGugudanNumpadTouch() {
    const stage = document.getElementById('main-stage');
    if (!stage || stage._tabletNumpadBound) return;
    stage._tabletNumpadBound = true;

    stage.addEventListener(
      'touchstart',
      (e) => {
        if (!document.documentElement.classList.contains('is-tablet-device')) return;
        const btn = e.target && e.target.closest ? e.target.closest('button[onclick]') : null;
        if (!btn) return;
        const code = btn.getAttribute('onclick') || '';

        const digitMatch = code.match(/^pressGugudanDigit\((\d)\)$/);
        if (digitMatch && typeof window.pressGugudanDigit === 'function') {
          e.preventDefault();
          btn.classList.add('is-pressed');
          setTimeout(() => btn.classList.remove('is-pressed'), 90);
          window.pressGugudanDigit(Number(digitMatch[1]));
          return;
        }
        if (code === 'backspaceGugudanDigit()' && typeof window.backspaceGugudanDigit === 'function') {
          e.preventDefault();
          btn.classList.add('is-pressed');
          setTimeout(() => btn.classList.remove('is-pressed'), 90);
          window.backspaceGugudanDigit();
          return;
        }
        if (code === 'submitGugudanAnswer()' && typeof window.submitGugudanAnswer === 'function') {
          e.preventDefault();
          btn.classList.add('is-pressed');
          setTimeout(() => btn.classList.remove('is-pressed'), 90);
          window.submitGugudanAnswer();
        }
      },
      { passive: false }
    );
  }

  function bindKeyboardAutoScroll() {
    document.addEventListener(
      'focusin',
      (e) => {
        if (!document.documentElement.classList.contains('is-tablet-device')) return;
        const el = e.target;
        if (!el || !/^(INPUT|TEXTAREA|SELECT)$/i.test(el.tagName)) return;
        setTimeout(() => {
          try {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } catch {}
        }, 280);
      },
      true
    );
  }

  function bindPackRipTouchGuard() {
    document.addEventListener(
      'touchmove',
      (e) => {
        if (e.target && e.target.closest && e.target.closest('#pack-rip-strip, .pack-rip-wrapper')) {
          e.preventDefault();
        }
      },
      { passive: false }
    );
  }

  function hookAppLifecycle() {
    if (typeof window.switchTab === 'function' && !window.switchTab._tabletHooked) {
      const origSwitchTab = window.switchTab;
      window.switchTab = function () {
        closeTabletDrawer();
        return origSwitchTab.apply(this, arguments);
      };
      window.switchTab._tabletHooked = true;
    }

    if (typeof window.updateSidebarUI === 'function' && !window.updateSidebarUI._tabletHooked) {
      const origUpdate = window.updateSidebarUI;
      window.updateSidebarUI = function () {
        const res = origUpdate.apply(this, arguments);
        syncTabletTopbarStats();
        return res;
      };
      window.updateSidebarUI._tabletHooked = true;
    }

    if (typeof window.renderStage === 'function' && !window.renderStage._tabletHooked) {
      const origRender = window.renderStage;
      window.renderStage = function () {
        const res = origRender.apply(this, arguments);
        decorateGugudanForTablet();
        return res;
      };
      window.renderStage._tabletHooked = true;
    }
  }

  function unlockTouchAudio() {
    const unlock = () => {
      try {
        if (typeof getAudioCtx === 'function') {
          const ctx = getAudioCtx();
          if (ctx && ctx.state === 'suspended') ctx.resume();
        }
      } catch {}
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('pointerdown', unlock, { passive: true });
  }

  function bindTabletResumeSync() {
    const syncNow = () => {
      if (window.CloudSync && typeof window.CloudSync.pull === 'function') {
        window.CloudSync.pull(true);
      }
    };
    window.addEventListener('pageshow', syncNow);
    window.addEventListener('online', () => {
      setTimeout(syncNow, 600);
    });
    window.addEventListener('seojin:cloud-synced', syncTabletTopbarStats);
  }

  function applyDeviceClass() {
    if (isTabletOrTouchDevice()) {
      document.documentElement.classList.add('is-tablet-device');
      disablePcQhdScalingOnTablet();
      injectTopbarAndBackdrop();
    } else {
      document.documentElement.classList.remove('is-tablet-device');
      closeTabletDrawer();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    injectTabletStyles();
    applyDeviceClass();
    hookAppLifecycle();
    syncTabletTopbarStats();
  });

  window.addEventListener('load', () => {
    injectTabletStyles();
    applyDeviceClass();
    hookAppLifecycle();
    syncTabletTopbarStats();
    decorateGugudanForTablet();
    bindInstantGugudanNumpadTouch();
    bindKeyboardAutoScroll();
    bindPackRipTouchGuard();
    unlockTouchAudio();
    bindTabletResumeSync();
  });

  window.addEventListener('resize', applyDeviceClass);
})();
