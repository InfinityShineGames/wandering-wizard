// 성격. 값을 매기는 식의 손잡이마다 하나씩이고, 하나는 수 하나만 옮긴다(docs/NATURE.md). 무엇을 할지는 여기에 없다
// 타고난 것(m.inborn)은 그대로 있고, 지금의 성격(m.nature)은 겪은 것이 그것을 옮긴 것이다. 물려주는 것은 몸에 있는 타고난 것뿐이다
// 옮기는 법은 하나다: 손잡이가 매긴 값과 정말 온 것이 다르면 정말 온 쪽으로 간다. 무엇을 겪으면 어디로 간다는 목록이 없다
import { edge } from './worth.js';
import { unsure } from './credit.js';
const /* 저마다의 가운데. 자료에 안 적힌 칸은 이것이다 */ EVEN = { 부지런: 0.5, 의지: 0.5, 성미: 0.5, 겁: 0.5, 창의력: 0.5, 응용력: 0.5, 고집: 0.5, 끌림: 0.5, 인정: 0.5, 정직: 0.5, 말수: 0.5, /* 옛 갈래만 읽는다 */ 믿음: 0.5 },
  /* 하루 내내 25만큼 못 견디는 넓이. 여느 하루를 사는 값(docs/PEOPLE.md 의 2,238)과 같다. 겪은 것의 크기를 이것으로 잰다 */ DAY = 2250,
  /* 타고난 데서 벗어나는 끝(veiled-realms 의 ±25) */ FAR = 0.25,
  /* 이만큼(날)의 값을 걸고 겪어야 끝의 반까지 간다. 하루에 옮겨지는 끝이 veiled-realms 의 ±2가 되게 골랐다 */ HALF = 12,
  SUN = 86400;
const cent = (v) => Math.round(v * 100) / 100,
  fine = (v) => Math.round(v * 1e4) / 1e4;
