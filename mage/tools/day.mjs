// 새 엔진의 하루를 글로 본다: node tools/day.mjs <땅> <시간> [무게 재기 1|0] [글 1|0]
// <땅>은 하루까지만 처음부터 산다. 그보다 뒤는 마을의 저장을 연다: 'sky-1-30' 은 마지막 저장, 'sky-1-30@7200' 은 그때(분)부터
import { pick } from './village.mjs';
import { build } from '../engine/3-run/build.js';
import { make as mindOf } from '../engine/2-mind/mind.js';
import { make as firstOf } from '../engine/3-run/first.js';
const [,, n='brook', hours='6', strict='1', verbose='1'] = process.argv;
const { land, ...from } = await pick(n), M = mindOf(land.known), F = firstOf({ ...land, mind: M });
const hm=(t)=>`${Math.floor(t/3600)}:${String(Math.floor(t/60)%60).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;
const say = verbose==='1' ? console.log : () => {};
const name = (m) => land.known.faces[m.me]?.name;
const cnt = { near:0, round:0, judge:0, keep:0, near_ms:0, round_ms:0, judge_ms:0 };
const tm = (k, f) => { const c=process.hrtime.bigint(); const r=f(); cnt[k+'_ms']+=Number(process.hrtime.bigint()-c)/1e6; return r; };
const minds = { born: F, receive: (m, v) => { cnt[v.floor?'round':'near']++; const r = tm(v.floor?'round':'near', () => M.receive(m, v)); if (v.did?.length||v.felt?.length) say('   ', hm(v.t), name(m), JSON.stringify(v.did), v.felt?.length?JSON.stringify(v.felt):''); return r; },
  judge: (m) => { cnt.judge++; const r = tm('judge', () => M.judge(m)); if (r.keep) cnt.keep++; else say(hm(m.t), name(m), r.why, JSON.stringify(r.acts).slice(0,260)); return r; } };
const w = build(land, { ...from, strict: strict==='1', minds }), { own, sub } = w.bench;
let c = process.cpuUsage().user;
w.run(+hours*3600);
console.log('CPU', (process.cpuUsage().user-c)/1e6, sub.outside(), JSON.stringify(cnt));
for (const b of own.bodies.read.all()) console.log(String(b.k).slice(-3), b.asleep, JSON.stringify(b.g), own.things.read.pose(b.k));
