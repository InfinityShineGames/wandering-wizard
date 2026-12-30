# engine: 모듈 사이의 약속

구조와 까닭은 `../docs/DESIGN.md`(판 5)에 있다. 여기에는 여러 사람이 나눠 지을 때 서로 맞아야 하는 **값의 모양과 함수**만 적는다. 둘이 어긋나면 DESIGN이 맞고 여기를 고친다.

## 1. 지키는 것

- 폴더 `숫자-이름`은 아래 숫자만 부른다. 같은 숫자끼리는 부르지 않는다. 옛 엔진 `../sky`는 아무것도 부르지 않는다. 식과 수치는 옮겨 적는다. 단 **구조를 옮기지 않는다**: 옛 함수가 세계를 통째로 읽던 것, 법칙이 마음을 읽던 것, 마음이 참을 읽던 것은 새 틀에 맞춰 나눈다.
- `class` · `this` · 파일 맨 위의 `let` · 맨 위에 담아 두는 `Map`과 배열 · `Date` · `Math.random`이 없다. 기기마다 답이 다를 수 있는 계산(`sin` `cos` `atan2` `exp` `log` `pow` `hypot` `cbrt` `**`)을 쓰지 않는다. `sqrt` `abs` `floor` `min` `max` `round`는 된다. `test/guard.test.js`가 잰다.
- 엔진 파일에 물건 · 땅 · 재질 · 사람의 이름을 적지 않는다. 이름은 `0-land`의 자료에만 있다. 법칙은 **모양 · 속 · 짜임 · 겪은 만큼**(`../docs/MATTER.md`)으로만 가른다. 쓰임이나 할 일의 낱말을 자료에 더하지 않는다. 모자라면 빠진 물성이나 빠진 법칙을 찾는다(12-28 검토 39: 이 줄이 「쓰임으로 가른다」고 시켜서, 고쳐도 표시가 다시 생겼다). 이름만 바꾼 쌍둥이가 늘 같아야 하고(`test/twin.test.js`), 이름마다 적은 법칙의 줄 수는 늘지 못한다.
- 법칙은 남의 할 일을 정하지 않고 기억 · 성미를 읽지 않는다. 마음은 제 기억과 받은 값만 읽는다. **마음에 우연이 없다.** 우연은 법칙에만 있고 `chance(씨앗, 때, 누구의 key나 칸, 무엇 때문에, 몇째)`이다.
- 안 되는 장면을 만나면 빠진 법칙이 무엇인지부터 찾는다. 그 장면에서 할 행동을 대신 정해 주지 않는다. 고칠 때마다 「빠져 있던 법칙」을 적는다. 못 찾으면 「없다」고 적는다.
- 숫자는 근거를 옆에 적는다(옛 엔진의 어느 파일, 자료, 연구). 없으면 「잠정」.
- 파일 하나에 한 가지 일. 맨 위에 무엇을 하는지 한두 줄. 주석은 까닭만. 쉬운 한국어로.
- 시험은 `test/`. 시험마다 까닭을 뒤집은 짝이 있고, 지키는 것을 망가뜨리면 떨어지는지 한 번 확인한다. 작은 세계로 짧게(파일 하나 10초 안).

## 2. 값의 모양

- **점** `[x, y, z]` m, y가 위. **방향** `[x, y, z, w]` 사원수. **때** `t` 초, 정수(세계가 서는 첫날 0시가 0). **번호** `k` 정수. 사람 자료의 `key`는 우연의 열쇠다.

### 물건 (`own.things`) — 몸도 물건이다

