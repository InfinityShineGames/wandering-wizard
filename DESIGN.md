---
name: 방랑 마법사
colors:
  primary: "#ff7a2f"        # 화염 — 화면마다 주 행동 하나(출격, 다음 스테이지)에만
  on-primary: "#2a0f04"
  secondary: "#7fe7ff"      # 번개 — 고른 것 표시(고른 스테이지, 고른 마법, 켜진 설정)
  gold: "#f2d26a"
  gold-strong: "#fff2b0"
  hp: "#e8473b"
  mp: "#4b8bff"
  clear: "#8ee07a"
  boss: "#ff6a4d"
typography:
  headline-lg: { fontFamily: Galmuri14, fontSize: 28px }
  label-lg: { fontFamily: Galmuri11, fontSize: 22px, fontWeight: 700 }
  label-md: { fontFamily: Galmuri11, fontSize: 16px }
  label-sm: { fontFamily: Galmuri11, fontSize: 11px }
  body-md: { fontFamily: Noto Sans KR, fontSize: 14px }
spacing:
  px: 3                     # 픽셀 배율. 틀·아이콘은 이 정수배로만 키운다
  frame: 12px               # 틀 두께 = 4px × px
  touch: 48px
motion:
  state-change: 120ms
---

## Overview

초원을 지나는 달구지로 시작하는 쿼터뷰 픽셀아트 웨이브 방어. 지형과 벽은 입체로 그리며 인물과 짐승은 발을 기준으로 세운다. 마법사가 되어 마을을 지키고, 늑대·멧돼지 웨이브 사이에 증강을 고르고, 금화로 영구 강화를 산다. 플레이어 동사: 걷기, 마법 던지기, 벽 세우기·부수기, 기다리기(가만히 있으면 시간이 멈춤). 동작 톤: 평소엔 절제, 폭발·보스·클리어에만 크게.

## Colors

틀의 색은 장마다 다르다(재질, 아래 Components). 마법 색이 곧 강조색이다. 화염은 주 행동 하나, 번개는 고른 것, 금화색은 재화에만 쓴다.

## Typography

제목·라벨·숫자는 한글 픽셀 글꼴 갈무리(OFL, `fonts/`에 함께 둠). 픽셀 글꼴은 설계 크기의 정수배로만 쓴다(Galmuri11: 11·22px, Galmuri14: 14·28px). 긴 설명 글은 읽기 쉬운 Noto Sans KR 14px.

## Layout

고정 화면 한 장, 화면 루트는 스크롤하지 않는다. 창 안의 목록(강화 목록, 하는 법 본문, 스테이지 띠)만 스크롤하고, 창의 제목과 아래 버튼은 늘 보인다. 요소는 모서리·가장자리에 앵커하고, 가운데는 달구지나 전투 장면을 보여 준다. 핵심 UI는 안전 영역 안에 둔다.

메인화면 위에는 설정·제목·금화, 왼쪽에는 강화·장착·하는 법, 아래에는 장 이름·의뢰 띠·「마을로」 버튼을 둔다. 가로 화면에서는 의뢰 띠와 버튼을 한 줄로 놓는다.

## Shapes

「마을로」 버튼은 별이 달린 남색과 금빛의 전용 틀(`view/art/frame.svg`)을 사용한다. 다른 창·버튼은 12×12 픽셀 틀 그림 하나를 9칸으로 나눠 붙인다(`border-image`). 모서리 장식은 그대로 두고 변은 반복한다. 둥근 모서리는 쓰지 않는다. 버튼에는 아래로 픽셀 그림자 한 단을 줘서 두께를 낸다.

## Components

- 재질(skin): `view/look.json`의 `skins`. 장마다 `CHAPTERS[].skin`으로 고른다. 새 컨셉의 장은 재질 한 항목과 장의 `skin` 한 줄을 더한다. 새 모서리 장식 종류만 `view/skin.js`에 그림을 더한다.
  - 재질 항목: `panel`(창) · `chip`(칩·보조 버튼) · `play`(주 행동 버튼)의 틀 색(외곽선 o, 밝은 면 hi, 가운데 mid, 그늘 lo, 안쪽 in, 장식 deco와 c1~c3), 틀 안 글자색 `ink`·`dim`.
  - 지금 있는 재질: `wood` 남색 나무와 황동(1장), `stone` 돌과 룬, `paper` 양피지와 가죽. 주소에 `?skin=stone`을 붙이면 미리 볼 수 있다.
- 틀 변수: `--f-panel`, `--f-chip`, `--f-sel`(고른 것, 번개색), `--f-play`(주 행동, 화염색).
- 픽셀 아이콘(16×16): 톱니, 화살표, 책, 금화, 자물쇠, 체크. `--i-*` 변수, `<i class="pi" style="--i:var(--i-gear)">`.
- 의뢰에는 마을 이름·일수·보상을 표시한다. 완료한 곳은 체크, 잠긴 곳은 자물쇠로 구분한다. 고른 의뢰는 번개색 틀로 한 칸 올라온다.
- 설정 창: 소리·픽셀·전체 화면·하는 법, 판 안에서는 「이번 판 포기하고 메인으로」. 판 안에서 열면 세계를 멈춘다.

## Do's and Don'ts

- Do: 주 색(화염)은 한 화면에 하나.
- Do: 틀·아이콘·픽셀 글꼴은 정수배로만 키운다.
- Don't: 가운데 카드 하나에 모든 것을 담기, 화면 루트 스크롤, 세계를 덮는 큰 상시 패널.
- Don't: 매끈한 둥근 상자·벡터 아이콘을 새로 섞기.
