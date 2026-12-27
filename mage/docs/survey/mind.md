# 사람의 판단이 지금 무엇을 읽고 무엇을 바꾸나 — 사실만

- 대상: `/home/claude/review_6/mage/sky`, 커밋 9c4e94d. 코드는 고치지 않았다. 줄 번호는 모두 이 커밋의 것이다.
- 센 방법: 코드를 직접 읽고, 구문 나무로 세는 스크립트로 빠진 곳을 찾았다. 실행으로 잰 것은 「(잼)」이라고 적었다. 스크립트는 `/tmp/inv/*.mjs` 에 있다.
- 읽는 것의 다섯 갈래: (가) 제 기억과 제 마음 칸, (나) 제 몸의 느낌, (다) 지금 보고 들은 것, (라) 땅 자료의 변하지 않는 값, (마) 세계의 참 상태.
- 이 문서는 제안을 담지 않는다.

## 0. 한눈에

- 판단은 두 집에 나뉘어 산다.
  - 세계를 들여오지 않는 파일: `mind.js` `talk.js` `rite.js` `needs.js` `feel.js`(단 `deltas` 는 세계를 받는다) `order.js` `known.js` `said.js` `limbs.js` `want.js`, 그리고 `span.js` `course.js` `shell.js` `hurt.js` 안의 몇 함수(`building` `barred` `fording` `wading` `later` `draining` `rests` `mourning`).
  - 세계의 메서드(`this`)로 사는 판단: `ponder` 와 그 식구(짓기 궁리), `onward`, `sense`, `drawnOff`, `talks`, `heeds`, `short`, `missing`, `accuse`, `bother`, `owned`, `wonder`, `do_say` 의 상대 고르기 등. 아래 1-나.
- 첫째 집의 `heart(me, c)` 는 세계 객체를 만지지 않는다. 대신 `me` 가 사람 통째이고 `c` 에 함수 넷(`pick` `dist` `span` `nameless`)이 있다.
- 기억을 바꾸는 문장은 모두 약 580개다. 마음 파일에 약 190, 세계 파일에 약 385(함수 113개)다(잼, 별칭 때문에 몇 줄 오차).
- 기억 칸(`mem.*`)은 129가지다(잼). 마음 파일이 읽는 `me` 의 칸은 `mem` 과 `g` 를 넣어 47가지다.
- `heart` 는 한 사람에게 하루 35 ~ 50번 불린다. 한 번에 후보가 평균 10 ~ 13개다(잼, 네 땅에서 하루씩).

## 1. 판단에 드는 함수

### 1-가. 세계를 들여오지 않는 쪽

#### `mind.js` — 무엇을 할지

- `heart(me, c)` 2020
  - 고르는 것: 지금 할 만한 일들을 값이 큰 차례로 늘어놓는다. 첫째가 할 일이다.
  - 부르는 곳: `world.act` 1775(할 일이 비었을 때), `world.weigh` 1831(새로 안 것이 있을 때).
  - 돌려주는 것: `[{ why, v, s, x, whom, key, goal, sly, ask, swap, hunt, vow, looks, gaze, joy }]`. `s` 가 몸짓의 목록이다.
  - 바꾸는 것: `c.pick` 으로 후보마다 주사위를 한 번 굴린다(2028). 세계의 차례 수 `this.n` 이 는다.
  - 읽는 것: (가) `mem.gone` `mem.vain`.
- `consider(me, c)` 537 ~ 1128: 후보를 모두 만든다. 안에서 `relief` `shelter` `catching` `tending` `doorway` `building` `mourning` `draining` `granting` `joining` `make` 를 부른다.
  - (가) `mem` 의 24칸, `habit` `sk` `t` `prayed` `risen` `worked` `lost` `grief` `aim`.
  - (나) `g` 일곱 가지, `sick` `gut` `grime` `worn` `down` `wet` `clad` `hand`.
  - (다) `c.near` `dark` `late` `wet` `rain` `sky` `woke` `sinks` `hush`.
  - (라) `X` 의 성질, `WANT`(함께 쓰는 자리에 있어야 할 수) 743 ~ 765, `HOMES`, `PEOPLE.age`(`isChild` `youth`), `FAMILY`(`parentOf`).
- `reach(me, x, n, c, o)` 365: 손에 무엇을 넣는 길들. 제 손 · 제집 · 함께 쓰는 데 · 부탁 · 몰래. 값은 `{ s, m 시간, p 될 만함, sh 꺼림, n, ref, ask, sly }`. (가)(나)(다)와 `X.w`.
- `make(me, w, c, k, joy, after)` 1460: 만드는 일 하나의 값과 몸짓. `consider` 757 · 838 · 870 · 916, `handsOf.craft` 534 가 부른다. 바꾸는 것: 비 때문에 접으면 `mem.balk`(1680).
- `sites` 1307(어디서 하나), `arms` 1227(무엇을 쥐고 하나), `knack` 1193(하는 법), `spark` 1283(불을 어디서), `lend` 1264(어떻게 거드나), `source` 1389, `tap` 207, `target` 275, `crave` 297, `worry` 1135, `caring`(needs 135): 모두 `make` 와 `consider` 의 부품.
- `onSee(me, q, c)` 1950: 곁에 온 사람을 보고 안아 줄까, 칠까, 피할까. `world.sense` 1654 가 4분마다 부른다. 돌려주는 것 `{ now: [몸짓] }` 또는 `{ plan: [몸짓] }`. 바꾸는 것: `s.held` 1957, `me.shun`, `r.sore` 1963 ~ 1968.
- `lostFor(me, c)` 1978: 어디 있는지 물을 물건. `world.sense` 1664.
- `before(me, s)` 2035: 걸음 앞에 먼저 들 것. `world.act` 1785. 몸짓 `s.got` 을 적는다.
- `dares(me, s, c)` 2046: 몰래 집으려는 참에 손을 거둘까. `world.act` 1790.
- 법칙이 일을 하다가 그 자리에서 묻는 것들
  - `takes(me, q, x, n, swap)` 2068: 내미는 것을 받을까, 몇이나. `hands.give` 391.
  - `lets(me, q)` 2076: 내 손의 것을 가져가게 둘까. `hands.fromHand4` 239.
  - `given(me, x, n)` 2074: 받은 것을 먹고 싶나. `hands.give` 419. 돌려준 몸짓은 버리고 참인지만 본다.
  - `rouses(me, v, call, pick)` 2083: 잠결의 소리에 깨나. `sense.sounds` 32.
  - `onGreed(me, e, c)` 2084: 욕심껏 가져가는 사람을 나무랄까. `world.witness` 592.
  - `regrets(me, c, t, pick)` 2063: 때린 뒤 뉘우치고 사과할까. `hands.jostle` 788.
  - `playful(me, c)` 1692: 놀 마음이 있나. `consider` 1062, `world.after` 1911, `world.dodge` 1929.
- 까닭을 짚는 것: `suspect` 1815(누가 가져갔나), `blameFor` 1853(누가 깨뜨렸나), `blame` 124(무엇 때문에 앓았나). (가)만 읽는다.
- 기억으로 만드는 것: `remember` 1704, `swayBy` 1801, `mourn` 1900, `found` 1914, `learnName` 1886, `owns` 1837, `note` 242, `taste` 96, `saw` 110, `heed` 116, `felt` 1165, `watched` 1176, `practise` 259, `vain` 2001, `worked` 2009, `sneaked` 2053, `used` 2058, `gave` 2078, `hopes` 235.
- 아무도 부르지 않는 것: `onRain0` 1927.
- `handsOf(me, c)` 512: 순서(`order.js`)에 건네는 함수 묶음 `{ held, bel, kg, strong, cost, w, rel, kin, mate, craft }`. `mate` 는 함께 들자고 할 사람을 고른다.

#### `order.js` — 바라는 것에서 다음 몸짓 하나

- `order(me, g, c, H)` 46: 바람 `g`(`{k}` 짓기, `{cut}` 파기, `{who}` 묻기, `{dry}` 물 퍼내기, `{with}` 함께 들기)에서 지금 모자란 것 하나를 찾아 `{ s, x, m, key, v, whom }` 또는 `{ no }` 를 준다. `building` 286, `draining` 247 · 270, `mourning` 502, `doing.onward` 117 이 부른다.
  - (가) `mem.pic` `site` `cut` `pit` `body` `flood` `stock` `place` `bade` `craft`, 제 `x` `z` `at` `hand` `grip` `bear`.
  - (다) `c.near[].act`(남이 어디를 파나 181), `c.near[].bears` 406.
