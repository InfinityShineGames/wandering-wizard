import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { load } from '../0-land/load.js';
import { build } from '../3-run/build.js';
test('작은 개울이 서고 한 시간을 산다. 아무도 고르지 않아도 법칙은 돈다', () => {
  const w = build(load('brook'), { strict: true }),
    { own, sub } = w.bench,
    mass = () => own.things.read.total() + own.ground.read.total(),
    kg = mass();
  const c = process.cpuUsage().user;
  w.run(3600);
  console.log('초', (process.cpuUsage().user - c) / 1e6, 'kg', kg, mass() - kg, sub.outside(), own.bodies.read.all().map((b) => [b.asleep, b.g]));
  ok.ok(Math.abs(mass() - kg - Object.values(sub.outside()).reduce((a, b) => a + b, 0)) < 1e-6);
  /* 걷는 사람은 있어도 떨어지고 있는 물건은 없다 */ ok.deepEqual(own.things.read.all().filter((o) => o.at.way && !own.bodies.read.of(o.k)).map((o) => o.kind), []);
});
