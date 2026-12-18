# 방랑 마법사 (wandering-wizard)

의뢰를 받아 마을을 옮겨 다니며 늑대 무리를 막는 방랑 마법사 게임. 초원의 달구지에서 의뢰를 고르고, 입체 지형 위의 픽셀 캐릭터를 터치로 조작한다. 전투 중 가만히 있으면 세계가 멈춘다.

## 실행 (Termux)

```sh
pkg install python git
git clone https://github.com/InfinityShineGames/wandering-wizard
cd wandering-wizard
sh run.sh          # 로컬 서버를 띄우고 브라우저를 연다 — http://127.0.0.1:8950
sh run.sh 9000     # 포트를 바꿀 때
sh run.sh rust     # Rust 엔진 판 — 게임 프로그램을 빌드해 띄우고 브라우저를 ?engine=rust로 연다(Termux: pkg install rust)
```

처음 실행할 때 `run.sh`가 `tools/image-parts/meadow/`의 조각으로 큰 WebP 그림 5장을 복원한다. Python 3 또는 Node.js가 필요하다. 수정한 그림은 보존한다. 원본으로 돌리려면 해당 그림을 다른 곳에 옮긴 뒤 다시 실행한다. 실행에 필요한 글꼴과 three.js는 저장소에 들어 있다.

정적 호스팅이나 `cargo run`으로 직접 실행할 경우, 먼저 다음 명령으로 원본을 복원한 뒤 `view/art/`까지 배포한다. 이 명령은 복원 대상 파일을 원본으로 덮어쓴다.

```sh
python3 tools/image-parts/meadow/restore_images.py tools/image-parts/meadow/manifest.json --repo-root .
```

## 문서

- `docs/ARCHITECTURE.md` — 엔진 · 뷰 구조(Rust 엔진 · 웹 뷰 · Tauri, 메시지, 층, 짓는 차례)
- `GAMELOOP.md` — 게임 루프 구조(의뢰 · 밤 디펜스 · 낮 활동 · 판 · 장비 · 메인화면)와 출처 표시
- `DESIGN.md` — UI 디자인 시스템(픽셀 틀 재질, 고정 화면 규칙)
- `THIRD-PARTY.md` — 함께 넣은 외부 코드와 글꼴의 라이선스

## 지금 상태

- 1단계(JS 안에서 경계 세우기)를 지었다: 엔진(`engine/` — 게임 규칙 · 상태)과 뷰(`view/` — three.js 그리기 · DOM UI)가 메시지로만 말한다. 같은 페이지 안에서 `host/`가 엔진을 돌리고 메모리 통로로 뷰와 잇는다.
- 다음: 2단계 — 엔진을 Rust로 조각씩 옮기고, 통로를 웹소켓으로 바꿔 뷰를 그대로 붙인다(`docs/ARCHITECTURE.md` 7절).

## 파일

- `index.html` — 화면과 UI(CSS 포함). `host/entry.js`(엔진 · 통로 고르기)와 `view/main.js`를 띄운다
- `data/*.json` — 내용 데이터(엔진이 읽는다): 마법 · 적 · 동료 · 유물 · 룬 · 젬 · 장비 · 의뢰 · 밤 · 세계 배치
- `engine/` — 엔진(층 `0-base` · `1-world` · `2-rules` · `3-run`). DOM · three.js · OS 시계 · 난수를 모른다
- `host/` — 1단계 엔진 진입점: 시계(60틱) · 메모리 통로 · 3D 뷰 조각(칸 → 블록 겉면) · 판 밖 저장(localStorage)
- `view/` — `journey.js`(메인화면), `main.js`(전투 · 입력 · 통신), `travelers.js`(캐릭터), `landscape.js`(마을과 숲), `magic.js`(발사체), `panels.js`(메뉴), `icons.js`와 `skin.js`(아이콘과 틀), `look.json`과 `look.js`(표시 데이터), `art/`(그림)
- `tests/` · `scenes/` · `tools/` — node 단위 시험 · 장면 시험 · 층 검사 (`sh run.sh check`)
- `pixelfx/` — 픽셀 이펙트(MIT), `fonts/` — 갈무리 글꼴(OFL), `vendor/` — three.js r128(MIT)
