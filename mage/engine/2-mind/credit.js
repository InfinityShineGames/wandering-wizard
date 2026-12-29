// 덕을 돌린다. 몸이 달라지면 그때 하던 것과 곁에 있던 것의 덕(탓)으로 여긴다. 무엇의 덕인지는 틀릴 수 있다
// 먼저 제가 아는 대로 내다본다. 내다본 것과 다르면 놀랍고, 놀라운 만큼 그때 있던 것들의 믿음을 고친다
// 누구 탓인지는 두 가지가 가른다: 그것을 얼마나 겪어 봤나(많이 겪은 것은 덜 의심한다), 이번에 평소의 얼마만큼이나 했나
// 저절로 그랬으려니 하기도 한다. 가만히 있어도 달라지던 느낌일수록, 오래 지났을수록 그렇다. 다친 데는 저절로 생기지 않으니 꼭 탓할 것을 찾는다
// 많이 맞은 믿음은 굳는다(민간요법). 그러나 도무지 말이 안 되게 어긋나면, 겪어 본 것이 많았어도 그만큼 흔들린다
// 바른 답을 넣어 주는 데는 없다. 무엇이 눈에 띄는지를 갈래마다 적어 둔 데도 없다
import { DULL } from '../0-kernel/gist.js';
/* 하고 난 앞날이 이만큼도 안 다르면 하나 마나다(0 ~ 100). 지금 느낀 것을 가르는 칸(DULL)이 아니다: 조금씩 덥히는 옷은 처음 몇 분에는 한 칸도 못 옮긴다. 잠정 */ export const FEEL = 1;
export const /* 모르는 폭(unsure)의 이만큼이 훨씬 낫거나 훨씬 나쁜 것이다. 고르게 퍼진 것의 끝이라 √3 */ WORST = 1.732;
const /* 저절로 달라졌을 만큼의 두 곱절을 넘으면(넓이로 넷) 아는 것이 틀린 것이다 */ SHOCK = 4;
// 폭은 모두 넓이(느낌의 제곱)로 센다
// 저절로 그쪽(way 1 느는 쪽 · -1 주는 쪽)으로 달라졌을 만큼: 한 시간 동안. 저절로 트이기만 하는 숨이 막혀 온 것은 저절로 그런 것이 아니다
const own = (idle, doubt, way) => ((v) => v * v * doubt)(idle?.[way > 0 ? 0 : 1] ?? 0),
  /* 느낌이 어림이라 어긋나는 만큼 */ least = DULL * DULL,
  /* 안 겪어 본 것 한 번이 느낌 g 를 달라지게 할 수 있는 폭: 그런 몸짓을 겪은 줄들 사이에서 퍼진 만큼(recall 의 breadth). 저절로 달라지는 것과 어림보다 좁게는 모른다 */ span = (c, g, idle, doubt, way) => Math.max(c.wide?.(g) ?? 0, least + own(idle[g], doubt, way)),
  /* 얼마나 겪어 봤나. 겪어 본 것과 닮기만 한 것이면 안 닮은 만큼은 모른다 */ told = (c, g, idle, doubt, way) => c.n?.[g] ?? ((N) => (c.like === undefined || c.like >= 1 ? N : 1 / (1 - c.like + 1 / (1 + N)) - 1))(((c.held ?? 0) * span(c, g, idle, doubt, way)) / (least + own(idle[g], doubt, way)));