```js
{ k, kind, n, at, s, shape, marks }
// kind  생김새의 이름. 겉은 known.kinds[kind], 숨은 수치는 truth.kinds[kind]와 truth.mats[재질]
// n     온전한 것은 수(베어 먹던 것은 0.5), 흐르는 것(known.kinds[].flows)은 kg
// s     겪은 만큼. 0인 칸은 없다 { wet 머금은 물 0~1, sere 품은 물이 빠진 만큼 0~1, heat 지금의 온도(도), core 속의 온도, skin 겉이 그보다 더 뜨거운 만큼,
//        set 굳은(익은) 몫 0~1, brown 누렇게 된 만큼 0~3, burnt 숯이 되어 날아간 몫, rot 썩은 몫 0~1, dead 산 것이 죽은 만큼 0~1, spent 몸이 빼 먹은 만큼, work { 갈래: J },
//        foul freed 고르지 않게 썩은 것들이 섞여, 썩은 몫이 말하는 것보다 더(덜) 든 독 · 풀려난 질소 }
//        무게 = n × 생김새의 무게 × (1 - burnt) × (1 - sere × 품은 물의 몫) + 머금은 물. n 은 싱싱할 때의 양이라 말라도 그대로다
// shape 제 모양이 있을 때만(자른 것, 부러진 것, 몸의 자세 [{ pose, rod, r, fill }]). marks 자국 { chip, frayed, soil, … }
// at    자리. 이 가운데 하나
{ p, q, on? }                 // 놓였다. on이 있으면 그것에서 잰 점, 없으면 땅에서 잰 점
{ hand: [k, …], i }           // 손(여럿이 함께 쥘 수 있다)   { back: k } 등   { worn: k } 걸침
{ in: k } 속   { gut: k } 몸속   { hung: k, p, q } 걸림   { twig: k포기, p } 가지
{ way: [점, …], from, v, end, falls? } // 가는 중. 어느 초에 어디인지는 things.at(k, t)
```

- **속**은 이름이 아니라 몫이다(`truth.kinds[].of` 없으면 `truth.mats[].of` → `{ 성분: 몫 }`, 합이 1. 성분의 수는 `truth.stuff`). `things.mix(생김새)`가 더해 둔 것을, `things.meal(o)`가 하나를 삼키면 얻는 것을, `things.own(k)` `things.damp(k)` `things.sips(k)`가 품은 물 · 싱싱한 1kg에 든 물 · 머금을 수 있는 물을 준다. 식은 `0-kernel/stuff.js`. **법칙은 성분의 이름을 읽지 않는다.** 속이 안 적힌 것(돌, 쇠)은 익지도 썩지도 않는다.
- **섞기**는 `0-kernel/stir.js` 하나다. 성분 · 물 · 열 · 탄 것 · 썩은 것(과 그 독, 풀려난 질소)을 kg과 J로 더하고 섞인 뒤의 그릇으로 나눈다. 부을 때는 `things`가 스스로 부르고, 이길 때는 `things.mixed([것, …], 1)`로 읽는다. 1도 데우는 열은 `things.warmth(k)`(J) 하나다.
- 물에 잠겼나는 `from.bath(k)` 하나다(고인 물이든 그릇의 물이든).
- 기준(`on`)을 따라 세계의 자리는 `things.at(k, t) → { p, q }`가 센다. 세계의 점을 자리로 바꿀 때는 `things.seat(밑의 것이나 0, p, q, t)`.
- 돌려준 것은 얼려 있다. 바꾸는 길은 제출뿐이다.

### 이어짐 (`own.joins`)

`{ i, a: k, pa, b: k 또는 0, pb, by: { k 끈, turns } | { glue } | { fit: 1 }, firm 0~1 }`. `pa` `pb`는 그 물건 안의 점(땅이면 세계의 점).

### 힘과 이어짐

