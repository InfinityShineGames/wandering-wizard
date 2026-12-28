// 42의 짝을 가릴 수 있는 장면으로: 밤에 가만히 있으면 추워진다고 아는 사람(서기 · 앉기 · 눕기 모두 한 시간에 +12)
import { day, eve, show, gulp } from './p.mjs';
const chill = (l) => l.body.forEach((r) => { if (r.pose) { const x = r.l.find((q) => q.what === 'cold'); if (x) x.rate = 12; else r.l.push({ what: 'cold', rate: 12, for: 7200 }); } });
const b = show('추워지는 줄 아는 사람', eve(chill));
const T = (n, f, o) => { try { show(n, eve((l) => { chill(l); f(l); }, o), b); } catch (e) { console.log(n, '터짐', e.message.slice(0, 200)); } };
T('28 불은 다치게만 하더라', (l) => { l.body.forEach((r) => { if (r.b !== undefined && !r.do) r.l = r.l.filter((x) => x.what === 'hurt'); }); l.body = l.body.filter((r) => r.l.length); });
T('0 처음부터 안 추운 사람', () => {}, { cold: 0 });
T('22 1시간 뒤에 걷어 봤다', (l) => l.things.forEach((r) => r.back && (r.back.at = 3600)));
T('21 덮으면 오래가더라를 지움', (l) => l.things.forEach((r) => delete r.back));
T('25 옷을 덮고 누우면 확 풀리더라', (l) => l.body.push({ b: 27, over: 1, l: [{ what: 'cold', rate: -80, for: 14400 }] }), { more: [{ kind: '옷', at: { p: [0, 0, 1] } }] });
T('25짝 옷만 둠', () => {}, { more: [{ kind: '옷', at: { p: [0, 0, 1] } }] });
// 27: 배부르고 안 졸린 사람이 추울 때, 누우면 풀리더라
const o = { h: 9, H: 3, body: { cold: 45, tired: 0, sleepy: 0, hunger: 0, thirst: 0 } }, c = show('27앞 배부르고 안 졸리고 추운 낮', day(() => {}, o));
show('27뒤 누우면 추위가 풀리더라', day((l) => l.body.forEach((r) => { if (r.pose === 'lie') { const x = r.l.find((q) => q.what === 'cold'); if (x) x.rate = -60; else r.l.push({ what: 'cold', rate: -60, for: 7200 }); } }), o), c);
