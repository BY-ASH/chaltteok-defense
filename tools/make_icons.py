# 앱 아이콘(PNG)을 만들어요: 분홍빛 바탕에 웃는 찰떡. 외부 도구 없이 파이썬만으로 그려요.
#   python tools/make_icons.py
import zlib, struct, math, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'icons'
OUT.mkdir(parents=True, exist_ok=True)


def hexc(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def ell(cx, cy, rx, ry, color, alpha=1.0):
    c = hexc(color) if isinstance(color, str) else color
    def f(x, y):
        return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0
    return (f, c, alpha)


def shapes():
    S = []
    S.append(ell(0.5, 0.715, 0.30, 0.05, '#aa6e5a', 0.25))      # 바닥 그림자
    S.append(ell(0.5, 0.545, 0.285, 0.255, '#f1dcd8'))          # 그늘
    S.append(ell(0.5, 0.52, 0.28, 0.245, '#ffffff'))            # 몸통
    S.append(ell(0.395, 0.455, 0.05, 0.022, '#ffffff'))          # 윤기(몸통 위 흰색 위에 연한 분홍 하이라이트 대신)
    S.append(ell(0.355, 0.565, 0.055, 0.034, '#ff8ca5', 0.55))  # 볼터치
    S.append(ell(0.645, 0.565, 0.055, 0.034, '#ff8ca5', 0.55))
    for ex in (0.405, 0.595):                                   # 눈
        S.append(ell(ex, 0.5, 0.034, 0.042, '#4f3c3c'))
        S.append(ell(ex - 0.01, 0.485, 0.012, 0.014, '#ffffff'))
    for mx in (0.472, 0.528):                                   # 고양이 입(ω)
        for t in range(7):
            a = math.pi * (0.1 + 0.8 * t / 6)
            S.append(ell(mx + math.cos(a) * 0.03, 0.575 + math.sin(a) * 0.03, 0.0085, 0.0085, '#4f3c3c'))
    S.append(ell(0.5, 0.27, 0.05, 0.085, '#8fcf8a'))            # 머리 위 새싹
    S.append(ell(0.57, 0.3, 0.075, 0.04, '#7fbf7a'))
    return S


def render(size, ss=2):
    S = shapes()
    top, bot = hexc('#ffe4d6'), hexc('#ffb9a6')
    rows = []
    for py in range(size):
        row = bytearray()
        for px in range(size):
            r = g = b = 0.0
            for sy in range(ss):
                for sx in range(ss):
                    x = (px + (sx + 0.5) / ss) / size
                    y = (py + (sy + 0.5) / ss) / size
                    t = y
                    col = [top[i] + (bot[i] - top[i]) * t for i in range(3)]
                    for f, c, a in S:
                        if f(x, y):
                            col = [col[i] * (1 - a) + c[i] * a for i in range(3)]
                    r += col[0]; g += col[1]; b += col[2]
            n = ss * ss
            row += bytes((int(r / n), int(g / n), int(b / n)))
        rows.append(b'\x00' + bytes(row))
    return b''.join(rows)


def png(size, data):
    def chunk(tag, body):
        return struct.pack('>I', len(body)) + tag + body + struct.pack('>I', zlib.crc32(tag + body) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(data, 9)) + chunk(b'IEND', b'')


for name, size, ss in [('icon-512.png', 512, 2), ('icon-192.png', 192, 3), ('apple-touch-icon.png', 180, 3)]:
    (OUT / name).write_bytes(png(size, render(size, ss)))
    print('만들었어요', name)
