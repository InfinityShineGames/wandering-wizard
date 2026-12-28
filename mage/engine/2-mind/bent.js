// 성격. 값을 매기는 식의 손잡이마다 하나씩이고, 하나는 수 하나만 옮긴다(docs/NATURE.md). 무엇을 할지는 여기에 없다
// 타고난 것(m.inborn)은 그대로 있고, 지금의 성격(m.nature)은 겪은 것이 그것을 옮긴 것이다. 물려주는 것은 몸에 있는 타고난 것뿐이다
// 옮기는 법은 하나다: 손잡이가 매긴 값과 정말 온 것이 다르면 정말 온 쪽으로 간다. 무엇을 겪으면 어디로 간다는 목록이 없다
import { brim, edge } from './worth.js';
import { unsure } from './credit.js';
const /* 저마다의 가운데. 자료에 안 적힌 칸은 이것이다 */ EVEN = { 부지런: 0.5, 의지: 0.5, 성미: 0.5, 겁: 0.5, 창의력: 0.5, 응용력: 0.5, 고집: 0.5, 끌림: 0.5, 인정: 0.5, 정직: 0.5, 말수: 0.5, /* 옛 갈래만 읽는다 */ 믿음: 0.5 },
  /* 하루 내내 25만큼 못 견디는 넓이. 여느 하루를 사는 값(docs/PEOPLE.md 의 2,238)과 같다. 겪은 것의 크기를 이것으로 잰다 */ DAY = 2250,
  /* 타고난 데서 벗어나는 끝(veiled-realms 의 ±25) */ FAR = 0.25,
  /* 이만큼(날)의 값을 걸고 겪어야 끝의 반까지 간다. 하루에 옮겨지는 끝이 veiled-realms 의 ±2가 되게 골랐다 */ HALF = 12;
const cent = (v) => Math.round(v * 100) / 100,
  fine = (v) => Math.round(v * 1e4) / 1e4;
