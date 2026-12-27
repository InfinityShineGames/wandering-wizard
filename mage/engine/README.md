# engine: 모듈 사이의 약속

구조와 까닭은 `../docs/DESIGN.md`에 있다. 여기에는 여러 사람이 나눠 지을 때 서로 맞아야 하는 **값의 모양과 함수**만 적는다. 둘이 어긋나면 DESIGN이 맞고 여기를 고친다.

## 1. 지키는 것

- 폴더 `숫자-이름`은 아래 숫자만 부른다. 같은 숫자끼리는 부르지 않는다. 지금 엔진 `../sky`는 아무것도 부르지 않는다. 식과 수치는 옮겨 적는다.
- `class` · `this` · `prototype` · 파일 맨 위의 `let` · 파일 맨 위에 담아 두는 `Map`과 배열 · `globalThis` · `Date` · `Math.random`이 없다.
- 기기마다 답이 다를 수 있는 계산을 쓰지 않는다: `Math.sin` `cos` `tan` `atan2` `exp` `log` `pow` `hypot` `**`. `Math.sqrt` `abs` `floor` `min` `max` `round`는 된다.
- 엔진 파일에 물건 · 땅 · 사람 · 까닭의 이름을 적지 않는다. 이름은 `0-land`의 자료와 시험에만 있다. 재질의 수치와 모양으로 가른다.
- 파일 하나에 한 가지 일. 맨 위에 무엇을 하는지 한두 줄. 주석은 까닭만.
- 숫자는 근거를 옆에 적는다. 근거가 없으면 「잠정」.
- 시험은 `test/`에 둔다. 시험마다 까닭을 뒤집은 짝이 있고, 지키는 것을 망가뜨리면 떨어지는지 한 번 확인한다.

## 2. 값의 모양

- **점** `[x, y, z]` m. y가 위. **방향** `[x, y, z, w]` 사원수, 없으면 `[0, 0, 0, 1]`.
- **때** `t` 초, 정수. 세계가 서는 첫날 0시가 0이다.
- **번호** `k` 정수(`0-kernel/rand.js`의 `number`). 몸도 물건이라 몸의 번호도 `k`다. 사람 자료에 적힌 `key`는 우연의 열쇠다.

### 물건 (`things`)

```js
{ k, kind, n, at, s, shape, marks }
// kind  생김새의 이름. 재질과 모양은 known.kinds[kind], 숨은 수치는 truth.kinds[kind]와 truth.mats[재질]
// n     온전한 것은 수, 흐르는 것(물 · 낟알 · 가루 · 흙)은 kg
// at    자리
// s     상태 { wet 0~1, rot 0~1, old 0~1, burnt 0~1, heat 도, work {갈래: J}, born t }. 0인 칸은 적지 않는다
// shape 자르거나 부러져 제 모양이 있을 때만. marks 자국 { chip, frayed, soil, … } 있을 때만
```

**자리**는 이 가운데 하나다.

```js
{ p, q }                         // 놓였다. p는 그 물건의 바닥 가운데
{ hand: [k몸, …], i }            // 손. 쥔 몸이 여럿일 수 있다. i는 그 손의 몇째
{ back: k몸 } { worn: k몸 }      // 등, 몸에 걸침
{ in: k } { gut: k몸 }           // 무엇의 속, 몸속
{ hung: k, p, q }                // 무엇에 걸림
{ twig: k포기, p }               // 가지에 달림
{ way: [점, …], from: t, v, end } // 가는 중. 걷기 · 날기 · 뜨기. v m/s. end 닿는 초(없으면 끝없이)
```

어느 초에 어디 있는지는 `things.at(k, t)`가 점과 방향으로 돌려준다. 손 · 등 · 속에 있으면 그 몸이나 그릇을 따라간 점이다.

읽는 함수가 돌려주는 것은 얼려 있다. 바꿀 때마다 새 것으로 갈아 끼운다. 그래서 베끼지 않아도 밖에서 못 고친다.

### 생김새 (`known.kinds`)

```js
{ mat: '재질', parts: [ { rod: [점, 점], r } | { plate: 가운데, u, v, a, b, th } | { block: 가운데, h: [반x, 반y, 반z], q } ],
  fill,          // 물질이 찬 몫. 없으면 1
  per,           // 한 무더기로 쌓일 때 한 자리의 수
  flows,         // 흐르는 것
  holds,         // 담을 수 있는 L. 속이 있는 것만
  opens }        // 위가 트였나(비가 들고 속이 보인다)
```

y의 0은 놓이는 바닥이다. 묻힌 데는 0보다 작다. `u` `v`는 판의 두 축(길이 1), `a` `b`는 반 길이, `th`는 반 두께.

### 이어짐 (`joins`)

```js
{ a: k, pa: 점, b: k 또는 0(땅), pb: 점, by: { k 끈, turns } | { glue: 재질 } | { fit: 1 }, firm: 0~1 }
// pa pb는 그 물건 안의 자리(물건이 움직이면 따라간다). 땅이면 세계의 점
```

### 몸짓과 차례

```js
{ do: 'go',    path: [점, …] | after: 가리킴, pace: 0~1, gap }
{ do: 'pose',  pose: 'stand' | 'sit' | 'lie' | 'kneel' | 'crawl', at, dir }
{ do: 'join',  how: 'grip' | 'lay' | 'wind' | 'stick', what: 가리킴, n, to, turns }
{ do: 'part',  how: 'drop' | 'peel', what, n }
{ do: 'force', with, on: 가리킴, dir, size }
{ do: 'gulp',  what, n }
{ do: 'rest' }
// 말은 따로: { to: 가리킴 | 'all' | 'sky', loud, c }

// 가리킴
{ p, like: 생김새의 이름, marks }   // 저기 있는 저렇게 생긴 것. 어두우면 like 없이 { p, feel: { r, len } }
{ hand: i }                        // 내 손에 든 몇째
{ self: 1 }
// lay의 to: { p, q } | { in: 가리킴 } | { hand: 가리킴 } | { mouth: 가리킴 }

// 차례의 한 칸
{ act: 몸짓, for: 초, till: { give, heat }, let: 1 }
```

