// 제가 사는 하루(마당은 하루를 재는 것과 같다): 오줌과 똥이 몇 번 얼마나 나오고, 그때 어디서 어떤 자세였나. 시각은 여섯 시부터
import { yard } from '../tmp/kit.mjs';
const [H = 24, food = '마', M] = process.argv.slice(2);
const w = yard({ n: 12, food: [food, food], h: 6, H: 0, who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] } }), T = w.T, k = w.k(1), P = T.read ?? T;
const out = () => w.own.things.read.all().filter((o) => ['뒷거름', '오줌'].includes(o.kind)), gut = (n) => out().filter((o) => o.kind === n && o.at.gut !== undefined).reduce((s, o) => s + w.own.things.read.kg(o.k), 0);
let was = [0, 0]; const sum = { 오줌: [], 뒷거름: [] };
for (let s = 0; s < H * 3600; s += 60) {
  const T0 = Date.now(); w.run(60);
  if (Date.now() - T0 > 8000) console.log('느린 한 분', (6 + s / 3600).toFixed(2), Date.now() - T0, 'ms', w.did(1).slice(-3).map((d) => JSON.stringify(d.act).slice(0, 80)).join(' '));
  if (!w.own.bodies.read.of(k)?.alive) { console.log('숨짐', s / 3600); break; }
  const now = [gut('오줌'), gut('뒷거름')], p = w.own.things.read.at(k, w.own.time.read.now()).p, pose = w.own.things.read.pose(k), g = w.own.bodies.read.of(k).g;
  ['오줌', '뒷거름'].forEach((n, i) => { if (now[i] < was[i] - 0.004) { sum[n].push(was[i]); const bed = w.own.things.read.all().find((o) => o.kind === '침대'), b = w.own.things.read.at(bed.k, 0).p, d = Math.hypot(p[0] - b[0], p[2] - b[2]); console.log((6 + s / 3600).toFixed(1), n, was[i].toFixed(3), pose, `침대에서 ${d.toFixed(1)}m`, p[1] > 0.3 && d < 1.2 ? '침대 위' : '', `추위 ${g.cold.toFixed(0)}`); } });
  was = now;
}
console.log('제 오줌 · 똥을 삼킴', w.did(1).filter((d) => d.do === 'gulp' && ['뒷거름', '오줌'].includes(d.act.what?.like)).length, '번');
for (const n in sum) console.log(n, sum[n].length, '번', sum[n].reduce((a, b) => a + b, 0).toFixed(3), 'kg, 남은', gut(n).toFixed(3));
