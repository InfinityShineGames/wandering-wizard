// 하늘섬(이나 딴 땅)을 살리며 5분마다 CPU와 거듭한 일을 적는다. node scenes/side/skyspin.mjs [땅] [초]
import '../../engine/test/line.js';
import { load } from '../../engine/0-land/load.js';
import { build } from '../../engine/3-run/build.js';
import { chose, failed } from '../../tools/village.mjs';
const w = build(load(process.argv[2] ?? 'sky')),
  H = +(process.argv[3] ?? 7200),
  all = {};
let c = process.cpuUsage(),
  sum = 0;
for (const [k, h] of w.bench.minds) {
  const { receive, judge } = h,
    me = w.bench.own.bodies.read.of(k).key,
    more = (s) => (all[s] = (all[s] ?? 0) + 1);
  h.receive = (v) => {
    for (const d of v.did ?? []) if (failed(d)) more(`${me} 안 됨 ${failed(d)}`);
    return receive(v);
  };
  h.judge = () => {
    const r = judge(),
      s = chose(r, h.save().doing);
    if (s) more(`${me} 고름 ${s}`);
    return r;
  };
}
for (let t = 300; t <= H; t += 300) {
  w.run(300);
  const u = process.cpuUsage(c),
    s = (u.user + u.system) / 1e6;
  c = process.cpuUsage();
  sum += s;
  console.log(t, 'CPU', s.toFixed(1), '모두', sum.toFixed(1));
}
for (const [s, n] of Object.entries(all).sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(n, s);
