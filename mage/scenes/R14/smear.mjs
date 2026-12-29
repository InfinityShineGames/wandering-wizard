// 검토 84 · 묻는다. node scenes/84/smear.mjs [대야|선사람|비|땀|겉]
import { yard, one, live } from '../../engine/test/yard.js';
import { load } from '../../engine/0-land/load.js';
const r = (v, n = 3) => (typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v);
const on = (w, k) => w.T.all().filter((o) => o.at.smear === k).map((o) => o.kind + ' ' + r(1000 * w.T.kg(o.k), 2) + 'g').join(' ') || '0';
const rest = [[{ act: { do: 'rest' }, for: 99999 }]];
const S = {
  // 짐작: 물이 많을수록 더 묻다가 묽어지면 갑자기 0이 된다(visc 가 서면 건너뛴다)
  대야() {
    for (const [kind, s] of [['흙', {}], ['밀', { fine: 126700 }], ['재', {}], ['뒷거름', {}], ['거름', {}]]) {
      const L = [];
      for (const water of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.7, 1, 1.5, 2.5]) {
        const w = live(yard('sky', { first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind, n: 1, at: { in: 0 }, s }, ...(water ? [{ kind: '물', n: water, at: { in: 0 } }] : [])] }), { plans: {} }), kg = w.kg();
        for (const q of w.all(kind)) if (water) w.own.things.do.turn(q.k, { work: { knead: 4e4 } });
        w.run(130);
        const o = w.all(kind)[0];
        L.push(`${water}:${on(w, w.all('대야')[0].k)}${o ? ' 찬' + r(w.T.soaked(o.k), 2) + (w.T.visc(o.k) !== undefined ? ' 흐름' : '') : ' 없음'}${Math.abs(w.kg() - kg) > 1e-6 ? ' 양틀림' + (w.kg() - kg) : ''}`);
      }
      console.log(kind, L.join(' | '));
    }
  },
  // 젖은 가루 위에 가만히 놓인 것의 겉만 바꾼다
  겉() {
    for (const kind of ['흙', '밀', '뒷거름', '재']) for (const mat of ['돌', '나무', '천', '쇠', '살']) {
      const w = live(yard('sky', { kinds: { 덩이: [{ mat, parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1] }] }, {}] }, first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind, n: 3, at: { in: 0 }, s: { ...(kind === '밀' ? { fine: 126700 } : {}), wet: 0.6 } }, { kind: '덩이', at: { p: [0, 0.12, 0] } }] }), { plans: {} });
      w.run(130);
      console.log(kind, '위의', mat, on(w, w.all('덩이')[0].k));
    }
  },
  // 마른 땅에 선 뒤 비가 온다 ↔ 젖은 땅에 와서 선다
  비() {
    for (const [n, sky, act] of [['비 · 가만히 섬', '비', 0], ['비 · 1m 걸음', '비', 1], ['맑음 · 1m 걸음', undefined, 1]]) for (const what of ['사람', '돌']) {
      const w = live(yard('hill', { kinds: { 돌: [{ mat: '돌', parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1] }] }, {}] }, sky, mm: 10, people: [one(1, [0, 0, 0])], first: [{ kind: '돌', at: { p: [2, 0, 0] } }] }), { plans: { 1: [[{ act: { do: 'rest' }, for: 1800 }, ...(act ? [{ act: { do: 'go', path: [[1, 0, 0]], pace: 0.3 } }] : []), { act: { do: 'rest' }, for: 99999 }]] } });
      w.run(1790); const a = on(w, what === '사람' ? w.k(1) : w.all('돌')[0].k); w.run(60);
      console.log(n, what, '30분 뒤', a, '| 31분 뒤', on(w, what === '사람' ? w.k(1) : w.all('돌')[0].k));
    }
  },
  // 흙이라는 종류가 그 땅에 없으면 땀의 기름이 안 남나
  땀() {
    for (const [n, drop] of [['흙 종류 있음', 0], ['흙 종류 없음', 1], ['흙 이름만 모래로', 2]]) {
      const L = yard('sky', { air: { day: 38, night: 38 }, people: [one(1, [0, 0, 0], { body: { heat: 60 } })] });
      const flip = (o) => { if (!drop) return o; const { 흙, ...x } = o; return drop === 1 ? x : { 모래: 흙, ...x }; };
      L.known = { ...L.known, kinds: flip(L.known.kinds) }; if (L.truth.kinds.흙) L.truth = { ...L.truth, kinds: flip(L.truth.kinds) };
      try { const w = live(L, { plans: { 1: rest } }); const f = () => r(w.bench.from.flesh.now(w.k(1)).A.store, 5), a = f(); w.run(7200); console.log(n, '묻은 것', on(w, w.k(1)), '때 느낌', r(w.bench.from.smears.felt(w.k(1)), 2), '몸의 기름', a, '→', f()); } catch (e) { console.log(n, '멎음', e.message.slice(0, 200)); }
    }
  },
};
for (const n of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(S)) { console.log('\n== ' + n); try { S[n](); } catch (e) { console.log('멎음', e.stack.slice(0, 500)); } }
