# 말과 행동을 원칙대로 다시 짓기 (2026-12-27 밤)

사용자 지시: 「싹다 코드 지우고 먼저 바꾸고. 병렬로. 버그랑 고장난것을 하나씩 고쳐. 되게하면서 소극적으로 수정하지말고.」
원칙은 `sky/RULES.md` 28~35. 먼저 **지운다**. 옛 방식을 곁에 남기지 않는다. 지우고 나서 돌아가게 만든다.

## 여덟 가지 (엔진에서 몸이 하는 것 전부)

| 하는 것 | 걸음과 사건의 모양 | 옛것 |
|---|---|---|
| 이동 | `{ a: '이동', to · xz · top }` | 그대로 |
| 자세 | `{ a: '자세', pose }` 관절을 바꾼다. 눕기 · 앉기 · 서기 · 쪼그리기 · 기울이기(붓기) | `쉼`의 pose |
| 잇기 | `{ a: '잇기', how: '쥠' · '얹음' · '두름' · '맴', x, n, from }` 물건이든 사람이든 줄이든 같다 | `옮김` 자리 → 손, 껴안기, 입기, 묶기, 업기 |
| 끊기 | `{ a: '끊기', x, n, to }` 놓는다. `to`가 자리면 거기 놓기, `p7`이면 건네기, `m7`이면 먹여 주기 | `옮김` 손 → 자리 · 사람 |
| 힘 | `{ a: '힘', with(손에 쥔 것 또는 null = 맨손), on(닿는 것), dir, size }` | `손쓰기` + 힘의 이름 13, 종 치기, 밀치기 |
| 말 | `{ a: '말', to, loud, c }` | `tone` |
| 쉬기 | `{ a: '쉬기', n, til }` 자세는 앞의 `자세`가 정한다. 깊어지면 잠 | `쉼` |
| 삼키기 | `{ a: '삼키기', x, n }` 손(입)에 있는 것만 | `옮김` 손 → `m` |

- 결과(무엇이 생기나)는 법칙과 재질이 정하고 사건으로 남는다: `{ a: '바꿈', out, n, … }` `{ a: '지음', … }` `{ a: '몸', … }`. 이것들은 행동이 아니라 일어난 일이라 그대로 둔다
- 베기 · 파기 · 벼리기 · 굽기 · 묻기 · 짓기는 이름이다. 엔진 파일에 없다. 화면 · 장면 세기 · 시험에만 쓴다
- 엔진 밖 파일(이름을 붙여도 되는 곳): `voice labels book trail ui thingsui scenes strict span_words lands/*_book look view* pix`, 시험

## 누가 무엇을

- **말 (주 작업자, `/home/claude/slice1`)**: mind.js 의 `ask answer topic spoke hear learnName mourn asked nod prayer lostFor onSee`, world.js 의 `say speak utter grant answered do_say missing accuse chat wonder` 와 모든 `mem.say.push`, `rite.js field.js known.js coin.js voice.js said.js`, feel.js 의 말 부분. 다른 사람은 여기를 고치지 않는다
- **힘 (`/home/claude/wForce`, 가지 `force`)**: `lands/*` 의 `FORCE TOOLS TURNS`, `matter.js stuff.js heat.js push.js`, mind.js 의 `sites make` 와 거기 쓰이는 것, world.js 의 `do_force tools blunt short(연장 부분)`
- **손 (`/home/claude/wHand`, 가지 `hand`)**: `옮김 쉼 닿음` 을 없애고 `잇기 끊기 삼키기 자세 쉬기` 로. mind.js 의 `mv reach consider`, `needs.js`, world.js 의 `do_move do_rest do_touch lay catch3 give vessel grasp`, `labels.js book.js trail.js lands/*_book ui.js`
- **순서 (`/home/claude/wPlan`, 가지 `plan`)**: 순서를 통째로 하는 여섯(`do_bury do_span do_bail do_dig do_raise tote`)을 지우고, 마음이 여덟 가지를 그때그때 이어 세우게. `span.js flow.js course.js hurt.js raise.js shell.js stream.js body3.js` 와 거기 쓰이는 mind.js · world.js 의 갈림

남의 영역의 낱말이 필요하면 위 표의 모양을 그대로 믿고 쓴다(아직 안 돌아가도 된다). 합치면서 맞춘다.

## 지킬 것

- 엔진 파일에는 따옴표 친 사람 · 장소 · 물건 이름이 없어야 한다. 물건 이름으로 갈라지는 분기, 땅 이름으로 갈라지는 분기, 「이 경우만」 예외를 새로 만들지 않는다. 물건마다 다른 것은 자료(`lands/*`)의 성질(무게, 날의 두께, 재질, 담는 양)이고, 땅마다 다른 규칙은 없다
- 사람마다 다른 것은 특성과 기억에서. 모두에게 같은 숫자를 새로 두면 옆에 「잠정」이라고 적고 보고에 적는다
- 마음(`mind.js needs.js`)은 세계를 읽지 않는다. 자기 기억과 `view`만 본다
- 엔진 파일 금지: `**`, `Math.sin/cos/pow/hypot/random`, `Date`. 저장했다 이으면 똑같아야 한다(순서에 기대는 임시 기억 금지)
- **마을을 돌리지 않는다.** `run/` 과 `tools/village.mjs` 를 쓰지 않는다. 작은 장면(`tests/lawkit.js` 의 `stage`)과 며칠짜리 짧은 확인만 한다. CPU가 둘뿐이라 시험은 한 번에 하나씩
- 안 되는 것을 숨기지 않는다. 시험을 느슨하게 해서 통과시키지 않는다. 뜻이 바뀐 시험은 새 뜻으로 고치고 보고에 적는다
- 주석과 보고는 한국어. 파일은 prettier(`/tmp/pt/node_modules/.bin/prettier --print-width 150 --single-quote`)로 정돈
