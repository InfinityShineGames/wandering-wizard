// 내용 데이터(data/*.json)를 받아 엔진이 쓰는 모양으로 세운다. 세울 때 검사해서 틀리면 「파일 · 항목 · 까닭」을 말하고 멈춘다.
// 겉모습(view/look.json)은 뷰만 읽는다 — 여기서는 모른다.
// 식은 engine/0-base/expr.js, 효과 종류의 틀은 아래 EFFECT 하나에 있다. 새 종류만 코드에 더하고, 새 내용은 데이터에 더한다.
import { compile } from '../0-base/expr.js';
import { WM } from '../1-world/grid.js';
import { buildProgress, PROGRESS_FILES } from './progress-content.js';

export const FILES = ['spells', 'enemies', 'allies', 'meta', 'missions', 'reactions', 'relics', 'board', 'pieces', 'shop', 'activities', 'world', 'rules', ...PROGRESS_FILES];
/** 엔진만 읽는 파일 — full 메시지의 content(뷰가 이름 · 설명을 읽는 곳)에 싣지 않는다. 규칙 수치는 뷰가 읽을 곳이 없다 */
export const ENGINE_ONLY = ['rules'];

/** 효과 종류의 틀. 마법 하나에 걸리는 보정 m(board.js의 MOD0 모양)에 값 v를 적용한다. */
const EFFECT = {
  mul: (m, v) => { m.mul *= v; },
  burn: (m) => { m.add.burn = 1; },
  chill: (m) => { m.add.chill = 1; },
  range: (m, v) => { m.rMul *= v; },
  chain: (m, v) => { m.chainAdd += v; },
  cost: (m, v) => { m.costMul *= v; },
  split: (m, v) => { m.split = v; },
  echo: (m, v) => { m.echo = Math.max(m.echo, v); },
};
const GLOBAL = { max_mana: (gl, v) => { gl.maxManaAdd += v; } };
/** 유물의 효과 종류: 피해 계산 때(add · mul), 얻고 잃을 때(max_hp), 웨이브가 끝날 때(wave_gold) */
const RELIC_KIND = ['add', 'mul', 'max_hp', 'wave_gold'];
const FLAGS = ['noFalloff', 'echo'];
const SPELL_KINDS = ['fire', 'zap', 'earth', 'frost', 'projectile'];
const ACT_KINDS = ['offense', 'research', 'training', 'rest'];
const AI_KINDS = ['villager', 'melee', 'charge', 'archer', 'knight', 'den'];

class Bad extends Error {}
function fail(where, msg) { throw new Bad(`데이터 오류 — ${where}: ${msg}`); }
function expr(where, src, allowed) {
  let f; try { f = compile(src); } catch (e) { fail(where, `식 '${src}' — ${e.message}`); }
  for (const n of f.names) if (!allowed.includes(n)) fail(where, `식 '${src}'이 모르는 값 ${n}을 읽음 (읽을 수 있는 값: ${allowed.join(', ')})`);
  return f;
}
const need = (where, o, keys) => { for (const k of keys) if (o[k] === undefined) fail(where, `${k}가 없음`); };

/** 조각 · 칸의 효과 목록 → (m, lv, kind) 적용 함수와 (gl, lv) 판 전체 함수 */
function pieceEffects(where, effects, vars) {
  const local = [], global = [];
  (effects || []).forEach((e, i) => {
    const w = `${where}.effects[${i}]`;
    if (e.global) { if (!GLOBAL[e.kind]) fail(w, `판 전체 효과 종류가 아님: ${e.kind}`); global.push({ f: GLOBAL[e.kind], v: expr(w, e.value, vars) }); return; }
    if (!EFFECT[e.kind]) fail(w, `모르는 효과 종류: ${e.kind} (있는 것: ${Object.keys(EFFECT).join(', ')})`);
    local.push({ f: EFFECT[e.kind], v: e.value != null ? expr(w, e.value, vars) : null, when: e.when ? expr(w, e.when, vars) : null });
  });
  const apply = local.length ? (m, lv, kind) => { const env = { lv: lv || 1, kind }; for (const x of local) if (!x.when || x.when(env)) x.f(m, x.v ? x.v(env) : undefined); } : undefined;
  const glob = global.length ? (gl, lv) => { for (const x of global) x.f(gl, x.v({ lv, kind: '' })); } : undefined;
  return { apply, global: glob };
}

