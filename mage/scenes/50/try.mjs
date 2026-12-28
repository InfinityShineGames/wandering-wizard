// 아는 길을 다 지운 사람. 무엇을 해 보나. 볼일을 전에 몇 번 봤나(c)만 바꾼다
import { yard, line, g, L } from '../45/kit.mjs';
const mode = process.argv[2], c = +(process.argv[3] ?? 0), H = +(process.argv[4] ?? 6);
const w = yard({ n: 3, H: 0, body: {}, who: { body: mode === 'gut' ? { gut: 0, full: 95 } : { hunger: 95 } }, mut: (l) => { if (mode === 'gut') l.body = l.body.filter((r) => r.do !== 'part'); if (mode === 'food') l.body.filter((r) => r.do === 'gulp').forEach((r) => (r.l = r.l.filter((x) => x.what !== 'hunger'))); } });
const m = w.mind(1);
if (mode === 'forgot') { m.know['s part'] = { full: 0 }; m.kv++; m.seen['s part'] = { one: 1, n: { full: 5 }, c, t: m.t - 3 * 3600 }; w.T; const b = w.own.bodies; }
for (let h = 1; h <= H; h++) { w.run(3600); if (h % 2 === 0 || h === 1) console.log(mode, c, h + 'h', JSON.stringify(line(w)), JSON.stringify(g(w)), JSON.stringify(w.mind(1).know['s part'] ?? null), w.mind(1).seen['s part']?.c); }
