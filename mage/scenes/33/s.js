// 물에 빠진 사람 훑기. 0이 빠진 이, 1부터 곁의 사람
import { town, rest } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
export const fine = { hunger: 20, thirst: 20, tired: 10 };
export const pit = (x, z) => x > 0 && x < 6 && Math.abs(z) < 5;
export const pond = (d) => ground((x, z) => (pit(x, z) ? -d : 0), (x, z) => (pit(x, z) ? Math.max(0, d - 15) : 0));
export const go = ({ d = 250, tired = 97, hold = 150, sec = 400, v = {}, mate = {}, more = [], order, saved, start, salt, homes = [[-6, -6]], x0 = 3, first = [], gnd } = {}) => {
  const w = town([{ home: 0, mate: 1, at: { p: [x0, d > 150 ? -0.5 : -d / 100, 0], dir: [0, 1] }, ...v, body: { ...fine, tired, ...v.body } }, { home: 0, mate: 0, at: [-1.5, 0, 0], dir: [1, 0], ...mate, body: { ...fine, ...mate.body }, nature: { 인정: 0.9, ...mate.nature } }, ...more], first, { homes, ground: { ...pond(d), ...gnd }, more: wild('맑음'), order, saved, start, salt, force: hold ? { 0: [[rest(hold)]] } : {} });
  if (sec) w.run(sec);
  return w;
};
export const sum = (w) => {
  const B = (k) => w.own.bodies.read.of(w.k(k)), n = w.land.known.faces.length;
  return Array.from({ length: n }, (_, k) => [B(k).alive ? '삶' : '죽음', w.at(k).map((q) => Math.round(q * 10) / 10).join(','), 'T' + Math.round(B(k).g.tired), '걱정' + (w.acts[k] ?? []).filter((a) => a.why === '걱정').length, '헤엄' + (w.acts[k] ?? []).filter((a) => a.acts?.some((o) => o.act.swim)).length, '외침' + w.said.filter((s) => s.by === k && s.c.s === 'sunk').length].join(' ')).join(' | ');
};