/** 유물 효과에서 읽을 수 있는 값. c는 hit.js가 피해마다 만드는 맥락 */
export const RELIC_VARS = ['kind', 'tick', 'burning', 'chilled', 'boss', 'fullHp', 'villagers', 'waveKills', 'mason', 'purse'];
const relicEnv = (c) => ({ kind: c.kind || '', tick: !!c.tick, burning: !!c.burning, chilled: !!c.chilled, boss: !!c.boss, fullHp: !!c.fullHp,
  villagers: c.villagers || 0, waveKills: c.waveKills || 0, mason: c.mason || 0, purse: c.purse || 0 });

// 규칙 수치(data/rules.json)의 모양 — 칸마다 값의 꼴. 'n' 수 · 'p' 수 둘([기본, 폭] · [x, z]) · 'up' 판 밖 강화 단계를 읽는 식 · [이름…] 그 이름들을 읽는 식.
// 칸이 빠지거나 꼴이 틀리면 세울 때 멈춘다(기본값 없음). _doc 칸은 설명이라 읽지 않는다. Rust wiz-base data/rules.rs의 타입과 같은 모양.
const n = 'n', p = 'p', up = 'up';
const AI_ROLL = { atk_cd: p, dmg: p, knock: n };
export const RULES_SHAPE = {
  wizard: { max_hp: up, max_mana: up, regen: up, power: up, speed: n, r: n, push_give: n, mana_per_s: n, heal_after: n, heal_per_s: n, down_t: n },
  units: { enemy_speed: p, think0: n, town_hp: up, townsfolk: { courage: p, atk: p, walk: p }, ally_step_pct: n, summon_spread: n },
  actors: { knock_decay: n, grow_rate: n, vanish_after: n },
  hit: { min_grow: n, boss_knock: n, quiet_below: n, retarget_d: n, retarget_p: n, blast_knock: n },
  status: { burn_every: n, slow_k: n, chill_t: n },
  missiles: { ball: { speed: n, y0: n, drop: n, r: n, clear: n, back: n }, arrow: { speed: n, r: n, y: n, extra: n } },
  spells: {
    min_cost: n, reach: n, action: n, cast_t: n,
    fire: { min_d: n, max_d: n, out: n, falloff: n, self: n, push: n, tree_core: n, tree_dmg: p, block_dmg: n, echo_t: n, echo_k: n, split_a: n, split_min: n, split_k: n },
    zap: { pick: n, hop: n, fall: n, push: n, miss_r: n, miss_dmg: n, miss_self: n },
    earth: { break_cost: n, pad: n, tree: n, smash: n, reach: n, action: n, cast_t: n },
  },
  control: { ts_up: n, ts_down: n, ts_stop: n },
  ai: {
    wander: { idle: p, p: n, walk: p }, flee: { every: n, k: n, cap: n },
    hunt: { retreat_hp: n, retreat_t: n, sight: n, blind: n, w_hurt: n, w_keep: n, w_knight: n, knight_d: n },
    villager: { think: p, sight: n, near: n, ally_r: n, ally_w: n, fighter_w: n, wiz_r: n, wiz_w: n, score: { ally: n, threat: n, hp: n, hp0: n }, bar: { fight: n, flee: n, idle: n },
      calm: n, reach: n, reach_in: n, fight_speed: n, ...AI_ROLL, flee_speed: n, flee_look: n, corner_d: n, cornered: n, corner_think: n, wary_walk: n, wary_r: n, idle_r: n },
    melee: { think: p, retreat_r: n, retreat_step: n, retreat_speed: n, reach: n, reach_in: n, ...AI_ROLL, wander_speed: n, wander_r: n },
    charge: { think: n, charge_d: p, los: n, windup: n, charge_t: n, charge_speed: n, cool: n, probe: n, ram: { tree: n, col: n, side: n }, stun: n, gore_r: n, gore_k: n, gore_knock: n,
      reach: n, atk_cd: n, knock: n, wander_speed: n, wander_r: n },
    archer: { think: n, sight_add: n, follow: n, kite: n, ...AI_ROLL, wander_speed: n, wander_r: n },
    knight: { think: n, sight: n, follow: n, reach: n, reach_in: n, atk_cd: n, dmg: p, knock: n, wander_speed: n, wander_r: n },
    den: { spawn_r: n },
  },
  world: { seed: n, house_clear: n, back_door_w: n, ruin: { gap: n, h: p }, trees: { tries: n, max: n, edge: n, road: n, inner: n, p: p, hp: n, height: n } },
  night: { first_wave: n, spawn_first: n, spawn_every: p, edge: { along: n, in: p }, player: p, villagers: p },
  offense: { player: p, lair: p, lair_first: n, guards: { at: p, span: p }, relic_bonus: n, equip_p: n },
  day: { relic_choices: n, research: { offers: n, free: n }, train_mana: n, equip_gold: n },
  load: { max_spells: n },
  board: { core: n, open: up },
  shop: { piece_sell: ['price', 'lv'], relic_sell: ['price'] },
};
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
/** 규칙 수치를 모양대로 검사하고 식을 세운다. ups: 판 밖 강화 이름들('up' 식이 읽는 값) */
function rulesOf(where, shape, v, ups) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) fail(where, '객체가 아님');
  const out = {};
  for (const [k, s] of Object.entries(shape)) {
    const w = `${where}.${k}`, x = v[k];
    if (x === undefined) fail(w, '없음');
    if (s === n) { if (!isNum(x)) fail(w, `수가 아님: ${JSON.stringify(x)}`); out[k] = x; }
    else if (s === p) { if (!Array.isArray(x) || x.length !== 2 || !x.every(isNum)) fail(w, `수 둘의 목록이 아님: ${JSON.stringify(x)}`); out[k] = x; }
    else if (s === up) out[k] = expr(w, x, ups);
    else if (Array.isArray(s)) out[k] = expr(w, x, s);
    else out[k] = rulesOf(w, s, x, ups);
  }
  return out;
}
/** 판 밖 강화 단계(m.lv) → 'up' 식이 읽는 값(사지 않은 강화는 0) */
export const levelsEnv = (C, lv) => Object.fromEntries(C.META.map((u) => [u.id, (lv && lv[u.id]) || 0]));
/** [기본, 폭] → 기본 + 난수 × 폭 */
export const roll = (R, [a, b]) => a + R.next() * b;

