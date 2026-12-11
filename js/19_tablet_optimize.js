// 19. 태블릿(패드) · 모바일 전용 독립 최적화 플러그인 (v4)
// - iOS 상단 노치 영역 흐림(backdrop-filter) 제거 및 불투명 네이티브 헤더 적용
// - 모바일 서랍 사이드바 상단 타이틀/카드팩/오늘 미션 버튼 겹침·줄바꿈 완벽 해결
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

      /* 태블릿 & 모바일 공통 상단 1줄 바 (iOS 흐림 번짐 현상 방지를 위해 불투명 배경 사용) */
      html.is-tablet-device .tablet-topbar {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        flex-wrap: nowrap !important;
        gap: 8px !important;
        box-sizing: border-box !important;
        position: sticky !important;
        top: 0 !important;
        z-index: 40 !important;
        width: 100% !important;
        padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 10px !important;
        background: #0f172a !important;
        border-bottom: 1px solid rgba(56, 189, 248, 0.35) !important;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35) !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      @media (max-width: 1024px) {
        .tablet-topbar {
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          flex-wrap: nowrap !important;
          gap: 8px !important;
          box-sizing: border-box !important;
          position: sticky !important;
          top: 0 !important;
          z-index: 40 !important;
          width: 100% !important;
          padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 10px !important;
          background: #0f172a !important;
          border-bottom: 1px solid rgba(56, 189, 248, 0.35) !important;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35) !important;
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
        }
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

      html.is-tablet-device .app-sidebar {
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        bottom: 0 !important;
        z-index: 60 !important;
        width: min(320px, 86vw) !important;
        max-width: 320px !important;
        height: 100dvh !important;
        min-height: 100dvh !important;
        overflow-y: auto !important;
        -webkit-overflow-scrolling: touch;
        transform: translateX(-105%) !important;
        transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1) !important;
        padding-top: calc(18px + env(safe-area-inset-top, 0px)) !important;
        padding-bottom: calc(28px + env(safe-area-inset-bottom, 0px)) !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      @media (max-width: 1024px) {
        .app-sidebar {
          position: fixed !important;
          top: 0 !important;
          left: 0 !important;
          bottom: 0 !important;
          z-index: 60 !important;
          width: min(310px, 86vw) !important;
          max-width: 310px !important;
          height: 100dvh !important;
          min-height: 100dvh !important;
          overflow-y: auto !important;
          -webkit-overflow-scrolling: touch;
          transform: translateX(-105%) !important;
          transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1) !important;
        }
        body.tablet-drawer-open .app-sidebar {
          transform: translateX(0) !important;
          box-shadow: 12px 0 40px rgba(0, 0, 0, 0.48) !important;
        }
        .app-shell {
          display: block !important;
          max-width: 100% !important;
        }
        main {
          width: 100% !important;
        }
      }
      html.is-tablet-device body.tablet-drawer-open .app-sidebar {
        transform: translateX(0) !important;
        box-shadow: 12px 0 40px rgba(0, 0, 0, 0.48) !important;
      }
      html.is-tablet-device body.tablet-drawer-open {
        overflow: hidden !important;
      }

      html.is-tablet-device .app-sidebar #sidebar-daily-news-badge {
        white-space: nowrap !important;
        flex-shrink: 0 !important;
      }

      html.is-tablet-device .tablet-sidebar-backdrop {
        display: block !important;
        position: fixed !important;
        inset: 0 !important;
        z-index: 50 !important;
        background: rgba(2, 6, 23, 0.62);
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

      /* 터치 UX · iOS 자동 확대 방지 · 꾹 누르기 차단 */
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

      /* 태블릿(768px 이상 · 아이패드/갤럭시 탭) 적당한 컴팩트화 */
      @media (min-width: 768px) {
        html.is-tablet-device .tablet-topbar {
          padding: calc(8px + env(safe-area-inset-top, 0px)) 12px 8px !important;
        }
        html.is-tablet-device .app-sidebar {
          width: min(300px, 82vw) !important;
          padding: calc(16px + env(safe-area-inset-top, 0px)) 12px calc(18px + env(safe-area-inset-bottom, 0px)) !important;
        }
        html.is-tablet-device .app-sidebar .bg-gradient-to-br {
          padding: 10px 12px !important;
          margin-bottom: 7px !important;
        }
        html.is-tablet-device .app-sidebar .sidebar-title {
          font-size: 14.5px !important;
        }
        html.is-tablet-device .app-sidebar .sidebar-sub {
          font-size: 11px !important;
        }
        html.is-tablet-device #sidebar-nav > div {
          padding: 5px 6px !important;
        }
        html.is-tablet-device #sidebar-nav .nav-btn {
          padding: 7px 11px !important;
          font-size: 14px !important;
          line-height: 1.28 !important;
        }
        html.is-tablet-device #sidebar-nav .nav-badge {
          font-size: 11px !important;
          padding: 1px 7px !important;
        }

        html.is-tablet-device main {
          padding: 10px 14px 20px !important;
        }
        html.is-tablet-device #main-stage section,
        html.is-tablet-device #activity-log-report-box {
          padding: 18px !important;
          border-radius: 22px !important;
        }
        html.is-tablet-device #main-stage .space-y-6 > * + * {
          margin-top: 14px !important;
        }
        html.is-tablet-device #main-stage .p-9,
        html.is-tablet-device #main-stage .p-8,
        html.is-tablet-device #main-stage .p-7 {
          padding: 18px !important;
          border-radius: 22px !important;
        }
        html.is-tablet-device #main-stage .p-6,
        html.is-tablet-device #main-stage .p-5 {
          padding: 13px 15px !important;
          border-radius: 18px !important;
        }
        html.is-tablet-device #main-stage .p-4 {
          padding: 10px 12px !important;
          border-radius: 15px !important;
        }
        html.is-tablet-device #main-stage .mb-7,
        html.is-tablet-device #main-stage .mb-6 {
          margin-bottom: 14px !important;
        }
        html.is-tablet-device #main-stage .mb-5,
        html.is-tablet-device #main-stage .mb-4 {
          margin-bottom: 10px !important;
        }
        html.is-tablet-device #main-stage .text-3xl {
          font-size: 1.45rem !important;
          line-height: 1.3 !important;
        }
        html.is-tablet-device #main-stage .text-2xl {
          font-size: 1.22rem !important;
          line-height: 1.32 !important;
        }
        html.is-tablet-device #main-stage .text-xl {
          font-size: 1.08rem !important;
          line-height: 1.35 !important;
        }
        html.is-tablet-device #main-stage .text-lg {
          font-size: 0.98rem !important;
          line-height: 1.38 !important;
        }
        html.is-tablet-device #main-stage .text-base {
          font-size: 0.9rem !important;
          line-height: 1.42 !important;
        }
        html.is-tablet-device #main-stage .text-sm {
          font-size: 0.82rem !important;
          line-height: 1.38 !important;
        }
        html.is-tablet-device #main-stage .text-xs {
          font-size: 0.72rem !important;
        }
        html.is-tablet-device #main-stage .q-choice {
          padding: 11px 14px !important;
          font-size: 0.94rem !important;
        }
        html.is-tablet-device #main-stage .h-12 {
          height: 42px !important;
        }
        html.is-tablet-device #main-stage button[onclick^="openStickerDetailModal"] {
          min-height: 54px !important;
          padding: 4px !important;
        }
      }

      /* 스마트폰(767px 이하) 컴팩트 레이아웃 · 상단 노치 안전 확보 · 하단 빠른 탭 바 */
      @media (max-width: 767px) {
        html.is-tablet-device .tablet-topbar {
          padding: calc(8px + env(safe-area-inset-top, 0px)) 10px 8px !important;
          gap: 5px !important;
        }
        html.is-tablet-device #tablet-topbar button {
          padding: 5px 9px !important;
          font-size: 11.5px !important;
          border-radius: 10px !important;
        }

        html.is-tablet-device .app-sidebar {
          width: min(295px, 85vw) !important;
          padding: calc(16px + env(safe-area-inset-top, 0px)) 10px calc(20px + env(safe-area-inset-bottom, 0px)) !important;
        }
        html.is-tablet-device .app-sidebar .bg-gradient-to-br {
          padding: 9px 11px !important;
          border-radius: 14px !important;
          margin-bottom: 6px !important;
        }
        html.is-tablet-device .app-sidebar .sidebar-title {
          font-size: 13.5px !important;
        }
        html.is-tablet-device .app-sidebar .sidebar-sub {
          font-size: 10.5px !important;
          margin-top: 2px !important;
        }
        html.is-tablet-device .app-sidebar #sidebar-pack-cta {
          padding: 4px 10px !important;
          font-size: 11px !important;
          border-radius: 9px !important;
        }
        html.is-tablet-device .app-sidebar .sidebar-pill {
          padding: 3px 2px !important;
          font-size: 10.5px !important;
        }
        html.is-tablet-device #sidebar-nav {
          display: flex;
          flex-direction: column;
          gap: 5px !important;
        }
        html.is-tablet-device #sidebar-nav > div {
          margin-top: 0 !important;
          padding: 4px 5px !important;
          border-radius: 13px !important;
        }
        html.is-tablet-device #sidebar-nav .sidebar-group-title {
          font-size: 11.5px !important;
        }
        html.is-tablet-device #sidebar-nav .nav-btn {
          padding: 6px 9px !important;
          font-size: 13px !important;
          line-height: 1.25 !important;
          border-radius: 10px !important;
        }
        html.is-tablet-device #sidebar-nav .nav-badge {
          font-size: 10px !important;
          padding: 1px 6px !important;
        }

        html.is-tablet-device main {
          padding: 8px 8px calc(68px + env(safe-area-inset-bottom, 0px)) !important;
        }
        body.mobile-focus-mode main {
          padding-bottom: 16px !important;
        }
        #main-stage section,
        #activity-log-report-box {
          padding: 12px !important;
          border-radius: 18px !important;
        }
        #main-stage section.space-y-6,
        #main-stage .space-y-6 {
          display: flex;
          flex-direction: column;
          gap: 10px !important;
        }
        #main-stage .space-y-6 > * + * {
          margin-top: 0 !important;
        }
        #main-stage .space-y-5 > * + *,
        #main-stage .space-y-4 > * + * {
          margin-top: 8px !important;
        }
        #main-stage .p-9,
        #main-stage .p-8,
        #main-stage .p-7 {
          padding: 12px !important;
          border-radius: 18px !important;
        }
        #main-stage .p-6,
        #main-stage .p-5 {
          padding: 10px 11px !important;
          border-radius: 15px !important;
        }
        #main-stage .p-4 {
          padding: 8px 10px !important;
          border-radius: 13px !important;
        }
        #main-stage .mb-7,
        #main-stage .mb-6 {
          margin-bottom: 10px !important;
        }
        #main-stage .mb-5,
        #main-stage .mb-4 {
          margin-bottom: 8px !important;
        }
        #main-stage .mt-7,
        #main-stage .mt-6 {
          margin-top: 10px !important;
        }
        #main-stage .gap-4 {
          gap: 8px !important;
        }
        #main-stage .gap-3 {
          gap: 6px !important;
        }

        #main-stage .text-3xl {
          font-size: 1.12rem !important;
          line-height: 1.3 !important;
        }
        #main-stage .text-2xl {
          font-size: 0.98rem !important;
          line-height: 1.3 !important;
        }
        #main-stage .text-xl {
          font-size: 0.9rem !important;
          line-height: 1.32 !important;
        }
        #main-stage .text-lg {
          font-size: 0.84rem !important;
          line-height: 1.35 !important;
        }
        #main-stage .text-base {
          font-size: 0.79rem !important;
          line-height: 1.38 !important;
        }
        #main-stage .text-sm {
          font-size: 0.74rem !important;
          line-height: 1.35 !important;
        }
        #main-stage .text-xs {
          font-size: 0.68rem !important;
          line-height: 1.3 !important;
        }
        #main-stage .text-6xl:not(.hanja-big-char) {
          font-size: 2.3rem !important;
          line-height: 1.15 !important;
        }
        #main-stage .text-5xl:not(.hanja-big-char) {
          font-size: 1.9rem !important;
          line-height: 1.15 !important;
        }
        #main-stage .text-4xl:not(.hanja-big-char) {
          font-size: 1.45rem !important;
          line-height: 1.2 !important;
        }

        #main-stage .q-choice {
          padding: 9px 12px !important;
          font-size: 0.84rem !important;
          border-radius: 13px !important;
        }
        #main-stage .h-12 {
          height: 36px !important;
          border-radius: 9px !important;
        }
        #main-stage button[onclick^="openStickerDetailModal"] {
          aspect-ratio: auto !important;
          min-height: 44px !important;
          padding: 4px 2px !important;
          border-radius: 12px !important;
        }
        #main-stage button[onclick^="pressVaultPinDigit"],
        #main-stage button[onclick^="clearVaultPinDigits"],
        #main-stage button[onclick^="backspaceVaultPinDigit"] {
          padding: 10px 6px !important;
          border-radius: 13px !important;
        }
        #main-stage .gugudan-tablet-numpad-btn {
          padding-top: 10px !important;
          padding-bottom: 10px !important;
          font-size: 1.35rem !important;
        }

        .mobile-bottom-nav {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 45;
          display: flex !important;
          align-items: center;
          justify-content: space-around;
          gap: 3px;
          padding: 4px 6px calc(4px + env(safe-area-inset-bottom, 0px));
          background: #0f172a;
          border-top: 1px solid rgba(56, 189, 248, 0.3);
          box-shadow: 0 -6px 20px rgba(0, 0, 0, 0.35);
          color: #cbd5e1;
        }
        .mobile-bottom-nav .mob-nav-item {
          padding-top: 4px !important;
          padding-bottom: 4px !important;
        }
        .mobile-bottom-nav .mob-nav-item > span:first-child {
          font-size: 15px !important;
        }
        .mobile-bottom-nav .mob-nav-item > span:nth-child(2) {
          font-size: 10px !important;
          margin-top: 2px !important;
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
          top: calc(52px + env(safe-area-inset-top, 0px)) !important;
          bottom: auto !important;
          left: 10px !important;
          right: 10px !important;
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
          padding: 8px !important;
        }
        #app-modal-box {
          padding: 14px !important;
          border-radius: 18px !important;
          max-height: 88dvh !important;
        }
        #albumGrid.album-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          gap: 8px !important;
        }
        #activity-log-report-box .grid-cols-12 {
          padding: 6px 6px !important;
          gap: 2px !important;
        }
        #activity-log-report-box .grid-cols-12 > div {
          font-size: 10px !important;
          white-space: nowrap;
        }
      }

      /* =====================================================================
       * 카드 앨범 깔끔 정돈 레이아웃 (PC · 태블릿 · 모바일 공통 + 다크/라이트 대응)
       * ===================================================================== */
      #albumSection.album-clean-layout {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      #albumSection .album-clean-header {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 14px 16px;
        border-radius: 20px;
        background: rgba(15, 23, 42, 0.55);
        border: 1px solid rgba(56, 189, 248, 0.24);
      }
      body:not(.theme-arcade) #albumSection .album-clean-header {
        background: #f8fafc;
        border-color: #bae6fd;
      }

      #albumSection .album-clean-header-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px 14px;
      }
      #albumSection .album-clean-title-wrap {
        min-width: 0;
        flex: 1 1 260px;
      }
      #albumSection .album-clean-title-wrap h2,
      #albumSection .album-clean-title-wrap h3 {
        margin: 0 0 4px 0 !important;
        line-height: 1.25 !important;
      }
      #albumSection .album-clean-actions-wrap {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 8px;
        flex-shrink: 0;
      }
      #albumSection .album-clean-primary-actions {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 6px;
      }
      #albumSection .album-clean-primary-actions > button,
      #albumSection .album-clean-primary-actions > label {
        padding: 7px 12px !important;
        border-radius: 12px !important;
        font-size: 12px !important;
        line-height: 1.2 !important;
        white-space: nowrap !important;
        margin: 0 !important;
      }

      #albumSection .album-tools-toggle-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 7px 12px !important;
        border-radius: 12px !important;
        font-size: 12px !important;
        font-weight: 800 !important;
        cursor: pointer;
        border: 1px solid rgba(148, 163, 184, 0.35);
        background: rgba(30, 41, 59, 0.85);
        color: #cbd5e1;
        transition: all 0.16s ease;
      }
      #albumSection .album-tools-toggle-btn:hover {
        border-color: rgba(56, 189, 248, 0.6);
        color: #ffffff;
      }
      #albumSection .album-tools-toggle-btn.is-open {
        background: rgba(14, 165, 233, 0.22);
        border-color: rgba(56, 189, 248, 0.7);
        color: #7dd3fc;
      }
      #albumSection .album-tools-toggle-btn.has-active-flag {
        border-color: rgba(251, 191, 36, 0.75);
        color: #fde68a;
      }
      body:not(.theme-arcade) #albumSection .album-tools-toggle-btn {
        background: #ffffff;
        border-color: #cbd5e1;
        color: #475569;
      }
      body:not(.theme-arcade) #albumSection .album-tools-toggle-btn.is-open {
        background: #e0f2fe;
        border-color: #38bdf8;
        color: #0369a1;
      }

      /* 접이식 관리·도구 서랍 */
      #albumSection .album-clean-tools-drawer {
        padding: 11px 13px;
        border-radius: 14px;
        background: rgba(2, 6, 23, 0.45);
        border: 1px dashed rgba(148, 163, 184, 0.32);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      #albumSection .album-clean-tools-drawer.hidden {
        display: none !important;
      }
      body:not(.theme-arcade) #albumSection .album-clean-tools-drawer {
        background: #ffffff;
        border-color: #cbd5e1;
      }
      #albumSection .album-clean-tools-row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
      }
      #albumSection .album-clean-tools-row > button,
      #albumSection .album-clean-tools-row > label {
        padding: 6px 11px !important;
        border-radius: 10px !important;
        font-size: 11.5px !important;
        line-height: 1.2 !important;
        margin: 0 !important;
      }
      #albumSection .album-clean-pool-info {
        font-size: 11.5px !important;
        opacity: 0.8;
        line-height: 1.45;
      }

      /* 타이머 컴팩트 배지 */
      #album-clean-timer-slot #album-timer-status-bar {
        margin: 0 !important;
        padding: 5px 10px !important;
        border-radius: 999px !important;
        font-size: 11.5px !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 8px !important;
        width: auto !important;
      }
      #album-timer-status-bar .album-timer-mini-btn {
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 10.5px;
        font-weight: 800;
        border: 1px solid currentColor;
        background: rgba(255, 255, 255, 0.12);
        cursor: pointer;
        white-space: nowrap;
      }

      /* 통합 필터 & 검색 컨트롤 패널 */
      #albumSection .album-clean-controls-shell {
        padding: 12px 14px;
        border-radius: 18px;
        background: rgba(15, 23, 42, 0.42);
        border: 1px solid rgba(148, 163, 184, 0.22);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      body:not(.theme-arcade) #albumSection .album-clean-controls-shell {
        background: #f8fafc;
        border-color: #e2e8f0;
      }

      #albumSection .album-clean-view-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
      }
      #albumSection .album-clean-view-tabs {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px;
        border-radius: 14px;
        background: rgba(2, 6, 23, 0.45);
        border: 1px solid rgba(148, 163, 184, 0.22);
      }
      body:not(.theme-arcade) #albumSection .album-clean-view-tabs {
        background: #e2e8f0;
        border-color: #cbd5e1;
      }
      #albumSection .album-clean-view-tabs > button {
        padding: 6px 14px !important;
        border-radius: 11px !important;
        font-size: 12.5px !important;
        margin: 0 !important;
        white-space: nowrap !important;
      }

      /* 등급 필터 한 줄 가로 스크롤 스트립 */
      #albumSection .album-clean-tier-strip {
        display: flex !important;
        align-items: center !important;
        flex-wrap: nowrap !important;
        overflow-x: auto !important;
        gap: 6px !important;
        padding: 2px 0 4px !important;
        margin: 0 !important;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
      }
      #albumSection .album-clean-tier-strip::-webkit-scrollbar {
        display: none;
      }
      #albumSection .album-clean-tier-strip > button {
        flex-shrink: 0 !important;
        padding: 5px 12px !important;
        font-size: 12px !important;
        border-radius: 999px !important;
        margin: 0 !important;
      }

      /* 검색 · 정렬 · 확장팩 툴바 */
      #albumSection #albumFlatControls {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0 !important;
      }
      #albumSection .album-clean-search-bar {
        display: flex !important;
        align-items: center !important;
        flex-wrap: wrap !important;
        gap: 8px !important;
        margin: 0 !important;
      }
      #albumSection .album-clean-search-bar input[type="text"],
      #albumSection .album-clean-search-bar input[type="search"],
      #albumSection .album-clean-search-bar input:not([type]) {
        flex: 1 1 240px !important;
        min-height: 38px !important;
        padding-top: 7px !important;
        padding-bottom: 7px !important;
      }
      #albumSection .album-clean-search-bar select {
        min-height: 38px !important;
        padding-top: 6px !important;
        padding-bottom: 6px !important;
      }
      #albumSection .album-clean-search-bar button {
        min-height: 38px !important;
        padding: 6px 12px !important;
        white-space: nowrap !important;
      }

      /* 태블릿(768px~1023px) 카드 앨범 최적화 */
      @media (max-width: 1023px) {
        #albumSection .album-clean-actions-wrap {
          width: 100%;
          align-items: flex-start;
        }
        #albumSection .album-clean-primary-actions {
          justify-content: flex-start;
          width: 100%;
        }
        #albumSection #albumGrid {
          grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
          gap: 10px !important;
        }
      }

      /* 모바일(767px 이하) 카드 앨범 깔끔 3단 컨트롤 + 2~3열 카드 그리드 */
      @media (max-width: 767px) {
        #albumSection .album-clean-header {
          padding: 11px 12px;
          border-radius: 16px;
        }
        #albumSection .album-clean-controls-shell {
          padding: 10px;
          border-radius: 15px;
          gap: 8px;
        }
        #albumSection .album-clean-view-tabs {
          width: 100%;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        #albumSection .album-clean-view-tabs > button {
          text-align: center;
          justify-content: center;
          padding: 7px 8px !important;
          font-size: 12px !important;
        }
        #albumSection .album-clean-primary-actions {
          gap: 5px;
        }
        #albumSection .album-clean-primary-actions > button,
        #albumSection .album-clean-primary-actions > label,
        #albumSection .album-tools-toggle-btn {
          padding: 6px 9px !important;
          font-size: 11px !important;
        }
        #albumSection .album-clean-search-bar {
          display: grid !important;
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          gap: 6px !important;
        }
        #albumSection .album-clean-search-bar input {
          grid-column: 1 / -1 !important;
          width: 100% !important;
        }
        #albumSection .album-clean-search-bar select,
        #albumSection .album-clean-search-bar button {
          width: 100% !important;
          min-width: 0 !important;
          font-size: 12px !important;
        }
        #albumSection #albumGrid {
          grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
          gap: 8px !important;
        }
      }

      @media (max-width: 519px) {
        #albumSection #albumGrid {
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          gap: 8px !important;
        }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  injectTabletStyles();

  function isTabletOrTouchDevice() {
    const ua = navigator.userAgent || '';
    const isIPadDesktopMode = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
    const isMobileOrTabletUA = /Android|iPad|iPhone|iPod|Tablet|Silk|Mobile/i.test(ua);
    const isPrimaryCoarse = window.matchMedia && (
      window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(any-pointer: coarse)').matches
    );
    const hasTouchPoints = (navigator.maxTouchPoints || 0) > 0 || ('ontouchstart' in window);
    return isMobileOrTabletUA || isIPadDesktopMode || isPrimaryCoarse || hasTouchPoints || window.innerWidth <= 1024;
  }

  function disablePcQhdScalingOnTablet() {
    document.documentElement.style.zoom = '1';
  }

  function closeTabletDrawer() {
    document.body.classList.remove('tablet-drawer-open');
  }

  function toggleTabletDrawer() {
    document.body.classList.toggle('tablet-drawer-open');
  }

  function syncTabletTopbarStats() {
    const vaultBtn = document.getElementById('tablet-top-vault-btn');
    if (!vaultBtn) return;
    const isVaultTab = typeof currentTab !== 'undefined' && currentTab === 'vault';
    const noteCnt = typeof state === 'object' && state?.seojinVault?.notes ? state.seojinVault.notes.length : 0;
    vaultBtn.classList.toggle('vault-is-active', Boolean(isVaultTab));
    vaultBtn.classList.toggle('vault-has-note', noteCnt > 0);
    vaultBtn.textContent = noteCnt > 0 ? `💌 ${noteCnt}통` : '🔐 금고';

    document.querySelectorAll('.mobile-bottom-nav .mob-nav-item').forEach((btn) => {
      const tab = btn.getAttribute('data-mob-tab');
      const isActive = typeof currentTab !== 'undefined' && currentTab === tab;
      btn.classList.toggle('is-active', Boolean(isActive));
    });
  }

  function injectTopbarAndBackdrop() {
    if (!document.getElementById('tablet-topbar')) {
      const topbar = document.createElement('header');
      topbar.id = 'tablet-topbar';
      topbar.className = 'tablet-topbar';
      topbar.innerHTML = `
        <div class="flex items-center gap-2 min-w-0">
          <button type="button" id="tablet-menu-toggle-btn" onclick="window.__toggleTabletDrawer && window.__toggleTabletDrawer()"
            class="px-3 py-1.5 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 text-xs font-extrabold cursor-pointer shrink-0">
            ☰ 메뉴
          </button>
          <span class="tablet-topbar-title-full text-sm font-extrabold text-white truncate">서진이의 만능 카드 노트</span>
          <span class="tablet-topbar-title-short text-xs font-extrabold text-white truncate">만능 카드 노트</span>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="if(typeof switchTab==='function') switchTab('dailyHub')"
            class="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-extrabold cursor-pointer">
            🌟 미션
          </button>
          <button type="button" onclick="if(typeof switchTab==='function') switchTab('album')"
            class="px-2.5 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-extrabold cursor-pointer">
            🃏 앨범
          </button>
          <button type="button" id="tablet-top-vault-btn" onclick="if(typeof switchTab==='function') switchTab('vault')"
            class="px-2.5 py-1.5 rounded-xl bg-indigo-500/20 border border-indigo-400/50 text-indigo-200 text-xs font-extrabold cursor-pointer">
            🔐 금고
          </button>
        </div>
      `;
      document.body.insertBefore(topbar, document.body.firstChild);
    }

    if (!document.getElementById('tablet-sidebar-backdrop')) {
      const backdrop = document.createElement('div');
      backdrop.id = 'tablet-sidebar-backdrop';
      backdrop.className = 'tablet-sidebar-backdrop';
      backdrop.addEventListener('click', closeTabletDrawer);
      document.body.insertBefore(backdrop, document.body.firstChild);
    }

    if (!document.getElementById('mobile-bottom-nav')) {
      const nav = document.createElement('nav');
      nav.id = 'mobile-bottom-nav';
      nav.className = 'mobile-bottom-nav';
      nav.innerHTML = `
        <button type="button" data-mob-tab="dailyHub" onclick="if(typeof switchTab==='function') switchTab('dailyHub')" class="mob-nav-item flex-1 flex flex-col items-center rounded-xl cursor-pointer">
          <span>🌟</span><span>미션</span>
        </button>
        <button type="button" data-mob-tab="practice" onclick="if(typeof switchTab==='function') switchTab('practice')" class="mob-nav-item flex-1 flex flex-col items-center rounded-xl cursor-pointer">
          <span>✏️</span><span>공부</span>
        </button>
        <button type="button" data-mob-tab="wrong" onclick="if(typeof switchTab==='function') switchTab('wrong')" class="mob-nav-item flex-1 flex flex-col items-center rounded-xl cursor-pointer">
          <span>📕</span><span>오답</span>
        </button>
        <button type="button" data-mob-tab="album" onclick="if(typeof switchTab==='function') switchTab('album')" class="mob-nav-item flex-1 flex flex-col items-center rounded-xl cursor-pointer">
          <span>🃏</span><span>앨범</span>
        </button>
        <button type="button" data-mob-tab="vault" onclick="if(typeof switchTab==='function') switchTab('vault')" class="mob-nav-item flex-1 flex flex-col items-center rounded-xl cursor-pointer">
          <span>🔐</span><span>금고</span>
        </button>
      `;
      document.body.appendChild(nav);
    }

    window.__toggleTabletDrawer = toggleTabletDrawer;
    window.__closeTabletDrawer = closeTabletDrawer;
  }

  function decorateGugudanForTablet() {
    const isGugu = typeof gugudanSession !== 'undefined' && Boolean(gugudanSession);
    document.body.classList.toggle('tablet-gugudan-active', isGugu);
    if (!isGugu) return;
    document.querySelectorAll('#main-stage button').forEach((btn) => {
      const txt = (btn.textContent || '').trim();
      if (/^[0-9]$/.test(txt) || txt.includes('지우기') || txt.includes('확인')) {
        btn.classList.add('gugudan-tablet-numpad-btn');
      }
    });
  }

  function bindInstantGugudanNumpadTouch() {
    document.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('.gugudan-tablet-numpad-btn');
      if (btn) btn.classList.add('is-pressed');
    }, { passive: true });
    const clearPress = () => {
      document.querySelectorAll('.gugudan-tablet-numpad-btn.is-pressed').forEach((b) => b.classList.remove('is-pressed'));
    };
    window.addEventListener('pointerup', clearPress, { passive: true });
    window.addEventListener('pointercancel', clearPress, { passive: true });
  }

  function bindKeyboardAutoScroll() {
    document.addEventListener('focusin', (e) => {
      if (!document.documentElement.classList.contains('is-tablet-device')) return;
      const target = e.target;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) {
        setTimeout(() => {
          try { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch {}
        }, 250);
      }
    });
  }

  function bindPackRipTouchGuard() {
    document.addEventListener('touchmove', (e) => {
      if (e.target.closest('#pack-rip-strip, .pack-rip-wrapper')) {
        e.preventDefault();
      }
    }, { passive: false });
  }

  let albumToolsDrawerOpen = false;
  let isOrganizingAlbumUI = false;
  const TIER_PILL_LABELS = new Set(['전체', 'UR', 'SAR', 'SR', 'AR', 'RR', 'R', 'U', 'C']);

  function organizeAlbumSectionUI() {
    if (isOrganizingAlbumUI) return;
    const sec = document.getElementById('albumSection');
    if (!sec) return;
    if (sec.querySelector('#album-clean-header')) {
      const bar = document.getElementById('album-timer-status-bar');
      const slot = document.getElementById('album-clean-timer-slot');
      if (bar && slot && bar.parentNode !== slot) slot.appendChild(bar);
      return;
    }

    isOrganizingAlbumUI = true;
    try {
      sec.classList.add('album-clean-layout');
      const touchedParents = new Set();

      const isInsideExcluded = (el) => Boolean(
        el.closest('#albumGrid, #albumPagination, #album-timer-status-bar, #album-time-over-wall')
      );

      // 1) 제목 · 보유 요약 · 기술적 풀 정보 탐색
      let titleEl = null;
      let summaryEl = null;
      let poolInfoEl = null;

      sec.querySelectorAll('h1, h2, h3, p, div').forEach((el) => {
        if (isInsideExcluded(el)) return;
        const txt = (el.textContent || '').trim();
        if (!titleEl && /^H[1-3]$/.test(el.tagName) && txt.includes('카드 앨범')) {
          titleEl = el;
        } else if (!summaryEl && !el.querySelector('button, input, select') && txt.startsWith('보유 카드:')) {
          summaryEl = el;
        } else if (!poolInfoEl && !el.querySelector('button, input, select') && txt.startsWith('등록된 풀:')) {
          poolInfoEl = el;
        }
      });

      // 2) 상단 액션 버튼 · 관리/도구 버튼 · 보기 탭 · 등급 필터 분류
      const primaryItems = [];
      const drawerItems = [];
      const viewTabItems = [];
      let tierContainer = null;
      let hasAdminActiveFlag = false;

      const candidates = Array.from(sec.querySelectorAll('button, label'));
      candidates.forEach((el) => {
        if (isInsideExcluded(el)) return;
        if (el.tagName === 'BUTTON' && el.closest('label')) return;
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt) return;

        if (txt.includes('관리자:') || txt.includes('전체 카드 보기') || txt.includes('pokemon_cards.js') || txt.includes('확률표')) {
          drawerItems.push(el);
          if (el.parentElement) touchedParents.add(el.parentElement);
          if (txt.includes('관리자') && (txt.includes('해제') || txt.includes('ON') || txt.includes('보유만') || txt.includes('끄기'))) {
            hasAdminActiveFlag = true;
          }
          return;
        }

        if (txt.includes('시세 표시') || (txt.includes('중복') && txt.includes('연성')) || txt.includes('도감 업적')) {
          primaryItems.push(el);
          if (el.parentElement) touchedParents.add(el.parentElement);
          return;
        }

        if (txt === '전체 보유 카드' || txt.includes('확장팩별 묶음')) {
          viewTabItems.push(el);
          if (el.parentElement) touchedParents.add(el.parentElement);
          return;
        }

        if (!tierContainer && TIER_PILL_LABELS.has(txt) && el.parentElement) {
          const sibButtons = Array.from(el.parentElement.children).filter((ch) => ch.tagName === 'BUTTON');
          const matchCnt = sibButtons.filter((b) => TIER_PILL_LABELS.has((b.textContent || '').trim())).length;
          if (matchCnt >= 5) {
            tierContainer = el.parentElement;
          }
        }
      });

      // 3) 깔끔한 상단 헤더 + 접이식 [관리·도구] 서랍 구성
      const header = document.createElement('div');
      header.id = 'album-clean-header';
      header.className = 'album-clean-header';

      const headerTop = document.createElement('div');
      headerTop.className = 'album-clean-header-top';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'album-clean-title-wrap';
      if (titleEl) {
        if (titleEl.parentElement) touchedParents.add(titleEl.parentElement);
        titleWrap.appendChild(titleEl);
      }
      if (summaryEl) {
        if (summaryEl.parentElement) touchedParents.add(summaryEl.parentElement);
        titleWrap.appendChild(summaryEl);
      }

      const actionsWrap = document.createElement('div');
      actionsWrap.className = 'album-clean-actions-wrap';

      const timerSlot = document.createElement('div');
      timerSlot.id = 'album-clean-timer-slot';
      const existingTimerBar = document.getElementById('album-timer-status-bar');
      if (existingTimerBar) timerSlot.appendChild(existingTimerBar);

      const primaryRow = document.createElement('div');
      primaryRow.className = 'album-clean-primary-actions';
      primaryItems.forEach((el) => primaryRow.appendChild(el));

      let drawerEl = null;
      if (drawerItems.length > 0 || poolInfoEl) {
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.id = 'album-tools-toggle-btn';
        toggleBtn.className = `album-tools-toggle-btn${albumToolsDrawerOpen ? ' is-open' : ''}${hasAdminActiveFlag ? ' has-active-flag' : ''}`;
        toggleBtn.innerHTML = `${hasAdminActiveFlag ? '🔧 관리·도구 (ON)' : '⚙️ 관리·도구'} <span>${albumToolsDrawerOpen ? '▴' : '▾'}</span>`;

        drawerEl = document.createElement('div');
        drawerEl.id = 'album-clean-tools-drawer';
        drawerEl.className = `album-clean-tools-drawer${albumToolsDrawerOpen ? '' : ' hidden'}`;

        if (poolInfoEl) {
          if (poolInfoEl.parentElement) touchedParents.add(poolInfoEl.parentElement);
          poolInfoEl.classList.add('album-clean-pool-info');
          drawerEl.appendChild(poolInfoEl);
        }

        if (drawerItems.length > 0) {
          const toolsRow = document.createElement('div');
          toolsRow.className = 'album-clean-tools-row';
          drawerItems.forEach((el) => toolsRow.appendChild(el));
          drawerEl.appendChild(toolsRow);
        }

        toggleBtn.addEventListener('click', () => {
          albumToolsDrawerOpen = !albumToolsDrawerOpen;
          drawerEl.classList.toggle('hidden', !albumToolsDrawerOpen);
          toggleBtn.classList.toggle('is-open', albumToolsDrawerOpen);
          toggleBtn.innerHTML = `${hasAdminActiveFlag ? '🔧 관리·도구 (ON)' : '⚙️ 관리·도구'} <span>${albumToolsDrawerOpen ? '▴' : '▾'}</span>`;
        });

        primaryRow.appendChild(toggleBtn);
      }

      actionsWrap.appendChild(timerSlot);
      actionsWrap.appendChild(primaryRow);
      headerTop.appendChild(titleWrap);
      headerTop.appendChild(actionsWrap);
      header.appendChild(headerTop);
      if (drawerEl) header.appendChild(drawerEl);

      // 4) 보기 모드 + 등급 필터 + 검색/정렬 통합 컨트롤 패널
      const controlsShell = document.createElement('div');
      controlsShell.id = 'album-clean-controls-shell';
      controlsShell.className = 'album-clean-controls-shell';

      if (viewTabItems.length > 0) {
        const viewBar = document.createElement('div');
        viewBar.className = 'album-clean-view-bar';
        const viewTabs = document.createElement('div');
        viewTabs.className = 'album-clean-view-tabs';
        viewTabItems.forEach((el) => viewTabs.appendChild(el));
        viewBar.appendChild(viewTabs);
        controlsShell.appendChild(viewBar);
      }

      if (tierContainer) {
        tierContainer.classList.add('album-clean-tier-strip');
      }

      const flatCtrl = document.getElementById('albumFlatControls');
      if (flatCtrl) {
        // 등급 필터가 albumFlatControls 밖에 있었다면 컨트롤 패널 안으로 함께 배치
        if (tierContainer && !flatCtrl.contains(tierContainer)) {
          if (tierContainer.parentElement) touchedParents.add(tierContainer.parentElement);
          controlsShell.appendChild(tierContainer);
        }
        const searchInput = flatCtrl.querySelector('input[type="text"], input[type="search"], input:not([type])');
        if (searchInput && searchInput.parentElement && searchInput.parentElement !== flatCtrl) {
          searchInput.parentElement.classList.add('album-clean-search-bar');
        } else if (searchInput && searchInput.parentElement === flatCtrl) {
          flatCtrl.classList.add('album-clean-search-bar');
        }
        controlsShell.appendChild(flatCtrl);
      } else {
        if (tierContainer) {
          if (tierContainer.parentElement) touchedParents.add(tierContainer.parentElement);
          controlsShell.appendChild(tierContainer);
        }
        const searchInput = sec.querySelector('input[type="text"], input[type="search"], input:not([type])');
        if (searchInput && !isInsideExcluded(searchInput) && searchInput.parentElement) {
          const searchRow = searchInput.parentElement;
          searchRow.classList.add('album-clean-search-bar');
          if (searchRow.parentElement) touchedParents.add(searchRow.parentElement);
          controlsShell.appendChild(searchRow);
        }
      }

      sec.insertBefore(controlsShell, sec.firstChild);
      sec.insertBefore(header, sec.firstChild);

      // 5) 이동 후 텅 빈 기존 래퍼 숨김 처리 (불필요한 빈 여백 제거)
      touchedParents.forEach((p) => {
        if (!p || p === sec || p.id === 'albumFlatControls' || p.closest('#album-clean-header, #album-clean-controls-shell')) return;
        if (p.children.length === 0 && !(p.textContent || '').trim()) {
          p.style.display = 'none';
        }
      });
    } finally {
      isOrganizingAlbumUI = false;
    }
  }

  function observeAlbumRerenders() {
    const stage = document.getElementById('main-stage');
    if (!stage || stage._albumCleanObserver) return;
    let rafId = null;
    const observer = new MutationObserver(() => {
      if (isOrganizingAlbumUI) return;
      const sec = document.getElementById('albumSection');
      if (sec && !sec.querySelector('#album-clean-header')) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          rafId = null;
          organizeAlbumSectionUI();
        });
      }
    });
    observer.observe(stage, { childList: true, subtree: true });
    stage._albumCleanObserver = observer;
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
        organizeAlbumSectionUI();
        syncTabletTopbarStats();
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
    window.addEventListener('online', () => setTimeout(syncNow, 600));
    window.addEventListener('seojin:cloud-synced', syncTabletTopbarStats);
  }

  function applyDeviceClass() {
    if (isTabletOrTouchDevice()) {
      document.documentElement.classList.add('is-tablet-device');
      disablePcQhdScalingOnTablet();
      injectTopbarAndBackdrop();
      syncTabletTopbarStats();
    } else {
      document.documentElement.classList.remove('is-tablet-device');
      closeTabletDrawer();
    }
  }

  function bootTabletOptimize() {
    injectTabletStyles();
    injectTopbarAndBackdrop();
    applyDeviceClass();
    hookAppLifecycle();
    observeAlbumRerenders();
    syncTabletTopbarStats();
    decorateGugudanForTablet();
    organizeAlbumSectionUI();
  }

  bootTabletOptimize();

  window.addEventListener('DOMContentLoaded', bootTabletOptimize);
  window.addEventListener('load', () => {
    bootTabletOptimize();
    bindInstantGugudanNumpadTouch();
    bindKeyboardAutoScroll();
    bindPackRipTouchGuard();
    unlockTouchAudio();
    bindTabletResumeSync();
  });

  window.addEventListener('resize', applyDeviceClass);
})();