---
name: 늑대 마을의 마법사
colors:
  primary: "#ff7a2f"        # 화염 — 주 행동(출격) 하나에만
  on-primary: "#1b0d05"
  secondary: "#7fe7ff"      # 번개 — 선택·포커스 표시
  tertiary: "#d9b072"       # 대지
  gold: "#f2d26a"           # 금화
  gold-strong: "#fff2b0"
  hp: "#e8473b"
  mp: "#4b8bff"
  clear: "#8ee07a"          # 클리어한 스테이지
  neutral: "#2c3b22"        # 풀밭 — 세계 바닥색
  surface: "rgba(16,18,24,.84)"
  surface-solid: "#15171d"
  line: "rgba(255,255,255,.12)"
  on-surface: "#f4ecdc"
  on-surface-dim: "#b9b0a0"
typography:
  headline-display: { fontFamily: Do Hyeon, fontSize: 44px, lineHeight: 1.05 }
  headline-md: { fontFamily: Do Hyeon, fontSize: 26px }
  label-lg: { fontFamily: Do Hyeon, fontSize: 22px }
  label-md: { fontFamily: Do Hyeon, fontSize: 16px }
  label-sm: { fontFamily: Do Hyeon, fontSize: 11px }
  body-md: { fontFamily: Noto Sans KR, fontSize: 15px, lineHeight: 1.5 }
  body-sm: { fontFamily: Noto Sans KR, fontSize: 13px }
rounded:
  sm: 8px
  md: 10px
  lg: 14px
  xl: 18px
  full: 999px
spacing:
  xs: 4px
  sm: 6px
  md: 10px
  lg: 16px
  touch: 48px
motion:
  state-change: 120ms
  surface-enter: 200ms
  surface-exit: 150ms
---

## Overview

쿼터뷰 3D 픽셀아트 웨이브 방어. 마법사가 되어 마을을 지키고, 늑대·멧돼지 웨이브 사이에 증강을 고르고, 금화로 영구 강화를 산다. 플레이어 동사: 걷기, 마법 던지기(화염구·번개·대지·서리), 벽 세우기·부수기, 기다리기(가만히 있으면 시간이 멈춤). 동작 톤: 평소엔 절제, 폭발·보스·클리어에만 크게.

## Colors

마법 색이 곧 UI 색이다. 화염(primary)은 주 행동 하나, 번개(secondary)는 선택·포커스, 금화색은 재화에만 쓴다.

## Typography

라벨·숫자·제목은 Do Hyeon, 설명 글은 Noto Sans KR. 한국어 화면이므로 두 글꼴 모두 한글 글꼴을 직접 지정한다.

## Layout

고정 화면 한 장, 스크롤 없음. 요소는 모서리·가장자리에 앵커하고 중앙은 세계(마을 3D 장면)의 자리다. 핵심 UI는 안전 영역(`env(safe-area-inset-*)`) 안. 터치 대상은 48px 이상.

## Components

- 주 버튼(출격), 아이콘 버튼, 재화 칩, 스테이지 칩(잠김·다음·클리어·보스), 알림 점, 증강 카드, 모달·토스트.

## Do's and Don'ts

- Do: 주 색(화염)은 한 화면에 하나.
- Don't: 가운데 카드에 모든 것을 담기, 화면 루트 스크롤, 세계를 덮는 큰 패널.
