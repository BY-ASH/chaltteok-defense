// =====================================================================
//  찰떡방위대 · 게임 수치 설정 파일
//  속도·체력·확률·시간 같은 숫자는 전부 여기서 조정해요.
//  (단위: 거리 = 픽셀, 시간 = 초, 속도 = 초당 픽셀)
// =====================================================================

export const CONFIG = {
  // ---------------- 화면(세로 9:16) ----------------
  //  PC·모바일 모두 이 크기를 기준으로 그리고, 실제 화면에 맞게 늘리거나 줄여요.
  view: {
    width: 540,
    height: 960,
    maxPixelRatio: 2, // 고해상도 폰에서 이보다 촘촘하게 그리지 않음(발열·프레임 저하 방지)
  },

  // ---------------- 맵(화면보다 넓은 떡판, 카메라가 떡을 따라감) ----------------
  map: {
    width: 1620, // 화면 너비의 3배
    height: 2400, // 화면 높이의 2.5배
    background: '#fbeee4', // 연한 살구색 떡판
    dotColor: '#f5ddd0', // 바닥 점무늬 색
    dotGap: 40, // 점무늬 간격
    outside: '#ecd3c6', // 맵 바깥 색
    edgeColor: '#e6c2b2', // 맵 테두리 색
  },

  // ---------------- 카메라 ----------------
  camera: {
    follow: 9, // 떡을 따라가는 빠르기(클수록 딱 붙어 따라감)
  },

  // ---------------- 디버그 ----------------
  debug: {
    showFps: false, // 오른쪽 아래 FPS 표시
    // (F2 키 성능 시험은 주소 끝에 ?debug 를 붙였을 때만 켜져요)
  },

  // ---------------- 플레이어(떡) ----------------
  player: {
    radius: 21, // 몸 크기(약간 키움: 18 → 21)
    speed: 210, // 이동 속도
    maxHp: 100, // 최대 체력
    invincibleTime: 0.8, // 맞은 뒤 무적 시간
    pickupRange: 26, // 아이템 획득 범위(몸 크기에 더해짐)
    mouseStopDistance: 4, // 마우스 목표 지점에 이만큼 가까우면 멈춤
    barrierMaxRatio: 0.5, // 체력이 가득 찼을 때 회복하면 '보호막'으로 바뀜. 최대 체력의 이 비율까지 쌓임
  },

  // ---------------- 모바일 터치 ----------------
  touch: {
    stickRadius: 58, // 조이스틱을 이만큼 끌면 최고 속도
    deadZone: 0.12, // 이보다 조금 끌면 무시(손떨림 방지)
    zoneTop: 0.42, // 화면 높이의 이 비율보다 아래를 누르면 조이스틱(위쪽은 버튼 영역)
    tapMaxMove: 14, // 이 거리(px)보다 덜 움직이고 떼면 '톡 터치'(= 그 자리로 이동)
    tapMaxTime: 280, // 이 시간(ms)보다 짧게 떼면 '톡 터치'
    homeX: 96, // 조이스틱 기본 위치(왼쪽 아래) — 손대기 전 안내로 보여줌
    homeY: 770,
  },

  // ---------------- 무기(자동 공격) ----------------
  //  무기는 레벨 1~maxLevel. levels 배열의 i번째 값이 (i+1)레벨의 세기예요.
  //  떡은 처음에 떡꼬치(Lv1)만 갖고 있고, 레벨업 카드로 새 무기를 얻거나 무기 레벨을 올려요.
  //  공격력·공격 속도·사거리 강화 카드와 연사 아이템은 모든 무기에 적용돼요.
  //  새 무기 추가: src/weapons/ 에 파일 하나(update/draw) + src/weapons/index.js 에 등록 + 여기에 항목.
  weapons: {
    maxLevel: 5,
    startWeapons: ['skewer'], // 처음부터 가진 무기(떡꼬치로 고정, 나머지 5종은 레벨업 카드로 얻어요)
    guaranteeUntilLevel: 4, // 이 레벨까지는 레벨업 카드 첫 장을 꼭 무기 카드로(무기를 일찍 만나게)

    // 떡꼬치: 가장 가까운 곰팡이를 향해 알갱이를 쏴요(기본 무기)
    skewer: {
      name: '떡꼬치',
      desc: '가까운 곰팡이에게 알갱이 발사',
      color: '#ffb4a2',
      damage: [8, 10, 11, 14, 16],
      interval: [0.29, 0.28, 0.27, 0.25, 0.23], // 발사 간격(작을수록 빠름)
      projectiles: [1, 1, 1, 2, 2], // 한 번에 쏘는 수
      spreadAngle: 0.18, // 여러 개일 때 사이 각도(라디안)
      range: 420, // 이 거리 안의 적만 조준
      bulletSpeed: 480,
      bulletRadius: 6,
      bulletLife: 1.2, // 날아가는 최대 시간
    },

    // 경단: 떡 주위를 빙글빙글 도는 경단이 닿는 곰팡이를 때려요(가까이 붙는 적에게 강함)
    dango: {
      name: '경단',
      desc: '떡 주위를 도는 경단이 곰팡이를 때림',
      color: '#ffb4c8',
      orbs: [2, 2, 3, 3, 4], // 경단 수
      damage: [9, 12, 13, 16, 18],
      radius: 84, // 떡에서 경단까지 거리
      spin: 3.2, // 도는 속도(초당 라디안)
      orbRadius: 13, // 경단 크기
      hitCooldown: 0.4, // 같은 곰팡이를 다시 때리기까지 시간
    },

    // 식혜 웅덩이: 곰팡이 위에 웅덩이를 던져요. 안에 있으면 느려지고 조금씩 아파요(무리에게 강함)
    sikhye: {
      name: '식혜 웅덩이',
      short: '식혜',
      desc: '웅덩이로 곰팡이를 느리게 + 피해',
      color: '#e3b77f',
      radius: [62, 70, 78, 86, 100], // 웅덩이 크기
      duration: [3.5, 3.8, 4, 4.2, 4.5], // 머무는 시간
      damage: [5, 6, 8, 9, 11], // 한 번 틱당 피해
      cooldown: [5, 4.6, 4.2, 3.8, 3.2], // 던지는 간격
      tick: 0.5, // 피해를 주는 간격
      slow: 0.55, // 웅덩이 안 곰팡이 속도 배율
      throwRange: 380, // 이 거리 안의 곰팡이에게 던짐
      max: 6, // 동시에 있을 수 있는 웅덩이 수
    },

    // 송편 부메랑: 곰팡이 쪽으로 날아갔다가 돌아오며 길 위의 곰팡이를 모두 뚫어요(줄지어 선 적에게 강함)
    // 떡볶이 소스: 매운 소스 덩어리를 던져요. 터지면서 주변을 때리고, 맞은 적은 한동안 불타요(지속 피해)
    sauce: {
      name: '떡볶이 소스',
      short: '소스',
      desc: '매운 소스를 던져 터뜨리고 적을 불태워요',
      color: '#ff6f4d',
      damage: [14, 17, 20, 24, 28], // 터질 때 피해
      radius: [52, 56, 60, 66, 74], // 터지는 크기
      count: [1, 1, 2, 2, 3], // 한 번에 던지는 소스 덩어리 수
      cooldown: [2.8, 2.6, 2.4, 2.2, 2.0],
      burnDps: [5, 6, 8, 10, 13], // 불타는 동안 초당 피해
      burnTime: 3, // 불타는 시간
      throwRange: 430,
      flight: 0.45, // 날아가는 시간
    },

    // 가래떡 구이: 구운 가래떡을 크게 휘둘러 가까운 적을 쓸어요(레벨 5는 두 번 휘둘러요)
    garae: {
      name: '가래떡 구이',
      short: '가래',
      desc: '구운 가래떡을 휘둘러 가까운 적을 쓸어요',
      color: '#f1d9a8',
      damage: [26, 31, 36, 42, 50],
      reach: [112, 122, 132, 144, 158], // 휘두르는 거리
      arc: [0.75, 0.85, 0.95, 1.05, 1.15], // 휘두르는 폭(한쪽 반각, 라디안)
      cooldown: [1.7, 1.6, 1.5, 1.4, 1.3],
      swings: [1, 1, 1, 1, 2],
      push: 36, // 맞은 적이 밀려나는 거리
    },

    songpyeon: {
      name: '송편 부메랑',
      short: '송편',
      desc: '날아갔다 돌아오며 모두 뚫음',
      color: '#b5ead7',
      count: [1, 1, 2, 2, 3], // 한 번에 던지는 수
      damage: [18, 22, 24, 28, 32],
      cooldown: [2.4, 2.2, 2.2, 2.0, 1.8],
      distance: 300, // 날아가는 거리
      speed: 540,
      backSpeed: 620, // 돌아오는 속도
      radius: 15, // 크기(판정)
      hitCooldown: 0.5, // 같은 곰팡이를 다시 때리기까지 시간
    },
  },

  // ---------------- 곰팡이 군단(적) ----------------
  //  startTime: 생존 시간이 이 초를 넘으면 등장
  //  weight / weightPerStep: 등장 비율(난이도 1단계=difficulty.stepSeconds 마다 weightPerStep 만큼 늘어남)
  //  xp: 쓰러뜨리면 떨어지는 경험치 구슬의 값
  enemies: {
    spore: {
      name: '포자', // 직진형: 한 방향으로 쭉 지나감
      behavior: 'straight',
      radius: 9,
      speed: 150,
      hp: 10,
      damage: 8,
      color: '#9fd48c',
      shade: '#82bf70', // 아래쪽 그늘 색
      spot: '#c4e8b5', // 무늬 색
      startTime: 0,
      xp: 1,
      weight: 5,
      weightPerStep: 0.2,
      aimSpread: 0.35, // 플레이어 방향에서 이만큼(라디안) 흔들려서 출발
    },
    blob: {
      name: '동글곰팡이', // 추적형: 떡을 졸졸 따라옴
      behavior: 'chase',
      radius: 13,
      speed: 72,
      hp: 22,
      damage: 10,
      color: '#c3a6ec',
      shade: '#a688d6',
      spot: '#9c7fcf',
      startTime: 0,
      xp: 2,
      weight: 4,
      weightPerStep: 0.4,
    },
    // 왕곰팡이(스테이지 보스): 상한 레벨에 나와요(boss 항목 참고). 일반 등장 목록에는 안 나와요(isBoss).
    boss: {
      name: '왕곰팡이',
      isBoss: true,
      behavior: 'chase',
      radius: 62,
      speed: 46,
      hp: 1500,
      damage: 24,
      color: '#b99edf',
      shade: '#9a7fc4',
      spot: '#8566b5',
      startTime: 999999,
      xp: 0,
      weight: 0,
      weightPerStep: 0,
    },
    // 작은 왕곰팡이: 레벨 10, 20, … 에 나오는 중간 보스(쓰러뜨리면 특수 강화 카드)
    miniboss: {
      name: '작은 왕곰팡이',
      isBoss: true,
      behavior: 'chase',
      radius: 42,
      speed: 54,
      hp: 420,
      damage: 16,
      color: '#8fd0c8',
      shade: '#6fb5ac',
      spot: '#5fa098',
      startTime: 999999,
      xp: 0,
      weight: 0,
      weightPerStep: 0,
    },
    // 날쌘 곰팡이: 빠르고 약하지만 좌우로 흔들리며 다가와서 맞히기 어려워요
    swift: {
      name: '날쌘 곰팡이',
      behavior: 'zigzag',
      zigzag: 0.9, // 옆으로 흔들리는 세기
      radius: 11,
      speed: 118,
      hp: 15,
      damage: 9,
      color: '#f4a46b',
      shade: '#df8a50',
      spot: '#fbd0ae',
      startTime: 35,
      xp: 3,
      weight: 2,
      weightPerStep: 0.3,
    },
    // 분열 곰팡이: 쓰러지면 동글곰팡이 둘로 갈라져요
    splitter: {
      name: '분열 곰팡이',
      behavior: 'chase',
      split: { type: 'blob', count: 2 },
      radius: 19,
      speed: 55,
      hp: 45,
      damage: 12,
      color: '#e6cf6a',
      shade: '#cdb44e',
      spot: '#f2e39a',
      startTime: 80,
      xp: 5,
      weight: 1.2,
      weightPerStep: 0.35,
    },
    lump: {
      name: '곰팡이 덩어리', // 탱커형: 느리지만 단단함
      behavior: 'chase',
      radius: 24,
      speed: 38,
      hp: 90,
      damage: 18,
      color: '#8fb0cf',
      shade: '#7393b4',
      spot: '#6f8fae',
      startTime: 50,
      xp: 7,
      weight: 0.8,
      weightPerStep: 0.5,
    },

    // ======== 방앗간 쥐(11스테이지~): 떡을 훔치러 온 쥐들 ========
    rat: {
      name: '방앗간 쥐', faction: 'rat', behavior: 'chase', radius: 11, speed: 118, hp: 16, damage: 9,
      color: '#cdbdb4', shade: '#b3a298', spot: '#f3b8c2', startTime: 0, xp: 2, weight: 3, weightPerStep: 0.3,
    },
    ratdash: {
      name: '돌진쥐', faction: 'rat', behavior: 'straight', aimSpread: 0.06, radius: 12, speed: 235, hp: 14, damage: 11,
      color: '#e2b4a6', shade: '#c99888', spot: '#ff8a8a', startTime: 20, xp: 3, weight: 1.6, weightPerStep: 0.25,
    },

    // ======== 굳은 떡(21스테이지~): 말랑함을 잃고 딱딱해진 떡 ========
    stale: {
      name: '딱딱이', faction: 'stale', behavior: 'chase', radius: 22, speed: 40, hp: 105, damage: 16,
      color: '#ddd3c2', shade: '#c4b8a4', spot: '#9d917d', startTime: 0, xp: 6, weight: 1.6, weightPerStep: 0.4,
    },
    crumb: {
      name: '가루 떡', faction: 'stale', behavior: 'chase', split: { type: 'crumbbit', count: 3 }, radius: 16, speed: 54, hp: 44, damage: 11,
      color: '#efe6d6', shade: '#d6cab6', spot: '#b3a690', startTime: 15, xp: 4, weight: 1.6, weightPerStep: 0.3,
    },
    crumbbit: {
      name: '떡 부스러기', faction: 'stale', behavior: 'chase', radius: 8, speed: 92, hp: 7, damage: 6,
      color: '#efe6d6', shade: '#d6cab6', spot: '#b3a690', startTime: 0, xp: 1, weight: 0, weightPerStep: 0,
    },

    // ======== 까치(31스테이지~): 하늘에서 내려오는 떡 도둑 ========
    magpie: {
      name: '까치', faction: 'magpie', behavior: 'swoop', radius: 12, speed: 135, hp: 18, damage: 10,
      color: '#5d556b', shade: '#474058', spot: '#f6f2fa', startTime: 0, xp: 3, weight: 2.6, weightPerStep: 0.3,
    },
    thief: {
      name: '떡 도둑 까치', faction: 'magpie', behavior: 'thief', radius: 12, speed: 125, hp: 22, damage: 6,
      color: '#7a6d8c', shade: '#5f5370', spot: '#ffe08a', startTime: 20, xp: 3, weight: 1.3, weightPerStep: 0.2,
    },

    // ======== 도깨비불(41스테이지~): 둥둥 떠다니는 푸른 불꽃 ========
    wisp: {
      name: '도깨비불', faction: 'wisp', behavior: 'zigzag', zigzag: 0.55, radius: 12, speed: 62, hp: 22, damage: 10,
      color: '#a6ecff', shade: '#74cfe9', spot: '#e6fcff', startTime: 0, xp: 3, weight: 2.6, weightPerStep: 0.3,
    },
    spitter: {
      name: '불꽃 도깨비불', faction: 'wisp', behavior: 'shooter', shoot: { every: 2.4, speed: 190, damage: 10, hold: 300, life: 3 },
      radius: 14, speed: 72, hp: 28, damage: 9,
      color: '#cdaaff', shade: '#a67fe0', spot: '#efe0ff', startTime: 20, xp: 4, weight: 1.4, weightPerStep: 0.2,
    },

    // ======== 종류별 보스(스테이지 보스 / 작은 보스) ========
    ratboss: {
      name: '쥐 대장', faction: 'rat', isBoss: true, behavior: 'chase', radius: 56, speed: 58, hp: 1300, damage: 22,
      color: '#bfae9f', shade: '#a39282', spot: '#f3b8c2', startTime: 999999, xp: 0, weight: 0, weightPerStep: 0,
    },
    ratmini: {
      name: '꼬마 쥐 대장', faction: 'rat', isBoss: true, behavior: 'chase', radius: 38, speed: 66, hp: 380, damage: 15,
      color: '#c9b9aa', shade: '#ae9d8e', spot: '#f3b8c2', startTime: 999999, xp: 0, weight: 0, weightPerStep: 0,
    },
    staleboss: {
      name: '돌떡 대왕', faction: 'stale', isBoss: true, behavior: 'chase', radius: 66, speed: 38, hp: 1500, damage: 28,
      color: '#d4c9b6', shade: '#b9ac96', spot: '#8f836f', startTime: 999999, xp: 0, weight: 0, weightPerStep: 0,
    },
    stalemini: {
      name: '꼬마 돌떡', faction: 'stale', isBoss: true, behavior: 'chase', radius: 46, speed: 44, hp: 520, damage: 19,
      color: '#ddd2c0', shade: '#c2b6a1', spot: '#9d917d', startTime: 999999, xp: 0, weight: 0, weightPerStep: 0,
    },
    magpieboss: {
      name: '까치 대장', faction: 'magpie', isBoss: true, behavior: 'chase', radius: 56, speed: 66, hp: 1250, damage: 22,
      color: '#5a5268', shade: '#433c53', spot: '#f6f2fa', startTime: 999999, xp: 0, weight: 0, weightPerStep: 0,
    },
    magpiemini: {
      name: '꼬마 까치 대장', faction: 'magpie', isBoss: true, behavior: 'chase', radius: 38, speed: 72, hp: 360, damage: 15,
      color: '#6a6279', shade: '#504862', spot: '#f6f2fa', startTime: 999999, xp: 0, weight: 0, weightPerStep: 0,
    },
    wispboss: {
      name: '도깨비 대왕', faction: 'wisp', isBoss: true, behavior: 'chase', radius: 58, speed: 52, hp: 1450, damage: 24,
      color: '#9fe6fa', shade: '#6cc6e2', spot: '#e6fcff', startTime: 999999, xp: 0, weight: 0, weightPerStep: 0,
    },
    wispmini: {
      name: '꼬마 도깨비불', faction: 'wisp', isBoss: true, behavior: 'chase', radius: 40, speed: 60, hp: 400, damage: 16,
      color: '#b2ecff', shade: '#7fd0ea', spot: '#e6fcff', startTime: 999999, xp: 0, weight: 0, weightPerStep: 0,
    },
  },

  // ---------------- 세계관(지금은 '떡' 하나. 나중에 '빵' 같은 세계관 묶음을 더할 수 있게 한곳에 모아 둬요) ----------------
  //  factions: 적 종류(진영). from: 이 스테이지부터 등장(그 뒤로는 계속 섞여서 나와요)
  //  boss / mini: 스테이지 보스·작은 보스 종류(enemies 항목 이름), summon: 보스가 부르는 졸개
  //  music: 스테이지 배경 테마(0~9)마다 틀 배경음 곡 이름(audio.js TRACKS)
  world: {
    id: 'ttok',
    title: '찰떡방위대',
    subtitle: '곰팡이 군단으로부터 떡을 지켜라!',
    factions: [
      { id: 'mold', name: '곰팡이 군단', from: 1, boss: 'boss', mini: 'miniboss', summon: 'blob', newestBoost: 1 },
      { id: 'rat', name: '방앗간 쥐', from: 11, boss: 'ratboss', mini: 'ratmini', summon: 'rat', newestBoost: 1.5 },
      { id: 'stale', name: '굳은 떡', from: 21, boss: 'staleboss', mini: 'stalemini', summon: 'crumbbit', newestBoost: 1.5 },
      { id: 'magpie', name: '까치', from: 31, boss: 'magpieboss', mini: 'magpiemini', summon: 'magpie', newestBoost: 1.5 },
      { id: 'wisp', name: '도깨비불', from: 41, boss: 'wispboss', mini: 'wispmini', summon: 'wisp', newestBoost: 1.5 },
    ],
    music: ['main', 'main', 'field', 'field', 'field', 'field', 'night', 'main', 'night', 'night'],
  },


  // ---------------- 난이도(생존 시간에 따라 올라감) ----------------
  difficulty: {
    stepSeconds: 30, // 이 시간마다 난이도가 1단계 올라가요(중간값도 부드럽게 반영)
    // 떡의 레벨이 levelStart 를 넘으면 곰팡이가 레벨마다 조금씩 더 강해져요(떡이 너무 강해져도 긴장감 유지)
    levelStart: 25,
    hpPerLevel: 0.07, // 레벨당 체력 +7%
    speedPerLevel: 0.004, // 레벨당 속도 +0.4%
    speedMaxBonus: 0.5, // 속도 보너스 상한(+50%)
    damagePerLevel: 0.055, // 레벨당 주는 피해 +5.5%
    damageMaxBonus: 6, // 피해 보너스 상한(+600%)
    countPerLevel: 0.08, // 레벨당 한 번에 나오는 수 증가
    intervalPerLevel: 0.02, // 레벨당 등장 간격 단축
  },

  // ---------------- 스테이지(한 판 = 스테이지 N, 레벨 1부터 상한까지) ----------------
  //  스테이지는 100개. 10스테이지마다 레벨 상한이 10씩 올라요. 상한 레벨에 도달하면 스테이지 보스가 나오고,
  //  보스를 쓰러뜨리면 스테이지 클리어(처음 클리어하면 포인트 지급).
  //  상한 레벨이 되기 전이라도 timeLimit 초가 지나면 스테이지 보스가 강제로 나와요.
  //  레벨 10, 20, … 마다 작은 왕곰팡이가 나오고, 쓰러뜨리면 '특수 강화 카드'를 줘요.
  stage: {
    count: 50,
    blockSize: 10, // 스테이지 10개가 한 묶음(레벨 상한·적 종류·배경음이 묶음마다 바뀌어요)
    levelStep: 10, // 묶음마다 레벨 상한이 이만큼 올라요(1~10 → Lv10, 11~20 → Lv20, … 41~50 → Lv50)
    // 묶음마다 필요 경험치 배율(걸리는 시간 조절). 1~10, 11~20, … 41~50 순서
    xpMul: [1.5, 0.65, 1.0, 0.75, 0.6],
    // 상자 받는 스테이지(처음 클리어할 때만): 묶음(10스테이지)의 3·6·9번째는 떡 상자, 10의 배수는 황금 상자
    boxStages: [3, 6, 9],
    timeLimit: 600, // 10분(초)
    miniBossEvery: 10, // 이 레벨마다 작은 왕곰팡이
    // 스테이지가 올라갈 때마다 곰팡이가 강해지는 정도(스테이지 1은 ×1)
    hpPerStage: 0.06,
    speedPerStage: 0.005,
    damagePerStage: 0.016,
    earlyXp: [0.8, 0.9, 1.0], // 1·2·3스테이지는 레벨이 더 빨리 올라서 짧게(약 2~3분) 끝나요
    parTimeEarly: [140, 170, 200], // 1·2·3스테이지의 ★2 기준 시간(초)
    easing: [0.8, 1, 1, 1, 1], // 묶음마다 적 체력·공격력 배율(처음 스테이지는 부드럽게)
    // 곰팡이(적) 수 배율: 1스테이지 [첫 값] → 마지막 스테이지 [끝 값]로 서서히 줄어요(평균 약 1.3배)
    countMul: [1.5, 1.1],
    // 별점(3점 만점): ★1 클리어, ★2 기준 시간 안에 클리어, ★3 기준 시간 안 + 맞은 횟수가 기준 이하
    //  포인트는 별 수에 따라 [0개, 1개, 2개, 3개]일 때 이만큼. 별이 늘면 늘어난 만큼의 차액을 받아요.
    starPoints: [0, 5, 6, 8],
    parTime: [260, 300, 440, 440, 420], // 묶음마다 ★2 기준 시간(초)
    parHits: [12, 14, 30, 30, 32], // ★3 기준 맞은 횟수
  },

  // ---------------- 적 등장 규칙 ----------------
  //  아래 '단계'는 difficulty.stepSeconds 마다 1씩 올라가는 값이에요.
  spawn: {
    baseInterval: 0.9, // 시작할 때 등장 간격
    intervalDecay: 0.955, // 단계마다 간격에 곱함(작을수록 빨리 촘촘해짐)
    minInterval: 0.2, // 등장 간격 하한
    batchBase: 1, // 한 번에 나오는 수(시작)
    batchPerStep: 0.12, // 단계마다 한 번에 나오는 수 증가량
    speedPerStep: 0.03, // 단계마다 적 속도 +3%
    hpPerStep: 0.08, // 단계마다 적 체력 +8%
    maxEnemies: 450, // 동시에 존재할 수 있는 최대 적 수
    spawnMargin: 40, // 화면 가장자리에서 이만큼 바깥에서 등장
    despawnDistance: 1300, // 떡에게서 이만큼 멀어진 적은 정리(지나가 버린 포자 등)
    separation: 0.6, // 추적형끼리 밀어내는 힘(0이면 겹침)
  },

  // ---------------- 보스(왕곰팡이) ----------------
  //  작은 왕곰팡이: 레벨 10마다 / 스테이지 보스(왕곰팡이): 상한 레벨(또는 10분)에 등장. 체력 수치는 enemies.miniboss / enemies.boss.
  boss: {
    // 10스테이지 묶음마다 보스 체력 배율(낮은 스테이지의 보스는 약하게)
    hpByDecade: [0.4, 0.6, 0.6, 0.9, 1.0], // 묶음마다 보스 체력 배율(낮은 스테이지의 보스는 약하게)
    damageByDecade: [0.55, 0.8, 0.9, 1, 1], // 묶음마다 보스 공격력 배율
    hpPerMini: 0.12, // 작은 왕곰팡이가 한 스테이지에서 나올 때마다 체력 +12%
    bannerTime: 3, // 등장·처치 안내 글자 시간
    spawnSlow: 2.2, // 보스가 있는 동안 일반 적 등장 간격 배율(1보다 크면 덜 나옴)
    bombFraction: 0.12, // 폭탄 아이템이 깎는 보스 체력 비율(한 방에 안 죽게)
    summon: { every: 6, count: 4, type: 'blob' }, // 스테이지 보스 졸개 소환
    charge: { every: 9, telegraph: 1.0, duration: 0.7, speed: 420 }, // 스테이지 보스 돌진(먼저 빨간 경고가 떠요)
    // 보스 고유 기술(진영마다 하나씩). 모든 기술은 먼저 경고(바닥 표시·몸 빛남)가 떠서 피할 틈이 있어요.
    //  every: 기술을 쓰는 간격(초), cast: 쓰기 전 힘을 모으는 시간. damage 는 보스 공격력에 대한 배율.
    skills: {
      mold: { id: 'sporeburst', name: '포자 폭발', every: 10, cast: 0.9, rings: 2, count: 14, speed: 150, damage: 0.5 },
      rat: { id: 'ratwave', name: '쥐떼 행렬', every: 11, cast: 1.0, warn: 1.3, count: 9, band: 80, speed: 330 },
      stale: {
        id: 'slam', name: '내리치기', every: 9, cast: 0.9, slams: 3, radius: 150, warn: 1.0, damage: 1.4,
        armorEvery: 22, armorTime: 4.5, armorMul: 0.3, vulnTime: 2.2, vulnMul: 1.4, // 돌 갑옷(피해 감소) → 깨진 틈(피해 증가)
      },
      magpie: { id: 'feathers', name: '깃털 폭풍', every: 9, cast: 0.8, volleys: 2, count: 9, spread: 1.1, speed: 250, damage: 0.5, stealEvery: 3, stealShare: 0.35 },
      wisp: { id: 'firerain', name: '불꽃 비', every: 10, cast: 1.0, count: 9, warn: 1.1, radius: 58, spread: 330, damage: 1.1 },
    },
    miniSkill: { everyMul: 1.5, countMul: 0.6 }, // 작은 보스는 덜 자주, 더 적게
    mini: {
      summon: { every: 9, count: 2, type: 'blob' },
      charge: { every: 11, telegraph: 1.0, duration: 0.6, speed: 360 },
      rewardGems: 5,
      rewardGemValue: 8,
    },
    rewardGems: 8, // 스테이지 보스 처치 보상 구슬 수
    rewardGemValue: 10, // 구슬 하나의 경험치
    healDrop: true, // 처치하면 회복 아이템을 떨굼
  },

  // ---------------- 경험치와 레벨업 ----------------
  //  레벨업에 필요한 경험치 = base + linear × (레벨-1) ^ power
  // 이어 하기: 하던 판을 몇 초마다 저장할지
  resume: { autosaveEvery: 10 },

  xp: {
    base: 3,
    linear: 3,
    power: 1.25, // (예전 4 / 4.5 / 1.35 → 레벨업이 훨씬 빨라졌어요. 후반에도 안 느려져요)
    gainMul: 1.25, // 얻는 경험치 배율(구슬 값에 곱해요)
    levelUpHeal: 10, // 레벨업할 때 회복되는 체력
    levelUpLockout: 0.45, // 레벨업 카드가 뜬 직후 이 시간 동안은 눌러도 선택 안 됨(실수 방지)
    gemMagnet: 44, // 경험치 구슬이 끌려오기 시작하는 거리(획득 범위에 더해짐)
    gemSpeed: 560, // 끌려올 때 속도
    maxGems: 260, // 맵에 동시에 있을 수 있는 구슬 수(넘으면 바로 경험치로 들어와요)
    gemRadius: 7,
    // 처음 몇 스테이지의 첫 30초: 구슬을 더 많이 줘서 첫 레벨업이 빨리 와요(손맛)
    opening: { maxStage: 3, time: 30, mul: 1.8, startGems: 6 },
  },

  // ---------------- 아이템 ----------------
  items: {
    spawnInterval: 5, // 아이템 등장 간격
    firstSpawnDelay: 3, // 게임 시작 후 첫 아이템까지 시간
    lifeTime: 9, // 맵에 머무는 시간
    blinkBefore: 2, // 사라지기 전 깜빡이는 시간
    radius: 15,
    maxOnMap: 4,
    edgeMargin: 50, // 화면 가장자리에서 떨어진 거리(아이템은 지금 보이는 화면 안에 나와요)
    topMargin: 240, // 위쪽 정보(HUD)·보스 체력바 영역은 피해서 등장
    bottomMargin: 120,
    // weight: 나올 확률 비율(클수록 자주), duration: 효과 시간(초)
    types: {
      bomb: { name: '떡 폭탄', weight: 2, color: '#ffb4a2', radius: 190, damage: 999 },
      ice: { name: '얼음 동동', weight: 2, color: '#a8dcf0', duration: 3 },
      shield: { name: '시루 방패', weight: 2, color: '#ffe08a', duration: 5 },
      speed: { name: '바람 신발', weight: 2, color: '#b5ead7', duration: 5, multiplier: 1.6 },
      heal: { name: '꿀 간식', weight: 2, color: '#ffc4d6', amount: 30 },
      rapid: { name: '쫀득 연사', weight: 2, color: '#f9bd7d', duration: 6, fireRateMultiplier: 2.2 },
      multi: { name: '꼬치 세 갈래', weight: 2, color: '#d6c3f2', duration: 6, extraProjectiles: 2 },
      slow: { name: '조청 늪', weight: 2, color: '#e3b77f', duration: 5, enemySpeedMultiplier: 0.45 },
      magnet: { name: '자석', weight: 2, color: '#ff9fb5', range: 700 }, // 주변 경험치 구슬을 전부 끌어당겨요
      tteokbokki: { name: '떡볶이', weight: 2, color: '#ff7a59', duration: 8, healPct: 15, damageMul: 1.3 }, // 체력 회복 + 매운맛(공격 세짐)
    },
  },

  // ---------------- 특수 스킬(단축키·버튼, 쿨타임) ----------------
  //  unlockLevels 의 레벨에 도달하면 레벨업 카드가 '스킬 3장 중 1장'으로 바뀌어요(이미 가진 스킬은 빠짐).
  //  PC: 1·2·3 키(스페이스 = 첫 스킬) / 모바일: 화면 오른쪽 아래 둥근 버튼.
  //  새 스킬 추가: src/skills/ 에 파일 하나 + src/skills/index.js 에 등록 + 여기에 항목.
  skills: {
    maxSlots: 4,
    unlockLevels: [5, 10, 15, 20],
    firstCooldown: 4, // 스킬을 얻은 뒤 처음 쓸 수 있을 때까지 시간

    // 꽃잎 회오리: 떡 주위에 꽃잎이 휘몰아쳐 곰팡이를 밀어내고 계속 때려요(위기 탈출용)
    petals: {
      name: '꽃잎 회오리',
      desc: '꽃잎이 휘몰아쳐 곰팡이를 밀어내며 때려요',
      color: '#ffb4c8',
      cooldown: 17,
      duration: 4,
      radius: 150, // 회오리 크기
      damage: 10, // 한 번 틱당 피해
      tick: 0.3,
      push: 260, // 곰팡이를 밀어내는 속도
      petals: 8, // 꽃잎 수
    },

    // 시간 멈춤: 곰팡이가 모두 얼어붙고, 그동안 떡은 더 빠르게 공격해요
    timestop: {
      name: '시간 멈춤',
      desc: '곰팡이가 얼어붙고 떡은 더 빨리 공격해요',
      color: '#a8dcf0',
      cooldown: 27,
      duration: 3,
      haste: 1.5, // 멈춘 동안 공격 속도 배율
    },

    // 떡메치기: 커다란 떡메로 땅을 세 번 내리쳐요. 충격파가 퍼지며 주변을 크게 때려요(보스에게도 효과)
    mallet: {
      name: '떡메치기',
      desc: '떡메로 땅을 내리쳐 큰 충격파를 세 번 일으켜요',
      color: '#c9a27e',
      cooldown: 22,
      duration: 1.3, // 연타가 이어지는 시간(충격파 3번 + 퍼지는 모습)
      hits: 3, // 충격파 횟수
      radius: 270, // 충격파가 퍼지는 거리
      damage: 42, // 한 번당 피해
      stun: 0.7, // 맞은 곰팡이가 멈추는 시간
    },

    // 거대 떡: 크게 부풀어 올라 부딪힌 곰팡이를 짓누르고, 그동안은 피해를 받지 않아요
    giant: {
      name: '거대 떡',
      desc: '크게 부풀어 부딪힌 곰팡이를 짓눌러요(피해 없음)',
      color: '#ffe08a',
      cooldown: 31,
      duration: 5,
      scale: 1.7, // 커지는 배율
      speedMul: 1.15,
      slamDamage: 18, // 부딪힐 때 피해
      slamCooldown: 0.35, // 같은 곰팡이를 다시 짓누르기까지 시간
    },

    // 불꽃놀이: 곰팡이들 머리 위로 불꽃을 쏘아 올려 펑펑 터뜨려요(넓게 흩어진 적에게 강함)
    firework: {
      name: '불꽃놀이',
      desc: '불꽃을 쏘아 올려 곰팡이 위에서 펑펑 터뜨려요',
      color: '#ffb36b',
      cooldown: 20,
      duration: 1.8, // 불꽃을 쏘는 시간
      rockets: 9, // 불꽃 수
      radius: 95, // 터지는 크기
      damage: 34,
      flight: 0.35, // 날아가는 시간
    },

    // 번개: 곰팡이 여러 마리에게 번개가 연달아 내리꽂혀요(큰 곰팡이·보스에게 강함)
    lightning: {
      name: '번개',
      desc: '곰팡이 여럿에게 번개가 연달아 내리꽂혀요',
      color: '#ffe45c',
      cooldown: 19,
      strikes: 8, // 번개 수
      interval: 0.11, // 번개 사이 시간
      damage: 63,
      chain: 70, // 맞은 곳 주변에 퍼지는 크기(피해 절반)
      stun: 0.5,
      range: 520, // 이 거리 안의 곰팡이를 노려요
    },

    // 별똥 소나기: 떡 주위에 별똥별이 쏟아져요. 떨어질 자리는 먼저 표시돼요
    meteor: {
      name: '별똥 소나기',
      desc: '떡 주위에 별똥별이 쏟아져 쾅쾅 터져요',
      color: '#ff8a5c',
      cooldown: 24,
      duration: 3.2, // 쏟아지는 시간
      interval: 0.17, // 별똥별 간격
      radius: 85, // 터지는 크기
      damage: 39,
      fall: 0.55, // 표시된 뒤 떨어지는 데 걸리는 시간
      spread: 340, // 떡 주위 이 거리 안에 떨어져요
    },

    // 꿀 약: 달콤한 꿀 기운으로 체력을 크게 채워요(가득이면 보호막으로)
    nectar: {
      name: '꿀 약',
      desc: '체력을 크게 채우고 잠깐 안전해져요',
      color: '#ffb0cc',
      cooldown: 29,
      duration: 1.6,
      heal: 30, // 최대 체력의 % 회복
      safe: 1.0, // 잠깐 무적 시간
    },

    // 꿀 소용돌이: 곰팡이 무리 한가운데에 소용돌이를 만들어 끌어당기며 때려요
    vortex: {
      name: '꿀 소용돌이',
      desc: '곰팡이를 한곳으로 끌어모아 계속 때려요',
      color: '#b56cff',
      cooldown: 26,
      duration: 3.2,
      radius: 240,
      pull: 240, // 끌어당기는 속도
      damage: 10,
      tick: 0.3,
      range: 520, // 이 거리 안의 곰팡이 쪽에 만들어요
    },

    // 서리 폭풍: 차가운 바람이 퍼지며 곰팡이를 꽁꽁 얼려요(보스는 느려져요)
    frost: {
      name: '서리 폭풍',
      desc: '차가운 바람으로 곰팡이를 꽁꽁 얼려요',
      color: '#8fdcff',
      cooldown: 26,
      duration: 0.9, // 바람이 퍼지는 시간
      radius: 320,
      damage: 24,
      freeze: 2, // 얼어붙는 시간
    },
  },

  // ---------------- 레벨업 강화 카드 ----------------
  //  레벨업할 때 카드 3장 중 1장을 골라요. 등급 확률은 rarities 의 weight 비율.
  //  각 강화의 values 는 [일반, 희귀, 영웅] 일 때의 세기이고, 0이면 그 등급에서는 나오지 않아요.
  //  text 의 {v} 는 values 로 바뀌어요. maxLevel 번까지만 고를 수 있어요.
  //  새 강화 추가: 여기에 항목 → upgrades.js applyUpgrade 에 효과 한 줄.
  upgrades: {
    choices: 3, // 한 번에 보여주는 카드 수
    special: { name: '특수', color: '#e0a020' }, // 스킬 카드 표시
    weaponGain: [1, 1, 2], // 무기 카드: [일반, 희귀, 영웅] 일 때 올라가는 무기 레벨(영웅은 한 번에 2레벨)
    // 모든 강화를 최대로 올려서 고를 카드가 모자랄 때만 나오는 '보너스' 카드(15종에는 안 세요)
    fallback: {
      xpbag: { kind: '보너스', name: '떡고물 한 아름', text: '경험치 {v}% 즉시 획득', values: [40, 60, 100] },
      barrier: { kind: '보너스', name: '든든 방패', text: '보호막 최대 체력의 {v}%', values: [20, 30, 50] },
    },
    // 작은 왕곰팡이를 쓰러뜨리면 3장 중 1장을 고르는 '특수 강화 카드'(일반 카드보다 훨씬 세요)
    specials: {
      hp: { name: '든든 떡피', text: '최대 체력 +{v} · 체력 가득 회복', value: 60 },
      atk: { name: '불꽃 고명', text: '모든 무기 공격력 +{v}%', value: 35 },
      spd: { name: '번개 손', text: '모든 무기 공격 속도 +{v}%', value: 30 },
      weapon: { name: '무기 대각성', text: '가진 무기를 전부 +{v}레벨', value: 1 },
      skill: { name: '스킬 폭발', text: '스킬 쿨타임 즉시 초기화 · 스킬 가속 +{v}%', value: 20 },
      guard: { name: '황금 방패', text: '받는 피해 -{v}% · 보호막 가득', value: 10 },
      xp: { name: '떡고물 폭탄', text: '경험치 {v}% 즉시 획득', value: 70 },
    },
    luckBonus: [0, 0.3, 0.1], // 영구 능력치 '행운' 1레벨마다 [일반, 희귀, 영웅] 확률 가중치에 더해지는 값
    rarities: [
      { id: 'common', name: '일반', weight: 70, color: '#a4857a' },
      { id: 'rare', name: '희귀', weight: 25, color: '#5fa8e0' },
      { id: 'epic', name: '영웅', weight: 5, color: '#e070c0' },
    ],
    list: {
      // --- 장비(떡 테마) ---
      ttokpi: { kind: '장비', name: '떡피', text: '최대 체력 +{v}', values: [14, 24, 40], maxLevel: 15 },
      gomul: { kind: '장비', name: '고물', text: '획득 범위 +{v}', values: [12, 20, 32], maxLevel: 10 },
      chamgireum: { kind: '장비', name: '참기름', text: '이동 속도 +{v}%', values: [6, 10, 16], maxLevel: 8 },
      gomyeong: { kind: '장비', name: '고명', text: '모든 무기 공격력 +{v}%', values: [14, 24, 40], maxLevel: 15 },
      ssuk: { kind: '장비', name: '쑥 방패', text: '받는 피해 -{v}%', values: [3, 5, 8], maxLevel: 8 },
      kkae: { kind: '장비', name: '깨소금', text: '치명타 확률 +{v}%(피해 2배)', values: [4, 7, 12], maxLevel: 8 },
      // --- 능력 ---
      atkspd: { kind: '능력', name: '재빠른 손', text: '모든 무기 공격 속도 +{v}%', values: [10, 16, 26], maxLevel: 12 },
      shots: { kind: '능력', name: '여러 갈래', text: '떡꼬치 발사체 +{v}', values: [0, 1, 2], maxLevel: 6 },
      pierce: { kind: '능력', name: '꿰뚫는 알갱이', text: '떡꼬치 관통 +{v}', values: [0, 1, 2], maxLevel: 6 },
      range: { kind: '능력', name: '멀리 던지기', text: '모든 무기 사거리 +{v}%', values: [10, 18, 30], maxLevel: 8 },
      skillcd: { kind: '능력', name: '스킬 가속', text: '스킬 쿨타임 회복 +{v}%', values: [8, 14, 22], maxLevel: 8 },
      // --- 생존 ---
      regen: { kind: '생존', name: '말랑 숨결', text: '체력이 초당 {v} 회복', values: [0.4, 0.7, 1.2], maxLevel: 8 },
      dodge: { kind: '생존', name: '날쌘 몸놀림', text: '맞은 뒤 무적 시간 +{v}%', values: [10, 18, 30], maxLevel: 6 },
      // --- 전투 보조(새로 추가) ---
      killheal: { kind: '생존', name: '떡즙', text: '곰팡이를 잡을 때마다 체력 {v} 회복', values: [0.15, 0.25, 0.45], maxLevel: 8 },
      critdmg: { kind: '능력', name: '치명 강타', text: '치명타 피해 +{v}%(기본 2배)', values: [20, 35, 60], maxLevel: 8 },
      shieldregen: { kind: '생존', name: '말랑 방패', text: '보호막이 5초에 최대 체력 {v}%씩 차올라요', values: [2, 3, 5], maxLevel: 5 },
      bossbane: { kind: '능력', name: '곰팡이 사냥꾼', text: '보스·큰 곰팡이에게 피해 +{v}%', values: [10, 18, 30], maxLevel: 8 },
      itemrate: { kind: '간식', name: '간식 상자', text: '아이템이 {v}% 더 자주 나와요', values: [8, 14, 24], maxLevel: 6 },
      // --- 계열 전용(근접·원거리·탱커) ---
      meleesize: { kind: '능력', name: '넓은 휘두르기', text: '근접 무기·스킬 범위 +{v}%', values: [8, 14, 24], maxLevel: 6 },
      blast: { kind: '능력', name: '큰 폭발', text: '폭발·웅덩이 범위 +{v}%', values: [8, 14, 24], maxLevel: 6 },
      thorns: { kind: '생존', name: '가시 갑옷', text: '맞으면 주변 적에게 피해 {v}', values: [6, 10, 16], maxLevel: 6 },
      levelbarrier: { kind: '생존', name: '레벨업 방패', text: '레벨업할 때 보호막 최대 체력의 {v}%', values: [4, 7, 12], maxLevel: 5 },
      // --- 성장 ---
      gain: { kind: '성장', name: '떡고물 주머니', text: '얻는 경험치 +{v}%', values: [8, 14, 24], maxLevel: 10 },
      // --- 간식(반복해서 고를 수 있음) ---
      heal: { kind: '간식', name: '말랑 간식', text: '체력 {v}% 회복', values: [25, 40, 70], maxLevel: 99 },
    },
  },

  // ---------------- 영구 능력치(스탯 5 + 장비 5, 모든 스테이지에서 공유) ----------------
  //  스테이지를 처음 클리어하면 포인트를 받고, '떡 장비' 화면에서 포인트 1개로 한 칸을 1레벨 올려요.
  //  per: 레벨 1당 오르는 값. 새 스테이지를 시작할 때마다 강화 카드·스킬은 초기화되지만 이건 그대로예요.
  //  효과를 바꾸려면 per 와 text 만 고치면 돼요(적용은 meta.js applyGear).
  meta: {
    maxLevel: 40, // (예전 25 → 40: 레벨당 효과를 낮춰 최대 효과는 그대로. 별 3개로 50스테이지를 다 깨야 딱 만렙)
    cost: 1, // 한 번 올릴 때 드는 포인트
    items: [
      { id: 'str', group: 'stat', name: '힘', glyph: '힘', color: '#ff9fa8', per: 1.9, text: '공격력 +{v}%', unit: '%' },
      { id: 'agi', group: 'stat', name: '민첩', glyph: '민', color: '#8fd6bc', per: 0.75, text: '이동 속도 +{v}%', unit: '%' },
      { id: 'vit', group: 'stat', name: '체력', glyph: '체', color: '#ffb4c8', per: 2.5, text: '최대 체력 +{v}', unit: '' },
      { id: 'luck', group: 'stat', name: '행운', glyph: '운', color: '#ffe08a', per: 0.5, text: '치명타 +{v}% · 좋은 카드 확률↑', unit: '%' },
      { id: 'wis', group: 'stat', name: '지혜', glyph: '지', color: '#a8dcf0', per: 1.25, text: '경험치 +{v}%', unit: '%' },
      { id: 'hat', group: 'gear', name: '고깔 모자', icon: 'hat', color: '#c3a6ec', per: 1.25, text: '시작할 때 보호막 최대 체력의 {v}%', unit: '%' },
      { id: 'shirt', group: 'gear', name: '비단 저고리', icon: 'shirt', color: '#ffb4a2', per: 0.5, text: '받는 피해 -{v}%', unit: '%' },
      { id: 'pants', group: 'gear', name: '솜바지', icon: 'pants', color: '#9fd48c', per: 0.05, text: '체력이 초당 {v} 회복', unit: '' },
      { id: 'shoes', group: 'gear', name: '꽃신', icon: 'shoes', color: '#f9bd7d', per: 1.9, text: '획득 범위 +{v}', unit: '' },
      { id: 'weapon', group: 'gear', name: '떡메 방망이', icon: 'weapon', color: '#c9a27e', per: 1.25, text: '공격 속도 +{v}%', unit: '%' },
    ],
  },

  // ---------------- 스테이지 배경(5스테이지마다 바뀌는 떡 테마, 밝은 파스텔) ----------------
  //  deco: 바닥에 흩뿌려지는 무늬 종류(themes.js 가 그려요)
  themes: [
    { name: '말랑마을 방앗간', deco: 'dot', bg: '#fbeee4', ink: '#f5ddd0', outside: '#ecd3c6', edge: '#e6c2b2', swatch: '#ffd9c7' },
    { name: '팥고물 밭', deco: 'bean', bg: '#f7e4e1', ink: '#dcaaaa', outside: '#e8cbc8', edge: '#d9b0ad', swatch: '#f2bcbc' },
    { name: '쑥 언덕', deco: 'leaf', bg: '#eaf3df', ink: '#bfd9a0', outside: '#d6e6c6', edge: '#b9d3a0', swatch: '#cfe8ad' },
    { name: '콩가루 들판', deco: 'kinako', bg: '#fbf1d6', ink: '#ecd49a', outside: '#f0e1b8', edge: '#e3cd96', swatch: '#f6dfa0' },
    { name: '송편 찜솥', deco: 'steam', bg: '#eaf4ec', ink: '#c6e0cc', outside: '#d9ebdd', edge: '#bcd9c3', swatch: '#cdebd3' },
    { name: '꿀 시럽 호수', deco: 'wave', bg: '#fbe9c4', ink: '#f1cd86', outside: '#f2d9a3', edge: '#e6c27c', swatch: '#f6d27a' },
    { name: '흑임자 숲', deco: 'seed', bg: '#ece7ee', ink: '#a79eb0', outside: '#d9d1de', edge: '#bdb2c6', swatch: '#c8bfd2' },
    { name: '딸기 설기 정원', deco: 'flower', bg: '#fde6ec', ink: '#f2b0c2', outside: '#f3d0da', edge: '#e8b3c3', swatch: '#fbc4d2' },
    { name: '무지개떡 언덕', deco: 'stripe', bg: '#fdf3e8', ink: '#f3e2d2', outside: '#f3e2d2', edge: '#e6c9b0', swatch: '#ffe0b8' },
    { name: '별빛 떡나라', deco: 'star', bg: '#eceaf8', ink: '#c6c0ea', outside: '#dcd8f0', edge: '#b9b2e0', swatch: '#d4cff5' },
  ],

  // ---------------- 광고·인앱결제 자리(지금은 꺼짐, docs/monetization.md) ----------------
  monetize: {
    adsEnabled: false,
    iapEnabled: false,
    ads: { extraBox: { reward: { normal: 1 } } }, // 보상형 광고 자리
    products: { noads: { reward: {} }, supporter: { reward: { gold: 3 } } }, // 한 번만 사는 상품(예시)
  },

  // ---------------- 떡 상자·꾸미기(겉모습만 바뀌는 수집 요소, 결제 없이 플레이로만 얻어요) ----------------
  //  스테이지를 클리어하면 떡 상자 1개, 별 3개로 클리어하면 황금 상자도 1개. 오늘의 시루(하루 한 번)에서도 받아요.
  //  pity: 이 횟수 안에 희귀 이상이 한 번은 꼭 나와요(천장). 황금 상자는 희귀 이상이 확정이에요.
  //  pos: 꾸미기가 붙는 곳(top 머리 위 / side 머리 옆 / eyes 눈 / back 등 뒤)
  cosmetics: {
    pity: 10, // 떡 상자를 이 횟수 안에 열면 희귀 이상이 한 번은 나와요
    goldPity: 3, // 황금 상자를 이 횟수 안에 열면 전설이 한 번은 나와요
    weights: { common: 70, rare: 25, epic: 5 }, // 떡 상자
    goldWeights: { rare: 50, epic: 35, legend: 15 }, // 황금 상자(전설은 여기서만)
    // stat: 입고 있을 때 붙는 능력치(영웅·전설만). xp 경험치% · armor 받는 피해 감소% · speed 이동 속도% · dmg 공격력% ·
    //   skillcd 스킬 쿨타임% · pickup 획득 범위 · crit 치명타% · levelHeal 레벨업 회복 · hpPct 최대 체력% · regen 초당 회복
    items: [
      { id: 'ribbon', name: '분홍 리본', rarity: 'common', pos: 'side' },
      { id: 'flower', name: '꽃핀', rarity: 'common', pos: 'side' },
      { id: 'starpin', name: '별 머리핀', rarity: 'common', pos: 'side' },
      { id: 'heartpin', name: '하트 핀', rarity: 'common', pos: 'side' },
      { id: 'glasses', name: '동글 안경', rarity: 'common', pos: 'eyes' },
      { id: 'cherry', name: '체리 핀', rarity: 'common', pos: 'side' },
      { id: 'clover', name: '네잎클로버 핀', rarity: 'common', pos: 'side' },
      { id: 'bandaid', name: '코 반창고', rarity: 'common', pos: 'face' },
      { id: 'cloud', name: '구름 모자', rarity: 'rare', pos: 'top' },
      { id: 'catear', name: '고양이 귀', rarity: 'rare', pos: 'top' },
      { id: 'bunny', name: '토끼 귀', rarity: 'rare', pos: 'top' },
      { id: 'flowercrown', name: '꽃관', rarity: 'rare', pos: 'top' },
      { id: 'bearear', name: '곰돌이 귀', rarity: 'rare', pos: 'top' },
      { id: 'sunflower', name: '해바라기 꽃', rarity: 'rare', pos: 'side' },
      { id: 'towel', name: '방앗간 수건', rarity: 'rare', pos: 'top' },
      { id: 'crown', name: '금빛 왕관', rarity: 'epic', pos: 'top', stat: { xp: 8 } },
      { id: 'halo', name: '무지개 후광', rarity: 'epic', pos: 'top', stat: { armor: 5 } },
      { id: 'wings', name: '별빛 날개', rarity: 'epic', pos: 'back', stat: { speed: 6 } },
      { id: 'cape', name: '별빛 망토', rarity: 'epic', pos: 'back', stat: { dmg: 7 } },
      { id: 'wizardhat', name: '마법사 모자', rarity: 'epic', pos: 'top', stat: { skillcd: 8 } },
      { id: 'moonbunny', name: '달토끼 귀', rarity: 'legend', pos: 'top', stat: { speed: 8, pickup: 25 } },
      { id: 'phoenix', name: '불꽃 깃털관', rarity: 'legend', pos: 'top', stat: { dmg: 10, crit: 4 } },
      { id: 'galaxy', name: '은하수 왕관', rarity: 'legend', pos: 'top', stat: { xp: 12, levelHeal: 10 } },
      { id: 'goldsiru', name: '황금 시루관', rarity: 'legend', pos: 'top', stat: { hpPct: 12, regen: 0.5 } },
    ],
  },

  // ---------------- 선물(환영 선물 + 처음 달성할 때 받는 기념 선물) ----------------
  //  cond: stage(스테이지 클리어) · star3(별 3개 처음 달성) · stars(모은 별 수) · cos(모은 꾸미기 수) · gearmax(장비 한 칸 만렙) · allclear(전부 클리어)
  gifts: {
    welcome: { normal: 2, gold: 1 },
    milestones: [
      { id: 'clear1', text: '1스테이지 첫 클리어', cond: 'stage', n: 1, normal: 1, gold: 0 },
      { id: 'star3', text: '처음으로 별 3개 달성', cond: 'star3', n: 1, normal: 1, gold: 0 },
      { id: 'clear5', text: '5스테이지 클리어', cond: 'stage', n: 5, normal: 1, gold: 0 },
      { id: 'stars30', text: '별 30개 모으기', cond: 'stars', n: 30, normal: 0, gold: 1 },
      { id: 'cos10', text: '꾸미기 10종 모으기', cond: 'cos', n: 10, normal: 0, gold: 1 },
      { id: 'gearmax', text: '장비 한 칸 만렙', cond: 'gearmax', n: 1, normal: 0, gold: 1 },
      { id: 'allclear', text: '50스테이지 올클리어', cond: 'allclear', n: 50, normal: 0, gold: 2 },
    ],
  },

  // ---------------- 계열 시너지(근접 / 원거리 / 탱커) ----------------
  //  무기·스킬·강화 카드에 계열이 붙어 있어요. 한 계열을 thresholds 개수만큼 모으면 1단계, 2단계 보너스가 열려요.
  //  (같은 항목을 여러 번 올려도 1개로 셉니다. 어느 계열도 아닌 공통 항목은 세지 않아요)
  synergy: {
    thresholds: [3, 6],
    classes: {
      melee: { name: '근접', color: '#ff8a7a', b1: '근접 무기·스킬 공격력 +20%', b2: '피해를 받으면 주변 적을 밀쳐내요' },
      ranged: { name: '원거리', color: '#5fa8e0', b1: '사거리 +20%', b2: '발사체 +1 · 관통 +1 · 공격 속도 +10%' },
      tank: { name: '탱커', color: '#6fcf9a', b1: '최대 체력 +30%', b2: '보호막이 저절로 차올라요' },
    },
    weapons: { skewer: 'ranged', dango: 'melee', sikhye: 'ranged', songpyeon: 'ranged', sauce: 'ranged', garae: 'melee' },
    skills: {
      petals: 'melee', mallet: 'melee', firework: 'ranged', lightning: 'ranged', meteor: 'ranged', vortex: 'ranged',
      giant: 'tank', nectar: 'tank', frost: 'tank', // timestop 은 공통
    },
    cards: {
      kkae: 'melee', critdmg: 'melee', bossbane: 'melee', chamgireum: 'melee', meleesize: 'melee',
      atkspd: 'ranged', shots: 'ranged', pierce: 'ranged', range: 'ranged', blast: 'ranged',
      ttokpi: 'tank', ssuk: 'tank', regen: 'tank', dodge: 'tank', killheal: 'tank', shieldregen: 'tank', heal: 'tank', thorns: 'tank', levelbarrier: 'tank',
    }, // gomul·gomyeong·gain·skillcd·itemrate 는 공통
    biasPerItem: 0.25, // 이미 모은 계열의 카드가 나올 가중치(개수마다 +25%, 최대 +100%)
  },

  // ---------------- 소리(직접 합성한 음악·효과음: 저작권 걱정 없음) ----------------
  //  음악과 효과음은 외부 파일 없이 브라우저가 코드로 만들어 내요. 각각 켜기/끄기가 있어요.
  audio: {
    musicVolume: 0.32, // 음악 크기(0~1)
    sfxVolume: 0.7, // 효과음 크기(0~1)
    duckVolume: 0.35, // 일시정지·카드 선택 중 음악이 작아지는 비율
  },

  // ---------------- 성능 ----------------
  performance: {
    gridCellSize: 64, // 충돌 검사용 칸 크기
    enemyPoolSize: 500, // 미리 만들어 둘 적 수
    bulletPoolSize: 300, // 미리 만들어 둘 발사체 수
    maxEffects: 480, // 터짐 효과 최대 수
    maxFrameTime: 0.05, // 한 프레임 최대 시간(렉 걸려도 순간이동 방지)
  },
};
