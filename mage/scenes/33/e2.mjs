// 받지 않은 빵이 어디로 가나, 준때가 적혔는데 정말 받았나
import { town, rest, go as walk, grip } from '../../engine/test/kit.js';
const TWO = { homes: [[-4, -4], [5, 5]] }, bread = (n) => ({ kind: '빵', n, home: 0, at: { p: [-4, 0, -4] } });
const once = (F) => (m, v) => { if (F[m.me] && !m.__d) { m.__d = 1; F[m.me](m, v); } };
const w = town([{ home: 0, at: [-4, 0, -2.5], nature: { 인정: 0.9 }, likes: { 1: 70 } }, { home: 1, at: [2, 0, 2], body: { hunger: 90 }, likes: { 0: 60 } }], [bread(12), { kind: '함', at: { p: [2.4, 0, 2] } }], { ...TWO, start: 36000, watch: once({ 0: (m, v) => { m.said[1] = { s: 'hunger', t: v.t }; m.spot[1] = [[2, 0, 2], v.t]; } }), force: { 1: [[grip([2.4, 0, 2], '함'), rest(1400)]] } });
w.run(1500);
console.log('빵', JSON.stringify(w.T.all().filter((o) => o.kind === '빵').map((o) => [o.n, w.T.at(o.k, w.own.time.read.now()).p.map((v) => +v.toFixed(2)), Object.keys(o.at), o.at.on !== undefined ? w.T.of(o.at.on)?.kind : null])), '0이 한 일', w.log[0].flatMap((v) => v.did ?? []).map((d) => (d.how ?? d.do) + (d.no ? '못함' : '') + (d.act.to?.hand ? '(손)' : d.act.to?.p ? '(바닥)' : d.act.to?.in ? '(그릇)' : '')).join(' '), '| 준때', JSON.stringify(w.mind(0).goods.gave), '| 말', w.said.map((s) => s.t - 36000 + ':' + s.by + JSON.stringify(s.c)).slice(0, 8).join(' '));
