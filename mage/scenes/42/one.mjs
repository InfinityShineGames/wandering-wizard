// 앎을 바꾼 짝을 하나씩: node scenes/42/one.mjs <번호>. 앎이 바뀌었는데 「똑같음」이면 박힌 것이다
import { day, eve, show, gulp } from './p.mjs';
/* 옷을 덮고 누우면. 겪은 줄이 있으면 그 줄을 바꾼다 */ export const wrap = (l, rate) => { const r = l.body.find((q) => q.b === 27 && q.over) ?? (l.body.push({ b: 27, over: 1, l: [] }), l.body.at(-1)); r.l = [...r.l.filter((x) => x.what !== 'cold'), { what: 'cold', rate, for: 14400 }]; };
const no = (l) => (l.body = l.body.filter((r) => r.gap === undefined)), stone = { more: [{ kind: '돌', at: { p: [0, 0, 1] } }] }, cloth = { more: [{ kind: '옷', at: { p: [0, 0, 1] } }] },
  P = {
    3: ['구운 마를 먹으면 앓고 다치더라', day, () => {}, (l) => gulp(l, 1).push({ what: 'sick', rate: 22.5, for: 14400 }, { what: 'hurt', rate: 22.5, for: 14400 })],
    4: ['물을 마시면 앓더라', day, () => {}, (l) => [2, 3, 4].forEach((i) => gulp(l, i).push({ what: 'sick', rate: 22.5, for: 14400 }))],
    8: ['침대 위에 누우면 고단함과 졸림이 확 풀리더라', day, () => {}, (l) => l.body.push({ b: 23, under: 1, l: [{ what: 'tired', rate: -40, for: 14400 }, { what: 'sleepy', rate: -40, for: 14400 }] })],
    9: ['돌 곁에 있으면 목마름이 풀리더라', day, () => {}, (l) => l.body.push({ b: 18, gap: 0.6, l: [{ what: 'thirst', rate: -60, for: 3600 }] }), stone],
    10: ['비에 대한 줄을 다 지움', day, () => {}, (l) => { l.body = l.body.filter((r) => r.sky !== '비'); l.things = l.things.filter((r) => r.sky !== '비'); }],
    11: ['누우면 다치더라', day, () => {}, (l) => l.body.forEach((r) => r.pose === 'lie' && r.l.push({ what: 'hurt', rate: 50, for: 7200 }))],
    32: ['때 90, 물 곁에 있으면 때가 빠지더라', day, () => {}, (l) => { for (const i of [2, 3, 4]) l.body.push({ b: i, gap: 0.6, l: [{ what: 'dirt', rate: -60, for: 3600 }] }); }, { body: { dirt: 90 } }],
    25: ['불을 모르는 사람이, 옷을 덮고 누우면 추위가 풀리더라', eve, no, (l) => { no(l); wrap(l, -60); }, cloth],
    26: ['불을 모르는 사람이, 구운 마를 먹으면 추위가 풀리더라', eve, no, (l) => { no(l); gulp(l, 1).push({ what: 'cold', rate: -60, for: 14400 }); }],
    27: ['불을 모르는 사람이, 누우면 추위가 풀리더라', eve, no, (l) => { no(l); l.body.forEach((r) => r.pose === 'lie' && (r.l.find((x) => x.what === 'cold').rate = -60)); }],
    28: ['불은 다치게만 하더라', eve, () => {}, (l) => { l.body.forEach((r) => { if (r.b !== undefined && !r.do) r.l = r.l.filter((x) => x.what === 'hurt'); }); l.body = l.body.filter((r) => r.l.length); }],
    0: ['처음부터 안 추운 사람', (f, o) => eve(f, { cold: o.c }), () => {}, () => {}, { c: 45 }, { c: 0 }],
    22: ['6시간이 아니라 1시간 뒤에 걷어 봤다', eve, () => {}, (l) => l.things.forEach((r) => r.back && (r.back.at = 3600))],
    6: ['양동이 물이 반 시간 뒤 0.91 남더라 / 0.89 남더라', day, (l) => l.hands.forEach((h) => h.in !== undefined && (h.later = 0.91)), (l) => l.hands.forEach((h) => h.in !== undefined && (h.later = 0.89))],
  };
if (process.argv[1].endsWith('one.mjs')) for (const n of process.argv.slice(2)) { const [name, w, a, b, o = {}, o2 = o] = P[n]; console.log(n, name); const t = show('  앞', w(a, o)); show('  뒤', w(b, o2), t); }
