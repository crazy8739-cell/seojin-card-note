// 22. 서진이만의 비밀 금고 플러그인 (PIN 잠금 · 확인하면 사라지는 스티커/응원 쪽지함 · 최애 포켓몬 카드 금고)
// - 서진이가 직접 정한 4자리 숫자 비밀번호로만 열 수 있으며, 다른 메뉴로 이동하거나 화면을 끄면 자동 잠금됩니다.
// - 부모님은 금고를 열지 않고도 '비밀 쪽지 넣기(우체통)'나 '칭찬스티커 부여'로 축하 메시지를 안전하게 보낼 수 있습니다.
// - 서진이가 쪽지를 읽고 [확인 완료(쪽지 없애기)]를 누르면 목록에서 사라지며, 클라우드 동기화 후에도 다시 뜨지 않습니다.
(function initSeojinVaultModule() {
  let vaultUnlocked = false;
  let pinInputBuffer = '';
  let pinSetupStep = 1; // 1: 첫 입력, 2: 확인 입력
  let pinSetupFirst = '';
  let vaultCardPickerSearch = '';
  let vaultCardPickerTier = 'ALL';
  let vaultSubTab = 'all'; // 'all' | 'notes' | 'cards'

  // ---------------------------------------------------------------------------
  // 1. 금고 상태 관리 & 기본 헬퍼
  // ---------------------------------------------------------------------------
  function ensureVaultState() {
    const defaults = {
      pin: '',              // 서진이 4자리 비밀번호 (비어 있으면 최초 설정 화면)
      pinUpdatedAt: 0,
      notes: [],            // [{ id, type, icon, title, message, from, date, at }]
      readNoteIds: [],      // 확인 후 사라진 쪽지 ID (재동기화 부활 방지)
      favoriteCardIds: [],  // 금고에 넣어둔 좋아하는 포켓몬 카드 ID 목록
      favUpdatedAt: 0,
    };

    if (typeof state !== 'object' || !state) return defaults;
    if (!state.seojinVault || typeof state.seojinVault !== 'object') {
      state.seojinVault = { ...defaults };
    }
    const v = state.seojinVault;
    if (typeof v.pin !== 'string') v.pin = '';
    if (typeof v.pinUpdatedAt !== 'number') v.pinUpdatedAt = 0;
    if (!Array.isArray(v.notes)) v.notes = [];
    if (!Array.isArray(v.readNoteIds)) v.readNoteIds = [];
    if (!Array.isArray(v.favoriteCardIds)) v.favoriteCardIds = [];
    if (typeof v.favUpdatedAt !== 'number') v.favUpdatedAt = 0;
    return v;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getTodaySafe() {
    return typeof getTodayKey === 'function' ? getTodayKey() : new Date().toISOString().slice(0, 10);
  }

  function requestParentAuth({ title, subtitle, confirmLabel, onSuccess }) {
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
  // 2. 쪽지함 관리 (도착 추가 · 확인 후 영구 삭제)
  // ---------------------------------------------------------------------------
  function pushVaultNote(note) {
    if (!note || !note.id) return false;
    const v = ensureVaultState();
    if (v.readNoteIds.includes(note.id)) return false;
    if (v.notes.some((n) => n.id === note.id)) return false;

    v.notes.unshift({
      id: String(note.id),
      type: note.type || 'letter',
      icon: note.icon || '💌',
      title: String(note.title || '비밀 축하 쪽지가 도착했어요!'),
      message: String(note.message || ''),
      from: String(note.from || '엄마 · 아빠'),
      date: note.date || getTodaySafe(),
      at: Number(note.at) || Date.now(),
    });
    v.notes = v.notes.slice(0, 50);
    if (typeof saveState === 'function') saveState();
    return true;
  }

  // 기존 lastParentGift 방식 데이터가 있으면 자동으로 비밀 쪽지함으로 이관
  function syncLegacyParentGiftToVault() {
    if (typeof state !== 'object' || !state || !state.dailyExam?.lastParentGift) return;
    const g = state.dailyExam.lastParentGift;
    if (!g || !g.id) return;
    if (g.type === 'sticker') {
      pushVaultNote({
        id: g.id,
        type: 'sticker',
        icon: g.icon || '🌟',
        title: `${Number(g.num || state.dailyExam.stamps || 1)}번째 칭찬스티커 축하 쪽지!`,
        message: g.comment || '오늘도 정말 잘했어요!',
        from: '부모님 칭찬스티커',
        date: g.date || getTodaySafe(),
        at: g.at || Date.now(),
      });
    } else if (g.type === 'ticket') {
      pushVaultNote({
        id: g.id,
        type: 'ticket',
        icon: '🎟️',
        title: '데일리 20문항 시험 응시권이 도착했어요!',
        message: `사용 가능한 응시권이 ${g.tickets || 1}회 열렸어요. 차분하게 실력을 발휘해 봐요!`,
        from: '부모님 시험 응시권',
        date: g.date || getTodaySafe(),
        at: g.at || Date.now(),
      });
    }
  }

  window.openVaultNoteModal = function (noteId) {
    if (!vaultUnlocked) return;
    const v = ensureVaultState();
    const note = v.notes.find((n) => n.id === noteId);
    if (!note || typeof openModal !== 'function') return;

    if (typeof playSfx === 'function') {
      try { playSfx('achieve'); } catch {}
    }
    if (typeof launchConfetti === 'function') {
      try { launchConfetti(false, 'SR'); } catch {}
    }

    openModal(`
      <div class="text-center py-2">
        <div class="inline-block px-3.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold mb-3">
          💌 ${escapeHtml(note.from)} · ${escapeHtml(note.date)}
        </div>
        <div class="text-7xl mb-3 animate-bounce">${escapeHtml(note.icon || '💌')}</div>
        <h3 class="text-2xl font-extrabold text-slate-800 mb-3">${escapeHtml(note.title)}</h3>
        <div class="max-w-md mx-auto my-4 p-5 rounded-2xl bg-gradient-to-br from-amber-50 to-pink-50 border-2 border-amber-300 text-base font-extrabold text-slate-800 leading-relaxed whitespace-pre-line">
          "${escapeHtml(note.message)}"
        </div>
        <p class="text-xs font-bold text-slate-400 mb-5">
          ※ 아래 버튼을 누르면 이 축하 쪽지는 확인 완료되어 금고에서 깔끔하게 사라져요!
        </p>
        <div class="flex items-center justify-center gap-2.5 flex-wrap">
          <button type="button" onclick="confirmReadAndBurnVaultNote('${escapeHtml(note.id)}')"
            class="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 to-amber-500 hover:from-pink-600 hover:to-amber-600 text-white font-extrabold text-base shadow-lg cursor-pointer">
            💖 잘 읽었어요! (쪽지 없애기)
          </button>
          <button type="button" onclick="closeModal()"
            class="px-5 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-sm cursor-pointer">
            조금 더 간직할래요
          </button>
        </div>
      </div>
    `);
  };

  window.confirmReadAndBurnVaultNote = function (noteId) {
    const v = ensureVaultState();
    v.notes = v.notes.filter((n) => n.id !== noteId);
    if (!v.readNoteIds.includes(noteId)) {
      v.readNoteIds.push(noteId);
      v.readNoteIds = v.readNoteIds.slice(-200);
    }
    if (typeof saveState === 'function') saveState();
    if (typeof closeModal === 'function') closeModal();
    if (typeof showToast === 'function') showToast('✨ 축하 쪽지를 잘 읽고 정리했어요!', 'green');
    if (typeof renderStage === 'function') renderStage();
  };

  // 부모님이 금고를 열지 않고도 서진이 금고로 비밀 응원 쪽지 넣기 (우체통 기능)
  window.openSendParentSecretNoteModal = function () {
    requestParentAuth({
      title: '📮 서진이 금고에 비밀 쪽지 넣기',
      subtitle: '금고 안은 열리지 않고, 서진이만 열어볼 수 있는 비밀 축하·응원 쪽지를 보냅니다.',
      confirmLabel: '확인 후 쪽지 쓰기',
      onSuccess: () => {
        if (typeof openModal !== 'function') return;
        const fromId = `vault-note-from-${Date.now()}`;
        const iconId = `vault-note-icon-${Date.now()}`;
        const msgId = `vault-note-msg-${Date.now()}`;
        const iconList = ['💌', '🎉', '🌟', '💖', '🏆', '🐣', '🎁', '🌈'];
        const isDark = document.body.classList.contains('theme-arcade');
        const textareaStyle = isDark
          ? 'background-color:#0f172a; color:#f8fafc; caret-color:#38bdf8;'
          : 'background-color:#ffffff; color:#0f172a; caret-color:#0284c7;';

        openModal(`
          <div class="text-center">
            <div class="text-5xl mb-2">📮</div>
            <h3 class="text-2xl font-extrabold text-slate-800 mb-1">서진이 비밀 금고로 쪽지 보내기</h3>
            <p class="text-sm font-bold text-slate-500 mb-4">
              서진이가 자기 비밀번호로 금고를 열었을 때만 보이며, 읽고 확인하면 자동으로 사라집니다!
            </p>

            <div class="text-left space-y-3 mb-5">
              <div>
                <label class="block text-xs font-extrabold text-slate-500 mb-1">보내는 사람</label>
                <div class="flex gap-2 flex-wrap mb-1.5">
                  ${['아빠가', '엄마가', '엄마·아빠가'].map((who) => `
                    <button type="button" onclick="document.getElementById('${fromId}').value='${who}'"
                      class="px-3 py-1 rounded-lg bg-skyNote-50 hover:bg-skyNote-100 border border-skyNote-200 text-skyNote-800 text-xs font-extrabold cursor-pointer">
                      ${who}
                    </button>
                  `).join('')}
                </div>
                <input id="${fromId}" type="text" value="아빠가" maxlength="20"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-extrabold text-slate-800" />
              </div>

              <div>
                <label class="block text-xs font-extrabold text-slate-500 mb-1">쪽지 스티커 선택</label>
                <input id="${iconId}" type="hidden" value="💌" />
                <div class="flex gap-1.5 flex-wrap">
                  ${iconList.map((ic, idx) => `
                    <button type="button"
                      onclick="document.getElementById('${iconId}').value='${ic}'; this.parentElement.querySelectorAll('button').forEach(b=>b.classList.remove('ring-2','ring-amber-500','bg-amber-100')); this.classList.add('ring-2','ring-amber-500','bg-amber-100');"
                      class="w-10 h-10 rounded-xl border border-slate-200 text-xl cursor-pointer transition ${idx === 0 ? 'ring-2 ring-amber-500 bg-amber-100' : 'bg-white hover:bg-slate-50'}">
                      ${ic}
                    </button>
                  `).join('')}
                </div>
              </div>

              <div>
                <label class="block text-xs font-extrabold text-slate-500 mb-1">축하 · 응원 메시지</label>
                <textarea id="${msgId}" rows="3" maxlength="200"
                  style="${textareaStyle}"
                  placeholder="예: 서진아 오늘 혼자서도 집중해서 공부하는 모습 정말 멋졌어! 사랑해!"
                  class="w-full px-3.5 py-2.5 rounded-xl border-2 border-amber-300 focus:border-amber-500 focus:outline-none text-sm font-bold placeholder:text-slate-400"></textarea>
              </div>
            </div>

            <div class="flex justify-center gap-3">
              <button type="button" onclick="closeModal()" class="px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold cursor-pointer">취소</button>
              <button type="button" onclick="submitParentSecretNote(document.getElementById('${fromId}').value, document.getElementById('${iconId}').value, document.getElementById('${msgId}').value)"
                class="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-pink-500 hover:from-amber-600 hover:to-pink-600 text-white font-extrabold shadow cursor-pointer">
                📮 비밀 금고에 쏙 넣기
              </button>
            </div>
          </div>
        `);
      },
    });
  };

  window.submitParentSecretNote = function (fromVal, iconVal, msgVal) {
    const msg = String(msgVal || '').trim();
    if (!msg) {
      if (typeof showToast === 'function') showToast('서진이에게 보낼 메시지를 입력해 주세요!', 'amber');
      return;
    }
    const from = String(fromVal || '').trim() || '엄마·아빠가';
    const now = Date.now();
    pushVaultNote({
      id: `letter_${now}`,
      type: 'letter',
      icon: iconVal || '💌',
      title: `${from} 보낸 비밀 응원 쪽지!`,
      message: msg,
      from,
      date: getTodaySafe(),
      at: now,
    });
    if (typeof closeModal === 'function') closeModal();
    if (typeof showToast === 'function') showToast('📮 서진이 비밀 금고 쪽지함에 쏙 넣어두었어요!', 'green');
    if (typeof renderStage === 'function') renderStage();
  };

  // ---------------------------------------------------------------------------
  // 3. 좋아하는 포켓몬 카드 금고 보관/해제 관리
  // ---------------------------------------------------------------------------
  function getVaultFavoriteCards() {
    const v = ensureVaultState();
    const album = typeof loadAlbum === 'function' ? loadAlbum() : {};
    const cards = [];
    v.favoriteCardIds.forEach((id) => {
      if (album[id]) {
        cards.push(album[id]);
      } else if (typeof findCardByIdAnySource === 'function') {
        const found = findCardByIdAnySource(id);
        if (found) cards.push(found);
      }
    });
    return cards;
  }

  function isCardInVault(cardId) {
    const v = ensureVaultState();
    return v.favoriteCardIds.includes(cardId);
  }

  window.toggleCardInVault = function (encodedId, fromAlbumModal = false) {
    const cardId = decodeURIComponent(encodedId);
    const v = ensureVaultState();
    const exists = v.favoriteCardIds.includes(cardId);

    if (exists) {
      // 앨범 모달에서 잠긴 상태로 남이 함부로 빼지 못하도록 보호
      if (fromAlbumModal && !vaultUnlocked) {
        if (typeof showToast === 'function') {
          showToast('🔐 이미 서진이 비밀 금고에 보관된 카드예요! 빼려면 비밀 금고 비밀번호를 풀어 주세요.', 'amber');
        }
        return;
      }
      v.favoriteCardIds = v.favoriteCardIds.filter((id) => id !== cardId);
      v.favUpdatedAt = Date.now();
      if (typeof saveState === 'function') saveState();
      if (typeof showToast === 'function') showToast('카드를 비밀 금고에서 꺼냈어요.', 'sky');
    } else {
      v.favoriteCardIds.unshift(cardId);
      v.favUpdatedAt = Date.now();
      if (typeof saveState === 'function') saveState();
      if (typeof playSfx === 'function') {
        try { playSfx('flip'); } catch {}
      }
      if (typeof showToast === 'function') showToast('💎 서진이 비밀 금고에 소중히 보관했어요!', 'green');
    }

    if (fromAlbumModal && typeof openAlbumCardZoom === 'function') {
      openAlbumCardZoom(encodedId);
      return;
    }
    if (document.getElementById('vault-card-picker-modal-root')) {
      renderVaultCardPickerModal();
    }
    if (typeof renderStage === 'function') renderStage();
  };

  window.openVaultCardPickerModal = function () {
    if (!vaultUnlocked) return;
    vaultCardPickerSearch = '';
    vaultCardPickerTier = 'ALL';
    renderVaultCardPickerModal();
  };

  window.onVaultPickerFilterChange = function (searchVal, tierVal) {
    if (typeof searchVal === 'string') vaultCardPickerSearch = searchVal;
    if (typeof tierVal === 'string') vaultCardPickerTier = tierVal;
    renderVaultCardPickerModal();
  };

  function renderVaultCardPickerModal() {
    if (typeof openModal !== 'function') return;
    const v = ensureVaultState();
    const album = typeof loadAlbum === 'function' ? loadAlbum() : {};
    const owned = Object.values(album);
    const q = vaultCardPickerSearch.trim().toLowerCase();
    const rankMap = typeof TIER_RANK === 'object' ? TIER_RANK : { UR: 8, SAR: 7, SR: 6, AR: 5, RR: 4, R: 3, U: 2, C: 1 };

    const filtered = owned
      .filter((c) => {
        if (vaultCardPickerTier !== 'ALL' && c.tier !== vaultCardPickerTier) return false;
        if (!q) return true;
        const ko = typeof getKoreanCardName === 'function' ? getKoreanCardName(c.name).toLowerCase() : '';
        return ko.includes(q) || String(c.name || '').toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const aIn = v.favoriteCardIds.includes(a.id) ? 1 : 0;
        const bIn = v.favoriteCardIds.includes(b.id) ? 1 : 0;
        if (aIn !== bIn) return bIn - aIn;
        return (rankMap[b.tier] || 0) - (rankMap[a.tier] || 0);
      })
      .slice(0, 48);

    openModal(`
      <div id="vault-card-picker-modal-root">
        <div class="flex items-start justify-between flex-wrap gap-2 mb-3">
          <div>
            <h3 class="text-xl font-extrabold text-slate-800">💎 내 앨범에서 최애 카드 금고에 담기</h3>
            <p class="text-xs font-bold text-slate-500 mt-0.5">좋아하는 카드를 누르면 비밀 금고에 바로 보관되거나 꺼내져요! (현재 ${v.favoriteCardIds.length}장 보관 중)</p>
          </div>
          <button type="button" onclick="closeModal()" class="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer">완료</button>
        </div>

        <div class="flex flex-wrap gap-2 mb-3">
          <input type="search" value="${escapeHtml(vaultCardPickerSearch)}"
            oninput="onVaultPickerFilterChange(this.value, '${vaultCardPickerTier}')"
            placeholder="🔍 포켓몬 이름 검색 (예: 피카츄, 리자몽...)"
            class="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-800" />
          <div class="flex flex-wrap gap-1">
            ${['ALL', 'UR', 'SAR', 'SR', 'AR', 'RR', 'R'].map((t) => `
              <button type="button" onclick="onVaultPickerFilterChange('${escapeHtml(vaultCardPickerSearch)}', '${t}')"
                class="px-2.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                  vaultCardPickerTier === t ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }">${t === 'ALL' ? '전체' : t}</button>
            `).join('')}
          </div>
        </div>

        ${filtered.length === 0 ? `
          <div class="py-10 text-center text-sm font-bold text-slate-400">
            조건에 맞는 보유 카드가 없어요.
          </div>
        ` : `
          <div class="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-[54vh] overflow-y-auto pr-1">
            ${filtered.map((c) => {
              const inVault = v.favoriteCardIds.includes(c.id);
              const koName = typeof getKoreanCardName === 'function' ? getKoreanCardName(c.name) : c.name;
              const enc = encodeURIComponent(c.id);
              return `
                <button type="button" onclick="toggleCardInVault('${enc}', false)"
                  class="p-2 rounded-2xl border-2 text-center transition cursor-pointer relative ${
                    inVault ? 'bg-amber-50 border-amber-400 shadow-sm' : 'bg-white border-slate-200 hover:border-skyNote-300'
                  }">
                  ${inVault ? '<span class="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold shadow">💎 금고</span>' : ''}
                  <img src="${c.image}" alt="${escapeHtml(c.name)}" loading="lazy" class="w-full aspect-[5/7] object-cover rounded-lg mb-1.5" />
                  <div class="text-[11px] font-extrabold text-slate-800 truncate">${escapeHtml(koName)}</div>
                  <div class="text-[10px] font-bold text-slate-400">${escapeHtml(c.tier || 'C')}</div>
                </button>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `);
  }

  // ---------------------------------------------------------------------------
  // 4. 서진이 금고 4자리 비밀번호 (PIN) 설정 · 잠금 해제 · 변경 · 초기화
  // ---------------------------------------------------------------------------
  window.pressVaultPinDigit = function (digit) {
    if (pinInputBuffer.length >= 4) return;
    pinInputBuffer += String(digit);
    updateVaultPinDots();

    if (pinInputBuffer.length === 4) {
      setTimeout(handleVaultPinComplete, 120);
    }
  };

  window.backspaceVaultPinDigit = function () {
    pinInputBuffer = pinInputBuffer.slice(0, -1);
    updateVaultPinDots();
  };

  window.clearVaultPinDigits = function () {
    pinInputBuffer = '';
    updateVaultPinDots();
  };

  function updateVaultPinDots() {
    for (let i = 0; i < 4; i++) {
      const dot = document.getElementById(`vault-pin-dot-${i}`);
      if (!dot) continue;
      const filled = i < pinInputBuffer.length;
      dot.className = `w-12 h-12 rounded-2xl border-2 flex items-center justify-center text-2xl font-extrabold transition ${
        filled
          ? 'bg-amber-400 border-amber-500 text-slate-900 scale-105 shadow'
          : 'bg-slate-50 border-slate-300 text-slate-300'
      }`;
      dot.textContent = filled ? '★' : '•';
    }
  }

  function handleVaultPinComplete() {
    const v = ensureVaultState();
    const entered = pinInputBuffer;
    pinInputBuffer = '';

    // 최초 PIN 설정 모드
    if (!v.pin) {
      if (pinSetupStep === 1) {
        pinSetupFirst = entered;
        pinSetupStep = 2;
        if (typeof showToast === 'function') showToast('같은 4자리 비밀번호를 한 번 더 눌러 확인해 주세요!', 'sky');
        if (typeof renderStage === 'function') renderStage();
        return;
      }
      if (entered !== pinSetupFirst) {
        pinSetupStep = 1;
        pinSetupFirst = '';
        if (typeof showToast === 'function') showToast('❌ 두 번 누른 숫자가 달라요! 처음부터 다시 정해 주세요.', 'rose');
        if (typeof renderStage === 'function') renderStage();
        return;
      }
      v.pin = entered;
      v.pinUpdatedAt = Date.now();
      pinSetupStep = 1;
      pinSetupFirst = '';
      vaultUnlocked = true;
      if (typeof saveState === 'function') saveState();
      if (typeof playSfx === 'function') {
        try { playSfx('achieve'); } catch {}
      }
      if (typeof showToast === 'function') showToast('🔐 서진이만의 비밀 금고 비밀번호가 설정되었어요!', 'green');
      if (typeof renderStage === 'function') renderStage();
      return;
    }

    // 잠금 해제 모드
    if (entered === v.pin) {
      vaultUnlocked = true;
      if (typeof playSfx === 'function') {
        try { playSfx('craft'); } catch {}
      }
      if (typeof showToast === 'function') showToast('🔓 철컥! 서진이의 비밀 금고가 열렸어요!', 'green');
      if (typeof renderStage === 'function') renderStage();
    } else {
      if (typeof showToast === 'function') showToast('❌ 비밀번호가 틀렸어요! 다시 눌러 보세요.', 'rose');
      updateVaultPinDots();
    }
  }

  window.lockSeojinVault = function () {
    vaultUnlocked = false;
    pinInputBuffer = '';
    if (typeof showToast === 'function') showToast('🔒 서진이 비밀 금고를 잠갔어요!', 'sky');
    if (typeof renderStage === 'function') renderStage();
  };

  window.startChangeVaultPin = function () {
    if (!vaultUnlocked) return;
    const v = ensureVaultState();
    v.pin = '';
    v.pinUpdatedAt = Date.now();
    pinSetupStep = 1;
    pinSetupFirst = '';
    pinInputBuffer = '';
    vaultUnlocked = false;
    if (typeof saveState === 'function') saveState();
    if (typeof showToast === 'function') showToast('🔑 새 4자리 비밀번호를 정해 주세요!', 'sky');
    if (typeof renderStage === 'function') renderStage();
  };

  window.resetVaultPinWithParentPw = function () {
    requestParentAuth({
      title: '🔑 서진이 금고 비밀번호 초기화',
      subtitle: '서진이가 비밀번호를 잊어버렸을 때만 부모님 비밀번호로 초기화할 수 있습니다. (쪽지와 카드는 안전하게 유지됩니다)',
      confirmLabel: '비밀번호 초기화',
      onSuccess: () => {
        const v = ensureVaultState();
        v.pin = '';
        v.pinUpdatedAt = Date.now();
        pinSetupStep = 1;
        pinSetupFirst = '';
        pinInputBuffer = '';
        vaultUnlocked = false;
        if (typeof saveState === 'function') saveState();
        if (typeof showToast === 'function') showToast('🔑 금고 비밀번호를 초기화했어요. 서진이가 새 비밀번호를 정할 수 있어요!', 'green');
        if (typeof renderStage === 'function') renderStage();
      },
    });
  };

  window.setVaultSubTab = function (tab) {
    vaultSubTab = tab;
    if (typeof renderStage === 'function') renderStage();
  };

  // ---------------------------------------------------------------------------
  // 5. 금고 화면 렌더링 (잠금 화면 vs 열린 금고 내부)
  // ---------------------------------------------------------------------------
  function renderVaultLockScreen(root) {
    const v = ensureVaultState();
    const isSetup = !v.pin;
    const unreadCount = v.notes.length;

    root.innerHTML = `
      <section class="max-w-xl mx-auto bg-white rounded-3xl border-2 border-amber-300 p-7 sm:p-8 shadow-sm text-center">
        <div class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold mb-3">
          <span>🔐 서진이 전용 개인 금고</span>
          ${unreadCount > 0 ? `<span class="px-2 py-0.5 rounded-full bg-rose-500 text-white">💌 새 쪽지 ${unreadCount}통 도착!</span>` : ''}
        </div>

        <div class="text-6xl mb-3">${isSetup ? '✨🔐' : '🔐'}</div>
        <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-800 mb-1.5">
          ${isSetup
            ? (pinSetupStep === 1 ? '서진이 비밀 금고 비밀번호 만들기' : '비밀번호를 한 번 더 눌러 주세요!')
            : '서진이 비밀 금고 열기'}
        </h2>
        <p class="text-sm font-bold text-slate-500 mb-6">
          ${isSetup
            ? '서진이만 아는 4자리 숫자를 정하면 아무도 내 쪽지와 최애 카드를 몰래 볼 수 없어요!'
            : '서진이만 아는 4자리 비밀 숫자를 눌러 금고를 열어 보세요.'}
        </p>

        <!-- 4자리 비밀번호 표시칸 -->
        <div class="flex items-center justify-center gap-3 mb-6">
          ${[0, 1, 2, 3].map((i) => `
            <div id="vault-pin-dot-${i}" class="w-12 h-12 rounded-2xl border-2 bg-slate-50 border-slate-300 text-slate-300 flex items-center justify-center text-2xl font-extrabold transition">•</div>
          `).join('')}
        </div>

        <!-- 0~9 터치 숫자패드 -->
        <div class="grid grid-cols-3 gap-2.5 max-w-[290px] mx-auto select-none mb-6">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `
            <button type="button" onclick="pressVaultPinDigit(${n})"
              class="py-4 rounded-2xl bg-slate-50 hover:bg-amber-50 border-2 border-slate-200 hover:border-amber-400 active:scale-95 text-2xl font-extrabold text-slate-800 transition cursor-pointer">
              ${n}
            </button>
          `).join('')}
          <button type="button" onclick="clearVaultPinDigits()"
            class="py-4 rounded-2xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-200 active:scale-95 text-xs font-extrabold text-slate-600 transition cursor-pointer">
            초기화
          </button>
          <button type="button" onclick="pressVaultPinDigit(0)"
            class="py-4 rounded-2xl bg-slate-50 hover:bg-amber-50 border-2 border-slate-200 hover:border-amber-400 active:scale-95 text-2xl font-extrabold text-slate-800 transition cursor-pointer">
            0
          </button>
          <button type="button" onclick="backspaceVaultPinDigit()"
            class="py-4 rounded-2xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-200 active:scale-95 text-base font-extrabold text-slate-700 transition cursor-pointer">
            ⌫
          </button>
        </div>

        <!-- 비밀번호 분실 초기화 (부모님 확인) -->
        ${!isSetup ? `
          <div class="pt-5 border-t border-slate-200 flex items-center justify-center">
            <button type="button" onclick="resetVaultPinWithParentPw()"
              class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 text-xs font-extrabold cursor-pointer transition">
              🔑 비밀번호를 잊어버렸어요
            </button>
          </div>
        ` : ''}
      </section>
    `;
    updateVaultPinDots();
  }

  function renderVaultUnlockedView(root) {
    const v = ensureVaultState();
    const notes = v.notes;
    const favCards = getVaultFavoriteCards();

    root.innerHTML = `
      <section class="space-y-6 max-w-4xl mx-auto">
        <!-- 상단 금고 헤더 -->
        <div class="bg-white rounded-3xl border-2 border-amber-300 p-6 sm:p-7 shadow-sm">
          <div class="flex items-start justify-between flex-wrap gap-3 mb-4">
            <div>
              <span class="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold mb-2">
                🔓 서진이 비밀 금고 열림 · 다른 메뉴로 이동하면 자동 잠금
              </span>
              <h2 class="text-3xl font-extrabold text-slate-800">🔐 서진이의 비밀 금고</h2>
              <p class="text-sm font-bold text-slate-500 mt-1">
                읽으면 사라지는 비밀 축하 쪽지 <b>${notes.length}통</b> · 내가 아끼는 최애 카드 <b>${favCards.length}장</b>
              </p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" onclick="openVaultCardPickerModal()"
                class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold shadow cursor-pointer">
                + 좋아하는 카드 넣기
              </button>
              <button type="button" onclick="startChangeVaultPin()"
                class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer">
                🔑 비밀번호 변경
              </button>
              <button type="button" onclick="lockSeojinVault()"
                class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-amber-200 text-xs font-extrabold shadow cursor-pointer">
                🔒 금고 잠그기
              </button>
            </div>
          </div>

          <div class="flex gap-2 flex-wrap">
            ${[
              { key: 'all', label: '✨ 모두 보기' },
              { key: 'notes', label: `💌 비밀 쪽지함 (${notes.length})` },
              { key: 'cards', label: `💎 최애 카드 진열장 (${favCards.length})` },
            ].map((t) => `
              <button type="button" onclick="setVaultSubTab('${t.key}')"
                class="px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                  vaultSubTab === t.key
                    ? 'bg-skyNote-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }">${t.label}</button>
            `).join('')}
          </div>
        </div>

        ${vaultSubTab !== 'cards' ? `
          <!-- 섹션 1: 확인하면 사라지는 비밀 축하 쪽지함 -->
          <div class="bg-white rounded-3xl border-2 border-pink-200 p-6 sm:p-7 shadow-sm">
            <div class="flex items-center justify-between flex-wrap gap-2 mb-4">
              <div>
                <h3 class="text-xl font-extrabold text-slate-800">💌 비밀 축하 쪽지함 (${notes.length}통)</h3>
                <p class="text-xs font-bold text-slate-500 mt-0.5">봉투를 눌러 읽어 보세요! 확인 버튼을 누르면 깔끔하게 사라지는 1회용 축하 쪽지예요.</p>
              </div>
            </div>

            ${notes.length === 0 ? `
              <div class="p-8 rounded-2xl bg-pink-50/40 border border-dashed border-pink-200 text-center">
                <div class="text-4xl mb-2">📭</div>
                <div class="text-sm font-extrabold text-slate-600">도착한 새 비밀 쪽지가 없어요!</div>
                <p class="text-xs font-bold text-slate-400 mt-1">부모님이 칭찬스티커나 비밀 응원 쪽지를 보내면 여기에 반짝이며 도착해요.</p>
              </div>
            ` : `
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                ${notes.map((n) => `
                  <button type="button" onclick="openVaultNoteModal('${escapeHtml(n.id)}')"
                    class="group text-left p-5 rounded-2xl bg-gradient-to-br from-amber-50 via-pink-50 to-white border-2 border-amber-300 hover:border-pink-400 hover:shadow-md transition cursor-pointer">
                    <div class="flex items-center justify-between gap-2 mb-2">
                      <span class="px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold animate-pulse">NEW · 열어보기</span>
                      <span class="text-[11px] font-bold text-slate-400">${escapeHtml(n.date)}</span>
                    </div>
                    <div class="flex items-center gap-3">
                      <span class="text-4xl group-hover:scale-110 transition">${escapeHtml(n.icon || '💌')}</span>
                      <div class="min-w-0">
                        <div class="text-base font-extrabold text-slate-800 truncate">${escapeHtml(n.title)}</div>
                        <div class="text-xs font-bold text-pink-600 mt-0.5">${escapeHtml(n.from)} 보냄 · 터치해서 열기 →</div>
                      </div>
                    </div>
                  </button>
                `).join('')}
              </div>
            `}
          </div>
        ` : ''}

        ${vaultSubTab !== 'notes' ? `
          <!-- 섹션 2: 좋아하는 최애 포켓몬 카드 진열장 -->
          <div class="bg-white rounded-3xl border-2 border-amber-200 p-6 sm:p-7 shadow-sm">
            <div class="flex items-center justify-between flex-wrap gap-2 mb-4">
              <div>
                <h3 class="text-xl font-extrabold text-slate-800">💎 내가 아끼는 최애 포켓몬 카드 (${favCards.length}장)</h3>
                <p class="text-xs font-bold text-slate-500 mt-0.5">가장 좋아하는 보물 카드들만 비밀 금고에 모아 언제든 크게 감상할 수 있어요!</p>
              </div>
              <button type="button" onclick="openVaultCardPickerModal()"
                class="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 text-xs font-extrabold cursor-pointer">
                + 내 앨범에서 카드 고르기
              </button>
            </div>

            ${favCards.length === 0 ? `
              <div class="p-8 rounded-2xl bg-amber-50/40 border border-dashed border-amber-200 text-center">
                <div class="text-4xl mb-2">💎</div>
                <div class="text-sm font-extrabold text-slate-600 mb-3">아직 비밀 금고에 넣어둔 최애 카드가 없어요!</div>
                <button type="button" onclick="openVaultCardPickerModal()"
                  class="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold shadow cursor-pointer">
                  🃏 내 앨범에서 좋아하는 카드 넣기
                </button>
              </div>
            ` : `
              <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                ${favCards.map((c) => {
                  const tierLower = (c.tier || 'C').toLowerCase();
                  const koName = typeof getKoreanCardName === 'function' ? getKoreanCardName(c.name) : c.name;
                  const koTier = typeof getKoreanTierLabel === 'function' ? getKoreanTierLabel(c.tier) : (c.tier || 'C');
                  const enc = encodeURIComponent(c.id);
                  return `
                    <div class="p-3 rounded-2xl bg-gradient-to-b from-amber-50/70 to-white border-2 border-amber-200 flex flex-col items-center">
                      <div class="album-card-frame tier-${tierLower} w-full cursor-pointer" onclick="openAlbumCardZoom('${enc}')">
                        <img src="${c.image}" alt="${escapeHtml(c.name)}" loading="lazy" class="w-full h-auto rounded-lg" />
                      </div>
                      <div class="w-full text-center mt-2.5">
                        <span class="badge badge-${tierLower} text-[10px]">${escapeHtml(koTier)}</span>
                        <div class="text-sm font-extrabold text-slate-800 truncate mt-1">${escapeHtml(koName)}</div>
                        <button type="button" onclick="toggleCardInVault('${enc}', false)"
                          class="mt-2 w-full py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-500 text-[11px] font-extrabold cursor-pointer transition">
                          금고에서 빼기
                        </button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        ` : ''}
      </section>
    `;
  }

  // ---------------------------------------------------------------------------
  // 6. 기존 앱 생명주기 후킹 (탭 이동 시 자동 잠금 · 앨범 확대 모달 연동 · 키보드 입력)
  // ---------------------------------------------------------------------------
  function hookVaultLifecycle() {
    if (typeof window.switchTab === 'function' && !window.switchTab._vaultHooked) {
      const origSwitch = window.switchTab;
      window.switchTab = function (tabName) {
        // 금고 탭을 벗어나면 즉시 자동 잠금
        if (tabName !== 'vault' && vaultUnlocked) {
          vaultUnlocked = false;
          pinInputBuffer = '';
        }
        return origSwitch.apply(this, arguments);
      };
      window.switchTab._vaultHooked = true;
    }

    if (typeof window.updateSidebarUI === 'function' && !window.updateSidebarUI._vaultHooked) {
      const origUpdate = window.updateSidebarUI;
      window.updateSidebarUI = function () {
        const res = origUpdate.apply(this, arguments);
        const v = ensureVaultState();
        const badge = document.getElementById('sidebar-vault-badge');
        if (badge) {
          if (v.notes.length > 0) {
            badge.textContent = `💌 ${v.notes.length}통`;
          } else if (v.favoriteCardIds.length > 0) {
            badge.textContent = `💎 ${v.favoriteCardIds.length}장`;
          } else {
            badge.textContent = v.pin ? '잠김' : '설정';
          }
        }
        return res;
      };
      window.updateSidebarUI._vaultHooked = true;
    }

    if (typeof window.renderStage === 'function' && !window.renderStage._vaultHooked) {
      const origRender = window.renderStage;
      window.renderStage = function () {
        if (typeof currentTab !== 'undefined' && currentTab === 'vault' && !(typeof quizSession !== 'undefined' && quizSession)) {
          const root = document.getElementById('main-stage');
          if (root) {
            syncLegacyParentGiftToVault();
            if (typeof updateSidebarUI === 'function') updateSidebarUI();
            if (vaultUnlocked) renderVaultUnlockedView(root);
            else renderVaultLockScreen(root);
            return;
          }
        }
        return origRender.apply(this, arguments);
      };
      window.renderStage._vaultHooked = true;
    }

    // 카드 앨범 확대 보기 모달에 '비밀 금고에 넣기' 버튼 자동 추가
    if (typeof window.openAlbumCardZoom === 'function' && !window.openAlbumCardZoom._vaultHooked) {
      const origZoom = window.openAlbumCardZoom;
      window.openAlbumCardZoom = function (encodedId) {
        const res = origZoom.apply(this, arguments);
        const box = document.getElementById('app-modal-box');
        if (!box) return res;
        const cardId = decodeURIComponent(encodedId);
        const album = typeof loadAlbum === 'function' ? loadAlbum() : {};
        if (!album[cardId]) return res; // 보유 중인 카드만 금고에 보관 가능

        const inVault = isCardInVault(cardId);
        const closeBtn = box.querySelector('button[onclick*="closeModal"]');
        if (closeBtn && !box.querySelector('#zoom-vault-toggle-btn')) {
          const btn = document.createElement('button');
          btn.id = 'zoom-vault-toggle-btn';
          btn.type = 'button';
          btn.onclick = () => window.toggleCardInVault(encodedId, true);
          btn.className = inVault
            ? 'mt-3 px-6 py-2.5 rounded-2xl bg-amber-100 hover:bg-amber-200 border border-amber-400 text-amber-900 font-extrabold text-sm cursor-pointer transition'
            : 'mt-3 px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold text-sm shadow cursor-pointer transition';
          btn.textContent = inVault
            ? (vaultUnlocked ? '💎 비밀 금고에 보관 중 (빼기)' : '🔐 서진이 비밀 금고 보관 중')
            : '🔐 서진이 비밀 금고에 넣기';
          closeBtn.parentNode.insertBefore(btn, closeBtn);
        }
        return res;
      };
      window.openAlbumCardZoom._vaultHooked = true;
    }
  }

  // PC 키보드로도 금고 4자리 비밀번호 입력 가능
  document.addEventListener('keydown', (e) => {
    if (typeof currentTab === 'undefined' || currentTab !== 'vault' || vaultUnlocked) return;
    const modal = document.getElementById('app-modal');
    if (modal && !modal.classList.contains('hidden')) return;
    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      window.pressVaultPinDigit(Number(e.key));
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      window.backspaceVaultPinDigit();
    }
  });

  // 화면을 끄거나 다른 앱으로 전환하면 비밀 금고 자동 잠금
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && vaultUnlocked) {
      vaultUnlocked = false;
      pinInputBuffer = '';
      if (typeof currentTab !== 'undefined' && currentTab === 'vault' && typeof renderStage === 'function') {
        renderStage();
      }
    }
  });

  window.SeojinVault = {
    pushNote: pushVaultNote,
    syncFromLegacyGift: syncLegacyParentGiftToVault,
    openSendParentNoteModal: () => window.openSendParentSecretNoteModal(),
    isUnlocked: () => vaultUnlocked,
  };

  window.addEventListener('seojin:cloud-synced', () => {
    syncLegacyParentGiftToVault();
    if (typeof updateSidebarUI === 'function') updateSidebarUI();
  });

  window.addEventListener('load', () => {
    ensureVaultState();
    syncLegacyParentGiftToVault();
    hookVaultLifecycle();
    if (typeof updateSidebarUI === 'function') updateSidebarUI();
    if (typeof currentTab !== 'undefined' && currentTab === 'vault' && typeof renderStage === 'function') {
      renderStage();
    }
  });
})();