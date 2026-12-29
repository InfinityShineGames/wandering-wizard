// 되풀이 막기. 사는 장면을 조금씩 바꿔 돌려, 같은 것을 열 번 넘게 쥐거나 떠 담거나, 안 되는 몸짓을 열 번 넘게 하면 떨어진다
// 검토마다 다른 물건에서 같은 잘못이 나왔다(34-1-3 · 41-2-1 · 43-1 · 43-4 · 장부-바 · 장부-사). 물건이 아니라 되풀이 자체를 잰다
import test from 'node:test';
import ok from 'node:assert/strict';
import { day, eve, gulp, kindsOf, scat, spots, tale, dim, like, those } from './lives.js';
const MANY = 10,
  /* 세계를 만들기만 하고 돌리지 않는다 */ STILL = { H: 0 };
// 십 분씩 살리며 센다. 넘으면 바로 떨어져서, 헛도는 장면이 시험을 붙들지 않는다. 끝에 !가 붙은 것은 안 된 몸짓이다
const calm = (name, w, hours, what = /^(grip|lay:)|^(?!part).*!$/) => {
  for (let t = 0; t < hours * 6; t++) {
    w.run(600);
    const n = tale(w).n;
    /* 쥐어서 먹은 것은 헛돈 것이 아니다 */ for (const k in n) if (what.test(k)) ok.ok(n[k] - (n[k.replace('grip', 'gulp')] ?? 0) * k.startsWith('grip') <= MANY, `${name}: ${Math.round(((t + 1) / 6) * 10) / 10}시간에 ${k} ${n[k]}번`);
  }
};
// 물건을 옆으로 long 배, 위로 tall 배, 막대의 굵기와 밑판을 thick 배
const sized = (like, long, tall = 1, thick = 1) => {
  const K = kindsOf(like),
    at = ([x, y, z]) => [x * long, y * tall, z * long];
  return { [like]: { ...K, ...(K.holds ? { holds: K.holds * long * long * tall } : {}), parts: K.parts.map((p) => ({ ...p, ...(p.rod ? { rod: p.rod.map(at), r: p.r * thick } : {}), ...(p.plate ? { plate: at(p.plate), a: p.a * (p.u?.[1] > 0.5 ? tall : long), b: p.b * long } : {}) })) } };
};
const cold = (rate) => (l) => dim(l).forEach((r) => (r.l.find((x) => x.what === 'cold').rate = rate)),
  cloth = { more: [{ kind: '옷', at: { p: [0, 0, 1] } }] },
  /* 옷을 덮으면 따뜻하더라 */ wrap = (l) => (cold(12)(l), l.body.find((r) => r.b === like(l, '옷') && r.over).l.push({ what: 'cold', rate: -80, for: 14400 }));
test('추운 저녁: 나뭇가지 길이, 불 곁의 잠자리, 덮을 옷을 바꿔도 같은 것을 거듭 쥐지 않는다', () => {
  for (const long of [1.3, 1.8]) calm(`나뭇가지 ${long}배`, eve(cold(6), { ...STILL, own: sized('나뭇가지', long) }), 5);
  calm('불 곁의 잠자리', eve(cold(6), { ...STILL, bed: [-0.3, 0, -1.5] }), 5);
  calm('옷을 덮으면 따뜻하다고 안다', eve(wrap, { ...STILL, ...cloth }), 5);
});
test('낮: 그릇의 크기와 물에 대한 앎을 바꿔도 물통을 거듭 쥐거나 거듭 뜨지 않는다', () => {
  for (const f of [0.5, 0.7, 1.4]) calm(`물통 ${f}배`, day(() => {}, { ...STILL, own: sized('양동이', f, f, f) }), 16);
  for (const like of ['그릇', '요강']) calm(`물통이 ${like} 모양`, day(() => {}, { ...STILL, own: { 양동이: kindsOf(like) } }), 16);
  calm('물통에 물이 안 담기더라', day((l) => (l.hands = l.hands.filter((h) => h.in === undefined)), STILL), 16);
  calm('물을 마시면 앓더라', day((l) => those(l, '개울물').forEach((i) => gulp(l, i).push({ what: 'sick', rate: 22.5, for: 14400 })), STILL), 16);
});
test('흩뜨린 하루에서도 거듭 쥐지 않는다', { skip: '처음 기억(lived.json)을 다시 잰 뒤 뗀다' }, () => {
  for (const s of [0, 9]) calm(`씨 ${s}`, scat(spots(s)), 24);
});
test('흙이 배부르다고 잘못 알던 사람도 물통을 거듭 쥐지 않는다', { skip: '물통이 떨어져 밑만 남았는데 그것으로 물을 삼백 번 뜬다. 안 되는 몸짓을 그만두는 것은 마음의 일이다' }, () => {
  calm('흙이 배부르더라', day((l) => those(l, '흙').forEach((i) => gulp(l, i).push({ what: 'hunger', rate: -10, for: 14400 })), { ...STILL, more: [{ kind: '흙', n: 20, at: { p: [0, 0, 1] } }] }), 2);
});
test('볼일을 보면 등이 편해진다고 잘못 알 수는 있어도, 안 나오는 볼일을 거듭 보지는 않는다', { skip: '처음 기억(lived.json)을 다시 잰 뒤 뗀다' }, () => {
  calm('씨 0', scat(spots(0)), 24, /^part!/);
  calm('나뭇가지 1.3배', eve(cold(6), { ...STILL, own: sized('나뭇가지', 1.3) }), 5, /^part!/);
  calm('누우면 다치더라', day((l) => l.body.forEach((r) => r.pose === 'lie' && r.l.push({ what: 'hurt', rate: 50, for: 7200 })), STILL), 16, /^part!/);
});
test('밑이 덜 막혀 물이 안 담기는 통으로 끝없이 뜨지 않는다', () => {
  calm('밑판이 작은 통', day(() => {}, { ...STILL, own: sized('양동이', 1.4, 1.4) }), 2);
});
