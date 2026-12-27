// 장면 — 배치만 적는다.
import { RUINS } from './ruins.js';
const wolf = (x, z, face = 0) => ({ kind: 'wolf', mat: 'flesh', x, z, r: 0.5, h: 1, hp: 100, max: 100, face });
// 재료마다의 성질은 laws.js에 있다. 여기에는 땅에 얼마나 단단히 박혔는지(grip)만 적는다
const crate = (x, z, o = {}) => ({ kind: 'crate', mat: 'wood', x, z, r: 0.52, h: 0.78, face: 0.3, free: true, name: '상자', build: { made: 'crate', a: o.face ?? 0.3 }, ...o });
// 지니는 것: 어떤 모양인지(make)와 이름, 쥐는 데(grasp), 몸 어디에 있나(at)
export const GEAR = { 망치: { make: 'hammer', name: '망치', grasp: [0, 0.2, 0], hook: [0, 0.62, 0] }, 쇠스랑: { make: 'fork', name: '쇠스랑', grasp: [0, 0.72, 0] }, 지팡이: { make: 'cane', name: '지팡이', grasp: [0, 1.0, 0] }, 횃불: { make: 'torch', name: '횃불', grasp: [0, 0.16, 0], hook: [0, 0.5, 0] }, 바구니: { make: 'basket', name: '바구니', hollow: true }, 감자: { make: 'crop', name: '감자' } };
const villager = (x, z, face = 0) => ({ kind: 'villager', mat: 'flesh', x, z, r: 0.34, h: 1.5, hp: 60, max: 60, face, has: [{ ...GEAR.쇠스랑, at: 'grip' }] });
const pool = (x, z, r) => ({ kind: 'pool', mat: 'water', x, z, r, h: 0.1, W: 1, T: 12 });
const well = { kind: 'well', mat: 'stone', x: -9.6, z: -9.4, r: 0.95, h: 1, build: { made: 'well' } };
const lamp = (x, z) => ({ kind: 'post', mat: 'metal', x, z, r: 0.22, h: 2.4, build: { made: 'lamp' }, grip: 40 });
const tree = ([x, z, leaf], i) => ({ kind: 'tree', mat: 'wood', x, z, r: 0.24, h: 2.6, burnFuel: 0.05, build: { made: 'tree', seed: 11 + i * 7, leaf: !!leaf, k: 0.95 + (i % 4) * 0.13 }, grip: 20 });
export const fence = ([x0, z0], [x1, z1]) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.7)); return Array.from({ length: n }, (_, i) => ({ kind: 'fence', mat: 'wood', x: x0 + ((x1 - x0) * (i + 0.5)) / n, z: z0 + ((z1 - z0) * (i + 0.5)) / n, r: 0.3, h: 0.9, burnFuel: 0.08, build: { made: 'fence', a: Math.atan2(x1 - x0, z1 - z0), len: L / n, end: i === n - 1 }, grip: 10 })); };
const WILD = [[10.8, 1.8, 0], [12, -11, 1], [-13.2, -1.2, 0], [-5.2, 8.4, 1], [8.6, 7.8, 0], [-13.4, -12.2, 0], [4.8, -13.6, 0], [-15, 8, 0], [15, 5.6, 1], [-7, -15, 1], [1.5, 13.4, 0], [16, -4.5, 0]].map(tree);
const home = (key, x, z, thatch) => ({ kind: 'house', key, mat: 'wood', x, z, r: 1.9, h: 3, rad: 2.3, fuel: 0, build: { house: true, w: 3.5, d: 2.8, h: 1.55, rise: 1.25, thatch } }), DOOR = 2.05, HOME0 = home('h1', 5.6, -2.8, 0xb88d4a);
const FAR = () => [home('b1', 7.4, -5.8, 0xb88d4a), home('b2', -9.4, 5.2, 0xa8803f), home('b3', -1.2, -12.6, 0xc09a58)];
const green = (skip = [], f = [[[4.6, 6.8], [9.6, 3.6]], [[-3.4, 8.2], [-7, 7.4]], [[-12.8, -8.5], [-12.4, -4]], [[1.9, -8.6], [3.2, -11.8]]]) => [...WILD.filter((_, i) => !skip.includes(i)), ...f.flatMap(([a, b]) => fence(a, b))];
export const COURT = { x: -7.4, z: -6.6, r: 4.6 };
// 골짜기: 버팀목이 기운 돌기둥을 받친다. key · held는 무엇이 무엇을 받치는지, share는 무게를 나눠 받는 몫이다.
const G = { z0: -4.4, z1: 0, bed: -0.62 };
const river = () => { const a = []; for (let i = -5; i <= 5; i++) for (let j = 0; j < 4; j++) a.push({ kind: 'river', mat: 'water', x: i * 1.1, y: G.bed, z: G.z0 + 0.55 + j * 1.1, r: 0.62, h: 0.1, W: 1, T: 12, bulk: 14 }); return a; };
export const CANYON = { gorge: G, player: { x: 1.1, z: 3.7 }, look: { x: -0.1, z: -1.3 }, things: [
  { kind: 'column', mat: 'stone', x: -2.1, z: 1.35, r: 0.42, h: 6.7, m: 12, lean: { th: 0.13, dx: 0, dz: -1 }, held: [{ key: 'prop', share: 0.5 }] },
  { kind: 'prop', key: 'prop', mat: 'wood', x: -1.3, z: 0.72, r: 0.3, h: 2.3, hold: 10, W: 1, damp: 0.5, bulk: 2, burnFuel: 0.1 },
  { kind: 'crate', key: 'box', mat: 'wood', x: 2.6, z: 2.1, r: 0.52, h: 0.78, face: 0.3, hold: 10, burnFuel: 0.1 },
  { kind: 'block', mat: 'stone', x: 2.6, y: 0.78, z: 2.1, r: 0.46, h: 0.7, m: 5.6, held: [{ key: 'box', share: 1 }] },
  ...[[-4.7, 2.4, 1.5], [-3.7, -6.2, 2.2], [3.8, -5.9, 0.95], [4.7, -7.4, 2.6]].map(([x, z, h]) => ({ kind: 'pillar', mat: 'stone', x, z, r: 0.5, h })),
  ...river()] };
