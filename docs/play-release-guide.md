# 구글 플레이 출시 순서 (요약)
1. 개발자 계정 만들기(일회성 등록비, 신원 확인). 개인 계정은 출시 전 **비공개 테스트(테스터 12명·14일)** 요건이 있어요.
2. 앱 만들기: `python tools/make_sw.py` 후 배포 → Bubblewrap 또는 PWABuilder로 AAB 생성
3. `release/README.md` 대로 앱 인증 파일 올리기
4. 스토어 등록정보(`docs/store-listing.md`), 콘텐츠 등급 설문, 데이터 보안 양식(수집 없음), 개인정보 처리방침 URL 입력
5. 비공개 테스트 → 프로덕션 신청
