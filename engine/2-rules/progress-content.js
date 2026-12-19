// 진행 데이터(PROGRESSION.md §9.1) — data/places · requests · actions · offers · knowledge · progress.json을 세우고 검사한다.
// 틀리면 「파일 · 항목 · 까닭」을 말하고 멈춘다(기본값 없음). content.js의 build가 부르고, 결과는 C.PROG에 둔다.
import { compile } from '../0-base/expr.js';

export const PROGRESS_FILES = ['places', 'requests', 'actions', 'offers', 'knowledge', 'progress'];
const PLACE_KINDS = ['village', 'shop', 'school'];
const GOALS = ['guard', 'raze'];
const END_ON = ['root', 'survive', 'targets'];
const SLOT_KINDS = ['wiz', 'town', 'both'];
/** 일 효과의 틀(코드). 새 종류만 코드에 더하고, 새 일은 데이터에 더한다 */
export const ACTION_EFFECTS = ['train_self', 'scout', 'train_folk', 'fortify', 'read_book', 'watch', 'rest', 'strike_root', 'raze'];
const SELL_TYPES = ['rune', 'gem', 'equip', 'book'];
const GRANTS = ['attack_time', 'news'];
const FROM = ['action', 'grown', 'relic'];

class Bad extends Error {}
function fail(where, msg) { throw new Bad(`데이터 오류 — ${where}: ${msg}`); }
const need = (where, o, keys) => { for (const k of keys) if (o[k] === undefined) fail(where, `${k}가 없음`); };
function expr(where, src, allowed) {
  let f; try { f = compile(String(src)); } catch (e) { fail(where, `식 '${src}' — ${e.message}`); }
  for (const n of f.names) if (!allowed.includes(n)) fail(where, `식 '${src}'이 모르는 값 ${n}을 읽음 (읽을 수 있는 값: ${allowed.join(', ')})`);
  return f;
}

/** 식이 읽을 수 있는 값 */
export const PLACE_VARS = ['fame', 'infamy', 'tut'];
export const REQUEST_VARS = ['fame', 'infamy', 'tut', 'trust'];
export const ACTION_VARS = ['fame', 'infamy', 'trust'];

