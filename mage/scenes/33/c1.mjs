// 인사와 안부
import { town } from '../../engine/test/kit.js';
const TWO = { homes: [[-4, -4], [5, 5]] }, bread = (n, p, home) => ({ kind: '빵', n, home, at: { p } }), t0 = Date.now();
const kind = (c) => c.feel !== undefined ? (c.of?.w === 'you' && !c.of.do ? (c.feel > 0 ? '반갑다' : '밉다') : '마음') : c.want?.know ? '묻기:' + (c.want.know.s ?? (c.want.know.nm ? '이름' : c.want.know.yn ? '예' : c.want.know.x ?? '?')) : c.want ? '바람' : c.nm ? '이름' : c.s ? '상태:' + c.s : c.do ? '일' : c.x ? '물건' : '딴것';
const show = (n, L, first, o = {}, hours = 24) => { try { const w = town(L, first, { ...TWO, start: 25200, ...o }); w.run(hours * 3600); const N = {}; for (const s of w.said) { const k = s.by + '→' + s.to + ' ' + kind(s.c); N[k] = (N[k] ?? 0) + 1; }
  // 똑같은 말이 되풀이된 것
  const S = {}; for (const s of w.said) { const k = s.by + '→' + s.to + ' ' + JSON.stringify(s.c); S[k] = (S[k] ?? 0) + 1; }
  const top = Object.entries(S).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => v + '번 ' + k.slice(0, 90));
  console.log('##', n, '말', w.said.length, JSON.stringify(N).slice(0, 700), '\n    되풀이:', top.join(' ; '), ((Date.now() - t0) / 1000).toFixed(1)); return w; } catch (e) { console.log(n, 'ERR', e.stack.split('\n').slice(0, 4).join(' ')); } };
const F = [bread(40, [-4, 0, -4], 0), bread(40, [5, 0, 5], 1)];
const two = (l, x = {}) => [{ home: 0, at: [0, 0, 0], likes: l === null ? undefined : { 1: l }, ...x }, { home: 1, at: [1.5, 0, 0], likes: l === null ? undefined : { 0: l }, ...x }];
show('좋은 둘 이틀', two(50), F, {}, 48);
show('화난 둘 이틀', two(-50), F, {}, 48);
show('그저 그런 둘', two(0), F, {}, 24);
show('낯선 둘', [{ name: '가', home: 0, at: [0, 0, 0] }, { name: '나', from: '먼 데', at: [1.5, 0, 0] }], F, {}, 24);
show('여럿 여섯', Array.from({ length: 6 }, (_, i) => ({ home: i < 3 ? 0 : 1, at: [Math.cos(i) * 1.5, 0, Math.sin(i) * 1.5], likes: Object.fromEntries([0, 1, 2, 3, 4, 5].filter((k) => k !== i).map((k) => [k, 40])) })), F, {}, 12);
show('좋은 둘 말수0', two(50, { nature: { 말수: 0 } }), F, {}, 48);
