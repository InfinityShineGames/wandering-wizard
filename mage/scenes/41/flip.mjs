// 짝 · 번호 · 놓은 차례 · 저장해 잇기
import { go, make, lived, hh } from './s.mjs';
const sig = (o) => o.out.map((l) => l.split(' | ')[0]).join('\n');
const L = console.log; const mute = (f) => { const c = console.log; console.log = () => {}; const r = f(); console.log = c; return r; };
const run = (o) => mute(() => go(o, 1));
const a = run({ H: 24 }), A = sig(a);
for (const [n, o] of [['번호 salt 7', { salt: 7 }], ['번호 salt 1234', { salt: 1234 }], ['놓은 차례 뒤집기', { order: 'rev' }]]) {
  const b = run({ H: 24, ...o }), B = sig(b), x = A.split('\n'), y = B.split('\n'), i = x.findIndex((l, i) => l !== y[i]);
  L(n, A === B ? '같다' : `다르다 ${i}째: ${x[i]} / ${y[i]}`);
}
const two = run({ H: 24, n: 2 }), tw = run({ H: 24, n: 2, salt: 7 });
L('두 사람 salt 7', sig(two) === sig(tw) ? '같다' : '다르다 ' + (() => { const x = sig(two).split('\n'), y = sig(tw).split('\n'), i = x.findIndex((l, i) => l !== y[i]); return i + '째 ' + x[i] + ' / ' + y[i]; })());
// 앎을 바꾼 짝
const cut = (f) => { const l = structuredClone(lived); f(l); return l; };
const cnt = (r, re) => r.out.filter((l) => re.test(l)).length;
const show = (n, r) => L(n, '| 마심', cnt(r, /gulp 개울물/), '먹음', cnt(r, /gulp (구운 )?마/), '양동이 쥠', cnt(r, /grip 양동이/), '뜸', cnt(r, /lay 개울물/), '눕기', cnt(r, /pose lie/), '목', r.worst.t, '배', r.worst.h, r.out.at(-1)?.startsWith('!!') ? r.out.at(-1) : '');
show('그대로', a);
show('양동이는 못 쥔다고 앎(지금 자료 그대로 got 0)', a);
show('무엇도 못 쥔다고 앎', run({ H: 24, lived: cut((l) => { for (const h of l.hands) if (h.in === undefined) h.got = 0; }) }));
show('그릇에 담아 본 적 없음', run({ H: 24, lived: cut((l) => { l.hands = l.hands.filter((h) => h.in === undefined); }) }));
show('물 마셔 본 적 없음', run({ H: 24, lived: cut((l) => { l.body = l.body.filter((b) => !(b.do === 'gulp' && [2, 3, 4].includes(b.b))); }) }));
show('물 마시면 앓음 +60', run({ H: 24, lived: cut((l) => { for (const b of l.body) if (b.do === 'gulp' && [2, 3, 4].includes(b.b)) b.l.push({ what: 'sick', rate: 15, for: 14400 }, { what: 'hurt', rate: 15, for: 14400 }); }) }));
show('누우면 다친다고 앎', run({ H: 24, lived: cut((l) => { for (const b of l.body) if (b.pose === 'lie') b.l.push({ what: 'hurt', rate: 50, for: 7200 }); }) }));
show('몸 줄이 없음(bare 없음)', run({ H: 24, lived: cut((l) => { l.body = l.body.filter((b) => !b.pose); }) }));
show('성미 0', run({ H: 24, nature: { 성미: 0 } })); show('성미 1', run({ H: 24, nature: { 성미: 1 } }));
show('부지런 0', run({ H: 24, nature: { 부지런: 0 } })); show('부지런 1', run({ H: 24, nature: { 부지런: 1 } }));
show('개울이 침대 곁 3.9m', run({ H: 24, brook: [1.9, 3.5], foodAt: [-4, 2] })); show('개울이 침대 곁 4.1m', run({ H: 24, brook: [2.4, 3.9], foodAt: [-4, 2] }));
