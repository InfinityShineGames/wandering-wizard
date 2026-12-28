// 겁 · 성미 · 부지런이 결과를 가르나. node lazy.mjs. 먹으면 배가 찬다는 줄을 지운 사람과 다 아는 사람
import { yard, line, g } from '../51/kit.mjs';
const seq = (w) => w.did(1).map((d) => JSON.stringify([d.act, d.sec])).join('|');
const f = (nature, un) => yard({ n: 3, H: 5, who: { nature, body: { hunger: 70 } }, mut: un ? (l) => l.body.filter((r) => r.do === 'gulp').forEach((r) => (r.l = r.l.filter((x) => x.what !== 'hunger'))) : undefined });
for (const un of [0, 1]) for (const k of ['겁', '성미', '부지런']) { const [a, b] = [f({ [k]: 0 }, un), f({ [k]: 1 }, un)]; console.log(un ? '먹을 것을 모름' : '다 앎', k, '0과 1이 똑같은가', seq(a) === seq(b), '몸짓', a.did(1).length, b.did(1).length, '배고픔', g(a).hunger, g(b).hunger); }
