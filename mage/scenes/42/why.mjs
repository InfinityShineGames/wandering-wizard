import { eve } from './p.mjs';
const w = eve(() => {}, { H: 0.0003 }); let last = '';
for (let i = 0; i < 1500; i++) { w.run(1); const m = w.mind(1), s = JSON.stringify([m.doing?.what, m.doing?.key, m.doing?.acts?.map((a) => [a.act.do, a.act.how, a.act.what?.like, a.act.pose])]); if (s !== last) console.log(m.t - 72000, s.slice(0, 300), 'cold', m.self.g.cold.toFixed(1), '손', m.self.hands.map((h) => h.like).join()); last = s; }
