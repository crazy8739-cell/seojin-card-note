// ... existing code ...
        function renderStage() {
            const root = document.getElementById('main-stage');
            if (!root) return;
            ensureMobileShellBar();
            syncMobileShellBar();

            if (quizSession) {
                renderQuizRunner(root);
// ... existing code ...
        function renderSidebar(root) {
            if (!root) return;
            ensureMobileShellBar();
            syncMobileShellBar();
            if (typeof updateSidebarUI === 'function') {
                updateSidebarUI();
            }
        }

        function ensureMobileShellBar() {
            if (!document.getElementById('mobile-shell-style')) {
                const st = document.createElement('style');
                st.id = 'mobile-shell-style';
                st.textContent = `
                  #mobile-shell-topbar { display: none; }
                  #mobile-shell-backdrop { display: none; }
                  @media (max-width: 1024px) {
                    body { padding-top: 54px !important; }
                    #mobile-shell-topbar {
                      display: flex !important;
                      position: fixed !important;
                      top: 0 !important;
                      left: 0 !important;
                      right: 0 !important;
                      z-index: 9990 !important;
                      height: 52px !important;
                      padding: 6px 10px !important;
                      align-items: center !important;
                      justify-content: space-between !important;
                      gap: 6px !important;
                      background: #0f172a !important;
                      border-bottom: 1px solid rgba(56, 189, 248, 0.35) !important;
                      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4) !important;
                    }
                    .app-sidebar {
                      position: fixed !important;
                      top: 0 !important;
                      left: 0 !important;
                      bottom: 0 !important;
                      z-index: 9995 !important;
                      width: min(300px, 84vw) !important;
                      max-width: 300px !important;
                      height: 100dvh !important;
                      overflow-y: auto !important;
                      transform: translateX(-105%) !important;
                      transition: transform 0.22s ease !important;
                    }
                    body.shell-drawer-open .app-sidebar {
                      transform: translateX(0) !important;
                      box-shadow: 12px 0 36px rgba(0, 0, 0, 0.55) !important;
                    }
                    body.shell-drawer-open #mobile-shell-backdrop {
                      display: block !important;
                      position: fixed !important;
                      inset: 0 !important;
                      z-index: 9992 !important;
                      background: rgba(2, 6, 23, 0.65) !important;
                    }
                    .app-shell { display: block !important; width: 100% !important; }
                    main { width: 100% !important; }
                  }
                `;
                (document.head || document.documentElement).appendChild(st);
            }

            if (!document.getElementById('mobile-shell-backdrop')) {
                const bd = document.createElement('div');
                bd.id = 'mobile-shell-backdrop';
                bd.onclick = () => document.body.classList.remove('shell-drawer-open');
                document.body.appendChild(bd);
            }

            if (!document.getElementById('mobile-shell-topbar')) {
                const bar = document.createElement('header');
                bar.id = 'mobile-shell-topbar';
                bar.innerHTML = `
                  <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                    <button type="button" onclick="document.body.classList.toggle('shell-drawer-open')"
                      style="padding:6px 10px;border-radius:10px;background:rgba(14,165,233,0.22);border:1px solid rgba(56,189,248,0.55);color:#e0f2fe;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;">
                      ☰ 메뉴
                    </button>
                    <span style="color:#f8fafc;font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">만능 카드 노트</span>
                  </div>
                  <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
                    <button type="button" onclick="document.body.classList.remove('shell-drawer-open'); if(typeof switchTab==='function') switchTab('dailyHub');"
                      style="padding:6px 8px;border-radius:10px;background:rgba(16,185,129,0.22);border:1px solid rgba(52,211,153,0.5);color:#d1fae5;font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap;">
                      🌟 미션
                    </button>
                    <button type="button" onclick="document.body.classList.remove('shell-drawer-open'); if(typeof switchTab==='function') switchTab('album');"
                      style="padding:6px 8px;border-radius:10px;background:rgba(245,158,11,0.22);border:1px solid rgba(251,191,36,0.5);color:#fef3c7;font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap;">
                      🃏 앨범
                    </button>
                    <button type="button" id="shell-top-vault-btn" onclick="document.body.classList.remove('shell-drawer-open'); if(typeof switchTab==='function') switchTab('vault');"
                      style="padding:6px 8px;border-radius:10px;background:rgba(99,102,241,0.24);border:1px solid rgba(129,140,248,0.55);color:#e0e7ff;font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap;">
                      🔐 금고
                    </button>
                  </div>
                `;
                document.body.insertBefore(bar, document.body.firstChild);
            }
        }

        function syncMobileShellBar() {
            const vBtn = document.getElementById('shell-top-vault-btn');
            if (!vBtn) return;
            const notes = (typeof state === 'object' && state?.seojinVault?.notes) ? state.seojinVault.notes.length : 0;
            vBtn.textContent = notes > 0 ? `💌 ${notes}통` : '🔐 금고';
        }
// ... existing code ...