// 단단한 것들에서 나오는 값: 길이 막힌 칸과 딛는 높이, 눈길을 막는 것
// 무엇이 옮겨지면 그것이 걸친 칸만 다시 센다. 저장하지 않는다. all() 로 처음부터 다시 세면 같은 답이어야 한다
import { spanAt } from '../../0-kernel/shape.js';
import { put, take } from '../../0-kernel/sight.js';
import { make as gridOf, matters } from '../../0-kernel/grid.js';
// 이보다 작은 것 뒤는 고개만 돌려도 보인다(m). 잠정
export const HIDES = 0.6;
export const make = ({ things, ground, joins, bodies, known }) => {
  const G = gridOf({ path: ground.path, y: ground.y, deep: ground.water }),
    { N, C } = ground.path,
    H = (N * C) / 2,
    BOX = new Map() /* 번호 → 눈길을 막는 상자들 */,
    SEE = new Map(),
    { kinds } = known;
  let seen = -1,
    gseen = -1,
    cseen = -1 /* 땅의 바뀐 칸을 어디까지 셌나 */,
    jseen = -1,
    rev = 0;
  // 몸이 밀면 비키는 것: 위만 매인 천
  const limp = (o) => kinds[o.kind].drapes && !joins.of(o.k).some((j) => (j.a === o.k ? j.pa : j.pb)[1] < 0.4);
  const off = (k, dirty) => {
    G.take(k, dirty);
    if (!BOX.has(k)) return;
    for (const b of BOX.get(k)) take(SEE, b);
    BOX.delete(k);
    rev++;
  };
  const on = (k, dirty) => {
    const o = things.of(k);
    if (!o || !things.still(k) || bodies.of(k) || o.at.hung !== undefined || o.at.twig !== undefined) return;
    const f = things.form(k);
    if (f.flows) return;
    const L = things.boxes(k).map((b) => ({ ...b, k }));
    if (!limp(o)) G.put(k, L, !matters(f), dirty);
    if (f.wide > HIDES) {
      for (const b of L) put(SEE, b);
      BOX.set(k, L);
      rev++;
    }
  };
  let rest = () => [0, 0];
  const all = () => {
    G.clear();
    BOX.clear();
    SEE.clear();
    const d = new Set();
    for (const o of things.all()) on(o.k, d);
    G.all();
    seen = things.end();
    [gseen, jseen] = rest();
    cseen = ground.end?.() ?? 0;
    rev++;
  };
  // 땅이 파이거나 물이 건널 수 있는 깊이를 넘나든 칸들. 그 둘레의 길 칸만 다시 센다
  const wet = (cells, d) => {
    const R = ground.C /* 높이는 이웃 칸까지 이어 센다 */;
    for (const c of new Set(cells)) {
      const [x, z] = ground.midOf(c);
      for (let j = Math.max(0, Math.floor((z - R + H) / C)); j <= Math.min(N - 1, Math.floor((z + R + H) / C)); j++) for (let i = Math.max(0, Math.floor((x - R + H) / C)); i <= Math.min(N - 1, Math.floor((x + R + H) / C)); i++) d.add(j * N + i);
    }
  };
  const fresh = () => {
    const s = seen < 0 ? null : things.since(seen),
      w = ground.since ? ground.since(cseen) : { cells: [], to: 0 },
      [g, j] = rest();
    /* 천을 맨 데가 바뀌면 처음부터 */ if (!s || !w || jseen !== j) return all();
    if (!s.ks.length && !w.cells.length) return;
    const d = new Set();
    for (const k of new Set(s.ks)) {
      off(k, d);
      on(k, d);
    }
    wet(w.cells, d);
    G.count(d);
    /* 땅의 높이가 달라지면 보이는 바닥도 달라진다 */ if (gseen !== g) rev++;
    gseen = g;
    cseen = w.to;
    seen = s.to;
  };
  return {
    // 땅의 높이와 이어짐의 판을 묻는 함수를 건네받는다 () → [땅, 이음]
    watch: (f) => (rest = f),
    all,
    walls: () => (fresh(), G.map),
    blocks: () => (fresh(), SEE),
    // 눈길을 막는 것이 바뀐 판. 작은 것이 옮겨진 것으로는 오르지 않는다
    rev: () => (fresh(), rev),
    // 이 점을 지나는 면들. 높은 것부터 [{ y, k, slight }]. 땅은 k 0. slight 는 발 밑에 깔려도 딛고 선 것이 아닌 작은 것
    floors: (x, z, but) => {
      fresh();
      const i = Math.floor((x + H) / C),
        j = Math.floor((z + H) / C),
        g = ground.y(x, z),
        T = g === null ? [] : [{ y: g, k: 0 }];
      for (const k of new Set(G.at(j * N + i).map((o) => o.k)))
        if (k !== but)
          for (const b of things.boxes(k)) {
            const s = spanAt(b, x, z);
            if (s) T.push({ y: s[1], k, lo: s[0], ...(matters(things.form(k)) ? {} : { slight: 1 }) });
          }
      return T.sort((a, b) => b.y - a.y || a.k - b.k);
    },
  };
};
