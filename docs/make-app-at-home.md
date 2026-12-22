# 시험용 앱 파일 만들기 (회사 밖에서)

회사 네트워크는 PWABuilder 의 패키지 서버를 막아요. **집 PC나 개인 인터넷**에서 하세요. 설치할 프로그램은 없어요.

## 준비
- 게임 주소: `https://ansh925-hub.github.io/chaltteok-defense/`
- 패키지 이름: `com.chaltteok.defense` (**스토어 출시 후에는 못 바꿔요**)

## 1. 만들기
1. https://www.pwabuilder.com 접속 → 게임 주소 입력 → **Start**
2. **Package For Stores** → Google Play 의 **Generate Package**
3. **Package ID** 칸을 `com.chaltteok.defense` 로 바꾸기
4. **All Settings** 를 펼쳐 확인(보통 그대로 둬요)
   - Host `ansh925-hub.github.io`, Start URL `/chaltteok-defense/`
   - App name / Short name `찰떡방위대`, Version `1.0.0.0`
   - Signing key 는 **새로 만들기(New)**
5. **Download Package** → ZIP 저장

## 2. ZIP 안의 파일 (보통 이렇게 들어 있어요)
| 파일 | 용도 |
|---|---|
| `.apk` | 폰에 바로 설치해 보는 **시험용** |
| `.aab` | 플레이스토어에 **올리는** 파일 |
| `signing.keystore` | 앱 서명 키 |
| `signing-key-info.txt` | 키 비밀번호 |
| `assetlinks.json` | 앱 인증 파일(지문이 채워져 있어요) |

## 3. 서명 키 보관 (가장 중요)
- `signing.keystore` 와 `signing-key-info.txt` 는 **두 곳 이상**에 보관해요(개인 USB, 개인 클라우드 등).
- **GitHub 에 올리거나 채팅에 붙여 넣지 마세요.**
- 업데이트를 올릴 때 같은 키가 필요해요. 다음에 PWABuilder 로 다시 만들 때는 New 가 아니라 **이 키를 업로드**해서 써요.

## 4. 앱 인증 (주소창 없애기)
1. ZIP 의 `assetlinks.json` **내용**을 Claude 에게 붙여 넣어요(지문은 공개돼도 되는 값이에요).
2. `ansh925-hub.github.io` 저장소의 `.well-known/assetlinks.json` 을 그 내용으로 바꿔 올려요.
3. https://ansh925-hub.github.io/.well-known/assetlinks.json 이 새 내용으로 보이는지 확인해요.

## 5. 폰에 설치해 보기
1. `.apk` 를 폰으로 옮겨서 누르기 → "출처를 알 수 없는 앱 설치" 허용(설치 후 다시 꺼 두세요)
2. 확인할 것
   - [ ] 위쪽에 주소창이 안 보인다 (보이면 4번을 확인, 앱을 지우고 다시 설치)
   - [ ] 아이콘·이름이 맞다
   - [ ] 세로 화면으로 고정된다
   - [ ] 첫 터치 뒤 음악·효과음이 난다, 진동이 된다
   - [ ] 뒤로 가기: 게임 중 일시정지, 시작 화면에서는 두 번 눌러 종료
   - [ ] 한 번 실행한 뒤 비행기 모드에서도 열린다
   - [ ] 앱을 껐다 켜도 별·상자 기록이 남아 있다
   - [ ] 백업 코드 복사·되살리기가 된다

## 6. 나중에 스토어에 올릴 때
- Play Console 은 올린 앱을 **자체 키로 다시 서명**해요(Play 앱 서명). 콘솔의 "앱 무결성" 화면에 있는 **SHA-256 지문을 `assetlinks.json` 에 추가**해야 스토어 설치판에서도 주소창이 안 보여요.
- 남은 일은 `docs/play-release-guide.md` 를 보세요.
