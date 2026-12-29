// 들여다보는 도구(tools/why.mjs)에 건네는 말. 견준 것마다 「여기 그대로 있으면」과 「이것을 하면」 느낌이 어디로 갈 줄 아는지, 그것이 어느 앎에서 왔는지
// 견줄 때 쓴 그 셈(tally)에 다시 물을 뿐이다. 물을 때만 세고, 마음도 법칙도 이것을 읽지 않는다
export const make = (A, B, F, V) => {
  // 그렇게 지낸 뒤의 느낌들. L [[느낌마다 분마다, 몇 분], …], add 끝에 한꺼번에 달라지는 만큼
  const end = (m, L, add) => {
    const { bears, cap } = V.tally(m);
    return Object.fromEntries(Object.entries(bears(L, add)).map(([g, o]) => [g, cap(o.x + (add?.[g] ?? 0))]));
  };
  // 「그대로 있으면」과 「이것을 하면」. to 그렇게 하면, still 그대로 있으면, share 느낌마다 덜 견디는 불편
  const both = (m, t, L, add) => {
    return { t, to: end(m, L, add), still: end(m, here(m, t)), share: V.tally(m).gain(L, add).share };
  };
  // 지금 이대로 t 분
  const here = (m, t) => V.tally(m).rows.here(0, t);
  // 거기 그렇게 있을 때 기대는 앎들 [[열쇠, 몫], …]
  const by = (m, p, pose, bed, wrap) => B.about(m, { ...m.self, act: null, pose, p: bed ? [p[0], p[1] + B.size(bed.s).top, p[2]] : p }).concat(wrap ? [['o ' + A.same(wrap.kin), 1]] : []);
  const made = (w, j) => (w ? { kin: [w.a.kin, w.b.kin, j] } : {});
  return {
    // 삼키기와 제 몸으로 하는 것
    eat: (m, o, { n, add, D, u, luck, w }) => ({ by: [[o.self ? 's ' + o.self : 'e ' + A.same(o.kin), n]], n, gain: u, luck, toil: w, ...both(m, D, here(m, D), add), ...made(o.make, o.kin) }),
    // 어디에 어떻게 있기. go 가는 분, long 있는 분
    stay: (m, { o, e, go, long, u, luck, w }) => {
      const { lasting } = V.tally(m).rows;
      return { by: by(m, o.p, o.pose, o.bed, o.wrap), go, gain: u, luck, toil: w, ...both(m, go + long, [...here(m, go), ...lasting(o.p, o.pose, e, go, long)]), ...made(o.make, o.extra?.kin) };
    },
    // 쉬며 기다리기. 여기 이대로 있을 때 기대는 앎도 함께 건넨다
    rest: (m, pose, n) => {
      const { p, T, sk, AS, rows: { here, lasting } } = V.tally(m);
      return { pose, by: B.about(m, { ...m.self, act: null, pose: AS.pose }), ...both(m, n, pose === AS.pose ? here(0, n) : lasting(p, pose, F.rates(m, T, p, pose, sk), 0, n)) };
    },
    // 푸는 길을 몰라 찾아 나서기. 얼마 만에 찾을 줄 아나(분)
    seek: (m, g, t) => ({ seek: B.search(m, g), t, still: end(m, here(m, t)) }),
  };
};
