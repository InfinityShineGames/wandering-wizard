// 고쳤다고 적힌 것을 처지를 바꿔 다시 본다. node scenes/due/fix.mjs <지적 번호 …>. 엔진은 읽기만 한다
// 줄마다 적은 「바른 답」은 돌리기 앞에 적었다
import { place, body, now, play, say, r } from './kit.mjs';
import { yard, live as grow } from '../../engine/test/yard.js';
import { pose, rest } from '../../engine/test/kit.js';
import { scene, ground } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
import { live, all, submit, box } from '../laws/경우/lib.mjs';
await play({
  '경1-8': ['두 턱 가운데에 떨어뜨린 널이 부러지는 가장 낮은 높이. 성한 것 · 반 벤 것, 조각 하나로 적은 것 · 가운데서 이은 둘로 적은 것. 고장: 벤 자국을 안 읽고, 조각이 둘이면 안 부러진다. 바른 답: 벤 것이 더 낮은 데서, 하나와 둘은 같은 높이에서 부러진다', () => {
    const half = { block: [0, 0.0125, 0], h: [0.4, 0.0125, 0.1] }, kinds = { 턱: box('돌', [0.05, 0.1, 0.25]), 하나: box('나무', [0.8, 0.0125, 0.1]), 둘: { mat: '나무', parts: [-0.4, 0.4].map((x) => ({ ...half, block: [x, 0.0125, 0] })) } };
    for (const kind of ['하나', '둘']) for (const [n, s] of [['성함', {}], ['반 벰', { work: { 'cut:0:0': 470 } }]]) {
      let at = null;
      for (const h of [0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.6, 1, 2, 3]) {
        const w = live([{ kind: '턱', at: { p: [0, 0, 0] } }, { kind, at: { p: [5, 0, 5] } }], { S: [{}, s], kinds });
        w.run(1);
        const o = all(w, kind)[0];
        submit(w, [['things.move', o.k, 1, o.at, { p: [0, 0.2 + h, 0] }]], 0);
        w.run(5);
        const L = all(w, kind);
        if (L.length !== 1 || Object.keys(w.T.of(L[0].k).marks ?? {}).length || w.T.form(L[0].k).parts.length > (kind === '둘' ? 2 : 1)) { at = h; break; }
      }
      say(kind + '로 적음', n, '| 부러진 가장 낮은 높이', at === null ? '3m에서도 안 부러짐' : at + 'm');
    }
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
  '65-6': ['물가에 가로로 누운 몸을 0.2m씩 물 쪽으로 민다(물은 x 0부터, 깊이 55cm, 물낯은 땅보다 5cm 밑). 고장: 가운데가 물에 있나로 뚝 갈려 38%가 든 몸은 0. 바른 답: 든 만큼 이어져 는다', () => {
    const L = [];
    for (let x = -1.1; x <= 1.31; x += 0.2) {
      const w = place({ h: 11, sky: { wind: 0, air: { day: 24, night: 24 } }, water: 0, who: { p: [x, 0, 0], at: { p: [x, 0, 0], dir: [1, 0], pose: 'lie' } }, force: [[rest(9000)]] });
      const k = w.k(1), S = w.bench.from.sunk ?? w.bench.from.bath, f = S?.part ?? S?.of ?? S?.at;
      L.push(`${r(x, 1)}: ${JSON.stringify(typeof f === 'function' ? r(f(k), 2) : Object.keys(S ?? {}))}`);
    }
    say(L.join(' · '));
  }],
});
void ground; void now; void pose;