- **하중**(`0-kernel/strain.js`, 순수 함수라 마음도 제가 믿는 물건으로 부를 수 있다): `balance(P, L) → { f, m, r, off, moves, lean }`. `P` 조각 `[{ c 무게중심, kg, push: [[점, 힘 N], …], fix }]`, `L` 붙든 데 `[{ a 몇째, b 몇째나 -1(땅), p 점, kind }]`: `lean` 닿음 `{ n b가 a를 미는 쪽, mu, part }` · `tie` 이음 `{ cap N, r }` · `root` 박힘 `{ cap: { up, down, turn }, r 깊이 }`. `r`은 당기는 힘 ÷ 버티는 힘이라 1을 넘은 데가 풀린다. 매듭은 버티는 것보다 세게 비틀면 풀리지 않고 돌아간다. `moves`가 1인 조각은 가만히 있기 어렵다는 **어림**이다. 정말 움직이는지는 법칙이 1초 흘려 보고(`2-law/strain.js`의 `moves`) 정한다. 여러 데가 받치는 막대가 데마다 얼마를 받나는 `props(반 길이, 받치는 점들, 누르는 힘들, N/m)`. 하나가 휘는 것은 `bends(막대나 판, [[점, 힘], …]) → { r, s 가장 버거운 데, sag }`. 박힌 힘은 `rooted`, 바람과 물은 `drag`. 마음은 겉으로 보이는 모양과 겪어 배운 `cap` `hold`만 넣는다. 묻힌 깊이와 `firm`은 지각이 주지 않는다.
- 법칙이 참 물건으로 같은 것을 셀 때: `from.group(번호들)` `from.frame(번호들, { push })`가 `P` `L`을 만든다. 밟는 무게는 `tread`가 받치는 것과 묶고 있는 것을 따라 하나씩 내려가며 센다. 탄 만큼 가늘어지고 끈도 약해진다(`hold.sound`). 젖거나 탄 조각이 있는 무리는 그만큼이 달라질 때마다 다시 센다.
- **물이 띄우는 힘**: 덩이마다 잠긴 만큼(`from.float.hulls(k)`, 속이 빈 그릇은 겉이 한 덩이). 받침은 `from.currents(k, v)`에서 읽고(셋째 값이 1이면 물), 움직이는 동안은 `tumble.flow`가 `sea` `run`과 `hull`로 짧은 사이마다 다시 센다. `ground.level`은 비탈의 얇은 물을 땅을 따라 덮는 것으로 본다.
- **이은 것이 움직일 때** `flow`의 `T: [{ a, b, pa, pb, to, turn N·m }]`: `turn`까지는 비틀어도 돌지 않는다. 굳은 몸이 멎었는지는 빠르기가 아니라 정말 옮겨 간 만큼으로 본다.
- **드는 모양**: 힘의 합이 무게를 넘어도 쥔 데들이 무게중심을 떠받치지 못하면 먼 끝이 땅에 끌린다(`from.heave(k) → {} | { low } | null`, 그 끝은 `at.low`에 남고 `carry`가 `things.tip`으로 적는다). 셋 넘게 쥐면 가장 먼 두 손이 막대의 자리를 정하고 나머지는 제 쥔 데에서 팔이 닿는 만큼 안에 있다(`walk.js`의 `stiff`).
- **늘어놓는 차례**: 계산에 넣는 물건의 차례는 `hold.named(k)`로 정한다. 자리 · 모양 · 상태 · 빠르기이고 번호는 없다.
- **부딪힘** `['blows.put', { on, p, dir, J, P N·s, E, round, hard Pa, by?, with?, edge?, part?, fell?, back? }]`. 받침(`strain`)과 다침(`harm`)이 그 초에 읽고 비운다. 무엇이 때렸든 여기에 넣으면 된다. `hard`는 늘 `from.hard(k)`, `round`는 때린 것의 둥근 반지름, `E`는 물러나는 것과 나눠 닿은 것을 뺀 한 데의 세기다.
  - **휘두름은 하나다**(`force.js`의 `swing`): 몸에도 물건에도, 옆으로도 아래로도, 맨손도 연장도 손이 닿는 초에 한 번 부딪히고, 그 뒤로는 이어서 민다(`from.pushes`). 팔은 2초(`BEAT` = 휘두르는 일 8J/kg ÷ 이어 내는 힘 4W/kg)에 한 번 되돌아오고 몸의 `swung`에 적힌다. 그래서 10초를 하나로 내든 열로 나눠 내든 같다. 시계가 그 초마다 법칙의 `beat(g, who) → 다음 초나 null`을 부른다. 휘두른 것도 저가 준 만큼 받는다(`back`).
  - **깨짐은 식 하나다**(`0-kernel/harm.js`의 `cracks`): 무른 쪽이 눌리며 삼키고, 남은 힘을 재질의 `hold` × 두께² × 모양이 버틴다. 속이 빈 그릇은 벽이 껍데기이고(`from.rind`, 조각이 조금씩 꺾여 이어졌는지를 `0-kernel/walls.js`가 모양에서 센다. 모서리에서 먼 판판한 데는 판이다. 맞은 조각의 두께를 읽는다), 달걀 · 조개는 자료의 `rind: { mat, th }`가 껍데기다. 무엇이 깨지기 쉬운지는 어디에도 적지 않는다.
  - **받는 쪽도 움직인다**(`2-law/aside.js`, `0-kernel/yields.js`): 땅과 물은 `on: 0`으로 같은 부딪힘을 받는다(`v` 빠르기, `foot` 닿은 넓이, `sea` 물낯). 버티는 압력 = 단단함 + ½ × 빽빽함 × 빠르기². 자국이 제 무게로 안 무너질 만큼 단단하면 남고(파인 흙은 둘레에 쌓인다), 아니면 도로 차고 튄 것이 둘레에 떨어진다. 튄 물은 거기 쏟은 물이라 `puddle`이 적신다. `from.bed(점, sea)`가 거기 받는 것이다.
  - **통째로 휘는 것**은 `from.flex(k, p, dir)`(N/m, 덩이는 Infinity, 그쪽을 막는 것이 없으면 0)와 `from.jolt(E, 그것)`(가장 셀 때의 힘)이다. 감아 묶은 데는 미끄러지며 세기를 먹는다.
  - 떨어지는 것이 놓여만 있는 것을 치면 그것도 함께 푼다(`fall.js`의 `woke`). 처음부터 겹쳐 있던 것을 뗄 때는 무엇이 받치는 쪽으로 밀지 않는다: 땅은 비키지 않는다.