export const even = (nature) => ({ ...EVEN, ...nature });
export const born = (m) => {
  m.inborn = { ...m.nature };
  /* 여태 겪은 것 { 손잡이: [위로, 아래로] } · 오늘 겪은 것 · 아직 값을 안 매긴 것 · 앎마다 지난번에 고친 쪽 */ m.bent = {};
  m.today = {};
  m.marks = [];
  m.leans = {};
};
// real 정말 온 것, priced 그 손잡이가 매긴 값. 둘 다 못 견디는 넓이다. side 손잡이를 올리면 매기는 값이 느는 쪽이면 1, 주는 쪽이면 -1
export const tell = (m, what, real, priced, side = 1) => {
  const v = ((real - priced) * side) / DAY,
    [up, down] = m.today[what] ?? [0, 0];
  if (v > 1e-4 || v < -1e-4) m.today = { ...m.today, [what]: v > 0 ? [up + v, down] : [up, down - v] };
};
// 하룻밤 자고 나면 그날 겪은 것이 배어든다. 하루는 아무리 커도 하루치다. 고집이 셀수록 덜 옮겨진다
export const sleep = (m) => {
  const L = Object.entries(m.today),
    stiff = HALF / (1.3 - 0.6 * m.nature.고집);
  if (!L.length) return 0;
  m.bent = { ...m.bent };
  m.nature = { ...m.nature };
  for (const [what, [up, down]] of L) {
    const [a, b] = m.bent[what] ?? [0, 0],
      s = 1 + up + down,
      y = fine(a + up / s),
      n = fine(b + down / s);
    m.bent[what] = [y, n];
    m.nature[what] = fine(Math.max(0, Math.min(1, m.inborn[what] + (FAR * (y - n)) / (y + n + stiff))));
  }
  m.today = {};
  return 1;
};
// 돌아볼 때마다 내다본 것과 정말 온 것을 적어 둔다. 값은 다음에 고를 때 매긴다(weigh)
// L 마음에 남아 있던 것들(credit 의 cues), know · way credit 이 돌려준 것, g0 → g1 그 사이의 느낌, sec 지난 초, how credit 에 준 것
export const heed = (m, L, { know, way }, g0, g1, sec, how) => {
  const o = { min: sec / 60, g: {} };
  for (const g in g1) {
    const raw = way[g] ?? g1[g],
      off = g1[g] - raw;
    if (off >= 1 || off <= -1 || Math.max(edge(g0[g] ?? 0), edge(g1[g])) > 1e-3) o.g[g] = [g0[g] ?? 0, raw, g1[g]].map(cent);
  }
  /* 어떨지 몰라서 해 본 것과, 그것이 얼마나 달라지게 할지 모르던 폭 */ const c = L.find((q) => q.key === m.doing?.key?.try && q.x > 0);
  if (c) o.try = Object.fromEntries(Object.keys(g1).map((g) => [g, cent(1.732 * unsure(c, g, how) * Math.min(1, c.x))]));
  /* 고쳐 안 것마다 [느낌, 얼마나, 지난번에도 같은 쪽이었나, 닮은 것에 비춰 알던 것이면 더 닮은 쪽이었나] */ o.fix = know.flatMap(([key, g, v]) => {
    const c = L.find((q) => q.key === key),
      was = c.b?.[g] ?? 0,
      d = (v - was) * c.x,
      last = m.leans[key]?.[g] ?? 0,
      kin = c.like < 1 && Math.abs(was * c.x) >= 1 ? (d > 0 === was > 0 ? 1 : -1) : 0;
    if (d < 1 && d > -1) return [];
    m.leans = { ...m.leans, [key]: { ...m.leans[key], [g]: d > 0 ? 1 : -1 } };
    return last || kin ? [[g, cent(d), last * (d > 0 ? 1 : -1), kin]] : [];
  });
  if (Object.keys(o.g).length || o.try) m.marks = [...m.marks, o];
};
// 겪은 것에 값을 매긴다. 손잡이마다 제가 매긴 값과 정말 온 것을 견준다
// owe(g, x) 느낌 g 가 x 인 채로 남으면 앞으로 드는 것, brink(g) 끝까지 가 있으면 분마다 더 든다고 믿는 것, G 지금의 몸, w 견디는 힘
export const weigh = (m, { owe, brink, G, w }) => {
  const cap = (v) => Math.max(0, Math.min(100, v)),
    more = (g, a, b) => owe(g, cap(b)) - owe(g, cap(a));
  for (const o of m.marks) {
    let bad = 0,
      good = 0,
      ill = 0,
      fear = 0;
    for (const [g, [was, raw, now]] of Object.entries(o.g)) {
      const v = more(g, raw, now);
      if (v > 0) bad += v;
      else good -= v;
      if (m.self.g[g] === undefined) ill += Math.max(0, more(g, was, now));
      else if (o.min > 0) fear += brink(g) * brim(was, (now - was) / o.min, o.min, w);
    }
    if (o.try) {
      /* 해 보기 앞에 매긴 값: 여섯에 하나는 훨씬 나쁘고 여섯에 하나는 훨씬 낫다 */ let dread = 0,
        hope = 0;
      for (const [g, d] of Object.entries(o.try)) {
        const at = o.g[g]?.[1] ?? G[g] ?? 0;
        dread += more(g, at, at + d) / 6;
        hope += more(g, at - d, at) / 6;
      }
      tell(m, '겁', bad, 2 * m.nature.겁 * dread);
      tell(m, '창의력', good, 2 * m.nature.창의력 * hope);
    } /* 뜻밖의 일에는 값을 매긴 적이 없다. 나쁜 쪽이 많았나 좋은 쪽이 많았나 */ else tell(m, '겁', bad, good);
    /* 이러다 탈이 나겠다고 매긴 값과 정말 난 탈. 딴 까닭으로 앓은 것까지 탓하지 않게 매긴 값의 갑절까지만 본다 */ tell(m, '의지', Math.min(ill, 2 * fear), fear, -1);
    for (const [g, d, again, kin] of o.fix) {
      const at = o.g[g]?.[1] ?? G[g] ?? 0,
        v = Math.abs(more(g, at, at + d));
      /* 저절로 그랬으려니 하고 덜 고친 것이 또 그랬나 · 닮은 만큼만 그럴 줄 알았는데 더 그랬나 */ tell(m, '고집', again * v, 0, -1);
      tell(m, '응용력', kin * v, 0);
    }
  }
  m.marks = [];
};
