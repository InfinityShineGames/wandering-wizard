// 싸우는 마음. 제 몸과 기억(me)과 지금 보이는 것(c)만 받는다. 세계도 상대의 속도 받지 않는다
// 사람과 대공이 같은 흐름으로 고른다: 보인 것 → 기억 → 할 만한 일들 → 값 → 고름. 다른 것은 바라는 것과 할 수 있는 것이다
import { bid, feels } from './said.js';
import { HOLD, SEND, LIT, PARTS, hurtOf, legs, covers, D, turn, cl } from './war.js';
const away = (me, o, r) => {
    const d = D(me, o) || 1;
    return [o.x + ((me.x - o.x) / d) * r, o.z + ((me.z - o.z) / d) * r];
  },
  side = (me, o, a, r) => {
    const s = turn(a, Math.atan2(me.x - o.x, me.z - o.z)) > 0 ? 1 : -1;
    return [me.x + Math.cos(a) * s * r, me.z - Math.sin(a) * s * r];
  },
  top = (L) => L.sort((a, b) => b.v - a.v),
  worst = (q) => Math.max(...PARTS.map((k) => q.w?.[k] ?? 0));
const HOLDS = { 휘두름: '큰칼', 내리침: '큰칼', 뿜음: '가슴' };
// ---- 겪은 일을 새긴다. e 는 제 몸에 일어났거나 눈으로 본 일
export function mark(me, e, t) {
  const M = me.mem,
    K = (M.know ??= {}),
    hit = (x) => (me.dread = cl(me.dread + x * (0.45 + 1.1 * me.t.겁), 0, 100));
  if (e.a === '맞음') {
    hit(14 + 46 * e.n);
    K[e.how] = Math.max(K[e.how] ?? 0, 0.75);
    M.reach = Math.max(M.reach ?? 0, 5.4);
    M.hurtAt = t;
  }
  if (e.a === '버팀') {
    K[e.how] = 1;
    hit(5);
  }
  if (e.a === '피함') {
    K[e.how] = 1;
    M.ducked = t;
  }
  if (e.a === '봄') {
    K[e.how] = Math.max(K[e.how] ?? 0, 0.62);
    M.reach = Math.max(M.reach ?? 0, 5.2);
    hit(4);
  }
  if (e.a === '쓰러짐') {
    hit(18);
    (M.fell ??= {})[e.who] = t;
    M.say = [{ s: '쓰러졌어', who: e.who }];
  }
  if (e.a === '숨짐') {
    hit(34);
    (M.gone ??= {})[e.who] = t;
  }
  if (e.a === '때림') {
    M.dealt = (M.dealt ?? 0) + e.n;
    hit(-6 - 40 * e.n);
    if (e.part === '심장') M.heart = t;
  }
  if (e.a === '나음') {
    hit(-16);
    if (e.by !== me.id) M.thank = e.by;
  }
  if (e.a === '낫게함') hit(-5);
}
// 남의 말을 듣는다. 말을 들은 것도 아는 것이지만 겪은 것보다 덜 믿는다
export function hear(me, w, c, t) {
  const M = me.mem,
    K = (M.know ??= {});
  if (c.s === '자세') {
    K[c.how] = Math.max(K[c.how] ?? 0, 0.55);
    M.warn = { how: c.how, t };
  }
  if (c.s === '잔불') M.ember = Math.max(M.ember ?? 0, 2);
  if (c.s === '가만') M.still = 3;
  if (c.s === '열림') M.gap = t;
  if (c.want?.a === '이동' && c.want.to === '문') (M.call ??= {})[w] = t;
  if (c.s === '쓰러졌어') (M.fell ??= {})[c.who] ??= t;
  if (c.s === '노림') M.hunted = { id: c.who, t };
  if (c.want?.s === '버팀' && c.want.w === me.id) me.dread = Math.max(0, me.dread - 14);
  if (c.s === '끝') M.over ??= t;
}
// 이길 수 있다고 믿는 정도. 본 것에서만 나온다: 갑주의 금, 식은 빛, 쓰러진 우리 편, 내 몸
export const faithIn = (me, c) => {
  const M = me.mem,
    U = M.lord2 ?? { crack: 0, glow: 1 },
    down = c.mates.filter((q) => q.down).length + Object.keys(M.gone ?? {}).length,
    n = c.mates.length + 1;
  return (
    0.52 +
    0.55 * U.crack +
    0.38 * (1 - U.glow) -
    0.95 * (down / n) -
    0.2 * Math.min(1.5, hurtOf(me.w)) -
    0.1 * (me.blood < 0.7) -
    0.14 * (1 - Math.min(1, c.lent))
  );
};
// ---- 할 만한 일들
export function brave(me, c) {
  const M = me.mem,
    T = me.t,
    L = [],
    bold = 1 - T.겁,
    F = me.dread,
    t = c.t,
    U = c.duke ?? M.lord2,
    seen = !!c.duke,
    K = M.know ?? {},
    near = U ? D(me, U) : 99,
    say = [],
    add = (why, v, o) => v > 0 && L.push({ why, v: v + (M.why === why ? 5 : 0) + (c.rnd(why.length * 7 + L.length) - 0.5) * 4, ...o });
  if (seen) M.lord2 = { x: U.x, z: U.z, d: U.d, crack: U.crack, glow: U.glow, t };
  if (M.say) {
    for (const s of M.say) say.push(s);
    M.say = null;
  }
  const heals = me.kit.includes('지팡이'),
    arm = me.arm,
    over = M.over || (seen && U.still),
    armed = HOLD[arm].bite > 0.01,
    mates = c.mates.filter((q) => !(M.gone ?? {})[q.id]),
    alive = mates.filter((q) => !q.down);
  for (const q of c.mates) (M.pos ??= {})[q.id] = { x: q.x, z: q.z, down: q.down && !q.borne };
  for (const id in M.pos ?? {})
    if (M.pos[id].down && !c.mates.some((q) => q.id === +id) && !(M.gone ?? {})[id] && !me.bear) {
      if (D(me, M.pos[id]) < 1.5) M.pos[id].down = false;
      else add('찾아감', 12 + 30 * T.인정 - F * 0.3, { go: [M.pos[id].x, M.pos[id].z], run: 1, whom: +id });
    }
  if (!seen && !M.over && !M.quit) {
    const o = M.lord2 && D(me, M.lord2) > 3 ? M.lord2 : { x: c.gate.x + (c.rnd(4) - 0.5) * 3, z: -11.5 };
    if (M.lord2 && D(me, M.lord2) <= 3) M.lord2 = null;
    if (D(me, o) > 1.5) add('대공을 찾음', 17 + 8 * bold - (heals ? 6 : 0), { go: [o.x, o.z] });
  }
  if (over) {
    if (!M.over) {
      M.over = t;
      say.push({ s: '끝' });
    }
  }
  // 1 채비하는 몸짓을 봤다. 아는 몸짓이면 미리 움직이고, 모르는 몸짓이면 저마다 겁만큼 움츠린다
  if (seen && U.shape && !over) {
    if (!M.saw || M.saw.n !== U.n) M.saw = { n: U.n, how: U.shape, t };
    const lag = 0.2 + 0.2 * T.겁 + 0.0022 * F,
      sure = Math.max(K[U.shape] ?? 0, M.warn && M.warn.how === U.shape && t - M.warn.t < 1.6 ? 0.8 : 0);
    if (t > M.saw.t + (sure > 0.6 ? lag : lag + 0.25)) {
      const act = { hold: HOLDS[U.shape], how: U.shape, d: U.d, at: U.aim },
        mine = covers(U, act, me, 0.45),
        left = U.left;
      if (sure > 0.5) {
        const inn = mates.filter((q) => !q.down && covers(U, act, q, 0.3));
        if (
          inn.length &&
          !M.cried?.[U.n] &&
          !(M.warn && M.warn.how === U.shape && t - M.warn.t < 2.2) &&
          sure > 0.6 &&
          c.rnd(91) < 0.35 + 0.6 * T.말수
        ) {
          M.cried = { [U.n]: 1 };
          say.push({ s: '자세', how: U.shape });
        }
        if (mine) {
          const guard = arm === '방패' && me.breath > 0.22 && U.shape !== '내리침';
          if (guard) add('막음', 78 + 8 * T.인정, { guard: 1, face: U });
          const v = 4.7 * legs(me) * (me.breath > 0.15 ? 1 : 0.6),
            dodge = 80 - (me.do?.wind ? 14 * bold : 0);
          if (U.shape === '휘두름') {
            const out = 5.75 - near;
            if (out / v < left + 0.05) add('물러남', dodge, { go: away(me, U, 6.2), run: 1, dodge: 1 });
            else add('숙임', dodge, { low: left + 0.45 });
          } else if (U.shape === '내리침') {
            const o = U.aim ?? me,
              p = D(me, o) < 0.4 ? side(me, U, U.d, 3.2) : away(me, o, 3.2);
            add('비킴', dodge, { go: p, run: 1, dodge: 1 });
          } else {
            const wall = c.walls.find((w) => D(w, me) < 4 && w.hp > 0.3);
            add('비킴', dodge - 4, {
              go: wall ? [wall.x - Math.sin(wall.d) * 1.1, wall.z - Math.cos(wall.d) * 1.1] : side(me, U, U.d, 2.6),
              run: 1,
              dodge: 1,
            });
          }
        }
      } else if (U.face < 1.2 && near < (M.reach ?? 4.2)) {
        add('움츠림', 26 + F * 0.4 + 22 * T.겁, { go: away(me, U, near + 1.6), run: 1 });
        if (arm === '방패') add('막음', 52, { guard: 1, face: U });
      }
    }
  }
  if (seen && U.firing && !over) {
    const act = { hold: '가슴', how: '뿜음', d: U.d };
    if (covers(U, act, me, 0.7)) add('비킴', 84, { go: side(me, U, U.d, 2.4), run: 1, dodge: 1 });
  }
  // 2 돌아갈까. 이길 수 있다고 믿는 정도가 제 겁보다 낮으면 말을 꺼낸다
  const hope = (M.hope = faithIn(me, c)),
    bar = 0.1 + 0.24 * T.겁,
    call = Object.keys(M.call ?? {}).length;
  if (!over && !M.quit && (hope < bar || (call && hope < bar + 0.16 + 0.1 * call))) {
    M.quit = t;
    if (!call) say.push({ c: bid(me.id, { a: '이동', to: '문' }) });
  }
  if (M.quit && hope > bar + 0.34 && call < 2) M.quit = 0;
  const g = c.gate,
    stay = alive.filter((q) => q.d < 30 && !q.leaving).length + mates.filter((q) => q.down && !q.borne).length;
  if (M.quit || over) {
    const last = over ? mates.some((q) => q.down && !q.borne) * 24 : stay * (10 + 30 * T.인정 * bold);
    if (g.open)
      add('나감', (over ? 6 + 3 * (t - M.over) * (0.5 + T.겁) : 62) + F * 0.3 - Math.min(48, last), { go: [g.x, g.z - 0.1], run: !over, leave: 1 });
    else add('다시 빎', over || near > 7 ? 40 : 18, { pray: 1 });
    if (last > 14 && !over && seen && armed)
      add('뒤를 막음', 34 + 26 * T.인정 * bold - F * 0.2, { go: [U.x + (g.x - U.x) * 0.5, U.z + (g.z - U.z) * 0.5], run: 1, keep: 1 });
  }
  if (F > 62 && !over)
    add(
      '달아남',
      F * 0.86 - 14 - 22 * T.인정,
      near < 9 ? { go: away(me, U, near + 5), run: 1 } : g.open && F > 88 ? { go: [g.x, g.z - 0.1], run: 1, leave: 1 } : { act: '숨고름' },
    );
  // 3 다친 사람
  for (const q of [...mates, me]) {
    const self = q === me,
      sev = Math.max(worst(q) - 0.18, (1 - (q.blood ?? 1)) * 0.8, q.down ? 0.9 : 0);
    if (sev < 0.16 || q.borne) continue;
    const risk = seen && !over ? Math.max(0, 7.5 - D(q, U)) * 4.2 * (0.35 + T.겁) : 0,
      like = self ? 0.75 : 1,
      v = 12 + 62 * T.인정 * Math.min(1, sev) * like + (q.down ? 26 : 0) - F * 0.42 - risk - (self ? 0 : q.d * 0.5);
    if (heals && me.light >= SEND.댐.need) add('낫게 함', v + 8, { mend: q.id, whom: q.id });
    else if (heals && !(seen && U.shape && covers(U, { hold: HOLDS[U.shape], how: U.shape, d: U.d, at: U.aim }, me, 1)))
      add('빛을 모음', v + (near > 6 || M.still > 2 ? 4 : -14), { act: '모음', whom: q.id });
    if (!self && q.down && !heals && !me.bear) {
      const by = mates.some((m) => m.heals && !m.down && m.id !== q.id);
      add('데려옴', v - (by && !M.quit ? 16 : -6) - (armed ? 4 : 0), { lift: q.id, whom: q.id });
    }
  }
  if (me.bear)
    add(
      '데려옴',
      70 - F * 0.1,
      M.quit || over
        ? g.open
          ? { go: [g.x, g.z - 0.1], leave: 1 }
          : { pray: 1 }
        : near > 8.5 && me.z > g.z - 4
          ? { set: 1 }
          : { go: [g.x + (me.x < 0 ? -1.6 : 1.6), g.z - 1.6] },
    );
  if (over) {
    if (!L.length || L.every((k) => k.v < 8)) add('살핌', 8, { act: '살핌', face: U });
    return { L: top(L), say };
  }
  if (!U) {
    add('찾음', 12, { act: '살핌' });
    return { L: top(L), say };
  }
  const mark_ =
    mates.find((q) => q.id === M.hunted?.id && t - M.hunted.t < 6 && !q.down) ??
    (seen && alive.filter((q) => Math.abs(turn(U.d, Math.atan2(q.x - U.x, q.z - U.z))) < 0.35 && !q.guard).sort((a, b) => D(U, a) - D(U, b))[0]);
  // 4 막아선다. 방패를 든 사람은 대공이 바라보는 이와 대공 사이로 간다
  if (arm === '방패') {
    const q = mates.filter((m) => m.down && !m.borne).sort((a, b) => D(U, a) - D(U, b))[0] ?? mark_,
      w = q ?? alive.find((m) => m.heals) ?? g,
      d = D(U, w) || 1,
      r = Math.min(d - 0.4, Math.max(3.2, d - 1.7)),
      p = [U.x + ((w.x - U.x) / d) * r, U.z + ((w.z - U.z) / d) * r],
      hot =
        seen &&
        U.shape &&
        U.shape !== '휘두름' &&
        (K[U.shape] ?? 0) > 0.5 &&
        covers(U, { hold: HOLDS[U.shape], how: U.shape, d: U.d, at: U.aim }, { x: p[0], z: p[1] }, 0.4),
      v = 34 + 26 * T.인정 - F * 0.3 - (hot ? 40 : 0);
    if (me.light > 0.12 && seen && U.shape === '뿜음' && (K.뿜음 ?? 0) > 0.5 && !c.walls.length)
      add('빛의 벽', 88, { cast: { hold: '방패', how: '세움' }, face: U });
    if (D(me, { x: p[0], z: p[1] }) > 1.1) add('막아섬', v, { go: p, run: near < 9, whom: q?.id });
    else if (me.light < 0.5) add('빛을 모음', v - 8, { act: '모음', face: U });
    else add('버팀', v - 12 - (seen ? 0 : Math.max(0, t - (M.lord2?.t ?? 0) - 4) * 4), { act: '맞섬', face: U });
    if (near < 2.4 && !U.shape) add('밀침', 24 + 12 * bold - F * 0.3, { cast: { hold: '방패', how: '찌름' }, face: U });
  }
  // 5 친다. 빛을 실을 수 있으면 싣는다. 심장이 드러난 틈이면 더 바란다
  if (armed && seen) {
    const lit = me.light >= LIT,
      H = HOLD[arm],
      how = arm === '창' ? '찌름' : '휘두름',
      open = U.open || t - (M.gap ?? -9) < 1.2,
      reach = H.len + (lit ? H.far : 0) + 0.8,
      face = U.shape && (K[U.shape] ?? 0) > 0.5 && !U.open ? 26 * T.겁 + 10 : 0;
    if (U.open === 2 && !M.gapped?.[U.n] && t - (M.gap ?? -99) > 12 && (M.heart || c.rnd(12) < 0.4)) {
      M.gapped = { [U.n]: 1 };
      M.gap = t;
      say.push({ s: '열림' });
    }
    const v =
      22 +
      20 * bold +
      10 * T.성미 +
      (open ? 24 : 0) +
      (lit ? 16 : open ? 0 : -13) -
      F * 0.52 -
      face -
      9 * (1 - me.breath) -
      (me.w.오른팔 > 0.6 ? 16 : 0);
    if (near < reach) add(lit ? '빛을 실어 침' : '침', v, { cast: { hold: arm, how, lit }, face: U });
    else add('다가감', v - 7, { go: away(me, U, reach - 0.5), run: open || near > 8 });
    if (!lit) {
      const safe = near > 5.9 || (U.face > 1.7 && near > 2.5);
      add('빛을 모음', 31 + 14 * T.믿음 - (safe ? 0 : 12) - F * 0.15, safe ? { act: '모음', face: U } : { go: away(me, U, 6.6), run: 1 });
    }
  }
  // 6 알아챈 것들. 잔불에서 데운다는 것, 가만히 있으면 못 본다는 것
  if (seen && U.sip) {
    if (M.sipped !== U.sipN) {
      M.sipped = U.sipN;
      M.ember = (M.ember ?? 0) + 1;
      if (M.ember === 2) say.push({ s: '잔불' });
    }
  }
  if (M.ember >= 2 && (U.glow ?? 1) < 0.62) {
    const e = c.embers.filter((e) => e.q > 0.12).sort((a, b) => D(U, a) - D(U, b))[0];
    if (e)
      add(
        '잔불을 덮음',
        34 + 18 * bold - F * 0.35 - (heals ? 16 : 0) - Math.max(0, 5 - D(e, U)) * 3,
        D(me, e) < 1 ? { act: '덮음', ember: e.i } : { go: [e.x, e.z], run: 1 },
      );
  }
  if (seen && me.still > 1 && near < 7 && !U.shape && U.face < 1.3) {
    M.still = (M.still ?? 0) + c.dt;
    if (M.still > 2.6 && !M.told2) {
      M.told2 = 1;
      M.whisper = 1;
    }
  }
  if (M.whisper && near > 6) {
    M.whisper = 0;
    say.push({ s: '가만' });
  }
  if ((M.still ?? 0) > 2.6 && F > 30 && near < 9) add('숨죽임', 20 + F * 0.45, { act: '숨죽임' });
  if (heals) {
    const r = 9.5;
    if (near < 6.5 && !(M.still > 2.6)) add('떨어짐', 30 + F * 0.3, { go: away(me, U, r), run: near < 5 });
    else if (me.light < 0.9) add('빛을 모음', 20, { act: '모음' });
    else if (near > 13) add('다가감', 16, { go: away(me, U, r) });
  }
  if (seen && mark_?.heals && (U.moved || U.shape) && D(U, mark_) < 8 && !(M.hunt2 > t - 7)) {
    M.hunt2 = t;
    const s = alive.find((m) => m.arm === '방패');
    if (s && c.rnd(3) < 0.5 + 0.4 * T.말수) say.push({ s: '노림', who: mark_.id, to: s.id });
  }
  if (F < 30 && mates.some((q) => q.shaken && q.d < 9) && !(M.cheer > t - 9)) {
    M.cheer = t;
    const q = mates.find((q) => q.shaken && q.d < 9);
    if (c.rnd(5) < T.인정) say.push({ to: q.id, c: bid(me.id, { s: '버팀', w: q.id }) });
  }
  if (M.thank) {
    say.push({ to: M.thank, c: feels(me.id, 1, { a: '몸', s: '풀림', w: M.thank, of: me.id }) });
    M.thank = 0;
  }
  add('맞섬', 9, near < 5.6 && arm !== '방패' ? { go: away(me, U, 6.4) } : { act: '맞섬', face: U });
  return { L: top(L), say };
}
// ======== 대공의 마음. 먹지도 자지도 않지만 식는다. 바라는 것은 온기이고, 가장 큰 온기는 문 너머에 있다
export function saw(U, e, t) {
  const f = ((U.mem.f ??= {})[e.id] ??= { hurt: 0, heal: 0, miss: {}, hit: {} });
  if (e.a === '아픔') {
    f.hurt = Math.min(2, f.hurt * 0.9 + e.n * 5);
    f.t = t;
  }
  if (e.a === '낫게함') f.heal = Math.min(2, f.heal + 1);
  if (e.a === '맞힘') f.hit[e.how] = (f.hit[e.how] ?? 0) + 1;
  if (e.a === '빗나감') f.miss[e.how] = (f.miss[e.how] ?? 0) + 1;
  if (e.a === '일어섬') f.rose = t;
  if (e.a === '움직임') {
    f.t = t;
    f.x = e.x;
    f.z = e.z;
  }
}
export function lordly(U, c) {
  const M = U.mem,
    L = [],
    t = c.t,
    cold = 1 - U.heat,
    G = c.gate,
    add = (why, v, o) => v > 0 && L.push({ why, v: v + (M.why === why ? 4 : 0) + (c.rnd(why.length * 5 + L.length) - 0.5) * 7, ...o }),
    folk = c.folk,
    thr = (q) => {
      const f = M.f?.[q.id] ?? {};
      const way = G.open
        ? Math.max(0, 1 - Math.abs(turn(Math.atan2(G.x - U.x, G.z - U.z), Math.atan2(q.x - U.x, q.z - U.z)))) * (q.d < D(U, G) ? 0.6 : 0)
        : 0;
      return 0.7 + (f.hurt ?? 0) * 0.9 + (f.heal ?? 0) * 1.3 + way + (q.d < 3 ? 0.4 : 0) + (q.glow ? 0.5 : 0);
    },
    sure = (q, how) => {
      const f = M.f?.[q.id];
      return ((f?.hit[how] ?? 0) + 1) / ((f?.hit[how] ?? 0) + (f?.miss[how] ?? 0) + 1.5);
    };
  // 온기. 가까운 잔불, 그리고 문
  const E = c.embers
      .filter((e) => !(M.cold ?? {})[e.i])
      .map((e) => ({ e, d: D(U, e) }))
      .sort((a, b) => a.d - b.d)[0],
    sip = c.warm && U.heat < 0.86;
  if (sip) add('데움', 30 + 74 * cold, { act: '데움' });
  if (E && E.d > 1 && U.heat < 0.74) add('잔불로', 96 * Math.max(0, 0.66 - U.heat) + (E.d < 5 ? 6 : 0) - E.d * 0.9, { go: [E.e.x, E.e.z] });
  if (G.open) {
    const d = D(U, G);
    if (d > 2) add('문으로', 21 + 24 * cold - (folk.some((q) => q.d < 4.5) ? 10 : 0), { go: [G.x, G.z - 1.7] });
  }
  for (const q of folk)
    for (const how of ['휘두름', '내리침', '뿜음']) {
      const hold = HOLDS[how],
        S = SEND[how],
        reach = S.ring ? 6.4 : how === '뿜음' ? 13 : HOLD[hold].len - 0.5,
        act = { hold, how, d: Math.atan2(q.x - U.x, q.z - U.z), at: q },
        L2 = folk.filter((p) => covers(U, act, p)),
        gain = L2.reduce((v, p) => v + thr(p) * sure(p, how) * (p.guard && how !== '내리침' ? 0.55 : 1), 0) || thr(q) * sure(q, how),
        v =
          23 * gain * (how === '뿜음' ? 1.05 : how === '내리침' ? 1.12 : 1) +
          (how === '뿜음' && q.d > 6 ? 8 : 0) -
          S.need * 170 * (0.55 + cold) -
          110 * Math.max(0, 0.32 - U.heat) -
          Math.max(0, q.d - reach) * 2.4 -
          (how === '뿜음' && q.d < 4 ? 16 : 0) -
          (M.last === how ? 7 : 0);
      if (q.d < reach) add('침', v, { cast: { hold, how, to: q.id }, whom: q.id });
      else add('다가감', v - 4, { go: [q.x, q.z], near: reach - 0.9, whom: q.id });
    }
  add('기다림', 7, { act: '기다림' });
  return top(L);
}
