// 40-3-5나 · 다 · 바 와 42-22: 겪는 도구가 지금 무엇을 겪게 하나
import { make } from '../../tools/raise.mjs';
const T = Date.now(), R = make('brook'), S = (r) => JSON.stringify([r[0], '…', ...r.slice(-2)]).slice(0, 420) + (r.no ? ' 못함' : '');
const t = (n, o) => { try { console.log(n, S(R.trial(o)), ((Date.now() - T) / 1000) | 0); } catch (e) { console.log(n, '멈춤', e.message.slice(0, 160), (/(\w+\.(m?)js:\d+)/.exec(e.stack) ?? [])[1]); } };
const B = { hunger: 50, cold: 40, thirst: 20, tired: 20, sleepy: 20 };
const which = process.argv[2] ?? '나다바';
if (which.includes('나')) for (const n of ['돌', '옷', '침대']) { const h = R.size(n).h; t('덮고 눕기 ' + n, { a: { like: 'me', body: B }, b: { like: n }, put: { over: 1, gap: 0.1, hand: [0.2 + (R.size(n).x ?? R.size(n).r) + 0.1, h / 2, 0] }, pose: 'lie', sec: 3600 }); }
if (which.includes('다')) t('깊은 물에 누움', { a: { like: 'me', body: B }, pool: '개울물', deep: 0.8, pose: 'lie', sec: 3600 });
if (which.includes('바')) for (const [n, like, s] of [['나뭇가지 숯', '나뭇가지', { burnt: 0.8, heat: 600 }], ['불붙은 나뭇가지', '나뭇가지', { burnt: 0.2, heat: 700 }]]) for (const cov of [0, 1]) {
  const r = R.trial({ a: { like, s, fire: { W: 500, ember: s.burnt > 0.7 ? 2 : 0 } }, ...(cov ? { b: { like: '재', n: 1 }, put: { over: 1 } } : {}), sec: 6 * 3600, leave: cov ? 5 * 3600 : undefined, step: 300 });
  console.log(n, cov ? '재 1kg으로 덮고 5시간 뒤 걷음' : '그냥 둠', '|', r.map(([a, l, x]) => `${Math.round(a / 60)}분 ${l.lit ? '빨감' : l.gone ? '없어짐' : '-'}${x.fire ? ' 불' + Math.round(x.fire.W) + 'W' : ' 불없음'}`).filter((q, i, A) => i === 0 || i > A.length - 4 || i % 6 === 0).join(' · '), ((Date.now() - T) / 1000) | 0);
}
