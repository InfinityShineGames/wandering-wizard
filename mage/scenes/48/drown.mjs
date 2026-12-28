import { yard, g, know } from './kit.mjs';
const w = yard({ H: 0, n: 2, who: { p: [6, -0.6, 0], body: { tired: 99.5, sleepy: 5 } } }), m = () => w.mind(1);
for (let i = 0; i < 4; i++) { w.run(60); console.log(i + 1, '분', m().self.p.map((v) => +v.toFixed(1)), '앓음', m().self.sick, '고단함', m().self.g.tired, m().self.pose, w.bench.own.bodies.read.all()[0].alive); }
w.run(1200); console.log('앓음', m().self.sick, m().self.p, JSON.stringify(Object.fromEntries(Object.entries(know(w)).filter(([, e]) => Math.abs(e.sick ?? 0) >= 1))));
