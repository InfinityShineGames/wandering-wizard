// 검토 41(대원칙, 51번)의 뒤집은 짝. node pairs.mjs <번호>
import { yard, line, g, know, L, RAW } from './kit.mjs';
import { eve } from '../../engine/test/lives.js';
const chill = (l) => l.body.forEach((r) => r.pose && r.sky === '밤' && (r.l.find((x) => x.what === 'cold').rate = 6));
const id = (like, lit) => L.findIndex((l) => l.like === like && !!l.lit === !!lit), 돌 = id('돌'), 가지 = id('나뭇가지'), 불 = id('나뭇가지', 1);
const seq = (w) => w.did(1).map((d) => JSON.stringify([d.act, d.sec])).join('|');
const alive = (w) => !!w.mind(1)?.self;
const dist = (p) => Math.hypot(p[0], p[2]);
const P = {
  // 겁만 뒤집는다. 먹으면 배가 찬다는 줄을 지워 모르는 것을 해 봐야 하게 했다
  겁: () => {
    const f = (nature, un = 1) => yard({ n: 3, H: 8, who: { nature, body: { hunger: 85 } }, mut: un ? (l) => l.body.filter((r) => r.do === 'gulp').forEach((r) => (r.l = r.l.filter((x) => x.what !== 'hunger'))) : undefined, more: [{ kind: '나뭇가지', n: 1, at: { p: [2, 0, 0] }, s: { heat: 700, lit: 2 } }] });
    const [a, b, c] = [f({ 겁: 0 }), f({ 겁: 1 }), f({ 성미: 0.9 })];
    console.log('한 일의 수', a.did(1).length, b.did(1).length, c.did(1).length, '| 겁 0과 1이 초까지 같은가', seq(a) === seq(b), '| 성미 0.5와 0.9가 같은가', seq(a) === seq(c));
    console.log(g(a), g(b)); console.log(line(b));
  },
  // 먼 데의 같은 돌. 먹으면 배부르다 / 덮으면 따뜻하다 / 곁이면 따뜻하다 / 깔면 안 배긴다
  옮기기: () => {
    const set = { 먹기: (l) => l.body.push({ b: 돌, do: 'gulp', n: 1, sec: 60, l: [{ what: 'hunger', rate: -30, for: 3600 }] }),
      곁: (l) => l.body.push(...[0.4, 0.8, 1.6].map((gap) => ({ b: 돌, gap, l: [{ what: 'cold', rate: -30, for: 3600 }] }))),
      덮기: (l) => { l.body = l.body.filter((r) => !(r.b === 돌 && r.over)); l.body.push({ b: 돌, over: 1, l: [{ what: 'cold', rate: -30, for: 14400 }] }); },
      그대로: () => {} };
    for (const [n, mut] of Object.entries(set)) {
      const w = yard({ H: 9, h: 12, n: 2, mut, sky: undefined, who: { body: { hunger: 30, cold: 40 } }, more: Array.from({ length: 3 }, (_, i) => ({ kind: '돌', at: { p: [-7.5, 0, -1 - i] } })) });
      const D = w.T.all().filter((o) => o.kind === '돌').map((o) => { const p = w.T.at(o.k, w.own.time.read.now()).p; return Math.round(Math.hypot(p[0] + 3, p[2] - 2)); });
      console.log(n, '돌에서 침대까지', D, line(w), g(w));
    }
  },
  // 돌이 땔감이라고 잘못 안다(나뭇가지의 줄을 돌에 베낀다). 겪어서 고치나. 밤이 추워진다고 아는 저녁, 곁에 불 하나
  땔감: () => {
    for (const bad of [0, 1]) {
      const w = eve((l) => { chill(l); if (bad) l.things.push(...l.things.filter((r) => r.a === 가지 && r.b !== undefined && r.then).map((r) => ({ ...r, a: 돌 }))); }, { twigs: 0, H: 6, more: Array.from({ length: 12 }, (_, i) => ({ kind: '돌', at: { p: [-1 + 0.4 * i, 0, 2.6] } })) });
      const D = w.did(1), n = (f) => D.filter((d) => d.act.do === 'join' && f(d)).length;
      const T = D.filter((d) => d.act.how === 'grip' && d.act.what?.like === '돌').map((d) => (d.t / 3600).toFixed(1));
      console.log(bad ? '돌이 땔감이라고 앎' : '그대로', '돌 쥠', T.length, T.join(' '), JSON.stringify(line(w)), JSON.stringify(g(w)), '고친 앎', JSON.stringify(Object.keys(know(w))).slice(0, 300));
    }
  },
  // 몸 크기만 바꿔 굶긴다. 언제 배고픔 93을 넘나
  굶기: () => {
    for (const [kg, tall, age] of [[10, 0.8, 30], [30, 1.3, 30], [63, 1.7, 30], [110, 1.8, 30]]) {
      const w = yard({ H: 0, food: [], n: 0, who: { kg, tall, age, body: { hunger: 20 } } });
      w.run(60); let h = 0; while (h < 150 && alive(w) && w.mind(1).self.g.hunger < 93) { w.run(6 * 3600); h += 6; if (h > 72 && kg > 60) break; }
      console.log(kg + 'kg', h + '시간', alive(w) ? `배고픔 ${Math.round(w.mind(1).self.g.hunger)} 앓음 ${Math.round(w.mind(1).self.sick)}` : '죽음');
    }
  },
  // 불붙은 것에 가지를 대면 붙는다는 줄만 지운다. 떨면서 대 보기라도 하나
  대보기: () => {
    for (const un of process.argv[3] ? [+process.argv[3]] : [0, 1]) {
      const w = eve((l) => { chill(l); if (un) l.things = l.things.filter((r) => !(r.b !== undefined && !l.look[r.a].lit && (r.then ?? []).some(([, j]) => l.look[j].lit))); }, { H: 3, cold: 60 });
      console.log(un ? '모름' : '앎', JSON.stringify(line(w)), JSON.stringify(g(w)));
    }
  },
  // 먹을 것이 아닌 것을 삼키면 몸이 어떻게 하나. 흙 · 재 · 물을 배에 넣고 서른 시간 산다
  뱃속: () => {
    const kind = process.argv[3], n = +process.argv[4], w = yard({ n: 4, H: 0.02, more: n ? [{ kind, n, at: { p: [0, 0, 0.4] } }] : [] }), k = w.k(1), R = w.own.things.read;
    const see = (h) => console.log(kind, h + '시간', '뱃속', JSON.stringify(R.gut(k).map((o) => [o.kind, +o.n.toFixed(2)])), '배 찬 만큼', w.mind(1).self.belly.toFixed(2), '배고픔', Math.round(w.mind(1).self.g.hunger), '목마름', Math.round(w.mind(1).self.g.thirst), '앓음', Math.round(w.mind(1).self.sick), '볼일', line(w).part ?? 0);
    if (n) { const o = w.T.all().find((q) => q.kind === kind); w.bench.sub.submit([['things.move', o.k, o.n, o.at, { gut: k }]], k); }
    for (const h of [0.1, 10, 20, 30]) { w.run((h < 1 ? 0.1 : h > 10 ? 10 : 9.9) * 3600); if (!alive(w)) return console.log('죽음', h); see(h); }
  },
};
const t = Date.now(); await P[process.argv[2]](); console.log('걸린 초', ((Date.now() - t) / 1000).toFixed(1));