- **외우기**: `strain`은 같은 놓임(자리 · 무게 · 닿은 데 · 걸린 힘 · 탄 만큼)에 앞의 답을 쓴다. 저장하지 않고, 하나라도 다르면 다시 센다.
- **굳은 것이 움직일 때** `at: { way, from, v, end, q, falls: 1, go: { v, w, wind?, root? } }`. 초마다 `fall.land`가 굳은 몸의 계산을 1초 돌린다. 손을 떠나 던져지는 것도 같다.
- **가리킴의 `at`**: 손을 댈 데가 물건의 자리와 다를 때 `{ p, like, at: [x, y, z] }`(들보의 끝, 말뚝의 머리). 긴 것을 쥐면 쥔 데가 `at.g`에 남는다. 차례에 `till: { give: 1 }`이 있는 쥐기는 남이 거들어 들릴 때까지 붙들고 있다.
- **감기** `to: { p, like?, and? }` 저 점에서 맞닿은 둘. **붙이기** `to: { p }`. **떼기** `what`은 끈이나 이어진 조각, `with: { hand }` 연장.
- **받은 일** `s.work`(J). 갈래의 이름은 넷이다(`0-kernel/force.js`의 `wayOf`): `split` 날로 결을 따라 쪼갬 · `cut` 날로 가로질러 가름 · `press` 내리누르고 침 · `rub` 비비고 돌림. 땅 자료의 `truth.turns[].work`도 같은 이름을 쓴다.
  - 힘의 법칙은 이것이 그 갈래의 일로 딴것이 될 수 있는지를 묻고(`from.works.turned`), 있으면 그것이 바라는 꼴로 먹힌 몫을 세어 갈래의 이름으로 쌓는다. 다 차면 `turn`이 딴것으로 바꾼다. 없으면 가로지른 날만 `cut:<조각>:<가운데에서 잰 m>`로 자리마다 쌓고, 다 차면 `sever`가 가른다. 나머지 힘은 남는 것이 없다. 줄기에 달린 낟알처럼 포개진 것은 자리로 나누지 않는다.
  - 힘은 무엇이 되는지 모르고 변하는 법은 무엇으로 쳤는지 모른다. 둘은 `2-from/works.js`에서만 만난다: `contact(몸, with)` 닿는 것의 모양 · `meets(몸, 힘, with, k, 점)` 정말 닿는 것과 결 · `turned(닿는 것, 힘, k, 결, 받침)` 먹힌 몫과 남은 일.
  - 맨손으로 돌짝을 옆으로 밀면 그 위나 속의 것이 갈린다(`truth.kinds[].mill`). 가리키는 것은 갈릴 것이 아니라 돌짝이고, 손을 댈 데는 `at`이다. 섞인 것과 돌짝 위의 것은 저마다 다른 데에 손을 대도 한 가지 일로 함께 센다.
  - 딴것으로 바꾸는 데 먹힌 몫은 밀지 않는다(`from.pushes`). 가지 · 그릇 · 손이 붙들고 있거나 맨손으로 들 만한 것은 맞아도 물러나지 않는다.
  - `till: { give: 0 }` 먹히는 동안만 한다. 한 번 해 보아 안 먹히면 그 초에 안 된 것(`no`)으로 끝난다.
