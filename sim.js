// 규칙 — 화면을 모른다. 바뀐 일은 events로만 알린다.
import { AMBIENT, MAT, LAW, CORES, CLOUD, STEP, FEEL, HEFT, STONE, BLOW, blow, forge, sizeOf, spellCost } from './laws.js'; import { HALL } from './ruins.js'; import { weigh } from './weight.js'; import { raise, reach, strike, blast, warm, massStep, block } from './mass.js'; import { thingStep, release, knock, task, put } from './thing.js'; import { route } from './path.js'; import { craft, attach, lay0, burden, bothHands, iron, fumble, carried, detach, spill } from './gear.js'; import { fireStep, drench, flameAt, scorch } from './fire.js'; import { meadow, soak } from './ground.js'; import { settle as wakeUp, live, overhear, stung, out } from './people.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Sim {
  constructor(scene) {
    this.time = 0; this.next = 1; this.bodies = []; this.events = []; this.casts = 0; this.infamy = 0; this.lastTrace = null;
    this.player = this.add({ kind: 'player', mat: 'flesh', x: scene.player.x, z: scene.player.z, r: 0.35, h: 1.6, hp: 100, max: 100, mana: 100 });
    this.goal = null;
    this.gorge = scene.gorge ?? null; for (const o of scene.things) o.make ? lay0(this, craft(this, o, o), o) : this.add(o); for (const a of [...this.bodies]) for (const h of a.has ?? []) this.equip(a, h);
    this.ruin = !!scene.ruin; this.wide = !!scene.wide; this.opened = false; if (scene.gen) { this.gen = this.add({ kind: 'gen', mat: 'stone', ...scene.gen, r: 0.55, h: 1.1 }); this.gen.core = scene.core; this.gen.aim = scene.aim; }
    if (!this.ruin && !this.gorge) this.grass = meadow(); this.flames = [];
    if (this.gorge) weigh(this, 0); this.minds = !!scene.minds; if (this.minds) { this.dusk = scene.dusk; wakeUp(this); }
  }
  add(o) {
    const m = MAT[o.mat];
    const b = { id: this.next++, y: 0, vx: 0, vz: 0, vy: 0, T: m.rest, Q: 0, W: 0, D: 0, fuel: m.fuel ?? 0, r: 0.4, h: 0.8, state: 'solid', alive: true, burning: false, why: 'world', ...o };
    if (b.mat === 'water' && !o.state) b.state = b.T < LAW.freeze ? 'ice' : 'liquid';
    this.bodies.push(b); if (b.build) raise(this, b); return b;
  }
  equip(a, h) { const { at = 'belt', holds = [], ...S } = h, b = craft(this, S, a); attach(this, b, a, at); for (const o of holds) attach(this, craft(this, o, a), b, 'in'); return b; }
  emit(type, d) { this.events.push({ type, t: this.time, ...d }); if (this.minds) overhear(this, type, d); }
  take() { const e = this.events; this.events = []; return e; }
  get foes() { return this.bodies.filter((b) => b.kind === 'wolf'); }

  get folk() { return this.bodies.filter((b) => b.kind === 'villager'); }
  // 감지: 가까운 차례로. 제 몸과 쏜 사람만 뺀다 — 늑대인지 사람인지는 구별하지 못한다.
  sensed(b, k, R = LAW.senseR) { return this.bodies.filter((o) => o !== b && o.alive && o.dead == null && o.id !== b.owner && !(b.trace && o.trace === b.trace) && !(carried(o) && !o.burning) && FEEL[k](o) && dist(o, b) < R + o.r).sort((p, q) => dist(p, b) - dist(q, b)); }

  // ---- 물성: 상태가 바뀌면 전기가 통하는 정도도 바뀐다
  g(b) {
    if (b.mat === 'water') return b.state === 'ice' ? LAW.iceG : b.state === 'steam' || b.state === 'mist' ? LAW.steamG : MAT.water.g;
    const m = MAT[b.mat]; return Math.min(1, m.g + m.gWet * b.W + (b.hp > 0 && (b.tool || b.holds || b.belt) && iron(this, b) ? 0.35 : 0)); // 쇠를 지니면 더 잘 통한다
  }
  heat(b, dT, why) {
    if (b.W > 0 && b.mat !== 'water' && dT > 0) { const w = b.W; b.W = Math.max(0, b.W - dT * 0.005); dT *= 1 - 0.75 * w; }
    b.T += dT / (MAT[b.mat].cap * (b.bulk ?? 1)); if (why) b.why = why;
  }
  // 겹쳐 있어 서로 통하는가. 물웅덩이 · 김은 넓이로 닿는다.
  touching(a, b) { if ((a.kind === 'river') !== (b.kind === 'river')) return false; return dist(a, b) < a.r + b.r * 0.6 + 0.08 && Math.abs(a.y - b.y) < 1.4; }

  // ---- 시전
  // 발생기는 자리도 방향도 바꾸지 못한다. 마나는 발생기의 것이다.
  launch(lines, traits) { const g = this.gen; return this.cast({ core: g.core, spec: traits && forge(traits), lines }, g.aim.x, g.aim.z, g.aim.ty, g); }
  // 구속과 확산: 크기가 바뀌고, 퍼지면 구름이 된다
  size(b, dt) { const g = sizeOf(b.mat, b.k); b.r += (g - b.r) * (1 - Math.exp(-(g > b.r ? CLOUD.grow : CLOUD.shrink) * dt)); if (!b.cloud && Math.abs(g - b.r) < 0.02) b.sizing = false; }
  shape(b, k) { b.k = k; b.sizing = true; b.cloud = k < 0; if (b.mat === 'water') { b.state = b.cloud ? 'mist' : b.T < LAW.melt ? 'ice' : 'liquid'; if (!b.cloud && !b.flying && b.state === 'liquid') this.pool(b); } if (b.cloud) { b.grav = 0; if (!b.flying) { b.landed = this.time; b.y = 0.3; b.rGoal = null; } } }
  cast(spell, tx, tz, ty = 0.8, p = this.player) {
    const cost = p === this.gen ? 0 : spellCost(spell);
    if (p.hp <= 0) return false; if (p === this.gen) p.mana = 0;
    if (p.mana < cost) { this.emit('nomana', {}); return false; }
    p.mana -= cost; this.casts++; if (p === this.player && p.holds) { const h = this.bodies.find((o) => o.id === p.holds); if (h && bothHands(h)) { put(this, p); this.emit('letgo', { x: p.x, z: p.z, name: h.name }); } } // 두 손이 차 있으면 먼저 놓는다
    let dx = tx - p.x, dz = tz - p.z; const d = Math.max(0.8, Math.hypot(dx, dz)); dx /= d; dz /= d; if (this.gorge && (spell.spec ?? forge(spell.traits ?? CORES[spell.core].traits)).k < 0) ty = Math.max(ty, 1.2);
    const c = spell.spec ?? forge(spell.traits ?? CORES[spell.core].traits), y0 = 1.45, len = Math.max(0.4, d - 0.6), V = c.k < 0 && p !== this.gen ? CLOUD.stop + CLOUD.drag * len : c.speed, tf = c.k < 0 && p !== this.gen ? Math.log(V / CLOUD.stop) / CLOUD.drag : len / V, arc = c.arc * (p.aim?.arc ?? 1) * Math.min(1.15, 0.25 + len * 0.1);
    const trace = { at: this.time, lines: spell.lines.map(() => null), log: [] }; this.lastTrace = trace;
    const b = this.add({
      kind: 'spell', mat: c.mat, T: c.T, Q: c.Q, D: c.D, A: c.A, r: c.r, h: c.r * 2, x: p.x + dx * 0.6, z: p.z + dz * 0.6, y: y0,
      vx: dx * V, vz: dz * V, vy: (ty - y0) / tf + (4 * arc) / tf, grav: (8 * arc) / (tf * tf),
      flying: true, mass: 1, blunt: c.blunt, k: c.k, core: spell.core ?? 'forged', lines: spell.lines, fired: spell.lines.map(() => false),
      seen: { cast: true, charge: false }, born: this.time, gone: 0, ruleAt: 0, trace, owner: p.id, why: 'self',
    });
    if (c.Q) b.seen.charge = false; // 처음부터 띤 전기는 「띠면」이 아니다
    b.q0 = c.Q; if (c.k < 0) this.shape(b, -1);
    this.emit('cast', { gen: p === this.gen, id: b.id, core: spell.core && !spell.traits ? spell.core : b.T > 90 ? 'ember' : b.Q ? 'spark' : b.T < 0 || b.mat === 'water' ? 'ice' : 'none', x: b.x, y: b.y, z: b.z });
    this.rules(b); return true;
  }
  note(b, text, why) {
    if (b.trace) { b.trace.log.push({ t: this.time - b.trace.at, text, why }); }
    this.emit('note', { id: b.id, x: b.x, y: b.y, z: b.z, text, why, own: !!b.trace });
  }

  // ---- 때 → 하는 일. 한 번에 한 줄씩, 조금 띄워 일어난다(눈으로 따라갈 수 있게).
  rules(b) {
    if (!b.lines || this.time < b.ruleAt) return;
    for (let i = 0; i < b.lines.length; i++) {
      const l = b.lines[i]; if (b.fired[i] || !l.acts.length) continue;
      const ok = l.when === 'dist' ? b.gone >= l.n : l.when === 'time' ? this.time - b.born >= l.n : FEEL[l.when] ? this.sensed(b, l.when).length > 0 : !!b.seen[l.when];
      if (!ok) continue;
      b.fired[i] = true; b.ruleAt = this.time + 0.14;
      if (b.trace && b.trace.lines[i] == null) b.trace.lines[i] = this.time - b.trace.at;
      this.emit('line', { id: b.id, line: i, x: b.x, y: b.y, z: b.z });
      for (const a of l.acts) { this.act(b, a, l); if (!b.alive) return; }
      return;
    }
  }
  near(b, r, skip) { return this.bodies.filter((o) => o !== b && o.alive && !o.hid && !o.flying && o !== skip && dist(o, b) < r + o.r * 0.6 && Math.abs(o.y - b.y) < 2.2); }
  act(b, a, l) {
    if (a === 'hot') a = 'heat'; // 특성 「고온」과 하는 일 「열을 낸다」는 같은 것이다
    this.emit('act', { id: b.id, act: a, x: b.x, y: b.y, z: b.z, r: b.r, state: b.state, mat: b.mat, q: b.Q, T: b.T });
    if (a === 'bind' || a === 'spread') { this.shape(b, a === 'bind' ? 1 : -1); this.note(b, a === 'bind' ? '뭉침' : '퍼짐', 'self'); return; }
    if (a === 'wet') { if (b.mat !== 'water') { b.mat = 'water'; b.T = clamp(b.T, -40, 90); this.shape(b, b.k ?? 0); } this.note(b, '물기를 머금음', 'self'); return; }
    if (a === 'swift') { b.A++; if (b.flying && !b.cloud && Math.hypot(b.vx, b.vz) < 75) { const f = BLOW.speed; b.vx *= f; b.vy *= f; b.vz *= f; b.grav *= f * f; } this.note(b, '빨라짐', 'self'); return; } // 같은 길을 더 빨리 간다
    if (a === 'dense') { b.D = Math.min(HEFT.cap, b.D + 1); if (!b.flying) for (const o of this.near(b, b.r + LAW.emitR)) if (o.mat !== 'water') this.load(o, 1); this.note(b, '무거워짐', 'self'); return; }
    if (a === 'heat' || a === 'cold') {
      const s = a === 'heat' ? 1 : -1;
      b.T += STEP[b.mat][s > 0 ? 'hot' : 'cold']; b.why = 'self';
      const R = b.r + LAW.emitR;
      for (const o of this.near(b, R)) if (o.pieces && b.at) warm(this, o, b.at, 0.7, b.T, 0.6);
      for (const o of this.near(b, R)) this.heat(o, s * LAW.emitT * 0.45 * clamp(1.15 - dist(o, b) / (R + 0.6), 0.2, 1), 'spell');
      this.states(b, 0);
    } else if (a === 'volt') { b.Q += LAW.emitQ; b.why = 'self'; b.seen.charge = true; } else if (a === 'burst') this.burst(b);
    else if (a === 'split') this.split(b);
    else if ((a === 'seek' || a === 'avoid') && FEEL[l.when]) { b.steer = { k: l.when, s: a === 'seek' ? 1 : -1, until: this.time + 2.6 }; if (b.flying && a === 'seek') { const v = Math.hypot(b.vx, b.vz), n = Math.min(v, 13); b.vx *= n / v; b.vz *= n / v; b.grav = 0; b.vy = 0; } }
  }
  // 밀도는 닿은 것에 옮겨 가 그것을 무겁게 한다
  load(o, n) { const was = o.D; o.D = Math.min(HEFT.cap, o.D + n); if (Math.floor(o.D + 0.01) > Math.floor(was + 0.01)) this.emit('heavy', { id: o.id, x: o.x, z: o.z, h: o.h }); }
  burst(b) {
    const R = 2.5; for (const o of this.near(b, R)) { if (o.hold || o.m) o.jolt = (o.jolt ?? 0) + 8 * b.mass * (1 + 0.5 * b.D) * HEFT.jolt; if (o.pieces) blast(this, o, b.at ?? [b.x, b.y, b.z], STONE.burst * b.mass * (1 + 0.5 * b.D), 1.5); }
    if (b.mat === 'water') {
      if (b.state === 'ice') {
        for (const o of this.near(b, R)) if (o.hp > 0) this.hurt(o, 17 * b.mass, 'ice', b, 3);
        if (b.flying) this.land(b, null); b.r = Math.max(b.r, 1.5 * Math.sqrt(b.mass)); b.spread = true;
      } else if (b.state === 'steam') { b.r *= 1.4; } else {
        if (b.flying) this.land(b, null);
        b.rGoal = LAW.poolR * 1.5 * Math.sqrt(b.mass); b.r = Math.max(b.r, 1);
        this.grass && soak(this.grass, b.x, b.z, R); for (const o of this.near(b, R + 0.4)) { this.wet(o, b.at ?? [b.x, b.y, b.z], R); if (o.hp > 0) this.push(o, b, 4); }
      }
    }
    if (b.Q > 5) for (const o of this.near(b, R + 0.2)) { o.Q += b.Q * 0.85 * this.g(o); this.emit('arc', { a: [b.x, b.y + 0.2, b.z], b: [o.x, o.y + 0.5, o.z] }); }
    if (Math.abs(b.T - AMBIENT) > 60 && b.mat === 'spark') for (const o of this.near(b, R)) { this.heat(o, (b.T - AMBIENT) * 0.5, 'spell'); if (o.hp > 0) this.hurt(o, 14 * b.mass, 'blast', b, 5); }
    this.emit('burst', { x: b.x, y: b.y, z: b.z, r: R, q: b.Q, T: b.T, mat: b.mat, state: b.state });
    if (b.mat === 'spark') this.kill(b);
  }
  split(b) {
    const made = this.bodies.filter((o) => o.kind === 'spell' && o.alive).length; if (made > 14) return;
    const a0 = Math.atan2(b.vz, b.vx); b.mass *= 0.55; b.r *= 0.82; if (b.rGoal) b.rGoal *= 0.75; if (b.mat === 'spark') b.Q *= 0.7;
    for (const s of [-1, 1]) {
      const c = { ...b, id: this.next++, fired: [...b.fired], seen: { ...b.seen } };
      if (b.flying) { const v = Math.hypot(b.vx, b.vz), a = a0 + s * 0.3; c.vx = Math.cos(a) * v; c.vz = Math.sin(a) * v; } else { const a = a0 + s * 1.57; c.x += Math.cos(a) * 1.5; c.z += Math.sin(a) * 1.5; }
      this.bodies.push(c);
    }
  }
  kill(b) { b.alive = false; if (carried(b)) detach(this, b); this.ways = null; }
  push(o, from, v) { const d = dist(o, from) || 1; o.vx += ((o.x - from.x) / d) * v; o.vz += ((o.z - from.z) / d) * v; }
  hurt(o, n, how, from, knock = 0) {
    if (!(o.hp > 0)) return; if (o.kind === 'villager' && how !== 'bite' && how !== 'swing') { this.infamy += Math.min(n, o.hp); o.byMe = true; } if (o.kind === 'wolf') o.grudge = this.time + 5; o.hp -= n; o.acc = (o.acc ?? 0) + n; o.alert = true; if (this.minds) stung(this, o, how, n, from); if (knock && from) this.push(o, from, knock); if (how !== 'tick') fumble(this, o, n);
    if (how !== 'tick') { this.emit('dmg', { id: o.id, x: o.x, z: o.z, n: Math.round(o.acc), how }); o.acc = 0; }
    if (o.hp <= 0) { o.hp = 0; o.dead = this.time; o.r *= 0.9; if (o.acc > 1) { this.emit('dmg', { id: o.id, x: o.x, z: o.z, n: Math.round(o.acc), how }); o.acc = 0; } this.emit('dead', { id: o.id, kind: o.kind, x: o.x, z: o.z }); }
  }
  // at에서 R까지 닿은 물
  wet(o, at, R = 1) {
    if (o.mat === 'water' || o.mat === 'spark') return; if (o.pieces) { if (!drench(this, o, o.F && o.R0 < 0.9 ? null : at, R)) return; if (o.W < 0.7) this.emit('wet', { id: o.id, x: o.x, z: o.z }); o.W = 1; return; }
    if (o.burning) { o.burning = false; o.T = Math.min(o.T, 45); this.emit('douse', { id: o.id, x: o.x, z: o.z, h: o.h }); }
    if (o.W < 0.7) this.emit('wet', { id: o.id, x: o.x, z: o.z }); o.W = 1;
  }

  // 돌에 닿은 것은 그 자리를 데우거나 식힌다. 물이나 얼음은 달군 돌을 갑자기 식힌다.
  touchMass(b, o) { if (Math.abs(b.T - AMBIENT) > 60 || b.mat === 'water') warm(this, o, b.at ?? [b.x, b.y, b.z], 0.55, b.T, b.mat === 'water' ? 0.5 : 0.75); }
  // 감지한 쪽으로 꺾거나 비켜 간다
  steer(b, dt) {
    const S = b.steer, seen = this.sensed(b, S.k, S.s > 0 ? LAW.seekR : 2.6); if (!seen.length) { if (S.s > 0 && b.flying && b.gone > 16) b.grav = LAW.gravity; return; }
    let o = seen[0]; if (S.s > 0) { const C = (b.trace.claim ??= {}); if (!S.id || !seen.some((q) => q.id === S.id)) { o = seen.slice().sort((p, q) => (C[p.id] ?? 0) - (C[q.id] ?? 0) || dist(p, b) - dist(q, b))[0]; S.id = o.id; C[o.id] = (C[o.id] ?? 0) + 1; if (!b.trace.told) { b.trace.told = 1; this.note(b, '방향을 꺾음', 'self'); } } o = seen.find((q) => q.id === S.id); }
    const a = Math.atan2(o.z - b.z, o.x - b.x);
    if (!b.flying) { if (this.time < S.until && b.mat === 'water') { b.x += Math.cos(a) * S.s * 2.2 * dt; b.z += Math.sin(a) * S.s * 2.2 * dt; } return; }
    const h = Math.atan2(b.vz, b.vx), v = Math.hypot(b.vx, b.vz); let d = ((a - h + Math.PI * 3) % (Math.PI * 2)) - Math.PI; if (S.s < 0) { if (Math.abs(d) > 1.3) return; d = d > 0 ? -1.5 : 1.5; }
    const n = h + clamp(d, -LAW.turn * dt, LAW.turn * dt); b.vx = Math.cos(n) * v; b.vz = Math.sin(n) * v; if (S.s > 0) { const D = dist(o, b), low = o.y + (o.mat === 'water' ? 0 : Math.min(0.7, o.h * 0.5)); b.vy = D > 1.15 ? clamp((1.95 - b.y) * 14, -7, 7) : ((low - b.y) * v) / Math.max(0.35, D - 0.35); } // 사이에 선 것을 넘어 내려꽂힌다
  }

  // ---- 날아가기 · 부딪히기
  fly(b, dt) {
    const v = Math.hypot(b.vx, b.vz), n = Math.max(1, Math.ceil((v * dt) / 0.12)), h = dt / n;
    for (let i = 0; i < n && b.flying && b.alive; i++) {
      if (b.sizing || b.cloud) { this.size(b, h); if (b.cloud) { const f = Math.exp(-CLOUD.drag * h); b.vx *= f; b.vz *= f; b.vy *= f; if (Math.hypot(b.vx, b.vz) < CLOUD.stop) { b.flying = false; b.landed = this.time; b.vx = b.vz = b.vy = 0; return; } } }
      if (b.steer) this.steer(b, h); b.vy -= b.grav * h; b.x += b.vx * h; b.z += b.vz * h; b.y += b.vy * h; b.gone += v * h;
      // 불꽃 속을 지나면 데워진다 — 마법도 예외가 아니다
      const singe = (o) => { b.T += (LAW.flameT - b.T) * (1 - Math.exp((-LAW.flameK * (b.cloud ? 5 * b.r : 1) * h) / MAT[b.mat].cap)); b.why = 'fire'; if (o && b.cloud && b.mat === 'water') this.wet(o, [b.x, b.y, b.z], b.r); }; // 안개는 불을 끈다
      for (const o of this.bodies) if (o.burning && o.alive && (!o.pieces || o.eternal) && dist(o, b) < o.r + b.r + 0.18 && b.y < o.h + LAW.flameH) singe(o); if (this.flames.length && flameAt(this, b.x, b.y, b.z, b.r)) { singe(null); if (b.cloud && b.mat === 'water') for (const o of this.near(b, b.r)) if (o.fire) this.wet(o, [b.x, b.y, b.z], b.r); }
      this.states(b, h);
      // 날아가는 마법끼리도 닿는다
      for (const o of this.bodies) if (o !== b && o.kind === 'spell' && o.flying && o.alive && o.trace !== b.trace && Math.hypot(o.x - b.x, o.y - b.y, o.z - b.z) < b.r + o.r + 0.15) { this.exchange(b, o); this.exchange(o, b); if (o.mat === 'spark') this.kill(o); if (b.mat === 'spark') { this.kill(b); return; } }
      let hit = null;
      for (const o of this.bodies) {
        if (o === b || !o.alive || o.hid || o.flying || o.id === b.owner || o.trace === b.trace && b.trace || (b.cloud && o.h < 0.7)) continue; // 구름은 낮은 것을 넘어간다
        if (o.pieces) { if (!b.cloud && reach(o, b)) { if (this.through(b, o)) continue; hit = o; break; } continue; }
        const flat = o.mat === 'water', up = o.m || o.kind === 'river' ? o.y : 0; if (o.lying || (up > 0 && b.y + b.r < up)) continue; const top = up + (flat ? (o.state === 'steam' ? 1.8 : 0.12) : o.h);
        if (dist(o, b) < o.r + b.r * 0.7 && b.y - b.r * 0.4 < top) { if (o.state === 'steam') { if (!b.fog) { b.fog = true; this.exchange(b, o); } continue; } hit = o; break; }
      }
      if (hit?.F && this.brush(b, hit)) hit = null; if (hit) { this.land(b, hit); return; }
      if (b.y - this.floor(b.x, b.z) <= b.r * 0.55) { this.land(b, null); return; }
      if (Math.hypot(b.x, b.z) > 24 || b.gone > 30) { this.kill(b); return; }
    }
  }
  // 잎은 무른 것이라 세게 날아온 것을 막지 못한다. 흔들리고, 뜨거우면 그을린다
  through(b, o) { const p = reach(o, b); if (p.sort !== 'leaf' || this.blow(b) < 6) return false; const S = (b.thru ??= new Set()); if (!S.has(p)) { S.add(p); b.vx *= 0.95; b.vz *= 0.95; this.emit('leaves', { id: o.id, x: b.x, y: b.y, z: b.z }); this.emit('rustle', { x: b.x, z: b.z }); } return b.gone < 29; }
  // 가벼운 것은 밀치고 지나간다. 무게의 비가 정한다
  brush(b, o) { const P = this.blow(b), v = Math.hypot(b.vx, b.vz, b.vy), m = (2 * P * 310) / (v * v || 1); if (!(m > o.kg * 1.6)) return false; const k = m / (m + o.kg), d = { x: b.vx / v, z: b.vz / v }, w = Math.min(9, v * k); this.exchange(b, o); knock(this, o, [d.x * w, 1.5, d.z * w]); b.vx *= k; b.vy *= k; b.vz *= k; return true; }
  blow(b) { return b.cloud || (b.mat === 'water' && b.state !== 'ice' && !b.A) ? 0 : blow(b.blunt ?? 0, b.k ?? 0, b.D, b.A ?? 0) * b.mass; }
  exchange(b, o) { // b가 o에 닿아 건네는 것
    if (b.D && o.mat !== 'water') this.load(o, b.D); if ((o.hold || o.m) && this.blow(b) > 4) o.jolt = (o.jolt ?? 0) + this.blow(b) * HEFT.jolt;
    if (Math.abs(b.Q) > 3) { o.Q += b.Q * this.g(o) * (b.mat === 'spark' ? 1 : 0.8); if (o.lines && o.seen && !o.seen.charge && b.Q * this.g(o) > 15) { o.seen.charge = true; o.why = 'spell'; this.note(o, '전기를 띰', 'spell'); } this.emit('arc', { a: [b.x, b.y, b.z], b: [o.x, o.y + Math.min(0.5, o.h * 0.5), o.z] }); }
    const d = b.T - (b.mat === 'spark' ? AMBIENT : o.T); if (Math.abs(d) > 20 && (b.mat === 'spark' || b.state === 'ice')) this.heat(o, d * 0.45, 'spell');
  }
  land(b, o) {
    const sp = Math.hypot(b.vx, b.vz); b.at = [b.x, b.y, b.z]; b.flying = false; b.seen.hit = true; b.hitId = o?.id ?? null;
    if (b.cloud) { b.landed = this.time; b.vx = b.vz = b.vy = 0; if (o) { if (o.mat !== 'water') this.heat(o, (b.T - AMBIENT) * 0.25, 'spell'); if (o.hp > 0) this.hurt(o, 6, 'touch', b, 1); } this.emit('hit', { id: b.id, x: b.x, y: b.y, z: b.z, state: b.state, mat: b.mat, core: b.core, q: b.Q, T: b.T, on: o?.kind ?? 'ground' }); return; }
    if (o) { this.exchange(b, o); if (b.mat === 'spark' && b.Q > 3) for (const w of this.bodies) if (w !== o && w.mat === 'water' && w.alive && !w.flying && w.state !== 'ice' && this.touching(w, o)) this.exchange(b, w); // 물에 선 것을 맞히면 물에도 흐른다
      if (o.pieces) { if (!b.lines?.some((l) => l.acts.length)) b.sink = this.time + 0.7; this.touchMass(b, o); const P = this.blow(b), v = Math.hypot(b.vx, b.vz) || 1; if (P > 4) strike(this, o, b.at, P, { x: b.vx / v, z: b.vz / v }); }
      { const P = this.blow(b); if (P > (this.minds ? 30 : 40)) { this.emit('smash', { x: b.x, y: b.y, z: b.z, P }); } }
      if (o.hp > 0) this.hurt(o, Math.max(this.blow(b), b.mat === 'water' ? 3 : 2), b.state === 'ice' ? 'ice' : 'touch', { x: b.x - b.vx, z: b.z - b.vz }, (b.mat === 'water' ? 2 : 1) + Math.min(7, this.blow(b) / 30)); }
    else if (this.minds && this.blow(b) > 30) this.emit('smash', { x: b.x, y: b.y, z: b.z, P: this.blow(b) });
    this.emit('hit', { id: b.id, x: b.x, y: b.y, z: b.z, state: b.state, mat: b.mat, core: b.core, q: b.Q, T: b.T, on: o?.kind ?? 'ground', onMat: o?.mat });
    if (o && o.mat !== 'water' && !o.pieces) { const d = dist(b, o) || 1; if (b.mat === 'water' && !(o.hp > 0)) { b.x = o.x + ((b.x - o.x) / d) * (o.r + 0.45); b.z = o.z + ((b.z - o.z) / d) * (o.r + 0.45); } }
    if (this.grass && b.T > 110 && b.mat !== 'water' && (!o || b.y < 0.7)) scorch(this, b.x, b.z, 0.45, b.T);
    b.vx *= 0.02; b.vz *= 0.02; b.vy = 0; b.y = b.base = this.floor(b.x, b.z); b.landed = this.time; if (b.base < 0 && b.mat === 'water') { if (b.state === 'liquid') { this.emit('splash', { x: b.x, y: b.base, z: b.z, r: 1 }); this.kill(b); return; } b.sink = this.time + 1; }
    if (b.mat === 'water') { if (b.state === 'liquid') this.pool(b); else if (b.state === 'ice') b.r = Math.max(b.r, LAW.chunkR * Math.sqrt(b.mass)); }
    void sp;
  }
  pool(b) { b.y = 0; b.flying = false; b.rGoal = b.rGoal ?? LAW.poolR * Math.sqrt(b.mass ?? 1); this.emit('splash', { x: b.x, z: b.z, r: b.rGoal }); if (this.grass) soak(this.grass, b.x, b.z, b.rGoal * 0.9); for (const o of this.near(b, b.rGoal)) this.wet(o, [b.x, 0.2, b.z], b.rGoal); if (b.at && b.at[1] > 0.6) for (const o of this.near(b, 1)) if (o.pieces) this.wet(o, b.at, 0.9); }

  // 흐르는 물을 식히면 구름은 그만큼 데워진다. 물기 있는 구름은 냉기를 많이 품고, 마른 구름은 적게 품는다.
  chill(b, o, dt) { const k = Math.max(0, 1 - (dist(o, b) / (b.r + 0.35)) ** 2), d = (b.T - o.T) * Math.min(0.5, CLOUD.heat * 1.25 * k * dt); o.T += d; o.why = 'spell'; b.T -= d / (b.mat === 'water' ? 14 : 0.6); }

  // ---- 상태: 온도가 역치를 넘으면 얼고 · 녹고 · 끓는다. 원인이 무엇이든 같다.
  states(b, dt) {
    if (b.mat !== 'water' || b.cloud) return; const was = b.state;
    if (b.kind === 'river') { b.T = Math.min(b.T, 90); b.state = b.state === 'ice' ? (b.T > LAW.melt ? 'liquid' : 'ice') : b.T < LAW.freeze ? 'ice' : 'liquid'; if (was !== b.state) this.emit('river', { id: b.id, to: b.state, x: b.x, y: b.y, z: b.z }); return; }
    if (b.state === 'ice' && b.T > LAW.melt) b.state = 'liquid';
    else if (b.state === 'liquid' && b.T < LAW.freeze) b.state = 'ice';
    else if (b.state === 'liquid' && b.T > LAW.boil) b.state = 'steam';
    else if (b.state === 'steam' && b.T < LAW.condense) b.state = 'liquid';
    if (was === b.state) return;
    const mine = b.why === 'self', by = mine ? '스스로 ' : b.why === 'fire' ? '불꽃에 ' : b.why === 'spell' ? '다른 마법에 ' : '';
    this.emit('state', { id: b.id, from: was, to: b.state, x: b.x, y: b.y, z: b.z, r: b.r });
    if (was === 'ice') { if (b.seen) b.seen.melt = true; this.note(b, by + '녹음', b.why); }
    if (b.state === 'ice') { if (b.seen) b.seen.freeze = true; this.note(b, by + '얼어붙음', b.why); if (!b.flying) { b.rGoal = null; } }
    if (b.state === 'steam') { if (b.seen) b.seen.boil = true; this.note(b, by + '끓어 김이 됨', b.why); b.rGoal = LAW.steamR * Math.sqrt(b.mass ?? 1); if (b.flying) { b.flying = false; b.seen.hit = b.seen.hit ?? false; } b.vx *= 0.15; b.vz *= 0.15; b.y = 0.3; }
    if (was === 'steam') { b.y = 0; b.r = Math.max(0.6, b.r * 0.5); }
    if (b.state === 'liquid') { if (b.flying) { b.vx *= 0.76; b.vz *= 0.76; b.grav = LAW.gravity; } else this.pool(b); }
    void dt;
  }

  step(dt) {
    this.time += dt; const L = LAW, list = this.bodies;
    for (const b of [...list]) if (b.flying && b.alive) { this.fly(b, dt); if (b.alive) this.rules(b); }
    for (const b of list) {
      if (!b.alive || b.flying) continue; if (b.still && !b.hid && !b.burning && !(b.W > 0) && !(b.Q > 0) && !(b.D > 0) && !b.glow && Math.abs(b.T - AMBIENT) < 0.5) continue; const m = MAT[b.mat];
      if (b.kind === 'spell') { if (b.sink && this.time > b.sink) { if (b.base < 0) this.emit('splash', { x: b.x, y: b.base, z: b.z, r: 0.6 }); this.kill(b); continue; } this.states(b, dt); this.rules(b); if (b.steer && b.alive) this.steer(b, dt); }
      if (b.kind !== 'spell' && b.mat === 'water') this.states(b, dt);
      if (b.F) { thingStep(this, b, dt); if (!b.alive || b.hid === 'move') continue; } else if (b.pieces) massStep(this, b, dt);
      if (b.rGoal) b.r += (b.rGoal - b.r) * Math.min(1, dt * 5);
      if (b.cloud) { if (this.grass && b.mat === 'water' && b.y < 1 && this.time > (b.soakAt ?? 0)) { b.soakAt = this.time + 0.5; soak(this.grass, b.x, b.z, b.r * 0.8); } // 퍼진 덩이는 그 자리에 머물며 품은 것을 모두 데우거나 식힌다
        this.size(b, dt); this.rules(b); const wait = b.fired.some((f, i) => !f && b.lines[i].acts.length); for (const o of this.near(b, b.r)) { if (o.mat === 'spark' || o.kind === 'gen') continue; if (o.pieces) { warm(this, o, [b.x, Math.max(0.6, b.y), b.z], b.r, b.T, Math.min(1, CLOUD.heat * dt * 0.8)); if (b.mat === 'water') this.wet(o, [b.x, b.y, b.z], b.r); if (b.D) this.load(o, b.D * dt * 0.45); if (b.mat === 'water' || !o.F) continue; } if (b.mat === 'water') this.wet(o); if (b.D && o.mat !== 'water') this.load(o, b.D * dt * 0.45); if (o.kind === 'river') { this.chill(b, o, dt); continue; } o.T += ((b.T - o.T) * CLOUD.heat * dt) / MAT[o.mat].cap; o.why = 'spell'; } b.T += (AMBIENT - b.T) * CLOUD.cool * dt;
        if (this.time - b.landed > CLOUD.life + (wait ? 0.4 : 0)) this.kill(b); if (b.Q > 0) b.Q = Math.max(0, b.Q - b.Q * L.leak * dt); continue;
      }
      if (b.mat === 'spark') { if (this.time - b.landed > (b.fired.every((f, i) => f || !b.lines[i].acts.length) ? 0.15 : 1.6)) this.kill(b); continue; }
      // 불
      if (!b.pieces && !b.burning && b.fuel > 0.02 && b.T > (m.ignite ?? 1e9) && b.W < 0.5) { b.burning = true; this.emit('ignite', { id: b.id, x: b.x, z: b.z, h: b.h }); }
      if (b.burning && !b.pieces) {
        b.T += (240 - b.T) * dt * 1.5; if (!b.eternal) b.fuel -= (b.burnFuel ?? m.burnFuel) * dt; b.W = Math.max(0, b.W - 0.3 * dt);
        if (m.burnDmg && b.hp > 0) this.hurt(b, m.burnDmg * dt, 'tick');
        if (b.fuel <= 0.02) { b.burning = false; b.T = 60; this.emit('burnt', { id: b.id, x: b.x, z: b.z }); if (b.mat === 'wood') this.kill(b); if (b.hold) this.emit('break', { id: b.id, kind: b.kind, mat: b.mat, x: b.x, y: b.h * 0.5, z: b.z, by: 'fire', h: b.h, r: b.r }); }
        for (const o of this.near(b, b.r + 0.55)) if (o !== b && !o.burning && !o.pieces) { const k = o.mat === 'water' ? 0.5 : 0.16; o.T += ((L.flameT - o.T) * k * dt * (1 - 0.7 * o.W)) / MAT[o.mat].cap; o.why = 'fire'; }
      } else if (!b.burning) b.T += (m.rest - (b.mat === 'flesh' ? L.wetCool * b.W : 0) - b.T) * L.drift * (b.kind === 'river' ? (b.state === 'ice' ? 0.6 : 1.6) : b.mat === 'water' && b.state === 'steam' ? 3 : 1) * dt * (b.mat === 'flesh' ? 5 : 1);
      if (b.basin) b.W = 1; else if (b.W > 0) b.W = Math.max(0, b.W - (L.dry + Math.max(0, b.T - 40) * 0.002) * dt);
      if (b.Q > 0) b.Q = Math.max(0, b.Q - b.Q * L.leak * dt - 0.5 * dt);
      if (b.D > 0) b.D = Math.max(0, b.D - HEFT.leak * dt); if (b.damp && !b.burning) b.W = Math.min(1, b.W + b.damp * dt); // 물보라를 맞는 것은 다시 젖는다
      // 물에 닿으면 젖는다
      if (b.mat === 'water' && b.state !== 'ice' && b.kind !== 'river') for (const o of list) if (o !== b && o.alive && !o.flying && o.mat !== 'water' && o.mat !== 'spark' && this.touching(b, o)) { if (b.state === 'liquid') { if (o.W < 0.95) this.wet(o, [b.x, 0.1, b.z], b.r); } else o.W = Math.min(0.75, o.W + dt * 0.8); }
      if (b.mat === 'water' && b.T > 100 && b.state === 'liquid') this.states(b, dt);
    }
    // 전기는 닿아 있는 것끼리 통하는 만큼 흐른다
    if (list.some((b) => Math.abs(b.Q) >= 0.5)) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]; if (!a.alive || !b.alive || a.flying || b.flying || Math.abs(a.Q - b.Q) < 1 || !this.touching(a, b) && !this.touching(b, a)) continue;
      const f = (a.Q - b.Q) * Math.min(this.g(a), this.g(b)) * L.conduct * dt, Ca = MAT[a.mat].C ?? 1, Cb = MAT[b.mat].C ?? 1;
      a.Q -= f / Ca; b.Q += f / Cb; const to = f > 0 ? b : a, fr = f > 0 ? a : b;
      if (to.lines && to.seen && !to.seen.charge && to.Q > 15) { to.seen.charge = true; this.note(to, '전기를 띰', 'spell'); }
      if (Math.abs(f) > 0.25 && this.time > (to.arcAt ?? 0)) { to.arcAt = this.time + 0.09; this.emit('arc', { a: [fr.x + (to.x - fr.x) * 0.5, fr.mat === 'water' ? 0.1 : 0.5, fr.z + (to.z - fr.z) * 0.5], b: [to.x, Math.min(0.7, to.h * 0.6), to.z] }); }
    }
    for (const b of list) if (b.mat === 'flesh' && b.Q > 0.5) {
      if (b.hp > 0) { if (b.Q > L.stunQ && !b.shocked) { b.shocked = true; fumble(this, b, 40); this.emit('shock', { id: b.id, x: b.x, z: b.z, kind: b.kind }); } this.hurt(b, b.Q * L.shockDmg * dt, 'tick'); }
      b.Q -= b.Q * L.shockDrain * dt; if (b.Q < L.stunQ * 0.5) b.shocked = false;
    }
    for (const b of list) if (b.acc > 0 && this.time > (b.accAt ?? 0)) { b.accAt = this.time + 0.45; if (b.acc >= 1) { this.emit('dmg', { id: b.id, x: b.x, z: b.z, n: Math.round(b.acc), how: b.Q > 5 ? 'shock' : b.burning ? 'burn' : 'tick' }); b.acc = 0; } }
    if (this.grass) fireStep(this, dt); weigh(this, dt);
    const pads = list.filter((b) => b.kind === 'pad' || b.goal); for (const b of pads) { const v = b.goal === 'fire' ? (b.burning ? 1 : Math.min(0.99, Math.max(0, (b.T - AMBIENT) / (MAT[b.mat].ignite - AMBIENT)))) : b.goal === 'wet' ? b.W / 0.8 : b.goal === 'ice' ? (b.state === 'ice' ? 1 : Math.min(0.99, Math.max(0, (AMBIENT - b.T) / (AMBIENT - LAW.freeze)))) : b.Q / b.need, on = v >= 1; b.top = Math.max(b.top ?? 0, Math.min(1, v)); if (on !== !!b.on) { b.on = on; this.emit('pad', { goal: b.goal, id: b.id, x: b.x, z: b.z, on }); } }
    if (pads.length && !this.opened && pads.every((b) => b.on)) { this.opened = true; this.emit('open', { x: 0, z: HALL.z0 }); }
    this.walk(dt);
    this.bodies = list.filter((b) => b.alive);
  }
  // 발밑이 물이면 느리고, 얼음이면 미끄럽고, 몸이 얼면 못 움직인다
  footing(b) {
    if (b.Q > LAW.stunQ) return 0; let k = 1; const slow = 1 / (1 + 0.6 * b.D);
    if (b.T < -5 && b.W > 0.45) return 0; if (b.T < 12) k = 0.45;
    for (const o of this.bodies) if (o.mat === 'water' && o.alive && !o.flying && dist(o, b) < o.r && !(o.kind === 'river' && this.onLog(b.x, b.z))) k = Math.min(k, o.state === 'ice' ? 0.4 : o.state === 'liquid' ? 0.55 : 0.85);
    return k * slow * (b.hp != null ? burden(this, b) : 1);
  }
  // ---- 땅의 모양: 골짜기 안은 낮고, 설 수 있는 곳은 땅 · 언 물 · 걸쳐진 것뿐이다
  floor(x, z) { const g = this.gorge; return g && z < g.z1 && z > g.z0 ? g.bed : 0; }
  patch(x, z) { let best = null, d = 1; for (const o of this.bodies) if (o.kind === 'river') { const q = Math.max(Math.abs(o.x - x), Math.abs(o.z - z)); if (q < d) { d = q; best = o; } } return best; }
  onLog(x, z, w = 0.46) { for (const o of this.bodies) if (o.lying) { const L = o.lean, ax = x - o.foot.x, az = z - o.foot.z, t = ax * L.dx + az * L.dz, s = Math.abs(ax * L.dz - az * L.dx); if (t > -0.2 && t < o.h + 0.2 && s < w) return o; } return null; }
  stand(x, z) { const o = this.onLog(x, z), f = this.floor(x, z); if (o) return o.r * 1.85; if (f === 0) return 0; const q = this.patch(x, z); return q?.state === 'ice' ? f + 0.05 : null; }
  // 건너편을 누르면 건널 수 있는 데로 돌아간다. 없으면 물가까지 간다.
  go(q) {
    this.task = null; this.want = q; this.player.tries = 0; this.path = []; this.goal = { x: q.x, z: q.z }; const g = this.gorge, p = this.player; if (!g) { { const w = route(this, p, q.x, q.z); if (w.x !== q.x || w.z !== q.z) { this.goal = w; this.to = { x: q.x, z: q.z }; } else this.to = null; } return; } const side = (z) => (z >= g.z1 ? 1 : z <= g.z0 ? -1 : 0), a = side(p.z), b = side(q.z);
    const ways = this.bodies.filter((o) => o.lying).map((o) => o.foot.x), xs = [...new Set(this.bodies.filter((o) => o.kind === 'river').map((o) => o.x))]; for (const x of xs) if (this.bodies.every((o) => o.kind !== 'river' || o.x !== x || o.state === 'ice')) ways.push(x);
    if (a && b && a !== b && ways.length) { const x = ways.sort((u, v) => Math.abs(u - p.x) + Math.abs(u - q.x) * 0.5 - Math.abs(v - p.x) - Math.abs(v - q.x) * 0.5)[0], n = a > 0 ? g.z1 + 0.55 : g.z0 - 0.55, f = a > 0 ? g.z0 - 0.55 : g.z1 + 0.55; this.path = [{ x, z: f }, { x: q.x, z: q.z }]; this.goal = { x, z: n }; } else if (a && b !== a && !(b === 0 && this.stand(q.x, q.z) != null)) this.goal = { x: q.x, z: a > 0 ? g.z1 + 0.3 : g.z0 - 0.3 };
  }
  slide(b, dx, dz) { if (b.hid) return;
    if (this.gorge) { if (this.stand(b.x + dx, b.z + dz) == null) { if (this.stand(b.x + dx, b.z) != null) dz = 0; else if (this.stand(b.x, b.z + dz) != null) dx = 0; else dx = dz = 0; } }
    b.x += dx; b.z += dz;
    for (const o of this.bodies) if (o.hid || (o.rad && Math.abs(o.x - b.x) + Math.abs(o.z - b.z) > o.rad * 1.42 + b.r + 0.2)) continue; else if (o !== b && o.alive && !o.flying && o.mat !== 'water' && o.mat !== 'spark' && !(o.dead != null) && !o.lying && o.pieces) block(b, o); else if (o !== b && o.alive && !o.flying && o.mat !== 'water' && o.mat !== 'spark' && !(o.dead != null) && !o.lying) { const d = dist(o, b), R = o.r + b.r; if (d < R && d > 1e-4) { b.x = o.x + ((b.x - o.x) / d) * R; b.z = o.z + ((b.z - o.z) / d) * R; } }
    if (this.ruin) { b.x = clamp(b.x, -HALL.x + 0.5, HALL.x - 0.5); b.z = clamp(b.z, this.opened ? HALL.z0 - 2 : this.gen.z - 0.1, HALL.z1 - 0.6); return; }
    const R = Math.hypot(b.x, b.z); if (R > 14.5) { b.x *= 14.5 / R; b.z *= 14.5 / R; }
  }
  route(a, x, z) { return route(this, a, x, z); }
  // 몸으로 할 일. 하는 일은 thing.js의 손이고, 사람이든 물건이든 같다
  act2(o) { this.task = o; this.player.tries = 0; this.goal = null; this.to = null; this.path = []; }
  walk(dt) {
    const p = this.player; if (this.task) task(this, p, dt); p.moving = false; p.mana = Math.min(100, p.mana + 7 * dt);
    if (this.gorge && p.hp > 0) { const h = this.stand(p.x, p.z); if (h == null) { this.emit('swept', { x: p.x, z: p.z }); p.z = this.gorge.z1 + 0.7; p.W = 1; this.goal = null; this.path = []; this.hurt(p, 12, 'ice', null); } else p.lift = (p.lift ?? 0) + (h - (p.lift ?? 0)) * Math.min(1, dt * 9); }
    if (this.goal && p.hp > 0) { const d = Math.hypot(this.goal.x - p.x, this.goal.z - p.z); if (d < 0.1) { this.goal = this.path?.shift() ?? null; if (this.to) { const w = route(this, p, this.to.x, this.to.z); this.goal = Math.hypot(w.x - p.x, w.z - p.z) < 0.12 ? null : w; if (!this.goal || (w.x === this.to.x && w.z === this.to.z)) this.to = null; } } else { const v = Math.min(3.6 * this.footing(p) * dt, d), D = p.dodge?.t > this.time ? p.dodge : null; p.face = Math.atan2(this.goal.x - p.x, this.goal.z - p.z); if (D) this.slide(p, Math.sin(D.a) * v, Math.cos(D.a) * v); else this.slide(p, ((this.goal.x - p.x) / d) * v, ((this.goal.z - p.z) / d) * v); p.moving = v > 0; const e = Math.hypot(this.goal.x - p.x, this.goal.z - p.z); p.stuck = D ? p.stuck : d - e < v * 0.3 ? (p.stuck ?? 0) + dt : Math.max(0, (p.stuck ?? 0) - dt * 0.5); if (!D && p.stuck > 0.2 && !this.gorge && !this.ruin && (p.tries ?? 0) < 6) { p.tries = (p.tries ?? 0) + 1; p.stuck = 0; p.dodge = { t: this.time + 0.22 + p.tries * 0.07, a: p.face + (p.tries % 2 ? 1.75 : -1.75) }; } else if (p.stuck > 0.4) { this.goal = null; this.to = null; this.path = []; p.stuck = 0; } } }
    if (this.minds) return live(this, dt);
    // 마을 사람: 가까운 늑대를 마주 보며 물러선다. 제자리에서 멀리 가지는 않는다.
    for (const f of this.folk) {
      f.moving = 0; if (!(f.hp > 0)) continue; f.vx *= Math.exp(-6 * dt); f.vz *= Math.exp(-6 * dt); this.slide(f, f.vx * dt, f.vz * dt); f.home ??= { x: f.x, z: f.z };
      const w = this.foes.filter((o) => o.hp > 0 && o.alert && dist(o, f) < 5).sort((x, y) => dist(x, f) - dist(y, f))[0], k = this.footing(f); f.scared = !!w; if (w) f.face = Math.atan2(w.x - f.x, w.z - f.z); if (!k) continue;
      let ax = (f.home.x - f.x) * 0.5, az = (f.home.z - f.z) * 0.5; if (w && dist(w, f) < 1.5) { const d = dist(w, f) || 1; ax += (f.x - w.x) / d; az += (f.z - w.z) / d; } const n = Math.hypot(ax, az); if (n > 0.25) { const v = Math.min(1.1, n) * k; this.slide(f, (ax / n) * v * dt, (az / n) * v * dt); f.moving = v; }
    }
    for (const w of this.bodies) {
      if (w.kind !== 'wolf' || !(w.hp > 0)) continue; w.moving = 0;
      if (Math.abs(w.vx) + Math.abs(w.vz) > 0.05) { this.slide(w, w.vx * dt, w.vz * dt); w.vx *= Math.exp(-6 * dt); w.vz *= Math.exp(-6 * dt); }
      const folk = this.folk.filter((f) => f.hp > 0), near = folk.sort((x, y) => dist(x, w) - dist(y, w))[0];
      const q = (w.grudge ?? 0) > this.time && p.hp > 0 ? p : near && dist(near, w) < Math.min(7, dist(p, w) + 3) ? near : p, d = dist(w, q);
      if (!w.alert && d < 4.2) w.alert = true;
      if (!w.alert || q.hp <= 0) continue; const k = this.footing(w); if (!k) continue;
      for (const o of this.bodies) if (o.kind === 'wolf' && dist(o, w) < 4) o.alert = true;
      w.wake = (w.wake ?? 0) + dt; if (w.wake < 0.55) continue;
      w.face = Math.atan2(q.x - w.x, q.z - w.z); const ux = (q.x - w.x) / d, uz = (q.z - w.z) / d;
      if (q.kind === 'villager') { // 에워싸고 돌며 문다
        const s = w.side ?? 1, R = 1.25, v = 2.5 * k, in_ = clamp((d - R) * 1.6, -1, 1), ar = d < R + 0.8 ? 0.55 : 0.1; this.slide(w, (ux * in_ - uz * s * ar) * v * dt, (uz * in_ + ux * s * ar) * v * dt); w.moving = v * 0.7;
        if (d < R + 0.3 && this.time > (w.biteAt ?? (w.biteAt = this.time + 0.8 + (w.id % 2) * 0.7))) { w.biteAt = this.time + 1.5; this.emit('bite', { id: w.id }); this.hurt(q, 6, 'bite', w, 0); }
      } else if (d > w.r + q.r + 0.35) { const v = 2.7 * k * (w.burning ? 1.2 : 1); this.slide(w, ux * v * dt, uz * v * dt); w.moving = v; } else if (this.time > (w.biteAt ?? 0)) { w.biteAt = this.time + 1; this.emit('bite', { id: w.id }); this.hurt(q, 8, 'bite', w, 0); }
    }
  }
  freed(home, hurt) { for (const b of this.bodies) if (b.hid === home) out(this, b, hurt); }
  // 세계에 아직 벌어지는 일이 있나 — 있으면 시간이 흐른다
  get busy() { return !!this.grass?.on.size || this.bodies.some((b) => b.alive && ((b.fire && !b.eternal) || b.flying || b.fall || b.hid === 'move' || b.lumps?.length || (b.burning && b.hold && !b.eternal) || (b.cloud && this.gorge) || (b.kind === 'spell' && b.mat === 'spark') || (b.Q > 6) || (b.kind === 'spell' && b.rGoal && Math.abs(b.r - b.rGoal) > 0.1) || (b.kind === 'spell' && b.ruleAt > this.time - 0.6) || (b.hp > 0 && b.burning) || (b.kind === 'spell' && b.steer && b.steer.until > this.time) || (b.kind === 'wolf' && Math.abs(b.vx) + Math.abs(b.vz) > 0.4))); }
}
