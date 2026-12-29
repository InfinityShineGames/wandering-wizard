// 오래 산 뒤의 헛돎. 합치는 문의 빠르기는 처음 15분만 재는데, 그때는 거의 모두 자고 있다(2026-12-29: 비탈에서 75분 뒤에 한 사람이 매초 같은 길을 내 5분에 CPU 17 ~ 45초가 들던 것이 그 문을 지났다)
// 네 땅을 두 시간 살리며 마을이 탈을 가르는 그 잣대(tools/village.mjs)로 센다: 한 사람이 한 시간에 같은 일을 새로 고른 번, 안 된 몸짓을 거듭한 번
// CPU 로 견주지 않는다: 엔진마다 사람이 깨는 때가 달라, 깨어 일하는 것과 헛도는 것을 CPU 로는 못 가른다. node --test engine/test/spin.test.js (긴 시험)
import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { load, LAND_NAMES } from '../0-land/load.js';
import { build } from '../3-run/build.js';
import { chose, failed, spins } from '../../tools/village.mjs';
const HOURS = 2;
for (const name of LAND_NAMES)
  test(`${name}: 두 시간 사는 동안 같은 일을 거듭 고르거나 안 되는 몸짓을 거듭하는 이가 없다`, () => {
    const w = build(load(name)),
      bad = [];
    let n = {};
    for (const [k, h] of w.bench.minds) {
      const { receive, judge } = h,
        me = w.bench.own.bodies.read.of(k).key,
        more = (what) => (n[what] = (n[what] ?? 0) + 1);
      h.receive = (v) => {
        for (const d of v.did ?? []) if (failed(d)) more(`${me} 안 되는 것을 거듭한다: ${failed(d)}`);
        return receive(v);
      };
      h.judge = () => {
        const r = judge(),
          what = chose(r, h.save().doing);
        if (what) more(`${me} 같은 일을 거듭 고른다: ${what}`);
        return r;
      };
    }
    for (let h = 1; h <= HOURS; h++) {
      w.run(3600);
      for (const [what, v] of Object.entries(n)) if (spins(v)) bad.push(`${h}시간째 ${what} ${v}번`);
      n = {};
    }
    ok.deepEqual(bad, []);
  });
