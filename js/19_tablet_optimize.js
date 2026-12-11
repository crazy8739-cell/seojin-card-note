// 19. 태블릿(패드) · 모바일 전용 독립 최적화 플러그인 (한글 복구판)
// - 상단 메뉴바 클릭/터치 반응 및 왼쪽 서랍 사이드바 열기/닫기 안정화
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

      /* 태블릿 & 모바일 공통 상단 1줄 바 (iOS 노치 번짐 방지 위해 불투명 배경) */
      html.is-tablet-device .tablet-topbar {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        flex-wrap: nowrap !important;
        gap: 8px !important;
        box-sizing: border-box !important;
        position: sticky !important;
        top: 0 !important;
        z-index: 70 !important;
        width: 100% !important;
        padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 10px !important;
        background: #0f172a !important;
        border-bottom: 1px solid rgba(56, 189, 248, 0.32) !important;
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.3) !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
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

      /* 슬라이드 서랍형 왼쪽 사이드바 */
      html.is-tablet-device .app-sidebar {
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        bottom: 0 !important;
        z-index: 80 !important;
        width: min(320px, 86vw) !important;
        max-width: 320px !important;
        height: 100dvh !important;
        min-height: 100dvh !important;
        overflow-y: auto !important;
        -webkit-overflow-scrolling: touch;
        transform: translateX(-105%) !important;
        transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1) !important;
        padding-top: calc(16px + env(safe-area-inset-top, 0px)) !important;
        padding-bottom: calc(24px + env(safe-area-inset-bottom, 0px)) !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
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
        padding: 14px 16px 24px !important;
      }

      /* iOS 입력 확대 방지 및 터치 선택 제한 */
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

      @media (any-pointer: coarse) and (min-width: 900px) and (max-width: 1440px) {
        .pack-stage-10 {
          grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
          gap: 12px !important;
        }
      }

      @media (min-width: 768px) {
        html.is-tablet-device .tablet-topbar {
          padding: calc(8px + env(safe-area-inset-top, 0px)) 12px 8px !important;
        }
        html.is-tablet-device #tablet-menu-toggle-btn,
        html.is-tablet-device .tablet-sidebar-backdrop {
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
          top: calc(46px + env(safe-area-inset-top, 0px)) !important;
          left: auto !important;
          bottom: auto !important;
          z-index: 30 !important;
          width: 268px !important;
          min-width: 268px !important;
          max-width: 268px !important;
          height: calc(100dvh - 46px - env(safe-area-inset-top, 0px)) !important;
          min-height: 0 !important;
          overflow-y: auto !important;
          transform: none !important;
          transition: none !important;
          box-shadow: none !important;
          flex-shrink: 0 !important;
          padding: 12px 12px calc(18px + env(safe-area-inset-bottom, 0px)) !important;
        }
        html.is-tablet-device main {
          flex: 1 1 auto !important;
          width: auto !important;
          min-width: 0 !important;
          padding: 10px 14px 20px !important;
        }
      }

      @media (max-width: 767px) {
        html.is-tablet-device .tablet-topbar {
          padding: calc(8px + env(safe-area-inset-top, 0px)) 10px 8px !important;
          gap: 6px !important;
        }
        html.is-tablet-device .app-sidebar {
          width: min(285px, 84vw) !important;
          padding: calc(10px + env(safe-area-inset-top, 0px)) 10px calc(16px + env(safe-area-inset-bottom, 0px)) !important;
        }
        html.is-tablet-device main {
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
      }

      @media (max-width: 639px) {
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

  function isTabletOrTouchDevice() {
    try {
      const ua = navigator.userAgent || '';
      const isIPadDesktopMode = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
      const isMobileOrTabletUA = /Android|iPad|iPhone|iPod|Tablet|Silk/i.test(ua);
      const isPrimaryCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      return Boolean(isMobileOrTabletUA || isIPadDesktopMode || isPrimaryCoarse || window.innerWidth < 1024);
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
    const sidebar = document.querySelector('.app-sidebar');
    if (sidebar && !sidebar._tabletMenuDelegated) {
      sidebar._tabletMenuDelegated = true;
      sidebar.addEventListener('click', (e) => {
        const btn = e.target && e.target.closest ? e.target.closest('button[data-tab], button[onclick]') : null;
        if (!btn) return;
        const tabName = btn.dataset && btn.dataset.tab;
        if (tabName) {
          e.preventDefault();
          e.stopPropagation();
          closeTabletDrawer();
          if (typeof window.switchTab === 'function') {
            window.switchTab(tabName);
          } else {
            window.currentTab = tabName;
            if (typeof window.renderStage === 'function') window.renderStage();
          }
          return;
        }
        const onclickAttr = btn.getAttribute('onclick') || '';
        const match = onclickAttr.match(/switchTab\(\s*['"]([^'"]+)['"]\s*\)/);
        if (match && match[1]) {
          e.preventDefault();
          e.stopPropagation();
          closeTabletDrawer();
          if (typeof window.switchTab === 'function') {
            window.switchTab(match[1]);
          } else {
            window.currentTab = match[1];
            if (typeof window.renderStage === 'function') window.renderStage();
          }
          return;
        }
        setTimeout(() => closeTabletDrawer(), 60);
      });
    }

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