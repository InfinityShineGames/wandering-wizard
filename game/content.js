// 내용 데이터(data/*.json — 엔진이 읽는 것)와 겉모습(view/look.json — 뷰만 읽는 것)을 받아
// 지금 게임 코드(main.js)가 쓰는 모양의 객체로 세운다. 세울 때 검사해서 틀리면 멈춘다.
// 식은 engine/0-base/expr.js, 효과 종류의 틀은 아래 EFFECT 하나에 있다. 새 종류만 코드에 더하고, 새 내용은 데이터에 더한다.
import { compile } from '../engine/0-base/expr.js';

export const FILES = ['spells', 'enemies', 'allies', 'meta', 'missions', 'reactions', 'relics', 'board', 'pieces', 'shop', 'activities'];

/** 효과 종류의 틀. 마법 하나에 걸리는 보정 m(MOD0 모양)이나 판 전체 gl에 값 v를 적용한다. */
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

/** 유물 효과에서 읽을 수 있는 값. c는 main.js가 피해마다 만드는 맥락 */
const RELIC_VARS = ['kind', 'tick', 'burning', 'chilled', 'boss', 'fullHp', 'villagers', 'waveKills', 'mason', 'purse'];
const relicEnv = (c) => ({ kind: c.kind || '', tick: !!c.tick, burning: !!c.burning, chilled: !!c.chilled, boss: !!c.boss, fullHp: !!c.fullHp,
  villagers: c.villagers || 0, waveKills: (c.run && c.run.waveKills) || 0, mason: (c.run && c.run.mason) || 0, purse: (c.run && c.run.purse) || 0 });