// 그것이 느낌 g 를 한 번에 얼마나 나빠지게 할지 모르는 만큼. 많이 겪은 것일수록 작다. 아는 길이 없을 때 무엇부터 해 볼지를 이것이 가른다
export const unsure = (c, g, { idle, doubt }) => Math.sqrt(span(c, g, idle, doubt, 1) / (1 + told(c, g, idle, doubt, 1)));
// 그것을 x 만큼 h 시간에 걸쳐 해 보면 모르던 폭 가운데 얼마가 드러나나 0 ~ 1. 조금 맛보고는 조금만 안다. 겪은 것을 세는 credit 과 같은 식이다
export const shows = (c, g, x, h, { idle, doubt }) => ((q) => Math.sqrt(q / (1 + told(c, g, idle, doubt, 1) + q)))((((x * x) / Math.max(c.one ?? 0, x) / Math.max(c.one ?? 0, x)) * span(c, g, idle, doubt, 1)) / (least + own(idle[g], doubt, 1) * Math.min(1, h)));
// cues [{ key 무엇, x 얼마나(먹은 만큼 · 있은 시간. 늘 있던 것이 없었으면 그만큼 0 아래), b 지금 믿는 것 { 느낌: 하나마다 달라지는 만큼 }, one 한 번으로 치는 만큼, n { 느낌: 얼마나 겪어 봤나 }, held 적힌 것이 없을 때, 몇 번 겪은 셈인가, wide(느낌) 그런 몸짓 한 번에 달라지던 폭 }]
// was 그 앞의 느낌, now 지금의 느낌, h 그 사이 지난 시간, idle { 느낌: [가만히 있어도 한 시간에 늘던 만큼, 줄던 만큼] }
// doubt 0 ~ 1 저절로 그랬으려니 하고, 한 번으로는 다 믿지 않는 만큼. 성미가 급하면 작다
// 돌려주는 것 { know: [[key, 느낌, 새 믿음], …], seen: { key: { one, n } }, shock 놀랐나, jolts 놀란 느낌들, fits 내다본 것과 다른 만큼이 저절로 그랬거나 어림 탓으로 넘길 만큼인 느낌들 }
// 놀랐나: 어느 느낌이든 저절로 달라졌을 만큼을 훌쩍 넘게 어긋났나. 믿음을 흔드는 것과 같은 자다
const /* 놀란 몫을 하나마다의 값으로 옮길 때 나누는 양. 처음 겪는 것은 이번에 한 만큼(x)이 아는 것의 다다. 겪어 온 것은 여느 한 번(one) 가운데 이런 일이 한 번 있었던 것이다: 2초 겪은 것을 한 시간 내내 그런 줄로 불리지 않는다 */ TURN = (c, n) => (c.x + Math.sign(c.x) * c.one * n) / (1 + n);
const sum = (L) => L.reduce((s, v) => s + v, 0);
export const shocked = (cues, was, now, o) => credit(cues, was, now, o).shock;
export const jolts = (cues, was, now, o) => credit(cues, was, now, o).jolts;
export const credit = (cues, was, now, { h, idle, doubt }) => {
  const L = cues
      .filter((c) => c.x)
      .map((c) => {
        /* 여태 가장 많이 한 만큼을 한 번으로 친다. 그래서 개로 세든 kg으로 세든 같다 */ const one = Math.max(c.one ?? 0, Math.abs(c.x)),
          k = (c.one ?? c.x) / one;
        return { ...c, one, r: (c.x / one) * (c.x / one), less: k * k };
      }),
    know = [],
    seen = Object.fromEntries(L.map((c) => [c.key, { one: c.one, n: { ...c.n } }]));
  const odd = [],
    fits = [];
  for (const g in now) {
    if (was[g] === undefined) continue;
    const raw = was[g] + L.reduce((s, c) => s + (c.b?.[g] ?? 0) * c.x, 0),
      off = now[g] - Math.max(0, Math.min(100, raw)),
      stray = least + own(idle[g], doubt, off) * Math.min(1, h),
      N = L.map((c) => told(c, g, idle, doubt, off) * c.less);
    const S = L.map((c) => span(c, g, idle, doubt, off)),
      V = L.map((c, i) => (S[i] * c.r) / (1 + N[i])),
      wide = (off * off) / SHOCK,
      /* 안 넘어간 칸도 센다. 넘어간 것만 세면, 바르게 알던 이가 넘어갈 때마다 더 센 줄 알아 간다 */ heard = off !== 0 && L.length > 0,
      /* 저절로 그랬거나 아는 것이 조금 틀린 것으로는 말이 안 되게 크게 어긋났나 */ k = heard ? Math.max(1, wide / (sum(V) + stray)) : 1,
      /* 놀란 만큼은 폭도 좁게 알았던 것이다 */ U = V.map((u) => u * k),
      /* 그러면 먼저, 달라지게 할 줄 알았던 것이 그만큼을 안 했거나 더 한 것이다. 한 줄 알던 만큼까지만 */ P = U.map((u, i) => ((v) => u + (Math.min(1, k - 1) * v * v) / SHOCK)((L[i].b?.[g] ?? 0) * L[i].x)),
      /* 그러고도 남는 것은 안 겪어 봐서 어떨지 모르는 것들이, 겪은 양과 모르는 만큼의 곱대로 나눠 진다. 겪어 볼수록 그럴 리 없는 것이 된다 */ W = U.map((u, i) => u / (1 + N[i])),
      rest = heard ? Math.max(0, wide - sum(P) - stray) : 0,
      /* 가장 모르는 것이 모르는 만큼 0 ~ 1. 내가 못 본 까닭도 그런 것 하나로 친다: 처음 겪는 것이 있으면 그것과 반씩, 다들 잘 아는 것뿐이면 못 본 까닭이 다 진다 */ open = Math.max(0, ...N.map((n) => 1 / ((1 + n) * (1 + n)))),
      ghost = rest / (1 + open),
      more = (rest - ghost) / Math.max(1e-300, sum(W));
    if (k > 1) odd.push(g);
    /* 저절로 그랬거나 느낌이 어림이라 그랬다고 넘길 만큼인가. 저절로 잘 달라지는 느낌일수록, 오래 지났을수록 넓다 */ if (off * off <= stray) fits.push(g);
    if (heard) L.forEach((c, i) => know.push([c.key, g, (c.b?.[g] ?? 0) + ((1 - doubt / 2) * off * (P[i] / c.x + (more * W[i]) / TURN(c, N[i]))) / (sum(P) + stray + rest)]));
    /* 다 풀린 뒤나 끝까지 간 뒤로는 얼마나 더인지 느낄 수 없으니, 겪은 것으로 안 친다. 못 본 까닭이 섞였을 만큼은 겪은 것도 흐리다 */ const blind = (now[g] <= 0 && raw <= 0) || (now[g] >= 100 && raw >= 100);
    L.forEach((c, i) => (seen[c.key].n[g] = Math.round((N[i] / /* 잠깐 겪은 것으로는 오래 겪은 것이 조금만 흔들린다 */ (1 + ((k - 1) * Math.abs(c.x)) / c.one) + (blind ? 0 : (S[i] * c.r) / (stray + ghost))) * 100) / 100));
  }
  return { know, seen, shock: odd.length > 0, jolts: odd, fits };
};