- `granting` 454: 들은 부탁을 들어줄까. `joining` 466: 눈앞의 일을 함께 할까. `aids` 449: 거드는 것의 값(`doing.drawnOff` 401 도 부른다). `effort` 414, `spent` 434: 들 시간 어림.

#### `needs.js` — 괴로움에서 할 일로

- `relief` 69(제 추움 · 앓음), `shelter` 107(비), `tending` 146(남의 괴로움), `catching` 316(새는 데), `caring` 135(그 사람 일이 내 일인 정도). 모두 `consider` 가 부르고 `add` 로 후보를 더한다.
- 바꾸는 것: `relief` 의 `E2` 66 이 `mem.hope` 를 적는다.
- `eased` 21 은 기억에 적는 것이다. 법칙이 부른다(`world.chill` 1600, `hands.wears` 273).

#### `talk.js` — 누구에게 무엇을

- `topic(me, q, c, chat)` 460: 이야기에서 꺼낼 말 하나. `world.talks` 2916 이 부른다. 돌려주는 것 `{ v, c, src, hop, ev, done, pass, seek }`. 꺼낼 것이 없으면 `null` 이고 그때 이야기가 끝난다.
- `hear(me, e, c)` 363: 말을 들었다. `mouth.heard` 199 가 부른다.
  - 갈래: `bidden` 61(부탁), `fill` 102(물음), `blamed` 154(나무람), `tell` 179(알림).
  - 돌려주는 것: 대꾸 `{ to, c, lie?, act? }` 또는 `null`. `act` 는 `{ give }` `{ lodge }` `{ go }` 이고, 말이 나갈 때 `mouth.acts` 가 할 일로 바꾼다.
  - 바꾸는 것: `mem` 의 30칸쯤, `me.think`, `me.wait.done`.
- `willing(me, q, f, c)` 23: 남이 바라는 일을 할까. `bidden` 이 부른다.
- `overhear(me, e, c)` 419: 곁에서 들은 말. `world.witness` 558. 이때 `c` 는 `{ t, near: [], pick }` 뿐이다.
- `nod` 426(맞장구), `urge` 456(할 말이 얼마나 급한가, `consider` 1004), `prayer` 662(무엇을 빌까, `mind.pray` 1698).
- `spoke(me, q, k)` 642: 말한 뒤 제 기억을 고친다. `mouth.utter` 175.

#### `rite.js` — 문

- `vow(me, c)` 34: 날을 잡을까, 붙들어 달라고 할까, 들어갈까. `world.sense` 1646. 돌려주는 것 `{ say?, set?, rise? }`. 기억을 열다섯 곳에서 바꾼다(39 ~ 106).
- `doorway(me, c, add)` 113: 문에 얽힌 후보. `consider` 1085.
- `friends` 28: 붙들어 줄 만한 사람들.

#### `feel.js` — 그 일이 나에게 무엇인가

- `stake` 73, `feel` 93, `mark` 101(얼마나 기억에 남나), `judge` 166(훔친 것인가 얻은 것인가), `unaccounted` 202(식구가 쓴 것보다 많이 줄었나): 판단이다. (가)만 읽는다.
- `sway` 123, `learnOf` 141, `usual` 112: 기억을 고친다.
- `deltas(W, e)` 15: 법칙이다. 세계를 통째로 받는다. 2-다의 「남의 참 허기」를 볼 것.

#### `known.js` `said.js` `limbs.js` `want.js`

- `known.js`: 이름 · 집 · 식구를 아는가. (가) `mem.who` `mem.gone`, (라) `PEOPLE.home` `PEOPLE.from` `FAMILY`. 같은 땅 사람의 집은 `PEOPLE[q].home` 에서 바로 읽는다(15).
- `said.js`: 말의 모양과 이름 붙이기. 읽는 것이 없다.
- `limbs.js`: 몸짓의 모양. 읽는 것이 없다.
- `want.js`: `irk` 4(불편이 쌓인다), `style` 14(짓는 버릇), `lesson` 24(버릇을 고친다). `mem.irk` `mem.craft` `sk`.

#### `span.js` `course.js` `shell.js` `hurt.js` 안의 순수한 쪽

- `building(me, c, add, calm, H)` span 249: 그려 둔 그림 가운데 지금 손댈 것. `p.lack` 을 적는다(271 · 290). `spotOf` 가 온 세계가 함께 쓰는 자리표 `POS` 에 칸을 만든다(259).
- `barred` 224, `across` 226, `fording` 232, `wading` 238, `later` 305, `digger` 39, `mine` 106: (가)와 제 위치. `mine` 은 `me.bank` 를 읽는데 그 값은 `Span.banked` 341 이 매분 적는다.
- `draining` course 227, `depthOf` 222, `yields` 224: (가)만.
- `rests` shell 190: 어디서 잘까. (가)만.
- `mourning` hurt 492: 묻어 줄까, 무덤에 갈까. 제 기억을 지운다(497 ~ 498).

### 1-나. 세계의 메서드로 사는 판단

#### 할 일 고르기와 이어 하기

- `world.act` 1740 ~ 1825: 섞였다.
  - 판단: 1761 ~ 1783(다음에 무엇을), 1784 ~ 1790(다시 따지기, 먼저 들 것, 손을 거둘까).
  - 법칙: 1791 ~ 1824(몸짓 하나를 해 보고 결과에 따라 다음으로).
- `world.weigh` 1827: 판단. 하던 일의 값 `me.val` 의 1.1배에 4를 더한 것보다 나은 것이 있으면 바꾼다.
- `world.sense` 1636: 판단. 보고 곧바로 하는 것. 불 위의 것(1639), `vow`(1646), `onSee`(1654), 물어보기(1664), 낯선 얼굴에게 말 걸기(1672), `urge`(1678).
- `world.urge` 1681: 판단. 허기 80, 목마름 78, 피로 93 을 넘으면 하던 일을 놓는다. 세 숫자는 코드에 박혀 있다.
- `doing.onward` 101: 판단. 바람 `me.goal` 이 남았으면 다음 하나를 고른다. 섞인 줄: 104 · 114 ~ 116 이 세계를 바로 본다. 118 이 `deemed` 를 부른다.
- `doing.deemed` 133: 섞였다. 「이만하면 다 섰다」는 그 사람의 판단인데, 결과를 세계의 참값 `f.done` 에 적는다(137 ~ 142).
- `doing.propped` 127: 지금 손을 놓으면 떨어지나. 그 사람의 그림과 세계의 조각을 견준다.
- `doing.drawnOff` 385: 함께 든 것이 딴 데로 끌릴 때 따를까 놓을까. 판단. 말하고(395) 할 일을 바꾼다(403 ~ 408).
- `world.body` 1539 ~ 1564: 쓰러진 사람이 어디로 기어갈까. 판단이 몸의 법칙 안에 있다. `me.plan` 과 `me.why` 를 바로 적는다(1561 ~ 1562).
- `world.early` 1615: 버릇 때문에 일찍 깨나. 몸의 법칙 안에서 `me.habit` 을 읽는다.

#### 짓기 · 물 · 묻기의 궁리

- `span.ponder` 1073: `act` 1773 이 `heart` 바로 앞에 부른다. 돌려주는 것이 없고 기억을 고친다(`stuck` `irk` `pic` `sig3` `thot` `site` `cut` `pit` `say` `asked3`).
- 그 식구
  - `yearn` 526: 막힌 물이 얼마나 마음에 걸리나.
  - `camps` 1263: 어디에 누울까.
  - `imagine` 874: 어떤 조각을 어디에 놓을까(그림).
  - `slopes` 1019, `fills` 1038, `ventAt` 1058, `clogs` 1062: 땅과 물의 높이.
  - `short3` 1188, `known` 857: 가진 것으로 되나.
  - `cautions` 1165, `consults` 1173, `busyAt` 1157: 누구에게 일러 주고 누구에게 물을까.
  - `rings` flow 399, `ditches` flow 367, `redraws` flow 383, `lines` flow 343: 어디를 얼마나 팔까.
  - `resting` hurt 414, `plotFor` hurt 457: 어디에 묻을까.
