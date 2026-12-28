// 무엇부터 하나(docs/BIG.md 의 ㄹ). 하나를 먼저 하면 나머지는 그만큼 늦는다. 차례마다 잃는 것을 다 더해 가장 적은 차례의 첫째를 앞에 놓는다. 고르는 것은 이 자리뿐이다
// 해내는 일은 끝나는 때까지 잃고, 어떻게 있는 일(stay)은 그렇게 있기 시작할 때까지 잃는다. may 는 안 해도 되는 것: 다음 일의 때까지만 있기, 쉬며 기다리기
// 다음 일의 첫 데(go)까지는 앞일을 마친 데(end, 없으면 go)에서 간다. 늦을수록 나은 일도 있으므로(잃는 것이 0 아래) 가 보다 말지 않고, 한 일의 묶음과 마지막 일마다 가장 덜 잃는 길 하나씩을 남기며 다 견준다
// 앞서 해 놓은 것(sets)을 뒤의 일이 가져다 쓰면(uses) 앞일은 하나 마나였던 것이다(물을 떠다 놓고 그 물통을 덮고 눕는다). 그 차례는 앞일의 덕(win)만큼 더 잃는다
// Q 할 만한 일들. 앞에 있는 것이 비길 때 앞선다. legs(a, b) 거기까지 몇 분, p 지금 선 데. 돌려주는 것: 같은 것들을 할 차례대로
const /* 한 걸음마다 들고 가는 길의 수. 사람의 것이 아니라 셈의 끝이다. 할 일이 여덟이면 많아야 280이라 다 든다 */ PATHS = 600;
export const rank = (Q, legs, p) => {
  const n = Q.length,
    must = Q.reduce((s, c, i) => (c.may ? s : s | (1 << i)), 0),
    memo = Q.map(() => new Map()),
    loss = (i, t) => {
      const k = Math.round(t * 20);
      let v = memo[i].get(k);
      if (v === undefined) memo[i].set(k, (v = Q[i].loss(t)));
      return v;
    };
  const /* i 를 하면 헛일이 되는 앞일들 */ undone = Q.map((c) => Q.flatMap((a, j) => (a !== c && c.uses && a.sets?.some((x) => c.uses.includes(x)) ? [[1 << j, a.win ?? 0]] : [])));
  const /* 그 길의 첫째가 안 해도 되는 것인가 */ idle = (o) => {
    while (o.by.by) o = o.by;
    return !!Q[o.i].may;
  };
  let best = null,
    /* 길 { set 한 일의 묶음, i 마지막 일, s 여태 잃은 것, t 걸린 분, p 선 데, by 앞의 길 } */ now = must ? [{ set: 0, i: -1, s: 0, t: 0, p, by: null }] : [];
  while (now.length) {
    const B = new Map();
    for (const o of now)
      for (let i = 0; i < n; i++) {
        if (o.set & (1 << i)) continue;
        const c = Q[i],
          D = c.go ? Math.max(0, c.D - legs(p, c.go)) + legs(o.p, c.go) : c.D,
          s = o.s + loss(i, c.stay ? o.t : o.t + D) + undone[i].reduce((u, [b, w]) => u + (o.set & b ? w : 0), 0),
          set = o.set | (1 << i),
          k = (set >>> 0) * n + i;
        if (B.has(k) && B.get(k).s <= s) continue;
        B.set(k, { set, i, s, t: o.t + D, p: c.end ?? c.go ?? o.p, by: o });
      }
    now = [];
    /* 꼭 할 것이 다 들었으면 거기서 끝이다. 비기면 안 해도 되는 것이 앞선 쪽이다: 나을 것이 없는데 나서지 않는다 */ for (const o of B.values())
      if ((o.set & must) !== must) now.push(o);
      else if (!Q[o.i].may && (!best || o.s < best.s || (o.s === best.s && idle(o) && !idle(best)))) best = o;
    if (now.length > PATHS) now = now.sort((a, b) => a.s - b.s).slice(0, PATHS);
  }
  const top = [];
  for (let o = best; o?.by; o = o.by) top.unshift(Q[o.i]);
  /* 차례에 안 든 것은 맨 뒤다 */ return [...top, ...Q.filter((c) => !top.includes(c))];
};