/* 앎의 열쇠가 어느 물건에 대한 것인가. 하늘과 제 몸이면 없다 */ const of = (key) => (([k, a]) => ('enuo'.includes(k) ? a : undefined))((key.startsWith('l ') ? key.slice(2) : key).split(' '));
export const even = (nature) => ({ ...EVEN, ...nature });
export const born = (m) => {
  m.inborn = { ...m.nature };
  /* 지난 날들에 겪은 것 { 손잡이: [위로, 아래로] } · 이 하루에 겪은 것 { 손잡이: [위로, 아래로, 하루가 시작된 때] } · 아직 값을 안 매긴 것 · 해 보는 중인 것 · 앎마다 지난번에 고친 쪽 */ m.bent = {};
  m.today = {};
  m.marks = [];
  m.trials = {};
  m.leans = {};
};
/* 하루에 겪은 것 [위로, 아래로]. 하루는 아무리 커도 하루치다 */ const day = ([up, down]) => [up / (1 + up + down), down / (1 + up + down)];
// real 정말 온 것, priced 그 손잡이가 매긴 값. 둘 다 못 견디는 넓이다. side 손잡이를 올리면 매기는 값이 느는 쪽이면 1, 주는 쪽이면 -1
// 하루는 처음 겪은 때부터 스물네 시간이다. 그사이 몇 번을 자고 깼는지와 상관없다
export const tell = (m, what, real, priced, side = 1) => {
  const v = ((real - priced) * side) / DAY,
    t = m.t ?? 0;
  if (v <= 1e-4 && v >= -1e-4) return;
  let [up, down, from] = m.today[what] ?? [0, 0, t];
  if (t - from >= SUN) {
    const [a, b] = m.bent[what] ?? [0, 0],
      [y, n] = day([up, down]);
    m.bent = { ...m.bent, [what]: [a + y, b + n] };
    [up, down, from] = [0, 0, t];
  }
  m.today = { ...m.today, [what]: v > 0 ? [up + v, down, from] : [up, down - v, from] };
};
// 자고 나면 여태 겪은 것이 배어든다. 타고난 고집이 셀수록 덜 옮겨진다. 달라졌으면 1
export const sleep = (m) => {
  const stiff = HALF / (1.3 - 0.6 * m.inborn.고집),
    was = m.nature,
    now = { ...was };
  for (const what of new Set([...Object.keys(m.bent), ...Object.keys(m.today)])) {
    const [a, b] = m.bent[what] ?? [0, 0],
      [y, n] = day(m.today[what] ?? [0, 0]),
      up = a + y,
      down = b + n;
    now[what] = fine(Math.max(0, Math.min(1, m.inborn[what] + (FAR * (up - down)) / (up + down + stiff))));
  }
  if (Object.keys(now).every((k) => now[k] === was[k])) return 0;
  m.nature = now;
  return 1;
};
// 돌아볼 때마다 내다본 것과 정말 온 것을 적어 둔다. 값은 다음에 고를 때 매긴다(weigh)
// L 마음에 남아 있던 것들(credit 의 cues), know · way credit 이 돌려준 것, g0 → g1 그 사이의 느낌, sec 지난 초, how credit 에 준 것
export const heed = (m, L, { know, way }, g0, g1, sec, how) => {
  const t = m.doing?.key?.try,
    c = !t || m.trials[of(t)] ? null : L.find((q) => q.key === t && q.x > 0),
    T = { ...m.trials },
    now = new Map(know.map(([key, g, v]) => [key + '|' + g, v]));
  /* 어떨지 몰라서 해 본 것: 그때의 몸, 얼마나 달라지게 할지 모르던 폭 */ if (c) T[of(t)] = { t, was: g1, wide: Object.fromEntries(Object.keys(g1).map((g) => [g, cent(1.732 * unsure(c, g, how) * Math.min(1, c.x))])), old: {}, thought: {}, did: {} };
  /* 그것이 한 일이라고 지금 여기는 만큼(did)과, 해 보기 앞에 알던 대로라면 했을 만큼(thought) */ for (const q of L) {
    const o = T[of(q.key)];
    if (!o) continue;
    const old = o.old[q.key] ?? q.b ?? {};
    T[of(q.key)] = { ...o, old: { ...o.old, [q.key]: old }, thought: { ...o.thought }, did: { ...o.did } };
    for (const g in g1) {
      const a = old[g] ?? 0,
        b = now.get(q.key + '|' + g) ?? q.b?.[g] ?? 0;
      if (a) T[of(q.key)].thought[g] = cent((o.thought[g] ?? 0) + a * q.x);
      if (b) T[of(q.key)].did[g] = cent((o.did[g] ?? 0) + b * q.x);
    }
  }
  /* 고쳐 안 것마다 [느낌, 어디서, 얼마나, 지난번에도 같은 쪽이었나, 닮은 것에 비춰 알던 것이면 더 닮은 쪽이었나] */ const fix = know.flatMap(([key, g, v]) => {
    const q = L.find((o) => o.key === key),
      was = q.b?.[g] ?? 0,
      d = (v - was) * q.x,
      last = m.leans[key]?.[g] ?? 0,
      kin = q.like < 1 && Math.abs(was * q.x) >= 1 ? (d > 0 === was > 0 ? 1 : -1) : 0;
    if (d < 1 && d > -1) return [];
    m.leans = { ...m.leans, [key]: { ...m.leans[key], [g]: d > 0 ? 1 : -1 } };
    return last || kin ? [[g, cent(way[g]), cent(d), last * (d > 0 ? 1 : -1), kin]] : [];
  });
  m.trials = T;
  /* 끝이 가깝던 느낌과, 앓고 다친 것 */ const end = Object.keys(g1).filter((g) => g in m.self.g && Math.max(edge(g0[g] ?? 0), edge(g1[g])) > 1e-3),
    o = { min: sec / 60, end: end.map((g) => [g, cent(g0[g] ?? 0), cent(g1[g])]), ill: end.length ? Object.keys(g1).filter((g) => !(g in m.self.g) && g1[g] > (g0[g] ?? 0)).map((g) => [g, cent(g0[g] ?? 0), cent(g1[g])]) : [], ...(Object.keys(g1).some((g) => !(g in m.self.g) && g1[g] >= 99.5) ? { lost: 1 } : {}), fix };
  if (end.length || fix.length) m.marks = [...m.marks, o];
};
// 겪은 것에 값을 매긴다. 손잡이마다 제가 매긴 값과 정말 온 것을 견준다
// owe(g, x) 느낌 g 가 x 인 채로 남으면 앞으로 드는 것, dread(g, x, r, n) x 에서 분마다 r 씩 n 분을 견디다 탈이 날 만큼
export const weigh = (m, owe, dread) => {
  const cap = (v) => Math.max(0, Math.min(100, v)),
    more = (g, a, b) => owe(g, cap(b)) - owe(g, cap(a));
  for (const o of m.marks) {
    /* 이러다 탈이 나겠다고 매긴 값과 정말 난 탈. 딴 까닭으로 앓은 것까지 탓하지 않게 매긴 값의 갑절까지만 본다 */ const fear = o.min > 0 ? o.end.reduce((s, [g, a, b]) => s + dread(g, a, (b - a) / o.min, o.min), 0) : 0,
      ill = o.ill.reduce((s, [g, a, b]) => s + more(g, a, b), 0);
    /* 끝까지 앓는 동안은 더 앓는지 알 수 없다 */ if (!o.lost) tell(m, '의지', Math.min(ill, 2 * fear), fear, -1);
    for (const [g, at, d, again, kin] of o.fix) {
      const v = Math.abs(more(g, at, at + d));
      /* 저절로 그랬으려니 하고 덜 고친 것이 또 그랬나 · 닮은 만큼만 그럴 줄 알았는데 더 그랬나 */ tell(m, '고집', again * v, 0, -1);
      tell(m, '응용력', kin * v, 0);
    }
  }
  m.marks = [];
  /* 해 본 것이 마음에서 다 지나갔다. 해 보기 앞에 매긴 값은 여섯에 하나는 훨씬 나쁘고 여섯에 하나는 훨씬 낫다는 것이다. 그것 때문에 알던 것보다 더 나빠지고 더 나아진 만큼과 견준다 */ for (const [k, o] of Object.entries(m.trials)) {
    if (m.trace[o.t] > 0) continue;
    const sum = (f) => Object.entries(o.was).reduce((s, [g, x]) => s + Math.max(0, f(g, x, o.thought[g] ?? 0, o.did[g] ?? 0)), 0);
    tell(m, '겁', sum((g, x, a, b) => more(g, x + Math.max(0, a), x + Math.max(0, b))), 2 * m.nature.겁 * sum((g, x) => more(g, x, x + o.wide[g]) / 6));
    tell(m, '창의력', sum((g, x, a, b) => more(g, x + Math.min(0, b), x + Math.min(0, a))), 2 * m.nature.창의력 * sum((g, x) => more(g, x - o.wide[g], x) / 6));
    m.trials = Object.fromEntries(Object.entries(m.trials).filter(([q]) => q !== k));
  }
};