// 돌탑: 모양과 돌을 쌓는 법만 적는다. 어디서 부서지고 어느 쪽으로 넘어질지는 법칙이 정한다.
export const TOWER = { player: { x: 0.1, z: 5.1 }, look: { x: 0, z: -0.4 }, things: [
  { kind: 'tower', mat: 'stone', x: 0, z: -1, r: 1.1, h: 5.4, build: { w: 2, d: 2, h: 5.1, rows: 9, nx: 2, nz: 2, taper: 0.1, cap: true } },
  HOME0, villager(3.5, 0.6, -1.4),
  wolf(-3.1, -1.7, 1.2), wolf(-4.1, -0.7, 0.4), wolf(-4.7, -2.2, 1.9), wolf(-3.6, 0.2, 2.6), crate(4.9, 1.2, { face: 0.5 }),
  { kind: 'wall', mat: 'stone', x: -2.7, z: 2.7, r: 0.9, h: 1.5, build: { w: 2, d: 0.42, h: 1.5, rows: 4, nx: 3, nz: 1 } }, ...green([3, 4, 10], [[[4.6, 6.8], [9.6, 3.6]], [[-12.8, -8.5], [-12.4, -4]]]), ...FAR().slice(1)] };
// 의뢰: 사람과 늑대가 무엇을 보고 무엇을 할 줄 아는지는 저마다 다르고, 어떻게 할지는 적어 두지 않는다.
const HOMES = [home('h1', 7.6, -1.4, 0xb88d4a), home('h2', 3.4, -6.6, 0xa8803f), home('h3', 9.6, -7.4, 0xc09a58)];
const LAMPS = [[2.3, 0.3], [9.3, 1.7]], WORK = { chief: [3.9, 2.6], smith: [6.1, 1.3], farmer: [0.4, 1] };
// 처음 기억: 어디에 무엇이 있나, 그리고 무엇 다음에 무엇이 있었나. 어떻게 하라고는 적지 않는다
const KNOWN = [...[['탑', -3.6, -2.2], ['굴', -9.8, -7.6], ['우물', 7.6, 4.2], ['집', 6.4, -4.6]].map(([key, x, z]) => ({ what: '곳', key, x, z })), ...HOMES.map((h) => ({ what: '집', key: h.key, x: h.x + 0.48, z: h.z + DOOR, state: '성함' })), { what: '굴', key: 'den', x: -9.8, z: -6.4, state: '성함' }, ...LAMPS.map(([x, z], i) => ({ what: '쇠', key: '등' + i, x, z })), ...Object.entries(WORK).map(([key, [x, z]]) => ({ what: '일터', key, x, z }))];
export const PAST = { 쾅무사: { a: '큰소리', f: {}, b: { 아픔: 0 }, w: 3 }, 물림: { a: '늑대곁', f: {}, b: { 아픔: 1 }, w: 2 }, 둘이섬: { a: '늑대곁', f: { many: true }, b: { 아픔: 0.35 }, w: 3 }, 문안: { a: '늑대곁', f: { in: true }, b: { 아픔: 0 }, w: 3 }, 무기: { a: '늑대곁', f: { armed: true }, b: { 아픔: 0.4 }, w: 2 }, 때림: { a: '치기', f: { armed: true }, b: { 달아남: 0.7 }, w: 2 }, 마법쫓음: { a: '마법', f: {}, b: { 달아남: 1 }, w: 2 }, 돌던짐: { a: '던지기', f: {}, b: { 달아남: 0.9 }, w: 2 }, 불뜨거움: { a: '불곁', f: {}, b: { 아픔: 1 }, w: 2 }, 치움: { a: '치우기', f: {}, b: { 열림: 0.8 }, w: 2 }, 쾅달아남: { a: '큰소리', f: {}, b: { 달아남: 1 }, w: 2 } };
const human = (key, face, W, T, o = {}) => { const { things = [], past = [], ...q } = o, [x, z] = WORK[key]; return { ...villager(x, z, face), key, needs: W, T0: { 경계: 0.5, 의지: 0.5, 주의: 0.5, 고집: 0.4, 다정: 0.5, 눈: 1, 귀: 1, 반응: 0.35, ...T }, past: [PAST.물림, PAST.둘이섬, PAST.문안, PAST.쾅무사, PAST.불뜨거움, PAST.치움, ...past], ...q, things: [...KNOWN, { what: '자리', key: '일', x, z }, ...things] }; };
const beast = (n, x, z, 배부름, 안다침, o = {}) => ({ ...wolf(x, z, 1.1), hp: 80, max: 80, key: `늑${n}`, alert: true, needs: { 배부름, 안다침, 아낌: 0, 앎: 0, 일: 0 }, T0: { 경계: 안다침, 의지: 0.6, 주의: 0.7, 고집: 0.2, 다정: 0, 눈: 1.1, 귀: 1.35, 반응: 0.22 }, things: [{ what: '곳', key: '먹이', x: 4.2 - n * 0.7, z: 0.5 + n * 0.8 }, { what: '굴', key: 'den', x: -9.8, z: -6.4, state: '성함' }],
  past: [{ a: '덮침', f: {}, b: { 먹음: 0.9, 아픔: 0.12 }, w: 2 }, { a: '덮침', f: { many: true }, b: { 먹음: 0.4, 아픔: 0.45 }, w: 2 }, { a: '덮침', f: { armed: true }, b: { 먹음: 0.4, 아픔: 0.5 }, w: 2 }, { a: '큰소리', f: {}, b: { 아픔: 0.8 }, w: 2 }, { a: '불곁', f: {}, b: { 아픔: 1 }, w: 3 }], ...o });