- **겉에 보이는 겪은 만큼**(`look`): `wet` · `burnt` · `hue` 본디와 달라진 빛깔 `[빨강, 초록, 파랑]`(0.1씩) · `thin` 물이 빠져 쪼그라든 만큼 · `steam` · 코에 닿으면 `toast` 구수한 만큼(가까울 때만, 뜨거우면 멀리) `foul` 고약한 만큼(많이 썩을수록 멀리). 무엇이 어디까지 되었는지는 주지 않는다.
- **겉에 보이는 이어짐**(`look`): `winds` 감긴 횟수 · `cut` 벤 자국 · `sags` 휜 만큼 · `sways` 바람에 흔들림 · `stuck`. **느낌**: `press` 눌림 · `stuck` 매여 있음 · `loose` 안 붙음 · `gives` 먹히는 몫 · `pull` `push` `hit` `heavy`.
- **물과 바람**: 매이거나 박힌 것이 버티는지는 `strain`이 60초마다 센다(물은 `ground.run(x, z)`, 바람은 `sky.wind()` `sky.blows()`). 매이지 않은 것이 뜨고 떠내려가는 것은 `drift`, 가벼운 천이 날리는 것은 `blow`다. 떨어지던 것이 뜨는 것이면 물낯에서 멎는다(`from.float`).
- **힘은 하나다**(`2-law/force.js`). `dir`은 세계에서 잰 쪽이다. 사람을 얼굴로 가리키든 점으로 가리키든 부딪힘에서 상처가 나온다. 맨손으로 남과 함께 쥔 것을 당기면 겨루기(`tug.js`), 혼자 쥔 막대면 꺾기, 끝에 손을 펴면(`let`) 던지기다.

### 몸짓 · 차례 · 가리킴

```js
{ do: 'go', path: [[x, y, z], …] | after: 가리킴, pace 0~1, gap }
{ do: 'pose', pose: 'stand|sit|lie|kneel|crawl', at, dir }
{ do: 'join', how: 'grip|lay|wind|stick', what: 가리킴, n, to, turns }
{ do: 'part', how: 'drop|peel', what: 가리킴, n }
// 떼기의 가리킴: { hand } 든 것을 놓는다 · { self: 1 } 제 몸이면 남의 등과 손에서 내려선다 · { gut: 1 } 뱃속의 것이면 몸 밖으로 내놓는다
{ do: 'force', with: 가리킴 | null(맨손), on: 가리킴, dir: [x, y, z], size 0~1 }
{ do: 'gulp', what: 가리킴, n }      { do: 'rest' }
// 가리킴: { p, like, marks } 저 점에 있는 저렇게 생긴 것(그릇에 든 것은 그릇의 점) · { hand: i } 내 손의 몇째 · { self: 1 }
// lay의 to: { p, q } | { in: 가리킴 } | { hand: 가리킴(사람) } | { worn: 1 } …
// 차례의 한 칸: { act, for: 초, till: { give, heat }, let: 1(끝에 손을 편다), feet: { path | after, pace } }
// 말: { to: { p, face } | 'all' | 'sky', loud 0~1, c: 내용 }
```

결과 `did[]`: `{ i 몇째 칸, do, how, sec, moved, at, got: [{ like, n }], left: [{ like, n }], cut, no }`. 느낌 `felt[]`: `{ what, … }`.