/** J: { 파일 이름: JSON } → 엔진이 쓰는 객체들 */
export function build(J) {
  for (const f of FILES) if (!J[f]) fail(f, '파일이 없음');
  // 마법
  const SPELLS = {};
  for (const [id, s] of Object.entries(J.spells.spells)) {
    const w = `spells.${id}`; need(w, s, ['name', 'kind', 'cost', 'cd', 'stats']);
    if (!SPELL_KINDS.includes(s.kind)) fail(w, `모르는 마법 종류: ${s.kind}`);
    const st = Object.entries(s.stats).map(([k, src]) => [k, expr(`${w}.stats.${k}`, src, ['lv'])]);
    SPELLS[id] = { circuit:s.circuit, hot:s.hot, name: s.name, kind: s.kind, cost: s.cost, cd: s.cd, ...(s.unlock != null ? { unlock: s.unlock } : {}), ...(s.mat != null ? { mat: s.mat } : {}),
      stats: (l) => Object.fromEntries(st.map(([k, f]) => [k, f({ lv: l })])) };
  }
  const units = (list, where) => Object.fromEntries(Object.entries(list).map(([k, v]) => {
    if (!AI_KINDS.includes(v.ai)) fail(`${where}.${k}`, `모르는 판단 종류: ${v.ai}`);
    need(`${where}.${k}`, v, ['hp', 'speed', 'atk', 'r', 'range', 'gold']);
    const o = { ...v };
    if (v.spawn != null) { if (!J.enemies.enemies[v.spawn]) fail(`${where}.${k}`, `없는 적: ${v.spawn}`); need(`${where}.${k}`, v, ['spawn_every', 'spawn_cap']); o.spawnCap = expr(`${where}.${k}.spawn_cap`, v.spawn_cap, ['lv']); }
    return [k, o];
  }));
  const ENEMIES = units(J.enemies.enemies, 'enemies');
  const ALLIES = units(J.allies.allies, 'allies');
  const META = J.meta.upgrades.map((u) => { const c = expr(`meta.${u.id}.cost`, u.cost, ['lv']); return { ...u, cost: (l) => c({ lv: l }) }; });
  // 의뢰와 밤
  const NV = ['lv', 'day', 'w', 'k', 'boar', 'last', 'waves'], N = J.missions.night;
  if (!ALLIES[N.townsfolk]) fail('missions.night.townsfolk', `없는 동료: ${N.townsfolk}`);
  const O = J.missions.offense; need('missions.offense', O, ['lair', 'guards', 'guard_count']);
  for (const k of ['lair', 'guards']) if (!ENEMIES[O[k]]) fail(`missions.offense.${k}`, `없는 적: ${O[k]}`);
  const nWaves = expr('missions.night.waves', N.waves, ['lv', 'day']), nFrom = expr('missions.night.from_index', N.from_index, NV);
  const nHp = expr('missions.night.hp_mul', N.hp_mul, ['lv', 'day']);
  const spawns = N.spawns.map((s, i) => { const w = `missions.night.spawns[${i}]`; if (!ENEMIES[s.enemy]) fail(w, `없는 적: ${s.enemy}`);
    return { enemy: s.enemy, count: expr(w, s.count, NV), when: s.when ? expr(w, s.when, NV) : null }; });
  const night = (M, d, weak) => {
    const base = { lv: M.lv, day: d }, W = nWaves(base), last = d === M.days, waves = [];
    for (let w = 0; w < W; w++) {
      const env = { lv: M.lv, day: d, w, k: weak ? N.weak_k : 1, boar: !!M.boar, last, waves: W };
      const list = spawns.filter((s) => !s.when || s.when(env)).map((s) => [s.enemy, s.count(env)]);
      waves.push({ list: list.filter((x) => x[1] > 0), from: N.from[nFrom(env) % N.from.length] });
    }
    return { waves, hpMul: nHp(base), boss: last };
  };
  const CHAPTERS = J.missions.chapters.map((c) => ({ ...c, night }));
  // 유물
  const RELICS = {};
  for (const [id, r] of Object.entries(J.relics.relics)) {
    const w = `relics.${id}`; need(w, r, ['name', 'price', 'desc']);
    if (r.flag && !FLAGS.includes(r.flag)) fail(w, `모르는 규칙: ${r.flag}`);
    const o = { name: r.name, price: r.price, ...(r.flag ? { flag: r.flag } : {}), reads: new Set() };
    const hit = [];
    (r.effects || []).forEach((e, i) => {
      const ww = `${w}.effects[${i}]`; if (!RELIC_KIND.includes(e.kind)) fail(ww, `모르는 유물 효과: ${e.kind}`);
      const v = expr(ww, e.value, RELIC_VARS), when = e.when ? expr(ww, e.when, RELIC_VARS) : null;
      for (const n of v.names) o.reads.add(n); if (when) for (const n of when.names) o.reads.add(n);
      if (e.kind === 'add' || e.kind === 'mul') hit.push({ k: e.kind, v, when });
      else if (e.kind === 'max_hp') { const x = v({}); o.onAcquire = (api) => api.scaleWizardHp(x); o.onRemove = (api) => api.scaleWizardHp(1 / x); }
      else if (e.kind === 'wave_gold') o.onWaveEnd = (c) => v(relicEnv(c));
    });
    if (hit.length) o.mod = (c) => { const env = relicEnv(c); for (const h of hit) if (!h.when || h.when(env)) return { [h.k]: h.v(env) }; return null; };
    RELICS[id] = o;
  }
  // 판
  const B = J.board, SPECIAL = {};
  for (const [id, s] of Object.entries(B.special)) {
    const pe = pieceEffects(`board.special.${id}`, s.effects, ['kind', 'lv']);
    SPECIAL[id] = { name: s.name, apply: (m, kind) => pe.apply && pe.apply(m, 1, kind) };
  }
  const EQUIPS = {};
  for (const [id, e] of Object.entries(B.equips)) {
    if (!B.sides[e.side]) fail(`board.equips.${id}`, `없는 쪽: ${e.side}`);
    for (const sp of e.special || []) if (!SPECIAL[sp[2]]) fail(`board.equips.${id}`, `없는 특수 칸: ${sp[2]}`);
    EQUIPS[id] = { ...e };
  }
  const pieces = (list, where) => Object.fromEntries(Object.entries(list).map(([id, p]) => {
    const pe = pieceEffects(`${where}.${id}`, p.effects, ['lv', 'kind']);
    return [id, { name: p.name, shape: p.shape, price: p.price, max: p.max, ...(pe.apply ? { apply: pe.apply } : {}), ...(pe.global ? { global: pe.global } : {}) }];
  }));
  for (const id of J.meta.start_equip) if (!EQUIPS[id]) fail('meta.start_equip', `없는 장비: ${id}`);
  const SL = J.meta.start_load; need('meta.start_load', SL, ['spells', 'equip']);
  for (const [s, id] of Object.entries(SL.spells)) { if (!B.sides[s]) fail('meta.start_load.spells', `없는 쪽: ${s}`); if (id && !SPELLS[id]) fail('meta.start_load.spells', `없는 마법: ${id}`); }
  for (const [s, id] of Object.entries(SL.equip)) { if (!B.sides[s]) fail('meta.start_load.equip', `없는 쪽: ${s}`); if (id && !EQUIPS[id]) fail('meta.start_load.equip', `없는 장비: ${id}`); }
  if (!Object.values(SL.spells).some(Boolean)) fail('meta.start_load.spells', '마법이 하나도 없음');
  if (!J.reactions.burn) fail('reactions.burn', '불탐 값이 없음');
  for (const r of J.reactions.reactions) if (!['blast', 'mult', 'vuln'].includes(r.kind)) fail(`reactions.${r.id}`, `모르는 반응 종류: ${r.kind}`);
  for (const a of J.activities.activities) if (!ACT_KINDS.includes(a.kind)) fail(`activities.${a.id}`, `모르는 활동 종류: ${a.kind}`);
  const WD = J.world; need('world', WD, ['materials', 'houses', 'ruins']);
  for (const H of WD.houses) if (!WD.materials[H.mat]) fail('world.houses', `없는 재질: ${H.mat}`);
  for (const s of Object.values(SPELLS)) if (s.kind === 'earth' && !WD.materials[s.mat]) fail('spells.earth', `대지가 세우는 재질(mat)이 없음: ${s.mat}`);
  const RULES = rulesOf('rules', RULES_SHAPE, J.rules, META.map((u) => u.id));
  const RUNES = pieces(J.pieces.runes, 'pieces.runes'), GEMS = pieces(J.pieces.gems, 'pieces.gems');
  const PROG = buildProgress(J, { size: WM, enemies: ENEMIES, spells: SPELLS, runes: RUNES, gems: GEMS, equips: EQUIPS, relics: RELICS });
  const L0 = Object.fromEntries(META.map((u) => [u.id, 0])), RW = RULES.wizard;
  /** 판 밖(의뢰 전)의 마법사 값 — 모든 강화를 0으로 계산한 것 */
  const START = { maxHp: RW.max_hp(L0), maxMana: RW.max_mana(L0), regen: RW.regen(L0), power: RW.power(L0), townMul: RULES.units.town_hp(L0) };
  return {
    RULES, START,
    NODES:J.spells.nodes, SPELLS, SPELL_MAX: J.spells.max_level, ENEMIES, ALLIES, META, CHAPTERS, TOWNSFOLK: N.townsfolk, OFFENSE: O,
    REACTIONS: J.reactions.reactions, SPELL_STATUS: J.reactions.status, BURN: J.reactions.burn,
    RELIC_SLOTS: J.relics.slots, RELICS, SHOP: J.shop, BODY: B.body, SIDES: B.sides, SPECIAL, EQUIPS,
    START_EQUIP: J.meta.start_equip, START_LOAD: SL, RUNES, GEMS, PROG,
    ACTIVITIES: J.activities.activities, WORLD: WD,
  };
}
