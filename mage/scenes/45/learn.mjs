// 겪어도 배울 수 없는 것이 있나: 불 곁의 줄을 모르는 사람을 불 곁에 두고, 데고 앓는 것도 겪게 한다. node scenes/45/learn.mjs
import { yard, line, g, know, RAW, L } from './kit.mjs';
import { eve, tale } from '../../engine/test/lives.js';
import { name } from './kit.mjs';
const no = (l) => (l.body = l.body.filter((r) => r.gap === undefined));
const see = (w) => Object.fromEntries(Object.entries(w.mind(1).know).map(([q, e]) => [name(q), e]));
const hot = { more: [{ kind: '나뭇가지', at: { p: [0.6, 0, 0.3] } }] };
for (const [k, f] of Object.entries({ '불 곁의 줄을 앎': () => {}, '불 곁의 줄을 모름': no })) { const w = eve(f, { cold: 60, H: 3, more: [{ kind: '옷', at: { p: [0, 0, 1] } }] }), m = w.mind(1); console.log(k, '|', JSON.stringify(m.self.g), 'wounds', JSON.stringify(m.self.wounds), '\n  ', JSON.stringify(tale(w).n), '\n  ', JSON.stringify(see(w))); }
// 직접: 가지고 있는 느낌의 이름과 앓음 · 다침
{ const w = eve(() => {}, { H: 0.1 }); console.log('덕을 돌리는 느낌:', Object.keys(w.mind(1).self.g).join(' '), '| 앓음', w.mind(1).self.sick, '다침', JSON.stringify(w.mind(1).self.wounds)); }
