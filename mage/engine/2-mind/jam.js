// 길이 막혔던 기억. 어디서 어느 쪽으로 몇 번 막혔나
import { ahead } from '../0-kernel/path.js';
// 이만큼 지나면 막혔던 데로 다시 가 본다(초). 잠정
export const JAM = 180;
const /* 막힌 길을 몇 번쯤 다시 가 보나. 잠정 */ PATIENT = 3;
// 여기서 이 길이 나서는 쪽 [x, z]. 벌써 지난 점과 발밑의 점은 뺀다. 막힌 쪽을 적을 때도, 그 길을 다시 나설지 볼 때도, 길을 막고 선 이를 찾을 때도 이것 하나로 잰다
export const heading = (p, P) => {
  const q = P && ahead(P, p).find((o) => (o[0] - p[0]) * (o[0] - p[0]) + (o[2] - p[2]) * (o[2] - p[2]) > 0.01);
  if (!q) return null;
  const x = q[0] - p[0],
    z = q[2] - p[2],
    n = Math.sqrt(x * x + z * z);
  return [x / n, z / n];
};
// 지금 선 데에서 그 쪽으로 막힌 수. 어디로 가려던 것이든 같은 데서 같은 쪽이면 같은 막힘이다
const at = (m, u) => m.jams.find((j) => m.t - j.t < JAM && (j.p[0] - m.self.p[0]) * (j.p[0] - m.self.p[0]) + (j.p[2] - m.self.p[2]) * (j.p[2] - m.self.p[2]) < 0.25 && j.u[0] * u[0] + j.u[1] * u[1] > 0.5);
export const jams = (m, P) => {
  const u = heading(m.self.p, P);
  return (u && at(m, u)?.n) ?? 0;
};
// 참을 만큼 막혔나. n 그쪽으로 막힌 수
export const fed = (m, n) => n > PATIENT * (0.5 + m.nature.고집);
// 여기서 접은 쪽들이 저마다 언제 풀리나
export const opens = (m) => m.jams.filter((j) => fed(m, j.n) && (j.p[0] - m.self.p[0]) * (j.p[0] - m.self.p[0]) + (j.p[2] - m.self.p[2]) * (j.p[2] - m.self.p[2]) < 0.25).map((j) => j.t + JAM);
// 이 길로 나서다 막혔다
export const jam = (m, P) => {
  const u = heading(m.self.p, P);
  if (!u) return;
  const j = at(m, u);
  m.jams = [...m.jams.filter((o) => o !== j && m.t - o.t < JAM), { p: m.self.p, u, n: (j?.n ?? 0) + 1, t: m.t }];
};
