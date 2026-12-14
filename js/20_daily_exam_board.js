// 20. 날짜 선택 데일리 시험(20문항 · 3:2:2:2:2 비율) · 부모님 시험 응시권 · 50칸 칭찬스티커 보드 · 모의고사 정밀 분석 플러그인
(function initDailyExamBoardModule() {
  const EXAM_TOTAL_QUESTIONS = 20;
  const MAX_STAMPS = 50;

  const MODULE_WEIGHTS = [
    { key: 'news',    label: '📰 오늘의 신문', weight: 3, targetCount: 6, subject: 'korean' },
    { key: 'math',    label: '🧮 사고력 수학', weight: 2, targetCount: 4, subject: 'math' },
    { key: 'history', label: '🏛️ 오늘의 역사', weight: 2, targetCount: 4, subject: 'history' },
    { key: 'hanja',   label: '🏮 신문 한자어', weight: 2, targetCount: 3, subject: 'hanja' },
    { key: 'world',   label: '🌍 세계 탐험',   weight: 2, targetCount: 3, subject: 'social' },
  ];

  // 50칸 = 10개씩 5개의 10단계 진화 도감 (1~10 불사조 · 11~20 우주 드래곤 · 21~30 대양 수호거북 · 31~40 세계수 정령 · 41~50 코스모스 메카)
  const STICKER_EVO_CHAPTERS = [
    {
      chapter: 1,
      rangeLabel: '1~10번',
      title: '🔥 불꽃 병아리 → 전설의 불사조',
      themeColor: 'amber',
      bgGrad: 'from-amber-100 via-orange-50 to-yellow-100',
      stages: [
        { step: 1,  name: '신비한 황금 달걀',     emoji: '🥚', desc: '금빛 무늬가 반짝이는 신비한 알이에요!' },
        { step: 2,  name: '톡톡 깨어나는 병아리', emoji: '🐣', desc: '껍질을 톡톡 깨고 얼굴을 내밀었어요!' },
        { step: 3,  name: '삐약삐약 노란 병아리', emoji: '🐥', desc: '포동포동 솜털이 보송보송한 아기 병아리!' },
        { step: 4,  name: '씩씩한 벼슬 꼬마닭',   emoji: '🐤', desc: '머리 위에 빨간 벼슬이 멋지게 돋았어요!' },
        { step: 5,  name: '날갯짓 청년 매',       emoji: '🐓', desc: '힘찬 날개와 꼬리 깃털이 자라났어요!' },
        { step: 6,  name: '창공의 바람 매',       emoji: '🦅', desc: '날카로운 눈빛으로 하늘을 가르는 매!' },
        { step: 7,  name: '황금 날개 독수리',     emoji: '🦅', desc: '눈부신 금빛 날개를 펼친 거대 독수리!' },
        { step: 8,  name: '불꽃 날개 파이어호크', emoji: '🔥', desc: '날개 끝에서 뜨거운 불꽃이 타올라요!' },
        { step: 9,  name: '태양의 신수 피닉스',   emoji: '🔥', desc: '태양처럼 빛나는 불꽃 오라를 둘렀어요!' },
        { step: 10, name: '전설의 불사조 왕',     emoji: '👑', desc: '10단계 최종 진화! 황금 왕관을 쓴 불사조 왕!' },
      ],
    },
    {
      chapter: 2,
      rangeLabel: '11~20번',
      title: '🐉 아기 도마뱀 → 은하수 드래곤',
      themeColor: 'emerald',
      bgGrad: 'from-emerald-100 via-teal-50 to-purple-100',
      stages: [
        { step: 1,  name: '용암 비늘 드래곤 알',  emoji: '🥚', desc: '붉고 초록빛 비늘 무늬가 빛나는 알이에요!' },
        { step: 2,  name: '알 깬 꼬마 도마뱀',    emoji: '🦎', desc: '알껍질을 모자처럼 쓴 귀여운 아기 도마뱀!' },
        { step: 3,  name: '불꽃 꼬리 도마뱀',     emoji: '🦎', desc: '꼬리 끝에 작은 불꽃이 타오르기 시작했어요!' },
        { step: 4,  name: '작은 뿔 아기 드래곤',  emoji: '🐲', desc: '머리에 귀여운 뿔과 작은 날개가 돋았어요!' },
        { step: 5,  name: '하늘 나는 와이번',     emoji: '🐲', desc: '날개를 펼쳐 구름 위를 날아오르는 용!' },
        { step: 6,  name: '강철 비늘 드래곤',     emoji: '🐉', desc: '단단한 갑옷 비늘을 두른 용맹한 드래곤!' },
        { step: 7,  name: '번개 갈기 드래곤',     emoji: '⚡', desc: '몸에서 짜릿한 번개 스파크가 튀어요!' },
        { step: 8,  name: '화염 제왕 드래곤',     emoji: '🔥', desc: '거대한 화염 브레스를 뿜는 제왕 드래곤!' },
        { step: 9,  name: '메가 골드 드래곤',     emoji: '✨', desc: '황금 날개 4장을 펼친 초진화 드래곤!' },
        { step: 10, name: '은하수 드래곤 킹',     emoji: '👑', desc: '20번 최종 진화! 별빛 왕관의 우주 드래곤!' },
      ],
    },
    {
      chapter: 3,
      rangeLabel: '21~30번',
      title: '🐢 물방울 거북 → 대양 수호신',
      themeColor: 'sky',
      bgGrad: 'from-sky-100 via-cyan-50 to-blue-100',
      stages: [
        { step: 1,  name: '진주 물방울 바다 알',  emoji: '🫧', desc: '투명한 물방울 속에서 빛나는 바다 알!' },
        { step: 2,  name: '알 깬 꼬마 거북이',    emoji: '🐢', desc: '작은 초록 등껍질을 멘 아기 거북이!' },
        { step: 3,  name: '물총 쏘는 아기 거북',  emoji: '💧', desc: '입에서 동글동글 물방울을 뿜어요!' },
        { step: 4,  name: '파도 서퍼 거북',       emoji: '🌊', desc: '시원한 파도를 타고 쌩쌩 달리는 거북!' },
        { step: 5,  name: '강철 등껍질 거북',     emoji: '🛡️', desc: '육각형 무늬가 새겨진 튼튼한 등껍질!' },
        { step: 6,  name: '쌍대포 거북 장군',     emoji: '💦', desc: '등껍질 양쪽에서 강력한 물대포 발사!' },
        { step: 7,  name: '산호초 수호거북',     emoji: '🪸', desc: '등 위에 무지개 산호와 진주가 자랐어요!' },
        { step: 8,  name: '해일 리바이어던',     emoji: '🐋', desc: '거대한 파도를 일으키는 바다의 수호룡!' },
        { step: 9,  name: '심해의 포세이돈',     emoji: '🔱', desc: '황금 삼지창 오라를 두른 대양의 신!' },
        { step: 10, name: '대양의 황제 거북왕',   emoji: '👑', desc: '30번 최종 진화! 다이아 왕관의 바다 왕!' },
      ],
    },
    {
      chapter: 4,
      rangeLabel: '31~40번',
      title: '🌱 새싹 요정 → 세계수 정령왕',
      themeColor: 'lime',
      bgGrad: 'from-lime-100 via-emerald-50 to-pink-100',
      stages: [
        { step: 1,  name: '반짝이는 숲의 씨앗',   emoji: '🌰', desc: '초록 생명의 빛이 잠든 신비한 씨앗!' },
        { step: 2,  name: '뾰족 싹튼 아기 새싹',  emoji: '🌱', desc: '씨앗을 뚫고 귀여운 두 잎이 솟았어요!' },
        { step: 3,  name: '잎사귀 망토 요정',     emoji: '🌿', desc: '초록 나뭇잎 망토를 두른 꼬마 요정!' },
        { step: 4,  name: '꽃봉오리 숲 요정',     emoji: '🌷', desc: '머리 위에 예쁜 분홍 꽃봉오리가 맺혔어요!' },
        { step: 5,  name: '해바라기 꽃 정령',     emoji: '🌻', desc: '활짝 핀 꽃잎 날개로 날아다니는 정령!' },
        { step: 6,  name: '고목나무 수호기사',    emoji: '🌳', desc: '단단한 나무 방패로 숲을 지키는 기사!' },
        { step: 7,  name: '에메랄드 사슴 정령',   emoji: '🦌', desc: '나뭇가지 뿔에 꽃이 핀 신비한 사슴!' },
        { step: 8,  name: '오로라 숲의 대현자',   emoji: '🍃', desc: '초록 바람과 반딧불이를 부르는 대정령!' },
        { step: 9,  name: '천년 세계수 수호신',   emoji: '✨', desc: '황금 잎사귀가 빛나는 거대한 숲의 신!' },
        { step: 10, name: '대자연의 황금 정령왕', emoji: '👑', desc: '40번 최종 진화! 꽃왕관의 대자연 정령왕!' },
      ],
    },
    {
      chapter: 5,
      rangeLabel: '41~50번',
      title: '🤖 미니 봇 → 코스모스 챔피언',
      themeColor: 'indigo',
      bgGrad: 'from-sky-100 via-indigo-50 to-amber-100',
      stages: [
        { step: 1,  name: '에너지 코어 캡슐',     emoji: '🔋', desc: '푸른 번개 에너지가 뛰는 로봇 코어!' },
        { step: 2,  name: '삐리삐리 미니 봇',     emoji: '🤖', desc: '안테나가 반짝이는 동글동글 아기 로봇!' },
        { step: 3,  name: '터보 바퀴 스카우트',   emoji: '⚙️', desc: '쌩쌩 달리는 탐험 바퀴를 장착했어요!' },
        { step: 4,  name: '로켓 부스터 봇',       emoji: '🚀', desc: '등에 미니 로켓을 달고 하늘로 점프!' },
        { step: 5,  name: '레이저 실드 워리어',   emoji: '🛡️', desc: '빛나는 에너지 방패와 빔을 장착했어요!' },
        { step: 6,  name: '초음속 제트 메카',     emoji: '✈️', desc: '제트 날개를 펼치고 마하 속도로 비행!' },
        { step: 7,  name: '타이탄 합체 거신',     emoji: '🦾', desc: '황금 장갑으로 합체한 거대 수호 로봇!' },
        { step: 8,  name: '번개 캐논 가디언',     emoji: '⚡', desc: '우주 번개 포를 쏘는 최강 수호신!' },
        { step: 9,  name: '스타라이트 우주 기사', emoji: '🌟', desc: '별빛 날개 6개를 펼친 은하수 기사!' },
        { step: 10, name: '전설의 코스모스 왕',   emoji: '👑', desc: '50칸 완전 정복! 황금 왕관의 우주 챔피언!' },
      ],
    },
  ];

  const CUTE_STICKERS = STICKER_EVO_CHAPTERS[0].stages.map((s) => s.emoji);
  let lastJustStampedNum = 0;

  function getStickerEvolutionInfo(num) {
    const n = Math.max(1, Math.min(MAX_STAMPS, Math.floor(Number(num) || 1)));
    const chapIdx = Math.floor((n - 1) / 10);
    const stepIdx = (n - 1) % 10;
    const chapterObj = STICKER_EVO_CHAPTERS[chapIdx] || STICKER_EVO_CHAPTERS[0];
    const stageObj = chapterObj.stages[stepIdx] || chapterObj.stages[0];
    return {
      num: n,
      chapter: chapterObj.chapter,
      chapterTitle: chapterObj.title,
      rangeLabel: chapterObj.rangeLabel,
      themeColor: chapterObj.themeColor,
      bgGrad: chapterObj.bgGrad,
      step: stageObj.step,
      name: stageObj.name,
      emoji: stageObj.emoji,
      desc: stageObj.desc,
      isFinal: stageObj.step === 10,
      allStages: chapterObj.stages,
    };
  }

  function injectStickerEvolutionCss() {
    if (document.getElementById('sticker-evo-stamp-css')) return;
    const style = document.createElement('style');
    style.id = 'sticker-evo-stamp-css';
    style.textContent = `
      @keyframes stickerStampThump {
        0% { transform: scale(2.1) rotate(-14deg); opacity: 0.2; filter: brightness(1.6); }
        55% { transform: scale(0.9) rotate(4deg); opacity: 1; filter: brightness(1.2); }
        80% { transform: scale(1.08) rotate(-2deg); }
        100% { transform: scale(1) rotate(0deg); filter: brightness(1); }
      }
      @keyframes stickerFloatGentle {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-2.5px); }
      }
      .sticker-just-stamped {
        animation: stickerStampThump 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      .sticker-evo-float {
        animation: stickerFloatGentle 2.4s ease-in-out infinite;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  // 1~10단계 진화 모습이 한눈에 보이는 커스텀 컬러 SVG 도장 아트워크
  function renderEvolutionStampSvg(num, sizeClass = 'w-9 h-9 sm:w-10 sm:h-10') {
    const info = getStickerEvolutionInfo(num);
    const step = info.step;
    const ch = info.chapter;

    const palettes = {
      1: { main: '#fbbf24', sub: '#f97316', dark: '#92400e', accent: '#ef4444', aura: '#fde047', eye: '#1e293b' }, // 불꽃 불사조
      2: { main: '#34d399', sub: '#059669', dark: '#064e3b', accent: '#f43f5e', aura: '#a78bfa', eye: '#1e293b' }, // 우주 드래곤
      3: { main: '#38bdf8', sub: '#0284c7', dark: '#0c4a6e', accent: '#2dd4bf', aura: '#7dd3fc', eye: '#0f172a' }, // 대양 거북
      4: { main: '#a3e635', sub: '#16a34a', dark: '#14532d', accent: '#f472b6', aura: '#bef264', eye: '#1e293b' }, // 세계수 정령
      5: { main: '#60a5fa', sub: '#4f46e5', dark: '#1e1b4b', accent: '#facc15', aura: '#93c5fd', eye: '#0f172a' }, // 코스모스 메카
    };
    const p = palettes[ch] || palettes[1];
    const uid = `st_${num}_${Math.random().toString(36).slice(2, 6)}`;

    // 공통 배경 오라 / 날개 / 왕관 레이어
    const auraLayer = step >= 7 ? `
      <circle cx="32" cy="34" r="${step === 10 ? 27 : 23}" fill="url(#aura_${uid})" opacity="${step === 10 ? '0.92' : '0.68'}" />
      ${step >= 9 ? `<circle cx="32" cy="34" r="26" fill="none" stroke="${p.aura}" stroke-width="1.8" stroke-dasharray="3 3" />` : ''}
    ` : '';

    const wingsLayer = step >= 5 ? `
      <path d="M18 35 Q${step >= 8 ? 2 : 6} ${step >= 8 ? 16 : 22} ${step >= 8 ? 10 : 14} 38 Q14 43 21 41 Z" fill="${p.sub}" stroke="${p.dark}" stroke-width="1.4" />
      <path d="M46 35 Q${step >= 8 ? 62 : 58} ${step >= 8 ? 16 : 22} ${step >= 8 ? 54 : 50} 38 Q50 43 43 41 Z" fill="${p.sub}" stroke="${p.dark}" stroke-width="1.4" />
      ${step >= 8 ? `
        <path d="M19 31 Q4 10 15 24 Z" fill="${p.accent}" />
        <path d="M45 31 Q60 10 49 24 Z" fill="${p.accent}" />
      ` : ''}
      ${step >= 9 ? `
        <path d="M20 42 Q6 46 13 52 Q18 49 22 45 Z" fill="${p.aura}" stroke="${p.dark}" stroke-width="1.1" />
        <path d="M44 42 Q58 46 51 52 Q46 49 42 45 Z" fill="${p.aura}" stroke="${p.dark}" stroke-width="1.1" />
      ` : ''}
    ` : '';

    const crownLayer = step === 10 ? `
      <polygon points="22,15 25,7 32,12 39,7 42,15" fill="#facc15" stroke="#92400e" stroke-width="1.5" stroke-linejoin="round" />
      <circle cx="25" cy="7" r="1.6" fill="#ef4444" />
      <circle cx="32" cy="11" r="1.8" fill="#38bdf8" />
      <circle cx="39" cy="7" r="1.6" fill="#ef4444" />
    ` : '';

    const sparklesLayer = step >= 7 ? `
      <polygon points="11,14 12.5,17 15.5,18.5 12.5,20 11,23 9.5,20 6.5,18.5 9.5,17" fill="#fef08a" />
      <polygon points="53,13 54.2,15.5 56.8,16.8 54.2,18 53,20.5 51.8,18 49.2,16.8 51.8,15.5" fill="#fef08a" />
    ` : '';

    let coreCreature = '';
    if (step === 1) {
      // 1단계: 신비한 알 / 씨앗 / 에너지 코어
      coreCreature = `
        <ellipse cx="32" cy="36" rx="15" ry="19" fill="url(#body_${uid})" stroke="${p.dark}" stroke-width="2" />
        <path d="M21 33 L27 37 L32 32 L37 37 L43 33" fill="none" stroke="${p.accent}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="27" cy="26" r="2.3" fill="#ffffff" opacity="0.75" />
        <circle cx="37" cy="43" r="2.6" fill="${p.sub}" opacity="0.55" />
        <polygon points="46,16 47.5,19 50.5,20.5 47.5,22 46,25 44.5,22 41.5,20.5 44.5,19" fill="#facc15" />
      `;
    } else if (step === 2) {
      // 2단계: 알 껍질을 깨고 얼굴 내민 아기 모습!
      coreCreature = `
        <circle cx="32" cy="31" r="13" fill="url(#body_${uid})" stroke="${p.dark}" stroke-width="1.8" />
        <circle cx="27.5" cy="29" r="2.1" fill="${p.eye}" />
        <circle cx="36.5" cy="29" r="2.1" fill="${p.eye}" />
        <circle cx="28.1" cy="28.3" r="0.7" fill="#ffffff" />
        <circle cx="37.1" cy="28.3" r="0.7" fill="#ffffff" />
        <ellipse cx="24.5" cy="32.5" rx="2.2" ry="1.3" fill="#fb7185" opacity="0.75" />
        <ellipse cx="39.5" cy="32.5" rx="2.2" ry="1.3" fill="#fb7185" opacity="0.75" />
        <polygon points="32,31 29.5,34.5 34.5,34.5" fill="${p.accent}" />
        <!-- 깨진 알껍질 하단 -->
        <path d="M17 37 L22 33 L27 38 L32 33 L37 38 L42 33 L47 37 Q46 53 32 53 Q18 53 17 37 Z" fill="#fffbeb" stroke="${p.dark}" stroke-width="1.8" stroke-linejoin="round" />
      `;
    } else if (step === 3) {
      // 3단계: 앙증맞은 아기 풀바디
      coreCreature = `
        <ellipse cx="32" cy="41" rx="12" ry="11" fill="url(#body_${uid})" stroke="${p.dark}" stroke-width="1.8" />
        <circle cx="32" cy="27" r="11" fill="url(#body_${uid})" stroke="${p.dark}" stroke-width="1.8" />
        <path d="M29 16 Q32 11 35 16" fill="none" stroke="${p.accent}" stroke-width="2.5" stroke-linecap="round" />
        <circle cx="28" cy="26" r="2" fill="${p.eye}" />
        <circle cx="36" cy="26" r="2" fill="${p.eye}" />
        <circle cx="28.6" cy="25.3" r="0.7" fill="#ffffff" />
        <circle cx="36.6" cy="25.3" r="0.7" fill="#ffffff" />
        <polygon points="32,28 29.5,31 34.5,31" fill="${p.accent}" />
        <path d="M25 51 L23 55 M39 51 L41 55" stroke="${p.sub}" stroke-width="2.5" stroke-linecap="round" />
      `;
    } else if (step === 4) {
      // 4단계: 벼슬/뿔/새싹/부스터 성장체
      coreCreature = `
        <ellipse cx="32" cy="41" rx="13.5" ry="12" fill="url(#body_${uid})" stroke="${p.dark}" stroke-width="1.8" />
        <circle cx="32" cy="26" r="11.5" fill="url(#body_${uid})" stroke="${p.dark}" stroke-width="1.8" />
        <polygon points="26,17 28,10 32,15 36,10 38,17" fill="${p.accent}" stroke="${p.dark}" stroke-width="1.2" />
        <circle cx="27.5" cy="25" r="2.2" fill="${p.eye}" />
        <circle cx="36.5" cy="25" r="2.2" fill="${p.eye}" />
        <polygon points="32,27 29,31 35,31" fill="${p.accent}" />
        <ellipse cx="32" cy="42" rx="7" ry="6" fill="#ffffff" opacity="0.45" />
      `;
    } else if (step <= 6) {
      // 5~6단계: 날개/무장 진화 전사
      coreCreature = `
        <ellipse cx="32" cy="40" rx="13" ry="13" fill="url(#body_${uid})" stroke="${p.dark}" stroke-width="1.8" />
        <circle cx="32" cy="25" r="11" fill="url(#body_${uid})" stroke="${p.dark}" stroke-width="1.8" />
        <polygon points="24,18 22,9 30,15 32,9 34,15 42,9 40,18" fill="${p.accent}" stroke="${p.dark}" stroke-width="1.3" />
        <path d="M25 24 L30 26 M39 24 L34 26" stroke="${p.eye}" stroke-width="2" stroke-linecap="round" />
        <circle cx="27.5" cy="26.5" r="1.9" fill="${p.eye}" />
        <circle cx="36.5" cy="26.5" r="1.9" fill="${p.eye}" />
        <polygon points="32,27.5 29,31.5 35,31.5" fill="#facc15" stroke="${p.dark}" stroke-width="1" />
        <path d="M26 39 L32 44 L38 39" fill="none" stroke="${p.aura}" stroke-width="2.2" stroke-linecap="round" />
      `;
    } else if (step <= 9) {
      // 7~9단계: 신수 / 초진화 수호자
      coreCreature = `
        <path d="M24 52 L20 58 L28 54 L32 59 L36 54 L44 58 L40 52 Z" fill="${p.accent}" />
        <ellipse cx="32" cy="40" rx="13.5" ry="13.5" fill="url(#body_${uid})" stroke="${p.dark}" stroke-width="1.9" />
        <circle cx="32" cy="25" r="11.2" fill="url(#body_${uid})" stroke="${p.dark}" stroke-width="1.9" />
        <polygon points="22,19 19,8 28,15 32,7 36,15 45,8 42,19" fill="${p.aura}" stroke="${p.dark}" stroke-width="1.4" />
        <circle cx="27.5" cy="25.5" r="2.2" fill="${step >= 8 ? '#fef08a' : p.eye}" stroke="${p.dark}" stroke-width="0.9" />
        <circle cx="36.5" cy="25.5" r="2.2" fill="${step >= 8 ? '#fef08a' : p.eye}" stroke="${p.dark}" stroke-width="0.9" />
        <polygon points="32,27 28.5,31.5 35.5,31.5" fill="${p.accent}" />
        <polygon points="32,35 28,40 32,45 36,40" fill="${p.aura}" stroke="${p.dark}" stroke-width="1.1" />
      `;
    } else {
      // 10단계: 최종 진화 왕 (👑)
      coreCreature = `
        <path d="M22 52 L17 59 L27 54 L32 60 L37 54 L47 59 L42 52 Z" fill="${p.accent}" stroke="${p.dark}" stroke-width="1.1" />
        <ellipse cx="32" cy="41" rx="14" ry="13.5" fill="url(#body_${uid})" stroke="${p.dark}" stroke-width="2" />
        <circle cx="32" cy="26" r="11.2" fill="url(#body_${uid})" stroke="${p.dark}" stroke-width="2" />
        <circle cx="27.5" cy="26" r="2.2" fill="#fef08a" stroke="${p.dark}" stroke-width="1" />
        <circle cx="36.5" cy="26" r="2.2" fill="#fef08a" stroke="${p.dark}" stroke-width="1" />
        <polygon points="32,27.5 28.5,32 35.5,32" fill="${p.accent}" />
        <polygon points="32,35 27,40.5 32,46 37,40.5" fill="#fef08a" stroke="${p.dark}" stroke-width="1.2" />
      `;
    }

    return `
      <svg viewBox="0 0 64 64" class="${sizeClass} shrink-0 drop-shadow-xs" aria-label="${escapeHtmlSafe(info.name)}">
        <defs>
          <radialGradient id="body_${uid}" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.65" />
            <stop offset="45%" stop-color="${p.main}" />
            <stop offset="100%" stop-color="${p.sub}" />
          </radialGradient>
          <radialGradient id="aura_${uid}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="${p.aura}" stop-opacity="0.95" />
            <stop offset="70%" stop-color="${p.main}" stop-opacity="0.35" />
            <stop offset="100%" stop-color="${p.sub}" stop-opacity="0" />
          </radialGradient>
        </defs>
        ${auraLayer}
        ${wingsLayer}
        ${coreCreature}
        ${crownLayer}
        ${sparklesLayer}
      </svg>
    `;
  }

  let boardHistoryTab = 'daily';
  const SEEN_GIFTS_STORAGE_KEY = 'seojin_seen_parent_gifts_v1';

  function ensureExamBoardState() {
    const defaultObj = {
      passScore: 80,
      passScoreUpdatedAt: 0,
      stamps: 0,
      stampsUpdatedAt: 0,
      lastStickerAction: '',
      stickerLogs: [],
      tickets: 0,
      ticketsUpdatedAt: 0,
      lastParentGift: null,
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
    const evo = getStickerEvolutionInfo(nextNum);
    const cleanComment = String(comment || '').trim() || (source === '시험 달성' ? `${ex.passScore}점 이상 시험 통과 칭찬!` : '오늘도 열심히 공부한 칭찬 스티커!');
    const nowTs = Date.now();

    ex.stamps = nextNum;
    ex.stampsUpdatedAt = nowTs;
    ex.lastStickerAction = 'add';
    lastJustStampedNum = nextNum;
    ex.stickerLogs = ex.stickerLogs.filter((item) => item.num !== nextNum);
    ex.stickerLogs.push({
      num: nextNum,
      icon: evo.emoji,
      evoName: evo.name,
      evoStep: evo.step,
      comment: cleanComment,
      source,
      date: getTodayStrSafe(),
      updatedAt: nowTs,
    });
    ex.stickerLogs.sort((a, b) => a.num - b.num);
    return true;
  }

  // 외부 모듈(예: 데일리 연속 달성 보상)에서 칭찬스티커를 여러 개 지급할 때 사용하는 공용 헬퍼
  window.grantPraiseStickers = function (count, comment, source = '칭찬 보너스') {
    const n = Math.max(0, Math.floor(Number(count) || 0));
    let added = 0;
    for (let i = 0; i < n; i++) {
      const suffix = n > 1 ? ` (${i + 1}/${n})` : '';
      if (addStickerEntry(`${comment || '칭찬 스티커!'}${suffix}`, source)) {
        added += 1;
      } else {
        break;
      }
    }
    if (added > 0 && typeof saveState === 'function') saveState();
    return added;
  };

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
    const evo = getStickerEvolutionInfo(num);
    const found = ex.stickerLogs.find((item) => item.num === num);
    if (found) {
      return {
        ...found,
        icon: evo.emoji,
        evoName: evo.name,
        evoStep: evo.step,
      };
    }
    if (ex.stamps >= num) {
      return {
        num,
        icon: evo.emoji,
        evoName: evo.name,
        evoStep: evo.step,
        comment: '칭찬 스티커 획득!',
        source: '칭찬 스티커',
        date: '',
      };
    }
    return null;
  }

  function requestAdminAuth({ title, subtitle, confirmLabel, onSuccess }) {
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

  function escapeHtmlSafe(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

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
            dailyTitle: mod.title || '',
            country: q.country || mod.country || '',
            mapQuery: q.mapQuery || mod.mapQuery || '',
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

    return {
      questions: typeof shuffle === 'function' ? shuffle(picked) : picked,
      matchedDates,
      buckets,
    };
  }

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

  window.openGiveStickerModal = function () {
    const ex = ensureExamBoardState();
    if (ex.stamps >= MAX_STAMPS) {
      if (typeof showToast === 'function') showToast('50칸 칭찬스티커 보드를 이미 가득 채웠어요!', 'amber');
      return;
    }
    const nextNum = ex.stamps + 1;
    const evo = getStickerEvolutionInfo(nextNum);
    const defaultIcon = evo.emoji;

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
          <div class="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold mb-2">
            ${escapeHtmlSafe(evo.chapterTitle)} · ${evo.step}단계 진화!
          </div>
          <div class="flex justify-center mb-1 sticker-evo-float">
            ${renderEvolutionStampSvg(nextNum, 'w-24 h-24')}
          </div>
          <div class="text-sm font-extrabold text-amber-700 mb-1">✨ ${escapeHtmlSafe(evo.name)}</div>
          <h3 class="text-2xl font-extrabold text-slate-800 mb-1">${nextNum}번째 칭찬스티커 붙여주기</h3>
          <p class="text-sm font-bold text-slate-500 mb-4">
            ${escapeHtmlSafe(evo.desc)} 어떤 칭찬으로 도장을 찍어줄까요?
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
    if (window.SeojinVault && typeof window.SeojinVault.pushNote === 'function') {
      const evoInfo = getStickerEvolutionInfo(ex.stamps);
      window.SeojinVault.pushNote({
        id: giftId,
        type: 'sticker',
        icon: latest ? latest.icon : evoInfo.emoji,
        title: `${ex.stamps}번째 칭찬스티커 [${evoInfo.step}단계 · ${evoInfo.name}] 도착!`,
        message: trimmed,
        from: '부모님 칭찬스티커',
        date: getTodayStrSafe(),
        at: nowTs,
      });
    }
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
    const evo = getStickerEvolutionInfo(targetNum);
    if (typeof openModal !== 'function') return;

    if (!filled) {
      openModal(`
        <div class="text-center py-2">
          <div class="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold mb-3">
            ${escapeHtmlSafe(evo.chapterTitle)} · ${evo.step}단계 진화 예정
          </div>
          <div class="mx-auto w-20 h-20 rounded-3xl bg-slate-100 border-2 border-dashed border-amber-400 flex flex-col items-center justify-center mb-3">
            <span class="text-3xl font-extrabold text-amber-600">${evo.step === 10 ? '👑' : '❓'}</span>
            <span class="text-[10px] font-extrabold text-slate-500 mt-0.5">${evo.step}단계</span>
          </div>
          <h3 class="text-xl font-extrabold text-slate-800 mb-2">${targetNum}번째 스티커 칸 (아직 잠겨 있어요!)</h3>
          <p class="text-sm font-bold text-slate-500 mb-5">
            ${evo.step === 10
              ? '이 칸에 도장을 찍으면 <b>10단계 최종 진화 왕(👑)</b>의 모습이 공개돼요!'
              : `이 칸에 도장을 찍으면 <b>${evo.step}단계 진화 모습</b>이 짜잔 하고 나타나요!`}
          </p>
          <button type="button" onclick="closeModal()" class="px-6 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-extrabold cursor-pointer">닫기</button>
        </div>
      `);
      return;
    }

    const editInpId = `edit-sticker-comment-${targetNum}-${Date.now()}`;
    openModal(`
      <div class="text-center">
        <div class="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold mb-2">
          ${escapeHtmlSafe(evo.chapterTitle)} · ${evo.step}단계 진화
        </div>
        <div class="flex justify-center mb-1 sticker-evo-float">
          ${renderEvolutionStampSvg(targetNum, 'w-24 h-24')}
        </div>
        <div class="text-base font-extrabold text-amber-700 mb-0.5">✨ ${escapeHtmlSafe(evo.name)}</div>
        <p class="text-xs font-bold text-slate-500 mb-2">${escapeHtmlSafe(evo.desc)}</p>
        <h3 class="text-xl font-extrabold text-slate-800 mb-1">${targetNum}번째 칭찬스티커</h3>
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
          const evoInfo = getStickerEvolutionInfo(targetNum);
          ex.stickerLogs.push({
            num: targetNum,
            icon: evoInfo.emoji,
            evoName: evoInfo.name,
            evoStep: evoInfo.step,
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

  function renderStickerBoardView(root) {
    injectStickerEvolutionCss();
    const ex = ensureExamBoardState();
    const stampPct = Math.min(100, Math.round((ex.stamps / MAX_STAMPS) * 100));
    const recentLogs = [...ex.stickerLogs].sort((a, b) => b.num - a.num);

    // 현재 도전 중인 10단계 진화 라인 계산
    const activeNum = Math.min(MAX_STAMPS, Math.max(1, ex.stamps + 1));
    const activeChapter = getStickerEvolutionInfo(activeNum);
    const curPartner = ex.stamps > 0 ? getStickerEvolutionInfo(ex.stamps) : null;
    const justStamped = lastJustStampedNum;
    lastJustStampedNum = 0;

    root.innerHTML = `
      <section class="space-y-6 max-w-4xl mx-auto">
        <div class="bg-white rounded-3xl border-2 border-amber-300 p-7 shadow-sm">
          <div class="flex items-start justify-between flex-wrap gap-3 mb-5">
            <div>
              <span class="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold mb-2">
                10개마다 1단계→10단계(👑) 진화! · 시험 통과(${ex.passScore}점↑) + 부모님 칭찬 보너스
              </span>
              <h2 class="text-3xl font-extrabold text-slate-800">🌟 50칸 진화 칭찬스티커 보드 (${ex.stamps} / ${MAX_STAMPS}개)</h2>
              <p class="text-sm font-bold text-slate-500 mt-1">
                도장을 찍을 때마다 알에서 아기 → 전사 → <b>10단계 전설의 왕(👑)</b>으로 멋지게 진화해요!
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

          <!-- 현재 진화 도감 10단계 미리보기 바 -->
          <div class="mb-5 p-4 rounded-2xl bg-gradient-to-r ${activeChapter.bgGrad} border-2 border-amber-300/90">
            <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="px-2.5 py-1 rounded-full bg-amber-500 text-white text-xs font-extrabold">
                  🧬 ${escapeHtmlSafe(activeChapter.rangeLabel)} 진화 도감
                </span>
                <span class="text-sm font-extrabold text-slate-800">${escapeHtmlSafe(activeChapter.chapterTitle)}</span>
              </div>
              <span class="text-xs font-extrabold text-amber-900">
                ${curPartner
                  ? `현재 파트너: <b>${escapeHtmlSafe(curPartner.name)}</b> (${curPartner.step}단계)`
                  : '첫 도장을 찍으면 1단계 알이 등장해요!'}
              </span>
            </div>

            <div class="grid grid-cols-5 sm:grid-cols-10 gap-1.5 text-center">
              ${activeChapter.allStages.map((st, idx) => {
                const slotNum = (activeChapter.chapter - 1) * 10 + (idx + 1);
                const unlocked = ex.stamps >= slotNum;
                const isNext = ex.stamps + 1 === slotNum;
                return `
                  <button type="button" onclick="openStickerDetailModal(${slotNum})"
                    title="${unlocked ? `${st.step}단계: ${escapeHtmlSafe(st.name)}` : `${st.step}단계 미공개`}"
                    class="p-1.5 rounded-xl border flex flex-col items-center justify-center transition cursor-pointer ${
                      unlocked
                        ? 'bg-white border-amber-400 shadow-xs hover:scale-105'
                        : isNext
                          ? 'bg-amber-200/70 border-dashed border-orange-500 animate-pulse'
                          : 'bg-white/60 border-dashed border-slate-300 opacity-75'
                    }">
                    ${unlocked
                      ? renderEvolutionStampSvg(slotNum, 'w-8 h-8')
                      : `<div class="w-8 h-8 flex items-center justify-center text-base font-extrabold ${isNext ? 'text-orange-600' : 'text-slate-400'}">${st.step === 10 ? '👑' : '❓'}</div>`}
                    <span class="text-[10px] font-extrabold mt-0.5 leading-tight truncate w-full ${unlocked ? 'text-slate-800' : 'text-slate-500'}">
                      ${unlocked ? `${st.step}단계` : (isNext ? '다음!' : `${st.step}단계`)}
                    </span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="mb-5">
            <div class="flex items-center justify-between text-xs font-extrabold text-amber-800 mb-1.5">
              <span>50칸 칭찬스티커 완성도</span>
              <span>${ex.stamps} / ${MAX_STAMPS}개 (${stampPct}%)</span>
            </div>
            <div class="w-full h-3 bg-amber-100 rounded-full overflow-hidden">
              <div class="h-full bg-gradient-to-r from-pink-400 via-amber-400 to-orange-500 rounded-full transition-all duration-300" style="width:${stampPct}%"></div>
            </div>
          </div>

          <div class="p-4 rounded-2xl bg-gradient-to-b from-amber-50/90 to-pink-50/50 border border-amber-200 mb-6">
            <div class="grid grid-cols-5 sm:grid-cols-10 gap-2 text-center">
              ${Array.from({ length: MAX_STAMPS }, (_, idx) => {
                const num = idx + 1;
                const filled = ex.stamps >= num;
                const isMilestone = num % 10 === 0;
                const log = getStickerLogByNum(num);
                const evo = getStickerEvolutionInfo(num);
                const isNewStamp = justStamped === num;
                return `
                  <button type="button" onclick="openStickerDetailModal(${num})"
                    title="${filled ? `#${num} [${evo.step}단계 ${escapeHtmlSafe(evo.name)}]: ${escapeHtmlSafe(log.comment)}` : `#${num} (${evo.step}단계 진화 칸)`}"
                    class="aspect-square rounded-2xl border-2 p-1 flex flex-col items-center justify-center transition cursor-pointer ${isNewStamp ? 'sticker-just-stamped' : ''} ${
                      filled
                        ? (isMilestone
                            ? 'bg-gradient-to-br from-pink-400 via-amber-300 to-yellow-200 border-pink-400 text-slate-900 shadow-md scale-105'
                            : 'bg-white border-amber-400 text-slate-800 shadow-sm hover:scale-105')
                        : (isMilestone
                            ? 'bg-amber-100/70 border-dashed border-amber-500 text-amber-700'
                            : 'bg-white/80 border-dashed border-amber-300 text-amber-400')
                    }">
                    ${filled
                      ? `${renderEvolutionStampSvg(num, 'w-8 h-8 sm:w-9 sm:h-9')}
                         <span class="text-[9px] font-extrabold mt-0.5 leading-none ${isMilestone ? 'text-slate-900' : 'text-amber-800'}">#${num}·${evo.step}단</span>`
                      : `<span class="text-sm font-extrabold leading-none">${num}</span>
                         <span class="text-[9px] font-extrabold mt-0.5 leading-none">${isMilestone ? '👑왕' : `${evo.step}단`}</span>`}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div>
            <h3 class="text-lg font-extrabold text-slate-800 mb-3">💬 칭찬스티커 진화 & 코멘트 기록 (${recentLogs.length}개)</h3>
            ${recentLogs.length === 0 ? `
              <div class="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-sm font-bold text-slate-400">
                아직 찍힌 칭찬스티커 코멘트가 없어요. 시험을 통과하거나 [칭찬스티커 찍어주기]로 첫 알을 부화시켜 보세요!
              </div>
            ` : `
              <div class="space-y-2 max-h-80 overflow-y-auto pr-1">
                ${recentLogs.map((item) => {
                  const evo = getStickerEvolutionInfo(item.num);
                  return `
                    <button type="button" onclick="openStickerDetailModal(${item.num})"
                      class="w-full text-left px-4 py-3 rounded-2xl bg-amber-50/60 hover:bg-amber-100/70 border border-amber-200 transition cursor-pointer flex items-center justify-between gap-3">
                      <div class="flex items-center gap-3 min-w-0">
                        ${renderEvolutionStampSvg(item.num, 'w-10 h-10')}
                        <div class="min-w-0">
                          <div class="text-xs font-extrabold text-amber-800 flex items-center gap-1.5 flex-wrap">
                            <span>#${item.num} · ${evo.step}단계 [${escapeHtmlSafe(evo.name)}]</span>
                            <span class="opacity-75">· ${escapeHtmlSafe(item.source || '칭찬')} ${item.date ? `(${escapeHtmlSafe(item.date)})` : ''}</span>
                          </div>
                          <div class="text-sm font-extrabold text-slate-800 truncate mt-0.5">${escapeHtmlSafe(item.comment)}</div>
                        </div>
                      </div>
                      <span class="text-xs font-extrabold text-amber-700 shrink-0">✏️ 수정/보기</span>
                    </button>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>
      </section>
    `;
  }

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
      const giftNum = Number(gift.num || ex.stamps || 1);
      const giftEvo = getStickerEvolutionInfo(giftNum);
      openModal(`
        <div class="text-center py-3">
          <div class="inline-block px-3.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold mb-2">
            💌 부모님으로부터 반짝이는 칭찬 도착! · ${giftEvo.step}단계 진화!
          </div>
          <div class="flex justify-center mb-1 animate-bounce">
            ${renderEvolutionStampSvg(giftNum, 'w-24 h-24')}
          </div>
          <div class="text-base font-extrabold text-amber-700 mb-1">✨ ${escapeHtmlSafe(giftEvo.name)}</div>
          <h3 class="text-2xl font-extrabold text-slate-800 mb-2">
            ${giftNum}번째 칭찬스티커를 받았어요!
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
