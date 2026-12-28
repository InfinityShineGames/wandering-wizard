// 흐르는 물이 어디서 얼마나 힘을 잃고 있고, 거기서 난 소리가 이 자리에 얼마나 들리나. 처음 지도의 물길인지 살면서 튼 도랑인지 넘친 물인지 묻지 않는다
import { fade } from '../../0-kernel/say.js';
import { farther, least } from '../../0-kernel/sound.js';
import { pours, slides } from '../../0-kernel/tremble.js';
const WIDE = 2 /* 가까운 칸은 이 너비로 한데 묶는다(m) */,
  KEEP = 400 /* 붙들어 두는 귀의 수. 넘으면 버리고 다시 센다. 답은 그대로다 */,
  /* 막힌 것 뒤의 여린 소리는 들리는 문턱의 이만큼까지 덜 세어도 된다 */ SLACK = 0.1,
  FAINT = 0.0005; /* 남은 것을 막힘 없이 다 더해도 이만큼이면 그친다. 들리는 문턱의 마흔에 하나 */
// rev 물이 바뀐 판, seen 소리를 막는 것이 바뀐 판
export const make = ({ ground, rev, seen, muffles }) => {
  let was = -1,
    L = [],
    at = '',
    EARS = new Map(); /* 듣는 데 → 들리는 것. 물이나 막는 것이 바뀌면 처음부터 */
  // [{ p, loud }]
  const list = () => {
    if (was === rev()) return L;
    was = rev();
    const M = new Map();
    for (const [c, fell, slid] of ground.rushes()) {
      const [x, z] = ground.midOf(c),
        W = pours(fell) + slides(slid),
        k = Math.floor(x / WIDE) + ' ' + Math.floor(z / WIDE),
        o = M.get(k) ?? { x: 0, y: 0, z: 0, W: 0 };
      M.set(k, { x: o.x + x * W, y: o.y + (ground.low(c) + ground.depth(c)) * W, z: o.z + z * W, W: o.W + W });
    }
    return (L = [...M.values()].map((o) => ({ p: [o.x / o.W, o.y / o.W, o.z / o.W], loud: o.W })));
  };
  // 귀 e 에 들리는 물소리 { loud, p 가장 크게 들리는 데 }. 난 데마다 제 길로 온다. floor 를 못 넘으면 null
  const hears = (e, floor) => {
    const now = rev() + ' ' + seen();
    if (at !== now || EARS.size > KEEP) {
      at = now;
      EARS = new Map();
    }
    const key = e.join() + ' ' + floor;
    if (EARS.has(key)) return EARS.get(key);
    /* 막힌 것이 없을 때 큰 것부터. 남은 것을 다 더해도 안 들릴 만하면 그친다 */ const L = list().map((o) => {
        const d = Math.sqrt((o.p[0] - e[0]) * (o.p[0] - e[0]) + (o.p[1] - e[1]) * (o.p[1] - e[1]) + (o.p[2] - e[2]) * (o.p[2] - e[2]));
        return { p: o.p, d, loud: o.loud, v: fade(o.loud, d) };
      }).sort((a, b) => b.v - a.v || a.p[0] - b.p[0] || a.p[2] - b.p[2]);
    const all = L.reduce((s, o) => s + o.v, 0);
    let left = all,
      loud = 0,
      most = 0,
      p = null;
    for (const o of L) {
      /* 남은 것이 막힘 없이 다 와도 안 들린다 */ if (left < FAINT || loud + left <= floor) break;
      left -= o.v;
      const v = fade(o.loud, farther(o.d, muffles(e, o.p, least(o.loud, o.d, (SLACK * floor * o.v) / all))));
      loud += v;
      if (v > most) [most, p] = [v, o.p];
    }
    const v = loud > floor ? { loud, p } : null;
    EARS.set(key, v);
    return v;
  };
  return { list, hears };
};
