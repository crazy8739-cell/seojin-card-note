// 7. 카드팩 추첨
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    /*************************************************************************
     * 7. 카드팩 추첨 (테마 팩 · 갓팩 · 황금 천장 · 팩 찢기 · 효과음 · 폭죽 · 연성 · 업적)
     *************************************************************************/
    const THEME_PACKS = [
      {
        id: 'ALL',
        name: '전체 랜덤팩',
        icon: '🌈',
        desc: '모든 확장팩 카드가 골고루 등장!',
        bg: 'linear-gradient(145deg, #0284c7 0%, #1e3a8a 60%, #0f172a 100%)',
        keywords: [],
      },
      {
        id: 'PIKACHU_EEVEE',
        name: '피카츄·이브이 팩',
        icon: '⚡',
        desc: '피카츄·이브이·브이즈 출현율 UP!',
        bg: 'linear-gradient(145deg, #f59e0b 0%, #d97706 55%, #78350f 100%)',
        keywords: ['pikachu', 'raichu', 'pichu', 'eevee', 'umbreon', 'espeon', 'sylveon', 'vaporeon', 'jolteon', 'flareon', 'leafeon', 'glaceon'],
      },
      {
        id: 'CHARIZARD_LEGEND',
        name: '리자몽·전설 팩',
        icon: '🔥',
        desc: '리자몽·뮤츠·레쿠쟈·전설 출현율 UP!',
        bg: 'linear-gradient(145deg, #dc2626 0%, #991b1b 55%, #450a0a 100%)',
        keywords: ['charizard', 'charmander', 'charmeleon', 'mewtwo', 'mew', 'rayquaza', 'lugia', 'giratina', 'arceus', 'ho-oh', 'kyogre', 'groudon', 'dialga', 'palkia', 'reshiram', 'zekrom', 'koraidon', 'miraidon'],
      },
      {
        id: 'CLASSIC_151',
        name: '151 클래식 팩',
        icon: '🔴',
        desc: '1세대 151 · 클래식 카드 출현율 UP!',
        bg: 'linear-gradient(145deg, #7c3aed 0%, #4c1d95 55%, #1e1b4b 100%)',
        keywords: ['151', 'base', 'jungle', 'fossil', 'bulbasaur', 'venusaur', 'squirtle', 'blastoise', 'gengar', 'dragonite', 'snorlax', 'gyarados', 'alakazam'],
      },
      {
        id: 'STAR_GUARDIAN',
        name: '오로라·별빛 팩',
        icon: '🌌',
        desc: 'AR·SR·SAR·UR 고등급 분위기 UP!',
        bg: 'linear-gradient(145deg, #06b6d4 0%, #8b5cf6 55%, #1e1b4b 100%)',
        keywords: ['ar', 'sr', 'sar', 'ur', 'radiant', 'shining', 'star', 'prism'],
      },
      {
        id: 'FOREST_NATURE',
        name: '초록 숲·자연 팩',
        icon: '🌿',
        desc: '풀·곤충·숲속 친구들 테마 팩!',
        bg: 'linear-gradient(145deg, #10b981 0%, #059669 55%, #064e3b 100%)',
        keywords: ['bulbasaur', 'ivysaur', 'venusaur', 'caterpie', 'butterfree', 'oddish', 'scyther', 'chikorita', 'treecko', 'sceptile', 'turtwig', 'torterra', 'snivy', 'rowlet', 'sprigatito', 'meowscarada', 'leafeon', 'shaymin', 'celebi', 'ogerpon'],
      },
      {
        id: 'OCEAN_AQUA',
        name: '바다·아쿠아 팩',
        icon: '🌊',
        desc: '물·바다·심해 포켓몬 테마 팩!',
        bg: 'linear-gradient(145deg, #38bdf8 0%, #2563eb 55%, #172554 100%)',
        keywords: ['squirtle', 'wartortle', 'blastoise', 'psyduck', 'poliwag', 'tentacool', 'slowpoke', 'magikarp', 'gyarados', 'lapras', 'vaporeon', 'totodile', 'feraligatr', 'mudkip', 'swampert', 'milotic', 'kyogre', 'piplup', 'empoleon', 'greninja', 'quaxly', 'palafin'],
      },
      {
        id: 'MYSTERY_SHADOW',
        name: '미스터리·고스트 팩',
        icon: '👻',
        desc: '에스퍼·고스트·어둠 테마 팩!',
        bg: 'linear-gradient(145deg, #a855f7 0%, #6b21a8 55%, #2e1065 100%)',
        keywords: ['gastly', 'haunter', 'gengar', 'abra', 'alakazam', 'mewtwo', 'mew', 'espeon', 'umbreon', 'gardevoir', 'sableye', 'darkrai', 'giratina', 'zoroark', 'chandelure', 'mimikyu', 'dragapult', 'ceruledge'],
      },
    ];

    const GOD_PACK_PROBABILITY_TABLE = [
      { tier: 'AR',  weight: 35 },
      { tier: 'SR',  weight: 35 },
      { tier: 'SAR', weight: 22 },
      { tier: 'UR',  weight: 8  },
    ];

    const GOLDEN_PITY_SLOT3_TABLE = [
      { tier: 'SR',  weight: 55 },
      { tier: 'SAR', weight: 35 },
      { tier: 'UR',  weight: 10 },
    ];

    const CRAFT_PROBABILITY_TABLE = [
      { tier: 'AR',  weight: 45 },
      { tier: 'SR',  weight: 33 },
      { tier: 'SAR', weight: 17 },
      { tier: 'UR',  weight: 5  },
    ];

    let _audioCtx = null;
    function getAudioCtx() {
      if (!state.soundEnabled) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!_audioCtx) _audioCtx = new AC();
      if (_audioCtx.state === 'suspended') _audioCtx.resume().catch(() => {});
      return _audioCtx;
    }

    function playSfx(type) {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (type === 'rip') {
        const bufferSize = ctx.sampleRate * 0.28;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(900, now);
        filter.frequency.exponentialRampToValueAtTime(3200, now + 0.25);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.27);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
        return;
      }

      const playTone = (freq, startOffset, duration, wave = 'triangle', vol = 0.14) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(vol, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration + 0.02);
      };

      if (type === 'flip') {
        playTone(420, 0, 0.08, 'sine', 0.12);
        playTone(640, 0.04, 0.09, 'triangle', 0.1);
      } else if (type === 'sr') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, i * 0.07, 0.22, 'triangle', 0.14));
      } else if (type === 'sar') {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => playTone(f, i * 0.07, 0.28, 'sine', 0.16));
      } else if (type === 'ur' || type === 'godpack') {
        [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
          playTone(f, i * 0.08, 0.34, i % 2 === 0 ? 'triangle' : 'sine', 0.17);
        });
      } else if (type === 'craft' || type === 'achieve') {
        [587.33, 739.99, 880, 1174.66].forEach((f, i) => playTone(f, i * 0.07, 0.25, 'triangle', 0.15));
      }
    }

    let _confettiAnimId = null;
    function launchConfetti(isUltra = false, tier = 'SAR') {
      const canvas = document.getElementById('confetti-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      const palettes = {
        UR:      ['#fef08a', '#f59e0b', '#ec4899', '#8b5cf6', '#22d3ee', '#ffffff'],
        SAR:     ['#ff4d6d', '#ffbe0b', '#00f5d4', '#3a86ff', '#a855f7', '#ffffff'],
        SR:      ['#fef08a', '#fbbf24', '#f59e0b', '#ffffff', '#fde68a'],
        AR:      ['#2dd4bf', '#38bdf8', '#818cf8', '#c084fc', '#ffffff'],
        RR:      ['#818cf8', '#6366f1', '#38bdf8', '#e0e7ff'],
        GODPACK: ['#fde047', '#f97316', '#ec4899', '#8b5cf6', '#06b6d4', '#ffffff'],
      };
      if (typeof _confettiAnimId === 'number' && _confettiAnimId) {
        cancelAnimationFrame(_confettiAnimId);
        _confettiAnimId = null;
      }
      const colors = palettes[tier] || (isUltra ? palettes.UR : palettes.SAR);
      const count = (tier === 'UR' || tier === 'GODPACK') ? 75 : (tier === 'SAR' ? 55 : (isUltra ? 45 : 30));

      const origins = (tier === 'UR' || tier === 'GODPACK' || tier === 'SAR')
        ? [{ x: 0.5, y: 0.5 }, { x: 0.22, y: 0.42 }, { x: 0.78, y: 0.42 }]
        : [{ x: 0.5, y: 0.48 }];

      const particles = Array.from({ length: count }, (_, i) => {
        const org = origins[i % origins.length];
        const angle = Math.random() * Math.PI * 2;
        const speed = (tier === 'UR' || tier === 'GODPACK') ? (6 + Math.random() * 19) : (5 + Math.random() * 14);
        const shapes = ['star', 'diamond', 'orb', 'rect'];
        return {
          x: canvas.width * org.x + (Math.random() - 0.5) * 40,
          y: canvas.height * org.y + (Math.random() - 0.5) * 40,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (Math.random() * 5 + 2),
          size: Math.random() * 8 + 5,
          color: colors[Math.floor(Math.random() * colors.length)],
          shape: shapes[Math.floor(Math.random() * shapes.length)],
          rot: Math.random() * 360,
          vrot: (Math.random() - 0.5) * 16,
          life: 1.0,
          decay: 0.009 + Math.random() * 0.008,
        };
      });

      const drawStar = (c, r) => {
        c.beginPath();
        for (let k = 0; k < 5; k++) {
          const a1 = (k * 4 * Math.PI) / 5 - Math.PI / 2;
          const a2 = ((k * 4 + 2) * Math.PI) / 5 - Math.PI / 2;
          if (k === 0) c.moveTo(Math.cos(a1) * r, Math.sin(a1) * r);
          else c.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
          c.lineTo(Math.cos(a2) * (r * 0.45), Math.sin(a2) * (r * 0.45));
        }
        c.closePath();
        c.fill();
      };

      if (_confettiAnimId) cancelAnimationFrame(_confettiAnimId);
      const tick = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        let alive = 0;
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.985;
          p.vy += 0.28;
          p.rot += p.vrot;
          p.life -= p.decay;
          if (p.life > 0) {
            alive++;
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rot * Math.PI) / 180);
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 10;
            if (p.shape === 'star') {
              drawStar(ctx, p.size * 0.9);
            } else if (p.shape === 'diamond') {
              ctx.beginPath();
              ctx.moveTo(0, -p.size);
              ctx.lineTo(p.size * 0.65, 0);
              ctx.lineTo(0, p.size);
              ctx.lineTo(-p.size * 0.65, 0);
              ctx.closePath();
              ctx.fill();
            } else if (p.shape === 'orb') {
              ctx.beginPath();
              ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
            }
            ctx.restore();
          }
        }
        ctx.restore();
        if (alive > 0) {
          _confettiAnimId = requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          _confettiAnimId = null;
        }
      };
      _confettiAnimId = requestAnimationFrame(tick);
    }

    let _cinematicTimer = null;
    function triggerCinematicFx(tier, cardName = '') {
      const layer = document.getElementById('cinematic-fx-layer');
      if (!layer) return;
      if (_cinematicTimer) {
        clearTimeout(_cinematicTimer);
        _cinematicTimer = null;
      }
      if (!['SR', 'SAR', 'UR', 'GODPACK'].includes(tier)) {
        layer.className = '';
        layer.innerHTML = '';
        return;
      }

      const bannerMap = {
        GODPACK: { bg: 'rgba(180, 83, 9, 0.94)',   text: `🌟 LEGENDARY GOD PACK · ${cardName || '10장 모두 고등급 확정!'}` },
        UR:      { bg: 'rgba(120, 53, 15, 0.92)', text: `👑 ULTRA RARE · ${cardName || '초신성 등장!'}` },
        SAR:     { bg: 'rgba(112, 26, 117, 0.90)', text: `🌈 SPECIAL ART RARE · ${cardName || '대박!'}` },
        SR:      { bg: 'rgba(146, 64, 14, 0.88)', text: `✨ SUPER RARE · ${cardName || '금빛 카드!'}` },
      };
      const info = bannerMap[tier] || bannerMap.SR;

      layer.className = 'active';
      layer.innerHTML = `
        <div class="fx-flash" style="background: radial-gradient(circle, rgba(255,255,255,0.75) 0%, transparent 70%);"></div>
        <div class="fx-cutin-banner" style="background: ${info.bg};">
          <div class="text-2xl lg:text-4xl font-extrabold text-amber-200 tracking-wide">${info.text}</div>
        </div>
      `;

      _cinematicTimer = setTimeout(() => {
        layer.className = '';
        layer.innerHTML = '';
        _cinematicTimer = null;
      }, 1250);
    }
    function triggerScreenShake() {
      const overlay = document.querySelector('.pack-fullscreen-overlay') || document.body;
      overlay.classList.remove('screen-shake');
      void overlay.offsetWidth;
      overlay.classList.add('screen-shake');
      setTimeout(() => overlay.classList.remove('screen-shake'), 460);
    }

    function rollTierFromTable(table) {
      const total = table.reduce((s, i) => s + i.weight, 0);
      let rand = Math.random() * total;
      for (const item of table) {
        if (rand < item.weight) return item.tier;
        rand -= item.weight;
      }
      return table[0].tier;
    }

    function pickCardByTier(tier, fallbackOrder = ['C', 'U', 'R', 'RR', 'AR', 'SR', 'SAR', 'UR'], themeId = 'ALL') {
      let list = cardPool[tier];
      if (!list || list.length === 0) {
        const fallback = fallbackOrder.find(t => Array.isArray(cardPool[t]) && cardPool[t].length > 0);
        if (!fallback) return null;
        list = cardPool[fallback];
      }
      if (themeId && themeId !== 'ALL' && Math.random() < 0.65) {
        const themeObj = THEME_PACKS.find(tp => tp.id === themeId);
        if (themeObj && Array.isArray(themeObj.keywords) && themeObj.keywords.length > 0) {
          const matched = list.filter(c => {
            const hay = `${c.name || ''} ${c.setName || ''}`.toLowerCase();
            return themeObj.keywords.some(kw => hay.includes(kw));
          });
          if (matched.length > 0) {
            return matched[Math.floor(Math.random() * matched.length)];
          }
        }
      }
      return list[Math.floor(Math.random() * list.length)];
    }

    const CARDS_PER_PACK = 10;

    function drawPackCards(themeId = 'ALL', isGoldenPity = false) {
      const isGodPack = Math.random() < 0.02;
      const drawn = [];

      if (isGodPack) {
        for (let i = 0; i < CARDS_PER_PACK; i++) {
          const isLast = i === CARDS_PER_PACK - 1;
          const card = isLast
            ? pickCardByTier(rollTierFromTable(GOLDEN_PITY_SLOT3_TABLE), ['SR', 'SAR', 'UR', 'AR', 'RR', 'R'], themeId)
            : pickCardByTier(rollTierFromTable(GOD_PACK_PROBABILITY_TABLE), ['AR', 'SR', 'SAR', 'UR', 'RR', 'R'], themeId);
          if (card) drawn.push({ ...card, isGuaranteedSlot: isLast });
        }
      } else {
        for (let i = 0; i < CARDS_PER_PACK - 1; i++) {
          const card = pickCardByTier(
            rollTierFromTable(NORMAL_PROBABILITY_TABLE),
            ['C', 'U', 'R', 'RR', 'AR', 'SR', 'SAR', 'UR'],
            themeId
          );
          if (card) drawn.push({ ...card, isGuaranteedSlot: false });
        }
        const lastTable = isGoldenPity ? GOLDEN_PITY_SLOT3_TABLE : GUARANTEED_R_PROBABILITY_TABLE;
        const lastCard = pickCardByTier(
          rollTierFromTable(lastTable),
          isGoldenPity ? ['SR', 'SAR', 'UR', 'AR', 'RR', 'R'] : ['R', 'RR', 'AR', 'SR', 'SAR', 'UR', 'U', 'C'],
          themeId
        );
        if (lastCard) drawn.push({ ...lastCard, isGuaranteedSlot: true });
      }

      drawn.forEach(card => {
        const preload = new Image();
        preload.src = card.image;
      });

      return { drawn, isGodPack };
    }

    function selectThemePack(themeId) {
      state.selectedThemePack = themeId;
      saveState();
      renderStage();
    }

    function toggleSoundSetting() {
      state.soundEnabled = !state.soundEnabled;
      saveState();
      showToast(state.soundEnabled ? '🔊 효과음 ON' : '🔇 효과음 OFF', 'sky');
      renderStage();
    }

    function startOpeningPack() {
      if (state.activePack && state.activePack.flipped.some(f => !f)) return;
      const unrevWrong = getUnreviewedWrongCount();
      if (unrevWrong > 0) {
        showToast(`📝 오답노트에 미복습 문제가 ${unrevWrong}개 있어요! 오답노트를 먼저 비워야 카드팩을 열 수 있어요.`, 'rose');
        return;
      }
      if (state.packs <= 0) {
        showToast('보유한 카드팩이 없어요. 25문제를 풀면 카드팩 1개를 받아요!', 'amber');
        return;
      }

      const themeId = state.selectedThemePack || 'ALL';
      const isGoldenPack = (state.pityCount || 0) >= 10;
      const { drawn: cards, isGodPack } = drawPackCards(themeId, isGoldenPack);
      if (cards.length === 0) {
        showToast('카드 풀을 불러오지 못했어요. pokemon_cards.js를 확인해 주세요.', 'rose');
        return;
      }
      const album = loadAlbum();
      const isNewFlags = cards.map(c => !album[c.id || `${c.tier}_${c.name}`]);

      state.packs -= 1;
      state.pityCount = isGoldenPack ? 0 : (state.pityCount || 0) + 1;
      state.activePack = {
        cards,
        flipped: cards.map(() => false),
        isNewFlags,
        savedToAlbum: false,
        isRipped: false,
        isGodPack,
        isGoldenPack,
        themeId,
      };
      saveState();
      renderStage();

      cards.forEach(async (card, idx) => {
        resolveKoreanNameAsync(card.name, `pack-name-${idx}`);
        if (!HIGH_VALUE_TIERS.has(card.tier)) return;
        const { priceKrw, priceSource } = await fetchCardPriceKrw(card);
        if (state.activePack && state.activePack.cards[idx]) {
          state.activePack.cards[idx].priceKrw = priceKrw;
          state.activePack.cards[idx].priceSource = priceSource;
          saveState();
        }
        const key = card.id || `${card.tier}_${card.name}`;
        const curAlbum = loadAlbum();
        if (curAlbum[key] && (!curAlbum[key].priceKrw || priceSource === 'live')) {
          curAlbum[key].priceKrw = priceKrw;
          curAlbum[key].priceSource = priceSource;
          localStorage.setItem(ALBUM_STORAGE_KEY, JSON.stringify(curAlbum));
          updateSidebarUI();
        }
        const priceEl = document.getElementById(`pack-price-${idx}`);
        if (priceEl) {
          priceEl.textContent = `💰 ${priceSource === 'live' ? '현재 시세' : '추정 시세'} ${formatKrw(priceKrw)}`;
        }
      });
    }

    function completePackRip() {
      const pack = state.activePack;
      if (!pack || pack.isRipped) return;
      pack.isRipped = true;
      playSfx('rip');
      triggerCinematicFx('RIP');
      if (pack.isGodPack) {
        setTimeout(() => {
          playSfx('godpack');
          triggerCinematicFx('GODPACK', '10장 모두 고등급 확정!');
          launchConfetti(true, 'GODPACK');
          setTimeout(() => launchConfetti(true, 'UR'), 420);
          showToast('🌟 전설의 갓팩(GOD PACK) 출현!! 10장 모두 고등급 확정!!', 'amber');
        }, 240);
      } else if (pack.isGoldenPack) {
        setTimeout(() => triggerCinematicFx('SR', '황금 팩 · 10번째 카드 SR↑ 확정!'), 220);
        showToast('👑 황금 팩 개봉! 10번째 카드 SR 이상 확정!', 'amber');
      }
      saveState();
      renderStage();
    }

    function bindPackRipEvents() {
      const strip = document.getElementById('pack-rip-strip');
      const fill = document.getElementById('pack-rip-fill');
      if (!strip) return;
      let dragging = false;
      let startX = 0;

      const onStart = (clientX) => {
        dragging = true;
        startX = clientX;
      };
      const onMove = (clientX) => {
        if (!dragging) return;
        const delta = Math.max(0, clientX - startX);
        const pct = Math.min(100, (delta / 170) * 100);
        strip.style.transform = `translateX(${delta * 0.45}px) rotate(${delta * 0.06}deg)`;
        if (fill) fill.style.width = `${pct}%`;
        if (pct >= 88) {
          dragging = false;
          completePackRip();
        }
      };
      const onEnd = () => {
        if (!dragging) return;
        dragging = false;
        strip.style.transform = '';
        if (fill) fill.style.width = '0%';
      };

      strip.onmousedown = (e) => onStart(e.clientX);
      window.onmousemove = (e) => { if (dragging) onMove(e.clientX); };
      window.onmouseup = () => { if (dragging) onEnd(); };
      strip.ontouchstart = (e) => { if (e.touches[0]) onStart(e.touches[0].clientX); };
      strip.ontouchmove = (e) => { if (e.touches[0]) onMove(e.touches[0].clientX); };
      strip.ontouchend = onEnd;
    }

    function flipCardAtIndex(idx) {
      const pack = state.activePack;
      if (!pack || !pack.isRipped || pack.flipped[idx]) return;

      pack.flipped[idx] = true;
      const allFlipped = pack.flipped.every(Boolean);

      const cardEl = document.querySelector(`.flip-card[data-card-index="${idx}"]`);
      if (cardEl) cardEl.classList.add('is-flipped');

      const metaEl = document.querySelector(`.pack-meta-below[data-meta-index="${idx}"]`);
      if (metaEl) metaEl.classList.add('is-revealed');

      const card = pack.cards[idx];
      const koName = getKoreanCardName(card.name);
      if (cardEl && ['RR', 'AR', 'SR', 'SAR', 'UR'].includes(card.tier)) {
        cardEl.classList.add('card-burst-glow');
      }
      if (card.tier === 'UR' || card.tier === 'SAR') {
        if (typeof playSfx === 'function') playSfx(card.tier === 'UR' ? 'ur' : 'sar');
        triggerCinematicFx(card.tier, koName);
        launchConfetti(true, card.tier);
        showToast(`${card.tier === 'UR' ? '👑' : '🌈'} ${card.tier} [${koName}] 등장!`, 'amber');
      } else if (card.tier === 'SR') {
        if (typeof playSfx === 'function') playSfx('sr');
        triggerCinematicFx('SR', koName);
        launchConfetti(false, 'SR');
        showToast(`✨ SR [${koName}] 획득!`, 'amber');
      } else if (card.tier === 'AR') {
        if (typeof playSfx === 'function') playSfx('sr');
        showToast(`🌌 AR [${koName}] 획득!`, 'sky');
      } else {
        if (typeof playSfx === 'function') playSfx('flip');
      }

      if (allFlipped && !pack.savedToAlbum) {
        addCardsToAlbum(pack.cards);
        pack.savedToAlbum = true;
        saveState();
        setTimeout(() => {
          showToast(`카드 ${pack.cards.length}장이 앨범에 자동 저장되었어요!`, 'green');
          renderStage();
        }, 720);
      } else {
        saveState();
        const statusEl = document.getElementById('pack-flip-status');
        if (statusEl) {
          const flippedCount = pack.flipped.filter(Boolean).length;
          statusEl.textContent = `개봉 진행: ${flippedCount} / ${pack.cards.length}장 · 카드를 클릭하거나 Space 키로 뒤집어 보세요!`;
        }
      }
    }

    function flipNextUnflippedCard() {
      const pack = state.activePack;
      if (!pack) return;
      if (!pack.isRipped) {
        completePackRip();
        return;
      }
      const nextIdx = pack.flipped.findIndex(f => !f);
      if (nextIdx !== -1) flipCardAtIndex(nextIdx);
    }

    function flipAllRemainingCards() {
      const pack = state.activePack;
      if (!pack || !pack.isRipped) return;
      const unflipped = [];
      pack.flipped.forEach((f, idx) => {
        if (!f) unflipped.push(idx);
      });
      unflipped.forEach((cardIdx, order) => {
        setTimeout(() => {
          if (state.activePack === pack && !pack.flipped[cardIdx]) {
            flipCardAtIndex(cardIdx);
          }
        }, order * 110);
      });
    }

    function finishActivePack() {
      if (state.activePack && !state.activePack.savedToAlbum && state.activePack.flipped.every(Boolean)) {
        addCardsToAlbum(state.activePack.cards);
      }
      state.activePack = null;
      saveState();
    }

    function getTotalDuplicateCount() {
      const album = loadAlbum();
      return Object.values(album).reduce((sum, c) => sum + Math.max(0, (c.count || 1) - 1), 0);
    }

    function craftFromDuplicates() {
      const dupTotal = getTotalDuplicateCount();
      if (dupTotal < 5) {
        showToast(`중복 카드가 5장 필요해요! (현재 중복 ${dupTotal}장)`, 'amber');
        return;
      }
      const album = loadAlbum();
      const dupEntries = Object.entries(album)
        .filter(([, c]) => (c.count || 1) > 1)
        .sort(([, a], [, b]) => (TIER_RANK[a.tier] || 0) - (TIER_RANK[b.tier] || 0));

      let toConsume = 5;
      for (const [k, c] of dupEntries) {
        if (toConsume <= 0) break;
        const avail = (c.count || 1) - 1;
        const take = Math.min(avail, toConsume);
        album[k].count -= take;
        toConsume -= take;
      }
      localStorage.setItem(ALBUM_STORAGE_KEY, JSON.stringify(album));

      const tier = rollTierFromTable(CRAFT_PROBABILITY_TABLE);
      const card = pickCardByTier(tier, ['AR', 'SR', 'SAR', 'UR'], state.selectedThemePack || 'ALL');
      if (!card) return;
      const isNew = !album[card.id || `${card.tier}_${card.name}`];
      addCardsToAlbum([card]);

      playSfx(card.tier === 'UR' ? 'ur' : card.tier === 'SAR' ? 'sar' : 'craft');
      if (card.tier === 'UR' || card.tier === 'SAR') launchConfetti(card.tier === 'UR');

      const tierLower = (card.tier || 'AR').toLowerCase();
      openModal(`
        <div class="flex flex-col items-center text-center">
          <div class="text-sm font-extrabold px-3.5 py-1 rounded-full bg-purple-100 text-purple-700 mb-3">🔮 중복 카드 5장 연성 성공!</div>
          <div class="album-card-frame zoom-card tier-${tierLower} animate-pop">
            <img src="${card.image}" alt="${card.name}" />
          </div>
          <div class="w-full max-w-[360px] mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div class="meta-badges">
              <span class="badge badge-${tierLower}">${getKoreanTierLabel(card.tier)}</span>
              ${isNew ? '<span class="new-badge">새 카드!</span>' : '<span class="dup-badge">중복</span>'}
            </div>
            <p class="card-name text-xl text-slate-800">${getKoreanCardName(card.name)}</p>
            <small class="card-set text-sm text-slate-500">${getKoreanSetName(card.setName)}</small>
          </div>
          <button onclick="closeModal(); renderStage();" class="mt-5 px-8 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-lg cursor-pointer">앨범에 담기!</button>
        </div>
      `);
    }

    const ACH_CATEGORIES = [
      { key: 'ALL',       label: '전체',        icon: '🏆' },
      { key: 'CLAIMABLE', label: '수령 가능',   icon: '🎁' },
      { key: 'collect',   label: '도감 수집',   icon: '📚' },
      { key: 'tier',      label: '등급 마스터', icon: '✨' },
      { key: 'pokemon',   label: '인기 포켓몬', icon: '⚡' },
      { key: 'theme',     label: '테마·전설',   icon: '🔥' },
      { key: 'value',     label: '보유량·가치', icon: '📦' },
      { key: 'study',     label: '공부·학습',   icon: '🎓' },
    ];
    let currentAchCategory = 'ALL';

    function countCardsMatching(list, regex) {
      return list.filter(c => regex.test(`${c.name || ''} ${getKoreanCardName(c.name)}`)).length;
    }
    function countTierCards(list, tier) {
      return list.filter(c => c.tier === tier).length;
    }
    function getTotalCardCopies(list) {
      return list.reduce((sum, c) => sum + (c.count || 1), 0);
    }

    function getClaimableAchievementsCount() {
      const list = Object.values(loadAlbum());
      const claimed = state.claimedAchievements || {};
      return ACHIEVEMENTS.filter(a => !claimed[a.id] && a.check(list)).length;
    }

    function claimAchievement(achId) {
      const ach = ACHIEVEMENTS.find(a => a.id === achId);
      if (!ach) return;
      if (!state.claimedAchievements) state.claimedAchievements = {};
      if (state.claimedAchievements[achId]) return;
      const list = Object.values(loadAlbum());
      if (!ach.check(list)) return;

      state.claimedAchievements[achId] = true;
      state.packs += ach.reward;
      saveState();
      playSfx('achieve');
      launchConfetti(false);
      showToast(`🏆 업적 [${ach.title}] 달성! 보너스 카드팩 +${ach.reward}팩 지급!`, 'amber');
      openAchievementsModal(currentAchCategory);
      renderStage();
    }

    function claimAllAchievements() {
      const list = Object.values(loadAlbum());
      if (!state.claimedAchievements) state.claimedAchievements = {};
      let totalReward = 0;
      let count = 0;
      for (const a of ACHIEVEMENTS) {
        if (!state.claimedAchievements[a.id] && a.check(list)) {
          state.claimedAchievements[a.id] = true;
          totalReward += a.reward;
          count += 1;
        }
      }
      if (count === 0) return;
      state.packs += totalReward;
      saveState();
      playSfx('achieve');
      launchConfetti(true);
      showToast(`🎉 업적 ${count}개 일괄 수령! 보너스 카드팩 +${totalReward}팩 지급!`, 'amber');
      openAchievementsModal(currentAchCategory);
      renderStage();
    }

    function openAchievementsModal(catKey) {
      if (catKey) currentAchCategory = catKey;
      const list = Object.values(loadAlbum());
      const claimed = state.claimedAchievements || {};

      const doneTotal = ACHIEVEMENTS.filter(a => a.check(list)).length;
      const claimableList = ACHIEVEMENTS.filter(a => !claimed[a.id] && a.check(list));
      const claimablePacks = claimableList.reduce((s, a) => s + a.reward, 0);

      let filtered = ACHIEVEMENTS;
      if (currentAchCategory === 'CLAIMABLE') {
        filtered = claimableList;
      } else if (currentAchCategory !== 'ALL') {
        filtered = ACHIEVEMENTS.filter(a => a.cat === currentAchCategory);
      }

      const sorted = [...filtered].sort((a, b) => {
        const aDone = a.check(list), bDone = b.check(list);
        const aClaimed = Boolean(claimed[a.id]), bClaimed = Boolean(claimed[b.id]);
        const score = (done, cl) => (done && !cl) ? 0 : (!done ? 1 : 2);
        return score(aDone, aClaimed) - score(bDone, bClaimed);
      });

      const tabsHtml = ACH_CATEGORIES.map(c => {
        const active = currentAchCategory === c.key;
        const badgeCnt = c.key === 'ALL'
          ? ACHIEVEMENTS.length
          : c.key === 'CLAIMABLE'
            ? claimableList.length
            : ACHIEVEMENTS.filter(a => a.cat === c.key).length;
        return `
          <button onclick="openAchievementsModal('${c.key}')" class="px-3.5 py-2 rounded-full text-xs font-extrabold border-2 cursor-pointer transition ${
            active
              ? 'bg-skyNote-600 border-skyNote-600 text-white shadow-sm'
              : (c.key === 'CLAIMABLE' && badgeCnt > 0)
                ? 'bg-amber-100 border-amber-400 text-amber-800 hover:bg-amber-200'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
          }">${c.icon} ${c.label} (${badgeCnt})</button>
        `;
      }).join('');

      const rows = sorted.length === 0 ? `
        <div class="text-center py-10 text-slate-400 font-extrabold">해당 카테고리에 표시할 업적이 없어요.</div>
      ` : sorted.map(a => {
        const isDone = a.check(list);
        const isClaimed = Boolean(claimed[a.id]);
        const curVal = typeof a.cur === 'function' ? Math.min(a.target || 1, a.cur(list)) : (isDone ? 1 : 0);
        const targetVal = a.target || 1;
        const pct = Math.min(100, Math.round((curVal / targetVal) * 100));
        return `
          <div class="p-4 rounded-2xl border-2 flex items-center justify-between gap-3 ${
            isClaimed ? 'bg-slate-50 border-slate-200' : isDone ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200'
          }">
            <div class="flex-1 min-w-0">
              <div class="font-extrabold text-slate-800 text-base">${isDone ? '🏆' : '🔒'} ${a.title}</div>
              <div class="text-xs font-bold text-slate-500 mt-0.5">${a.desc}</div>
              <div class="mt-2 flex items-center gap-2">
                <div class="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden max-w-[220px]">
                  <div class="h-full ${isDone ? 'bg-emerald-500' : 'bg-skyNote-500'} rounded-full" style="width:${pct}%"></div>
                </div>
                <span class="text-[11px] font-extrabold text-slate-500 tabular-nums">${curVal.toLocaleString()} / ${targetVal.toLocaleString()}</span>
              </div>
            </div>
            ${isClaimed ? `
              <span class="px-3.5 py-2 rounded-xl bg-emerald-100 text-emerald-700 text-xs font-extrabold shrink-0">수령 완료 ✓</span>
            ` : isDone ? `
              <button onclick="claimAchievement('${a.id}')" class="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold shadow cursor-pointer shrink-0">
                🎁 +${a.reward}팩 받기
              </button>
            ` : `
              <span class="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-500 text-xs font-extrabold shrink-0">보상 +${a.reward}팩</span>
            `}
          </div>
        `;
      }).join('');

      openModal(`
        <div>
          <div class="flex items-start justify-between flex-wrap gap-3 mb-3">
            <div>
              <h3 class="text-2xl font-extrabold text-slate-800">🏆 도감 수집 업적 (${doneTotal} / ${ACHIEVEMENTS.length})</h3>
              <p class="text-sm font-bold text-slate-500 mt-0.5">카테고리별 112개 업적을 달성하고 보너스 카드팩을 모아 보세요!</p>
            </div>
            ${claimableList.length > 0 ? `
              <button onclick="claimAllAchievements()" class="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-sm font-extrabold shadow cursor-pointer">
                🎁 ${claimableList.length}개 한꺼번에 받기 (+${claimablePacks}팩)
              </button>
            ` : ''}
          </div>
          <div class="flex flex-wrap gap-1.5 mb-4 pb-3 border-b border-slate-200">${tabsHtml}</div>
          <div class="space-y-2.5 mb-5 max-h-[55vh] overflow-y-auto pr-1">${rows}</div>
          <div class="text-right">
            <button onclick="closeModal()" class="px-6 py-2.5 rounded-xl bg-skyNote-500 hover:bg-skyNote-600 text-white font-extrabold cursor-pointer">닫기</button>
          </div>
        </div>
      `);
    }