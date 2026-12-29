// 경1-9: 공기 칸을 깨 본다. 번호를 바꾸고, 셈의 간격을 바꾸고, 방의 크기와 문의 너비를 바꾼다. node scenes/74/air.mjs
import { scene } from '../../engine/test/kit4.js';
const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] });
const run = (name, { r = 1.5, door = 0.8, logs = 3, salt, sec = 600, T = 5 } = {}) => {
  const kinds = { 벽x: box('나무', [r + 0.1, 1.2, 0.05]), 벽z: box('나무', [0.05, 1.2, r]), 문벽: box('나무', [(r + 0.1 - door / 2) / 2, 1.2, 0.05]), 지붕: box('나무', [r + 0.2, 0.03, r + 0.2]), 장작: { mat: '나무', parts: [{ rod: [[0, 0.04, -0.25], [0, 0.04, 0.25]], r: 0.04 }] } },
    q = (r + 0.1 + door / 2) / 2, d = r + 0.05,
    first = [['벽x', 0, -d], ['벽z', -d, 0], ['벽z', d, 0], ...(door < 2 * r ? [['문벽', -q, d], ['문벽', q, d]] : [])].map(([kind, x, z]) => ({ kind, at: { p: [x, 0, z] } })).concat({ kind: '지붕', at: { p: [0, 2.4, 0] } }, Array.from({ length: logs }, (_, i) => ({ kind: '장작', at: { p: [0.09 * i, 0, 0] } }))),
    w = scene(first, { salt, sky: { air: { day: T, night: T }, wind: 1 }, more: { kinds }, light: Array.from({ length: logs }, (_, i) => ['장작', i]) });
  w.run(sec);
  const F = w.bench.from, p = [r / 2, 1.2, r / 2], c = F.room.cell(p), h = F.room.holds(p, sec);
  console.log(name.padEnd(28), c ? `${c.V.toFixed(1)}㎥ 트임 ${c.gap.toFixed(2)}㎡ 드나듦 ${F.room.drafts(c, sec).out.toFixed(3)}㎥/s` : '한데', '기온', F.air(p).T.toFixed(1), '산소', F.air(p).o2.toFixed(4), '연기', (h?.smells.smoke ?? 0).toFixed(0), '불W', w.fires().reduce((s, f) => s + f.W, 0).toFixed(0));
};
run('문 0.8m');
run('문 0.8m, 번호를 바꿈', { salt: 5 });
run('문 없음(꽉 막힘)', { door: 0 });
run('문 0.4m', { door: 0.4 });
run('문 1.6m', { door: 1.6 });
run('한쪽이 다 트임', { door: 9 });
run('두 배 넓은 방, 문 0.8m', { r: 3 });
run('장작 하나', { logs: 1 });
run('장작 여섯', { logs: 6 });
run('불 없음', { logs: 0 });
run('바깥이 30도', { T: 30 });
