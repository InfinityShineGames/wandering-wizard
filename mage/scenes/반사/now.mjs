// 반사(사용자, 2026-12-29 08:58 · 08:59). 마음 없이 차례대로만 하는 몸이 닿은 것에서 언제 떨어지고 그사이 얼마나 상하나. 버틸 양(bear)을 실은 몸짓은 그 안에서 버틴다
// MAGE=<딴 판의 mage> 로 앞 엔진과 견준다(앞 엔진은 bear 를 모른다). node scenes/반사/now.mjs [이름의 앞머리]
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname,
  { scene } = await import(M + '/engine/test/kit4.js'),
  { man, rest, grip, go } = await import(M + '/engine/test/kit.js');
const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  kinds = { 조약돌: box('돌', [0.02, 0.02, 0.02]), 주먹돌: box('돌', [0.05, 0.05, 0.05]), 쇠공: box('쇠', [0.04, 0.04, 0.04]), 쇠알: box('쇠', [0.015, 0.015, 0.015]), 토막: box('나무', [0.1, 0.1, 0.12]), 막대: { mat: '나무', parts: [{ rod: [[0, 0.03, -0.6], [0, 0.03, 0.6]], r: 0.03 }] }, 판돌: box('돌', [0.5, 0.05, 0.5]), 판쇠: box('쇠', [0.5, 0.05, 0.5]), 넓은돌: box('돌', [2, 0.05, 2]), 불씨: box('돌', [0.02, 0.02, 0.02]), 누름돌: box('돌', [0.3, 0.15, 0.4]) },
  only = process.argv[2] ?? '',
  say = (name, s) => console.log(`${name}: ${s}`);
const who = (p, pose, x = {}) => man(1, p, { ...x, body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0, ...x.body }, at: { p, dir: [0, 1], pose } }),
  set = (first, people, plan, more = {}) => scene(first, { sky: '맑음', people, plans: { 1: [plan] }, more: { kinds }, ...more }),
  B = (w) => w.own.bodies.read.of(w.k(1)),
  now = (w) => w.own.time.read.now(),
  at = (w, k = w.k(1)) => w.own.things.read.at(k, now(w)).p,
  /* 온도를 손으로 바꾸고, 그 초부터 닿은 것으로 세게 있던 데에 다시 놓는다 */ heat = (w, k, T, lit) => {
    if (lit === undefined) w.own.things.do.turn(k, { heat: T - (w.T.of(k).s.heat ?? 0) });
    else w.own.fire.do.light({ k, t: now(w), from: 0, on: lit, hot: T, at: w.T.of(k).s.heat ?? 20 });
    const o = w.T.of(k);
    if (!o.at.hand) w.bench.sub.submit([['things.move', o.k, o.n, o.at, { ...o.at }]], 0);
  },
  pain = (w, part) => Math.max(0, ...Object.values(B(w).sear ?? {}).filter((x) => !part || x.w === part).map((x) => 100 * x.p)),
  hurt = (w) => Object.entries(B(w).wounds).map(([p, v]) => p + v.toFixed(2)).join(' ') || '없음',
  act = (g, bear) => (bear === undefined ? g : { ...g, act: { ...g.act, bear } });
