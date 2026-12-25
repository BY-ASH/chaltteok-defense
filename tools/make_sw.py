# 오프라인에서도 열리도록 파일 목록을 담은 sw.js(서비스 워커)를 만들어요. 파일을 추가·삭제했다면 다시 돌려 주세요:
#   python tools/make_sw.py
import hashlib, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
files = ['index.html', 'privacy.html', 'manifest.webmanifest']
for sub in ['src', 'assets']:
    files += sorted(str(p.relative_to(ROOT)).replace('\\', '/') for p in (ROOT / sub).rglob('*') if p.is_file() and p.suffix in ('.js', '.css', '.woff2', '.png', '.json'))
h = hashlib.sha1()
for f in files:
    h.update(f.encode())
    h.update((ROOT / f).read_bytes())
version = h.hexdigest()[:10]
listing = ',\n  '.join(f"'./{f}'" for f in files)
(ROOT / 'sw.js').write_text(f"""// 자동으로 만든 파일(tools/make_sw.py): 오프라인 실행용 서비스 워커.
// 인터넷이 되면 항상 최신 파일을 받아 오고, 안 될 때는 저장해 둔 파일로 열어요.
const CACHE = 'chaltteok-{version}';
const FILES = [
  './',
  {listing},
];

self.addEventListener('install', (e) => {{
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
}});

// 같은 주소의 다른 게임 저장 파일은 건드리지 않고, 찰떡방위대의 옛 저장 파일만 지워요.
self.addEventListener('activate', (e) => {{
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('chaltteok-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
}});

self.addEventListener('fetch', (e) => {{
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {{
        if (res.ok) {{
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }}
        return res;
      }})
      .catch(() => caches.match(req, {{ ignoreSearch: true }}).then((r) => r || caches.match('./index.html'))),
  );
}});
""", encoding='utf-8')
print('sw.js 만들었어요 (파일', len(files), '개, 버전', version, ')')
