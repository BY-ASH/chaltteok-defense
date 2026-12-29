# 찰떡방위대

떡이 되어 몰려오는 곰팡이를 물리치는 귀여운 생존 액션 게임이에요. 휴대폰 세로 화면에서 해요.

▶ 바로 하기: https://by-ash.github.io/chaltteok-defense/

- 움직이면 공격은 자동으로 나가요.
- 하던 판은 저절로 저장돼서 이어 할 수 있어요.
- 광고와 결제가 없고, 기록은 내 기기에만 저장돼요. ([개인정보 안내](https://by-ash.github.io/chaltteok-defense/privacy.html))

## 만들기와 검사

```
node --import ./tests/stub.mjs tests/run.mjs
python tools/make_sw.py
```

게임 파일을 고치면 `make_sw.py`로 오프라인 목록을 다시 만들어요.