- `span.agree` 499: 식구와 자리가 갈릴 때 누구 뜻을 따를까. `mouth.heard` 225.
- `span.follows` 1181: 남의 그림을 따를까. `mouth.heard` 217.
- `shell.recall` 78: 옮겨 살 마른 자리. 비가 그칠 때 `flow.cleared` 271 이 모든 사람에게 돌린다.
- `flow.trace2` 442: 섞였다. 걸어가는 것(452 ~ 489)은 몸, 누구 탓인지와 따질지(491 ~ 506)는 판단.
- `flow.dams` 509, `flow.sees2` 531: 같다. 544 ~ 551 이 따질 사람을 고른다.
- `flow.told2` 561: 물을 보냈다는 말을 듣고 미안해할까.
- `span.brink` 573: 섞였다. 발을 담가 보는 것은 몸, 636 ~ 640 은 누구에게 알릴지.

#### 말

- `world.talks` 2892: 누구에게 말을 걸까(2926 ~ 2947), 이야기를 언제 그만둘까(2899 ~ 2920). 매분 모든 사람에게 돈다.
- `world.chat` 2875(내 쪽을 연다), `world.heeds` 2881(대꾸할까). `mouth.utter` 180 이 `heeds` 를 부른다.
- `mouth.do_say` 20: 섞였다. 25 ~ 27 이 그 집의 누구에게 말할지를 정한다. 나머지는 소리가 닿나를 본다.
- `mouth.loudness` 141: 얼마나 크게 말할까. 섞였다. 143 의 화와 145 의 소리 낮추기는 마음이다.
- `mouth.heard` 196: 섞였다. 202 ~ 209(물길을 터 줄까), 225 ~ 233(함께 짓자고 할까), 237 ~ 241(찾던 것을 알았으니 멈출까)이 판단이다. 나머지는 기억에 적기.
- `mouth.acts` 272: 하겠다고 한 것을 할 일에 끼운다(276 · 305).
- `world.thanks` 630: 고맙다고 할까. `witness` 안.
- `world.witness` 575 ~ 593: 가져가는 사람에게 그 자리에서 따질까 벼를까. 판단이 증거를 전하는 길 안에 있다.
- `world.missing` 1066: 없어진 것을 식구 누구에게 물을까. `world.accuse` 1044: 누구를 의심하고 따질까.
- `world.short` 2558: 떨어진 것을 누구에게 말하러 갈까.
- `raise.bother` 145: 거슬린 일을 누구에게 투덜거릴까.
- `rest.owned` 274: 깨뜨린 것을 말할까, 누구에게. `place.wonder` 290: 누가 깨뜨렸다고 여기고 따질까.
- `world.home` 2260 ~ 2262: 문에서 나와 누구에게 말할까.
- `hurt.unpin` 322 ~ 326: 들어내 달라고 누구를 부를까. 법칙 안.
- `sense.cries` 58, `hurt.pinned` 284: 소리칠까. 몸의 수치로만 정한다.

#### 손과 몸 안에 든 작은 판단

- `hands.hands2` 381 ~ 382: 받을 사람이 자면 그 집의 다른 누구에게 줄까.
- `hands.berth` 640 ~ 643: 뒷간 앞에서 얼마나 기다릴까. 성미와 급한 정도를 읽는다.
- `hands.hidden3` 667: 어디가 남의 눈에서 먼가. `world.dodge` 1921: 어디로 달아날까.
- `world.mine` 355: 이 물건을 집어도 되나. 주석이 「그 사람의 마음이다」라고 적혀 있다.
- `world.bench` 2303: 어디에 일감을 놓을까.
- `hands.feeds` 432: 와 보니 이미 먹었나. 받는 사람의 참 허기로 정한다.
- `heat.js` `give.js` `sense.js` 의 나머지에는 판단이 없다. `give.lets` 279 는 이름만 같고 손에서 놓치는 법칙이다.

## 2. 읽는 것 가운데 문제가 되는 두 갈래

(가) · (나) · (다)는 위 함수마다 적었다. 여기는 (마) 전부와, (라) 가운데 그 사람이 알 리 없는 것이다.

### 2-가. (라) 알 리 없는 땅 자료

- 남이 문으로 갈 뜻을 품었나 `PEOPLE[q].aim`: `rite.js` 31 · 72 · 103 · 148, `talk.js` 589.
- 동료가 누구인가 `PARTY`: `rite.js` 16.
- 식구가 제 몸처럼 지니는 물건 `PEOPLE[o].kit`: `mind.js` 1238 ~ 1239.
- 본 적 없는 일까지 포함한 만드는 법 전부 `ways()`
  - `mind.js` 272(`hand`), 311 ~ 323(`crave0`), 343(`other`), 353(`feeds`), 695, 1199(`knack`), 1445(`resembles`), `feel.js` 207, `world.js` 2561.
  - `make` 는 해 보았거나 본 일인지(1478)를 거르지만, 물건의 값을 매기는 `crave0` 는 거르지 않는다.
- 그 일에 드는 참 시간 · 나오는 수 · 어려움 `w.m` `w.n` `w.hard` `w.push.J`: `mind.js` 1254, 1512 ~ 1513, 1598, 1644, 1668.
- 힘의 법칙을 그대로 불러 받침이 듣는 정도를 잰다 `works(...)`: `mind.js` 1354. 자리마다 한 번 잰 값을 모든 사람이 함께 쓴다(`BEARS` 1306).
- 불자리의 참 온도 `fires0(s).hot`: `mind.js` 1336 ~ 1337. 불씨가 남는 시간 `coal(ref)`: 1280.
- 먹어 본 적 없는 것의 참 성질 `X[x].h` `raw` `d` `fuel`: `mind.js` 305, 353, 1236, `feel.js` 206. 다른 데서는 `eff`(제 경험)를 쓴다.
- 함께 쓰는 자리에 있어야 할 정확한 수 `WANT`: `mind.js` 743 ~ 765, `world.js` 819 ~ 825 · 2445.
- 무엇이 가장 좋은 연장인가 `isTool`: `mind.js` 684, 748, 751, 838, `feel.js` 201, `hands.js` 215.
- 낯선 사람까지 정확한 나이: `mind.js` 38 · 490 · 528, `needs.js` 137 · 261 · 268, `talk.js` 601, `rite.js` 31. 몸무게를 재는 `tall(PEOPLE[Q])`: `needs.js` 233.
- 나무가 선 자리 전부 `TREES`: `span.js` 928.

### 2-나. (마) 세계 쪽 판단이 바로 읽는 참 상태

#### 짓기 궁리

- `imagine` 이 읽는 땅바닥 `bedAt` 921 · 939 · 941 · 945 · 946, 물 깊이와 설 수 있나 `stands` `deepAt` 925 ~ 926, 수위 `levelAt` 942, 메운 양 `volume` 942 · 1000, 비울 데 `ventAt` 940, 식구 수 `mates` 977.
  - 보이는지 묻지 않는다. 읽은 바닥과 깊이의 81%가 그 사람에게서 12m 밖이다(잼, brook 엿새: `bedAt` 106,248번 가운데 85,673번).
- `slopes` 1020 ~ 1023(땅 높이와 이미 판 깊이), `fills` 1041 · 1052, `clogs` 1067(메운 흙의 두께). 거리를 묻지 않는다.
- `short3` → `known` 862: 제 손. 문제없다.
- `yearn` 565: 식구 수를 참값으로 센다.
- `camps` 1275 ~ 1277: 둘레 9.8m 의 땅이 비었나. 벽 너머인지 묻지 않는다.
- `regards` 1197 · 1206 ~ 1218: 거기 선 조각 · 놓인 물건의 수. 12.2m 안이면 본 것으로 친다. 아직 아무것도 안 선 자리는 벽이 가려도 읽고, 어두운지는 묻지 않는다(1203).
- `fathoms` 1231 · 1233 · 1235 ~ 1259: 물의 높이와 건널 수 있나. `regards` 와 같은 거리 조건.
- `ponder` 1106: 덜 된 것을 모두 훑는다. `regards` 의 거리 조건을 지난다. 1121 의 `spanAt` 은 받아 두고 쓰지 않는다.
- `ditches` 378 → `course(this.sea, …)`: 온 땅의 참 높이로 길을 찾는다. `redraws` 388 → `extend`, 391 · 393. `lines` 347 · 349 · 361: 처음 그릴 때 먼 칸의 높이도 다 읽는다. `rings` 403 → `shell.plot` 134 ~ 159.
- `resting` 416 · 419 · 426 ~ 431: 땅 높이와, 남이 판 자리 `q.pit`(7.7m 안). `plotFor` 476 · 478: 무덤과 세운 것을 본 적 없어도 안다.
- `propped` 129 ~ 130, `deemed` 134: 조각의 참 상태(박힌 깊이 · 감긴 끈).
- `recall` 91: 제 방에 물이 든 참값. `survey` 61: 온 비의 참 양.
- 길 찾기 `knownWay` 354 는 본 적 있는 다리가 **지금** 이어졌는지를 참값으로 안다. `legs` 652, `halted` 843, `cutOff` 816 이 쓴다.

