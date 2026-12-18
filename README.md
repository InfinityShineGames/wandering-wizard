# 방랑 마법사 (wandering-wizard)

의뢰를 받아 마을을 옮겨 다니며 늑대 무리를 막는 방랑 마법사 게임. 3D 쿼터뷰 블록 세계, 휴대폰 터치 조작(가만히 있으면 세계가 멈춘다).

## 실행 (Termux)

```sh
pkg install python git
git clone https://github.com/InfinityShineGames/wandering-wizard
cd wandering-wizard
sh run.sh          # 로컬 서버를 띄우고 브라우저를 연다 — http://127.0.0.1:8950
sh run.sh 9000     # 포트를 바꿀 때
```

인터넷 없이 열린다(three.js와 글꼴을 레포에 넣어 둠).

## 문서

- `GAMELOOP.md` — 게임 루프 구조(의뢰 · 밤 디펜스 · 낮 활동 · 판 · 장비 · 메인화면)와 출처 표시
- `DESIGN.md` — UI 디자인 시스템(픽셀 틀 재질, 고정 화면 규칙)
- `THIRD-PARTY.md` — 함께 넣은 외부 코드와 글꼴의 라이선스

## 지금 상태

- claude.ai 아티팩트로 짓던 판을 그대로 옮겨 왔다. 화면(three.js · DOM)과 게임 규칙이 `game/main.js` 하나에 섞여 있다.
- 다음: 엔진(게임 규칙 · 상태)과 뷰(그리기 · UI)를 떼어, 뷰만 갈아 끼울 수 있게 한다(동작은 같게). 엔진은 Rust, 앱은 Tauri로 가는 방향 — 구조는 논의 중.

## 파일

- `index.html` — 화면과 UI(CSS 포함)
- `game/main.js` — 게임 전체(세계 · 싸움 · 런 흐름 · 판 · 메인화면 · 그리기)
- `game/data.js` — 내용 목록(마법 · 적 · 동료 · 유물 · 룬 · 젬 · 장비 · 의뢰 · 재질)
- `game/skin.js` — 픽셀 틀과 아이콘을 코드로 그린다
- `pixelfx/` — 픽셀 이펙트(MIT), `fonts/` — 갈무리 글꼴(OFL), `vendor/` — three.js r128(MIT)
