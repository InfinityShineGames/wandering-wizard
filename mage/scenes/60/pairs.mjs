// 검토 60(대원칙)의 뒤집은 짝. node scenes/60/pairs.mjs [이름 …]. 엔진은 읽기만 한다
// 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다
import { world, man, grip, rest, force, pose, go, carry, gulp } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
import { wild, scene, ground } from '../../engine/test/kit4.js';
import { home } from '../../engine/test/home.js';
import fs from 'node:fs';
import { make as common } from '../../engine/2-mind/common.js';
import { yard, one, live } from '../../engine/test/yard.js';
import { load } from '../../engine/0-land/load.js';
const L = Object.fromEntries(['brook', 'sky'].map((n) => [n, load(n)])),
  r = (v, n = 3) => (Array.isArray(v) ? v.map((x) => r(x, n)) : typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v),
  now = (w) => w.own.time.read.now(),
  all = (w, kind) => w.T.all().filter((o) => o.kind === kind),
  body = (w, key) => w.own.bodies.read.of(w.k(key)),
  /* 그 사람의 귀에 닿은 말 아닌 소리들 */ noises = (w, key) => (w.log[key] ?? []).flatMap((v) => v.heard ?? []).filter((h) => h.noise !== undefined && h.noise !== 'water').map((h) => h.loud),
  /* 겪은 만큼은 세운 뒤에 얹는다 */ mark = (w, kind, d) => w.own.things.do.turn(all(w, kind)[0].k, d),
  TURN = [0, Math.SQRT1_2, 0, Math.SQRT1_2];
