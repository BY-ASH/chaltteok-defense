# 광고·인앱결제를 붙일 때

지금은 **무료, 광고·결제 없음**으로 출시해요(2026-12-22 결정). 아래는 나중을 위한 메모예요.

## 코드에 준비된 것
- `src/rewards.js` `grantReward`: 상자를 주는 유일한 통로(지급처: stage·daily·welcome·gift·ad·purchase).
- `src/monetize.js`: `setProvider('ads'|'iap', 연결)`, `watchAd`, `buy`, `restorePurchases`, `owns`.
- `config.monetize`: 켜고 끄기(`adsEnabled`, `iapEnabled`), 광고 자리, 상품(예시).
- 저장 `meta.purchases`: 백업 코드로는 옮기지 않아요(결제 서비스에서 되살려요).

## 켜기 전에 더 만들어야 하는 것
1. **실제 연결**: 광고는 H5 Games Ads 승인 또는 앱 포장 변경(Capacitor+AdMob), 결제는 플레이 결제(TWA 는 Digital Goods API).
2. **화면**: 광고 보기·구매·구매 복원 버튼.
3. **광고 하루 횟수 제한**: 지금은 제한이 없어요. 버튼을 만들 때 꼭 넣어요.
4. **결제 확인**: 서버가 없어 기기 안 기록은 고칠 수 있어요. 처음에는 작은 상품만.
5. **여러 번 사는 상품**(상자 묶음 등)은 아직 지원하지 않아요. 유료 뽑기는 확률 공개가 필요해요.
6. **부활** 같은 새 보상은 아직 없어요. 만들 때 `REWARD_SOURCES`와 별도 함수로 추가해요.

## 꼭 고칠 문구
| 위치 | 지금 문구 |
|---|---|
| `src/settingsUi.js` (만든 이야기 화면) | 광고도 없고, 결제도 없어요 |
| `privacy.html` 3번 | 광고·결제를 사용하지 않습니다 (광고를 넣으면 수집 정보도 다시 써야 해요) |
| `docs/store-listing.md` | 광고 없음 · 결제 없음 |
| `release/promo/promo.html` (이미지 1·5번) | 광고 없음 · 결제 없음 → 이미지를 다시 만들어요 |
| Play Console | 데이터 보안 양식, '광고 포함' 여부 |

## 미리 확인할 것
- 수수료·세금·사업자 등록, GitHub Pages 의 상업적 이용 제한(필요하면 호스팅 이전).
