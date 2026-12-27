// 밭일을 하는 마음. 까닭과 그 까닭을 뒤집은 짝: 달린 것과 떨어진 것, 되는 연장과 안 되는 연장, 쓰려고 든 것과 쓸데없이 든 것
import test from 'node:test';
import ok from 'node:assert/strict';
import { live } from './yard.js';
import { plot, GRAIN, PAIL, SACK } from './plot.js';
const run = (w, n) => (w.run(Math.round(n * 3600)), w),
  young = { sown: 1, grown: 0.4 },
  mind = (w) => w.save().minds[0][1],
  /* 끝낸 몸짓 가운데 이 생김새에 힘을 쓴 것 */ cuts = (w, like = GRAIN) => w.did(0).filter((d) => d.do === 'force' && d.act.on.like === like),
  grips = (w, like) => w.did(0).filter((d) => d.how === 'grip' && d.got.some((x) => x.like === like)),
  kept = (w) => w.all(GRAIN).filter((o) => w.T.of(o.at.in)?.kind === SACK).reduce((n, o) => n + o.n, 0),
  hung = (w) => w.all(GRAIN).filter((o) => o.at.twig !== undefined).reduce((n, o) => n + o.n, 0);
test('떨어진 낟알은 베지 않고 집의 그릇에 들인다. 달린 것은 벤다', () => {
  const a = run(live(plot({ t: young, lying: 4 }), { lit: 1 }), 3);
  ok.equal(cuts(a).length, 0);
  ok.equal(grips(a, '낫').length, 0);
  ok.ok(kept(a) > 3, String(kept(a)));
  const b = live(plot({ t: young, hung: 4 }), { lit: 1 }),
    was = hung(b);
  run(b, 3);
  ok.ok(cuts(b).length > 0);
  ok.ok(hung(b) < was - 3, `${was} ${hung(b)}`);
});
test('벤 포기를 다시 베지 않는다. 떨어진 것은 달린 것과 다르게 알고, 연장을 든 채 곁의 포기로 간다', () => {
  const w = run(live(plot({ t: young, hung: 4 }), { lit: 1 }), 3),
    at = cuts(w).filter((d) => !d.cut).map((d) => d.act.on.p.join(' '));
  ok.ok(at.length > 1);
  ok.equal(new Set(at).size, at.length, at.join(' / '));
  /* 벤 자리에 달려 있다고 믿는 것이 없다 */ for (const p of at) ok.ok(!mind(w).more.some((o) => o.n > 0 && o.hung && o.like === GRAIN && o.p.join(' ') === p));
  ok.ok(grips(w, '낫').length < at.length, `${grips(w, '낫').length} ${at.length}`);
});
test('안 되는 연장은 거기서 다시 쓰지 않는다. 생각보다 오래 걸리면 더 드는 일인 줄 안다. 되는 연장이 있으면 그것으로 벤다', () => {
  /* 연장이 듣는 만큼을 잘못 안다 */ const fool = (tools, sickle, n = 1.9) => {
      const L = plot({ t: young, hung: 4, sickle }),
        s = live(L, { lit: 1 }).save(),
        C = s.minds[0][1].craft;
      for (const i in C) if (C[i].off) C[i] = { ...C[i], tools: { ...C[i].tools, ...tools } };
      return run(live(L, { saved: s }), n);
    },
    off = (w) => Object.values(mind(w).craft).find((k) => k.off),
    by = (w) => cuts(w).map((d) => d.act.with?.like ?? '-'),
    once = (w) => {
      const P = cuts(w).filter((d) => !d.cut).map((d) => (d.act.with?.like ?? '-') + d.act.on.p.join(' '));
      ok.ok(P.length > 0);
      ok.equal(new Set(P).size, P.length, P.join(' / '));
    },
    /* 맨손으로도 베이는 줄 안다 */ bare = fool({ '-': 4000 }, 0),
    both = fool({ '-': 4000 }, 1),
    /* 낫이 열 곱절은 빨리 드는 줄 안다 */ fast = fool({ 낫: 400 }, 1, 5),
    was = off(live(plot({ hung: 4 }), { lit: 1 })).J;
  once(bare);
  ok.equal(hung(bare), 32);
  ok.equal(off(bare).J, was);
  once(both);
  ok.ok(by(both).includes('낫') && hung(both) < 32, by(both).join());
  ok.ok(off(fast).J > was * 3, `${was} ${off(fast).J}`);
  ok.ok(hung(fast) < 32);
});
test('씨를 뿌리려고 든 양동이는 다 뿌릴 때까지 들고 다닌다. 씨가 없으면 들지도 않는다', () => {
  const sown = (seed) => {
      const w = run(live(plot({ t: { sown: 0 }, seed }), { lit: 1 }), 2);
      return [w.did(0).filter((d) => d.how === 'lay' && !d.no && d.act.what.in === GRAIN && d.act.to.p).length, grips(w, PAIL).length];
    },
    [n, took] = sown(6);
  ok.equal(n, 8);
  ok.equal(took, 1);
  ok.deepEqual(sown(0), [0, 0]);
});
test('쓸데없이 든 것은 집에 갖다 둔다. 쓰려고 든 것이면 두지 않는다', () => {
  /* 낫을 막 집어 든 때에서 갈라 본다 */ const L = plot({ t: young, hung: 4 }),
    w = live(L, { lit: 1 });
  for (let i = 0; i < 7200 && !w.T.held(w.k(1)).length; i++) w.run(1);
  ok.equal(w.T.held(w.k(1)).map((o) => o.kind).join(), '낫');
  const s0 = w.save(),
    go = (f) => {
      const s = structuredClone(s0);
      f(s.minds[0][1]);
      const w = live(L, { saved: s });
      w.run(9500);
      return w;
    };
  /* 다 자란 것이 없는 줄 알면 낫은 쓸데가 없다 */ const idle = go((m) => {
      m.craft = {};
      m.aims = [];
      m.doing = null;
    }),
    work = go(() => {});
  ok.ok(idle.did(0).some((d) => d.how === 'lay' && d.left.some((x) => x.like === '낫')));
  ok.equal(cuts(idle).filter((d) => !d.cut).length, 0);
  const first = work.did(0).findIndex((d) => d.do === 'force'),
    put = work.did(0).findIndex((d) => d.how === 'lay' && d.left.some((x) => x.like === '낫'));
  ok.ok(first >= 0 && (put < 0 || put > first), `${first} ${put}`);
});