#### 물의 까닭 찾기

- `trace2` 443 ~ 480: 물이 지나간 참 자국 `S.R` 을 거슬러 오른다. 468 ~ 478: 누가 판 자리인지 온 땅에서 찾는다. 498: 그 집 사람의 나이.
- `dams` 512 · 520 · 524, `sees2` 544 ~ 545: 누가 메웠나 `run.fillBy` 와 그 사람의 참 집. 542 의 「손 놀리는 것을 본 적 있나」로 거른다. 552 ~ 554: 참 식구.
- `told2` 562: 세계의 판 자리 기록.
- `eye2` 326: 파는 사람이 누구인지. 그 사람이 보이는지는 묻지 않는다.

#### 사람 고르기

- `short` 2563: 온 마을에서 쓰러지지 않은 사람 `!q.down`. 보거나 들었는지 묻지 않는다.
- `missing` 1072: 죽지 않은 식구 `!q.dead`.
- `bother` 148: 온 마을 사람. 낯선 사람 · 죽은 사람 · 나가 있는 사람도 거르지 않는다.
- `owned` 277: 임자가 그 일을 봤는지 `e.seen` 을 깨뜨린 사람이 안다.
- `do_say` 25 ~ 27: 거기 있는 사람의 참 집 `o.home`.
- `brink` 637: 온 마을. 얼굴을 아는지와 죽은 줄 아는지로 거른다.
- `loudness` 144 ~ 145: 이야기에 오른 사람이 12m 안에 있는지. 보이는지 묻지 않는다.
- `heard` 225: 말한 사람의 참 집. `agree` 503 도 같다.
- `home` 2261, `unpin` 322: 곁의 사람. 보이는 데에 있다.
- `talks` 2904 · 2938: 곁의 사람이 자나 · 걷나 · 막 말했나. 4m 안이고 벽이 없다. 어두운지는 묻지 않는다.

#### 물건

- `mine` 356: **누가 언제 놓았는지**를 물건에 적힌 `l.hand` `l.day` 로 안다. `avail` 389 → `look` 815 를 거쳐 「거기 몇 개 있다」는 기억에 들어간다. `take` 399, `grasp` 929, `bench` 2323, `notes3` 869 도 쓴다.
- `look` 804 ~ 815 와 `counts` 1041 ~ 1042: 자리에 있는 것의 수를 하나까지 안다. 어두운지 묻지 않는다.
- `awaits` 730 ~ 741: 불 위의 것이 아직 되는 중인가. 그 사람이 거기 있는지는 묻지 않는다(앞 몸짓이 거기로 데려간다).
- `feeds` 432: 받는 사람의 참 허기와 목마름.

#### `view` 를 거쳐 들어오는 것

- `spare` 1114 → `beds` 1451: 식구 수의 참값.
- `fresh` 1093: 날씨가 두 시간 안에 바뀌었나. 자는 동안 바뀐 것도 안다.
- `door.k` 1118: 문이 얼마나 열렸나의 참값. 쓰는 쪽은 `open` 만 읽는다. 11m 안이면 벽을 묻지 않는다.
- `near[].left` 688: 남이 하는 일이 몇 분 남았는지의 참값. `consider` 1101 · 1109, `vow` 는 제 것만.
- `near[].busy` `play` 709 ~ 710: 남의 `key` 가 놀이인지를 읽는다. 남의 마음 칸이다.

### 2-다. 사건에 실려 들어오는 참 상태

- `emit` 448 이 사건마다 한 사람의 참 허기 · 목마름 · 피로를 `e.g` 에 싣는다. 본 사람의 `witness` 까지 그대로 간다. 기억에 남길 때 `shape`(mind 1739)가 뺀다.
- `deltas` 가 받은 사람의 **참 허기**로 `e.d` 를 만든다(`feel.js` 37 · 40 · 44 → `world.eased` 369). 본 사람은 이 값으로 얼마나 좋은 일이었는지 여긴다(`mark` `sway` `thanks`). 같은 것을 건네도 받은 사람의 허기가 10이면 3, 90이면 14다(잼).
- `hap` 이 앓는 정도의 참 변화를 `d` 에 싣는다(`hurt.js` 143 ~ 145). `learnOf` 가 그대로 `seen.bad` 에 적는다(feel 150).
- `mouth.utter` 154 ~ 155 가 말이 사실인지 `e.true`, 거짓말인지 `e.lie` 를 사건에 싣는다. 듣는 쪽은 읽지 않는다. 막는 것은 없다.
- `turn1` 2634 · 2695: 불에 올린 사람의 기억에 다 될 때를 참 시간에서 계산해 적는다. 불은 솜씨만큼 어긋나게, 기다리면 되는 것은 어긋남 없이.

## 3. `view` 가 주는 `c` 와 눈이 적는 것

### 3-가. `c` 의 칸 (`world.js` 1077 ~ 1120)

부르는 곳: `sense` 1638, `act` 1770 · 1774 · 1790, `weigh` 1830, `talks` 2916 · 2934, `after` 1911, `dodge` 1929, `onward` 103, `drawnOff` 401, `heard` 199, `place.shake` 204(손 떨림을 재는 법칙이 `dark` 하나를 얻으려고 부른다).

- `t` 값. 지금 시각(분). 거의 모두 쓴다.
- `h` 값. 하루 가운데 몇 시인가. `consider` `make` `awake` `willing` `topic` `prayer` `vow` `doorway`.
- `near` 값. 눈앞의 사람 목록. 3-나.
- `dark` 값. 하늘이 어두운 정도. 그 자리가 어두운지(`gloom`)가 아니다. `cost` `consider` `sites` `willing` `wading` `building`.
- `sinks` 값. 저물어 가나. `consider` 678, `sites` 1318.
- `late` 값. 어둡고 피로가 넘었나. 제 `g.피로` 와 `wokeAt` 에서 나온다. 가장 많이 쓰인다(`consider` 20곳).
- `hush` 값. 밤 아홉 시 뒤인가. `consider` 777 · 1005, `tending` 298.
- `sky` 값. 하늘의 이름. 방 안에서도 안다. `consider` `worry` `make` `playful` `topic`.
- `wet` 값. 지금 비를 맞나. `cost` `chilled` `consider` `shelter` `mourning` `onward`.
- `rain` 값. 비가 오나. `sites` `make` `topic` `catching` `wading` `building` `later` `draining` `rests` `onward`.
- `still` 값. 바람이 없나. `make` 1665.
- `fresh` 값. 날씨가 막 바뀌었나. `topic` 509.
- `busy` `left` 값. 내가 일하는 중인가, 몇 분 남았나(참값). `willing` 28, `vow` 50.
- `woke` 값. 막 깼나. `consider` 6곳.
- `pick(n)` **함수**. 세계의 주사위를 굴린다. `this.n` 이 하나 는다. `heart` `onSee` `onGreed` `blamed` `tell` `hear` `nod` `topic` `prayer`.
- `dist(ref)` **함수**. 지금 자리에서 거기까지 걸리는 시간(분).
  - 읽는 것: `barred(me)`(제 기억), 자리표 `POS`, 제 위치, `me.t.겁`. 사람이면 `guess` 1122 → `mem.seen`, `liveAt`.
  - 세계의 참 상태는 읽지 않는다. 곧은 거리의 1.2배라 벽과 돌아가는 길은 모른다.
  - 16개 함수가 쓴다.
