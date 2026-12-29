// 고쳤다고 적힌 것을 처지를 바꿔 다시 본다. node scenes/due/fix.mjs <지적 번호 …>. 엔진은 읽기만 한다
// 줄마다 적은 「바른 답」은 돌리기 앞에 적었다
import { place, body, now, mind, play, say, r } from './kit.mjs';
import { yard, live as grow } from '../../engine/test/yard.js';
import { man, pose, rest } from '../../engine/test/kit.js';
import { scene, ground } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
import { live, all, submit, box } from '../laws/경우/lib.mjs';
await play({
  '경1-8': ['두 턱 가운데에 떨어뜨린 널이 부러지는 가장 낮은 높이. 성한 것 · 반 벤 것, 조각 하나로 적은 것 · 가운데서 이은 둘로 적은 것. 고장: 벤 자국을 안 읽고, 조각이 둘이면 안 부러진다. 바른 답: 벤 것이 더 낮은 데서, 하나와 둘은 같은 높이에서 부러진다', () => {
    const half = { block: [0, 0.0125, 0], h: [0.4, 0.0125, 0.1] }, kinds = { 턱: box('돌', [0.05, 0.1, 0.25]), 하나: box('나무', [0.8, 0.0125, 0.1]), 둘: { mat: '나무', parts: [-0.4, 0.4].map((x) => ({ ...half, block: [x, 0.0125, 0] })) } };
    for (const kind of ['하나', '둘']) for (const [n, s] of [['성함', {}], ['반 벰', { work: { 'cut:0:0': 470 } }]]) {
      let at = null;
      for (const h of [0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 0.15, 0.2, 0.3, 0.6, 1, 3]) {
        const w = live([{ kind: '턱', at: { p: [0, 0, 0] } }, { kind, at: { p: [5, 0, 5] } }], { S: [{}, s], kinds });
        w.run(1);
        const o = all(w, kind)[0];
        submit(w, [['things.move', o.k, 1, o.at, { p: [0, 0.2 + h, 0] }]], 0);
        w.run(5);
        const L = all(w, kind);
        if (L.length !== 1) { at = h; break; }
      }
      say(kind + '로 적음', n, '| 부러진 가장 낮은 높이', at === null ? '3m에서도 안 부러짐' : at + 'm');
    }
  }],
  '67-1': ['추위 55인 이가 옷을 입고 찬물을 마시며 밤을 두 시간 산다. 마음에는 앞서 한 일이 마저 할 만큼(due)이 남아 있다. 고장: 마저 올 덕을 지금 다 온 것으로 쳐서 추위 51인 사람이 저를 0으로 놓고 견준다. 바른 답: 견주기는 느끼는 그대로에서 시작한다', () => {
    const w = place({ h: 21, water: 3, sky: { wind: 2, air: { day: 12, night: 6 } }, who: { body: { cold: 55, thirst: 30, tired: 30 } }, first: [{ kind: '옷', at: { p: [1, 0, 1] } }, { kind: '침대', at: { p: [-2, 0, 0] } }] });
    for (const t of [10, 30, 60, 120]) { w.run(t * 60 - (now(w) - 75600)); const q = mind(w); say(t + '분', '| 느끼는 추위', r(q.m.self.g.cold, 0), '배김', r(q.m.self.g.sore, 0), '| 마저 올 줄 아는 만큼', JSON.stringify(r(Object.fromEntries(Object.entries(q.F.due(q.m)).filter(([g]) => /cold|sore/.test(g))), 0)), '| 견주기의 처음 값: 추위', r(q.F.state(q.m).cold, 0), '배김', r(q.F.state(q.m).sore, 0)); }
  }],
  '67-3': ['물가(x 5부터 물)의 여러 데에 누워 반 시간. 고장: 몸의 스무 날에 하나만 걸치고 누워 한 시간에 140 ~ 572 배긴다. 바른 답: 못 눕거나, 누웠으면 맨땅에서와 비슷하게 배긴다', () => {
    for (const [x, z] of [[-3, 0], [4.5, 1.7], [4.5, 2.7], [4.88, 2.4], [4.7, 0], [7.5, 0.3], [7.2, 1]]) for (const dir of [[1, 0], [0, 1]]) {
      const w = place({ h: 11, water: 5, sky: { wind: 0, air: { day: 24, night: 24 } }, who: { p: [x, 0, z], at: { p: [x, 0, z], dir } }, force: [[{ act: { do: 'pose', pose: 'lie', at: [x, 0, z], dir } }, rest(9000)]] });
      w.run(10);
      const a = body(w).g.sore ?? 0, p = w.T.pose(w.k(1));
      w.run(900);
      say('누운 데', [x, z].join(', '), '머리 쪽', dir.join(), '| 자세', p, '| 한 시간에 배기는 만큼', p === 'lie' ? r(((body(w).g.sore ?? 0) - a) * 4, 0) : '못 누움', '| 있는 데', r(w.at(1), 1).join());
    }
  }],
  '67-8': ['메밀을 그 온도로 붙들어 둔다. 고장: 64.9도에 하루를 두어도 0이고 65.1도면 10분에 0.44다. 바른 답: 온도에도 동안에도 이어진다', () => {
    const set = (T, min) => {
      const w = grow(yard('hill', { first: [{ kind: '메밀', at: { p: [0, 0, 0] } }], air: { day: 20, night: 20, rain: 0 } }), { plans: {} });
      for (let i = 0; i < min; i++) { const o = w.all('메밀')[0]; w.own.things.do.turn(o.k, { heat: T - (o.s.heat ?? 0), core: T - (o.s.core ?? 0) }); w.run(60); }
      return r(w.all('메밀')[0].s.set ?? 0, 3);
    };
    for (const T of [60, 62, 64, 64.9, 65, 65.1, 66, 68]) say(T + '도', '| 10분', set(T, 10), '· 한 시간', set(T, 60), '· 네 시간', set(T, 240));
  }],
  '68-3': ['가까운 데에 재를 1kg씩 세 번 붓는다. 붓는 차례만 바꾼다. 고장: 부은 차례에 따라 자리가 다르다. 바른 답: 셋째가 어느 한쪽에 더 가까우면 차례와 상관없이 그쪽과 합친다', () => {
    const kinds = { 모래: { mat: '재', flows: 1 } };
    for (const D of [[0, 0.12, 0.05], [0.12, 0, 0.05], [0, 0.12, 0.07], [0.12, 0, 0.07], [0.05, 0.12, 0], [0.07, 0, 0.12]]) {
      const w = scene([], { more: { kinds, top: { start: 36000, sky: steady({ wind: 0 }) } } });
      for (const x of D) w.bench.sub.submit([['things.gain', { kind: '모래', n: 1, s: {} }, { p: [x, 0, 0] }, '하늘이 내림']], 0);
      say('부은 차례', D.join(' → '), '|', w.own.things.read.all().filter((o) => o.kind === '모래').map((o) => `${r(o.n)}kg @${r(o.at.p[0], 3)}`).sort().join(' · '));
    }
  }],
  '68-6': ['한 번 센 값을 붙들어 둔 세계에서 하나를 바꾼 뒤, 물건마다 읽는 셈(from)을 모두 불러 저장해 이은 새 세계와 견준다. 고장: 붙들어 둔 값의 열쇠가 빠져 옛 값을 준다. 바른 답: 다른 것 0', () => {
    const kinds = { 가: { mat: '나무', parts: [{ rod: [[0, 0.03, -0.3], [0, 0.03, 0.3]], r: 0.03 }] }, 나: { mat: '나무', parts: [{ rod: [[0, 0.03, -0.3], [0, 0.03, 0.3]], r: 0.03 }] }, 촛대: { mat: '밀랍', parts: [{ block: [0, 0.2, 0], h: [0.02, 0.2, 0.02] }] }, 짐: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.1, 0.05, 0.1] }] }, 가루: { mat: '재', flows: 1 }, 새끼: { mat: '마른풀', parts: [{ rod: [[0, 0.01, -1], [0, 0.01, 1]], r: 0.008 }] } },
      more = { kinds, top: { start: 36000, sky: steady({ wind: 2 }) } }, copy = (x) => JSON.parse(JSON.stringify(x)),
      first = [{ kind: '가', at: { p: [0, 0, 0] } }, { kind: '나', at: { p: [3, 0, 3] } }, { kind: '촛대', at: { p: [-2, 0, 0] } }, { kind: '짐', at: { p: [-2, 0.4, 0] } }, { kind: '가루', n: 3, at: { p: [2, 0, -2] } }, { kind: '새끼', at: { p: [-2, 0, 2] } }],
      ask = (w) => { const F = w.bench.from, o = {}, t = w.own.time.read.now(); o.불빛 = JSON.stringify((F.burn.lights?.() ?? []).map((l) => l)); o.불 = JSON.stringify(F.burn.fires().map((f) => [f.k, r(f.W, 1)]));
        for (const [n, f] of Object.entries({ ...F, ...Object.fromEntries(['burn', 'cloak', 'bonds', 'mantle', 'hold', 'between'].flatMap((g) => Object.entries(F[g] ?? {}).map(([k, v]) => [g + '.' + k, v]))) })) if (typeof f === 'function' && f.length === 1) for (const q of w.T.all().filter((q) => q.kind !== '사람')) { let v; try { v = JSON.stringify(f(q.k)); } catch { continue; } if (v !== undefined) o[n + ' ' + q.kind] = v; }
        void t; return o; };
    for (const [n, act] of [['불 자리에 딴 가지를 바꿔 놓음', (w) => { const [a, b] = [w.find('가'), w.find('나')], f = w.own.fire.read.of(a.k); w.own.fire.do.out(a.k); w.bench.sub.submit([['things.move', a.k, 1, a.at, { p: [6, 0, 6] }]], 0); w.bench.sub.submit([['things.move', b.k, 1, b.at, { p: [0, 0, 0] }]], 0); w.own.things.do.turn(b.k, { heat: 600 - (b.s.heat ?? 0) }); w.own.fire.do.light({ ...f, k: b.k, t: w.own.time.read.now() }); }], ['촛대를 60도로 데움', (w) => w.own.things.do.turn(w.find('촛대').k, { heat: 40 })], ['가루를 그 자리에서 빻음', (w) => w.own.things.do.turn(w.find('가루').k, { fine: 0.5 })], ['새끼의 올을 부숨', (w) => w.own.things.do.turn(w.find('새끼').k, { fine: 0.5 })], ['새끼를 비틂', (w) => w.own.things.do.turn(w.find('새끼').k, { work: { 'twist:80': 0.3 } })]]) {
      const w = scene(first, { more, light: [['가', 0]] });
      w.run(60);
      const a = ask(w);
      try { act(w); } catch (e) { say(n, '| 못 바꿈:', e.message.slice(0, 120)); continue; }
      const b = ask(w), c = ask(scene(first, { more, saved: copy(w.save()) })), odd = Object.keys(c).filter((k) => b[k] !== c[k]);
      say(n, '| 견준 셈', Object.keys(c).length, '| 바꾼 뒤 달라진 셈', Object.keys(b).filter((k) => a[k] !== b[k]).length, '| 이은 세계와 다른 것', odd.length, odd.slice(0, 4).map((k) => `${k}: ${b[k]?.slice(0, 60)} ≠ ${c[k]?.slice(0, 60)}`).join(' · '));
    }
  }],
  '65-6': ['물가에 가로로 누운 몸을 0.2m씩 물 쪽으로 민다(물은 x 0부터 12cm, 물낯은 땅과 같다). 고장: 가운데가 물에 있나로 뚝 갈려 38%가 든 몸은 0. 바른 답: 가운데가 물가를 넘는 데서 안 뛰고 이어져 는다', () => {
    const g = ground((x) => (x > 0 ? -12 : 0), (x) => (x > 0 ? 12 : 0)), L = [];
    for (let x = -1; x <= 1.21; x += 0.2) {
      const w = scene([], { sky: { wind: 0, air: { day: 20, night: 20 } }, ground: g, people: [man(1, [x, x > 0 ? -0.12 : 0, 0])], plans: { 1: [[pose('lie', undefined, [1, 0]), rest(1e6)]] } });
      w.run(5);
      const k = w.k(1), b = w.T.boxes(k, now(w)), lo = Math.min(...b.map((q) => q.c[0] - q.e[0])), hi = Math.max(...b.map((q) => q.c[0] + q.e[0]));
      L.push(`${r(Math.max(0, hi - Math.max(0, lo)) / (hi - lo))}→${r(w.bench.from.bath(k)?.part ?? 0)}(높이 ${r(w.at(1)[1])})`);
    }
    say('물에 든 길이→잠긴 몫 |', L.join(' · '));
  }],
});
