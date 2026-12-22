# 앱 인증(Digital Asset Links) 준비

TWA(앱으로 포장한 웹 게임)가 주소창 없이 열리려면, 사이트의 **루트**에 `/.well-known/assetlinks.json`이 있어야 해요.
지금 게임 주소(`ansh925-hub.github.io/chaltteok-defense/`)는 하위 경로라서 루트가 아니에요. 그래서 **사용자 사이트 저장소**가 필요해요.

## 할 일 (순서대로, 사용자 승인 후)
1. GitHub에서 공개 저장소 `ansh925-hub.github.io` 만들기 (※ 새 공개 저장소이므로 만들기 전에 꼭 허락을 받아요)
2. `release/user-site/` 안의 파일(`.nojekyll`, `.well-known/assetlinks.json`)을 그 저장소 루트에 올리기
3. Play Console에서 앱 서명 키의 SHA-256 지문을 확인해 `assetlinks.json`의 지문·패키지 이름 칸 채우기
4. `https://ansh925-hub.github.io/.well-known/assetlinks.json` 이 열리는지 확인
5. Bubblewrap/PWABuilder로 TWA를 만들 때 시작 주소는 게임 주소, 인증은 위 루트 사이트로 연결

개인정보 처리방침 주소: `https://ansh925-hub.github.io/chaltteok-defense/privacy.html`
(`privacy.html`의 [날짜]·[개발자 이름]·[연락 이메일]을 채운 뒤 올려요.)
