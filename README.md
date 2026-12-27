# 방랑마법사

`sh run.sh` 로 연다. 무엇을 열 수 있는지는 `sh run.sh help`.

- `mage/` 게임. 마법 장면과, 사람이 스스로 사는 마을 넷(하늘섬, 강가 마을, 비탈마을, 작은 개울). 엔진은 `mage/sky` 하나이고 마을마다 다른 것은 `mage/sky/lands` 의 자료뿐이다
  - 규칙 `mage/sky/RULES.md`, 기획과 결정 `mage/PLAN.md`, 감사 `mage/audit`, 보고 `mage/reports`
  - 시험 `mage/tests`, 도구 `mage/tools`
- `apart/` 뜯어보기
  - `island` 하늘섬 뜯어보기, `dens` 곰굴 두 개, `den` 불곰의 겨울 굴, `lair` 만티코어 둥지
  - `make` 굴과 둥지의 모델을 다시 뽑는 도구. `sh apart/make/scripts/build.sh apart/den`

마을의 미리 돌린 나날은 지금 엔진으로 아직 만들지 않았다. 만들기 전에는 마을 화면이 뜨지 않는다.

이 레포에 있던 이전 게임은 커밋 `c8cad51` 까지에 있다.
