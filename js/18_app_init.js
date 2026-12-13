// 10~12. 확률표 · 백업 · 단축키 · 앱 시작
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    /*************************************************************************
     * 10. 확률표 / 백업 / 복원 / 초기화 모달
     *************************************************************************/
    function openRatesModal() {
      const rows = ['UR', 'SAR', 'SR', 'AR', 'RR', 'R', 'U', 'C'].map(tier => {
        const info = RARITY_INFO[tier];
        return `
          <tr class="border-b border-slate-100">
            <td class="py-3 px-2"><span class="px-3 py-1 rounded-full text-xs font-extrabold ${info.badge}">${info.name}</span></td>
            <td class="py-3 px-2 font-extrabold text-slate-700">${info.label}</td>
            <td class="py-3 px-2 text-right font-extrabold text-skyNote-600">${info.normalRate}%</td>
            <td class="py-3 px-2 text-right font-extrabold ${info.rPlusRate > 0 ? 'text-purple-600' : 'text-slate-300'}">${info.rPlusRate > 0 ? `${info.rPlusRate}%` : '-'}</td>
            <td class="py-3 px-2 text-xs font-bold text-slate-500">${info.desc}</td>
          </tr>
        `;
      }).join('');

      openModal(`
        <div>
          <h3 class="text-2xl font-extrabold text-slate-800 mb-2">📊 카드팩 등급별 확률표</h3>
          <p class="text-sm font-bold text-slate-500 mb-4">
            한 팩에는 10장이 들어 있어요. <b>1~9번째 카드</b>는 일반 확률, <b>10번째 카드</b>는 <b>R 이상 확정 확률</b>로 뽑혀요!
          </p>
          <table class="w-full text-left border-collapse mb-5">
            <thead>
              <tr class="border-b-2 border-skyNote-200 text-xs text-slate-400">
                <th class="py-2 px-2">등급</th>
                <th class="py-2 px-2">이름</th>
                <th class="py-2 px-2 text-right">1~9번째 (일반)</th>
                <th class="py-2 px-2 text-right">10번째 (R↑ 확정)</th>
                <th class="py-2 px-2">연출</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <div class="text-right">
            <button onclick="closeModal()" class="px-6 py-2.5 rounded-xl bg-skyNote-500 hover:bg-skyNote-600 text-white font-extrabold cursor-pointer">닫기</button>
          </div>
        </div>
      `);
    }

    function exportBackup(isAuto = false) {
      const payload = {
        version: 2,
        exportedAt: new Date().toISOString(),
        state,
        album: loadAlbum(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `seojin_hanja_backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      state.lastBackupAt = new Date().toISOString();
      saveState();
      if (!isAuto) showToast('학습 진도와 카드 앨범을 파일로 백업했어요!', 'green');
      else showToast('💾 세션 완료 자동 백업 파일이 저장되었어요!', 'sky');
    }

    function importBackup(event) {
      const file = event.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed.state) throw new Error('Invalid backup');
          state = migrateDailyRecords({ ...createInitialState(), ...parsed.state });
          state._updatedAt = Date.now();
          localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
          if (parsed.album) {
            localStorage.setItem(ALBUM_STORAGE_KEY, JSON.stringify(parsed.album));
          }
          quizSession = null;
          if (window.CloudSync && typeof window.CloudSync.push === 'function') {
            window.CloudSync.push(true);
          }
          if (typeof updateSidebarUI === 'function') updateSidebarUI();
          showToast('백업 데이터를 복원하고 클라우드에도 안전하게 저장했어요!', 'green');
          renderStage();
        } catch {
          showToast('올바른 백업 파일이 아니에요.', 'rose');
        } finally {
          if (event && event.target) event.target.value = '';
        }
      };
      reader.readAsText(file);
    }

    let globalAdminUnlocked = false;

    function isAdminAuthenticated() {
      return Boolean(globalAdminUnlocked || (typeof adminViewMode !== 'undefined' && adminViewMode));
    }

    function openAdminPasswordGate({ title, description, confirmText, onSuccess }) {
      const modalId = `admin-gate-pw-${Date.now()}`;
      openModal(`
        <div class="text-center">
          <div class="text-5xl mb-3">🔐</div>
          <h3 class="text-2xl font-extrabold text-slate-800 mb-2">${title}</h3>
          <p class="text-sm font-bold text-slate-500 mb-4">
            ${description}<br/>
            <span class="text-rose-600">진행하려면 관리자 모드 비밀번호를 입력하세요.</span>
          </p>
          <input
            id="${modalId}"
            type="password"
            inputmode="numeric"
            autocomplete="off"
            placeholder="관리자 비밀번호 입력"
            onkeydown="if(event.key === 'Enter'){ event.preventDefault(); window.__submitAdminGatePw && window.__submitAdminGatePw(); }"
            class="w-full max-w-xs mx-auto block px-4 py-3 rounded-2xl border-2 border-rose-200 focus:border-rose-500 focus:outline-none text-center text-lg font-extrabold tracking-widest mb-5"
          />
          <div class="flex justify-center gap-3">
            <button onclick="closeModal()" class="px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold cursor-pointer">취소</button>
            <button onclick="window.__submitAdminGatePw && window.__submitAdminGatePw()" class="px-6 py-3 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold cursor-pointer">${confirmText}</button>
          </div>
        </div>
      `);

      window.__submitAdminGatePw = async () => {
        const inp = document.getElementById(modalId);
        const pw = inp ? inp.value.trim() : '';
        if (!(await verifyAdminSecret(pw))) {
          showToast('관리자 비밀번호가 일치하지 않아요.', 'rose');
          if (inp) {
            inp.value = '';
            inp.focus();
          }
          return;
        }
        globalAdminUnlocked = true;
        if (typeof adminViewMode !== 'undefined') adminViewMode = true;
        closeModal();
        if (typeof updateSidebarUI === 'function') updateSidebarUI();
        if (typeof onSuccess === 'function') await onSuccess();
      };

      setTimeout(() => {
        const inp = document.getElementById(modalId);
        if (inp) inp.focus();
      }, 60);
    }

    function toggleGlobalAdminMode() {
      if (isAdminAuthenticated()) {
        globalAdminUnlocked = false;
        if (typeof adminViewMode !== 'undefined') adminViewMode = false;
        showToast('🔒 관리자 모드를 OFF 했어요.', 'sky');
        if (typeof updateSidebarUI === 'function') updateSidebarUI();
        if (typeof renderStage === 'function') renderStage();
        return;
      }
      openAdminPasswordGate({
        title: '관리자 모드를 켤까요?',
        description: 'ON 상태에서는 오답노트 삭제 및 관리자 기능을 비밀번호 재입력 없이 바로 쓸 수 있어요.',
        confirmText: '비밀번호 확인 후 ON',
        onSuccess: () => {
          showToast('🛠️ 관리자 모드가 ON 되었어요!', 'amber');
          if (typeof renderStage === 'function') renderStage();
        },
      });
    }

    function confirmResetModal() {
      openModal(`
        <div class="text-center">
          <div class="text-5xl mb-3">🔐</div>
          <h3 class="text-2xl font-extrabold text-slate-800 mb-2">정말 처음부터 초기화할까요?</h3>
          <p class="text-sm font-bold text-slate-500 mb-4">
            지금까지 모은 포켓몬 카드, 학습 진도, 오답노트가 모두 지워지고 첫 선물 팩 1개 상태로 돌아가요.<br/>
            <span class="text-rose-600">초기화하려면 관리자 모드 비밀번호를 입력하세요.</span>
          </p>
          <input
            id="reset-pw-input"
            type="password"
            inputmode="numeric"
            autocomplete="off"
            placeholder="관리자 비밀번호 입력"
            onkeydown="if(event.key === 'Enter'){ event.preventDefault(); executeFullReset(); }"
            class="w-full max-w-xs mx-auto block px-4 py-3 rounded-2xl border-2 border-rose-200 focus:border-rose-500 focus:outline-none text-center text-lg font-extrabold tracking-widest mb-5"
          />
          <div class="flex justify-center gap-3">
            <button onclick="closeModal()" class="px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold cursor-pointer">취소</button>
            <button onclick="executeFullReset()" class="px-6 py-3 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold cursor-pointer">비밀번호 확인 후 초기화</button>
          </div>
        </div>
      `);
      setTimeout(() => {
        const inp = document.getElementById('reset-pw-input');
        if (inp) inp.focus();
      }, 60);
    }

    async function executeFullReset() {
      const inp = document.getElementById('reset-pw-input');
      const pw = inp ? inp.value.trim() : '';
      if (!(await verifyAdminSecret(pw))) {
        showToast('관리자 비밀번호가 일치하지 않아요.', 'rose');
        if (inp) {
          inp.value = '';
          inp.focus();
        }
        return;
      }
      localStorage.removeItem(STATE_STORAGE_KEY);
      localStorage.removeItem(ALBUM_STORAGE_KEY);
      state = createInitialState();
      quizSession = null;
      closeModal();
      showToast('초기화가 완료되었어요! 첫 선물 팩 1개가 준비되었어요.', 'sky');
      switchTab('practice');
    }

    /*************************************************************************
     * 11. 키보드 단축키 (숫자 1~4 보기 선택, Enter/Space 다음 문제 · 카드 뒤집기)
     *************************************************************************/
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (typeof gugudanSession !== 'undefined' && gugudanSession) {
        if (gugudanSession.state === 'PLAYING') {
          if (/^[0-9]$/.test(e.key)) {
            e.preventDefault();
            pressGugudanDigit(Number(e.key));
          } else if (e.key === 'Backspace') {
            e.preventDefault();
            backspaceGugudanDigit();
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            submitGugudanAnswer();
          }
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          nextGugudanQuestion();
        }
        return;
      }

      if (typeof quizSession !== 'undefined' && quizSession && !quizSession.completed) {
        const curQ = quizSession.questions?.[quizSession.index];
        const isDirect = curQ && (curQ.inputType === 'spelling' || curQ.inputType === 'hanja_text');
        if (!quizSession.isAnswered && !isDirect && ['1', '2', '3', '4'].includes(e.key)) {
          e.preventDefault();
          if (typeof submitQuizChoice === 'function') submitQuizChoice(Number(e.key) - 1);
        } else if (quizSession.isAnswered && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          if (typeof nextQuizStep === 'function') nextQuizStep();
        }
      } else if (currentTab === 'pack' && state.activePack && (e.key === ' ' || e.key === 'Enter')) {
        if (state.activePack.flipped.some(f => !f)) {
          e.preventDefault();
          flipNextUnflippedCard();
        }
      }
    });

    /*************************************************************************
     * 12. 앱 초기화 (window.POKEMON_CARD_POOL 연동 + 새로고침 시 개봉 복원)
     *************************************************************************/
    function ensureInitialMainStageRendered() {
      const root = document.getElementById('main-stage');
      if (!root) return;

      if (state?.activePack && Array.isArray(state.activePack.flipped) && state.activePack.flipped.some(f => !f)) {
        currentTab = 'pack';
      }

      try {
        renderStage();
      } catch (err) {
        console.warn('[init] 첫 화면 렌더링 재시도 필요:', err);
      }

      if (!root.innerHTML || !root.innerHTML.trim()) {
        try {
          if (typeof renderDailyHub === 'function') {
            renderDailyHub(root, typeof isDailyNewsDoneToday === 'function' ? (!isDailyNewsDoneToday() && !dailyNewsBypassedForSession) : false);
          } else if (typeof renderPracticeHome === 'function') {
            renderPracticeHome(root);
          }
        } catch (fallbackErr) {
          console.warn('[init] 대체 첫 화면 렌더 실패:', fallbackErr);
        }
      }
    }

    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', ensureInitialMainStageRendered, { once: true });
    } else {
      ensureInitialMainStageRendered();
    }

    window.addEventListener('load', () => {
      const root = document.getElementById('main-stage');
      if (root && (!root.innerHTML || !root.innerHTML.trim())) {
        ensureInitialMainStageRendered();
      }
    }, { once: true });

    // QHD 화면 배율 수동 전환 (자동 / QHD 특대 / 크게 / 보통)
    const UI_SCALE_STORAGE_KEY = 'seojin_ui_scale_mode_v1';
    const UI_SCALE_MODES = [
      { key: 'auto',   cls: '',                label: '🖥️ 화면 크기: 자동 (QHD 맞춤)' },
      { key: 'qhd',    cls: 'ui-scale-qhd',    label: '🖥️ 화면 크기: QHD 특대 (2560)' },
      { key: 'large',  cls: 'ui-scale-large',  label: '🖥️ 화면 크기: 크게' },
      { key: 'normal', cls: 'ui-scale-normal', label: '🖥️ 화면 크기: 보통' },
    ];

    function applyUiScaleMode(modeKey) {
      const rootEl = document.documentElement;
      rootEl.classList.remove('ui-scale-normal', 'ui-scale-large', 'ui-scale-qhd');
      const found = UI_SCALE_MODES.find(m => m.key === modeKey) || UI_SCALE_MODES[0];
      if (found.cls) rootEl.classList.add(found.cls);
      const btn = document.getElementById('sidebar-scale-btn');
      if (btn) btn.textContent = found.label;
      try { localStorage.setItem(UI_SCALE_STORAGE_KEY, found.key); } catch {}
    }

    function cycleUiScaleMode() {
      let cur = 'auto';
      try { cur = localStorage.getItem(UI_SCALE_STORAGE_KEY) || 'auto'; } catch {}
      const idx = UI_SCALE_MODES.findIndex(m => m.key === cur);
      const next = UI_SCALE_MODES[(idx + 1) % UI_SCALE_MODES.length];
      applyUiScaleMode(next.key);
      showToast(`${next.label} 적용됨`, 'sky');
    }

    (function initUiScale() {
      let saved = 'auto';
      try { saved = localStorage.getItem(UI_SCALE_STORAGE_KEY) || 'auto'; } catch {}
      applyUiScaleMode(saved);
    })();

    // ---------- 아케이드 UI 테마 전환 & 3D 홀로그램 카드 틸트 ----------
    const UI_THEME_KEY = 'seojin_ui_theme_v1';

    // ---------- 다크모드(아케이드 테마) 전역 가독성·고대비 일괄 보정 ----------
    function injectArcadeDarkContrastFix() {
      if (document.getElementById('arcade-dark-contrast-fix-css')) return;
      const style = document.createElement('style');
      style.id = 'arcade-dark-contrast-fix-css';
      style.textContent = `
        /* 1. Tailwind 투명도 접미사(/60, /70, /75, /80, /90 등)가 붙은 밝은 배경 일괄 다크 보정 */
        body.theme-arcade .bg-white\\/70,
        body.theme-arcade .bg-white\\/75,
        body.theme-arcade .bg-white\\/80,
        body.theme-arcade .bg-white\\/85,
        body.theme-arcade .bg-white\\/90,
        body.theme-arcade .bg-white\\/95 {
          background-color: rgba(15, 23, 42, 0.84) !important;
          border-color: rgba(148, 163, 184, 0.32) !important;
        }
        body.theme-arcade .bg-slate-200\\/70,
        body.theme-arcade .bg-slate-200\\/80 {
          background-color: rgba(51, 65, 85, 0.72) !important;
        }
        body.theme-arcade .bg-amber-50\\/60,
        body.theme-arcade .bg-amber-50\\/70,
        body.theme-arcade .bg-amber-50\\/80,
        body.theme-arcade .bg-amber-50\\/90,
        body.theme-arcade .bg-amber-100\\/70 {
          background-color: rgba(120, 53, 15, 0.34) !important;
          border-color: rgba(251, 191, 36, 0.38) !important;
        }
        body.theme-arcade .bg-orange-50\\/70,
        body.theme-arcade .bg-orange-50\\/80 {
          background-color: rgba(124, 45, 18, 0.36) !important;
          border-color: rgba(251, 146, 60, 0.38) !important;
        }
        body.theme-arcade .bg-emerald-50\\/35,
        body.theme-arcade .bg-emerald-50\\/40,
        body.theme-arcade .bg-emerald-50\\/60,
        body.theme-arcade .bg-emerald-50\\/80,
        body.theme-arcade .bg-emerald-100\\/90 {
          background-color: rgba(6, 78, 59, 0.42) !important;
          border-color: rgba(52, 211, 153, 0.42) !important;
        }
        body.theme-arcade .bg-teal-50\\/70 {
          background-color: rgba(19, 78, 74, 0.42) !important;
          border-color: rgba(45, 212, 191, 0.38) !important;
        }
        body.theme-arcade .bg-skyNote-50\\/50,
        body.theme-arcade .bg-skyNote-50\\/60,
        body.theme-arcade .bg-skyNote-50\\/70,
        body.theme-arcade .bg-skyNote-50\\/80,
        body.theme-arcade .bg-skyNote-50\\/90 {
          background-color: rgba(12, 74, 110, 0.42) !important;
          border-color: rgba(56, 189, 248, 0.36) !important;
        }
        body.theme-arcade .bg-indigo-50\\/40,
        body.theme-arcade .bg-indigo-50\\/60,
        body.theme-arcade .bg-indigo-50\\/70 {
          background-color: rgba(49, 46, 129, 0.42) !important;
          border-color: rgba(129, 140, 248, 0.38) !important;
        }
        body.theme-arcade .bg-rose-50\\/40,
        body.theme-arcade .bg-rose-50\\/70,
        body.theme-arcade .bg-rose-100\\/70 {
          background-color: rgba(136, 19, 55, 0.35) !important;
          border-color: rgba(251, 113, 133, 0.4) !important;
        }
        body.theme-arcade .bg-pink-50\\/40,
        body.theme-arcade .bg-pink-50\\/50 {
          background-color: rgba(131, 24, 67, 0.34) !important;
          border-color: rgba(244, 114, 182, 0.36) !important;
        }

        /* 1-2. 파스텔 톤(-100) 배지 및 5과목 라운드 필 다크모드 고대비 보정 */
        body.theme-arcade .bg-skyNote-100,
        body.theme-arcade .bg-sky-100 {
          background-color: rgba(14, 165, 233, 0.22) !important;
          border-color: rgba(56, 189, 248, 0.42) !important;
        }
        body.theme-arcade .bg-emerald-100 {
          background-color: rgba(16, 185, 129, 0.22) !important;
          border-color: rgba(52, 211, 153, 0.42) !important;
        }
        body.theme-arcade .bg-amber-100 {
          background-color: rgba(245, 158, 11, 0.22) !important;
          border-color: rgba(251, 191, 36, 0.42) !important;
        }
        body.theme-arcade .bg-orange-100 {
          background-color: rgba(249, 115, 22, 0.22) !important;
          border-color: rgba(251, 146, 60, 0.42) !important;
        }
        body.theme-arcade .bg-rose-100 {
          background-color: rgba(244, 63, 94, 0.22) !important;
          border-color: rgba(251, 113, 133, 0.42) !important;
        }
        body.theme-arcade .bg-indigo-100 {
          background-color: rgba(99, 102, 241, 0.24) !important;
          border-color: rgba(129, 140, 248, 0.42) !important;
        }
        body.theme-arcade .bg-purple-100 {
          background-color: rgba(168, 85, 247, 0.24) !important;
          border-color: rgba(192, 132, 252, 0.42) !important;
        }
        body.theme-arcade .bg-teal-100 {
          background-color: rgba(20, 184, 166, 0.22) !important;
          border-color: rgba(45, 212, 191, 0.42) !important;
        }
        body.theme-arcade [id^="cycle-pill-"].bg-white {
          background-color: rgba(30, 41, 59, 0.92) !important;
          border-color: rgba(148, 163, 184, 0.34) !important;
          color: #cbd5e1 !important;
        }
        body.theme-arcade [id^="cycle-pill-"].bg-white:hover {
          background-color: rgba(51, 65, 85, 0.95) !important;
          border-color: #38bdf8 !important;
          color: #f8fafc !important;
        }
        body.theme-arcade [id^="sec-status-"].bg-skyNote-100 {
          background-color: rgba(14, 165, 233, 0.26) !important;
          color: #7dd3fc !important;
          border: 1px solid rgba(56, 189, 248, 0.45) !important;
        }
        body.theme-arcade [id^="sec-status-"].bg-emerald-100 {
          background-color: rgba(16, 185, 129, 0.26) !important;
          color: #6ee7b7 !important;
          border: 1px solid rgba(52, 211, 153, 0.45) !important;
        }

        /* 2. 투명도 접미사가 붙거나 어두운 톤 텍스트 가독성 보정 */
        body.theme-arcade .text-amber-800\\/80,
        body.theme-arcade .text-amber-900,
        body.theme-arcade .text-amber-800,
        body.theme-arcade .text-amber-700 {
          color: #fde68a !important;
        }
        body.theme-arcade .text-orange-800,
        body.theme-arcade .text-orange-700 {
          color: #fdba74 !important;
        }
        body.theme-arcade .text-emerald-900,
        body.theme-arcade .text-emerald-800,
        body.theme-arcade .text-emerald-700 {
          color: #6ee7b7 !important;
        }
        body.theme-arcade .text-teal-800,
        body.theme-arcade .text-teal-700 {
          color: #5eead4 !important;
        }
        body.theme-arcade .text-rose-900,
        body.theme-arcade .text-rose-800,
        body.theme-arcade .text-rose-700,
        body.theme-arcade .text-rose-600 {
          color: #fda4af !important;
        }
        body.theme-arcade .text-pink-700,
        body.theme-arcade .text-pink-600 {
          color: #f9a8d4 !important;
        }
        body.theme-arcade .text-indigo-900,
        body.theme-arcade .text-indigo-800,
        body.theme-arcade .text-indigo-700 {
          color: #a5b4fc !important;
        }
        body.theme-arcade .text-purple-900,
        body.theme-arcade .text-purple-800,
        body.theme-arcade .text-purple-700 {
          color: #d8b4fe !important;
        }
        body.theme-arcade .text-skyNote-800,
        body.theme-arcade .text-skyNote-700,
        body.theme-arcade .text-sky-900,
        body.theme-arcade .text-sky-800 {
          color: #7dd3fc !important;
        }
        body.theme-arcade .text-slate-900,
        body.theme-arcade .text-slate-800 {
          color: #f8fafc !important;
        }
        body.theme-arcade .text-slate-700 {
          color: #e2e8f0 !important;
        }
        body.theme-arcade .text-slate-600 {
          color: #cbd5e1 !important;
        }
        body.theme-arcade .text-slate-500 {
          color: #94a3b8 !important;
        }

        /* 3. 밝은 포인트 배지/버튼 안에서는 어두운 글자 유지 (대비 보호) */
        body.theme-arcade .bg-amber-400,
        body.theme-arcade .bg-amber-400 *,
        body.theme-arcade .bg-amber-300,
        body.theme-arcade .bg-amber-300 *,
        body.theme-arcade .bg-yellow-300,
        body.theme-arcade .bg-yellow-300 *,
        body.theme-arcade .bg-sky-400,
        body.theme-arcade .bg-sky-400 *,
        body.theme-arcade .from-pink-400.via-amber-300,
        body.theme-arcade .from-pink-400.via-amber-300 *,
        body.theme-arcade .from-amber-400.via-yellow-300,
        body.theme-arcade .from-amber-400.via-yellow-300 *,
        body.theme-arcade #pack-rip-strip,
        body.theme-arcade #pack-rip-strip * {
          color: #0f172a !important;
        }

        /* 4. 데일리 연속 달성(Streak) 배너 다크모드 전용 고대비 스타일 */
        body.theme-arcade .daily-streak-banner {
          background: linear-gradient(135deg, rgba(30, 41, 59, 0.92), rgba(15, 23, 42, 0.96)) !important;
          border-color: rgba(251, 191, 36, 0.42) !important;
        }
        body.theme-arcade .daily-streak-badge {
          background: linear-gradient(90deg, #ea580c, #d97706) !important;
          color: #ffffff !important;
        }
        body.theme-arcade .daily-streak-status {
          color: #fde68a !important;
        }
        body.theme-arcade .daily-streak-next-pill {
          background: rgba(15, 23, 42, 0.92) !important;
          border-color: rgba(251, 191, 36, 0.48) !important;
          color: #f8fafc !important;
        }
        body.theme-arcade .daily-streak-next-pill .text-rose-600 {
          color: #fbbf24 !important;
        }
        body.theme-arcade .daily-streak-card.is-next {
          background: rgba(30, 41, 59, 0.95) !important;
          border-color: #fb923c !important;
          box-shadow: 0 0 0 2px rgba(251, 146, 60, 0.28) !important;
          color: #ffffff !important;
        }
        body.theme-arcade .daily-streak-card.is-locked {
          background: rgba(15, 23, 42, 0.78) !important;
          border-color: rgba(148, 163, 184, 0.34) !important;
          color: #e2e8f0 !important;
        }
        body.theme-arcade .daily-streak-card.is-reached {
          background: rgba(6, 78, 59, 0.55) !important;
          border-color: rgba(52, 211, 153, 0.72) !important;
          color: #ecfdf5 !important;
        }
        body.theme-arcade .daily-streak-card.is-locked .daily-streak-dday {
          color: #94a3b8 !important;
        }
        body.theme-arcade .daily-streak-card.is-next .daily-streak-dday {
          color: #fdba74 !important;
        }
        body.theme-arcade .daily-streak-card.is-reached .daily-streak-dday {
          color: #6ee7b7 !important;
        }
        body.theme-arcade .daily-streak-card .daily-streak-reward {
          color: #cbd5e1 !important;
        }
        body.theme-arcade .daily-streak-card.is-next .daily-streak-reward {
          color: #fef3c7 !important;
        }
        body.theme-arcade .daily-streak-footnote {
          color: #cbd5e1 !important;
        }

        /* 5. 입력창 · 셀렉트 · 날짜 선택기 · 모달 입력 다크모드 고대비 */
        body.theme-arcade input:not([type="checkbox"]):not([type="radio"]):not([type="file"]),
        body.theme-arcade select,
        body.theme-arcade textarea {
          background-color: #0f172a !important;
          color: #f8fafc !important;
          border-color: rgba(148, 163, 184, 0.45) !important;
          color-scheme: dark;
        }
        body.theme-arcade input::placeholder,
        body.theme-arcade textarea::placeholder {
          color: #94a3b8 !important;
        }
        body.theme-arcade select option {
          background-color: #0f172a;
          color: #f8fafc;
        }
      `;
      (document.head || document.documentElement).appendChild(style);
    }

    function applyUiTheme(themeName) {
      injectArcadeDarkContrastFix();
      const isArcade = themeName !== 'light';
      document.body.classList.toggle('theme-arcade', isArcade);
      document.documentElement.style.backgroundColor = isArcade ? '#0f172a' : '#f8fafc';
      document.documentElement.style.colorScheme = isArcade ? 'dark' : 'light';
      const btn = document.getElementById('sidebar-theme-btn');
      if (btn) {
        btn.textContent = isArcade ? '🕹️ 테마: 아케이드 (다크)' : '☀️ 테마: 라이트 (밝은 노트)';
      }
    }

    function toggleArcadeTheme() {
      const next = document.body.classList.contains('theme-arcade') ? 'light' : 'arcade';
      try { localStorage.setItem(UI_THEME_KEY, next); } catch {}
      applyUiTheme(next);
      showToast(next === 'arcade' ? '🕹️ 세련된 아케이드 UI로 전환했어요!' : '☀️ 밝은 노트 모드로 전환했어요!', 'sky');
    }

    (function initArcadeThemeAndTilt() {
      let saved = 'arcade';
      try { saved = localStorage.getItem(UI_THEME_KEY) || 'arcade'; } catch {}
      applyUiTheme(saved);

      document.addEventListener('mousemove', (e) => {
        const card = e.target.closest('.album-card-frame, .flip-card.is-flipped');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * 14;
        const ry = (px - 0.5) * 14;
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) scale(1.03)`;
        let glare = card.querySelector('.holo-glare');
        if (!glare) {
          glare = document.createElement('div');
          glare.className = 'holo-glare';
          const targetFace = card.classList.contains('flip-card') ? card.querySelector('.card-front') : card;
          if (targetFace) targetFace.appendChild(glare);
        }
        if (glare) {
          glare.style.background = `radial-gradient(circle at ${(px * 100).toFixed(0)}% ${(py * 100).toFixed(0)}%, rgba(255,255,255,0.55) 0%, rgba(56,189,248,0.18) 38%, transparent 72%)`;
        }
      });

      document.addEventListener('mouseout', (e) => {
        const card = e.target.closest('.album-card-frame, .flip-card.is-flipped');
        if (!card) return;
        if (!card.contains(e.relatedTarget)) {
          card.style.transform = '';
        }
      });
    })();