- `span(a, b)` **함수**. 두 자리 사이의 시간. `POS` 와 `barred`. 12개 함수가 쓴다.
- `nameless(x)` **함수**. 내가 이름을 모르는 물건인가. `coin.nameX` → `mem.nx`. `fill` 141, `topic` 505.
- `lamp` 값. 가까이 꺼져 있는 등. `lampFor` 1126 이 만든다. **여기서 `mem.lit` 를 적는다**(1135). `sites` 1318.
- `spare` 값. 우리 집에 남는 잠자리. `topic` 599, `tending` 232.
- `door` 값. 문이 보이면 `{ open, k }`. `vow` 64, `doorway` 128 · 146 · 147.

### 3-나. `sight(me)` 가 주는 사람 하나 (`world.js` 665 ~ 716)

- 조건: 9m 안, 어두우면 4.5m 안이거나 그 사람 둘레가 밝음, 사이에 벽이 없음. 자는 사람도 준다.
- 모두 값이다. 함수는 없다.
- `id` `d`(거리) `child` `sleep` `down`.
- `sick` `hungry` `tired`: 겉에 드러난 것 `q.mien` 에서. `dry` `cold` `clad` `play` 는 아무도 읽지 않는다.
- `asks`: 문 앞에 앉아 무엇을 비나. `bears`: 업은 사람.
- `eating`, `doing`(일의 이름), `left`(남은 분, 참값), `with`, `hands`(거드는 사람들).
- `act`: 하는 몸짓. `shows` 736 이 `til`(어디까지)과 `k`(무엇 때문)를 뺀다.
- `work`: 거들 때 따라 할 `{ a, by, tool, on, dir, size, how, x, ref, spot, i }`. `spot` 은 세계의 일감 자리 배열 그대로다.
- `going`: 걷는 쪽에 있는, **내가 아는** 자리(`bound` 718).
- `busy`: 일하거나 자거나 놀이 중인가.
- `carry`: 셋 넘게 쥔 것 하나.

### 3-다. `look(me)` 가 기억에 적는 것 (`world.js` 741 ~ 835)

`look` 은 `sight` 의 결과를 돌려주면서 기억을 크게 고친다. 부르는 곳은 15곳이다.

- `mem.seen[사람]`: `t` `at` `x` `z` `inn` `hun` `dry` `cold` `sick` `down` `bad` `stuck` `load` `loadn` `lame` `bed` `crowd` `sleep` `met` `by`. 들은 형편 `said` 는 두 시간 반 동안 덮어쓰지 않는다(760).
- 그 집에 있을 만한 것: 남이 셋 넘게 쥔 것을 보면 그 집 곳간에 있다고 적는다(785 ~ 789).
- `notes3` 837: 불 `mem.fire`, 새는 데 `mem.drip` · 이웃 지붕 `mem.st`, 불 위에 다 된 것 `mem.hot`.
- `regard` 935: 처음 본 자리 `mem.place`, 못 보던 물건 `mem.odd`, 남이 먹는 것 `mem.sawEat`, 앓는 것을 보고 음식을 의심, 사람이 모이는 정도 `folk` `who`.
- `razes` 995: 헐린 것 `mem.razed`. `faces` 1407: 얼굴과 사는 집.
- `eye` → `saw` span 468: 세운 것 `mem.fr` 와 그 모양에서 배우는 버릇 `mem.craft`. `ruins` 517. `farther` 421: 먼 나무와 건널 데 `mem.way`.
- `eye2` flow 310: 판 자리 `mem.ct` `dug`, 그려 둔 줄의 지금 높이.
- `eye3` hurt 487: 무덤 `mem.tomb`. `know3` hurt 404: 숨진 것 `mem.gone` `body`.
- `spill` place 267: 바닥에 떨어진 것 `mem.fell` `shard`.
- 자리에 있는 것의 수 `mem.stock`(815), 비었으면 `missing` 이나 `short` 로 이어진다(813 · 825).
- 밭 `know` 646, 자리의 형편 `mem.st` 827 ~ 832.

### 3-라. `sense` 와 `survey`

- `sense(me)` 1636: 돌려주는 것이 없다. 할 일을 놓거나 바꾸고, 말할 것을 넣는다.
- `survey(me)` shell 60: 비 오는 동안 젖은 땅과 마른 땅을 `mem.lay` 에 적는다. 돌려주는 것이 없다.

## 4. 판단이 돌려주는 몸짓

### 4-가. 겉봉 — 후보 하나에 붙는 칸

- `s`: 몸짓의 목록. 법칙에 필요한 것은 이것뿐이다.
- 마음의 까닭: `why` `v` `x` `whom` `key` `goal` `sly` `ask` `swap` `hunt` `vow` `looks` `gaze` `joy`.
- `world.set` 1695 가 이것을 사람에게 옮긴다: `plan` `why` `val` `x3` `whom` `key` `hunt` `since` `vow` `goal`, 그리고 `mem.joy` 1710, `mem.looked` 1711, `mem.seen[].looked` 1712.

### 4-나. 여덟 가지 몸짓의 칸

「법」은 몸이 하는 데 드는 칸, 「마」는 마음의 까닭이나 제 기억의 항목, 「도」는 법칙이 하다가 적는 진행 표시다.

- `이동`
  - 법: `to`(자리 이름, `p번호`, `x:문`), `xz`(점), `r`(닿을 거리), `at`(닿으면 거기 있는 것으로 침), `run` `flee` `away`(누구에게서).
  - 마: `with`(기록만 한다), `ford`(깊은 물인 줄 알면서), `trace`(물이 온 데를 찾아). 뒤 둘은 법칙이 갈래를 바꾸는 데 쓴다.
  - 도: `on` `n` `br` `wd` `bk` `goal` `was` `x` `z` `L` `hit` `bank` `dam`.
- `잇기`
  - 법: `how`(쥠 · 얹음 · 두름 · 맴), `x`, `n`, `from`(자리, `p번호`, 조각 `{k, q}`), `on`(두를 데), `b`(일감 자리), `hot`, `low`, `off`(바로 그 자리의 것), `aid`(누구를 거드나).
  - 마: `sly`(허락 없이), `opt`(안 되면 넘어감), `got`, `k`(어느 그림), `p`(일의 이름), `of`, `side` `asker`(누구와 한 약속).
  - 도: `touch` `tries` `spent` `did` `dry` `곁` `w8` `h2` `hw` `hc` `손…`.
- `끊기`
  - 법: `x` `n` `to`(자리, `p번호` 손, `m번호` 입, `b번호` 살, `{xz}` 땅, `{k, q, on, lash, role}` 조각), `from`, `b`, `pan`, `high`, `at`, `how`(매듭 풀기).
  - 마: `debt`(제 기억의 빚 항목 그대로), `re` `swap` `of` `mk`(무엇과 바꾸기로 했나), `ail`(어떤 괴로움을 덜려고), `any`(그 집 누구든), `k`.
  - 도: `spent` `low3` `touch` `일`.
- `삼키기` 법: `x` `n`.
- `자세`
  - 법: `pose`, `at`, `x` 와 `xz`(그릇 기울이기), `nest`, `warm`(불가에), `off`(한데서).
  - 마: `opt`. 도: `on` `줄` `off`.
- `쉬기`
  - 법: `n`, `at`. 마: `til`(기다리는 것. `답` 이거나 제 기억의 `hot` 항목 그대로), `x`. 도: `left`.
- `힘`
  - 법: `with`, `on`(`{xz}` 땅, `{wet}` 물, `{k, q}` 조각, `p번호`, 줄, 재료), `dir`, `size`, `b`, `at`, `hot`, `aid`, `n`.
  - 마: `til`(어디까지), `k`(어느 그림이나 줄), `p`(일의 이름).
  - 도: `v` `L` `m` `got` `spent` `n`.
- `말`
  - 법: `to`(사람 번호, 집, `신`), `c`(내용).
  - 마: `done`(제 기억의 할 말 항목 그대로), `did`(제 기억의 한 일 항목 그대로), `thank`, `open`(이야기를 여는 말), `fetch`(누구 일로), `src` `hop` `lie` `ev` `pass` `seek`.
  - 도: `near`.

알아 둘 것

