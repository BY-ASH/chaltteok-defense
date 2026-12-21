# 게임에 쓰인 글자만 모아서 귀여운 한글 폰트(Jua, Google Fonts, OFL 무료 라이선스)의 작은 조각 파일을 내려받아요.
# 글을 많이 바꾼 뒤에는 이 스크립트를 다시 돌리면 새 글자가 들어간 폰트 파일이 만들어져요:
#   python tools/make_font.py
import re, sys, urllib.parse, urllib.request, pathlib, json

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'fonts'
OUT.mkdir(parents=True, exist_ok=True)

chars = set()
for p in list((ROOT / 'src').rglob('*.js')) + [ROOT / 'index.html']:
    chars.update(p.read_text(encoding='utf-8'))
chars = sorted(c for c in chars if c.strip() and ord(c) >= 33 and c not in '\ufeff')
# 한글·기호는 폰트 파일로, 영문·숫자 기본 문자도 함께 넣어요
print('글자 수', len(chars))

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'}
CHUNK = 220
css_all = []
for i in range(0, len(chars), CHUNK):
    part = ''.join(chars[i:i + CHUNK])
    url = 'https://fonts.googleapis.com/css2?family=Jua&text=' + urllib.parse.quote(part)
    css = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read().decode('utf-8')
    m = re.search(r'url\((https://[^)]+)\) format\(.woff2.\)', css)
    if not m:
        sys.exit('woff2 주소를 못 찾았어요: ' + css[:200])
    data = urllib.request.urlopen(urllib.request.Request(m.group(1), headers=UA), timeout=60).read()
    name = f'jua-{i // CHUNK}.woff2'
    (OUT / name).write_bytes(data)
    ranges = ','.join(f'U+{ord(c):04X}' for c in part)
    css_all.append(f"@font-face {{ font-family: 'Jua'; font-style: normal; font-weight: 400; font-display: swap;\n  src: url('./{name}') format('woff2');\n  unicode-range: {ranges}; }}")
    print(name, len(data), 'bytes')

(OUT / 'jua.css').write_text('/* 자동으로 만든 파일(tools/make_font.py). Jua 폰트: Google Fonts, SIL Open Font License */\n' + '\n'.join(css_all) + '\n', encoding='utf-8')
print('완료')