## 3. 새 법칙을 더하는 법

- 파일 `2-law/<이름>.js`: `export const needs = { read: ['things.of', 'from.find', …], submit: ['things.move', …], on: ['things.place' | 'things.state' | 'joins' | 'ground' | '모듈.함수'] }`와 `export const make = (read, submit, truth, known) => ({ … })`. `read`에는 적은 함수만 온다.
- **몸짓의 법칙**은 `begin(g, who)` `due(g, who) → 초나 null` `wants(g, who, sec) → 바람들` `done(g, who, got)`(뜻대로 안 됐으면 `false`를 돌려준다) `sofar(g, who, got) → 남은 몸짓`(이어지는 것만). 바람은 `{ on: 번호나 이름, kind: 'whole|flow|room|force', n, rate, d, f, have }`이고 `3-run/clock.js`의 `settle`이 같은 것끼리 모아 나눈다(`0-kernel/share.js`). 힘은 모두에게 합 `f`가 오고 한 사람에게만 `lead: 1`이 온다: 그 사람이 옮기는 제출을 낸다. 같은 초에 남이 먼저 바꿔서 제출이 안 받아지면 그 사람의 결과에 `no`가 간다. `g`에는 차례의 칸(`till` `let`)과 눈으로 좇는 것(`eyes`)이 들어 있다.
- **느린 법칙**은 `run(T초)`, **바뀌면 불리는 법칙**은 `run(moves, names)`. `names`는 `Map(바뀐 것의 이름 → [번호나 칸, …])`이라 온 땅을 훑지 않아도 된다. `needs.on`에 없는 이름을 적으면 세울 때 멈춘다. 등록은 `3-run/laws.js`에 불러오는 한 줄과, `ACTS` `SLOW` `REACT`의 **제 묶음 자리**(`// 힘과 이어짐:` 같은 줄 바로 밑)에 한 줄.
- 제출 `submit([['things.move', k, n, from, to], …], 만든 쪽)`: 다 되거나 하나도 안 된다. `things.gain(생김새, to, 까닭)` `things.lose(k, n, from, 까닭)`의 까닭이 없으면 앞뒤 무게가 같아야 한다. 앞줄이 옮기거나 만든 것은 `{ of: 줄 번호 }`로 가리킨다. 물이 드나드는 것은 `things.turn(k, { wet: d }, 까닭)`. 쥐기와 놓기는 `things.grip(k, n, [몸])` `things.let(k, 몸, 놓을 자리, n)`.
- 자는 사람을 깨우는 것도 사람을 까닭 있게 부르는 것도 법칙이 **느낌**을 제출해서 한다: `['bodies.feel', 몸, { what, … }]`. 같은 느낌을 되풀이해 보내지 않게, 앞에 알린 세기를 `bodies.told`에 적고 눈에 띄게 달라졌을 때만 보낸다.
- 상태의 소유자를 더하려면 `1-world/1-own/<이름>.js`에 `make → { read, can, do, rev, save, load }`를 짓고 `3-run/wire.js`의 `own`의 제 묶음 자리에 한 줄. 무게를 가진 소유자는 `read.total()`(kg)을 내놓는다. 제출마다 모든 소유자의 합을 비교해 새는 것을 잡는다. 붙들어 둔 값은 저장하지 않고, 저장했다 이은 것과 답이 같아야 한다.
- 소유자가 새 번호를 받는 함수가 있으면 `make`가 돌려주는 것에 `fresh: ['light', …]`를 적는다. 제출이 그 함수를 `do.light(값, 새 번호)`로 부른다(`joins.tie`가 본보기다). 그런 소유자는 `read.get(번호)`로 있는지 물을 수 있어야 한다.
- 몸의 느낌 값(허기 · 졸음 …)은 `bodies.js`의 `NEEDS`에 제 묶음 줄로 더하고, 그것을 바꾸는 식은 제 법칙 파일에서 `bodies.need`로 낸다. `live.js`에 더하지 않는다.
- 놓기 `lay`의 `to`: `{ p, q }` `{ in }`은 있다. `{ hand: 가리킴 }`(건네기) `{ worn: 가리킴 }`(입히고 입기) `{ back: 가리킴 }`(업기)은 말과 사람 사이 묶음이 짓는다.
- 불의 소유자 이름은 `fire`이고 `read.lights()`가 `[{ p, W }]`를 준다. 밝기는 그것을 읽는다. 바뀔 때만 새 목록을 돌려준다.
- 여러 소유자에서 나오는 값은 `1-world/2-from`. 지금 있는 것(힘과 변하는 법은 위 「힘과 이어짐」): `walls() blocks() floors(x, z) rests(k) gap(k, 상자들, 묻혀도 되는 깊이, 받치지 못하는 것)`(그대로 내리면 얼마 만에 처음 닿나) `on(k) covers(p) find(몸, 가리킴, eyes, 눈으로만) can(몸, 점) pool(몸, 가리킴) clear(a, b) up(몸, 자세) tied(k) first see`.

