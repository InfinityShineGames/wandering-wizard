import { ACTS, SLOW, REACT } from './laws.js';
import * as sense from '../2-law/sense.js';
// 소유자와 나온 값과 법칙을 잇는다. 법칙마다 needs 에 적은 함수만 담아 건넨다
import { make as time } from '../1-world/1-own/time.js';
import { make as sky } from '../1-world/1-own/sky.js';
import { make as ground } from '../1-world/1-own/ground.js';
import { make as things } from '../1-world/1-own/things.js';
import { make as joins } from '../1-world/1-own/joins.js';
import { make as bodies } from '../1-world/1-own/bodies.js';
import { make as news } from '../1-world/1-own/news.js';
import { make as ledger } from '../1-world/1-own/ledger.js';
import { make as submitter } from '../1-world/3-submit/submit.js';
import { make as solid } from '../1-world/2-from/solid.js';
import { make as restsOf } from '../1-world/2-from/rests.js';
import { make as coversOf } from '../1-world/2-from/covers.js';
import { make as reach } from '../1-world/2-from/reach.js';
import { between } from '../0-kernel/sight.js';
import { bodyShape } from '../0-kernel/body.js';
import { make as firstOf } from '../1-world/2-from/first.js';
import { make as seeOf } from '../1-world/2-from/see.js';
// 묶음마다 제 자리에 불러오는 줄을 더한다
// 말과 사이:
import { make as mufflesOf } from '../1-world/2-from/muffles.js';
// 힘과 이어짐:
// 물과 불:
import { make as fire } from '../1-world/1-own/fire.js';
import { make as rainOf } from '../1-world/2-from/rain.js';
import { make as banksOf } from '../1-world/2-from/banks.js';
import { make as breezeOf } from '../1-world/2-from/breeze.js';
import { make as burnOf } from '../1-world/2-from/burn.js';
import { make as floatOf } from '../1-world/2-from/float.js';
// 만들기와 자람:
import { make as growth } from '../1-world/1-own/growth.js';
import { make as turnsOf } from '../1-world/2-from/turns.js';
// 병과 짐승:
const pick = (from, names, who) => {
  const o = {};
  for (const n of names) {
    const [m, f] = n.split('.');
    if (from[m]?.[f] === undefined) throw new Error(`${who}: 없는 함수 ${n}`);
    (o[m] ??= {})[f] = from[m][f];
  }
  return o;
};
export const wire = (land, { seed, strict }) => {
  const own = {
      time: time({ seed }),
      sky: sky(land),
      ground: ground(land),
      things: things(land),
      joins: joins(),
      bodies: bodies(),
      news: news(),
      ledger: ledger(),
      // 묶음마다 제 자리에 한 줄씩 더한다
      // 말과 사이:
      // 힘과 이어짐:
      // 물과 불:
      fire: fire(),
      // 만들기와 자람:
      growth: growth(),
      // 병과 짐승:
    },
    { truth, known } = land,
    T = own.things.read,
    S = solid({ things: T, ground: own.ground.read, joins: own.joins.read, bodies: own.bodies.read, known });
  S.watch(() => [own.ground.rev('floor'), own.joins.rev()]);
  const covers = coversOf(S),
    { rests, on, base, borne, gap, full } = restsOf({ things: T, floors: S.floors, ground: own.ground.read }),
    { find, can, pool } = reach({ things: T, bodies: own.bodies.read, blocks: S.blocks, time: own.time.read, kinds: known.kinds, ground: own.ground.read }),
    rain = rainOf({ things: T, blocks: S.blocks, rev: S.rev, ground: own.ground.read, sky: own.sky.read, truth, known }),
    banks = banksOf({ blocks: S.blocks, rev: S.rev, ground: own.ground.read }),
    breeze = breezeOf({ blocks: S.blocks, rev: S.rev, sky: own.sky.read }),
    burn = burnOf({ things: T, fire: { ...own.fire.read, rev: own.fire.rev }, time: own.time.read, blocks: S.blocks, sky: own.sky.read, breeze, known, truth }),
    float = floatOf({ things: T, bodies: own.bodies.read, ground: own.ground.read }),
    first = firstOf({ things: T, table: known.first ?? [], kinds: known.kinds }),
    see = seeOf({ things: T, ground: own.ground.read, blocks: S.blocks, walls: S.walls, rev: S.rev, covers, first, light: own.sky.read.light, /* 불의 빛 [{ p, W, of }]. 눈에 띄게 달라질 때만 새 목록을 준다 */ fires: burn.lights }),
    // 이 몸이 그 자세가 되면 차지할 모양
    up = (k, pose) => bodyShape(pose, own.bodies.read.of(k).tall, T.dry(k), truth.mats[known.kinds[T.of(k).kind].mat].dens),
    // 그것에 함께 손을 대고 있는 다른 이의 수
    others = (who, on) => own.bodies.read.all().filter((b) => b.k !== who && b.hands?.on === on).length,
    tied = (k) => own.joins.read.of(k).length > 0,
    clear = (a, b) => !between(S.blocks(), a, b),
    // 여러 소유자에서 나오는 값
    from = {
      up,
      tied,
      others,
      clear,
      walls: S.walls,
      leave: S.leave,
      blocks: S.blocks,
      floors: S.floors,
      covers,
      rests,
      full,
      borne,
      gap,
      on,
      base,
      find,
      can,
      pool,
      first,
      see,
      // 묶음마다 제 자리에 한 줄씩 더한다. 짓는 데 앞의 값이 필요하면 이 밑에서 from.이름 = … 으로 단다
      // 말과 사이:
      muffles: mufflesOf({ things: T, blocks: S.blocks }),
      // 힘과 이어짐:
      // 물과 불:
      rain,
      banks,
      breeze,
      burn,
      float,
      // 만들기와 자람:
      turns: turnsOf({ things: T, bodies: own.bodies.read, truth, known }),
      // 병과 짐승:
    },
    read = { ...Object.fromEntries(Object.entries(own).map(([k, o]) => [k, o.read])), from };
  delete read.ledger;
  const sub = submitter(own, { strict });
  /* 무엇이 바뀌면 부를지. 없는 이름을 적으면 조용히 안 불리므로 여기서 멈춘다 */ const changes = (n) => ['things.place', 'things.state', 'joins', 'ground'].includes(n) || ((m, f) => own[m]?.do[f] !== undefined)(...n.split('.'));
  const build = (L, name) => {
    for (const n of L.needs.on ?? []) if (!changes(n)) throw new Error(`${name}: 없는 바뀜 ${n}`);
    const may = new Set(L.needs.submit),
      gate = (ops, by, why) => {
        for (const [f] of ops) if (!may.has(f)) throw new Error(`${name}: needs 에 없는 제출 ${f}`);
        return sub.submit(ops, by, why ?? name);
      };
    return { ...L.make(pick(read, L.needs.read, name), gate, truth, known), needs: L.needs, feet: L.feet };
  };
  const react = REACT.map(([n, L]) => build(L, n));
  return { own, from, sub, acts: Object.fromEntries(Object.entries(ACTS).map(([k, L]) => [k, build(L, k)])), slow: SLOW.map(([n, L]) => build(L, n)), react, sense: build(sense, 'sense'), solid: S };
};
