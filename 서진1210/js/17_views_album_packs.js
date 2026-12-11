// 9-6. 카드팩 개봉 · 앨범 · 관리자 카드뷰
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    // ---------- 9-6. 카드팩 개봉 스테이지 (팩 찢기 + 뒷면 예고 + 테마 팩 + 황금 천장) ----------
    // THEME_PACKS는 js/07_packs.js에서 단일 정의하여 사용합니다.

function renderPackOpeningView(root) {
      const pack = state.activePack;
      const allFlipped = pack && Array.isArray(pack.flipped) && pack.flipped.every(Boolean);
      const flippedCount = pack && Array.isArray(pack.flipped) ? pack.flipped.filter(Boolean).length : 0;

      if (pack) {
        const totalValKrw = getAlbumTotalValueKrw();
        const themeObj = THEME_PACKS.find(t => t.id === pack.themeId) || THEME_PACKS[0];

        if (!pack.isRipped) {
          root.innerHTML = `
            <div class="pack-fullscreen-overlay">
              <div class="w-full max-w-[1280px] flex items-center justify-between flex-wrap gap-3 mb-4">
                <div>
                  <h2 class="text-3xl font-extrabold text-white">
                    ${pack.isGoldenPack ? '👑 황금 카드팩 등장! (SR 이상 확정)' : `${themeObj.icon} ${themeObj.name} 개봉!`}
                  </h2>
                  <p class="text-sm font-bold text-sky-200 mt-1">
                    팩 상단의 노란 띠를 오른쪽으로 쓱 드래그해서 찢어 보세요! (또는 Space 키)
                  </p>
                </div>
                <div class="flex items-center gap-2">
                  <button onclick="toggleSoundSetting()" class="px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 text-white font-extrabold text-sm cursor-pointer">
                    ${state.soundEnabled ? '🔊 효과음 ON' : '🔇 효과음 OFF'}
                  </button>
                  <button onclick="switchTab('practice')" class="px-4 py-2 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 text-sky-100 font-extrabold text-sm cursor-pointer">
                    ✕ 잠시 나가기
                  </button>
                </div>
              </div>

              <div class="my-auto flex flex-col items-center">
                <div class="pack-rip-wrapper">
                  <div id="pack-rip-strip" class="pack-foil-top">
                    <span class="text-slate-900 font-extrabold text-sm tracking-wider">✂️ 오른쪽으로 쓱 드래그해서 찢기 →</span>
                  </div>
                  <div class="pack-foil-body" style="background: ${pack.isGoldenPack ? 'linear-gradient(145deg, #f59e0b 0%, #b45309 55%, #451a03 100%)' : themeObj.bg};">
                    <div class="text-6xl mb-3">${pack.isGoldenPack ? '👑' : themeObj.icon}</div>
                    <div class="text-2xl font-extrabold text-white drop-shadow">${pack.isGoldenPack ? '황금 천장 팩' : themeObj.name}</div>
                    <div class="text-xs font-bold text-amber-200 mt-2 px-3 py-1 rounded-full bg-black/25">
                      ${pack.isGoldenPack ? '★ 10번째 카드 SR ~ UR 확정 ★' : '포켓몬 카드 10장 · 10번 R 이상 확정'}
                    </div>
                  </div>
                  <div class="pack-rip-progress-track">
                    <div id="pack-rip-fill" class="pack-rip-progress-fill"></div>
                  </div>
                </div>

                <button onclick="completePackRip()" class="mt-6 px-8 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-white font-extrabold text-base shadow-lg cursor-pointer">
                  ✨ 바로 찢어서 열기 (Space)
                </button>
              </div>
              <div></div>
            </div>
          `;
          setTimeout(bindPackRipEvents, 20);
          return;
        }

        root.innerHTML = `
          <div class="pack-fullscreen-overlay">
            <div class="w-full max-w-[1280px] flex items-center justify-between flex-wrap gap-3 mb-4">
              <div>
                <h2 class="text-3xl font-extrabold text-white">
                  ${pack.isGodPack ? '🌟 전설의 갓팩(GOD PACK)!!' : pack.isGoldenPack ? '👑 황금 카드팩 개봉!' : '🎁 포켓몬 카드팩 개봉!'}
                </h2>
                <p id="pack-flip-status" class="text-sm font-bold text-sky-200 mt-1">
                  개봉 진행: ${flippedCount} / ${pack.cards.length}장 · 카드를 클릭하거나 Space 키로 뒤집어 보세요!
                </p>
              </div>
              <div class="flex items-center gap-2 flex-wrap">
                <button onclick="toggleSoundSetting()" class="px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 text-white font-extrabold text-sm cursor-pointer">
                  ${state.soundEnabled ? '🔊 ON' : '🔇 OFF'}
                </button>
                <span class="px-4 py-2 rounded-xl bg-amber-400/20 border border-amber-300/40 text-amber-200 font-extrabold text-sm">
                  💰 RR↑ 누적 가치 ${formatKrw(totalValKrw)}
                </span>
                <button onclick="openRatesModal()" class="px-4 py-2 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 text-white font-extrabold text-sm cursor-pointer">
                  📊 확률표
                </button>
                <button onclick="switchTab('practice')" class="px-4 py-2 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 text-sky-100 font-extrabold text-sm cursor-pointer">
                  ✕ 잠시 나가기
                </button>
              </div>
            </div>

            <div class="pack-fullscreen-stage ${pack.cards.length > 3 ? 'pack-stage-10' : ''}">
              ${pack.cards.map((card, idx) => {
                const isFlipped = Boolean(pack.flipped[idx]);
                const isNew = Boolean(pack.isNewFlags?.[idx]);
                const tierLower = (card.tier || 'C').toLowerCase();
                const isGuaranteed = idx === pack.cards.length - 1 || card.isGuaranteedSlot;
                const teaseClass = card.tier === 'UR' ? 'tease-ur' : card.tier === 'SAR' ? 'tease-sar' : card.tier === 'SR' ? 'tease-sr' : '';
                return `
                  <div class="pack-card-unit">
                    <div class="flip-card ${isFlipped ? 'is-flipped' : ''}" data-card-index="${idx}" onclick="flipCardAtIndex(${idx})">
                      <div class="flip-card-inner">
                        <div class="card-face card-back ${isGuaranteed ? 'guaranteed-slot' : ''} ${teaseClass}">
                          <div class="card-back-orb"></div>
                          <span>POKÉMON</span>
                          <span class="card-back-slot-tag">${isGuaranteed ? (pack.isGoldenPack ? `👑 ${idx + 1}번 · SR↑ 확정` : `★ ${idx + 1}번 · R↑ 확정`) : `${idx + 1}번 카드`}</span>
                        </div>
                        <div class="card-face card-front tier-${tierLower}">
                          <img src="${card.image}" alt="${card.name}" onerror="this.src='https://placehold.co/330x462/0f172a/38bdf8?text=${encodeURIComponent(card.name)}'" />
                        </div>
                      </div>
                    </div>

                    <div class="pack-meta-below ${isFlipped ? 'is-revealed' : ''}" data-meta-index="${idx}">
                      <div class="meta-badges">
                        <span class="badge badge-${tierLower}">${getKoreanTierLabel(card.tier)}</span>
                        ${isNew ? '<span class="new-badge">새 카드!</span>' : ''}
                      </div>
                      <p id="pack-name-${idx}" class="card-name text-white">${getKoreanCardName(card.name)}</p>
                      <small class="card-set text-sky-200">${getKoreanSetName(card.setName)}</small>
                      ${(state.showCardPrices !== false && HIGH_VALUE_TIERS.has(card.tier)) ? `
                        <div id="pack-price-${idx}" class="mt-2 inline-block px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-xs font-extrabold">
                          💰 ${card.priceKrw ? `${card.priceSource === 'live' ? '현재 시세' : '추정 시세'} ${formatKrw(card.priceKrw)}` : '시세 조회 중...'}
                        </div>
                      ` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="mt-6 flex gap-3 flex-wrap justify-center">
              ${!allFlipped ? `
                <button onclick="flipNextUnflippedCard()" class="px-8 py-3.5 rounded-2xl bg-skyNote-500 hover:bg-skyNote-400 text-white font-extrabold text-lg shadow-lg cursor-pointer">
                  ✨ 다음 카드 뒤집기 (Space)
                </button>
                <button onclick="flipAllRemainingCards()" class="px-7 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-white font-extrabold text-lg shadow-lg cursor-pointer">
                  ⚡ 모두 한 번에 뒤집기
                </button>
              ` : `
                ${state.packs > 0 ? `
                  <button onclick="finishActivePack(); startOpeningPack();" class="px-8 py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-white font-extrabold text-lg shadow-lg cursor-pointer">
                    🎁 다음 팩 바로 열기 (${state.packs}팩 남음)
                  </button>
                ` : ''}
                <button onclick="finishActivePack(); switchTab('album');" class="px-8 py-4 rounded-2xl bg-skyNote-500 hover:bg-skyNote-400 text-white font-extrabold text-lg shadow-lg cursor-pointer">
                  🃏 카드 앨범에서 보기
                </button>
                <button onclick="finishActivePack(); switchTab('practice');" class="px-7 py-4 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-extrabold text-lg cursor-pointer">
                  ✏️ 한자 연습으로
                </button>
              `}
            </div>
          </div>
        `;
        return;
      }

      const pity = state.pityCount || 0;
      const isNextGolden = pity >= 10;
      const selectedTheme = state.selectedThemePack || 'ALL';

      root.innerHTML = `
        <section id="packSection" class="bg-white rounded-3xl border-2 border-skyNote-200 p-7 shadow-sm flex flex-col items-center">
          <div class="w-full flex items-center justify-between flex-wrap gap-3 mb-5">
            <div>
              <h2 class="text-3xl font-extrabold text-slate-800">🎁 카드팩 열기</h2>
              <p class="text-sm font-bold text-slate-500 mt-1">
                보유 카드팩: <b>${state.packs}팩</b> · 1팩당 <b>10장</b> · 2% 확률로 <b>전설의 갓팩(10장 모두 AR↑)</b> 출현!
              </p>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="toggleSoundSetting()" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-sm cursor-pointer">
                ${state.soundEnabled ? '🔊 효과음 ON' : '🔇 효과음 OFF'}
              </button>
              <button onclick="openRatesModal()" class="px-4 py-2 rounded-xl bg-skyNote-50 border border-skyNote-200 hover:bg-skyNote-100 text-skyNote-700 font-extrabold text-sm cursor-pointer">
                📊 확률표
              </button>
            </div>
          </div>

          <div class="w-full mb-6 p-4 rounded-2xl ${isNextGolden ? 'bg-gradient-to-r from-amber-100 to-yellow-100 border-2 border-amber-400' : 'bg-amber-50/70 border border-amber-200'}">
            <div class="flex items-center justify-between text-sm font-extrabold ${isNextGolden ? 'text-amber-900' : 'text-amber-800'} mb-2">
              <span>👑 황금 팩 게이지 (10팩 개봉 시 다음 팩 SR 이상 확정!)</span>
              <span>${isNextGolden ? '🔥 준비 완료! 다음 팩은 황금 팩!' : `${pity} / 10팩`}</span>
            </div>
            <div class="w-full h-3 bg-amber-200/70 rounded-full overflow-hidden">
              <div class="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-300" style="width: ${Math.min(100, (pity / 10) * 100)}%;"></div>
            </div>
          </div>

          <div class="w-full mb-6">
            <div class="text-xs font-extrabold text-slate-400 mb-2">원하는 테마 팩을 골라 뜯어 보세요!</div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
              ${THEME_PACKS.map(tp => {
                const active = selectedTheme === tp.id;
                return `
                  <button onclick="selectThemePack('${tp.id}')" class="p-4 rounded-2xl border-2 text-left transition cursor-pointer ${
                    active ? 'border-skyNote-500 bg-skyNote-50 shadow-md ring-2 ring-skyNote-200' : 'border-slate-200 bg-white hover:border-skyNote-300'
                  }">
                    <div class="text-2xl mb-1">${tp.icon}</div>
                    <div class="font-extrabold text-sm text-slate-800">${tp.name}</div>
                    <div class="text-[11px] font-bold text-slate-500 mt-0.5">${tp.desc}</div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          ${getUnreviewedWrongCount() > 0 ? `
            <div class="w-full max-w-xl my-4 p-7 rounded-3xl bg-rose-50 border-2 border-rose-300 text-center">
              <div class="text-5xl mb-3">🔒</div>
              <div class="text-2xl font-extrabold text-rose-800 mb-2">오답노트를 먼저 비워 주세요!</div>
              <p class="text-base font-bold text-rose-700 mb-6">
                오답노트에 아직 복습하지 않은 문제가 <b>${getUnreviewedWrongCount()}문제</b> 남아 있어요.<br/>
                오답노트를 모두 비우면 보유 중인 카드팩(<b>${state.packs}팩</b>)을 바로 열 수 있어요!
              </p>
              <button onclick="switchTab('wrong')" class="px-8 py-4 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-lg shadow-md cursor-pointer">
                📝 오답노트 비우러 가기 (${getUnreviewedWrongCount()}문제) →
              </button>
            </div>
          ` : `
            <div class="text-center py-8">
              ${state.packs > 0 ? `
                <button onclick="startOpeningPack()" class="px-10 py-5 rounded-3xl bg-gradient-to-r ${isNextGolden ? 'from-amber-400 via-yellow-500 to-orange-500' : 'from-amber-500 to-orange-500'} hover:scale-105 text-white font-extrabold text-xl shadow-lg transition cursor-pointer">
                  ${isNextGolden ? '👑 황금 카드팩 찢으러 가기!' : `✨ 선택한 카드팩 찢으러 가기 (${state.packs}팩 보유)`}
                </button>
              ` : `
                <div class="text-xl font-extrabold text-slate-600 mb-4">보유한 카드팩이 아직 없어요!</div>
                <button onclick="switchTab('practice')" class="px-7 py-3.5 rounded-2xl bg-skyNote-500 hover:bg-skyNote-600 text-white font-extrabold text-lg cursor-pointer">
                  ✏️ 한자 풀러 가기
                </button>
              `}
            </div>
          `}
        </section>
      `;
    }

    async function verifyAdminPasswordInput() {
      const inp = document.getElementById('admin-pw-input');
      const pw = inp ? inp.value.trim() : '';
      if (!(await verifyAdminSecret(pw))) {
        showToast('비밀번호가 일치하지 않아요.', 'rose');
        if (inp) {
          inp.value = '';
          inp.focus();
        }
        return;
      }
      adminViewMode = true;
      adminPage = 1;
      closeModal();
      showToast(`🛠️ 관리자 모드 ON: 전체 카드 풀(${getTotalPoolKinds().toLocaleString()}종) 열람 가능`, 'amber');
      renderStage();
    }

    function toggleAdminCardView() {
      if (adminViewMode) {
        adminViewMode = false;
        adminPage = 1;
        showToast('🃏 내 카드 앨범 모드로 전환했어요.', 'sky');
        renderStage();
        return;
      }
      openModal(`
        <div class="text-center">
          <div class="text-5xl mb-3">🔐</div>
          <h3 class="text-2xl font-extrabold text-slate-800 mb-2">관리자 카드보기 비밀번호</h3>
          <p class="text-sm font-bold text-slate-500 mb-5">
            전체 카드 풀을 열람하려면 비밀번호를 입력하세요.
          </p>
          <input
            id="admin-pw-input"
            type="password"
            inputmode="numeric"
            autocomplete="off"
            placeholder="비밀번호 입력"
            onkeydown="if(event.key === 'Enter'){ event.preventDefault(); verifyAdminPasswordInput(); }"
            class="w-full max-w-xs mx-auto block px-4 py-3 rounded-2xl border-2 border-skyNote-200 focus:border-skyNote-500 focus:outline-none text-center text-xl font-extrabold tracking-widest mb-5"
          />
          <div class="flex justify-center gap-3">
            <button onclick="closeModal()" class="px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold cursor-pointer">취소</button>
            <button onclick="verifyAdminPasswordInput()" class="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold cursor-pointer">확인</button>
          </div>
        </div>
      `);
      setTimeout(() => {
        const inp = document.getElementById('admin-pw-input');
        if (inp) inp.focus();
      }, 30);
    }

    function goAdminPage(pageNum) {
      adminPage = Math.max(1, pageNum);
      renderAlbum(currentFilter);
      const sec = document.getElementById('albumSection');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    const ALBUM_PAGE_STEP = 60;
    const ALBUM_SORT_OPTIONS = [
      ['TIER', '등급 높은 순'], ['RECENT', '최근 획득 순'], ['OLDEST', '오래된 순'],
      ['NAME', '이름 가나다 순'], ['SET', '확장팩별'], ['DUP', '중복 많은 순'], ['PRICE', '시세 높은 순'],
    ];
    let albumSearchQuery = '';
    let albumSortKey = 'TIER';
    let albumSetFilter = 'ALL';
    let albumDupOnly = false;
    let albumShowCount = ALBUM_PAGE_STEP;
    let _albumSearchTimer = null;
    let albumGroupedByPack = false;
    let albumSelectedPack = null;

    function albumResetPaging() { albumShowCount = ALBUM_PAGE_STEP; }
    function onAlbumSearchInput(value) {
      albumSearchQuery = value;
      clearTimeout(_albumSearchTimer);
      _albumSearchTimer = setTimeout(() => { albumResetPaging(); renderAlbum(currentFilter); }, 150);
    }
    function onAlbumSortChange(value) { albumSortKey = value; albumResetPaging(); renderAlbum(currentFilter); }
    function onAlbumSetChange(value) { albumSetFilter = value; albumResetPaging(); renderAlbum(currentFilter); }
    function toggleAlbumDupOnly() {
      albumDupOnly = !albumDupOnly;
      albumResetPaging();
      const btn = document.getElementById('albumDupBtn');
      if (btn) btn.classList.toggle('active', albumDupOnly);
      renderAlbum(currentFilter);
    }
    function isAlbumFilterActive() {
      return currentFilter !== 'ALL' || albumSetFilter !== 'ALL' || albumDupOnly || String(albumSearchQuery || '').trim() !== '';
    }
    function resetAlbumFilters() {
      albumSearchQuery = ''; albumSetFilter = 'ALL'; albumDupOnly = false; albumSortKey = 'TIER'; currentFilter = 'ALL';
      albumResetPaging();
      const sec = document.getElementById('albumSection');
      if (sec && sec.parentElement) renderAlbumView(sec.parentElement);
    }

    function escapeAlbumHtml(value) {
      return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function getAlbumPackKey(card) {
      return String(card.setName || '').trim().replace(/^(포켓몬 카드 151)\s+#\d+$/, '$1');
    }

    function getAlbumPackGroups(albumMap) {
      const groups = new Map();
      const packByCardId = new Map();
      const groupFor = key => {
        if (!groups.has(key)) {
          const name = key ? getKoreanSetName(key).replace(/^확장팩 · /, '') : '확장팩 미분류';
          groups.set(key, { key, name, totalKinds: 0, ownedCards: [] });
        }
        return groups.get(key);
      };

      for (const card of getAllPoolCardsFlat()) {
        const id = String(card.id);
        if (packByCardId.has(id)) continue;
        const key = getAlbumPackKey(card);
        packByCardId.set(id, key);
        groupFor(key).totalKinds++;
      }
      for (const [id, card] of Object.entries(albumMap)) {
        const key = packByCardId.get(id) ?? getAlbumPackKey(card);
        const group = groupFor(key);
        if (!packByCardId.has(id)) group.totalKinds++;
        group.ownedCards.push(card);
      }
      return groups;
    }

    function setAlbumPackView(grouped) {
      albumGroupedByPack = grouped;
      albumSelectedPack = null;
      albumResetPaging();
      renderAlbum(currentFilter);
    }

    function onAlbumPackClick(event) {
      const button = event.target.closest('button[data-pack-key], button[data-pack-back]');
      if (!button) return;
      const previousPack = albumSelectedPack;
      albumSelectedPack = button.hasAttribute('data-pack-back') ? null : button.dataset.packKey;
      albumResetPaging();
      renderAlbum(currentFilter);

      const panel = event.currentTarget;
      const focusTarget = albumSelectedPack === null
        ? Array.from(panel.querySelectorAll('button[data-pack-key]')).find(item => item.dataset.packKey === previousPack)
        : panel.querySelector('button[data-pack-back]');
      focusTarget?.focus();
    }

    function renderAlbumPackPanel(panel, groups, selectedPack) {
      if (selectedPack) {
        panel.innerHTML = `
          <div class="album-pack-detail" style="display: flex !important; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding: 14px 16px; border-radius: 16px; margin-bottom: 16px; background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(148, 163, 184, 0.25);">
            <div style="display: flex; align-items: center; gap: 12px;">
              <button type="button" class="album-chip" data-pack-back>← 확장팩 목록</button>
              <h3 style="font-size: 18px; font-weight: 800; color: #ffffff; margin: 0;">${escapeAlbumHtml(selectedPack.name)}</h3>
            </div>
            <span style="font-size: 13px; font-weight: 800; color: #bae6fd;">보유 ${selectedPack.ownedCards.length.toLocaleString()}종 / 전체 ${selectedPack.totalKinds.toLocaleString()}종</span>
          </div>
        `;
        return;
      }
      const ordered = [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, 'ko'));
      panel.innerHTML = ordered.length ? `
        <div class="album-pack-list" style="display: grid !important; grid-template-columns: minmax(0, 1fr) !important; gap: 8px !important; width: 100% !important; max-width: 100% !important;">
          ${ordered.map(pack => {
            const pct = Math.min(100, (pack.ownedCards.length / Math.max(1, pack.totalKinds)) * 100);
            return `
              <button type="button" class="album-pack-button" data-pack-key="${escapeAlbumHtml(pack.key)}"
                style="display: flex !important; align-items: center; justify-content: space-between; gap: 16px; width: 100% !important; max-width: none !important; padding: 12px 16px; text-align: left;">
                <span class="album-pack-name" style="flex: 1 1 auto; min-width: 0; font-size: 15px;">${escapeAlbumHtml(pack.name)}</span>
                <span style="display: flex; align-items: center; gap: 12px; flex: 0 0 auto;">
                  <span class="album-pack-track" aria-hidden="true" style="width: 110px; height: 8px; border-radius: 999px; overflow: hidden; display: inline-block; background: rgba(148, 163, 184, 0.22);">
                    <span style="display: block; height: 100%; width: ${pct}%; background: #38bdf8; border-radius: 999px;"></span>
                  </span>
                  <span class="album-pack-count" style="min-width: 115px; text-align: right; font-size: 13px; font-weight: 800;">
                    ${pack.ownedCards.length.toLocaleString()} / ${pack.totalKinds.toLocaleString()}종
                  </span>
                </span>
              </button>
            `;
          }).join('')}
        </div>
      ` : '<p class="album-pack-empty">등록된 확장팩이 없어요.</p>';
    }

    function buildAlbumToolbarHtml() {
      const owned = Object.values(loadAlbum());
      const setMap = new Map();
      owned.forEach(c => { if (c.setName && !setMap.has(c.setName)) setMap.set(c.setName, getKoreanSetName(c.setName)); });
      const sets = [...setMap.entries()].sort((a, b) => a[1].localeCompare(b[1], 'ko'));
      if (albumSetFilter !== 'ALL' && !setMap.has(albumSetFilter)) albumSetFilter = 'ALL';
      const showPrice = state.showCardPrices !== false;
      const sorts = ALBUM_SORT_OPTIONS.filter(([k]) => k !== 'PRICE' || showPrice);
      if (!sorts.some(([k]) => k === albumSortKey)) albumSortKey = 'TIER';
      return `
        <div class="album-toolbar" id="albumToolbar">
          <input id="albumSearchInput" type="search" value="${escapeAlbumHtml(albumSearchQuery)}" oninput="onAlbumSearchInput(this.value)"
            placeholder="🔍 카드 이름(한글·영문) 또는 확장팩 검색" class="album-search" autocomplete="off" />
          <select class="album-select" onchange="onAlbumSortChange(this.value)" aria-label="정렬">
            ${sorts.map(([k, label]) => `<option value="${k}" ${albumSortKey === k ? 'selected' : ''}>↕ ${label}</option>`).join('')}
          </select>
          <select class="album-select" onchange="onAlbumSetChange(this.value)" aria-label="확장팩 선택">
            <option value="ALL">📦 전체 확장팩 (${sets.length})</option>
            ${sets.map(([raw, ko]) => `<option value="${escapeAlbumHtml(raw)}" ${albumSetFilter === raw ? 'selected' : ''}>${escapeAlbumHtml(ko)}</option>`).join('')}
          </select>
          <button id="albumDupBtn" type="button" class="album-chip ${albumDupOnly ? 'active' : ''}" onclick="toggleAlbumDupOnly()">♻️ 중복만</button>
          <button type="button" class="album-chip" onclick="resetAlbumFilters()">↺ 초기화</button>
        </div>
        <p id="albumResultInfo" class="album-result-info"></p>
      `;
    }

    function renderAlbumView(root) {
      const totalPoolKinds = getTotalPoolKinds();
      const tierSummary = ['UR', 'SAR', 'SR', 'AR', 'RR', 'R', 'U', 'C']
        .map(t => `${t} ${(cardPool[t]?.length || 0).toLocaleString()}`)
        .join(' · ');

      root.innerHTML = `
        <section id="albumSection" class="bg-white rounded-3xl border-2 ${adminViewMode ? 'border-amber-400' : 'border-skyNote-200'} p-7 shadow-sm">
          <div class="album-header flex items-center justify-between flex-wrap gap-4 mb-4">
            <div>
              <div class="flex items-center gap-2.5 flex-wrap">
                <h2 class="text-3xl font-extrabold text-slate-800">${adminViewMode ? '🛠️ 전체 카드 열람 (관리자 모드)' : '🃏 카드 앨범'}</h2>
                ${adminViewMode ? '<span class="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">전체 풀 보기</span>' : ''}
              </div>
              <p id="albumStats" class="text-lg font-extrabold text-skyNote-600 mt-1">보유 카드: 0종 / 전체 ${totalPoolKinds.toLocaleString()}종 (총 0장)</p>
              <p class="text-xs font-bold text-slate-400 mt-1">등록된 풀: ${tierSummary}</p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              ${!adminViewMode ? `
                <button onclick="toggleCardPriceDisplay()" class="px-4 py-2 rounded-xl ${state.showCardPrices !== false ? 'bg-amber-100 hover:bg-amber-200 text-amber-800 border border-amber-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'} font-extrabold text-xs shadow-sm cursor-pointer">
                  ${state.showCardPrices !== false ? '💰 시세 표시 ON' : '🃏 도감 중심 보기'}
                </button>
                <button onclick="craftFromDuplicates()" class="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs shadow-sm cursor-pointer">
                  🔮 중복 5장 연성 (${getTotalDuplicateCount()}장)
                </button>
                <button onclick="openAchievementsModal()" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs shadow-sm cursor-pointer">
                  🏆 도감 업적${getClaimableAchievementsCount() > 0 ? ` (${getClaimableAchievementsCount()}개 보상!)` : ''}
                </button>
              ` : ''}
              <button onclick="toggleAdminCardView()" class="px-4 py-2 rounded-xl font-extrabold text-xs cursor-pointer transition border ${
                adminViewMode
                  ? 'bg-amber-500 border-amber-600 text-white shadow-sm'
                  : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700'
              }">
                ${adminViewMode ? '🃏 내 앨범으로 돌아가기' : '🛠️ 관리자: 전체 카드 보기'}
              </button>
              <span class="px-3.5 py-2 rounded-xl text-xs font-extrabold ${usingExternalJsPool ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}">
                ${usingExternalJsPool ? `✅ pokemon_cards.js 연결됨 (${totalPoolKinds.toLocaleString()}종)` : `ℹ️ 내장 기본 풀 (${totalPoolKinds.toLocaleString()}종)`}
              </span>
              <label class="px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 font-extrabold text-xs cursor-pointer">
                📂 pokemon_cards.js 불러오기
                <input type="file" accept=".js,.json" onchange="loadCustomCardPoolFile(event)" class="hidden" />
              </label>
              <button onclick="openRatesModal()" class="px-4 py-2 rounded-xl bg-skyNote-50 border border-skyNote-200 hover:bg-skyNote-100 text-skyNote-700 font-extrabold text-sm cursor-pointer">
                📊 확률표 보기
              </button>
            </div>
          </div>

          ${!adminViewMode ? `
            <div class="album-view-switch" role="group" aria-label="카드 앨범 보기">
              <button type="button" class="album-chip" id="albumAllCardsView" onclick="setAlbumPackView(false)">전체 보유 카드</button>
              <button type="button" class="album-chip" id="albumPackView" onclick="setAlbumPackView(true)">확장팩별 묶음 보기</button>
            </div>
            <div id="albumPackPanel" onclick="onAlbumPackClick(event)" hidden></div>
          ` : ''}
          <div id="albumFlatControls">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${adminViewMode ? 'mb-6' : 'mb-3'}">
              <div id="albumFilters" class="flex flex-wrap gap-2">
                ${['ALL', 'UR', 'SAR', 'SR', 'AR', 'RR', 'R', 'U', 'C'].map(tier => `
                  <button data-tier="${tier}" class="${currentFilter === tier ? 'active' : ''}" onclick="adminPage = 1; albumResetPaging(); renderAlbum('${tier}')">${tier === 'ALL' ? '전체' : tier}</button>
                `).join('')}
              </div>
              ${adminViewMode ? `
                <input
                  type="text"
                  value="${adminSearchQuery.replace(/"/g, '&quot;')}"
                  oninput="adminSearchQuery = this.value; adminPage = 1; renderAlbum(currentFilter);"
                  placeholder="카드 이름(한글/영문) 또는 확장팩 검색..."
                  class="px-4 py-2 rounded-2xl border-2 border-amber-200 focus:border-amber-500 focus:outline-none text-sm font-bold text-slate-700 w-full sm:w-72"
                />
              ` : ''}
            </div>

            ${!adminViewMode ? buildAlbumToolbarHtml() : ''}
          </div>
          <div id="albumGrid" class="album-grid"></div>
          <div id="albumPagination" class="mt-6 flex items-center justify-center gap-3 flex-wrap"></div>

          <div class="mt-8 pt-4 border-t border-slate-200 text-xs font-bold text-slate-400 text-center">
            카드 데이터: window.POKEMON_CARD_POOL (./pokemon_cards.js) · ©Pokémon/Nintendo/Creatures/GAME FREAK
          </div>
        </section>
      `;

      renderAlbum(currentFilter);
    }

    function renderAlbum(filterTier = 'ALL') {
      currentFilter = filterTier;
      const albumMap = loadAlbum();
      const ownedList = Object.values(albumMap);
      const totalCount = ownedList.reduce((sum, c) => sum + (c.count || 1), 0);
      const totalPoolKinds = getTotalPoolKinds();
      const totalValKrw = getAlbumTotalValueKrw();

      const statsEl = document.getElementById('albumStats');
      if (statsEl) {
        const compPct = totalPoolKinds > 0 ? ((ownedList.length / totalPoolKinds) * 100).toFixed(2) : '0.00';
        const priceSuffix = state.showCardPrices !== false
          ? ` · <span class="text-amber-600">💰 RR↑ 추정 가치 ${formatKrw(totalValKrw)}</span>`
          : ` · <span class="text-indigo-600">🏆 도감 완성도 ${compPct}%</span>`;
        if (adminViewMode) {
          statsEl.innerHTML = `관리자 전체 풀: ${totalPoolKinds.toLocaleString()}종 (보유 ${ownedList.length.toLocaleString()}종 · 총 ${totalCount.toLocaleString()}장)${priceSuffix}`;
        } else {
          statsEl.innerHTML = `보유 카드: ${ownedList.length.toLocaleString()}종 / 전체 ${totalPoolKinds.toLocaleString()}종 (총 ${totalCount.toLocaleString()}장)${priceSuffix}`;
        }
      }

      document.querySelectorAll('#albumFilters button[data-tier]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tier === filterTier);
      });

      const grid = document.getElementById('albumGrid');
      const pagEl = document.getElementById('albumPagination');
      if (!grid) return;

      if (!adminViewMode) {
        const allViewButton = document.getElementById('albumAllCardsView');
        const packViewButton = document.getElementById('albumPackView');
        const packPanel = document.getElementById('albumPackPanel');
        document.getElementById('albumFlatControls').hidden = albumGroupedByPack;
        allViewButton.classList.toggle('active', !albumGroupedByPack);
        packViewButton.classList.toggle('active', albumGroupedByPack);
        allViewButton.setAttribute('aria-pressed', String(!albumGroupedByPack));
        packViewButton.setAttribute('aria-pressed', String(albumGroupedByPack));
        packPanel.hidden = !albumGroupedByPack;

        let selectedPack = null;
        if (albumGroupedByPack) {
          const groups = getAlbumPackGroups(albumMap);
          selectedPack = groups.get(albumSelectedPack) || null;
          if (!selectedPack) albumSelectedPack = null;
          renderAlbumPackPanel(packPanel, groups, selectedPack);
          if (!selectedPack) {
            grid.innerHTML = '';
            if (pagEl) pagEl.innerHTML = '';
            return;
          }
        }

        const q = String(albumSearchQuery || '').trim().toLowerCase();
        const unitPriceOf = c => (HIGH_VALUE_TIERS.has(c.tier) ? (c.priceKrw || getEstimatedPriceKrw(c)) : 0);
        const koNameCache = new Map();
        const nameKo = c => {
          if (!koNameCache.has(c.id)) koNameCache.set(c.id, getKoreanCardName(c.name));
          return koNameCache.get(c.id);
        };
        const filtered = selectedPack ? selectedPack.ownedCards : ownedList.filter(c => {
          if (filterTier !== 'ALL' && c.tier !== filterTier) return false;
          if (albumSetFilter !== 'ALL' && c.setName !== albumSetFilter) return false;
          if (albumDupOnly && !((c.count || 1) > 1)) return false;
          if (!q) return true;
          return nameKo(c).toLowerCase().includes(q)
            || String(c.name || '').toLowerCase().includes(q)
            || getKoreanSetName(c.setName).toLowerCase().includes(q)
            || String(c.setName || '').toLowerCase().includes(q);
        });
        const byTier = (a, b) => (TIER_RANK[b.tier] || 0) - (TIER_RANK[a.tier] || 0);
        const byRecent = (a, b) => (b.lastObtainedAt || '').localeCompare(a.lastObtainedAt || '');
        const byNameKo = (a, b) => nameKo(a).localeCompare(nameKo(b), 'ko');
        const bySetKo = (a, b) => getKoreanSetName(a.setName).localeCompare(getKoreanSetName(b.setName), 'ko');
        const sorters = {
          TIER: (a, b) => byTier(a, b) || byRecent(a, b),
          RECENT: byRecent,
          OLDEST: (a, b) => byRecent(b, a),
          NAME: (a, b) => byNameKo(a, b) || byTier(a, b),
          SET: (a, b) => bySetKo(a, b) || byTier(a, b) || byNameKo(a, b),
          DUP: (a, b) => ((b.count || 1) - (a.count || 1)) || byTier(a, b) || byRecent(a, b),
          PRICE: (a, b) => (unitPriceOf(b) - unitPriceOf(a)) || byTier(a, b) || byRecent(a, b),
        };
        filtered.sort(sorters[albumSortKey] || sorters.TIER);

        const total = filtered.length;
        const visible = filtered.slice(0, albumShowCount);

        const infoEl = document.getElementById('albumResultInfo');
        if (infoEl) {
          infoEl.innerHTML = isAlbumFilterActive()
            ? `🔎 보유 ${ownedList.length.toLocaleString()}종 중 <b>${total.toLocaleString()}종</b> 표시`
            : `보유 ${ownedList.length.toLocaleString()}종`;
        }

        grid.innerHTML = total === 0
          ? (selectedPack
              ? '<p class="album-pack-empty">아직 이 확장팩의 보유 카드가 없어요.</p>'
              : isAlbumFilterActive() && ownedList.length > 0
              ? `<div class="w-full text-center py-14 bg-skyNote-50/50 rounded-2xl border-2 border-dashed border-skyNote-200 font-extrabold text-slate-500">조건에 맞는 카드가 없어요. 검색어나 필터를 바꿔 보세요.<br><button type="button" class="album-chip mt-4" onclick="resetAlbumFilters()">↺ 필터 초기화</button></div>`
              : `<div class="w-full text-center py-14 bg-skyNote-50/50 rounded-2xl border-2 border-dashed border-skyNote-200 font-extrabold text-slate-500">해당 등급의 보유 카드가 없습니다.</div>`)
          : visible.map(c => {
              const tierLower = (c.tier || 'C').toLowerCase();
              const unitPrice = HIGH_VALUE_TIERS.has(c.tier) ? (c.priceKrw || getEstimatedPriceKrw(c)) : 0;
              return `
                <div class="album-card-unit" onclick="openAlbumCardZoom('${encodeURIComponent(c.id)}')">
                  <div class="album-card-frame tier-${tierLower}">
                    <img src="${c.image}" alt="${c.name}" loading="lazy" onerror="this.src='https://placehold.co/226x316/0f172a/38bdf8?text=${encodeURIComponent(c.name)}'" />
                  </div>
                  <div class="album-meta-below">
                    <div class="meta-badges">
                      <span class="badge badge-${tierLower}">${getKoreanTierLabel(c.tier)}</span>
                      ${c.count > 1 ? `<span class="dup-badge">${c.count}장 보유</span>` : ''}
                    </div>
                    <p id="album-name-${encodeURIComponent(c.id)}" class="card-name text-slate-800" title="${String(c.name).replace(/"/g, '&quot;')}">${getKoreanCardName(c.name)}</p>
                    <small class="card-set text-slate-500">${getKoreanSetName(c.setName)}</small>
                    ${(state.showCardPrices !== false && unitPrice > 0) ? `
                      <div class="mt-1.5 text-xs font-extrabold text-amber-600">
                        💰 ${c.priceSource === 'live' ? '현재 시세' : '추정 시세'} ${formatKrw(unitPrice)}${c.count > 1 ? ` (합계 ${formatKrw(unitPrice * c.count)})` : ''}
                      </div>
                    ` : ''}
                  </div>
                </div>
              `;
            }).join('');

        if (pagEl) {
          pagEl.innerHTML = visible.length < total
            ? `<button type="button" class="album-chip album-more" onclick="albumShowCount += ALBUM_PAGE_STEP; renderAlbum(currentFilter)">⬇️ 더 보기 (${visible.length.toLocaleString()} / ${total.toLocaleString()})</button>`
            : (total > ALBUM_PAGE_STEP ? `<span class="text-xs font-extrabold text-slate-400">모든 카드를 다 봤어요 (${total.toLocaleString()}종)</span>` : '');
        }
        visible.forEach(c => resolveKoreanNameAsync(c.name, `album-name-${encodeURIComponent(c.id)}`));
        return;
      }

      const qTrim = String(adminSearchQuery || '').trim().toLowerCase();
      const allPool = getAllPoolCardsFlat().filter(c => {
        if (filterTier !== 'ALL' && c.tier !== filterTier) return false;
        if (!qTrim) return true;
        const koName = getKoreanCardName(c.name).toLowerCase();
        const rawName = String(c.name || '').toLowerCase();
        const koSet = getKoreanSetName(c.setName).toLowerCase();
        const rawSet = String(c.setName || '').toLowerCase();
        return koName.includes(qTrim) || rawName.includes(qTrim) || koSet.includes(qTrim) || rawSet.includes(qTrim);
      });

      const totalPages = Math.max(1, Math.ceil(allPool.length / ADMIN_PAGE_SIZE));
      if (adminPage > totalPages) adminPage = totalPages;
      const startIdx = (adminPage - 1) * ADMIN_PAGE_SIZE;
      const pageItems = allPool.slice(startIdx, startIdx + ADMIN_PAGE_SIZE);

      grid.innerHTML = pageItems.length === 0
        ? `<div class="w-full text-center py-14 bg-amber-50/50 rounded-2xl border-2 border-dashed border-amber-200 font-extrabold text-slate-500">조건에 맞는 카드가 없습니다.</div>`
        : pageItems.map((c, i) => {
            const tierLower = (c.tier || 'C').toLowerCase();
            const ownedCount = albumMap[c.id]?.count || 0;
            const unitPrice = HIGH_VALUE_TIERS.has(c.tier) ? (albumMap[c.id]?.priceKrw || getEstimatedPriceKrw(c)) : 0;
            const domId = `admin-name-${startIdx + i}`;
            return `
              <div class="album-card-unit" onclick="openAlbumCardZoom('${encodeURIComponent(c.id)}')">
                <div class="album-card-frame tier-${tierLower}">
                  <img src="${c.image}" alt="${c.name}" loading="lazy" onerror="this.src='https://placehold.co/226x316/0f172a/38bdf8?text=${encodeURIComponent(c.name)}'" />
                </div>
                <div class="album-meta-below">
                  <div class="meta-badges">
                    <span class="badge badge-${tierLower}">${getKoreanTierLabel(c.tier)}</span>
                    ${ownedCount > 0 ? `<span class="dup-badge">보유 ${ownedCount}</span>` : '<span class="badge bg-slate-200 text-slate-600">미보유</span>'}
                  </div>
                  <p id="${domId}" class="card-name text-slate-800">${getKoreanCardName(c.name)}</p>
                  <small class="card-set text-slate-500">${getKoreanSetName(c.setName)}</small>
                  ${(state.showCardPrices !== false && unitPrice > 0) ? `
                    <div class="mt-1.5 text-xs font-extrabold text-amber-600">
                      💰 추정 시세 ${formatKrw(unitPrice)}
                    </div>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('');

      pageItems.forEach((c, i) => resolveKoreanNameAsync(c.name, `admin-name-${startIdx + i}`));

      if (pagEl) {
        if (allPool.length === 0) {
          pagEl.innerHTML = '';
        } else {
          pagEl.innerHTML = `
            <button ${adminPage <= 1 ? 'disabled' : ''} onclick="goAdminPage(${adminPage - 1})" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-xs font-extrabold text-slate-700 cursor-pointer">← 이전</button>
            <span class="text-xs font-extrabold text-slate-600 px-2">
              ${adminPage} / ${totalPages} 페이지 (검색/필터 ${allPool.length.toLocaleString()}종 · 페이지당 ${ADMIN_PAGE_SIZE}장)
            </span>
            <button ${adminPage >= totalPages ? 'disabled' : ''} onclick="goAdminPage(${adminPage + 1})" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-xs font-extrabold text-slate-700 cursor-pointer">다음 →</button>
          `;
        }
      }
    }

    function openAlbumCardZoom(encodedId) {
      const id = decodeURIComponent(encodedId);
      const card = findCardByIdAnySource(id);
      if (!card) return;
      const albumCard = loadAlbum()[id];
      const tierLower = (card.tier || 'C').toLowerCase();
      const unitPrice = HIGH_VALUE_TIERS.has(card.tier) ? (card.priceKrw || getEstimatedPriceKrw(card)) : 0;
      const count = albumCard ? (albumCard.count || 1) : 0;
      openModal(`
        <div class="flex flex-col items-center">
          <div class="album-card-frame zoom-card tier-${tierLower} animate-pop">
            <img src="${card.image}" alt="${card.name}" onerror="this.src='https://placehold.co/380x532/0f172a/38bdf8?text=${encodeURIComponent(card.name)}'" />
          </div>
          <div class="w-full max-w-[380px] mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center">
            <div class="meta-badges">
              <span class="badge badge-${tierLower}">${getKoreanTierLabel(card.tier)}</span>
              ${count > 0 ? `<span class="dup-badge">${count}장 보유</span>` : `<span class="badge bg-slate-200 text-slate-600">미보유 (전체 풀)</span>`}
            </div>
            <p id="zoom-card-name" class="card-name text-xl text-slate-800">${getKoreanCardName(card.name)}</p>
            <small class="card-set text-sm text-slate-500">${getKoreanSetName(card.setName)}</small>
            ${(state.showCardPrices !== false && unitPrice > 0) ? `
              <div class="mt-2 inline-block px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-sm font-extrabold">
                💰 ${card.priceSource === 'live' ? '현재 시세' : '추정 시세'} ${formatKrw(unitPrice)}${count > 1 ? ` · 보유 합계 ${formatKrw(unitPrice * count)}` : ''}
              </div>
            ` : ''}
          </div>
          <button onclick="closeModal()" class="mt-5 px-8 py-3 rounded-2xl bg-skyNote-500 hover:bg-skyNote-600 text-white font-extrabold text-lg cursor-pointer">닫기</button>
        </div>
      `);
      resolveKoreanNameAsync(card.name, 'zoom-card-name');
    }