/** J: { 파일 이름: JSON }, look: view/look.json → main.js가 쓰는 객체들 */
export function build(J, look) {
  for (const f of FILES) if (!J[f]) fail(f, '파일이 없음');
  const L = (k) => look[k] || {};
  // 마법
  const SPELLS = {};
  for (const [id, s] of Object.entries(J.spells.spells)) {
    const w = `spells.${id}`; need(w, s, ['name', 'kind', 'cost', 'cd', 'stats']);
    const st = Object.entries(s.stats).map(([k, src]) => [k, expr(`${w}.stats.${k}`, src, ['lv'])]);
    const lk = L('spells')[id] || {};
    SPELLS[id] = { name: s.name, col: lk.col, hex: lk.hex, icon: lk.icon, kind: s.kind, cost: s.cost, cd: s.cd, ...(s.unlock != null ? { unlock: s.unlock } : {}), desc: s.desc,
      stats: (l) => Object.fromEntries(st.map(([k, f]) => [k, f({ lv: l })])) };
  }
  const withLook = (list, lk) => Object.fromEntries(Object.entries(list).map(([k, v]) => [k, { ...v, ...(lk[k] || {}) }]));
  const ENEMIES = withLook(J.enemies.enemies, L('enemies'));
  const ALLIES = withLook(J.allies.allies, L('allies'));
  const META = J.meta.upgrades.map((u) => { const c = expr(`meta.${u.id}.cost`, u.cost, ['lv']); return { ...u, cost: (l) => c({ lv: l }) }; });
  // 의뢰와 밤
  const NV = ['lv', 'day', 'w', 'k', 'boar', 'last', 'waves'], N = J.missions.night;
  const nWaves = expr('missions.night.waves', N.waves, ['lv', 'day']), nFrom = expr('missions.night.from_index', N.from_index, NV);
  const nHp = expr('missions.night.hp_mul', N.hp_mul, ['lv', 'day']);
  const spawns = N.spawns.map((s, i) => { const w = `missions.night.spawns[${i}]`; if (!J.enemies.enemies[s.enemy]) fail(w, `없는 적: ${s.enemy}`);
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
    const lk = L('relics')[id] || {}, o = { name: r.name, ...(lk.tag ? { tag: () => lk.tag } : {}), price: r.price, ...(r.shape ? { shape: r.shape } : {}), col: lk.col, desc: r.desc, ...(r.flag ? { flag: r.flag } : {}), art: lk.art };
    const hit = [];
    (r.effects || []).forEach((e, i) => {
      const ww = `${w}.effects[${i}]`; if (!RELIC_KIND.includes(e.kind)) fail(ww, `모르는 유물 효과: ${e.kind}`);
      const v = expr(ww, e.value, RELIC_VARS), when = e.when ? expr(ww, e.when, RELIC_VARS) : null;
      if (e.kind === 'add' || e.kind === 'mul') hit.push({ k: e.kind, v, when });
      else if (e.kind === 'max_hp') { const x = v({}); o.onAcquire = (api) => api.scaleWizardHp(x); o.onRemove = (api) => api.scaleWizardHp(1 / x); }
      else if (e.kind === 'wave_gold') o.onWaveEnd = (run) => v(relicEnv({ run }));
    });
    if (hit.length) o.mod = (c) => { const env = relicEnv(c); for (const h of hit) if (!h.when || h.when(env)) return { [h.k]: h.v(env) }; return null; };
    RELICS[id] = o;
  }
  // 판
  const B = J.board, SPECIAL = {};
  for (const [id, s] of Object.entries(B.special)) {
    const lk = L('special')[id] || {}, pe = pieceEffects(`board.special.${id}`, s.effects, ['kind', 'lv']);
    SPECIAL[id] = { name: s.name, tag: lk.tag, col: lk.col, desc: s.desc, apply: (m, kind) => pe.apply && pe.apply(m, 1, kind) };
  }
  const EQUIPS = {};
  for (const [id, e] of Object.entries(B.equips)) {
    if (!B.sides[e.side]) fail(`board.equips.${id}`, `없는 쪽: ${e.side}`);
    for (const sp of e.special || []) if (!SPECIAL[sp[2]]) fail(`board.equips.${id}`, `없는 특수 칸: ${sp[2]}`);
    EQUIPS[id] = { ...e, ...(L('equips')[id] || {}) };
  }
  const pieces = (list, lkAll, where) => Object.fromEntries(Object.entries(list).map(([id, p]) => {
    const lk = lkAll[id] || {}, pe = pieceEffects(`${where}.${id}`, p.effects, ['lv', 'kind']);
    return [id, { name: p.name, tag: (lv) => (lk.tags || [])[(lv || 1) - 1] ?? '', shape: p.shape, price: p.price, max: p.max, col: lk.col, desc: p.desc, art: lk.art,
      ...(pe.apply ? { apply: pe.apply } : {}), ...(pe.global ? { global: pe.global } : {}) }];
  }));
  for (const id of J.meta.start_equip) if (!EQUIPS[id]) fail('meta.start_equip', `없는 장비: ${id}`);
  for (const r of J.reactions.reactions) if (!['blast', 'mult', 'vuln'].includes(r.kind)) fail(`reactions.${r.id}`, `모르는 반응 종류: ${r.kind}`);
  return {
    ICON: look.icon, SKINS: look.skins, SPELLS, SPELL_MAX: J.spells.max_level, ENEMIES, ALLIES, META, CHAPTERS,
    REACTIONS: J.reactions.reactions.map((r) => ({ ...r, col: (L('reactions')[r.id] || {}).col })), SPELL_STATUS: J.reactions.status,
    RELIC_SLOTS: J.relics.slots, RELICS, SHOP: J.shop, BODY: B.body, SIDES: B.sides, SIDE_NAME: B.side_name, SPECIAL, EQUIPS,
    START_EQUIP: J.meta.start_equip, RUNES: pieces(J.pieces.runes, L('runes'), 'pieces.runes'), GEMS: pieces(J.pieces.gems, L('gems'), 'pieces.gems'),
    ACTIVITIES: J.activities.activities,
  };
}
