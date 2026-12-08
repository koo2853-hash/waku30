// ============================================================================
// POCKET STRIDE 30 — "WAKU-BALL (와꾸볼)" Minimal Ball -> Routine Personality Engine
// ============================================================================
// Includes Canvas roundRect polyfill, 12-stage growth, 10 Tamagotchi shells,
// ALL 6 two-axis routine mixes (14 collectable archetypes), and thumbnail cache.

(function (global) {
  'use strict';

  // Polyfill CanvasRenderingContext2D.prototype.roundRect for older Safari / WebViews
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radii) {
      let r = typeof radii === 'number' ? radii : (Array.isArray(radii) ? radii[0] : 0);
      if (w < 2 * r) r = w / 2;
      if (h < 2 * r) r = h / 2;
      if (r < 0) r = 0;
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      this.closePath();
      return this;
    };
  }

  // ============================================================================
  // 12-STAGE GROWTH SYSTEM (성장도 12단계: Lv.01 ~ Lv.12)
  // ============================================================================
  const GROWTH_STAGES = [
    { lv: 1,  xp: 0,   title: '말랑 블랭크 볼',    sub: '아무 색도 없는 순수 원형 볼',        scale: 0.72, unlock: '기본 표정' },
    { lv: 2,  xp: 15,  title: '꼬물 호기심 볼',    sub: '루틴의 기운을 느끼고 통통 튀기 시작',  scale: 0.78, unlock: '볼터치 발현' },
    { lv: 3,  xp: 35,  title: '새싹 개성 볼',      sub: '첫 번째 루틴 색감이 몸에 물들기 시작', scale: 0.84, unlock: '색감 & 1차 머리장식' },
    { lv: 4,  xp: 60,  title: '쪼꼬미 팔다리 볼',  sub: '귀여운 팔과 발이 뿅! 돋아남',          scale: 0.89, unlock: '팔·발 탄생' },
    { lv: 5,  xp: 90,  title: '루틴 입문 볼',      sub: '주력 루틴의 얼굴 개성(안경/눈썹) 발현', scale: 0.94, unlock: '눈매·안경 변이' },
    { lv: 6,  xp: 125, title: '소품 장착 볼',      sub: '루틴 전용 아이템(덤벨/책/티컵)을 쥠',  scale: 0.98, unlock: '손 소품 장착' },
    { lv: 7,  xp: 165, title: '복합 개성 볼',      sub: '2가지 루틴이 섞여 나만의 캐릭터 완성', scale: 1.02, unlock: '서브 루틴 믹스' },
    { lv: 8,  xp: 210, title: '오라 각성 볼',      sub: '몸 주변에 반짝이는 개성 오라 생성',    scale: 1.05, unlock: '개성 오라 발현' },
    { lv: 9,  xp: 260, title: '마스터 루틴 볼',    sub: '주력 루틴 마스터리 + 특별 장식 진화',  scale: 1.08, unlock: '마스터 장식' },
    { lv: 10, xp: 320, title: '프로 스트라이더 볼', sub: '30일 중반 돌파! 둥실둥실 부유 연출',  scale: 1.11, unlock: '부유 & 반짝이' },
    { lv: 11, xp: 390, title: '레전드 갓생 볼',    sub: '왕관/날개 등 최상위 상징 해금',        scale: 1.14, unlock: '왕관/날개 각성' },
    { lv: 12, xp: 470, title: '초월 오메가 볼',    sub: '모든 루틴 개성이 완성된 궁극의 볼!',   scale: 1.18, unlock: '무지개 초월 오라' },
  ];

  // ============================================================================
  // 10 TAMAGOTCHI SHELL DESIGNS (#01 ~ #10)
  // ============================================================================
  const SHELLS = {
    clear_pink: {
      id: 'clear_pink', num: '#01', name: '클리어 핑크 젤리', rarity: 'N', price: 0,
      cssClass: 'shell-clear-pink', swatch: 'linear-gradient(135deg,#ff9ed2,#ff5fa8)',
      cardColor1: '#FF9ED2', cardColor2: '#FF63AA', bezel: '#FFF0F7', wings: null,
    },
    clear_mint: {
      id: 'clear_mint', num: '#02', name: '클리어 민트 소다', rarity: 'N', price: 0,
      cssClass: 'shell-clear-mint', swatch: 'linear-gradient(135deg,#8bf5d6,#34c9b2)',
      cardColor1: '#8BF5D6', cardColor2: '#35C9B2', bezel: '#ECFFF9', wings: null,
    },
    cream_decoden: {
      id: 'cream_decoden', num: '#03', name: '레트로 크림 데코덴', rarity: 'R', price: 50,
      cssClass: 'shell-cream-decoden', swatch: 'linear-gradient(135deg,#fff8e7,#f2d7b6)',
      cardColor1: '#FFF5E1', cardColor2: '#E8CBA5', bezel: '#FFFDF7', wings: null,
    },
    sakura_glitter: {
      id: 'sakura_glitter', num: '#04', name: '벚꽃 글리터 젤리', rarity: 'R', price: 65,
      cssClass: 'shell-sakura-glitter', swatch: 'linear-gradient(135deg,#ff9ec0,#d94682)',
      cardColor1: '#FF9EC0', cardColor2: '#D94682', bezel: '#FFEBF2', wings: null,
    },
    angel_wing: {
      id: 'angel_wing', num: '#05', name: '천사 날개 파스텔', rarity: 'SR', price: 95,
      cssClass: 'shell-angel-wing', swatch: 'linear-gradient(135deg,#ffffff,#bfe6ff)',
      cardColor1: '#F5FBFF', cardColor2: '#A8DCFF', bezel: '#FFFFFF', wings: 'angel',
    },
    aurora_holo: {
      id: 'aurora_holo', num: '#06', name: '오로라 홀로그램', rarity: 'SSR', price: 0, gachaOnly: true,
      cssClass: 'shell-aurora-holo', swatch: 'linear-gradient(135deg,#ff9ce3,#9be7ff,#baffc9,#ffe89c)',
      cardColor1: '#A8EDFF', cardColor2: '#F6A8FF', bezel: '#FFFFFF', wings: null,
    },
    cyber_black: {
      id: 'cyber_black', num: '#07', name: '사이버 투명 블랙', rarity: 'SR', price: 95,
      cssClass: 'shell-cyber-black', swatch: 'linear-gradient(135deg,#5a5482,#181529)',
      cardColor1: '#3D3A54', cardColor2: '#171526', bezel: '#2C2842', wings: null,
    },
    golden_digi: {
      id: 'golden_digi', num: '#08', name: '24K 골드 디지바이스', rarity: 'SSR', price: 0, gachaOnly: true,
      cssClass: 'shell-golden-digi', swatch: 'linear-gradient(135deg,#fff099,#f2b629,#c97f10)',
      cardColor1: '#FFE985', cardColor2: '#DF9B1A', bezel: '#FFF8DF', wings: null,
    },
    retro_gb: {
      id: 'retro_gb', num: '#09', name: '90s 픽셀 레트로', rarity: 'R', price: 55,
      cssClass: 'shell-retro-gb', swatch: 'linear-gradient(135deg,#f4f0e4,#ccc4b0)',
      cardColor1: '#F3EFE4', cardColor2: '#CFC7B4', bezel: '#E4DFD3', wings: null,
    },
    midnight_devil: {
      id: 'midnight_devil', num: '#10', name: '미드나잇 데빌 데코', rarity: 'SR', price: 105,
      cssClass: 'shell-midnight-devil', swatch: 'linear-gradient(135deg,#b57bff,#5e22b8,#230e47)',
      cardColor1: '#955CFF', cardColor2: '#3B157A', bezel: '#2D1A52', wings: 'devil',
    },
  };

  // ============================================================================
  // WALLPAPERS, KEYRINGS, STICKERS, MANUAL ACCESSORIES, ROOM PROPS
  // ============================================================================
  const WALLPAPERS = {
    pastel_cloud: {
      id: 'pastel_cloud', name: '파스텔 구름방', rarity: 'N', price: 0, icon: '☁️',
      sky1: '#E5F5FF', sky2: '#F8ECFF', floor: '#FFE8F1', grid: 'rgba(130,100,180,0.06)',
      accent: '#FF9ECF', darkText: true,
    },
    classic_gb: {
      id: 'classic_gb', name: '클래식 도트 그린', rarity: 'N', price: 0, icon: '🟩',
      sky1: '#C8DCA0', sky2: '#B4CC8A', floor: '#94B26C', grid: 'rgba(40,60,30,0.08)',
      accent: '#5B7640', darkText: true,
    },
    cream_desk: {
      id: 'cream_desk', name: '미니멀 크림 스튜디오', rarity: 'N', price: 30, icon: '🤍',
      sky1: '#FFFDF7', sky2: '#F7F2E8', floor: '#EDE4D5', grid: 'rgba(120,100,80,0.06)',
      accent: '#D9C7AD', darkText: true,
    },
    sakura_garden: {
      id: 'sakura_garden', name: '벚꽃 정원', rarity: 'N', price: 40, icon: '🌸',
      sky1: '#FFE6F0', sky2: '#FFF5E0', floor: '#C2EBB0', grid: 'rgba(200,100,130,0.06)',
      accent: '#FF8AB8', darkText: true,
    },
    volcano_dojo: {
      id: 'volcano_dojo', name: '열정 짐 스튜디오', rarity: 'R', price: 55, icon: '🔥',
      sky1: '#FFE8DE', sky2: '#FFD0C2', floor: '#F2B1A0', grid: 'rgba(200,80,60,0.07)',
      accent: '#FF6B4A', darkText: true,
    },
    deep_aqua: {
      id: 'deep_aqua', name: '심해 수족관', rarity: 'R', price: 55, icon: '🫧',
      sky1: '#174F85', sky2: '#278BB8', floor: '#2E668A', grid: 'rgba(160,240,255,0.08)',
      accent: '#7BF1FF', darkText: false,
    },
    tokyo_night: {
      id: 'tokyo_night', name: 'Y2K 네온 시티', rarity: 'SR', price: 90, icon: '🌃',
      sky1: '#1B153A', sky2: '#3B1E66', floor: '#281F4A', grid: 'rgba(255,100,220,0.09)',
      accent: '#FF6BD6', darkText: false,
    },
    golden_temple: {
      id: 'golden_temple', name: '황금 천공신전', rarity: 'SSR', price: 0, gachaOnly: true, icon: '🏛️',
      sky1: '#FFF2C2', sky2: '#FFD685', floor: '#F7E7C4', grid: 'rgba(180,120,20,0.08)',
      accent: '#FFAA00', darkText: true,
    },
  };

  const KEYRINGS = {
    none: { id: 'none', name: '없음', rarity: 'N', price: 0, icon: '🚫', beads: [], charm: '' },
    pastel_beads: {
      id: 'pastel_beads', name: '파스텔 비즈 체인', rarity: 'N', price: 0, icon: '🫧',
      beads: ['#FF9ECF', '#FFE680', '#9EEBFF', '#B8F7B2'], charm: '⭐',
    },
    cherry_charm: {
      id: 'cherry_charm', name: 'Y2K 체리 스트랩', rarity: 'R', price: 45, icon: '🍒',
      beads: ['#FF6B88', '#FFCCD8', '#7CE6A2', '#FF6B88'], charm: '🍒',
    },
    cat_paw: {
      id: 'cat_paw', name: '말랑 젤리 발바닥', rarity: 'R', price: 50, icon: '🐾',
      beads: ['#FFD6E7', '#FFFFFF', '#FFA8CE', '#FFFFFF'], charm: '🐾',
    },
    clover_chain: {
      id: 'clover_chain', name: '행운 클로버 비즈', rarity: 'N', price: 35, icon: '🍀',
      beads: ['#A8F5C2', '#FFFFFF', '#6CE09A', '#FFE985'], charm: '🍀',
    },
    cassette: {
      id: 'cassette', name: '레트로 카세트 참', rarity: 'R', price: 60, icon: '📼',
      beads: ['#7E57FF', '#5CE1E6', '#FFDE59', '#FF66C4'], charm: '📼',
    },
    star_acrylic: {
      id: 'star_acrylic', name: '홀로그램 별 아크릴', rarity: 'SR', price: 85, icon: '🌟',
      beads: ['#C8F4FF', '#F3B8FF', '#FFF2A6', '#B3FFE0'], charm: '🌟',
    },
    gold_crown: {
      id: 'gold_crown', name: '로열 왕관 참', rarity: 'SSR', price: 0, gachaOnly: true, icon: '👑',
      beads: ['#FFE57A', '#FFFFFF', '#FFB829', '#FFE57A'], charm: '👑',
    },
    gold_poop: {
      id: 'gold_poop', name: '전설의 황금 똥 참', rarity: 'SR', price: 80, icon: '💩',
      beads: ['#FFE047', '#F5B526', '#FFE047', '#D68910'], charm: '💩',
    },
  };

  const STICKERS = {
    heart: { id: 'heart', name: '픽셀 하트', rarity: 'N', price: 0, icon: '💖', text: '💖' },
    star: { id: 'star', name: '8비트 별', rarity: 'N', price: 0, icon: '⭐', text: '⭐' },
    sparkle: { id: 'sparkle', name: '반짝이', rarity: 'N', price: 0, icon: '✨', text: '✨' },
    ribbon: { id: 'ribbon', name: '핑크 리본', rarity: 'N', price: 20, icon: '🎀', text: '🎀' },
    cherry: { id: 'cherry', name: '체리', rarity: 'N', price: 20, icon: '🍒', text: '🍒' },
    clover: { id: 'clover', name: '네잎클로버', rarity: 'N', price: 25, icon: '🍀', text: '🍀' },
    fire: { id: 'fire', name: '오운완 불꽃', rarity: 'N', price: 25, icon: '🔥', text: '🔥' },
    book: { id: 'book', name: '독서 책', rarity: 'N', price: 25, icon: '📚', text: '📚' },
    rainbow: { id: 'rainbow', name: '무지개', rarity: 'R', price: 40, icon: '🌈', text: '🌈' },
    butterfly: { id: 'butterfly', name: 'Y2K 나비', rarity: 'R', price: 45, icon: '🦋', text: '🦋' },
    coffee_st: { id: 'coffee_st', name: '아아 수혈', rarity: 'R', price: 40, icon: '🧋', text: '🧋' },
    gamepad: { id: 'gamepad', name: '레트로 패드', rarity: 'R', price: 45, icon: '🎮', text: '🎮' },
    gotsaeng: { id: 'gotsaeng', name: '갓생 뱃지', rarity: 'SR', price: 65, icon: '🏷️', badge: '갓생', bg: '#FF5FA8' },
    no_overtime: { id: 'no_overtime', name: '칼퇴기원', rarity: 'SR', price: 65, icon: '🏃', badge: '칼퇴', bg: '#4E7BFF' },
    crown_st: { id: 'crown_st', name: '전설 왕관', rarity: 'SSR', price: 0, gachaOnly: true, icon: '👑', text: '👑' },
    gold_poop_st: { id: 'gold_poop_st', name: '황금 똥', rarity: 'SR', price: 0, gachaOnly: true, icon: '💩', badge: '💩✨', bg: '#E6A700' },
  };

  const ACCESSORIES = {
    none: { id: 'none', name: '루틴 자동 스타일', rarity: 'N', price: 0, icon: '✨' },
    beret: { id: 'beret', name: '크림 베레모', rarity: 'N', price: 30, icon: '🎨' },
    cap: { id: 'cap', name: '레드 볼캡', rarity: 'N', price: 35, icon: '🧢' },
    ribbon: { id: 'ribbon', name: '왕 핑크 리본', rarity: 'N', price: 35, icon: '🎀' },
    shades: { id: 'shades', name: '힙스터 선글라스', rarity: 'R', price: 50, icon: '🕶️' },
    headphones: { id: 'headphones', name: 'Y2K 헤드폰', rarity: 'R', price: 60, icon: '🎧' },
    bunny: { id: 'bunny', name: '말랑 토끼귀', rarity: 'R', price: 60, icon: '🐰' },
    halo: { id: 'halo', name: '천사 엔젤링', rarity: 'SR', price: 95, icon: '😇' },
    crown: { id: 'crown', name: '황금 미니왕관', rarity: 'SR', price: 105, icon: '👑' },
    aura: { id: 'aura', name: '무지개 전설오라', rarity: 'SSR', price: 0, gachaOnly: true, icon: '🌈' },
  };

  const PROPS = {
    none: { id: 'none', name: '비우기', rarity: 'N', price: 0, icon: '⬜' },
    plant: { id: 'plant', name: '몬스테라 화분', rarity: 'N', price: 30, icon: '🪴' },
    dumbbell: { id: 'dumbbell', name: '근성 덤벨', rarity: 'N', price: 35, icon: '🏋️' },
    books: { id: 'books', name: '미니 책더미', rarity: 'N', price: 40, icon: '📚' },
    coffee: { id: 'coffee', name: '에스프레소머신', rarity: 'R', price: 55, icon: '☕' },
    arcade: { id: 'arcade', name: '미니 게임기', rarity: 'R', price: 70, icon: '🕹️' },
    lamp: { id: 'lamp', name: '별빛 무드등', rarity: 'R', price: 65, icon: '🌙' },
    cat_tower: { id: 'cat_tower', name: '포근 쿠션', rarity: 'SR', price: 90, icon: '🛋️' },
    trophy: { id: 'trophy', name: '황금 트로피', rarity: 'SR', price: 110, icon: '🏆' },
    campfire: { id: 'campfire', name: '캠프파이어', rarity: 'SSR', price: 0, gachaOnly: true, icon: '🔥' },
  };

  // ============================================================================
  // 14 COLLECTABLE PERSONALITY ARCHETYPES (ALL 6 TWO-AXIS MIXES COMPLETE!)
  // ============================================================================
  const ARCHETYPES = {
    blank_ball: {
      id: 'blank_ball', name: '말랑 블랭크 볼', type: '🤍 순수 베이스', color: '#FFFDF7',
      desc: '아무 색도, 장식도 없는 초심플 말랑 볼! 오늘 어떤 루틴을 체크하느냐에 따라 개성이 피어난다.',
      hint: '시작 시 자동 획득',
      quotes: ['...몽글! 오늘 첫 루틴 뭐 체크할 거야?', '나한테 어떤 개성을 입혀줄래? (말랑말랑)'],
    },
    runner_ball: {
      id: 'runner_ball', name: '오운완 헬창 볼', type: '🔥 운동 특화', color: '#FF7D6B',
      desc: '이마에 열정 헤어밴드를 질끈 매고 덤벨을 쥔 불꽃 와꾸볼. 땀 한 방울에 자존감이 +100 오른다.',
      hint: '🔥 운동 루틴 최다',
      quotes: ['오늘 하체 데이 절대 못 참지!! 🔥', '오운완 체크 안 하면 땀방울 식는다구!'],
    },
    scholar_ball: {
      id: 'scholar_ball', name: '안경 똑똑이 볼', type: '💧 독서·공부 특화', color: '#78C2FF',
      desc: '동그란 금테 안경과 맑은 푸른빛을 띤 책벌레 와꾸볼. 필기와 딥워크를 사랑한다.',
      hint: '💧 독서·공부 루틴 최다',
      quotes: ['오늘 딱 15페이지만 같이 읽자! 📚', '오! 방금 뇌세포 하나 진화한 느낌이야!'],
    },
    healing_ball: {
      id: 'healing_ball', name: '새싹 힐링 볼', type: '🌿 수면·힐링 특화', color: '#8CF0B5',
      desc: '머리 위 두 잎 새싹과 평온한 반달 눈웃음을 지닌 산림욕 와꾸볼. 7시간 숙면이 최고의 무기!',
      hint: '🌿 힐링·생활 루틴 최다',
      quotes: ['물 한 잔 마시고 어깨 힘 쭉~ 빼자 🌿', '오늘 밤엔 폰 내려놓고 꿀잠 자는 거야~'],
    },
    career_ball: {
      id: 'career_ball', name: '아아 수혈 갓생 볼', type: '☕ 커리어·갓생 특화', color: '#FFD97D',
      desc: '한 손에 아이스 아메리카노, 눈엔 초롱초롱 별빛을 장착한 칼퇴 요정 와꾸볼!',
      hint: '☕ 커리어·갓생 루틴 최다',
      quotes: ['아아 한 모금 + 투두리스트 올클 가보자고! ☕', '오늘 할 일 끝내고 칼퇴 찢어버리자!'],
    },
    // ALL 6 TWO-AXIS COMBINATIONS!
    nerd_gym_ball: {
      id: 'nerd_gym_ball', name: '안경 쓴 헬창 볼', type: '🔥+💧 문무겸비 믹스', color: '#C69BFF',
      desc: '운동 헤어밴드와 금테 안경을 동시에 착용한 문무겸비 와꾸볼! 몸도 뇌도 둘 다 근육질이다.',
      hint: '🔥 운동 + 💧 독서 둘 다 30↑',
      quotes: ['오디오북 들으면서 러닝 뛰는 게 국룰이지! 🔥📚', '지성과 근력을 모두 손에 넣었다!'],
    },
    fresh_runner_ball: {
      id: 'fresh_runner_ball', name: '새싹 러너 볼', type: '🔥+🌿 상쾌 믹스', color: '#A3F29B',
      desc: '머리 위 새싹이 바람에 휘날리며 아침 조깅을 즐기는 갓생 웰니스 와꾸볼!',
      hint: '🔥 운동 + 🌿 힐링 둘 다 30↑',
      quotes: ['아침 공원 러닝 + 샐러드 조합 미쳤다 🌿🔥', '땀 흘리고 푹 자는 리듬 최고야!'],
    },
    hustle_athlete_ball: {
      id: 'hustle_athlete_ball', name: '새벽 갓생 러너 볼', type: '🔥+☕ 미라클모닝 믹스', color: '#FFBE76',
      desc: '출근 전 헬스장에서 오운완을 찍고 아아 한 잔으로 하루를 여는 최강 미라클모닝 와꾸볼!',
      hint: '🔥 운동 + ☕ 갓생 둘 다 30↑',
      quotes: ['새벽 운동 + 출근 전 아아 = 오늘 승리 확정 🔥☕', '체력이 곧 커리어 경쟁력이지!!'],
    },
    zen_scholar_ball: {
      id: 'zen_scholar_ball', name: '숲속 서재 현자 볼', type: '💧+🌿 치유독서 믹스', color: '#81ECEC',
      desc: '금테 안경 너머로 허브티를 음미하며 독서와 명상을 즐기는 고요한 숲속 현자 와꾸볼.',
      hint: '💧 독서 + 🌿 힐링 둘 다 30↑',
      quotes: ['따뜻한 허브티 한 잔에 책 한 챕터면 충분해 💧🌿', '마음이 차분할수록 생각이 깊어지더라.'],
    },
    cafe_scholar_ball: {
      id: 'cafe_scholar_ball', name: '카공족 천재 볼', type: '💧+☕ 몰입 믹스', color: '#9BE3FF',
      desc: '안경 쓰고 아아를 쥔 채 3시간째 딥워크 중인 주말 카페 최강자 와꾸볼.',
      hint: '💧 독서 + ☕ 갓생 둘 다 30↑',
      quotes: ['카페 창가 자리 + 아이스 아메리카노 = 무적 ☕📚', '오늘 인사이트 메모 3개나 건졌어!'],
    },
    cozy_boss_ball: {
      id: 'cozy_boss_ball', name: '워라밸 요정 볼', type: '🌿+☕ 힐링 믹스', color: '#FFE5B4',
      desc: '칼퇴 후 허브티와 산책을 즐기는 번아웃 제로 직장인 워라밸의 정점 와꾸볼.',
      hint: '🌿 힐링 + ☕ 갓생 둘 다 30↑',
      quotes: ['일할 땐 딱 집중하고, 퇴근하면 완벽히 쉰다! 🌿☕', '이 밸런스가 30대 최고의 재능이지~'],
    },
    sloth_ball: {
      id: 'sloth_ball', name: '영혼가출 야근 볼', type: '💀 방치/다크서클', color: '#C8B8E8',
      desc: '루틴을 패스하고 야근과 야식에 찌들어 쭈글쭈글해진 다크서클 와꾸볼. "내일부터 한다..."',
      hint: '암흑도 40% 이상',
      quotes: ['으으... 내일부터 진짜 갓생 살 건데... 💀', '💩 좀 치워줘... 나 지금 영혼 나갔어...'],
    },
    cupnoodle_king: {
      id: 'cupnoodle_king', name: '컵라면 똥킹 볼', type: '💀 완전 타락 밈', color: '#A882F5',
      desc: '머리에 컵라면을 얹고 황금 💩와 베프가 된 전설의 타락 와꾸볼! 💊 정화로 정상 복귀 가능.',
      hint: '암흑도 70% 이상',
      quotes: ['푸헤헤! 새벽 2시 컵라면 + 배달앱이 천국이다! 🍜💩', '정화(💊) 누르지 마! 이불 밖은 위험해!'],
    },
    omega_ball: {
      id: 'omega_ball', name: '초월 갓생 오메가 볼', type: '🌈 Lv.12 전설체', color: '#FFF4C2',
      desc: '운동·독서·힐링·갓생의 개성을 모두 조화롭게 피워내고 왕관과 무지개 오라를 얻은 전설의 와꾸볼!',
      hint: '성장 Lv.10+ & 4가지 루틴 균형 & 암흑 15↓',
      quotes: ['단순한 동그라미에서 전설이 탄생했어! 🌈👑', '30일의 루틴이 모여 너만의 빛나는 개성이 되었어!'],
    },
  };

  // ============================================================================
  // GROWTH LEVEL & TRAIT ANALYZER
  // ============================================================================
  function getTotalXp(stats) {
    return (stats.fire || 0) + (stats.water || 0) + (stats.nature || 0) + (stats.career || 0);
  }

  function getGrowthStage(stats, day) {
    const xp = getTotalXp(stats) + Math.max(0, (day - 1) * 8);
    let current = GROWTH_STAGES[0];
    for (let i = 0; i < GROWTH_STAGES.length; i++) {
      if (xp >= GROWTH_STAGES[i].xp) current = GROWTH_STAGES[i];
    }
    const next = GROWTH_STAGES[current.lv] || null;
    const pct = next
      ? Math.min(100, Math.round(((xp - current.xp) / (next.xp - current.xp)) * 100))
      : 100;
    return { current, next, xp, pct };
  }

  function hasPair(a, b, p, s) {
    return (p === a && s === b) || (p === b && s === a);
  }

  function analyzePersonality(stats, corruption, day) {
    const f = stats.fire || 0;
    const w = stats.water || 0;
    const n = stats.nature || 0;
    const c = stats.career || 0;
    const total = f + w + n + c;
    const growth = getGrowthStage(stats, day);
    const lv = growth.current.lv;

    const entries = [
      { key: 'fire', val: f },
      { key: 'water', val: w },
      { key: 'nature', val: n },
      { key: 'career', val: c },
    ].sort((a, b) => b.val - a.val);

    const primary = entries[0].val > 0 ? entries[0].key : 'blank';
    const secondary = entries[1].val >= 30 ? entries[1].key : null;

    let archetypeId = 'blank_ball';
    if (corruption >= 70) {
      archetypeId = 'cupnoodle_king';
    } else if (corruption >= 40) {
      archetypeId = 'sloth_ball';
    } else if (lv >= 10 && f >= 30 && w >= 30 && n >= 30 && c >= 30 && corruption <= 15) {
      archetypeId = 'omega_ball';
    } else if (total === 0) {
      archetypeId = 'blank_ball';
    } else if (secondary && hasPair('fire', 'water', primary, secondary)) {
      archetypeId = 'nerd_gym_ball';
    } else if (secondary && hasPair('fire', 'nature', primary, secondary)) {
      archetypeId = 'fresh_runner_ball';
    } else if (secondary && hasPair('fire', 'career', primary, secondary)) {
      archetypeId = 'hustle_athlete_ball';
    } else if (secondary && hasPair('water', 'nature', primary, secondary)) {
      archetypeId = 'zen_scholar_ball';
    } else if (secondary && hasPair('water', 'career', primary, secondary)) {
      archetypeId = 'cafe_scholar_ball';
    } else if (secondary && hasPair('nature', 'career', primary, secondary)) {
      archetypeId = 'cozy_boss_ball';
    } else if (primary === 'fire') {
      archetypeId = 'runner_ball';
    } else if (primary === 'water') {
      archetypeId = 'scholar_ball';
    } else if (primary === 'nature') {
      archetypeId = 'healing_ball';
    } else if (primary === 'career') {
      archetypeId = 'career_ball';
    }

    const traits = {
      hasArms: lv >= 4 || total >= 30,
      hasSweatband: f >= 15 && corruption < 70,
      hasGlasses: w >= 15,
      hasSprout: n >= 15 && corruption < 70,
      hasStarEyes: c >= 20 && corruption < 40,
      hasFireBrows: f >= 30 && corruption < 40,
      hasHealingSmile: n >= 25 && primary === 'nature' && corruption < 40,
      hasDarkCircles: corruption >= 28,
      hasCupNoodle: corruption >= 65,
      hasSweatDrop: (f >= 25 && primary === 'fire') || corruption >= 40,
      hasWings: lv >= 11 && corruption < 45,
      hasCrown: (lv >= 11 && corruption < 45) || archetypeId === 'omega_ball',
      hasAura: lv >= 8 || corruption >= 50,
      isOmega: archetypeId === 'omega_ball' || lv >= 12,
      leftProp: corruption >= 65 ? 'poop'
        : f >= 30 ? 'dumbbell'
        : n >= 30 ? 'teacup'
        : null,
      rightProp: corruption >= 55 ? 'chicken'
        : c >= 25 ? 'coffee'
        : w >= 30 ? 'book'
        : null,
    };

    let bodyFill = '#FFFDF7';
    let bodyShade = '#EDE6F5';
    let cheekColor = '#FFA8C8';
    if (corruption >= 65) {
      bodyFill = '#D7C4F7'; bodyShade = '#AF93E0'; cheekColor = '#8B62C4';
    } else if (corruption >= 40) {
      bodyFill = '#E7DFF5'; bodyShade = '#C9BCE3'; cheekColor = '#A78ED4';
    } else if (archetypeId === 'omega_ball') {
      bodyFill = '#FFFCE8'; bodyShade = '#FFE8A3'; cheekColor = '#FF8DC4';
    } else if (primary === 'fire' && lv >= 3) {
      bodyFill = '#FFF0EB'; bodyShade = '#FFD0C2'; cheekColor = '#FF6E63';
    } else if (primary === 'water' && lv >= 3) {
      bodyFill = '#ECF7FF'; bodyShade = '#C7E6FF'; cheekColor = '#7DC4FF';
    } else if (primary === 'nature' && lv >= 3) {
      bodyFill = '#ECFCF2'; bodyShade = '#C4F2D5'; cheekColor = '#FF9EBE';
    } else if (primary === 'career' && lv >= 3) {
      bodyFill = '#FFF8E3'; bodyShade = '#FFE5A8'; cheekColor = '#FF9C7D';
    }

    const traitTags = [];
    if (traits.hasSweatband) traitTags.push('🔥 열정 헤어밴드');
    if (traits.hasGlasses) traitTags.push('💧 금테 안경');
    if (traits.hasSprout) traitTags.push('🌿 새싹 싹틈');
    if (traits.hasStarEyes) traitTags.push('☕ 별빛 갓생눈');
    if (traits.leftProp === 'dumbbell') traitTags.push('🏋️ 덤벨 장착');
    if (traits.rightProp === 'book') traitTags.push('📚 책 장착');
    if (traits.leftProp === 'teacup') traitTags.push('🍵 허브티 장착');
    if (traits.rightProp === 'coffee') traitTags.push('🧋 아아 수혈');
    if (traits.hasDarkCircles) traitTags.push('💀 다크서클');
    if (traits.hasCupNoodle) traitTags.push('🍜 컵라면 모자');
    if (traits.hasCrown) traitTags.push('👑 레전드 왕관');
    if (traits.isOmega) traitTags.push('🌈 초월 오라');
    if (traitTags.length === 0) traitTags.push('🤍 순수 와꾸볼');

    return {
      archetype: ARCHETYPES[archetypeId],
      growth,
      primary,
      secondary,
      traits,
      traitTags,
      bodyFill,
      bodyShade,
      cheekColor,
    };
  }

  // ============================================================================
  // HIGH-CRAFT WAKU-BALL CANVAS RENDERER
  // ============================================================================
  function drawWakuBall(ctx, cx, cy, opts) {
    const stats = opts.stats || { fire: 0, water: 0, nature: 0, career: 0 };
    const corruption = opts.corruption || 0;
    const day = opts.day || 1;
    const tick = opts.tick || 0;
    const resting = !!opts.resting;
    const sick = !!opts.sick;
    const happy = !!opts.happy;
    const manualAcc = opts.accessory || 'none';
    const baseRadius = opts.radius || 28;
    const flipX = !!opts.flipX;

    const info = opts.persona || analyzePersonality(stats, corruption, day);
    const { traits, growth, primary } = info;
    const scale = growth.current.scale;
    const R = baseRadius * scale;

    const shiverX = sick ? Math.sin(tick * 0.9) * 1.6 : 0;
    const breath = resting ? Math.sin(tick * 0.05) * 0.025 : Math.sin(tick * 0.11) * 0.045;
    const sx = (1 + breath) * (corruption >= 45 || sick ? 1.06 : 1);
    const sy = (1 - breath) * (corruption >= 45 || sick ? 0.92 : 1);
    const hoverY = (growth.current.lv >= 10 && !resting && !sick) ? Math.sin(tick * 0.08) * 4 : 0;

    ctx.save();
    ctx.translate(cx + shiverX, cy + hoverY);

    // Shadow
    ctx.fillStyle = 'rgba(36, 26, 56, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, R + 6 - hoverY * 0.5, R * 0.9, Math.max(4, R * 0.2), 0, 0, Math.PI * 2);
    ctx.fill();

    // Aura
    if ((traits.hasAura || manualAcc === 'aura') && !sick) {
      const pulse = 1 + Math.sin(tick * 0.1) * 0.08;
      const auraGrad = ctx.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 1.55 * pulse);
      if (traits.isOmega || manualAcc === 'aura') {
        auraGrad.addColorStop(0, 'rgba(255, 224, 102, 0.55)');
        auraGrad.addColorStop(0.5, 'rgba(255, 140, 215, 0.35)');
        auraGrad.addColorStop(1, 'rgba(130, 230, 255, 0)');
      } else {
        auraGrad.addColorStop(0, `${info.archetype.color}66`);
        auraGrad.addColorStop(1, 'rgba(255,255,255,0)');
      }
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.55 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wings (Lv.11+)
    if (traits.hasWings && !sick) {
      const flap = Math.sin(tick * 0.16) * 4;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#33284A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-R * 0.85, 0);
      ctx.quadraticCurveTo(-R * 1.65, -R * 0.55 + flap, -R * 1.35, R * 0.25 + flap);
      ctx.quadraticCurveTo(-R * 1.1, R * 0.35, -R * 0.85, R * 0.18);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(R * 0.85, 0);
      ctx.quadraticCurveTo(R * 1.65, -R * 0.55 + flap, R * 1.35, R * 0.25 + flap);
      ctx.quadraticCurveTo(R * 1.1, R * 0.35, R * 0.85, R * 0.18);
      ctx.fill(); ctx.stroke();
    }

    ctx.save();
    ctx.scale(flipX ? -sx : sx, sy);

    // Cute Routine-Adaptive Ears (gives fresh character silhouette!)
    const earFill = sick ? '#DCEEFF' : info.bodyFill;
    ctx.fillStyle = earFill;
    ctx.strokeStyle = '#2A213C';
    ctx.lineWidth = 2.4;
    if (primary === 'water') {
      // Pointy fox ears
      ctx.beginPath(); ctx.moveTo(-R * 0.65, -R * 0.55); ctx.lineTo(-R * 0.88, -R * 1.25); ctx.lineTo(-R * 0.22, -R * 0.88); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(R * 0.65, -R * 0.55); ctx.lineTo(R * 0.88, -R * 1.25); ctx.lineTo(R * 0.22, -R * 0.88); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (primary === 'nature') {
      // Soft bunny ears
      ctx.beginPath(); ctx.ellipse(-R * 0.42, -R * 1.12, R * 0.18, R * 0.38, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(R * 0.42, -R * 1.12, R * 0.18, R * 0.38, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (primary === 'career') {
      // Perky cat ears
      ctx.beginPath(); ctx.moveTo(-R * 0.72, -R * 0.52); ctx.lineTo(-R * 0.68, -R * 1.16); ctx.lineTo(-R * 0.2, -R * 0.88); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(R * 0.72, -R * 0.52); ctx.lineTo(R * 0.68, -R * 1.16); ctx.lineTo(R * 0.2, -R * 0.88); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      // Chubby mochi bear ears (default & fire!)
      ctx.beginPath(); ctx.arc(-R * 0.64, -R * 0.72, R * 0.26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(R * 0.64, -R * 0.72, R * 0.26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = sick ? '#B8D8F8' : info.cheekColor;
      ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(-R * 0.64, -R * 0.72, R * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(R * 0.64, -R * 0.72, R * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Feet
    if (traits.hasArms) {
      ctx.fillStyle = sick ? '#C6E2FF' : info.bodyShade;
      ctx.strokeStyle = '#2A213C';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(-R * 0.36, R * 0.92, R * 0.22, R * 0.14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(R * 0.36, R * 0.92, R * 0.22, R * 0.14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Fresh Squishy Mochi Pear-Round Body!
    const bodyGrad = ctx.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R * 1.15);
    bodyGrad.addColorStop(0, '#FFFFFF');
    bodyGrad.addColorStop(0.55, sick ? '#E3F2FF' : info.bodyFill);
    bodyGrad.addColorStop(1, sick ? '#BDD9F7' : info.bodyShade);

    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#2A213C';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, -R * 0.96);
    ctx.bezierCurveTo(R * 0.88, -R * 0.96, R * 1.08, -R * 0.1, R * 1.04, R * 0.35);
    ctx.bezierCurveTo(R * 0.98, R * 0.95, R * 0.45, R * 1.0, 0, R * 1.0);
    ctx.bezierCurveTo(-R * 0.45, R * 1.0, -R * 0.98, R * 0.95, -R * 1.04, R * 0.35);
    ctx.bezierCurveTo(-R * 1.08, -R * 0.1, -R * 0.88, -R * 0.96, 0, -R * 0.96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gloss highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.ellipse(-R * 0.36, -R * 0.44, R * 0.22, R * 0.11, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Sweatband
    if (traits.hasSweatband && !sick && !resting) {
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, R - 1, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#FF5252'; ctx.fillRect(-R, -R * 0.62, R * 2, R * 0.24);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-R, -R * 0.52, R * 2, R * 0.05);
      ctx.restore();
    }

    // Face
    const eyeY = -R * 0.02;
    const eyeX = R * 0.34;
    const blinking = !resting && !sick && (tick % 160 > 153);

    if (traits.hasDarkCircles || sick) {
      ctx.fillStyle = sick ? 'rgba(110, 155, 220, 0.45)' : 'rgba(105, 72, 168, 0.48)';
      ctx.beginPath(); ctx.ellipse(-eyeX, eyeY + R * 0.15, R * 0.19, R * 0.09, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(eyeX, eyeY + R * 0.15, R * 0.19, R * 0.09, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = info.cheekColor;
      ctx.globalAlpha = 0.62;
      ctx.beginPath(); ctx.ellipse(-R * 0.54, R * 0.18, R * 0.17, R * 0.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(R * 0.54, R * 0.18, R * 0.17, R * 0.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = '#2A213C';
    ctx.fillStyle = '#2A213C';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';

    if (resting) {
      // Cute pastel sleep mask!
      ctx.fillStyle = '#9E8CFF';
      ctx.beginPath(); ctx.roundRect(-R * 0.72, eyeY - R * 0.22, R * 1.44, R * 0.42, 10); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#FFF'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-eyeX, eyeY + 1, R * 0.11, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(eyeX, eyeY + 1, R * 0.11, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    } else if (sick) {
      // Dizzy > < sick eyes!
      ctx.beginPath(); ctx.moveTo(-eyeX - 5, eyeY - 4); ctx.lineTo(-eyeX + 3, eyeY); ctx.lineTo(-eyeX - 5, eyeY + 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(eyeX + 5, eyeY - 4); ctx.lineTo(eyeX - 3, eyeY); ctx.lineTo(eyeX + 5, eyeY + 4); ctx.stroke();
    } else if (happy || traits.hasHealingSmile) {
      ctx.beginPath(); ctx.arc(-eyeX, eyeY + R * 0.04, R * 0.13, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(eyeX, eyeY + R * 0.04, R * 0.13, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    } else if (blinking) {
      ctx.beginPath(); ctx.moveTo(-eyeX - R * 0.1, eyeY); ctx.lineTo(-eyeX + R * 0.1, eyeY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(eyeX - R * 0.1, eyeY); ctx.lineTo(eyeX + R * 0.1, eyeY); ctx.stroke();
    } else {
      const er = R * 0.14;
      ctx.beginPath(); ctx.arc(-eyeX, eyeY, er, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(eyeX, eyeY, er, 0, Math.PI * 2); ctx.fill();
      // Twin kawaii eye sparkles!
      ctx.fillStyle = traits.hasStarEyes ? '#FFE047' : '#FFFFFF';
      ctx.beginPath(); ctx.arc(-eyeX - er * 0.28, eyeY - er * 0.28, er * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(eyeX - er * 0.28, eyeY - er * 0.28, er * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(-eyeX + er * 0.28, eyeY + er * 0.26, er * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(eyeX + er * 0.28, eyeY + er * 0.26, er * 0.2, 0, Math.PI * 2); ctx.fill();
    }

    // Mouth + Thermometer when sick
    ctx.strokeStyle = '#2A213C';
    ctx.lineWidth = 2.2;
    if (sick) {
      ctx.beginPath(); ctx.arc(0, R * 0.22, R * 0.09, 0, Math.PI * 2); ctx.stroke();
      // Thermometer sticking out
      ctx.fillStyle = '#FFF';
      ctx.beginPath(); ctx.roundRect(R * 0.05, R * 0.16, R * 0.55, R * 0.12, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF4E5B';
      ctx.fillRect(R * 0.08, R * 0.19, R * 0.25, R * 0.06);
      // Ice pack on forehead!
      ctx.fillStyle = '#70D6FF';
      ctx.beginPath(); ctx.ellipse(0, -R * 0.72, R * 0.42, R * 0.16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (resting) {
      ctx.beginPath(); ctx.arc(0, R * 0.22, R * 0.09, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    } else if (happy) {
      ctx.fillStyle = '#FF7FA8';
      ctx.beginPath(); ctx.arc(0, R * 0.15, R * 0.16, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      // Cute cat-like w mouth
      ctx.beginPath();
      ctx.arc(-R * 0.07, R * 0.15, R * 0.07, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.arc(R * 0.07, R * 0.15, R * 0.07, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    }

    if (traits.hasGlasses && !resting && manualAcc !== 'shades') {
      ctx.strokeStyle = '#D99B26';
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-eyeX, eyeY, R * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(eyeX, eyeY, R * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-eyeX + R * 0.22, eyeY); ctx.lineTo(eyeX - R * 0.22, eyeY); ctx.stroke();
    }

    if (traits.hasSprout && !sick) {
      ctx.strokeStyle = '#2A213C'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -R * 0.96); ctx.lineTo(0, -R - 10); ctx.stroke();
      ctx.fillStyle = '#5CE08A';
      ctx.beginPath(); ctx.ellipse(-7, -R - 11, 7, 4, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(7, -R - 11, 7, 4, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    if (traits.hasCrown && !sick && manualAcc === 'none') {
      drawCrown(ctx, 0, -R - 2, R * 0.44);
    }

    if (traits.hasArms) {
      ctx.fillStyle = earFill;
      ctx.strokeStyle = '#2A213C';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(-R * 0.96, R * 0.16, R * 0.22, R * 0.16, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(R * 0.96, R * 0.16, R * 0.22, R * 0.16, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
    return info;
  }

  function drawCrown(ctx, x, y, w) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#FFD645';
    ctx.strokeStyle = '#2A213C';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-w, 2);
    ctx.lineTo(-w * 0.85, -w * 0.72);
    ctx.lineTo(-w * 0.3, -w * 0.25);
    ctx.lineTo(0, -w * 0.9);
    ctx.lineTo(w * 0.3, -w * 0.25);
    ctx.lineTo(w * 0.85, -w * 0.72);
    ctx.lineTo(w, 2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawManualAccessory(ctx, accId, R, eyeY) {
    ctx.save();
    ctx.strokeStyle = '#2A213C';
    ctx.lineWidth = 2.2;
    if (accId === 'crown') {
      drawCrown(ctx, 0, -R - 2, R * 0.5);
    } else if (accId === 'halo') {
      ctx.strokeStyle = '#FFD43B';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, -R - 11, R * 0.52, R * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (accId === 'cap') {
      ctx.fillStyle = '#FF4E5B';
      ctx.beginPath();
      ctx.arc(0, -R * 0.55, R * 0.68, Math.PI, 0);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-R * 0.35, -R * 0.66, R * 1.18, R * 0.18, 6);
      ctx.fill(); ctx.stroke();
    } else if (accId === 'beret') {
      ctx.fillStyle = '#FFE4A3';
      ctx.beginPath();
      ctx.ellipse(-2, -R * 0.92, R * 0.72, R * 0.28, -0.15, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2, -R * 1.18); ctx.lineTo(-2, -R * 1.32); ctx.stroke();
    } else if (accId === 'ribbon') {
      ctx.fillStyle = '#FF79BE';
      ctx.beginPath(); ctx.ellipse(-10, -R - 2, 10, 6, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(10, -R - 2, 10, 6, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -R - 2, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (accId === 'shades') {
      ctx.fillStyle = '#241C35';
      ctx.beginPath(); ctx.roundRect(-R * 0.68, eyeY - R * 0.16, R * 0.56, R * 0.32, 5); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(R * 0.12, eyeY - R * 0.16, R * 0.56, R * 0.32, 5); ctx.fill(); ctx.stroke();
      ctx.fillRect(-R * 0.12, eyeY - R * 0.06, R * 0.24, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-R * 0.58, eyeY - R * 0.1, R * 0.18, 3);
      ctx.fillRect(R * 0.22, eyeY - R * 0.1, R * 0.18, 3);
    } else if (accId === 'headphones') {
      ctx.strokeStyle = '#4B96FF';
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(0, -R * 0.12, R * 1.05, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.fillStyle = '#8CF0FF';
      ctx.strokeStyle = '#2A213C';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-R * 1.18, -R * 0.32, R * 0.24, R * 0.52, 6); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(R * 0.94, -R * 0.32, R * 0.24, R * 0.52, 6); ctx.fill(); ctx.stroke();
    } else if (accId === 'bunny') {
      ctx.fillStyle = '#FFF';
      ctx.beginPath(); ctx.ellipse(-R * 0.34, -R * 1.32, R * 0.18, R * 0.44, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(R * 0.34, -R * 1.32, R * 0.18, R * 0.44, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFB6D5';
      ctx.beginPath(); ctx.ellipse(-R * 0.34, -R * 1.30, R * 0.08, R * 0.28, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(R * 0.34, -R * 1.30, R * 0.08, R * 0.28, 0.15, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawRoomProp(ctx, propId, x, y, size) {
    const p = PROPS[propId];
    if (!p || p.id === 'none') return;
    ctx.save();
    ctx.font = `${size || 24}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.icon, x, y);
    ctx.restore();
  }

  // Cached Thumbnail Generator (zero repeated PNG re-encoding!)
  const thumbCache = new Map();
  function renderArchetypeThumbnail(archId, size, locked) {
    const key = `${archId}_${size}_${locked ? 1 : 0}`;
    if (thumbCache.has(key)) return thumbCache.get(key);

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const presetMap = {
      blank_ball:          { stats: { fire: 0, water: 0, nature: 0, career: 0 }, corruption: 0, day: 1 },
      runner_ball:         { stats: { fire: 60, water: 0, nature: 0, career: 0 }, corruption: 0, day: 6 },
      scholar_ball:        { stats: { fire: 0, water: 60, nature: 0, career: 0 }, corruption: 0, day: 6 },
      healing_ball:        { stats: { fire: 0, water: 0, nature: 60, career: 0 }, corruption: 0, day: 6 },
      career_ball:         { stats: { fire: 0, water: 0, nature: 0, career: 60 }, corruption: 0, day: 6 },
      nerd_gym_ball:       { stats: { fire: 50, water: 50, nature: 0, career: 0 }, corruption: 0, day: 9 },
      fresh_runner_ball:   { stats: { fire: 50, water: 0, nature: 50, career: 0 }, corruption: 0, day: 9 },
      hustle_athlete_ball: { stats: { fire: 50, water: 0, nature: 0, career: 50 }, corruption: 0, day: 9 },
      zen_scholar_ball:    { stats: { fire: 0, water: 50, nature: 50, career: 0 }, corruption: 0, day: 9 },
      cafe_scholar_ball:   { stats: { fire: 0, water: 50, nature: 0, career: 50 }, corruption: 0, day: 9 },
      cozy_boss_ball:      { stats: { fire: 0, water: 0, nature: 50, career: 50 }, corruption: 0, day: 9 },
      sloth_ball:          { stats: { fire: 10, water: 10, nature: 0, career: 0 }, corruption: 50, day: 7 },
      cupnoodle_king:      { stats: { fire: 0, water: 0, nature: 0, career: 0 }, corruption: 85, day: 10 },
      omega_ball:          { stats: { fire: 80, water: 80, nature: 80, career: 80 }, corruption: 0, day: 25 },
    };

    const p = presetMap[archId] || presetMap.blank_ball;
    if (locked && 'filter' in ctx) {
      ctx.filter = 'brightness(0.25) opacity(0.55)';
    }
    drawWakuBall(ctx, size / 2, size / 2 + 4, {
      stats: p.stats,
      corruption: p.corruption,
      day: p.day,
      radius: size * 0.24,
      tick: 10,
    });
    const url = canvas.toDataURL('image/png');
    thumbCache.set(key, url);
    return url;
  }

  global.PocketData = {
    GROWTH_STAGES,
    SHELLS,
    WALLPAPERS,
    KEYRINGS,
    STICKERS,
    ACCESSORIES,
    PROPS,
    ARCHETYPES,
    getTotalXp,
    getGrowthStage,
    analyzePersonality,
    drawWakuBall,
    drawRoomProp,
    renderArchetypeThumbnail,
  };
})(window);
