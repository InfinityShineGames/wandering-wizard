// 같은 데서 거듭 안 되는 눕기 · 서기를 찾는다
import { L, place } from './lib.mjs';
const w = place(L.spots(+(process.argv[2] ?? 1)), { cooked: 8 }); const T0 = w.own.time.read.now(); w.run(+(process.argv[3] ?? 20) * 3600);
let t = 0; for (const d of w.did(1)) { t += d.sec ?? 0; if (d.no) console.log(((6 + t / 3600) % 24).toFixed(2), d.do, d.act.how ?? '', d.act.pose ?? '', JSON.stringify(d.act.at ?? d.act.to?.p ?? '').slice(0, 60), JSON.stringify(d.at?.map((v) => +v.toFixed(2)))); }
