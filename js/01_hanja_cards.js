// 1~2. 한자 데이터 · 포켓몬 카드 풀
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    /*************************************************************************
     * 1. 대한검정회 5급 누적 250자 데이터베이스
     *    - 6급 이하 70자 (level: '6급이하')
     *    - 준5급 신출 30자 (level: '준5급')
     *    - 5급 신출 150자 (level: '5급')
     *    - 일반 연습은 준5급(30) + 5급(150) = 180자만 출제
     *************************************************************************/
    const RAW_HANJA_6 = [
      ['一','한','일',1,1],['二','두','이',0,0],['三','석','삼',0,0],['四','넉','사',0,2],['五','다섯','오',0,0],
      ['六','여섯','육',0,1],['七','일곱','칠',0,0],['八','여덟','팔',1,0],['九','아홉','구',0,1],['十','열','십',0,0],
      ['百','일백','백',0,1],['千','일천','천',0,1],['萬','일만','만',1,0],['日','날','일',1,1],['月','달','월',2,0],
      ['火','불','화',2,0],['水','물','수',2,2],['木','나무','목',1,1],['金','쇠','금',0,0],['土','흙','토',0,1],
      ['山','뫼','산',1,0],['川','내','천',0,0],['人','사람','인',2,0],['大','큰','대',0,1],['中','가운데','중',3,1],
      ['小','작을','소',0,0],['上','위','상',1,1],['下','아래','하',0,0],['左','왼','좌',0,2],['右','오른','우',0,1],
      ['東','동녘','동',0,1],['西','서녘','서',0,1],['南','남녘','남',1,0],['北','북녘','북',0,0],['父','아비','부',0,0],
      ['母','어미','모',0,0],['兄','형','형',0,1],['弟','아우','제',1,0],['男','사내','남',0,1],['女','계집','여',0,0],
      ['子','아들','자',0,0],['王','임금','왕',0,0],['國','나라','국',0,2],['韓','나라','한',0,0],['民','백성','민',1,0],
      ['年','해','년',1,0],['春','봄','춘',0,1],['夏','여름','하',0,0],['秋','가을','추',1,1],['冬','겨울','동',1,0],
      ['天','하늘','천',0,0],['地','땅','지',0,1],['白','흰','백',0,0],['靑','푸를','청',1,2],['紅','붉을','홍',0,0],
      ['門','문','문',1,0],['口','입','구',2,0],['目','눈','목',1,0],['耳','귀','이',0,1],['手','손','수',1,1],
      ['足','발','족',1,1],['力','힘','력',0,2],['生','날','생',2,0],['先','먼저','선',0,2],['校','학교','교',1,2],
      ['學','배울','학',1,2],['敎','가르칠','교',0,1],['室','집','실',1,1],['家','집','가',1,2],['名','이름','명',1,2]
    ];

    const RAW_HANJA_J5 = [
      ['歌','노래','가',1,1],['開','열','개',1,2],['共','함께','공',2,1],['工','장인','공',1,1],['區','지경','구',1,0],
      ['近','가까울','근',1,1],['氣','기운','기',1,0],['內','안','내',1,1],['農','농사','농',1,2],['答','대답할','답',2,0],
      ['當','마땅','당',1,1],['對','대할','대',0,1],['代','대신','대',1,1],['頭','머리','두',1,1],['等','무리','등',1,0],
      ['樂','즐거울','락',2,1],['理','다스릴','리',1,1],['里','마을','리',1,1],['末','끝','말',1,1],['每','매양','매',1,1],
      ['面','낯','면',1,1],['毛','털','모',1,1],['無','없을','무',1,0],['文','글월','문',3,0],['聞','들을','문',1,2],
      ['物','물건','물',1,0],['米','쌀','미',1,2],['半','반','반',1,1],['方','모','방',0,1],['番','차례','번',1,0]
    ];

    const RAW_HANJA_5 = [
      ['部','떼','부',0,1],['分','나눌','분',0,1],['社','모일','사',1,2],['死','죽을','사',2,1],['書','글','서',2,1],
      ['夕','저녁','석',1,1],['線','줄','선',1,0],['雪','눈','설',1,0],['成','이룰','성',0,2],['世','인간','세',1,1],
      ['所','바','소',1,1],['首','머리','수',0,2],['市','저자','시',1,0],['時','때','시',2,1],['詩','시','시',1,1],
      ['食','밥','식',1,0],['植','심을','식',1,2],['身','몸','신',2,2],['新','새','신',2,1],['信','믿을','신',0,1],
      ['心','마음','심',1,1],['安','편안할','안',1,2],['央','가운데','앙',1,1],['夜','밤','야',1,1],['弱','약할','약',1,1],
      ['語','말씀','어',1,1],['魚','물고기','어',1,1],['言','말씀','언',1,0],['業','업','업',1,0],['英','꽃부리','영',2,1],
      ['用','쓸','용',1,2],['友','벗','우',1,2],['牛','소','우',1,1],['雲','구름','운',1,0],['遠','멀','원',0,1],
      ['元','으뜸','원',1,0],['位','자리','위',0,1],['意','뜻','의',1,1],['衣','옷','의',1,0],['利','이로울','리',0,1],
      ['作','지을','작',2,2],['長','긴','장',2,0],['場','마당','장',1,1],['才','재주','재',1,0],['前','앞','전',1,1],
      ['電','번개','전',1,0],['正','바를','정',2,1],['朝','아침','조',1,0],['祖','할아비','조',0,1],['竹','대','죽',1,1],
      ['重','무거울','중',1,1],['直','곧을','직',1,2],['草','풀','초',1,0],['出','날','출',1,1],['親','친할','친',1,1],
      ['太','클','태',1,0],['便','편할','편',0,2],['漢','한수','한',1,0],['合','합할','합',2,1],['海','바다','해',1,0],
      ['行','다닐','행',1,1],['向','향할','향',1,0],['血','피','혈',1,1],['形','모양','형',1,2],['和','화할','화',1,1],
      ['花','꽃','화',2,0],['活','살','활',1,1],['後','뒤','후',0,2],['休','쉴','휴',1,1],['肉','고기','육',0,2],
      ['巾','수건','건',1,1],['洞','고을','동',2,1],['同','한가지','동',1,1],['問','물을','문',1,1],['計','셀','계',1,1],
      ['功','공','공',1,1],['空','빌','공',1,1],['軍','군사','군',1,0],['京','서울','경',1,0],['高','높을','고',1,1],
      ['强','강할','강',1,0],['步','걸음','보',1,0],['登','오를','등',1,0],['讀','읽을','독',1,0],['示','보일','시',1,0],
      ['字','글자','자',1,0],['班','나눌','반',1,0],['放','놓을','방',1,1],['見','볼','견',1,0],['犬','개','견',0,1],
      ['士','선비','사',0,1],['玉','구슬','옥',0,2],['銀','은','은',0,1],['林','수풀','림',0,1],['入','들','입',0,2],
      ['自','스스로','자',0,1],['色','빛','색',2,1],['外','바깥','외',0,1],['交','사귈','교',0,1],['間','사이','간',0,1],
      ['己','몸','기',1,0],['記','기록할','기',0,0],['期','기약할','기',0,0],['古','옛','고',0,0],['苦','쓸','고',0,0],
      ['光','빛','광',0,0],['廣','넓을','광',0,0],['球','공','구',0,0],['貴','귀할','귀',0,0],['根','뿌리','근',0,0],
      ['急','급할','급',0,0],['級','등급','급',0,0],['多','많을','다',0,0],['短','짧을','단',0,0],['道','길','도',0,1],
      ['動','움직일','동',0,0],['溫','따뜻할','온',0,0],['明','밝을','명',0,2],['美','아름다울','미',0,0],['發','필','발',0,0],
      ['病','병','병',0,0],['服','옷','복',0,0],['福','복','복',0,0],['不','아닐','불',0,0],['事','일','사',0,1],
      ['使','부릴','사',0,0],['思','생각할','사',0,0],['算','셈','산',0,0],['商','장사','상',0,0],['相','서로','상',0,0],
      ['省','살필','성',0,0],['性','성품','성',0,1],['姓','성','성',0,1],['速','빠를','속',0,0],['送','보낼','송',0,0],
      ['數','셀','수',0,0],['樹','나무','수',0,0],['勝','이길','승',0,0],['始','비로소','시',0,0],['神','귀신','신',0,1],
      ['實','열매','실',0,0],['失','잃을','실',0,0],['愛','사랑','애',0,0],['野','들','야',0,0],['藥','약','약',0,0],
      ['陽','볕','양',0,0],['養','기를','양',0,0],['然','그럴','연',0,0],['熱','더울','열',0,0],['有','있을','유',1,0]
    ];

    const HANJA_250 = [
      ...RAW_HANJA_6.map(([char, hun, eum, c112, c113]) => ({ char, hun, eum, huneum: `${hun} ${eum}`, level: '6급이하', c112, c113, examCount: c112 + c113 })),
      ...RAW_HANJA_J5.map(([char, hun, eum, c112, c113]) => ({ char, hun, eum, huneum: `${hun} ${eum}`, level: '준5급', c112, c113, examCount: c112 + c113 })),
      ...RAW_HANJA_5.map(([char, hun, eum, c112, c113]) => ({ char, hun, eum, huneum: `${hun} ${eum}`, level: '5급', c112, c113, examCount: c112 + c113 })),
    ];
    const HANJA_180 = HANJA_250.filter(h => h.level === '준5급' || h.level === '5급');
    const HANJA_MAP = Object.fromEntries(HANJA_250.map(h => [h.char, h]));

    // 180자 신출 전용 어휘 & 문장 & 짧은 글 & 틀린 표현 풀
    // [분리됨] VOCAB_180 → content/hanja_vocab.js

    // [분리됨] SHORT_READINGS_180 → content/hanja_vocab.js

    /*************************************************************************
     * 2. 포켓몬 카드 풀 (window.POKEMON_CARD_POOL 우선 연동 + 내장 151 폴백)
     *    - 1·2번째 카드 (일반): C 35 / U 25 / R 17 / RR 10 / AR 7 / SR 4 / SAR 2
     *    - 3번째 카드 (R 이상 확정): R 45 / RR 27 / AR 15 / SR 9 / SAR 4
     *************************************************************************/
    const TCG_URL = (setId, num) => `https://images.pokemontcg.io/${setId}/${num}_hires.png`;
    const TIERS = ['C', 'U', 'R', 'RR', 'AR', 'SR', 'SAR', 'UR'];
    const TIER_RANK = { UR: 8, SAR: 7, SR: 6, AR: 5, RR: 4, R: 3, U: 2, C: 1 };

    // 1·2번째 슬롯 일반 확률 (합계 100%)
    const NORMAL_PROBABILITY_TABLE = [
      { tier: 'C',   weight: 34.5 },
      { tier: 'U',   weight: 25.0 },
      { tier: 'R',   weight: 17.0 },
      { tier: 'RR',  weight: 10.0 },
      { tier: 'AR',  weight: 7.0  },
      { tier: 'SR',  weight: 4.0  },
      { tier: 'SAR', weight: 2.0  },
      { tier: 'UR',  weight: 0.5  },
    ];

    // 3번째 슬롯 R 이상 확정 확률 (합계 100%)
    const GUARANTEED_R_PROBABILITY_TABLE = [
      { tier: 'R',   weight: 44.0 },
      { tier: 'RR',  weight: 27.0 },
      { tier: 'AR',  weight: 15.0 },
      { tier: 'SR',  weight: 9.0  },
      { tier: 'SAR', weight: 4.0  },
      { tier: 'UR',  weight: 1.0  },
    ];

    const RARITY_INFO = {
      C:   { name: 'C',   label: '커먼',        normalRate: 34.5, rPlusRate: 0,  badge: 'bg-slate-200 text-slate-700',                                                              desc: '기본 3D 뒤집기' },
      U:   { name: 'U',   label: '언커먼',      normalRate: 25.0, rPlusRate: 0,  badge: 'bg-emerald-100 text-emerald-700',                                                          desc: '기본 3D 뒤집기' },
      R:   { name: 'R',   label: '레어',        normalRate: 17.0, rPlusRate: 44, badge: 'bg-sky-100 text-sky-700',                                                                  desc: '하늘빛 테두리 강조' },
      RR:  { name: 'RR',  label: '더블레어 ex', normalRate: 10.0, rPlusRate: 27, badge: 'bg-indigo-100 text-indigo-700',                                                            desc: '보랏빛 오라 강조' },
      AR:  { name: 'AR',  label: '아트레어',    normalRate: 7.0,  rPlusRate: 15, badge: 'bg-cyan-500 text-white',                                                                   desc: '🌌 오로라 흐름 연출' },
      SR:  { name: 'SR',  label: '슈퍼레어',    normalRate: 4.0,  rPlusRate: 9,  badge: 'bg-amber-500 text-white',                                                                  desc: '✨ 금빛 광선 연출' },
      SAR: { name: 'SAR', label: '스페셜아트',  normalRate: 2.0,  rPlusRate: 4,  badge: 'bg-gradient-to-r from-pink-500 to-purple-600 text-white',                                  desc: '🌈 무지개 홀로그램 + 별빛' },
      UR:  { name: 'UR',  label: '울트라레어',  normalRate: 0.5,  rPlusRate: 1,  badge: 'bg-gradient-to-r from-amber-500 via-pink-500 to-purple-600 text-white ring-2 ring-amber-300', desc: '👑 최상위 초신성 골드·별빛' },
    };

    // pokemon_cards.js가 없는 환경에서도 바로 실행되도록 포켓몬 카드 151 전체 191종 내장 폴백 풀 제공
    const KANTO_151_NAMES = [
      '이상해씨','이상해풀','이상해꽃 ex','파이리','리자드','리자몽 ex','꼬부기','어니부기','거북왕 ex','캐터피',
      '단데기','버터플','뿔충이','딱충이','독침붕','구구','피죤','피죤투','꼬렛','레트라',
      '깨비참','깨비드릴조','아보','아보크 ex','피카츄','라이츄','모래두지','고지','니드런♀','니드리나',
      '니드퀸','니드런♂','니드리노','니드킹','삐삐','픽시','식스테일','나인테일 ex','푸린','푸크린 ex',
      '주뱃','골뱃','뚜벅쵸','냄새꼬','라플레시아','파라스','파라섹트','콘팡','도나리','디그다',
      '닥트리오','나옹','페르시온','고라파덕','골덕','망키','성원숭','가디','윈디','발챙이',
      '슈륙챙이','강챙이','캐이시','윤겔라','후딘 ex','알통몬','근육몬','괴력몬','모다피','우츠동',
      '우츠보트','왕눈해','독파리','꼬마돌','데구리','딱구리 ex','포니타','날쌩마','야돈','야도란',
      '코일','레어코일','파오리','두두','두트리오','쥬쥬','쥬레곤','질퍽이','질뻐기','셀러',
      '파르셀','고오스','고우스트','팬텀','롱스톤','슬리프','슬리퍼','크랩','킹크랩','찌리리공',
      '붐볼','아라리','나시','탕구리','텅구리','시라소몬','홍수몬','내루미','또가스','또도가스',
      '뿔카노','코뿌리','럭키','덩쿠리','캥카 ex','쏘드라','시드라','콘치','왕콘치','별가사리',
      '아쿠스타','마임맨','스라크','루주라 ex','에레브','마그마','쁘사이저','켄타로스','잉어킹','갸라도스',
      '라프라스','메타몽','이브이','샤미드','쥬피썬더','부스터','폴리곤','암나이트','암스타','투구',
      '투구푸스','프테라','잠만보','프리저','썬더 ex','파이어','미뇽','신뇽','망나뇽','뮤츠','뮤 ex'
    ];
    const RR_NUMS = new Set([3,6,9,24,38,40,65,76,115,124,145,151]);
    const R_NUMS  = new Set([15,26,31,34,45,59,62,68,89,94,101,105,110,121,122,130,132,134,135,136,139,141,142,144,146,149,150]);
    const U_NUMS  = new Set([2,5,8,11,12,14,17,18,20,22,28,30,33,36,42,44,47,49,51,53,55,57,61,64,67,70,71,73,75,78,80,82,83,85,87,91,93,95,97,99,103,106,107,112,113,131,143]);

    const SPECIAL_151_CARDS = [
      [166,'이상해씨 AR','AR'],[167,'이상해풀 AR','AR'],[168,'파이리 AR','AR'],[169,'리자드 AR','AR'],
      [170,'꼬부기 AR','AR'],[171,'어니부기 AR','AR'],[172,'캐터피 AR','AR'],[173,'피카츄 AR','AR'],
      [174,'니드킹 AR','AR'],[175,'고라파덕 AR','AR'],[176,'슈륙챙이 AR','AR'],[177,'근육몬 AR','AR'],
      [178,'덩쿠리 AR','AR'],[179,'마임맨 AR','AR'],[180,'암나이트 AR','AR'],[181,'신뇽 AR','AR'],
      [182,'이상해꽃 ex SR','SR'],[183,'리자몽 ex SR','SR'],[184,'거북왕 ex SR','SR'],[185,'아보크 ex SR','SR'],
      [186,'나인테일 ex SR','SR'],[187,'푸크린 ex SR','SR'],[188,'후딘 ex SR','SR'],[189,'딱구리 ex SR','SR'],
      [190,'캥카 ex SR','SR'],[191,'루주라 ex SR','SR'],[192,'썬더 ex SR','SR'],[193,'뮤 ex SR','SR'],
      [194,'이수재의 전송 SR','SR'],[195,'데이지의 도움 SR','SR'],[196,'민화의 초대 SR','SR'],[197,'비주기의 카리스마 SR','SR'],
      [198,'이상해꽃 ex SAR','SAR'],[199,'리자몽 ex SAR','SAR'],[200,'거북왕 ex SAR','SAR'],[201,'후딘 ex SAR','SAR'],
      [202,'썬더 ex SAR','SAR'],[203,'민화의 초대 SAR','SAR'],[204,'비주기의 카리스마 SAR','SAR'],[205,'뮤 ex 골드 UR','SAR'],
    ];

    function buildFallbackCardPool() {
      const pool = { C: [], U: [], R: [], RR: [], AR: [], SR: [], SAR: [], UR: [] };
      KANTO_151_NAMES.forEach((name, idx) => {
        const num = idx + 1;
        const tier = RR_NUMS.has(num) ? 'RR' : R_NUMS.has(num) ? 'R' : U_NUMS.has(num) ? 'U' : 'C';
        pool[tier].push({
          id: `sv3pt5_${num}`,
          name,
          tier,
          image: TCG_URL('sv3pt5', num),
          setName: `포켓몬 카드 151 #${String(num).padStart(3, '0')}`,
        });
      });
      SPECIAL_151_CARDS.forEach(([num, name, tier]) => {
        pool[tier].push({
          id: `sv3pt5_${num}`,
          name,
          tier,
          image: TCG_URL('sv3pt5', num),
          setName: `포켓몬 카드 151 #${num}`,
        });
      });
      return pool;
    }

    function mapToValidTier(rawTier) {
      const t = String(rawTier || 'C').trim().toUpperCase();
      if (TIERS.includes(t)) return t;
      if (t === 'UR' || t === 'MUR' || t === 'MHR' || t.includes('HYPER') || t.includes('GOLD') || t.includes('THREE STAR')) return 'UR';
      if (t.includes('SAR') || t.includes('SIR') || t.includes('SPECIAL') || t.includes('SECRET') || t.includes('RAINBOW')) return 'SAR';
      if (t.includes('SR') || t.includes('ULTRA') || t.includes('FULL')) return 'SR';
      if (t.includes('AR') || t.includes('ILLUSTRATION') || t.includes('CHR') || t.includes('CSR')) return 'AR';
      if (t.includes('RR') || t.includes('DOUBLE') || t.includes('EX') || t.includes('VMAX') || t.includes('VSTAR') || t.includes('GX')) return 'RR';
      if (t.includes('R') || t.includes('RARE') || t.includes('HOLO')) return 'R';
      if (t.includes('U') || t.includes('UNCOMMON')) return 'U';
      return 'C';
    }

    function normalizeCardPool(rawPool) {
      const normalized = { C: [], U: [], R: [], RR: [], AR: [], SR: [], SAR: [], UR: [] };
      if (!rawPool || typeof rawPool !== 'object') return normalized;

      const pushCard = (item, fallbackTier, idx) => {
        if (!item || typeof item !== 'object') return;
        const image = item.image || item.img || item.imageUrl || (item.images && (item.images.large || item.images.small)) || '';
        if (!image) return;
        const tier = mapToValidTier(item.tier || item.rarity || fallbackTier);
        normalized[tier].push({
          id: item.id || `${tier}_${item.name || idx}_${normalized[tier].length}`,
          name: item.name || '포켓몬 카드',
          tier,
          setName: item.setName || (item.set && item.set.name) || '',
          image,
        });
      };

      // 1) 배열 형태(18,000장 전체 평면 배열)도 모두 수용
      if (Array.isArray(rawPool)) {
        for (let i = 0; i < rawPool.length; i++) {
          pushCard(rawPool[i], rawPool[i]?.tier || 'C', i);
        }
        return normalized;
      }

      // 2) 객체 형태({ C: [...], U: [...], ... })의 모든 키를 누락 없이 전부 수용
      for (const [key, list] of Object.entries(rawPool)) {
        if (!Array.isArray(list)) continue;
        const keyTier = mapToValidTier(key);
        for (let i = 0; i < list.length; i++) {
          pushCard(list[i], keyTier, i);
        }
      }
      return normalized;
    }

    let cardPool = {};
    let usingExternalJsPool = false;

    function getTotalPoolKinds() {
      return TIERS.reduce((sum, t) => sum + (Array.isArray(cardPool[t]) ? cardPool[t].length : 0), 0);
    }

    let loadingCardPool = false;
    let cardPoolReady = false;
    function loadCardPoolForTab(root) {
      root.textContent = '카드 목록을 불러오는 중이에요…';
      if (loadingCardPool) return;
      loadingCardPool = true;
      const script = document.createElement('script');
      script.src = './pokemon_cards.js';
      script.onload = script.onerror = () => {
        initCardPool();
        cardPoolReady = true;
        loadingCardPool = false;
        renderStage();
      };
      document.head.appendChild(script);
    }

    function initCardPool() {
      // window.POKEMON_CARD_POOL 뿐만 아니라 const/let POKEMON_CARD_POOL 선언까지 모두 감지
      const externalRaw = (typeof POKEMON_CARD_POOL !== 'undefined' && POKEMON_CARD_POOL)
        ? POKEMON_CARD_POOL
        : window.POKEMON_CARD_POOL;

      if (externalRaw && typeof externalRaw === 'object') {
        const parsed = normalizeCardPool(externalRaw);
        const total = TIERS.reduce((sum, t) => sum + parsed[t].length, 0);
        if (total > 0) {
          cardPool = parsed;
          usingExternalJsPool = true;
          return;
        }
      }
      cardPool = buildFallbackCardPool();
      usingExternalJsPool = false;
    }

    // 미리보기 환경이나 다른 폴더에서도 18,000종 pokemon_cards.js / .json을 바로 불러올 수 있는 수동 로더
    function loadCustomCardPoolFile(event) {
      const file = event.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = String(reader.result || '').trim();
          let rawData = null;

          if (file.name.toLowerCase().endsWith('.json')) {
            rawData = JSON.parse(text);
          } else {
            // pokemon_cards.js 실행하여 window.POKEMON_CARD_POOL 또는 POKEMON_CARD_POOL 추출
            const runner = new Function(`
              var window = {};
              ${text};
              return window.POKEMON_CARD_POOL || (typeof POKEMON_CARD_POOL !== 'undefined' ? POKEMON_CARD_POOL : null);
            `);
            rawData = runner();
          }

          const parsed = normalizeCardPool(rawData);
          const total = TIERS.reduce((sum, t) => sum + parsed[t].length, 0);
          if (total === 0) throw new Error('카드 데이터가 비어 있습니다.');

          cardPool = parsed;
          usingExternalJsPool = true;
          showToast(`✅ ${file.name}에서 총 ${total.toLocaleString()}종 카드를 모두 불러왔어요!`, 'green');
          renderStage();
        } catch (err) {
          console.error(err);
          showToast('카드 파일을 읽지 못했어요. window.POKEMON_CARD_POOL 형식을 확인해 주세요.', 'rose');
        }
      };
      reader.readAsText(file, 'UTF-8');
    }

