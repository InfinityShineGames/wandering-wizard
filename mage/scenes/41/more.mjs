import { go, lived, make } from './s.mjs';
const mute = (f) => { const c = console.log; console.log = () => {}; const r = f(); console.log = c; return r; };
const cnt = (r, re) => r.out.filter((l) => re.test(l)).length;
const show = (n, r, x = '') => console.log(n, '| 마심', cnt(r, /gulp 개울물/), '먹음', cnt(r, /gulp (구운 )?마/), '쥠', cnt(r, /grip (양동이|그릇)/), '뜸', cnt(r, /lay 개울물/), '눕기', cnt(r, /pose lie/), '목', r.worst.t, '배', r.worst.h, '끝자리', r.w.mind(1).self.p.map((v) => +v.toFixed(1)).join(), x, r.out.at(-1)?.startsWith('!!') ? r.out.at(-1).slice(0, 300) : '');
const run = (o) => mute(() => go(o, 1));
let r = run({ H: 8, vessel: '그릇', body: { hunger: 5, thirst: 60 } });
show('그릇 8시간 (먹을 것 5m 옆)', r, '몸짓 ' + r.out.length);
r = run({ H: 48, foods: 0, raws: 0 }); show('먹을 것 없음 이틀', r, '걸은 횟수 ' + cnt(r, / go /) + ' 산 채 ' + r.w.own.bodies.read.all().map((b) => b.alive));
r = run({ H: 48, brook: null, pail: null }); show('물 없음 이틀', r, '걸은 횟수 ' + cnt(r, / go /) + ' 산 채 ' + r.w.own.bodies.read.all().map((b) => b.alive));
r = run({ H: 48, pit: 1 }); show('갇힘 이틀', r, '놓음 ' + cnt(r, /drop/) + ' 산 채 ' + r.w.own.bodies.read.all().map((b) => b.alive));
// 침대에서 자나
r = run({ H: 24 }); const lies = r.out.filter((l) => /pose lie/.test(l)); console.log('누운 자리', lies.map((l) => l.match(/@([-\d.,]+)/)[1]).join(' / '), '침대 -2,0,0');
// 남은 물 절반: 아침에 길어 두나
for (const h of [6, 9, 12]) { r = run({ H: 72, foods: 12, raws: 0 }); const g = r.out.filter((l) => /grip 양동이|lay 개울물/.test(l)); console.log('사흘 동안 길은 때', g.map((l) => l.slice(0, 9)).join(' ')); break; }