/** J: 파일 이름 → JSON, ctx: {spells, runes, gems, equips, relics}(이미 세운 내용 — 이름 검사용) */
export function buildProgress(J, ctx) {
  for (const f of PROGRESS_FILES) if (!J[f]) fail(f, '파일이 없음');
  const P = J.progress; need('progress', P, ['clock', 'travel', 'rep', 'results', 'trust', 'budget', 'spells']);
  if (!Array.isArray(P.clock.slots) || !P.clock.slots.length) fail('progress.clock.slots', '칸 이름 목록이 비었음');
  if (!(P.travel.per_slot > 0)) fail('progress.travel.per_slot', '0보다 커야 함');
  for (const [k, r] of Object.entries(P.rep)) need(`progress.rep.${k}`, r, ['fame', 'infamy']);
  for (const [k, r] of Object.entries(P.results)) need(`progress.results.${k}`, r, ['fame', 'infamy', 'trust', 'ok']);
  for (const k of ['failed', 'abandoned']) if (!P.results[k]) fail('progress.results', `${k} 결과가 없음`);
  need('progress.spells', P.spells, ['learn', 'book_cap', 'book_step']);
  need('progress', P, ['attack', 'alone', 'folk']);
  if (!Array.isArray(P.attack.weights) || P.attack.weights.length !== P.clock.slots.length) fail('progress.attack.weights', '칸 수와 같은 길이여야 함');
  need('progress.alone', P.alone, ['defense', 'attack', 'lost', 'broken']);
  const AV = ['power', 'day', 'wall', 'folk', 'watch'];
  const alone = { defense: expr('progress.alone.defense', P.alone.defense, AV), attack: expr('progress.alone.attack', P.alone.attack, AV),
    lost: expr('progress.alone.lost', P.alone.lost, ['attack', 'defense']), broken: expr('progress.alone.broken', P.alone.broken, ['attack', 'defense']) };
  const budget = expr('progress.budget', P.budget, ['trust']);
  function checkItem(item, w) {
    const pool = { rune: ctx.runes, gem: ctx.gems, book: ctx.spells, relic: ctx.relics, equip: ctx.equips };
    if (!Object.hasOwn(pool, item.type) || !Object.hasOwn(pool[item.type], item.key)) fail(w, '없는 보상 ' + item.key);
  }
  const EVENTS = P.travel.events || [], ids = new Set();
  for (const e of EVENTS) {
    if (!e.id || ids.has(e.id) || !Number.isInteger(e.span) || e.span < 1 || !Number.isInteger(e.price) || e.price < 0 || (e.rep && !P.rep[e.rep])) fail('travel.events', '잘못된 길 위 사건');
    ids.add(e.id);
    if (e.item) checkItem(e.item, e.id);
  }
  // 장소
  const PLACES = {};
  for (const [i, p] of J.places.places.entries()) {
    const w = `places.places[${i}]`; need(w, p, ['id', 'name', 'kind', 'pos', 'open']);
    if (PLACES[p.id]) fail(w, `같은 id가 둘: ${p.id}`);
    if (!PLACE_KINDS.includes(p.kind)) fail(w, `모르는 장소 종류: ${p.kind}`);
    if (!Array.isArray(p.pos) || p.pos.length !== 2) fail(w, 'pos는 [x, y]');
    if (p.sight != null && !(Number.isFinite(p.sight) && p.sight > 0)) fail(w, '시야 거리 오류');
    if (p.terrain && (!Number.isInteger(p.terrain.trees) || p.terrain.trees < 0 || p.terrain.trees > ctx.size ** 2 || !Number.isInteger(p.terrain.seed))) fail(w, '나무 수 또는 지형 시드 오류');
    if (p.house != null && !J.world.houses[p.house]) fail(w, '시설 건물이 없음');
    for (const r of p.terrain?.ruins || []) {
      if (!J.world.materials[r.mat] || ![r.a0,r.a1,r.b0,r.b1].every(Number.isInteger) || r.a0 < 0 || r.b0 < 0 || r.a1 < r.a0 || r.b1 < r.b0 || r.a1 >= ctx.size || r.b1 >= ctx.size) fail(w, '잘못된 지형');
    }
    PLACES[p.id] = { terrain: p.terrain, id: p.id, name: p.name, kind: p.kind, look: p.look || null, pos: p.pos, open: expr(`${w}.open`, p.open, PLACE_VARS) };
  }
  if (!PLACES[J.places.start]) fail('places.start', `없는 장소: ${J.places.start}`);
  // 일
  const orders = new Map();
  for (const o of J.actions.orders) {
    if (typeof o.id !== 'string' || !o.id || orders.has(o.id) || !Number.isFinite(o.bias) || !Number.isFinite(o.radius) || o.radius < 0) fail('actions.orders','주민 지시 오류');
    orders.set(o.id,o);
  }
  const deployTrust = J.actions.deployTrust;
  if (!Number.isInteger(deployTrust) || deployTrust < 0 || deployTrust > 0xffffffff) fail('actions.deployTrust','신뢰 조건 오류');
  const ACTIONS = {};
  for (const [i, a] of J.actions.actions.entries()) {
    const w = `actions.actions[${i}]`; need(w, a, ['id', 'name', 'slots', 'span', 'cost', 'cond', 'effect']);
    if (!SLOT_KINDS.includes(a.slots)) fail(w, `모르는 슬롯: ${a.slots}`);
    if (!(a.span >= 1)) fail(w, 'span은 1 이상');
    const effect = a.effect.map((e, j) => { if (!ACTION_EFFECTS.includes(e.kind)) fail(`${w}.effect[${j}]`, `모르는 일 효과: ${e.kind}`); return { kind: e.kind, value: expr(`${w}.effect[${j}]`, e.value, ['trust', 'lv']) }; });
    const field = a.field, line = field?.line;
    if (field && (!!line === !!field.order)) fail(w,'건설 또는 수행 순서 중 하나 필요');
    if (field?.order && (!Array.isArray(field.order) || !Array.isArray(field.marks) ||
        !field.marks.every(m => Array.isArray(m) && m.length === 3 && typeof m[2] === 'string' &&
          m.slice(0,2).every(n => Number.isInteger(n) && n >= 0 && n < ctx.size*2)))) fail(w,'현장 좌표 오류');
    if (line && (!Number.isInteger(line.length) || line.length < 1 || line.length > ctx.size * 2 || !Number.isInteger(line.height) || line.height < 1 || line.height > 255 || !Number.isInteger(line.mat) || !J.world.materials[line.mat])) fail(w,'배치 규격 오류');
    if (field?.order && (!field.order.length || !field.order.every(i => Number.isInteger(i) && field.marks?.[i]) || !['trust','folk','train_self','read_book'].includes(field.bonus))) fail(w,'수행 순서 또는 보너스 오류');
    ACTIONS[a.id] = { field, id: a.id, name: a.name, slots: a.slots, span: a.span, cost: { gold: a.cost.gold || 0, budget: a.cost.budget || 0 }, cond: expr(`${w}.cond`, a.cond, ACTION_VARS), effect };
  }
  // 의뢰
  const REQUESTS = {}, order = [];
  for (const [i, r] of J.requests.requests.entries()) {
    const w = `requests.requests[${i}]`; need(w, r, ['id', 'name', 'place', 'cond', 'goal', 'power', 'wait', 'days', 'tell', 'ends', 'repeat', 'reward']);
    if (REQUESTS[r.id]) fail(w, `같은 id가 둘: ${r.id}`);
    if (!PLACES[r.place] || PLACES[r.place].kind !== 'village') fail(w, `마을이 아닌 장소: ${r.place}`);
    if (!GOALS.includes(r.goal)) fail(w, `모르는 목표: ${r.goal}`);
    if (!r.ends.length) fail(w, '끝 조건이 없음');
    for (const e of r.ends) { if (!END_ON.includes(e.on)) fail(w, `모르는 끝 조건: ${e.on}`); if (!P.results[e.result]) fail(w, `없는 결과: ${e.result}`); }
    if (r.opens) for (const id of r.opens) if (!ACTIONS[id]) fail(w, `없는 일: ${id}`);
    if (r.goal === 'raze') { if (!Array.isArray(r.targets) || !r.targets.length) fail(w, '부수기 의뢰에 targets(목표물 집 번호)가 없음'); for (const t of r.targets) if (!J.world.houses[t]) fail(w, `없는 집 번호: ${t}`); if (!r.ends.some((e) => e.on === 'targets')) fail(w, '부수기 의뢰에 targets 끝 조건이 없음'); }
    if (r.goal !== 'raze' && r.ends.some((e) => e.on === 'targets')) fail(w, 'targets 끝 조건은 부수기 의뢰에만');
    for (const item of r.loot || []) {
      checkItem(item, w);
      if (!r.ends.some(e => e.result === item.result && P.results[e.result].ok)) fail(w, '보상 조건이 성공 결과에 없음');
    }
    if (r.guards && (!ctx.enemies[r.guards.enemy] || !Number.isInteger(r.guards.count) || r.guards.count < 0)) fail(w, '잘못된 경비');
    for (const [a,b] of Object.entries(r.replace || {})) if (!ctx.enemies[a] || !ctx.enemies[b]) fail(w, '잘못된 적 교체');
    REQUESTS[r.id] = { loot: r.loot || [], guards: r.guards, replace: r.replace, id: r.id, name: r.name, place: r.place, cond: expr(`${w}.cond`, r.cond, REQUEST_VARS), goal: r.goal, power: r.power, wait: r.wait, days: r.days,
      tell: !!r.tell, ends: r.ends.map((e) => ({ on: e.on, result: e.result })), repeat: !!r.repeat, opens: r.opens ? [...r.opens] : null, reward: r.reward, tutorial: !!r.tutorial, targets: r.goal === 'raze' ? [...r.targets] : null };
    order.push(r.id);
  }
  const tutorial = order.filter((id) => REQUESTS[id].tutorial);
  if (tutorial.length !== 1) fail('requests', `튜토리얼 의뢰는 하나여야 함(지금 ${tutorial.length}개)`);
  if (REQUESTS[tutorial[0]].place !== J.places.start) fail('requests', '튜토리얼 의뢰는 places.start 마을에 있어야 함');
  // 내놓는 곳
  const OFFERS = {};
  for (const [i, o] of J.offers.offers.entries()) {
    const w = `offers.offers[${i}]`; need(w, o, ['place', 'sell', 'teach']);
    if (!PLACES[o.place]) fail(w, `없는 장소: ${o.place}`);
    const sell = o.sell.map((s, j) => {
      const ww = `${w}.sell[${j}]`; need(ww, s, ['type', 'key', 'price', 'cond']);
      if (!SELL_TYPES.includes(s.type)) fail(ww, `모르는 물건 종류: ${s.type}`);
      const pool = { rune: ctx.runes, gem: ctx.gems, equip: ctx.equips, book: ctx.spells }[s.type];
      if (!pool[s.key]) fail(ww, `없는 ${s.type}: ${s.key}`);
      return { type: s.type, key: s.key, price: s.price, cond: expr(ww, s.cond, ACTION_VARS) };
    });
    const teach = o.teach.map((t, j) => {
      const ww = `${w}.teach[${j}]`; need(ww, t, ['spell', 'price', 'span', 'cap', 'cond']);
      if (!ctx.spells[t.spell]) fail(ww, `없는 마법: ${t.spell}`);
      return { spell: t.spell, price: t.price, span: t.span, cap: t.cap, cond: expr(ww, t.cond, ACTION_VARS) };
    });
    OFFERS[o.place] = { place: o.place, sell, teach };
  }
  // 아는 것의 원인
  const KNOWLEDGE = J.knowledge.sources.map((s, i) => {
    const w = `knowledge.sources[${i}]`; need(w, s, ['id', 'from', 'grants']);
    const [kind, key] = String(s.from).split(':');
    if (!FROM.includes(kind) || !key) fail(w, `from은 action:<id> | grown:<이름> | relic:<id>: ${s.from}`);
    if (kind === 'action' && !ACTIONS[key]) fail(w, `없는 일: ${key}`);
    if (kind === 'relic' && !ctx.relics[key]) fail(w, `없는 유물: ${key}`);
    for (const g of s.grants) if (!GRANTS.includes(g)) fail(w, `모르는 앎: ${g}`);
    return { id: s.id, kind, key, grants: [...s.grants] };
  });
  need('progress.raze', P.raze, ['broken', 'guards', 'archers']);
  if (!(P.raze.broken > 0 && P.raze.broken <= 1)) fail('progress.raze.broken', '0보다 크고 1 이하여야 함');
  const raze = { broken: P.raze.broken, guards: expr('progress.raze.guards', P.raze.guards, ['power']), archers: expr('progress.raze.archers', P.raze.archers, ['power']) };
  return {
    ROAM: J.requests.roam, DEPLOY_TRUST: deployTrust, ORDERS: orders, EVENTS, START: J.places.start, PLACES, PLACE_ORDER: J.places.places.map((p) => p.id), ACTIONS, REQUESTS, REQUEST_ORDER: order, TUTORIAL: tutorial[0], OFFERS, KNOWLEDGE,
    SLOTS: [...P.clock.slots], TRAVEL: P.travel.per_slot, REP: P.rep, RESULTS: P.results, TRUST: P.trust, budget: (trust) => budget({ trust }), SPELLS: P.spells, ATTACK_W: [...P.attack.weights], ALONE: alone, FOLK: P.folk, RAZE: raze,
  };
}