- 이름이 까닭인데 법칙이 읽는 칸: `k`. `scoops` 가 이것으로 세계의 판 자리 기록을 만들고(`traces` flow 406), 사건에 `raise` `dug` 로 실린다.
- `sly` 는 법칙이 읽는다. 참이면 남이 놓아 둔 것도 집을 수 있고(hands 181 · 200, `grasp` 929), 제 기억에 죄책감을 남긴다(218).
- `b` 는 한 할 일의 여러 몸짓이 함께 쥔 객체 하나다. 법칙이 `b.at` 을 채우면(world 2335) 뒤 몸짓이 그것을 본다.
- `sign`(mind 2000)이 몸짓을 글자로 바꿔 「해 보니 안 됐다」는 기억의 열쇠로 쓴다. 몸짓의 칸을 바꾸면 이 열쇠도 바뀐다.

### 4-다. 몸짓을 하면서 법칙이 마음을 읽는 곳

몸이 하는 일의 크기가 마음 칸에서 나오는 곳

- `world.walk` 2070: `why` 가 `비` 면 1.6배 빨리 걷는다.
- `flow.slip` 586: `why` 가 `비` 면 1.8배 잘 미끄러진다. 580: 며칠 안에 미끄러진 기억 `mem.slid` 가 있으면 덜 미끄러진다.
- `span.tread` 743: 빠진 기억 `mem.dunk` 가 있으면 다리에서 덜 미끄러진다. 689: 바람 `goal.k` 에 따라 젖는 셈을 건너뛴다.
- `world.body` 1488: `key` 가 `놀이` 면 심심함이 준다.
- `place.shake` 202 · 209: 방금 떨어뜨린 기억과 부지런함이 손 떨림을 정한다. `place.seat` 100 도 부지런함을 읽는다.
- `body3.wary` 287 · 289, `goes` 608: 구덩이를 아는 기억 `mem.hole` 이 발 디딤과 길을 정한다.
- `hands.do_part` 331 ~ 335: 거기가 시주하는 데 · 그리워하는 데라고 **아는지**에 따라 신심과 슬픔이 준다. `do_ease` 713 ~ 716: 무덤을 아는지에 따라 슬픔이 준다.

남의 할 일을 읽어 법칙을 정하는 곳

- `hurt.sameDeed` 349: 곁 사람의 `plan[0]` 이 같은 몸짓인가. `unpin` 318 과 `body3.haul` 643 이 힘을 더할지 정한다.
- `doing.takesUp` 479: 같다. 함께 들 사람을 `plan[0]` 으로 센다.
- `world.grace` 2851: 다른 사람의 `plan` 에 비는 말이 있으면 원자재가 하나 더 나온다.
- `world.gate` 2146: `plan` 이 비었나로 비는 사람인지 가린다.
- `hurt.bearing` 372: `goal` 과 `plan` 에 업은 사람이 없으면 내려놓는다.
- `world.apart` 2024 ~ 2031: `plan[0]` 과 `key` 를 보고 비켜설지 정한다.

제 기억을 길잡이로 읽는 곳

- `world.seek` 1845 ~ 1854, `lostTrack` 1869(`seen` `nogo` `sought` `led`). `span.brink` 575 ~ 602, `fords` 824, `spots` 819, `knownWay` 354(`way` `deep` `seen` `fr`).
- `flow.trace2` 444, `dams`, `sees2`(`flood` `dug` `hands` `craft`). `flow.traces` 407(`cut`), `doing.scoops` 849 ~ 853(`pit` `cut` `site`), `doing.pours` 773(`site`), `propped` `deemed`(`pic`).
- `hands.thing4` 198 · 213 · 220, `do_part` 320 ~ 322, `hands2` 382, `give` 396(`who` `place` `owe`), `frees` 122(`gone`), `mouth.utter` 157(`place`).
- `body` 1543 · 1551(`stock`).

### 4-라. 몸짓을 하면서 법칙이 마음을 바꾸는 곳

남의 할 일을 바꾼다

- `world.stow` 2860: 받은 사람의 `plan` 끝에 「집에 갖다 두기」를 넣고 `why` 를 적는다. 빚을 갚을 때(hands 417)와 맞바꿀 때(mouth 314).
- `world.toils` 2477: 거드는 사람이 일을 끝내면 벌인 사람의 `plan` 에서 하나를 지운다.
- `world.quit` 1722, `toils` 2475: 거드는 사람의 `doing` 을 비운다.
- `hands.fromHand4` 259: 물건을 빼앗기면 그 사람의 할 일을 놓게 한다.
- `sense.sounds` 37: 남이 먼저 줄을 당기면 당기려던 사람의 할 일을 놓게 한다.
- `world.act` 1816, `mouth.speak` 131, `mouth.acts` 293, `mouth.answered` 309: 부탁한 사람의 `wait.done` 을 적는다.
- `mouth.utter` 181: 마주 선 두 사람의 `hold`. `mouth.heard` 238 ~ 240: 들은 사람의 할 일을 놓게 한다.
- `flow.wade` 185, `give.torn` 257, `body3.washedOff` 519: 물이나 바람에 놀라 놓는다.

제 할 일을 바꾼다

- `hurt.scorch` 165 · 176: 뜨거우면 할 일을 `불길` 로 바꾼다. 값 99.
- `world.blunt` 2578: 연장이 무뎌지면 `plan` 속 이름을 바꾼다.
- `world.pass` 2183, `home` 2264, `body` 1562, `hands.do_ease` 704(잠들면 비운다), `world.wake` 1633.
- `world.stop` 1726: 부르는 곳이 24곳이다. `plan` `goal` `wait` `key` 를 비운다.

제 기억을 바꾼다: 5-나.

## 5. 기억이 쓰이는 길

### 5-가. 정해진 길

- `emit(e, h)` world 443
  - `e.t` `e.i` 를 찍고, 한 사람의 참 허기 등을 `e.g` 에, 달라진 만큼을 `e.d` 에 싣는다(`deltas`).
  - 본 사람 `e.seen` 을 정한다. 말은 들리나(`hears`), 나머지는 9m(어두우면 5m)와 벽(`open`). `이동` `쉬기` `깸` 은 아무도 보지 않는 것으로 친다.
  - `trace` 478: 한 사람의 `mem.place[].did` 에 거기서 한 일을 센다.
  - 기록 `log` 에 넣고, 본 사람마다 `witness`.
- `witness(q, e)` world 543 의 차례
  - `asSeen` 619(불 붙인 사람, 손 놀리는 사람을 적고, 안 보인 것을 뺀다) → `gleans` 524(그 자리의 쓰임) → 비는 것(`pious`)과 문(`out`)
  - 나에게 한 말이면 여기서 끝난다. 들은 뒤의 일은 `mouth.heard` 가 한다.
  - 곁의 말이면 `overhear` → `tell`. 마음 다치는 말만 아래로 이어진다.
  - `judge`(훔친 것인가) → 어두우면 누구인지 짐작 → `learnOf`(남의 형편) → `thanks` → `remember`(기억에 남나) → `swayBy`(사이) → 따지기 → `mourn` → `onGreed` → `watched`(하는 법) → `watched` `deft`(솜씨).
- 임자 없는 일: `sense.tell` 47 이 `seen` 을 정하고 `witness`. `rest.fell` 245 도 제 식으로 `witness`.
- 말: `mouth.utter` 148 → `emit` → `names`(이름 배우기) → `spoke`(말한 쪽의 기억) → `heard` 196 → `T.hear` → 대꾸는 3분 뒤 `say`.
- `emit` 은 **한 사람 자신에게는 `witness` 를 부르지 않는다**. 제가 한 일 가운데 일의 기억 `mem.ev` 에 남는 것은 `바꿈`(`learn` 2736)뿐이다. 떨어뜨린 것(rest 265)과 몰래 가져온 것(mind 2054)은 `mem.did` 에 남는다. brook 이틀 뒤 세 사람의 일 기억 55개 가운데 제 일은 `바꿈` 7개뿐이었다(잼).

### 5-나. 이 길을 거치지 않고 기억을 바꾸는 곳

눈이 바로 적는 것(사건이 아니라 지금 상태를 본다)

- 3-다의 모두. `world.js` `look` 748 ~ 832, `notes3` 842 ~ 870, `regard` 940 ~ 991, `razes` 1004 ~ 1021, `belie` 1030 ~ 1033, `know` 651, `counts` 1042, `faces` 1410 ~ 1423, `lampFor` 1135.
- `span.js` `farther` 431 · 439 ~ 452, `saw` 472 ~ 484, `ruins` 520 ~ 521, `regards` 1204 ~ 1218. `flow.js` `eye2` 317 ~ 326, `resees` 340. `hurt.js` `know3` 408 ~ 411, `resting` 420 ~ 436, `eye3` 488. `shell.js` `survey` 74, `yields2` 172. `body3.js` `minds` 595, `learnt` 602. `place.js` `spill` 274 ~ 287, `wonder` 294 ~ 295. `beasts.js` 108 ~ 112.