## 4. 지각을 더하는 법

`2-law/sense/<이름>.js`: `export const needs = { read: […] }`와 `make(read, truth, known, X) → { near(ctx), round(ctx) }`. 여러 감각이 같은 칸(목록)을 채우면 이어 붙는다. 저마다 7절의 칸 몇을 채워 돌려주고 `2-law/sense.js`의 `PARTS`에 한 줄. `ctx = { k, t, b, w 자리, e 눈, sl 자나 }`. 세계의 번호를 담지 않는다. 겉에서 안 보이는 것을 담지 않는다. 가까운 것부터. 받는 칸의 뜻은 DESIGN 7절이고, 모양은 이렇다:

```js
near:  { t, self: { p, q, pose, asleep, g: { hunger, thirst, tired, sleepy, cold, full, dirt }, sick, aches, pain, wet, hands: [{ like, look, with? }], worn, back, load, act: { i, do } | null, says? },
         movers: [{ face?, build?, p, v: [vx, vz], dir?, soon? }], light 0~1,
         heard: [{ from:[dx,dz] 온 쪽, loud, voice, to:'me|other|all|sky', c 내용 } | { from, loud, noise }],
         happened: [{ p, …무슨 일(like, n, fell, …), who?: { face … } }],
         felt: [{ what: 'near|blocked|pull|heavy|…', … }], did: [결과] }
round: { t, floor: [[칸, 밝기], [칸, 밝기, 0](바닥은 안 보이고 바로 곁이 보인다)], things: [{ i 처음 표의 몇째, look? } | { like, p, q, shape?, marks?, hung?(포기에 달려 있다), look }],
         people: [{ face?, build?, p, pose, still, hands, worn, act?, hurt?, thin?, shivers?, ill? }], beasts, plants, land, gate }
```
정확한 것은 `2-law/sense/*.js`를 읽는다.

## 5. 판단을 더하는 법

`2-mind/parts/<이름>.js`에 갈래 하나를 짓고 `2-mind/parts.js`에 한 줄. 갈래의 모양은 그 파일 머리에 있다.

