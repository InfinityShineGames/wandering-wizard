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
import * as go from '../2-law/go.js';
import * as grip from '../2-law/grip.js';
import * as lay from '../2-law/lay.js';
import * as drop from '../2-law/drop.js';
import * as gulp from '../2-law/gulp.js';
import * as pose from '../2-law/pose.js';
import * as rest from '../2-law/rest.js';
import * as live from '../2-law/live.js';
import * as fall from '../2-law/fall.js';
import * as sense from '../2-law/sense.js';
// 몸짓의 이름 → 법칙. 쥐기 · 얹기 · 놓기는 방식으로 갈린다
const ACTS = { go, 'join.grip': grip, 'join.lay': lay, 'part.drop': drop, gulp, pose, rest };
export const lawOf = (g) => (g.how ? `${g.do}.${g.how}` : g.do);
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
  const own = { time: time({ seed }), sky: sky(land), ground: ground(land), things: things(land), joins: joins(), bodies: bodies(), news: news(), ledger: ledger() },
    { truth, known } = land,
    T = own.things.read,
    S = solid({ things: T, ground: own.ground.read, joins: own.joins.read, bodies: own.bodies.read, known });
  S.watch(() => [own.ground.rev('wall') + own.ground.rev('floor'), own.joins.rev()]);
  const covers = coversOf(S),
    { rests, on } = restsOf({ things: T, floors: S.floors, ground: own.ground.read }),
    { find, can, pool } = reach({ things: T, bodies: own.bodies.read, blocks: S.blocks, time: own.time.read, kinds: known.kinds, ground: own.ground.read }),
    first = firstOf({ things: T, table: known.first ?? [], kinds: known.kinds }),
    see = seeOf({ things: T, ground: own.ground.read, blocks: S.blocks, rev: S.rev, covers, first, light: own.sky.read.light, fires: () => [] }),
    // 이 몸이 그 자세가 되면 차지할 모양
    up = (k, pose) => bodyShape(pose, own.bodies.read.of(k).tall, T.dry(k), truth.mats[known.kinds[T.of(k).kind].mat].dens),
    tied = (k) => own.joins.read.of(k).length > 0,
    clear = (a, b) => !between(S.blocks(), a, b),
    from = { up, tied, clear, walls: S.walls, blocks: S.blocks, floors: S.floors, covers, rests, on, find, can, pool, first, see },
    read = { ...Object.fromEntries(Object.entries(own).map(([k, o]) => [k, o.read])), from };
  delete read.ledger;
  const sub = submitter(own, { strict });
  const build = (L, name) => {
    const may = new Set(L.needs.submit),
      gate = (ops, by, why) => {
        for (const [f] of ops) if (!may.has(f)) throw new Error(`${name}: needs 에 없는 제출 ${f}`);
        return sub.submit(ops, by, why ?? name);
      };
    return { ...L.make(pick(read, L.needs.read, name), gate, truth, known), needs: L.needs, feet: L.feet };
  };
  return { own, from, sub, acts: Object.fromEntries(Object.entries(ACTS).map(([k, L]) => [k, build(L, k)])), slow: [build(live, 'live')], fall: build(fall, 'fall'), sense: build(sense, 'sense'), solid: S };
};
