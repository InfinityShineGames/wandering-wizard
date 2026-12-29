// 떠오르는 것부터 따지고, 더 생각할 값이 없으면 그친다. 무엇을 떠올렸는지도 무엇에 쓰는지도 모른다: 받는 것은 어림한 값과 따지는 법뿐이다
// 하나를 더 따지는 덕은 그것이 여태 가장 나은 것보다 나으리라 기대하는 만큼이고, 드는 것은 그 생각을 하는 동안 견디는 것이다. 앞엣것이 뒤엣것에 못 미치면 그친다. 몇 개까지라는 수는 없다
// 못 떠올린 것은 모르는 채로 놓친다. 어림이 어긋난 만큼(따져 보니 얼마였나 ÷ 얼마일 줄 알았나)은 다음 것에 기대하는 만큼에 걸린다: 같은 것(like)이면 따져 본 그것만큼, 딴것이면 여태 어긋난 만큼. 첫 어림 하나만큼은 맞는 줄로 친 데서 시작한다
export const /* 하나를 따지는 데 드는 분. 눈앞의 먹을 것 4 · 9 · 16가지에서 하나를 고르는 데 1.8 · 2.0 · 2.1초, 그동안 본 것 3.3 · 4.9 · 5.5가지(Reutskaja 외 2011)에서 하나에 0.4초. 떠올린 것을 따지는 때를 잰 값이 아니라 잠정 */ THINK = 0.4 / 60;
// E 저마다의 어림. 0 아래거나 수가 아니면 떠오르지 않는다. real(i) 따져 본 값, 따질 것이 못 되면 null. had 아무것도 안 골라도 있는 값, least 하나를 더 따지는 데 드는 값, far 저마다 떠올리는 데 그 몇 곱이 걸리나(없으면 1). first 는 늘 따지는 것(하던 일)의 번호들, like 저마다 무엇인가, rest(i) 그것을 따지고 나면 그 자리에 떠오르는 다음 것의 어림(없으면 null)
// 돌려주는 것 { i 가장 나은 것(없으면 -1), v 그 값, n 몇을 따졌나, min 따지는 데 든 분 }
export const muse = (E, real, { had = 0, least = 0, first = [], like, far, rest } = {}) => {
  const /* 저마다에 기대하는 만큼 */ H = Float64Array.from(E, (e) => (e > 0 ? e : 0)),
    seen = new Map();
  let i = -1,
    v = had,
    n = 0,
    min = 0,
    top = 0,
    hoped = 0,
    got = 0;
  const weigh = (k) => {
    const x = real(k),
      e = E[k];
    if (rest) E[k] = rest(k) ?? 0;
    H[k] = rest && E[k] > 0 ? E[k] : 0;
    min += THINK * (far?.[k] ?? 1);
    if (x === null) return;
    n++;
    if (x > v) [i, v] = [k, x];
    if (!(e > 0)) return;
    const y = Math.max(0, x);
    hoped += e;
    got += y;
    if (like) seen.set(like[k], y / e);
  };
  const best = () => {
    const /* 여태 어긋난 만큼 */ r = top ? (top + got) / (top + hoped) : 1;
    let k = -1,
      h = -Infinity;
    for (let j = 0; j < H.length; j++) {
      const x = H[j] > 0 ? H[j] * (seen.get(like?.[j]) ?? r) - least * (far?.[j] ?? 1) : -Infinity;
      if (x > h) [k, h] = [j, x];
    }
    return [k, h];
  };
  for (const e of H) if (e > top) top = e;
  for (const k of first) weigh(k);
  for (;;) {
    const [k, h] = best();
    if (k < 0 || h <= v) return { i, v, n, min };
    weigh(k);
  }
};
