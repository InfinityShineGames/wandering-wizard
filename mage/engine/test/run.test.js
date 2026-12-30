import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { load } from '../0-land/load.js';
import { build } from '../3-run/build.js';
test('작은 개울이 서고 한 시간을 산다. 아무도 고르지 않아도 법칙은 돈다', () => {
  const w = build(load('brook'), { strict: true }),
    { own, sub } = w.bench,
    mass = () => own.things.read.total() + own.ground.read.total(),
    /* 세계가 서며 바깥과 드나든 것(바위와 나무에 묻은 흙)도 까닭의 장부에 있다. 한 시간 동안의 것만 견준다 */ gone = () => Object.values(sub.outside()).reduce((a, b) => a + b, 0),
    kg = mass(),
    was = gone();
  const c = process.cpuUsage().user;
  w.run(3600);
  console.log('초', (process.cpuUsage().user - c) / 1e6, 'kg', kg, mass() - kg, sub.outside(), own.bodies.read.all().map((b) => [b.asleep, b.g]));
  const odd = () => Math.abs(mass() - kg - (gone() - was));
  ok.ok(odd() < 1e-6, String(odd()));
  /* 걷는 사람은 있어도 떨어지고 있는 물건은 없다 */ ok.deepEqual(own.things.read.all().filter((o) => o.at.way && !own.bodies.read.of(o.k)).map((o) => o.kind), []);
  /* 짝: 까닭 없이 10g이 사라지면 안 맞는다 */ const o = own.things.read.all().find((o) => o.kind === '흙' && own.things.read.kg(o.k) > 0.02);
  own.things.do.lose(o.k, (0.01 * o.n) / own.things.read.kg(o.k));
  ok.ok(Math.abs(odd() - 0.01) < 1e-6, String(odd()));
});