### 결과 (`did`)

```js
{ i: 차례의 몇째, sec, moved: m, at: 점, got: [{ like, n }], left: [{ like, n }], push: N, heat: 도, cut: 1 }
```

## 3. 소유자의 함수 (`1-world/1-own`)

파일마다 `export const make = (seed자료) => ({ read, can, do, rev, save, load })`.

- `read` 읽는 함수. `do` 바꾸는 함수. `can` 같은 이름으로, 할 수 있는지 묻는다(양은 더해서 묻는다). `rev(뜻)` 그 뜻이 바뀐 횟수.
- **`things`**
  - read `of(k)` `near(p, r)` `in(k)` `held(몸)` `worn(몸)` `back(몸)` `at(k, t)` `all()` `kg(k)`
  - do `move(k, n, from, to)` `turn(k, 바뀐 만큼)` `gain({ kind, n, s, shape }, to, 까닭)` `lose(k, n, from, 까닭)` `shape(k, 새 모양, marks)`
  - rev `block`(길과 눈길을 막는 것) `floor`(딛고 얹히는 면) `place`(무엇이든)
- **`joins`** read `of(k)` `all()` · do `tie(이어짐)` `untie(i)` · rev `join`
- **`ground`** read `y(x, z)`(파인 만큼까지) `water(x, z)`(깊이 m) `cells()` · do `dig(칸, m)` `pour(칸, L)` `flow(T, 막는 것)` · rev `wall`(못 지나는 칸) `floor`
- **`bodies`**
  - read `of(몸)` `all()`
  - do `eat(몸, kcal, L)` `tire(몸, J)` `ease(몸, 초)` `need(몸, { hunger, thirst, … })` `pose(몸, 자세, dir)` `hurt(몸, 부위, J)` `sleep(몸)` `wake(몸)` `begin(몸, 차례, t)` `step(몸, 진행)` `speak(몸, 말, t)` `note(몸, 결과)` `told(몸)` `looked(몸, t)` `die(몸, 까닭)`
- **`news`** read `for(몸, t)` `hums()` · do `put({ t, kind: 'say' | 'noise' | 'event', p, loud, … })` `hum(k, { p, loud, from })` `hush(k)` `clear(t)`
- **`time`** read `now()` `seed()` · do `step(초)`
- **`sky`** read `light(t)` `rain()` `wind()`
- **`ledger`** do `line(…)`. 읽는 것은 화면과 시험뿐

`bodies.of(몸)`의 모양

```js
{ k, key, face, voice, sex, age, tall, strong, pose, dir, asleep, alive,
  g: { hunger, thirst, tired, sleepy, cold, dirt }, sick, wounds: { 부위: 값 }, gasp,
  hands: { list: 남은 차례, i, act, from: t, eyes: k 좇는 것 }, mouth: { say, from: t },
  did: [결과], felt: [느낌], sawAt: t }
```

## 4. 제출 (`1-world/3-submit`)

`submit(ops, 까닭) → true | false`. `ops`는 `[['things.move', …], ['bodies.eat', …]]`. 같은 것에 걸린 양을 더해 `can`을 모두 묻고, 되면 모두 한다. 앞뒤의 kg 합을 재서 `gain`과 `lose`로 설명되지 않으면 던진다. 바뀐 값의 이름(`things.place` `joins` `ground.floor` …)을 돌려받을 수 있게 모아 둔다. 진행이 그것으로 「바뀌면 불리는 법칙」을 부른다.

## 5. 나온 값 (`1-world/2-from`)

- `walls()` → `{ N, C, wall, way }` 길 지도(0.2m 칸, 몸 굵기만큼 물러남). `blocks()` → 눈길을 막는 것의 색인(`0-kernel/sight.js`)
- `floors(x, z)` → 그 점의 면들 `[{ y, k }]`, 높은 것부터
- `rests(k)` → 무엇에 얹혔나 `[{ k 또는 0, p, 몫 }]`. `on(k)` → 그 위에 얹힌 것
- `groups(k)` → 이어지고 얹힌 무리
- `covers(p)` → 그 점 위를 덮은 몫 0~1

## 6. 0층의 식

- `rand.js` `hash` `chance` `number` · `path.js` `route(map, a, b, over)` `straight` `lengthOf` · `sight.js` `boxOf` `index` `between` `bright` `catches`
- `share.js` `share(바람들, 있는 것)` 같은 초의 나눔 · `meet.js` `meet(몸들, 1초)` 만나는 때 · `fall.js` 떨어지고 구르고 쌓임 · `load.js` 힘이 이어짐을 탐

## 7. 마음 (`2-mind`)

`make(known) → { receive(mind, near, round), judge(mind), born(사람 자료) }`. `mind`는 글로 적을 수 있는 값뿐이다.

`near` = `{ t, self, movers, heard, happened, felt, did }`, `round` = `{ floor, things, people, beasts, plants, land, gate }`. 칸은 DESIGN 7절.

## 8. 진행 (`3-run`)

- `build(땅, { seed, people, things }) → world` · `save(world) → 글` · `load(글) → world` · `run(world, 초)` · `bench`(시험이 상태를 놓는 하나뿐인 길)
