// 여섯 시간 넘게 안 돌린 「막는 것」을 값으로 본다. node scenes/due/block.mjs <지적 번호 …>. 엔진은 읽기만 한다
// 줄마다 적은 「바른 답」은 돌리기 앞에 적었다
import { play, say, r, K, B } from './kit.mjs';
import { ground, wild } from '../../engine/test/kit4.js';
import { man, world, rest } from '../../engine/test/kit.js';
import { load } from '../../engine/0-land/load.js';
import { build } from '../../engine/3-run/build.js';
import { make as mindOf } from '../../engine/2-mind/mind.js';
import { eve, kindsOf, tale } from '../../engine/test/lives.js';
const sum = (L) => L.reduce((a, b) => a + b, 0),
  long = (f) => { const T = kindsOf('나뭇가지'); return { 나뭇가지: { ...T, parts: T.parts.map((p) => ({ ...p, rod: p.rod.map(([x, y, z]) => [x * f, y, z * f]) })) } }; };
await play({
  'H-2': ['빈 양동이와 3kg이 든 양동이 위 60cm에서 물이 쏟아진다. 고장: 넘치게 담는 것이 거절되어 세계가 선다. 바른 답: 통이 담는 만큼만 차고 나머지는 흘러 땅으로 간다. 무게가 맞고 세계는 간다', () => {
    for (const had of [0, 3]) for (const n of [8, 8.66, 9.9, 12, 30]) {
      const w = world([man(1, [0, 0, 0], { dir: [0, 1] })], [{ kind: '양동이', at: { p: [0, 0, 0.5] } }, ...(had ? [{ kind: '개울물', n: had, at: { in: 0 } }] : [])], { 1: [[rest(1e6)]] }, { ground: ground(), more: wild({}, { kinds: { 양동이: K.kinds.양동이, 개울물: K.kinds.개울물 }, truth: B.kinds }) }),
        all = () => w.T.total() + w.own.ground.read.total() - sum(Object.values(w.bench.sub.outside())), a = all();
      w.own.things.do.gain({ kind: '개울물', n }, { p: [0, 0.6, 0.5] }, 777);
      try {
        w.bench.sub.placed([777]);
        w.run(61);
        const b = w.T.all().find((o) => o.kind === '양동이');
        say('든 것', had + 'kg', '쏟은 물', n + 'kg', '| 통 속', r(sum(w.T.in(b.k).map((o) => o.n)), 2) + 'kg', '| 무게 어긋남', r(all() - a - n, 6));
      } catch (e) {
        say('든 것', had + 'kg', '쏟은 물', n + 'kg', '| 세계가 섬:', e.message.slice(0, 160));
      }
    }
  }],
  '장부-2': ['네 땅의 진짜 사람들. 모두 배고픔 70, 목마름 70으로 맞추고 한 시간. 고장: 땅의 자료에 처음 기억이 없어 아무도 먹지도 마시지도 않고 쉬기만 한다. 바른 답: 거의 모두 물이나 먹을 것으로 간다', () => {
    for (const name of (process.argv[3] ?? 'brook,river').split(',')) {
      const L = load(name), did = {}, M = mindOf(L.known);
      say(name, '| 땅의 자료에 처음 기억이 있나', L.known.lived ? '있다' : '없다', '| 사람', L.truth.people?.length ?? 0);
      const w = build({ ...L, truth: { ...L.truth, people: L.truth.people.slice(0, 3).map((q) => ({ ...q, body: { ...q.body, hunger: 70, thirst: 70 } })) } }, { minds: undefined }), ks = w.bench.own.bodies.read.all().map((b) => b.k);
      void M; void did;
      const t0 = Date.now();
      let min = 0;
      for (; min < 60 && Date.now() - t0 < 60000; min++) w.run(60);
      for (const k of ks) { const g = w.bench.own.bodies.read.of(k).g, m = w.bench.minds.get(k).save(); say('  사람', w.bench.own.bodies.read.of(k).key, '|', min + '분 뒤 배고픔', r(g.hunger, 0), '목마름', r(g.thirst, 0), '| 하는 일', m.doing?.what ?? '없음', '| 겪어 안 것의 수', Object.keys(m.know ?? {}).length); }
    }
  }],
  '장부-1': ['추운 저녁(처음 추위 45), 불붙은 가지 하나와 성한 가지 여섯. 가지의 길이만 바꿔 한 시간. 고장: 시험이 시작하자마자 멈추고, 그 뒤에 숨어 20분에 507번 쥐었다 놓는다. 바른 답: 시험이 돌고, 길이가 어떻든 쥐기가 열 번을 안 넘는다', () => {
    for (const f of [1, 1.3, 1.8, 2.5]) {
      const t0 = Date.now(), w = eve(() => {}, { H: 0, own: long(f) });
      let min = 0;
      for (; min < 60 && Date.now() - t0 < 25000; min += 5) w.run(300);
      const n = tale(w).n;
      say('나뭇가지', f + '배', '|', min + '분에', JSON.stringify(Object.fromEntries(Object.entries(n).filter(([k]) => /grip|lay|gulp/.test(k)))), '| 추위', tale(w).g.cold);
    }
  }],
});