기록에 바로 넣고 `remember` 만 부르는 것(`judge` `learnOf` `thanks` `swayBy` 를 건너뛴다)

- `flow.js` `floods` 137 과 `wade` 183(물이 듦), `soaks` 242 ~ 245(젖음), `spillover` 261 ~ 267(넘침), `cleared` 295 ~ 300(비켜감), `trace2` 503 ~ 505, `sees2` 548 ~ 554.
- `raise.js` `weathers` 195 ~ 213(샘). `span.js` `gives` 1455 ~ 1465(무너짐). `world.js` `weather` 1231 ~ 1234, `accuse` 1060 ~ 1063, `learn` 2736.
- `sense.js` `cries` 84(부르는 소리를 못 본 사람).

세계가 남의 기억에 바로 쓰는 것

- `sense.js` `sounds` 30 · 35(종소리와 들은 소리), `cries` 75 ~ 83, `hurt.js` `pinned` 295 ~ 302: 소리를 들은 사람의 `seen` 에 쓰러졌다고 적는다.
- `hands.js` `unhand` 374: 그 방 사람 모두에게 「누워 있다」. **자는 사람도** 적힌다. `tagged` 151, `feeds` 443, `gulp` 558, `do_part` 329, `give` 416.
- `mouth.js` `answered` 319(빌려준 것), `names` 346, `heard` 203 · 216.
- `hurt.js` `covers` 452(무덤), `body3.js` `haul` 655, `rest.js` 71 · 227 ~ 228 · 260 · 285 ~ 291, `span.js` `sawWash` 1598(`stream.js` 246 이 부른다. 8m 안이면 벽을 묻지 않는다), `repic` 1330.
- `world.js` `put` 319(담을 것이 없어 쏟음), `lodge` 1440 ~ 1446(묵게 된 것을 그 집 사람 모두가 안다. 자거나 나가 있어도), `turn1` 2627 · 2688 · 2719 ~ 2722, `home` 2239 ~ 2249.
- `world.learn` 2749: 두고 온 일이 되면, 거기 없어도 그 자리의 형편을 안다. `remember` 만 보이는지를 묻는다(2736).

제 손이 한 일을 제 기억에 적는 것

- `doing.js` `grips` 238 · 265, `drawnOff` 391 ~ 399, `seats` 681, `laysDown` 794, `scoops` 819(`felt`).
- `hands.js` `thing4` 187 · 203 · 213 ~ 224, `givesUp` 232 ~ 233, `wears` 273, `do_part` 318 ~ 332, `give` 412 ~ 415, `gulp` 556 ~ 561, `do_ease` 708 · 715, `awaits` 733, `voids` 752 ~ 753, `jostle` 788, `pulls` 804.
- `mouth.js` `do_say` 21 ~ 57, `prays` 95 ~ 114, `utter` 160 ~ 191, `answered` 318. `rest.js` `fell` 265, `owned` 280 ~ 282.
- `world.js` `sense` 1641 · 1667 · 1674, `act` 1796 ~ 1812, `lostTrack` 1871 ~ 1877, `pass` 2177, `heap` 2337, `toils` 2412 · 2466 · 2469, `lights` 2487 · 2498, `blunt` 2579, `short` 2559 ~ 2565, `grace` 2856.
- `span.js` `brink` 598 · 633 ~ 639, `tread` 692 ~ 696 · 746, `plunge` 776. `flow.js` `traces` 436, `slip` 590. `body3.js` 353 · 640.

때가 되면 바뀌는 것

- `world.dawnless` 1277, 1310 ~ 1334: 하루에 한 번. 짐작한 수(`hopes`), 밭, 죄책감, 불편, 사이, 할 말, 한 일이 옅어지거나 지워진다. 안 본 밭은 세계의 자라는 법칙 `grows` 2989 로 자란다.
- `world.chill` 1600, `grates` 1606 → `bother`: 떨거나 젖으면.

마음의 궁리가 적는 것

- `span.ponder` 1074 ~ 1150 과 그 식구, `mind.heart` 안의 `rel` 60 · `make` 1680 · `needs.E2` 66 · `building` 271 · `mourning` 497. (잼: `heart` 한 번이 바꾼 칸은 `rel` 생김, `balk` 생김, `pic.lack` 뿐이었다.)

### 5-다. 기억이 세계의 객체를 그대로 가리키는 곳

복사한 값이 아니라 같은 객체다. 「같은 것인가」를 `===` 로 가리는 코드가 이것에 기댄다.

- `mem.hot[].at`(world 870 · 2629 · 2690), `mem.fell[].at`(place 281), `mem.site[].lie`(span 1218), 몸짓의 `off` 와 `b.at`: 놓인 물건의 자리 배열이나 일감의 자리 배열. 가리는 곳: world 389 · 399 · 864 · 2340, hands 197 · 222 · 230 · 233 · 730.
- `mem.ev[].e`: 말로 옮기면 기록의 `c` 가 같은 객체다. brook 이틀 뒤 기억 55개 가운데 12개가 그랬다(잼). 그래서 기억을 고치면(`owns` 1843, `learnName` 1894, `tell` 260 ~ 261) 지난 기록도 바뀐다.
- `mem.ev[].e.d` 와 `mem.thank[].e`: 본 사람들이 사건의 `d` 배열을 함께 쥔다.
- `mem.place[].see` `wild`: 땅 자료를 모두 함께 쥔다. `mem.site[].parts[].from` `p`: 세운 조각의 배열.
- 몸짓의 `done` `did` `debt` `til` `vow`: 제 기억의 항목. 법칙이 여기에 적는다(`s.debt.tried` world 1812, `s.done.tried` mouth 69, `s.did.told` mouth 95).
- `me.grip`: 함께 든 사람들과 `this.loads` 가 한 객체를 쥔다.
- 저장(`pack` 2997)은 같은 객체라는 사실을 지킨다.

## 6. 판단을 깨우는 것

- **할 일이 비었을 때**: `act` 1759 ~ 1783. 바람 `goal` 이 남았으면 `onward`. 아니면 2분에 한 번 `ponder` → `look` → `view` → `heart` → `set`.
  - 이야기 중이면 하지 않는다. 허기 78 · 목마름 76 을 넘거나, 늦고 피로 40 을 넘으면 한다(1770). 입에 담아 둔 말이 있으면 기다린다(1771).
- **`me.think` 가 섰을 때**: `act` 1747(걷는 중)과 1784(다음 몸짓 앞). `weigh` 가 견준다. 먹는 중에는 남아 있다가 뒤에 견준다. 자는 동안 선 것은 깬 뒤에 견준다. 빌고 있으면 버린다(1829).
  - 세우는 곳: 들은 말 talk 77 · 248 · 321 · 338 · 358, 종소리 sense 42, 부르는 소리 sense 90 과 hurt 304, 붙잡힌 아이 hands 152, 먹을 것을 받음 hands 420, 비가 옴 world 1236, 거들던 일이 끝나거나 끊김 world 1723 · 2478.
- **4분마다**: `step` 1190 → `sense`. 깬 때부터 센다. 문이 열렸고 빌고 있는 동료는 매분.
- **급한 몸**: `urge` 1681. 45분 안에 다시 끊지 않는다. 끝이 가까운 일은 끊지 않는다.
- **비 맞으며 일할 때**: `toils` 2416 ~ 2419 가 10분마다 `weigh`. 볕이 드는 일은 바로 놓는다.
- **바람이 오래갈 때**: `onward` 106. 45분을 넘기면 놓고 처음부터 견준다. 비나 밤이면 바로 놓는다.
- **몸에 일이 났을 때**: `stop` 이 할 일을 비우면 다음 분에 다시 생각한다. 다침 hurt 128, 쓰러짐 180, 떨어짐 body3 302, 빠짐 351, 미끄러져 빠짐 span 761, 앓음 world 1459 · 1521, 물이 듦 flow 185, 바람에 날림 give 257.
- **잠에서 깰 때**: `wake` 1621 이 할 일을 비운다. 깨우는 곳은 `body` 1577(피로 · 버릇 · 허기 · 목마름), 비, 소리, 물, 뜨거움, 물벼락.
- **이야기**: `talks` 2892 가 매분 모두에게 돈다. 새 이야기를 걸지는 말한 때부터 6분마다 따진다. 대꾸는 3분 뒤.
- **답 기다리기**: `hands.awaits` 725. 14분.
- 하루에 부르는 수(잼, 하루): brook 3명 `ponder` 147 · `look` 1,189 · `view` 1,491 · `weigh` 11 · `sense` 633. sky 24명 `ponder` 869 · `look` 7,833 · `view` 11,656 · `weigh` 50 · `sense` 5,610.

