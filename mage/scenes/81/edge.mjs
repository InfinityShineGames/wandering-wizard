// 몸이 밀려 땅 끝을 넘을 때 세계가 서나, 무게가 맞나, 끝을 넘은 초마다 저장해 이어도 같은가. node scenes/81/edge.mjs [이름]
import { man, rest, pose } from '../../engine/test/kit.js';
import { scene, ground } from '../../engine/test/kit4.js';
import { K } from '../tmp/kit.mjs';
const kinds = Object.fromEntries(['침대', '옷', '양동이', '뒷거름', '오줌', '돌'].map((k) => [k, structuredClone(K.kinds[k])]));
const go = (name, { wind = 0, p = [0, 0, 0], at = {}, first = [], g, dead, more = [], sec = 60, init, tall, kg, body = {}, gut = 0, plan = [[rest(1e6)]] , stream, save } = {}) => {
  try {
    const opt = { sky: { air: { day: 20, night: 20 }, wind }, ground: g, more: { kinds, mats: structuredClone(K.mats), ...(stream ? { ground: { stream: { q: 3, slope: 0.0004, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02 } } } : {}) }, people: [man(1, p, { at, ...(tall ? { tall, kg } : {}), body: { hunger: 10, thirst: 10, tired: 5, sleepy: 5, gut, ...body } }), ...more], plans: { 1: plan, 2: [[rest(1e6)]] } };
    const w = scene(first, opt), T = w.own.things.read, k = w.k(1), now = () => w.own.time.read.now();
    init?.(w); if (dead) w.bench.sub.submit([['bodies.die', k, now(), 'breath']], k);
    const SAVES = []; const L = []; let worst = 0, gone = null, max = 0;
    for (let s = 1; s <= sec; s++) { w.run(1); if (save && s % save === 0) SAVES.push([s, JSON.stringify(w.save())]); worst = Math.max(worst, w.even()); if (!T.of(k)) { gone = s; break; } const q = T.at(k, now()).p; if (s <= 3 || s % Math.ceil(sec / 6) === 0) L.push(s + 's ' + T.pose(k) + ' ' + q.map((v) => v.toFixed(2)).join()); }
    w.run(30);
    /* 저장마다 이어 같은 때까지: 물건의 줄이 글자까지 같나 */ if (save) { const end = now(), all = (x) => JSON.stringify(x.own.things.read.all().map((o) => [o.k, o.kind, o.n, o.at, o.s])), want = all(w), bad = SAVES.filter(([, j]) => { const v = scene(first, { ...opt, saved: JSON.parse(j) }); v.run(end - v.own.time.read.now()); return all(v) !== want; }).map(([s]) => s); console.log(name, '저장', SAVES.length, '곳에서 이음, 다른 것', bad.length, bad.join()); }
    const b = w.own.bodies.read.of(k);
    console.log(name.padEnd(14), '| 어긋남', worst.toExponential(1), '| 떠남', gone ?? '-', '| 남은 물건', T.all().length, '| 상처', JSON.stringify(Object.fromEntries(Object.entries(b?.wounds ?? {}).map(([a, v]) => [a, Math.round(v)]))), '산', b?.alive, '|', L.join(' ; ').slice(0, 330));
  } catch (e) { console.log(name, '!! 섰다', e.stack.split('\n').slice(0, 5).join(' / ').slice(0, 600)); }
};
const lie = { pose: 'lie' }, back = (w) => { const T = w.own.things; T.do.move(w.k(2), 1, T.read.of(w.k(2)).at, { back: w.k(1) }); };
const river = ground((x) => (x > 1 && x < 5 ? -150 : 0), (x) => (x > 1 && x < 5 ? 130 : 0), { rain: '물', waters: [{ kind: '물', top: -20, flows: [0, 0, 1], runs: Array.from({ length: 32 }, (_, j) => [j * 32 + 18, 8]) }] });
const light = (w) => 0, deep = ground(() => -200, () => 200), S = {
  여린바람: { wind: 5 }, 바람30: { wind: 30 }, 센바람: { wind: 60 }, 아이센바람: { wind: 30, tall: 1.1, kg: 18 }, 누워센바람: { wind: 60, at: lie }, 숨진센바람: { wind: 60, at: lie, dead: 1 },
  끝에서: { wind: 60, p: [7.7, 0, 0] }, 끝에서업고: { wind: 60, p: [7.6, 0, 0], more: [man(2, [7, 0, 2], { tall: 1, kg: 16 })], init: back }, 끝침대: { wind: 80, p: undefined, at: { bed: 0 }, first: [{ kind: '침대', at: { p: [6.9, 0, 0] } }] },
  끝볼일: { wind: 60, p: [7.7, 0, 0], gut: 100 }, 끝숨짐: { wind: 60, p: [7.7, 0, 0], at: lie, dead: 1 }, 끝걷다: { wind: 60, p: [6, 0, 0], plan: [[{ act: { do: 'go', path: [[7.8, 0, 0]] } }, rest(1e6)]] },
  폭풍: { wind: 90, sec: 300 }, 폭풍끝: { wind: 90, p: [6.5, 0, 0], sec: 300 }, 폭풍끝업고: { save: 23, wind: 90, p: [6.5, 0, 0], sec: 300, more: [man(2, [7, 0, 2], { tall: 1, kg: 16 })], init: back }, 폭풍끝볼일: { wind: 90, p: [6.5, 0, 0], sec: 300, gut: 99.9 }, 폭풍끝숨짐: { wind: 90, p: [6.5, 0, 0], at: lie, dead: 1, sec: 300 }, 폭풍끝잠: { wind: 90, p: [6.5, 0, 0], at: lie, body: { sleepy: 90 }, sec: 300 }, 폭풍끝침대: { wind: 120, at: { bed: 0 }, p: undefined, first: [{ kind: '침대', at: { p: [6.4, 0, 0] } }], sec: 200 },
  강물산이: { g: river, stream: 1, p: [3, -0.3, 5], at: { pose: 'crawl' }, sec: 240, save: 13 }, 강물업고: { g: river, stream: 1, p: [3, -0.3, 5], at: { pose: 'crawl' }, sec: 240, save: 13, more: [man(2, [-3, 0, 2], { tall: 1, kg: 16 })], init: back }, 강물볼일: { g: river, stream: 1, p: [3, -0.3, 5], at: { pose: 'crawl' }, sec: 240, save: 13, gut: 99.9 }, 강물숨짐: { g: river, stream: 1, p: [3, -1.5, 5], at: lie, dead: 1, sec: 300 }, 강물서서: { g: river, stream: 1, p: [3, -1.5, 5], sec: 120 },
  깊은물숨짐: { g: deep, at: lie, dead: 1, sec: 120 }, 깊은물산이: { g: deep, at: { pose: 'crawl' }, sec: 120 }, 깊은물지친이: { g: deep, at: { pose: 'crawl' }, body: { tired: 100 }, sec: 400 }, 깊은물숨짐볼일: { g: deep, at: lie, dead: 1, gut: 100, sec: 120 }, 깊은물숨짐바람: { g: deep, at: lie, dead: 1, sec: 300, wind: 12 }, 얕은물숨짐: { g: ground(() => -30, () => 30), at: lie, dead: 1 },
};
for (const n in S) if (!process.argv[2] || process.argv[2].split(',').includes(n)) go(n, S[n]);