export const PLEA = { minds: true, dusk: 0.22, player: { x: 2, z: 4.2 }, look: { x: 2, z: 0 }, things: [
  { ...TOWER.things[0], x: -3.6, z: -2.2, rad: 1.5 }, ...HOMES, { kind: 'den', key: 'den', mat: 'stone', x: -9.8, z: -8.2, r: 1.7, h: 2, rad: 1.9, build: { den: true } },
  { kind: 'wall', mat: 'stone', x: -8.2, z: 1.2, r: 0.8, h: 1.2, rad: 1, build: { w: 1.6, d: 1.2, h: 1.25, rows: 2, nx: 2, nz: 1, taper: 0.25 } }, { kind: 'wall', mat: 'stone', x: 0.2, z: -1.6, r: 0.9, h: 1.3, rad: 1.4, build: { w: 2.4, d: 0.42, h: 1.3, rows: 4, nx: 3, nz: 1 } },
  human('chief', -0.9, { 안다침: 1, 아낌: 0.45, 앎: 0.9, 일: 0.6 }, { 경계: 0.45, 의지: 0.85, 주의: 0.6, 고집: 0.6, 다정: 0.75, 눈: 0.8 }, { look: 'chief', style: '하오', has: [{ ...GEAR.지팡이, at: 'grip' }], arm: { lift: 30, push: 110, throw: 150, hit: 90 }, things: [{ what: '밤', key: '늑대', n: 4 }], past: [PAST.마법쫓음] }),
  human('smith', -1.2, { 안다침: 0.7, 아낌: 0.9, 앎: 0.45, 일: 0.7 }, { 경계: 0.25, 의지: 0.95, 주의: 0.5, 고집: 0.7, 다정: 0.95 }, { look: 'smith', style: '반말', has: [{ ...GEAR.망치, at: 'belt' }], hp: 90, max: 90, past: [PAST.무기, PAST.때림, PAST.돌던짐], arm: { lift: 100, push: 230, throw: 420, hit: 190 } }),
  human('farmer', -1.9, { 안다침: 1.5, 아낌: 0.35, 앎: 0.6, 일: 0.6 }, { 경계: 0.95, 의지: 0.12, 주의: 0.75, 고집: 0.1, 다정: 0.5, 눈: 1.1 }, { look: 'farmer', style: '해요', has: [{ ...GEAR.바구니, at: 'back', holds: [GEAR.감자, GEAR.감자, GEAR.감자] }] }),
  beast(1, -11.6, 3.4, 0.98, 0.35, { inDen: 13, lair: 'wood', howl: true }), beast(2, -9.8, -6.6, 0.62, 0.6, { inDen: 14.4 }), beast(3, -12, 2.4, 0.85, 0.45, { inDen: 13.6, lair: 'wood' }), beast(4, -9.8, -6.4, 0.5, 0.8, { inDen: 15.6 }),
  { ...GEAR.횃불, x: 4.9, z: 3.7, a: 0.6 }, ...LAMPS.map(([x, z]) => lamp(x, z)), { ...well, x: 7.6, z: 4.2, r: 0.8 }, crate(10.6, 1.4, { face: 0.4 }), ...green([0, 2, 3, 4, 10], [[[4.4, 7], [6.2, 6.2]], [[9.4, 4.4], [11.6, 2.8]], [[-13.2, -9.4], [-12.9, -6.6]], [[4.9, -10.6], [7.4, -11.4]]]), ...[[-7.9, -5.2, 0], [-12.6, -0.4, 0], [1.3, -4.3, 1], [-5.6, 1.6, 0]].map((t, i) => tree(t, i + 20))] };
