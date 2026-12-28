// 저녁의 짝을 가릴 수 있게: 「불붙은 것을 삼키면 따뜻하더라」는 잘못 겪은 줄을 뺀 사람. node scenes/42/fire.mjs [번호 …]
import { eve, show } from './p.mjs';
const ok = (l) => (l.body = l.body.filter((r) => !(r.do === 'gulp' && [10, 11, 14].includes(r.b)))),
  chill = (l) => l.body.forEach((r) => { if (r.pose) { const x = r.l.find((q) => q.what === 'cold'); if (x) x.rate = 6; } }),
  no = (l) => (l.body = l.body.filter((r) => r.gap === undefined)), cloth = { more: [{ kind: '옷', at: { p: [0, 0, 1] } }] },
  only = process.argv.slice(2), T = (n, f, o, b, g = () => {}) => { if (only.length && !only.includes(n.split(' ')[0]) && b) return b; try { return show(n, eve((l) => { ok(l); g(l); f(l); }, o), b); } catch (e) { console.log(n, '터짐', e.message.slice(0, 200)); } };
for (const [w, g] of [['지금 앎', () => {}], ['가만있으면 추워지는 줄 아는 사람', chill]]) {
  const b = T(w, () => {}, {}, null, g);
  T('28 불은 다치게만 하더라', (l) => { l.body.forEach((r) => { if (r.b !== undefined && !r.do) r.l = r.l.filter((x) => x.what === 'hurt'); }); l.body = l.body.filter((r) => r.l.length); }, {}, b, g);
  T('0 처음부터 안 추운 사람', () => {}, { cold: 0 }, b, g);
  T('22 1시간 뒤에 걷어 봤다', (l) => l.things.forEach((r) => r.back && (r.back.at = 3600)), {}, b, g);
  T('21 덮으면 오래가더라를 지움', (l) => l.things.forEach((r) => delete r.back), {}, b, g);
  const c = T('25앞 불을 모르고 옷이 있음', no, cloth, null, g);
  T('25 불을 모르고, 옷을 덮고 누우면 풀리더라', (l) => { no(l); l.body.push({ b: 27, over: 1, l: [{ what: 'cold', rate: -60, for: 14400 }] }); }, cloth, c, g);
}