// 쥔다: 몇 초 쥐고 있었나, 그때까지의 상처. x { bear 실은 버틸 양, body, man 사람의 물성, slow 쥔 뒤 초마다 오르는 도 }
const held = (name, kind, T, lit, x = {}, sec = 60) => {
  if (!name.startsWith(only)) return;
  const w = set([{ kind, at: { p: [-0.1, 0, 0.35] } }], [who([0, 0, 0], 'stand', { ...x.man, body: x.body })], [rest(2), act(grip([-0.1, 0, 0.35], kind), x.bear), act(rest(1e6), x.bear)]),
    k = w.find(kind).k;
  if (T !== undefined && !x.slow) heat(w, k, T, lit);
  let on = 0,
    most = 0,
    off = null;
  for (let t = 1; t <= sec && off === null; t++) {
    if (x.slow && on) w.own.things.do.turn(k, { heat: x.slow }), w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { ...w.T.of(k).at }]], 0);
    w.run(1);
    const h = w.T.of(k)?.at.hand?.includes(w.k(1));
    most = Math.max(most, pain(w, 'arm'));
    if (h) on++;
    else if (on || most > 0) off = t;
  }
  w.run(5);
  say(name, `${off === null ? `${sec}초 내내 쥐고 있다` : on ? `${on}초 쥐었다 놓았다` : '쥔 그 초에 놓았다'} · 가장 아픔 ${most.toFixed(0)} · 팔 상처 ${(B(w).wounds.arm ?? 0).toFixed(2)}${x.slow ? ` · 끝의 온도 ${w.T.of(k).s.heat.toFixed(0)}도` : ''}`);
};
for (const [n, k, T, lit] of [['쥔 40도 주먹돌(2.6kg)', '주먹돌', 40], ['쥔 50도 주먹돌', '주먹돌', 50], ['쥔 60도 주먹돌', '주먹돌', 60], ['쥔 100도 주먹돌', '주먹돌', 100], ['쥔 300도 주먹돌', '주먹돌', 300], ['쥔 60도 조약돌(0.16kg)', '조약돌', 60], ['쥔 100도 조약돌', '조약돌', 100], ['쥔 59.5도 쇠알(0.2kg)', '쇠알', 59.5], ['쥔 59.5도 쇠공(4kg)', '쇠공', 59.5], ['쥔 -20도 쇠공', '쇠공', -20], ['쥔 -20도 쇠알', '쇠알', -20], ['쥔 -20도 토막', '토막', -20], ['쥔 온통 붙은 토막', '토막', 800, 0.95], ['쥔 한 끝만 붙은 막대', '막대', 800, 0.05]]) held(n, k, T, lit);
// 버틴다: 내다본 만큼을 실으면 그 안에서는 안 놓는다. 넘으면 알고도 놓친다. 얼마까지 실을 수 있나(의지 · 지친 만큼)는 싣는 쪽의 일이다
held('버팀 50을 싣고 쥔 60도 주먹돌(오름 44)', '주먹돌', 60, undefined, { bear: 50 }, 20);
held('버팀 40을 싣고 쥔 60도 주먹돌', '주먹돌', 60, undefined, { bear: 40 }, 20);
held('버팀 50을 싣고 쥔 100도 주먹돌(오름 100)', '주먹돌', 100, undefined, { bear: 50 }, 20);
held('버팀 100을 싣고 쥔 100도 주먹돌', '주먹돌', 100, undefined, { bear: 100 }, 20);
held('버팀 90을 싣고 쥔 -20도 쇠공(오름 여든 남짓)', '쇠공', -20, undefined, { bear: 90 }, 20);
held('버팀 80을 싣고 쥔 -20도 쇠공', '쇠공', -20, undefined, { bear: 80 }, 20);
held('버팀 100을 싣고 쥔 온통 붙은 토막', '토막', 800, 0.95, { bear: 100 }, 20);
// 사람의 물성을 바꾼다: 아이, 힘이 열 배인 이, 팔을 다친 이
held('아이(8살 25kg)가 쥔 60도 조약돌', '조약돌', 60, undefined, { man: { age: 8, tall: 1.25, kg: 25, strong: 4 } });
held('아이(8살 25kg)가 쥔 50도 조약돌', '조약돌', 50, undefined, { man: { age: 8, tall: 1.25, kg: 25, strong: 4 } });
held('힘이 열 배인 이가 쥔 60도 조약돌', '조약돌', 60, undefined, { man: { strong: 120 } });
// 천천히 데워진다: 쥔 뒤에 초마다 2도씩
held('30도 주먹돌을 쥔 뒤 초마다 2도씩', '주먹돌', undefined, undefined, { slow: 2 }, 60);
held('30도 주먹돌을 쥔 뒤 초마다 30도씩', '주먹돌', undefined, undefined, { slow: 30 }, 60);
// 닿는다: 몸이 거기서 떨어졌나. x { asleep, body, bear, on 위에 얹을 것, tie 매였나, clad 옷 }
const lain = (name, kind, T, pose, x = {}, sec = 30) => {
  if (!name.startsWith(only)) return;
  const w = set([{ kind, at: { p: [0, 0, 0] } }], [{ ...who([0, 0.1, 0], pose, { body: { ...(x.asleep ? { sleepy: 60 } : {}), ...x.body } }), ...(x.clad ? { clad: [{ kind: '옷' }] } : {}) }], [act(rest(1e6), x.bear)]),
    k = w.find(kind).k,
    p0 = at(w);
  if (x.asleep) w.own.bodies.do.sleep(w.k(1), now(w) - 3600);
  w.run(2);
  if (x.tie) w.bench.sub.submit([['joins.tie', { a: w.k(1), pa: [0, 0.1, 0], b: k, pb: [0, 0.1, 0], by: { fit: 1 }, firm: 1 }]], 0, '대역');
  heat(w, k, T);
  let off = null,
    up = null,
    most = 0;
  for (let t = 1; t <= sec; t++) {
    w.run(1);
    if (off === null && !w.bench.from.bonds.of(w.k(1)).some((b) => b.k === k && b.C > 0)) off = t;
    if (x.asleep && up === null && !B(w).asleep) up = t;
    most = Math.max(most, pain(w));
  }
  const p = at(w);
  say(name, `${off === null ? `${sec}초 내내 닿아 있다` : `${off}초에 떨어졌다`}(${Math.hypot(p[0] - p0[0], p[2] - p0[2]).toFixed(2)}m 옮겨 감)${x.asleep ? (up === null ? ' · 안 깼다' : ` · ${up}초에 깼다`) : ''} · 가장 아픔 ${most.toFixed(0)} · 상처 ${hurt(w)}`);
};
lain('선 발밑의 100도 판돌', '판돌', 100, 'stand');
lain('선 발밑의 60도 판돌', '판돌', 60, 'stand');
lain('선 발밑의 40도 판돌', '판돌', 40, 'stand');
lain('앉은 밑의 100도 판돌', '판돌', 100, 'sit');
lain('누운 밑의 100도 판돌', '판돌', 100, 'lie');
lain('옷 입고 누운 밑의 100도 판돌', '판돌', 100, 'lie', { clad: 1 });
lain('옷 입고 누운 밑의 60도 판돌', '판돌', 60, 'lie', { clad: 1 });
lain('맨몸으로 누운 밑의 60도 판돌', '판돌', 60, 'lie');
lain('누운 밑의 -30도 판쇠', '판쇠', -30, 'lie');
lain('누운 밑의 -30도 판돌', '판돌', -30, 'lie');
lain('자는 이 밑의 100도 판돌', '판돌', 100, 'lie', { asleep: 1 });
lain('자는 이 밑의 40도 판돌', '판돌', 40, 'lie', { asleep: 1 });
lain('선 발밑의 100도 넓은돌(사방 2m)', '넓은돌', 100, 'stand');
lain('버팀 100을 싣고 선 발밑의 100도 판돌', '판돌', 100, 'stand', { bear: 100 });
lain('버팀 90을 싣고 선 발밑의 100도 판돌', '판돌', 100, 'stand', { bear: 90 });
lain('버팀 100을 실은 채 자는 이 밑의 100도 판돌', '판돌', 100, 'lie', { bear: 100, asleep: 1 });
lain('판돌에 매인 채 누운 밑의 100도', '판돌', 100, 'lie', { tie: 1 });
// 숨진 몸은 힘을 안 낸다
{
  const name = '숨진 몸 밑의 100도 판돌';
  if (name.startsWith(only)) {
    const w = set([{ kind: '판돌', at: { p: [0, 0, 0] } }], [who([0, 0.1, 0], 'lie')], [rest(1e6)]),
      p0 = at(w);
    w.own.bodies.do.die(w.k(1), now(w), '대역');
    heat(w, w.find('판돌').k, 100);
    w.run(30);
    say(name, `${Math.hypot(at(w)[0] - p0[0], at(w)[2] - p0[2]).toFixed(2)}m 옮겨 갔다 · 상처 ${hurt(w)}`);
  }
}
// 몸 위에 떨어진 것: 가벼운 불씨와 무거운 돌. 몸이 빠지면 얹혀 있던 것은 제 자리에 남는다
const fell = (name, kind, T, asleep) => {
  if (!name.startsWith(only)) return;
  const w = set([{ kind, at: { p: [0, 0.6, 0.3] } }], [who([0, 0, 0], 'lie', { body: asleep ? { sleepy: 60 } : {} })], [rest(1e6)]),
    k = w.find(kind).k,
    p0 = at(w);
  if (asleep) w.own.bodies.do.sleep(w.k(1), now(w) - 3600);
  w.own.things.do.turn(k, { heat: T - (w.T.of(k).s.heat ?? 0) });
  w.run(1);
  const on1 = w.T.of(k).at.on === w.k(1),
    p1 = at(w);
  w.run(20);
  say(name, `1초 뒤 몸은 ${Math.hypot(p1[0] - p0[0], p1[2] - p0[2]).toFixed(2)}m 옮겨 갔고 그것은 ${on1 ? '몸 위에 있다' : '몸에서 떨어졌다'} · 20초 뒤 ${w.T.of(k).at.on === w.k(1) ? '몸 위에 있다' : `바닥(${at(w, k).map((v) => v.toFixed(2)).join(', ')})에 있다`}${asleep ? (B(w).asleep ? ' · 안 깼다' : ' · 깼다') : ''} · 상처 ${hurt(w)}`);
};
fell('자는 이 위에 떨어진 600도 불씨(0.2kg)', '불씨', 600, 1);
fell('자는 이 위에 떨어진 30도 불씨', '불씨', 30, 1);
fell('누운 이 위에 떨어진 600도 누름돌(380kg)', '누름돌', 600, 0);
// 걷는다: 맨발로 뜨거운 판돌을 건넌다
const walk = (name, T, bear, body) => {
  if (!name.startsWith(only)) return;
  const w = set([{ kind: '판돌', at: { p: [0, 0, 1.5] } }], [who([0, 0, 0], 'stand', { body })], [rest(2), act(go([0, 0, 3]), bear), rest(1e6)]);
  heat(w, w.find('판돌').k, T);
  const L = [];
  for (let t = 1; t <= 40; t++) {
    w.run(1);
    L.push(at(w));
  }
  const p = at(w);
  say(name, `40초 뒤 (${p[0].toFixed(2)}, ${p[2].toFixed(2)})${Math.hypot(p[0], p[2] - 3) < 0.4 ? ' 건넜다' : ' 못 건넜다'} · 옆으로 가장 멀리 ${Math.max(...L.map((q) => Math.abs(q[0]))).toFixed(2)}m · 상처 ${hurt(w)}`);
};
walk('맨발로 건너는 30도 판돌', 30);
walk('맨발로 건너는 300도 판돌', 300);
// 솥: 뜨거운 국이 든 솥을 들고 2m를 간다. 모르고 쥐면 놓쳐 쏟고, 내다본 만큼을 실으면 옮기고 그만큼 덴다
const pot = (name, T, bear) => {
  if (!name.startsWith(only)) return;
  const w = set([{ kind: '솥', at: { p: [0, 0, 0.4] } }, { kind: '국', n: 2, at: { in: 0 } }], [who([0, 0, 0], 'stand')], [rest(2), act(grip([0, 0, 0.4], '솥'), bear), act(go([2, 0, 0]), bear), act(rest(1e6), bear)]),
    k = w.find('솥').k,
    soup = () => w.T.all().filter((o) => o.kind === '국' && o.at.in === k).reduce((s, o) => s + o.n, 0);
  heat(w, k, T);
  w.own.things.do.turn(w.find('국').k, { heat: T - (w.find('국').s.heat ?? 0) });
  w.run(70);
  const p = at(w, k);
  say(name, `솥은 (${p[0].toFixed(2)}, ${p[2].toFixed(2)})${w.T.of(k).at.hand ? ' 손에' : ' 바닥에'} · 솥 안의 국 ${soup().toFixed(2)}kg(처음 2) · 상처 ${hurt(w)}`);
};
pot('20도 국이 든 솥', 20);
pot('95도 국이 든 솥', 95);
pot('버팀 100을 싣고 든 95도 국이 든 솥', 95, 100);