export const SCENES = {
  plea: PLEA,
  tower: TOWER,
  canyon: CANYON,
  ...RUINS,
  borrow: { player: { x: 1.9, z: 4.6 }, look: { x: 0, z: 0.4 }, things: [crate(0, 0, { burning: true, T: 240, eternal: true }), crate(3.6, 0.9, { face: 0.8 }), crate(4.3, 1.9, { face: 0.1 }), wolf(-1.6, -3.0, 1.5), wolf(-0.05, -3.6, -1.6), well, lamp(-3.4, 3.1), ...green(), ...FAR()] },
  self: { player: { x: -4.7, z: -0.2 }, look: { x: -6.3, z: -3.6 }, things: [wolf(-7.5, -6.4, 1.2), wolf(-6.0, -7.1, -1.9), well, lamp(-3.4, 3.1), crate(3.6, 0.9, { face: 0.8 }), crate(4.3, 1.9, { face: 0.1 }), ...green(), ...FAR()] },
  mixed: { player: { x: 2.3, z: 4.6 }, look: { x: 0.4, z: 0.4 }, things: [villager(-0.3, -1.9, 0), { ...wolf(0.95, -1.7, -1.5), W: 1, T: 22, alert: true, side: 1 }, { ...wolf(-1.4, -2.4, 1.2), W: 1, T: 22, alert: true, side: 1 }, pool(-6.6, 0.2, 1.5), pool(-8.6, 1.7, 1.2), crate(3.9, 0.9, { face: 0.8 }), crate(4.6, 1.9, { face: 0.1 }), well, lamp(-3.4, 3.1), ...green(), ...FAR()] },
  free: { player: { x: 0.4, z: 5 }, look: { x: 0, z: 0.4 }, things: [{ kind: 'tower', mat: 'stone', x: 3.4, z: -5.6, r: 1.1, h: 5.4, build: TOWER.things[0].build }, { kind: 'wall', mat: 'stone', x: -4.4, z: 1.2, r: 0.9, h: 1.5, build: { w: 2.6, d: 0.42, h: 1.5, rows: 4, nx: 4, nz: 1 } }, crate(-1.6, 0.6, { burning: true, T: 240, eternal: true }), crate(3.6, 0.9, { face: 0.8 }), crate(4.3, 1.9, { face: 0.1 }), crate(2.7, 1.8, { face: 0.5 }), wolf(-0.2, -3.2, 1.5), wolf(1.5, -3.9, -1.6), wolf(4.6, -2.6, 2.4), well, lamp(-3.4, 3.1), lamp(2.6, -2.2), pool(-4.4, -2.4, 1.5), villager(6.2, 3.6, -1), ...green(), ...FAR()] },
};
