// 불 곁이 다치게 하는 줄 잘 아는 사람을 불 곁 0.35m에 세운다. 몸에 풀 것이 있나 없나만 바꾼다
import { by } from './fire.mjs';
const knows = (l) => l.body.forEach((r) => { if (r.gap !== undefined && l.look[r.b].lit) { r.l = r.l.filter((x) => x.what !== 'hurt'); r.l.push({ what: 'hurt', rate: 200, for: 3600 }); } });
export const idle = (o) => by({ h: 10, d: 0.35, H: 10, pose: 'stand', rest: 5, mut: knows, body: { hunger: 0, thirst: 0, sore: 0, cold: 0, dirt: 0 }, ...o });
if (process.argv[1].endsWith('idle.mjs')) for (const [t, s, c] of [[0, 0, 0], [3, 0, 0], [30, 0, 0], [0, 0, 40]]) { const r = idle({ tired: t, sleepy: s, body: { hunger: 0, thirst: 0, sore: 0, dirt: 0, cold: c } }); console.log('지침', t, '졸림', s, '추위', c, '|', r.at.join(' | ')); }
