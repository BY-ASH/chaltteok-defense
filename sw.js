// 자동으로 만든 파일(tools/make_sw.py): 오프라인 실행용 서비스 워커.
// 인터넷이 되면 항상 최신 파일을 받아 오고, 안 될 때는 저장해 둔 파일로 열어요.
const CACHE = 'chaltteok-9691658ff0';
const FILES = [
  './',
  './index.html',
  './privacy.html',
  './manifest.webmanifest',
  './src/audio.js',
  './src/camera.js',
  './src/closetUi.js',
  './src/collision.js',
  './src/config.js',
  './src/cosmetics.js',
  './src/decor.js',
  './src/drawUtil.js',
  './src/effects.js',
  './src/enemies.js',
  './src/enemyArt.js',
  './src/gameState.js',
  './src/gearUi.js',
  './src/gearWear.js',
  './src/guideData.js',
  './src/guideUi.js',
  './src/haptics.js',
  './src/i18n.js',
  './src/icons.js',
  './src/input.js',
  './src/items.js',
  './src/lang/en.js',
  './src/lang/ja.js',
  './src/lang/zh.js',
  './src/layouts.js',
  './src/level.js',
  './src/main.js',
  './src/meta.js',
  './src/monetize.js',
  './src/playFlow.js',
  './src/player.js',
  './src/pool.js',
  './src/render.js',
  './src/renderHud.js',
  './src/renderWorld.js',
  './src/resume.js',
  './src/rewards.js',
  './src/screens.js',
  './src/settingsUi.js',
  './src/skills/firework.js',
  './src/skills/frost.js',
  './src/skills/giant.js',
  './src/skills/index.js',
  './src/skills/lightning.js',
  './src/skills/mallet.js',
  './src/skills/meteor.js',
  './src/skills/nectar.js',
  './src/skills/petals.js',
  './src/skills/timestop.js',
  './src/skills/util.js',
  './src/skills/vortex.js',
  './src/skins/chaltteok.js',
  './src/skins/common.js',
  './src/skins/index.js',
  './src/skins/more.js',
  './src/skins/pattteok.js',
  './src/skins/ssuktteok.js',
  './src/stage.js',
  './src/stageUi.js',
  './src/storage.js',
  './src/synergy.js',
  './src/themes.js',
  './src/uiKit.js',
  './src/unlockUi.js',
  './src/upgrades.js',
  './src/weapons/common.js',
  './src/weapons/dango.js',
  './src/weapons/garae.js',
  './src/weapons/index.js',
  './src/weapons/sauce.js',
  './src/weapons/sikhye.js',
  './src/weapons/skewer.js',
  './src/weapons/songpyeon.js',
  './src/world.js',
  './src/xp.js',
  './assets/fonts/jua-0.woff2',
  './assets/fonts/jua-1.woff2',
  './assets/fonts/jua-2.woff2',
  './assets/fonts/jua-3.woff2',
  './assets/fonts/jua.css',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// 같은 주소의 다른 게임 저장 파일은 건드리지 않고, 찰떡방위대의 옛 저장 파일만 지워요.
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('chaltteok-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))),
  );
});