// 처음 기억을 가진 사람 하나가 평평한 땅에 산다. first 놓을 것, body 몸, force 먼저 시킬 차례, mut 앎을 바꿈
const farm = ({ first = [], body: b = {}, force: f, h = 9, sky, kinds = {}, nature = {}, bed = 1, dung = '뒷거름' }) => {
  const { known: K, truth: B } = L.brook,
    lived = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url))),
    names = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름'];
  return home([man(1, [0, 0, 1], { ...(bed ? { at: { bed: 0 } } : {}), nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, ...nature }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, ...b } })], [{ kind: '침대', at: { p: [-3, 0, 2] } }, ...first], { ground: ground(() => 0, () => 0, { rain: '개울물' }), sky, start: h * 3600, ...(f ? { force: { 1: f } } : {}), more: { kinds: { ...Object.fromEntries(names.filter((n) => K.kinds[n]).map((n) => [n, K.kinds[n]])), ...kinds }, mats: B.mats, truth: B.kinds, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 } } }, known: { lived }, top: { stuff: B.stuff, ...(dung ? { dung } : {}), why: B.why } } });
};
const P = {
  두드림: ['사용자가 바란 장면(모루가 시끄러워 사람들이 불편해한다, 12-23). 망치로 모루를 5분 치고 3m 옆 사람이 듣는다. 짝: 같은 힘으로 사람을 친다. 짐작: 모루는 한 번도 안 들리고 사람을 치는 것은 들린다', () => {
    for (const hit of ['모루', '사람']) {
      const w = live(yard('sky', { first: [...(hit === '모루' ? [{ kind: '모루', at: { p: [0, 0, 0] } }] : []), { kind: '망치', at: { p: [0.4, 0, 0.8] } }], people: [one(1, [0, 0, 0.7], { dir: [0, -1] }), one(2, [3, 0, 0]), ...(hit === '사람' ? [one(3, [0, 0, 0])] : [])] }), {
        plans: { 1: [[grip([0.4, 0, 0.8], '망치'), { act: { do: 'force', with: { hand: 0 }, on: hit === '모루' ? { p: [0, 0, 0], like: '모루' } : { p: [0, 0, 0], face: 2 }, dir: [0, -1, 0], size: 1 }, for: 300 }, rest(9)]], 2: [[rest(9999)]], 3: [[rest(9999)]] },
      });
      w.run(320);
      const N = noises(w, 2);
      console.log(' ', hit, '| 3m 옆 사람의 귀에 닿은 소리', N.length, '번, 가장 큰 것', Math.max(0, ...N), '| 친 사람의 결과', JSON.stringify(w.did(1).map((d) => [d.do, d.sec, d.no ?? ''])), '| 보인 일', (w.log[2] ?? []).flatMap((v) => v.happened ?? []).length);
    }
  }],
  떨어짐: ['무게 6kg, 높이 1.5m가 같다. 짝: 떨어지는 것이 쇠인가 솜(천)인가, 바닥이 돌인가 짚인가. 짐작: 넷이 똑같은 크기로 들린다', () => {
    const cube = (mat, kg, dens) => ({ mat, parts: [{ block: [0, Math.cbrt(kg / dens) / 2, 0], h: Array(3).fill(Math.cbrt(kg / dens) / 2) }] }),
      M = L.sky.truth.mats;
    for (const [n, mat] of [['쇠', '쇠'], ['솜', '천']])
      for (const bed of ['돌', '마른풀']) {
        const w = scene([{ kind: '바닥', at: { p: [0, 0, 0] } }, { kind: '덩이', at: { p: [0, 1.7, 0] } }], { sky: { wind: 0 }, people: [man(1, [3, 0, 0])], plans: { 1: [[rest(9999)]] }, more: { mats: { 쇠: M.쇠, 천: M.천, 돌: M.돌 }, kinds: { 덩이: cube(mat, 6, M[mat].dens), 바닥: { mat: bed, parts: [{ block: [0, 0.1, 0], h: [0.6, 0.1, 0.6] }] } } } });
        const o = all(w, '덩이')[0];
        w.run(1);
        w.bench.sub.submit([['things.move', o.k, 1, w.T.of(o.k).at, { way: [[0, 1.7, 0]], from: now(w), v: 0, end: now(w) + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]]);
        w.run(12);
        console.log(' ', n, r(w.T.kg(o.k), 2) + 'kg', '바닥', bed, '| 들린 소리', JSON.stringify(noises(w, 1)), '멎은 높이', r(w.T.at(o.k, now(w)).p[1], 2));
      }
  }],
  바람쪽: ['4도, 바람 9m/s가 -x에서 +x로 분다. 짝: 1m 옆의 벽이 바람이 오는 쪽인가 가는 쪽인가, 없는가. 짐작: 몸의 추위와 빨래의 마름은 벽이 어느 쪽이든 똑같고, 바람이 물건을 미는 힘만 다르다', () => {
    for (const [n, x] of [['벽 없음', null], ['바람이 오는 쪽', -1], ['바람이 가는 쪽', 1]]) {
      const w = scene([{ kind: '빨래', at: { p: [0, 0, 1] }, s: { wet: 1 } }, { kind: '통', at: { p: [0, 0, -0.8] } }, ...(x === null ? [] : [{ kind: '벽', at: { p: [x, 0, 0], q: TURN } }])], { sky: { wind: 9, air: { day: 4, night: 4 } }, people: [man(1, [0, 0, 0], { body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } })], plans: { 1: [[pose('sit'), rest(99999)]] }, more: { kinds: { 빨래: { mat: '천', parts: [{ block: [0, 0.01, 0], h: [0.4, 0.01, 0.4] }] } } } });
      w.run(1);
      mark(w, '빨래', { wet: 1 });
      w.run(1199);
      const F = w.bench.from.currents(all(w, '통')[0].k).reduce((s, [, f]) => s + f[0], 0), W = all(w, '빨래')[0].s.wet ?? 0;
      w.run(2400);
      console.log(' ', n, '| 한 시간 뒤 추위', r(body(w, 1).g.cold, 1), '| 빨래의 20분 뒤 남은 물', r(W), '| 통을 미는 힘(N)', r(F, 2), '| 느낀 바람', w.bench.sense.near(w.k(1)).weather.wind);
    }
  }],
  그릇물: ['물 5kg과 기온 20도가 같다. 짝: 잔잔한 밤인가, 바람 12m/s의 한낮인가. 곁의 젖은 천도 함께. 짐작: 그릇의 물은 둘이 똑같이 준다. 천만 갈린다', () => {
    for (const [n, start, wind] of [['잔잔한 밤', 0, 0], ['바람 부는 한낮', 36000, 12]]) {
      const w = scene([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '물', n: 5, at: { in: 0 } }, { kind: '빨래', at: { p: [2, 0, 0] }, s: { wet: 1 } }], { sky: { wind, air: { day: 20, night: 20 }, damp: 8 }, more: { top: { start }, kinds: { 대야: L.brook.known.kinds.대야, 빨래: { mat: '천', parts: [{ block: [0, 0.01, 0], h: [0.3, 0.01, 0.3] }] } } } });
      mark(w, '빨래', { wet: 1 });
      const a = all(w, '물')[0].n, b = all(w, '빨래')[0].s.wet;
      w.run(1800);
      const c = all(w, '빨래')[0].s.wet ?? 0;
      w.run(9000);
      console.log(' ', n, '| 세 시간에 그릇에서 준 물(g)', r((a - (all(w, '물')[0]?.n ?? 0)) * 1000, 1), '| 반 시간에 천에서 준 몫', r(b - c));
    }
  }],
  잠김: ['10L 통에 물을 거의 안 먹는 고기 2kg. 짝: 함께 든 물이 0 · 0.04 · 0.06 · 0.3 · 6kg(고기가 다 잠기는 것은 6뿐이다). 짐작: 0.05kg을 넘는 순간 통째로 잠긴 것이 되어, 바닥에 깔린 물 한 홉과 가득한 물이 똑같이 썩음을 늦춘다', () => {
    for (const kg of [0, 0.04, 0.06, 0.3, 6]) {
      const w = scene([{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '고기', at: { in: 0 } }, ...(kg ? [{ kind: '물', n: kg, at: { in: 0 } }] : [])], { sky: { wind: 0, air: { day: 20, night: 20 }, damp: 19 }, more: { kinds: { 고기: { mat: '살코기', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.1] }] } }, mats: { 살코기: { dens: 1000, hard: 3e5, lead: 0.4, c: 3500, sip: 0.002, wick: 0.05 } }, truth: { 고기: { of: L.brook.truth.kinds.마.of ?? L.brook.truth.mats[L.brook.known.kinds.마.mat].of, guard: 0, leak: 0 } } } });
      w.run(60);
      const k = all(w, '고기')[0].k, B = w.bench.from.bath(k);
      w.run(6 * 3600);
      console.log(' ', '고기', r(w.T.kg(k), 2), 'kg에 물', kg, 'kg | 잠겼나', JSON.stringify(B), '| 여섯 시간에 썩은 몫', r(w.T.of(k).s.rot ?? 0, 5), '| 남은 물', r(all(w, '물')[0]?.n ?? 0, 3));
    }
  }],
  말뚝: ['모양 · 무게 · 재질이 같은 말뚝. 짝: 자료에 조각 하나로 적었나, 위아래 둘로 나눠 적었나. 짐작: 하나는 박히고 둘은 하나도 안 박힌다', () => {
    const K = more.kinds.말뚝, R = K.parts[0], [a, b] = R.rod, mid = a.map((v, i) => (v + b[i]) / 2),
      two = { ...K, parts: [{ ...R, rod: [a, mid] }, { ...R, rod: [mid, b] }] };
    for (const [n, kind] of [['한 조각', '말뚝'], ['두 조각', '두말뚝']]) {
      const w = world([man(1, [0, 0, 0])], [{ kind, at: { p: [0, 0, 0.5] } }, { kind: '망치', at: { p: [0.4, 0, 0] } }], { 1: [[grip([0.4, 0, 0], '망치'), force({ p: [0, 0, 0.5], like: kind, at: [0, 1.2, 0.5] }, [0, -1, 0], 1, 60, { with: 0 }), rest(9)]] }, { more: { ...more, kinds: { ...more.kinds, 두말뚝: two }, truth: { ...more.truth, 두말뚝: more.truth?.말뚝 ?? {} } } });
      w.run(90);
      console.log(' ', n, r(w.T.kg(all(w, kind)[0].k), 2) + 'kg | 1분 친 뒤 박힌 깊이(m)', r(-w.T.at(all(w, kind)[0].k, now(w)).p[1]), '| 결과', JSON.stringify(w.did(1).map((d) => [d.do, d.sec, d.no ?? ''])));
    }
  }],
  들보: ['모양 · 무게 · 재질이 같은 4m 들보를 두 받침에 걸치고 가운데에 돌 300kg을 얹는다. 짝: 자료에 조각 하나인가, 가운데에서 이은 둘인가. 짐작: 하나는 부러지고 둘은 안 부러진다. 조각이 둘이면 휘는지 아예 안 센다', () => {
    const R = (a, b) => ({ rod: [[a, 0.04, 0], [b, 0.04, 0]], r: 0.04 }), M = L.brook.truth.mats;
    for (const [n, parts] of [['한 조각', [R(-2, 2)]], ['두 조각', [R(-2, 0), R(0, 2)]]]) {
      const w = world([man(1, [0, 0, 4])], [{ kind: '굄', at: { p: [-1.8, 0, 0] } }, { kind: '굄', at: { p: [1.8, 0, 0] } }, { kind: '긴보', at: { p: [0, 0.5, 0] } }, { kind: '짐', at: { p: [3, 0, 3] } }], { 1: [[rest(9999)]] }, { more: { mats: { 나무: M.나무, 돌: M.돌 }, kinds: { 긴보: { mat: '나무', parts }, 굄: { mat: '돌', parts: [{ block: [0, 0.25, 0], h: [0.15, 0.25, 0.2] }] }, 짐: { mat: '돌', parts: [{ block: [0, 0.24, 0], h: [0.24, 0.24, 0.25] }] } } } });
      w.run(3);
      const s = all(w, '짐')[0], kg = w.T.kg(all(w, '긴보')[0].k);
      w.bench.sub.submit([['things.move', s.k, 1, s.at, { p: [0, 0.58, 0] }]]);
      w.run(6);
      console.log(' ', n, r(kg, 1) + 'kg | 돌', r(w.T.kg(s.k), 0), 'kg을 얹은 뒤 들보', all(w, '긴보').length, '토막, 돌의 높이', r(w.T.at(s.k, now(w)).p[1], 2));
    }
  }],
  등짐: ['60kg 돌을 등에 지고 5m를 간다. 짝: 성한 몸 · 앓음 60 · 두 팔이 다 상한 몸 · 버티느라 다 지친 팔. 짐작: 손으로 드는 힘은 셋이 줄지만 등에는 넷 다 똑같이 진다', () => {
    for (const [n, f] of [['성함', () => 0], ['앓음 60', (w) => w.own.bodies.do.ail(w.k(1), 60)], ['팔 상처 95', (w) => w.own.bodies.do.hurt(w.k(1), 'arm', 95)], ['지친 팔', (w) => w.own.bodies.do.bear(w.k(1), 0, now(w), 95)], ['힘이 반인 사람(견줄 것)', () => 0]]) {
      const w = world([man(1, [0, 0, 0], { strong: n[0] === '힘' ? 6 : 12, tall: 1.7 })], [{ kind: '돌짐', at: { p: [0, 0, 0.6] } }], { 1: [[rest(2), carry({ p: [0, 0, 0.6], like: '돌짐' }), go([5, 0, 0]), rest(99)]] }, { more: { kinds: { 돌짐: { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.28, 0.15, 0.07] }] } }, mats: { 돌: L.brook.truth.mats.돌 } } });
      f(w);
      const kg = w.T.kg(all(w, '돌짐')[0].k), lift = w.bench.from.grasp(w.k(1));
      w.run(120);
      console.log(' ', n, '| 돌', r(kg, 1), 'kg, 손으로 드는 힘', r(lift, 1), 'kg | 등에 졌나', all(w, '돌짐')[0].at.back === w.k(1), '| 간 데', r(w.at(1), 1), JSON.stringify(w.did(1).map((d) => [d.how ?? d.do, d.sec, d.no ?? ''])));
    }
  }],
  냄새: ['1.2m 앞의 다 썩은 마. 짝: 낮 · 캄캄한 밤 · 사이에 널벽 · 뒤에 놓인 천 밑. 바람은 그 사람 쪽으로 분다. 짐작: 낮에만 고약한 냄새가 오고, 안 보이는 셋은 아무 냄새도 없다', () => {
    const K = L.brook.known.kinds, T = L.brook.truth.kinds;
    for (const [n, start, X] of [['낮', 43200, []], ['캄캄한 밤', 0, []], ['널벽 너머', 43200, [{ kind: '벽', at: { p: [0.6, 0, 0], q: TURN } }]], ['덮개 밑', 43200, [{ kind: '덮개', at: { p: [1.2, 0.07, 0] } }]]]) {
      const w = scene([{ kind: '마', n: 3, at: { p: [1.2, 0, 0] }, s: { rot: 1 } }, ...X], { sky: { wind: 3, cover: start ? 0 : 1 }, people: [man(1, [0, 0, 0], { dir: [1, 0] })], plans: { 1: [[rest(9999)]] }, more: { top: { start }, kinds: { 마: K.마, 덮개: { mat: '천', parts: [{ block: [0, 0.01, 0], h: [0.5, 0.01, 0.5] }] } }, truth: { 마: T.마 } } });
      mark(w, '마', { rot: 1 });
      w.run(2);
      const v = w.bench.sense.round(w.k(1));
      console.log(' ', n, '| 마가 보이나', v.things.some((o) => o.like === '마' || o.i === 0), '| 고약한 냄새', JSON.stringify(v.things.filter((o) => o.look?.foul !== undefined).map((o) => o.look.foul)), '| 지각 어디엔가 foul', JSON.stringify([v, w.bench.sense.near(w.k(1))]).includes('foul'));
    }
  }],
  콩: ['7m 밖의 콩 한 알(지름 2cm). 짝: 놓여 있나, 1m 높이에서 떨어졌나. 짐작: 놓인 콩은 안 보이는데, 떨어진 콩은 무엇이 몇 알 떨어졌는지까지 안다. 일은 크기를 안 묻고 30m까지 보인다', () => {
    for (const fall of [0, 1]) {
      const w = scene([{ kind: '콩', at: { p: [0, fall, 7] } }], { sky: { wind: 0 }, people: [man(1, [0, 0, 0], { dir: [0, 1] })], plans: { 1: [[rest(9999)]] } }), o = all(w, '콩')[0];
      w.run(1);
      if (fall) w.bench.sub.submit([['things.move', o.k, 1, w.T.of(o.k).at, { way: [[0, 1, 7]], from: now(w), v: 0, end: now(w) + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]]);
      w.run(5);
      console.log(' ', fall ? '떨어짐' : '놓임', '| 눈에 보인 물건', JSON.stringify(w.bench.sense.round(w.k(1)).things), '| 눈앞에서 난 일', JSON.stringify((w.log[1] ?? []).flatMap((v) => v.happened ?? [])));
    }
  }],
  뒤: ['2m 앞에 어른이 서 있고, 4m 앞 그 바로 뒤에 무엇이 있다. 짝: 뒤의 것이 사람인가, 키와 굵기가 같은 통나무인가. 짐작: 통나무는 가려지고 사람은 얼굴까지 보인다', () => {
    for (const n of ['통나무', '사람']) {
      const w = scene([...(n === '통나무' ? [{ kind: '허수', at: { p: [0, 0, 4] } }] : [])], { sky: { wind: 0 }, people: [man(1, [0, 0, 0], { dir: [0, 1] }), man(2, [0, 0, 2]), ...(n === '사람' ? [man(3, [0, 0, 4])] : [])], plans: Object.fromEntries([1, 2, 3].map((i) => [i, [[rest(9999)]]])), more: { kinds: { 허수: { mat: '살', parts: [{ rod: [[0, 0, 0], [0, 1.6, 0]], r: 0.17 }] } } } });
      w.run(3);
      const v = w.bench.sense.round(w.k(1));
      console.log(' ', '뒤에', n, '| 보인 사람의 얼굴', JSON.stringify(v.people.map((q) => q.face ?? '모를 몸')), '| 보인 물건', JSON.stringify(v.things.map((o) => o.like ?? o.i)));
    }
  }],
  폭약: ['닫힌 나무 함 속의 화약 2kg(1초에 다 타고 1kg에 3MJ). 짝: 불을 붙였나, 안 붙였나, 같은 열의 장작인가. 짐작: 타서 없어질 뿐 함도 곁의 통도 꿈쩍 않고, 소리도 없다. 누르는 힘이라는 것이 없어서다', () => {
    const M = L.brook.truth.mats;
    for (const [n, mat, lit, open] of [['화약에 불', '화약', 1], ['화약 그대로', '화약', 0], ['같은 열의 땔감에 불', '굼뜬', 1], ['한데의 화약에 불(함 위에 놓음)', '화약', 1, 1], ['한데의 땔감에 불(함 위에 놓음)', '굼뜬', 1, 1]]) {
      const slow = { ...M.나무, heat: 3e6, char: 0.01 };
      const w = scene([{ kind: '함', at: { p: [0, 0, 0] } }, { kind: '가루', at: open ? { p: [0, 0.44, 0] } : { in: 0 } }, { kind: '통', at: { p: [0.6, 0, 0] } }], { sky: { wind: 0 }, people: [man(1, [3, 0, 0])], plans: { 1: [[rest(9999)]] }, light: lit ? [['가루', 0]] : [], more: { mats: { 화약: { ...slow, crit: 2000, last: 1 / 60 }, 굼뜬: slow }, kinds: { 가루: { mat, parts: [{ block: [0, 0.06, 0], h: [0.12, 0.06, 0.1] }] } } } });
      const p0 = w.T.at(all(w, '통')[0].k, now(w)).p;
      w.run(300);
      const h = all(w, '함')[0], g = all(w, '가루')[0];
      console.log(' ', n, '| 남은 가루', g ? r(w.T.kg(g.k), 2) + 'kg, 탄 몫 ' + r(g.s.burnt ?? 0, 2) : '없음', '| 함', h ? JSON.stringify([h.marks ?? '성함', all(w, '함').length + '조각', r(h.s.heat ?? 0, 0) + '도']) : '없음', '| 통이 간 거리', r(Math.hypot(...w.T.at(all(w, '통')[0].k, now(w)).p.map((v, i) => v - p0[i]))), '| 3m 옆에 들린 소리', JSON.stringify(noises(w, 1)));
    }
  }],
  빠른불: ['짐작 없이 만난 것이다(폭약을 한데서 태우다). 나무 함 위에서 10MJ가 탄다. 짝: 자료에 적힌 다 타는 동안이 1초 · 1분 · 5분. 함이 가장 뜨거웠을 때', () => {
    for (const last of [1 / 60, 1, 5]) {
      const w = scene([{ kind: '함', at: { p: [0, 0, 0] } }, { kind: '가루', at: { p: [0, 0.44, 0] } }], { sky: { wind: 0 }, light: [['가루', 0]], more: { mats: { 화약: { ...L.brook.truth.mats.나무, heat: 3e6, char: 0.01, crit: 2000, last } }, kinds: { 가루: { mat: '화약', parts: [{ block: [0, 0.06, 0], h: [0.12, 0.06, 0.1] }] } } } });
      let top = 0, n = 0;
      for (; n < 60 && all(w, '가루').length; n++) { w.run(60); top = Math.max(top, all(w, '함')[0]?.s.heat ?? 17); }
      console.log(' ', '다 타는 동안(분)', r(last, 2), '| 다 탄 때', n, '분째 | 함의 가장 높은 온도', r(top, 0));
    }
  }],
  탓: ['마를 처음부터 먹어 온 사람이 썩은 마를 먹고 앓는다. 짝: 먹은 것이 썩었나 성한가. 짐작: 앓은 탓이 「썩은 마」가 아니라 성한 마의 줄(열쇠)에 적힌다. 썩은 마의 줄은 안 생긴다', () => {
    for (const rot of [0, 0.9]) {
      /* 찌꺼기를 남기면 다른 고장(「섞임」)으로 세계가 서므로 뺐다 */ const w = farm({ bed: 0, dung: null, first: [{ kind: '마', n: 3, at: { p: [0.6, 0, 1] } }], body: { hunger: 60 }, force: [[grip([0.6, 0, 1], '마', 2), gulp({ hand: 0, like: '마' }, 2), rest(7200)]] });
      if (rot) mark(w, '마', { rot });
      w.run(3);
      const A = common({ ...L.brook.known, lived: JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url))) }).lore, look = w.bench.sense.near(w.k(1)).self.hands[0] ?? w.bench.sense.round(w.k(1)).things.find((o) => o.like === '마' || o.i === 1), seen = look?.look ?? look;
      w.run(7200);
      const m = w.mind(1), k = Object.fromEntries(Object.entries(m.know).filter(([q]) => /^(l )?e /.test(q)).map(([q, v]) => [q, Object.fromEntries(Object.entries(v).map(([g, x]) => [g, r(x, 1)]))]));
      console.log(' ', rot ? '썩은 마' : '성한 마', '| 눈과 코에 온 모습', JSON.stringify({ hue: seen?.hue, foul: seen?.foul, thin: seen?.thin }), '| 그 모습의 열쇠 e', A.same(A.kin({ like: '마', n: 1, look: seen }).i), ', 성한 마의 열쇠 e', A.same(A.kin({ like: '마', n: 1, look: {} }).i), '| 앓음', r(body(w, 1).sick, 0), '| 고친 앎', JSON.stringify(k));
    }
  }],
  섞임: ['짐작 없이 만난 고장이다(탓을 돌리다 세계가 섰다). 마른 찌꺼기가 든 그릇에 갓 난 찌꺼기 1kg이 생긴다. 짝: 앞에 든 것이 말랐나', () => {
    for (const sere of [0, 0.5]) {
      const w = live(yard('brook', { first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '뒷거름', n: 1, at: { in: 0 } }] }), { plans: {} }), o = all(w, '뒷거름')[0];
      if (sere) w.own.things.do.turn(o.k, { sere });
      const k0 = w.T.total();
      try { w.bench.sub.submit([['things.gain', { kind: '뒷거름', n: 1, s: {} }, w.T.of(o.k).at, '시험']], 0); console.log(' ', '앞의 것이 마른 만큼', sere, '| 는 무게(kg)', r(w.T.total() - k0, 4)); } catch (e) { console.log(' ', '앞의 것이 마른 만큼', sere, '| 멈춤:', e.message.slice(0, 90)); }
    }
  }],
  찌꺼기: ['짐작 없이 만난 장면이다. 마 셋을 둔 배고픈 사람이 둘을 먹은 뒤로는 제가 고른다. 짝: 마가 성했나 썩었나. 다섯 시간 동안 무엇을 삼키나', () => {
    for (const rot of [0, 0.9]) {
      const w = farm({ bed: 0, first: [{ kind: '마', n: 3, at: { p: [0.6, 0, 1] } }], body: { hunger: 60 }, force: [[grip([0.6, 0, 1], '마', 2), gulp({ hand: 0, like: '마' }, 2)]] }), N = {};
      if (rot) mark(w, '마', { rot });
      let min = 0, stop = '';
      try { for (; min < 300; min++) w.run(60); } catch (e) { stop = ' 멈춤: ' + e.message.slice(0, 80); }
      for (const d of w.did(1)) if (d.do === 'gulp' && d.n > 0) { const o = (N[d.act.what.like] ??= [0, 0]); o[0]++; o[1] = r(o[1] + d.n, 2); }
      console.log(' ', rot ? '썩은 마' : '성한 마', '|', min + '분' + stop, '| 삼킨 것 [번, 양]', JSON.stringify(N), '| 고픔', r(body(w, 1).g.hunger, 0), '앓음', r(body(w, 1).sick, 0), '| 남은 마', r(all(w, '마').filter((o) => o.at.gut === undefined).reduce((n, o) => n + o.n, 0), 2));
    }
  }],
  까닭모름: ['까닭을 알 수 없는 달라짐. 짝: 여기 앉아 있으니 분마다 추위가 0.6씩 더 느나, 0.6씩 더 풀리나. 짐작: 나빠진 데만 「여기가 그렇다」고 남고, 나아진 데는 아무것도 안 남는다', () => {
    for (const d of [0.6, -0.6]) {
      const w = farm({ bed: 0, force: [[pose('sit'), rest(9999)]], h: 11, body: { cold: d > 0 ? 20 : 80 } });
      w.run(5);
      const c0 = body(w, 1).g.cold;
      let had = 0, n = 0;
      for (let i = 0; i < 80 && body(w, 1).g.cold > 3; i++) { w.run(60); w.own.bodies.do.need(w.k(1), { cold: Math.max(-body(w, 1).g.cold, d) }); n++; if (w.mind(1).odd.cold) had++; }
      const m = w.mind(1);
      console.log(' ', d > 0 ? '나빠짐' : '나아짐', '| 추위', r(c0, 0), '→', r(body(w, 1).g.cold, 0), '| 추위가 「여기가 그렇다」로 남아 있던 분', had, '/', n, '| 마지막', JSON.stringify(m.odd));
    }
  }],
  닫힌함: ['뚜껑 닫힌 함. 처음 기억에 그 함이 있으나 속은 한 번도 못 봤다. 잠자리에서는 낮은 담에 가려 안 보인다. 짝: 속에 마가 들었나 비었나. 짐작: 열어 본 적 없는데 든 함으로만 간다. 가서 닫힌 함을 보면 빈 줄로 안다', () => {
    for (const n of [5, 0]) {
      const w = farm({ first: [{ kind: '함', at: { p: [1.5, 0, 2] } }, { kind: '낮은담', at: { p: [-1.6, 0, 2], q: TURN } }, ...(n ? [{ kind: '마', n, at: { in: 1 } }] : [])], kinds: { 낮은담: { mat: '나무', parts: [{ block: [0, 0.5, 0], h: [2, 0.5, 0.05] }] } }, body: { hunger: 70 }, h: 10 });
      const S = [];
      let near = 99;
      for (let i = 0; i < 240; i++) { w.run(5); const p = w.at(1); near = Math.min(near, Math.hypot(p[0] - 1.5, p[2] - 2)); if (i === 0) S.push(w.bench.sense.round(w.k(1)).things.map((o) => o.i)); }
      console.log(' ', n ? '마 다섯' : '빔', '| 처음 눈에 보인 것(몇째)', JSON.stringify(S), '| 함에 가장 가까이 간 거리', r(near, 1), '| 한 일', JSON.stringify(w.did(1).slice(0, 9).map((d) => [d.how ?? d.do, d.act.what?.like ?? d.act.pose ?? '', d.sec, d.no ?? ''])), '| 고픔', r(body(w, 1).g.hunger, 0));
    }
  }],
};
const only = process.argv.slice(2);
for (const [n, [guess, f]] of Object.entries(P)) {
  if (only.length && !only.includes(n)) continue;
  console.log(`# ${n}\n  ${guess}`);
  const t = Date.now();
  try { f(); } catch (e) { console.log('  멈춤:', (e.stack ?? e.message).slice(0, 500)); }
  console.log(`  (${r((Date.now() - t) / 1000, 1)}초)`);
}
void wild; void ground;