## 7. 바꾸면 고쳐야 할 시험

`../sky/` 를 쓰는 시험 파일은 27개(도구 `lawkit.js` `lawland.js` 를 넣은 수), 그 안의 `test(...)` 는 305개다. 나머지 시험은 옛 엔진의 것이다.

### 7-가. 판단 함수를 바로 부르는 곳

- `W.ponder` 4곳: `flip` 209, `law` 31 · 32, `law2` 5.
- `W.view` 5곳: `law2` 5, `push8` 118 · 177, `slips` 13 · 97. `W.look` 7곳: `give` 15(두 번), `law2` 5, `order` 76, `push8` 177, `slips` 13 · 97.
- `M.heart` 1곳(`slips` 13 의 도구. 같은 파일 50 · 86 이 쓴다). `M.consider` 1곳(`law2` 5 의 도구 `opts`).
- `mind.make` 2곳: `push8` 118 · 177. `M.handsOf(...).mate` 1곳: `slips` 97.
- `W.imagine` 1곳: `hill` 6 의 도구 `draw`. `W.missing` 1곳: `law2` 16. `W.short` 1곳: `slips` 126. `W.know` 1곳: `push8` 175.
- `W.chat` 10곳: `law` 36 ~ 41, `law2` 16 ~ 21, `speech` 7. `W.loudness` 6곳: `speech` 9 · 10. `W.say` 7곳: `flip` 183, `law` 40, `law2` 17, `speech` 11 ~ 14. `W.speak` 1곳: `speech` 11.
- `W.emit` 6곳: `law` 37 ~ 39, `law2` 15. `W.tell` 2곳: `law` 37, `law2` 18.
- `known.js` `named` 3 · `face` 1 · `liveAt` 1: `river` 11. `mind.rel` 2곳: `slips` 44 · 96. `mind.prized` 1곳: `push8` 116. `course.course` 1곳: `hill` 24.
- `talk.js` 의 `hear` `topic` `tell` `willing` 을 바로 부르는 시험은 없다. `order.js` 를 바로 부르는 시험도 없다. 모두 세계를 흘려서 본다.
- `rite.js` 는 `faith` 하나만 `door` 8 이 부른다.

### 7-나. 할 일과 기억을 손으로 놓는 곳

- `W.set(q, { why, s, goal … })` 34곳: `flip` 8, `hands` 5, `law` 4, `law2` 2, `lawkit` 1, `order` 9, `push8` 3, `slips` 2. 겉봉의 모양이 바뀌면 고쳐야 한다.
- `W.act(q)` 4곳: `hands` 20 · 167 · 340 · 377. `W.do_force` 3, `do_push` 2, `do_join` 2: 몸짓을 바로 건넨다.
- `W.stop` 7곳: `lawkit` 의 `stage` 와 `at` 이 모든 장면에서 부른다.
- 기억 `.mem` 을 바로 만지는 곳: 171번. `law` 45, `order` 21, `law2` 19, `speech` 11, `flip` 10, `hands` 10, 나머지 12개 파일.
- 몸 `.g` 58번, `.plan` 18번, `.chat` 18번, `.doing` 26번, `.goal` 5번, `.why` 5번. (이 줄의 수에는 옛 엔진 시험 몇 개가 섞여 있다.)
- 마음을 멈추는 도구: `hands` 13 ~ 18 의 `alone` 이 `W.look` `W.sense` `W.speak` 를 빈 함수로 바꾼다. 이름이 바뀌면 조용히 듣지 않게 된다.

### 7-다. 지키는 시험

- `minds.test.js` 「판단하는 동안 남의 속을 한 번도 읽지 않는다」가 재는 범위
  - 땅은 brook 하나, 이틀, 사람 셋이다.
  - 남의 `mem` `plan` `goal` `why` `g` `t` `sk` 일곱 칸만 본다. `key` `doing.left` `home` `dead` `down` 과 `PEOPLE[q].aim` 은 보지 않는다.
  - 세계의 참 상태(`frames` `sea` `store` `cuts`)를 읽는 것은 재지 않는다.
  - 부른 사슬에 `ponder` `heart` `weigh` `view` `sight` `look` `tugged` `onward` `vow` 가 있을 때만 어긴 것으로 친다(25). `tugged` 라는 함수는 이제 없다. `topic` `hear` `sense` `talks` `short` `missing` 은 목록에 없다.
  - `World.prototype` 의 메서드를 감싸는 방식이라, 마음이 세계 밖으로 나가면 재는 법도 바뀌어야 한다.
- `flip.test.js` 11개: 까닭을 뒤집은 짝. `order.test.js` 24 ~ 47, `hands.test.js` 25 ~ 35, `one.test.js` 5: 코드 글자를 읽어 옛 이름과 금지한 낱말을 찾는다. 파일을 새로 만들면 이 검사의 대상이 된다.
- `names.test.js`: 이름을 뜻 없는 글자로 바꿔 돌려도 기록이 같은지 본다. 이름의 뜻이나 글자 차례가 판단에 들면 떨어진다.
- 화면이 마음 칸을 읽는 곳: `ui.js`(`mem` 14 · `why` 2 · `last` 1), `thingsui.js`(`mem` 5), `voice.js`(`mem` 2), `labels.js`(`plan` 4 · `doing` 7 · `why` 1 · `mem` 1). 장면을 세는 `book.js` 와 `lands/*_book.js` 는 읽지 않는다.

## 8. 뜻밖의 사실

1. **판단과 세계가 주사위 하나를 함께 쓴다.** `c.pick` 은 `world.pick` 297 의 차례 수 `this.n` 을 늘린다. `heart` 를 한 번 더 부르기만 해도 33분 뒤 기록이 갈라진다. 차례 수를 되돌리면 끝까지 같다(잼, brook 1,300분). 후보 수가 하나 달라져도 온 마을의 앞날이 바뀐다.
2. **기억과 할 일이 세계의 객체를 그대로 쥔다**(5-다). 값으로 베껴 건네면 「바로 그 자리의 것」을 `===` 로 가리는 열 곳 가까이가 조용히 어긋난다.
3. **`view` 와 `look` 과 `heart` 는 읽기만 하지 않는다.** `view` 는 `mem.lit`, `heart` 는 `mem.rel` `balk` `hope` `pic.lack` 과 온 세계의 자리표 `POS` 를 적는다.
4. **짓기 궁리는 보지 않은 물과 땅을 읽는다.** 읽은 자리의 81%가 12m 밖이다. 파는 줄은 온 땅의 참 높이로 찾는다.
5. **「다 지었다」는 한 사람의 판단이 세계의 참값이 된다**(`doing.deemed` 137). 머릿속의 줄과 묻을 자리도 첫 삽을 뜨면 `this.cuts` 와 `q.pit` 으로 세계에 나가 남이 본다.
6. **까닭의 이름이 몸을 움직인다.** `why === '비'` 면 1.6배 빨리 걷고 1.8배 잘 미끄러진다. `key === '놀이'` 면 심심함이 준다.
7. **법칙이 남의 할 일을 고치는 곳이 아직 있다.** `stow` 가 받은 사람의 할 일에 짐 나르기를 넣고, `toils` 가 벌인 사람의 할 일에서 하나를 지운다.
8. **제가 한 일은 제 기억에 거의 남지 않는다.** `emit` 이 한 사람을 빼고 전한다.
9. **받은 사람의 참 허기가 본 사람의 마음에 든다.** 고마움과 사이가 `e.d` 로 정해지고, `e.d` 는 참 허기에서 나온다.
10. **물건에 적힌 「누가 언제 놓았나」를 모두가 안다**(`mine` 356). 이 값이 「거기 몇 개 있다」는 기억의 수까지 정한다.
