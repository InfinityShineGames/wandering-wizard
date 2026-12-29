// 보는 쪽: 등 뒤의 것을 잊거나 없어졌다고 적나. 누워서 · 물에 떠서 · 업혀서 · 돌아서며
import { man, pose, rest } from '../../engine/test/kit.js';
import { home } from '../../engine/test/home.js';
import { ground } from '../../engine/test/kit4.js';
import { K } from '../tmp/kit.mjs';
const kinds = Object.fromEntries(['돌', '침대', '마', '개울물'].map((k) => [k, structuredClone(K.kinds[k])])), R = (n) => ({ act: { do: 'rest' }, for: n }), P = (p, at) => ({ act: { do: 'pose', pose: p, ...(at ? { at } : {}) } });
const eight = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ kind: '돌', at: { p: [3 * Math.sin((i * Math.PI) / 4), 0, 3 * Math.cos((i * Math.PI) / 4)] } }));
const go = (name, { acts, more = [], g, at, first = [], mid, min = 6, init, body }) => {
  try {
    const w = home([man(1, [0, 0, 0], { ...(at ? { at } : {}), body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, ...body } }), ...more], [...eight, ...first], { ground: g ?? ground(), force: { 1: acts, 2: [[R(9999)]] }, more: { kinds } });
    init?.(w); const L = [];
    for (let i = 0; i < min * 6; i++) { w.run(10); const m = w.mind(1), f = m.folk[2], S = m.on.slice(0, 8), G = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => m.gone[i]); L.push(`${S.filter((o) => o === 1).length}${G.length ? '(없다 ' + G.length + ')' : ''}${more.length ? (f ? (f.gone ? '×' : '○') : '?') : ''}`); }
    console.log(name, '| 아는 돌:', L.join(' '), '|', w.pose(1), w.did(1).slice(0, 6).map((d) => (d.how ?? d.do) + (d.no ? '!' : '')).join(' '));
  } catch (e) { console.log(name, '!!', e.stack.split('\n').slice(0, 4).join(' / ').slice(0, 500)); }
};
const far = [[{ act: { do: 'go', path: [[0, 0, 1.5]], pace: 0.3 } }, { act: { do: 'go', path: [[0, 0, -1.5]], pace: 0.3 } }, { act: { do: 'go', path: [[1.5, 0, 0]], pace: 0.3 } }, { act: { do: 'go', path: [[-1.5, 0, 0]], pace: 0.3 } }, R(9999)]];
go('서서', { acts: [[R(9999)]] });
go('돌아다님', { acts: far });
go('누움', { acts: [[P('lie', [0, 0, 0]), R(9999)]] });
go('물에 뜸', { acts: [[R(9999)]], g: ground((x, z) => (Math.hypot(x, z) < 2 ? -200 : 0), (x, z) => (Math.hypot(x, z) < 2 ? 195 : 0)), at: { pose: 'crawl' }, min: 2 });
go('등 뒤에 선 이', { acts: [[R(9999)]], more: [man(2, [0, 0, -2], { dir: [0, 1] })], min: 10 });
go('등 뒤에 선 이 · 걸으며', { acts: far, more: [man(2, [0, 0, -4], { dir: [0, 1] })] });
go('업힘', { acts: [[R(9999)]], more: [man(2, [1, 0, 0])], init: (w) => { const T = w.own.things; T.do.move(w.k(1), 1, T.read.of(w.k(1)).at, { back: w.k(2) }); } });
go('치운 뒤 가만히(뒤의 셋을 치움)', { acts: [[R(9999)]], min: 6, init: (w) => { w.run(30); const T = w.own.things; for (const o of T.read.all().filter((o) => o.kind === '돌' && o.at.p[2] < -1)) T.do.move(o.k, 1, o.at, { p: [6, 0, o.at.p[0]] }); } });