- 갈래가 함께 쓰는 자(값의 크기, 가는 데 드는 것, 있다고 믿는 것)는 `2-mind/tools.js`에 있다. 거기에 더할 것이 있으면 더하되 남의 것을 고치지 않는다.
- 끝낸 칸의 결과는 그 칸을 낸 뜻에 모였다가 `next(m, aim, did)`로 온다. `did`의 줄마다 몸짓 `act`가 함께 있다. 뜻을 낼 때는 `{ acts, aim }`, 지금 못 하면 `{ aim, wait: 초 }`, 때가 되면 떠올릴 것이면 `mind: 초`. 다 했으면 `{}`, 할 길이 없으면 `null`이고 null은 「안 됐던 일」로 한동안 남는다.
- 해 보고 안 된 것은 횟수로 세지 않는다. `2-mind/memory.js`가 `m.fails`에 무엇이(`grip` `lay` `force` `go` …) 어디서 안 됐는지 적고, 후보와 다음 차례가 `X.sour`로 그것을 뺀다. 남는 길이 없으면 `null`.
- 사람에게 막혀 줄 서는 쉼에는 `queue: 1`을 적는다. 쉬는 길이로 알아보지 않는다.
- 마음 `m`은 글로 적을 수 있는 값뿐이다. 새 칸은 `born`에서 놓는다. 참에서 오는 처음 값(성미, 사이, 솜씨, 아는 법)은 `3-run/first.js`가 `more: { … }`로 건넨다.
- `m.self`(지금 제 몸) `m.t` `m.on`(처음 표의 몇째를 거기 있다고 믿나) `m.look`(그 지금 모습) `m.more`(다르게 본 것) `m.folk`(얼굴 → 마지막으로 본 모습) `m.fails`(안 됐던 데) `m.eats` `m.places` `m.nature` `m.doing`.
- 있다고 믿는 것은 `x.stock()` → `[{ like, p, n, i | id, in }]`. 길은 `W.reach(m, p, s)`(손이 닿는 데까지) `W.near(m, p, d)`(그 점의 d 안까지) `W.off(m, d, ok)`(지금 있는 데서 걸어서 d 안의 ok인 데). 걸음의 차례는 `X.go(m, 길)`이 내려서기와 줄서기까지 붙여 준다. 지도가 필요하면 `0-kernel/path.js`의 `route(지도, 시작, 끝, 닿는 거리, 서도 되나, 가장 먼 길)` · `line(지도, a, b, 들르기)`를 쓴다.
- 여러 번에 걸친 일은 `aim`(뜻)을 두고 `next`로 잇는다. 한 번에 멀리까지 다 적지 말고 한 자리에서 할 만큼만 낸다.
- 값의 크기는 옛 엔진의 식을 옮긴다. 갈래마다 같은 저울이어야 한다: 못 견디게 된 허기가 100까지, 소일은 0 ~ 8.

## 6. 돌려 보기

- `build(load('brook'), { seed, strict: true, people, minds, saved }) → { run(초), save(), bench: { own, sub, from, minds } }`. `strict`면 제출마다 무게를 재고, 오가는 값을 글로 적었다 읽는다.
- 한 사람의 하루 보기: `node tools/day.mjs <땅> <시간>`.
- `node --test engine/test/*.test.js`.
- 한 사람을 한 줄로 보기: `node tools/long.mjs <땅> <시간>`과 `long.mjs see <땅>`(고른 수, 막힘, 먹고 마신 수, 잔 시간, 까닭마다의 수). 저장하며 살리고 서면 거기서 잇는다.

## 7. 나눠 짓기

- 묶음마다 제 작업 폴더(git worktree)에서 짓고 제 가지에 커밋한다. main에는 합치는 사람 하나가 올린다. 30분쯤마다 돌아가는 데까지 커밋한다.
- **제 자리**: 새 파일, 그리고 `3-run/laws.js` `3-run/wire.js` `2-mind/parts.js` `2-law/sense.js`의 제 묶음 줄. 함께 쓰는 파일(`0-kernel/*` `1-world/*` `3-run/clock.js` `walk.js` `2-mind/{think,memory,way,tools,common}.js`)은 정말 모자랄 때만, 남이 쓰는 뜻을 바꾸지 않게 더하기만 한다. 더한 것은 보고에 적는다.
- **옮긴 표**: `docs/ledger/<옛 파일>.json`. 옮기거나 버린 함수마다 `to`(새 파일#함수)나 `to: 'x'`와 `why`를 적는다. `node tools/ledger.mjs left <옛 파일>`이 남은 것을 말한다. 줄 하나에 함수 하나라 여럿이 고쳐도 겹치지 않는다.
- **다 됐다**는 것: 그 묶음의 `DESIGN.md` 13절 장면과 `MUST.md`의 장면이 진짜 마음과 진짜 법칙으로 돌아가고, 까닭을 뒤집은 짝이 있고, 저장해 이어도 같고, 짧은 시험이 모두 통과하고, 제 파일들의 표에 남음이 없다.
- 보고는 작업 폴더의 `.report.md`: 된 장면 · 안 된 장면 · 빠져 있던 법칙 · 잠정으로 둔 수 · 함께 쓰는 파일에서 바꾼 것 · 다음 사람이 알아야 할 것.
