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
    showFps: true, // 오른쪽 아래 FPS 표시
    stressKey: true, // F2 키로 곰팡이 100마리 소환(성능 시험용)
  },

  // ---------------- 플레이어(떡) ----------------
  player: {
    radius: 18, // 몸 크기
    speed: 210, // 이동 속도
    maxHp: 100, // 최대 체력
    invincibleTime: 0.8, // 맞은 뒤 무적 시간
    pickupRange: 26, // 아이템 획득 범위(몸 크기에 더해짐)
    mouseStopDistance: 4, // 마우스 목표 지점에 이만큼 가까우면 멈춤
  },

  // ---------------- 모바일 터치 ----------------
  touch: {
    stickRadius: 58, // 조이스틱을 이만큼 끌면 최고 속도
    deadZone: 0.12, // 이보다 조금 끌면 무시(손떨림 방지)
    zoneTop: 0.42, // 화면 높이의 이 비율보다 아래를 누르면 조이스틱(위쪽은 버튼 영역)
    tapMaxMove: 14, // 이 거리(px)보다 덜 움직이고 떼면 '톡 터치'(= 그 자리로 이동)
    tapMaxTime: 280, // 이 시간(ms)보다 짧게 떼면 '톡 터치'
    homeX: 104, // 조이스틱 기본 위치(왼쪽 아래) — 손대기 전 안내로 보여줌
    homeY: 830,
  },

  // ---------------- 자동 공격 ----------------
  weapon: {
    fireInterval: 0.42, // 발사 간격(작을수록 빠름)
    damage: 10, // 한 발 공격력
    projectiles: 1, // 한 번에 쏘는 발사체 수
    spreadAngle: 0.18, // 발사체가 여러 개일 때 사이 각도(라디안)
    range: 420, // 이 거리 안의 적만 조준
    bulletSpeed: 480,
    bulletRadius: 6,
    bulletLife: 1.2, // 발사체가 날아가는 최대 시간
  },

  // ---------------- 곰팡이 군단(적) ----------------
  //  startLevel: 이 레벨부터 등장
  //  weight / weightPerLevel: 등장 비율(레벨마다 weightPerLevel 만큼 늘어남)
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
      startLevel: 1,
      weight: 5,
      weightPerLevel: 0.2,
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
      startLevel: 1,
      weight: 4,
      weightPerLevel: 0.4,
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
      startLevel: 2,
      weight: 0.8,
      weightPerLevel: 0.5,
    },
  },

  // ---------------- 적 등장 규칙 ----------------
  spawn: {
    baseInterval: 0.9, // 1레벨 등장 간격
    intervalDecay: 0.86, // 레벨마다 간격에 곱함(작을수록 빨리 촘촘해짐)
    minInterval: 0.12, // 등장 간격 하한
    batchBase: 1, // 한 번에 나오는 수(1레벨)
    batchPerLevel: 0.5, // 레벨마다 한 번에 나오는 수 증가량
    speedPerLevel: 0.05, // 레벨마다 적 속도 +5%
    hpPerLevel: 0.12, // 레벨마다 적 체력 +12%
    maxEnemies: 450, // 동시에 존재할 수 있는 최대 적 수
    spawnMargin: 40, // 화면 가장자리에서 이만큼 바깥에서 등장
    despawnDistance: 1300, // 떡에게서 이만큼 멀어진 적은 정리(지나가 버린 포자 등)
    separation: 0.6, // 추적형끼리 밀어내는 힘(0이면 겹침)
  },

  // ---------------- 레벨(스테이지) ----------------
  level: {
    baseDuration: 30, // 1레벨 생존 시간
    durationPerLevel: 3, // 레벨마다 늘어나는 시간
    maxDuration: 90, // 최대 생존 시간
    clearDelay: 2, // 클리어 화면 보여주는 시간
    clearHeal: 15, // 클리어 시 회복량
  },

  // ---------------- 아이템 ----------------
  items: {
    spawnInterval: 5, // 아이템 등장 간격
    firstSpawnDelay: 3, // 레벨 시작 후 첫 아이템까지 시간
    lifeTime: 9, // 맵에 머무는 시간
    blinkBefore: 2, // 사라지기 전 깜빡이는 시간
    radius: 15,
    maxOnMap: 4,
    edgeMargin: 50, // 화면 가장자리에서 떨어진 거리(아이템은 지금 보이는 화면 안에 나와요)
    topMargin: 190, // 위쪽 정보(HUD) 영역은 피해서 등장
    bottomMargin: 120,
    // weight: 나올 확률 비율(클수록 자주), duration: 효과 시간(초)
    types: {
      bomb: { name: '폭탄', weight: 2, color: '#ffb4a2', radius: 190, damage: 999 },
      ice: { name: '얼음', weight: 2, color: '#a8dcf0', duration: 3 },
      shield: { name: '방어막', weight: 2, color: '#ffe08a', duration: 5 },
      speed: { name: '속도', weight: 2, color: '#b5ead7', duration: 5, multiplier: 1.6 },
      heal: { name: '회복', weight: 2, color: '#ffc4d6', amount: 30 },
      rapid: { name: '연사', weight: 2, color: '#f9bd7d', duration: 6, fireRateMultiplier: 2.2 },
      multi: { name: '세 갈래', weight: 2, color: '#d6c3f2', duration: 6, extraProjectiles: 2 },
      slow: { name: '조청', weight: 2, color: '#e3b77f', duration: 5, enemySpeedMultiplier: 0.45 },
    },
  },

  // ---------------- 성능 ----------------
  performance: {
    gridCellSize: 64, // 충돌 검사용 칸 크기
    enemyPoolSize: 500, // 미리 만들어 둘 적 수
    bulletPoolSize: 300, // 미리 만들어 둘 발사체 수
    maxEffects: 300, // 터짐 효과 최대 수
    maxFrameTime: 0.05, // 한 프레임 최대 시간(렉 걸려도 순간이동 방지)
  },
};
