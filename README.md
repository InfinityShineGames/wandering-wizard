# 방랑 마법사 (wandering-wizard)

의뢰를 받아 마을을 옮겨 다니며 늑대 무리를 막는 방랑 마법사 게임. 3D 쿼터뷰 블록 세계, 휴대폰 터치 조작(가만히 있으면 세계가 멈춘다).

## 실행 (Termux)

```sh
pkg install python git
git clone https://github.com/InfinityShineGames/wandering-wizard
cd wandering-wizard
sh run.sh          # 로컬 서버를 띄우고 브라우저를 연다 — http://127.0.0.1:8950
sh run.sh 9000     # 포트를 바꿀 때
sh run.sh rust     # Rust 엔진 판 — 게임 프로그램을 빌드해 띄우고 브라우저를 ?engine=rust로 연다(Termux: pkg install rust)
```

인터넷 없이 열린다(three.js와 글꼴을 레포에 넣어 둠).

## 마을과 이동

- 로비에서 현재 장소를 확인한다. 시점 버튼으로 근경과 위에서 본 마을을 오간다. 마법사를 누르면 장착, 주민이나 건물을 누르면 해당 대상의 정보가 열린다.
- 이동할 곳을 고르면 마차가 보인다. 도착하기를 누를 때 한 번만 이동 명령을 보내며 세계 시계가 진행된다.
- 마을 의뢰를 받으면 마법사와 마을의 일정을 정한다. 같은 시간에 함께 하는 일은 두 칸을 차지한다. 일정을 취소해도 이미 쓴 비용은 돌아오지 않는다.
- 같은 장소의 방어전은 로비에서 `visit`으로 준비한 격자와 개체를 이어 쓴다. `view/village.js`의 지붕은 화면에만 그린다. 별도 전장인 굴이나 부수기 대상 마을로 가면 세계가 바뀐다.

주민과 건물의 선택 키는 장소, 세계 번호, 대상 종류와 개체 번호 또는 집 번호로 구성한다. `resolveTarget`이 현재 방문에 속한 대상을 찾으면 `inspect`가 정보를 보여 준다. 이후 거래나 출입처럼 상태를 바꾸는 동작은 같은 키를 명령에 담고 엔진에서 다시 확인한다. 개체 번호는 방문 범위에서만 유효하다.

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
- `view/` — 3D 블록 뷰: `main.js`(그리기 · UI · 입력 · 이동 장면), `village.js`(마을 시점 · 지붕 · 선택), `journey.css`(로비 · 계획표 · 공통 버튼), `look.json`(겉모습), `look.js`, `skin.js`(픽셀 틀과 아이콘)
- `tests/` · `scenes/` · `tools/` — node 단위 시험 · 장면 시험 · 층 검사 (`sh run.sh check`)
- `pixelfx/` — 픽셀 이펙트(MIT), `fonts/` — 갈무리 글꼴(OFL), `vendor/` — three.js r128(MIT)
