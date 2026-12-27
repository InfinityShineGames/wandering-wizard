// 땅의 높이(m). 0.5m 칸 한가운데의 높이(cm)를 네 칸씩 이어 붙인다. 놓인 것의 자리도 이 식으로 정했다
// y 를 따로 주면 파인 만큼이 든 목록으로 잰다
export const heightAt = (g, x, z, y = g.y) => {
  const o = (g.N * g.C) / 2,
    last = g.N - 1.000001,
    u = Math.max(0, Math.min(last, (x + o) / g.C - 0.5)),
    v = Math.max(0, Math.min(last, (z + o) / g.C - 0.5)),
    i = Math.floor(u),
    j = Math.floor(v),
    c = j * g.N + i,
    f = u - i,
    e = v - j;
  return ((y[c] * (1 - f) + y[c + 1] * f) * (1 - e) + (y[c + g.N] * (1 - f) + y[c + g.N + 1] * f) * e) / 100;
};
