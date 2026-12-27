// 문 앞에서의 마음. 제 기억과 지금 눈에 보이는 것(c)만 받는다. 세계는 받지 않는다
// 문을 여는 날은 어디에도 적혀 있지 않다. 뜻을 품은 사람이 마을에서 살다가, 문을 함께 붙들어 줄 사람이 있다고 믿게 되면 날을 잡자고 말한다
import { bid, nay, feels } from './said.js';
import { PEOPLE, PARTY, STUFF, SPOTS } from './land.js';
import { mourn, found } from './mind.js';
export const HERE = Object.keys(SPOTS).find((s) => SPOTS[s].door) ?? null,
  DOOR = SPOTS[HERE]?.door ?? [0, 0],
  NEED = 0.02,
  PULL = 0.028; // 문이 서는 자리, 1분에 닫히려는 힘, 믿음 하나가 여는 힘
export const faith = (t) => 0.35 + 0.65 * t.믿음;
const day = (t) => Math.floor(t / 1440),
  P_ = (q) => 'p' + q,
  go = (to, o) => ({ a: '이동', to, ...o }),
  mv = (x, n, from, to) => ({ a: '옮김', x, n, from, to }),
  kneel = (n) => ({ a: '쉼', pose: '앉기', at: HERE, n }),
  plea = (hold) => ({ a: '말', to: '신', c: bid(0, { a: '내림', x: '문', hold: !!hold }) });
const mates = (me) => (me.aim ? PARTY.filter((q) => q !== me.id) : []),
  like = (me, q) => me.mem.rel[q]?.like ?? 0,
  fine = (s, t) => s && t - s.t < 2880 && !s.sick && !s.down;
const pray = (me, hold) => [...(me.at === HERE ? [] : [go(HERE)]), kneel(2), plea(hold), kneel(28), plea(hold), kneel(30)];
// 문을 붙들어 줄 것 같은 사람들: 비는 모습을 본 적이 있고, 나와 가까운 사람
export const friends = (me) =>
  Object.keys(me.mem.rel)
    .map(Number)
    .filter((q) => !PEOPLE[q].aim && PEOPLE[q].age > 13 && me.mem.pious?.[q] && like(me, q) > 44)
    .sort((a, b) => like(me, b) - like(me, a));
// 어느 때나 스스로 떠오르는 것. 말하거나(say), 하던 일을 바꾸거나(set), 일어난다(rise)
export function vow(me, c) {
  const M = me.mem,
    t = c.t,
    today = day(t),
    near = (q) => c.near.find((v) => v.id === q);
  for (const q in M.out ?? {}) if (+q !== me.id && near(+q) && t - M.out[q] > 2) delete M.out[q];
  for (const v of c.near) if (M.gone?.[v.id] && !v.sleep && !v.down) found(me, v.id);
  /* 들어간 줄 알았던 사람이 눈앞에 있다 */ const out = Object.keys(M.out ?? {})
      .map(Number)
      .filter((q) => q !== me.id),
    R = {};
  if (me.down || me.sleep) return R;
  if (M.pact && M.pact.day < today) M.pact = null;
  if (M.lend && M.lend.day < today) M.lend = null;
  if (me.aim && !M.been) {
    // 마음먹은 때가 되면 하던 일을 놓는다. 곧 끝날 일은 마저 한다
    if (M.pact?.day === today && M.began !== today && c.h >= 7.5 && !(c.busy && c.left < 20) && me.why !== '문') {
      M.began = today;
      if (!me.eating) R.rise = 1;
    }
    // 날을 잡는다: 넷이 다 성하고, 붙들어 줄 사람이 넉넉하다고 믿을 때. 겁이 많을수록 더 많은 사람을 바란다
    if (!M.pact && c.h > 8 && c.h < 19 && t - (M.off ?? -1e9) > 2880 && me.sick < 20 && mates(me).every((q) => fine(M.seen[q], t))) {
      const F = friends(me);
      if (F.length >= 3 + 4 * me.t.겁) {
        const d = today + 2;
        M.pact = { day: d, by: me.id };
        for (const q of mates(me)) M.say.push({ to: q, c: bid(me.id, { a: '엶', w: q, day: d }), t });
        for (const q of F.slice(0, 6)) M.say.push({ to: q, c: bid(me.id, { a: '빔', w: q, day: d }), t });
      }
    }
    if (M.pact?.day === today && c.door?.open && me.at === HERE) {
      const all = [me.id, ...mates(me)],
        here = (q) => q === me.id || near(q)?.asks === '문',
        gone = (q) => (M.out ?? {})[q] !== undefined;
      M.door ??= t;
      if (!all.every((q) => here(q) || gone(q))) return R;
      // 남을 가장 잘 헤아리는 이가, 함께 빌던 사람 가운데 가장 가까운 이에게 청한다
      if (all.every((q) => PEOPLE[q].t.인정 <= me.t.인정) && !M.holder) {
        const L = c.near.filter((v) => v.asks === '문' && !PEOPLE[v.id].aim).sort((a, b) => like(me, b.id) - like(me, a.id));
        M.holder = L[0]?.id ?? -1;
        if (L[0]) R.say = [{ to: L[0].id, c: bid(me.id, { a: '붙듦', w: L[0].id }) }];
      }
      // 겁이 적은 사람부터 들어간다
      if (
        t >= M.door + 5 &&
        all.every((q) => gone(q) || near(q)?.going === 'x:문' || q === me.id || PEOPLE[q].t.겁 > me.t.겁) &&
        !me.plan.some((s) => s.to === 'x:문') &&
        !me.voice.length
      )
        R.set = { why: '문', s: [go('x:문')] };
    }
    if (M.pact?.day === today && (c.h > 15 || (M.door && t - M.door > 100 && !out.length))) {
      M.door = undefined;
      if (M.pact.by === me.id)
        R.say = mates(me)
          .filter((q) => near(q))
          .map((q) => ({ to: q, c: nay(me.id, { a: '엶', w: q, day: today }) }));
      M.pact = null;
      M.off = t;
    }
    if (!M.pact && me.asks === '문') R.rise = 1;
  }
  if (M.been && M.holder > 0 && near(M.holder) && !near(M.holder).sleep) {
    R.say = [{ to: M.holder, c: feels(me.id, 1, { a: '붙듦', w: M.holder }) }];
    M.holder = -1;
  }
  // 반나절을 넘겨 기다렸다. 돌아오지 않는다고 여긴다
  for (const q of out) if (t - M.out[q] > 540) mourn(me, q, t);
  // 들어갔던 사람이 다 나왔다. 더 붙들 까닭이 없다
  if ((!me.aim || M.been) && me.asks === '문') {
    const wait = out.length || c.near.some((v) => v.asks === '문' && PEOPLE[v.id].aim);
    if (wait) M.held = 1;
    else if (M.held) {
      M.held = 0;
      R.rise = 1;
    }
  }
  return R;
}
// 할 만한 일 가운데 문에 얽힌 것. add(까닭, 값, 할 일, 덧붙임)
export function doorway(me, c, add) {
  const M = me.mem,
    t = c.t,
    today = day(t),
    T = me.t,
    g = me.g,
    id = P_(me.id),
    out = Object.keys(M.out ?? {}).filter((q) => +q !== me.id).length,
    asking = c.near.filter((v) => v.asks === '문');
  if (c.late) return;
  if (me.aim && !(M.been && out)) {
    // 약속한 날 아침. 배를 채우고, 제 물건을 챙기고, 갖춰 입고 간다
    if (M.pact?.day !== today || M.been || c.h < 7.4 || c.h > 15) return;
    const ready = me.kit.every((x) => me.clad === x || me.hand[x]?.length),
      v = 46 - Math.max(0, g.허기 - 55) - Math.max(0, g.목마름 - 55);
    if (ready) add('문', v + 10, pray(me, c.door?.open));
    else
      add(
        '문',
        v,
        [
          ...(me.at === me.home ? [] : [go(me.home)]),
          ...Object.keys(me.hand)
            .filter((x) => !me.kit.includes(x) && me.hand[x]?.length)
            .map((x) => mv(x, 99, id, me.home)),
          ...me.kit
            .filter((x) => me.clad !== x && !me.hand[x]?.length)
            .flatMap((x) => [mv(x, 1, me.home, id), ...(STUFF[x].wear ? [mv(x, 1, id, 'b' + me.id)] : [])]),
          ...pray({ ...me, at: me.home }, false),
        ],
        { key: '문' },
      );
    return;
  }
  const lend = M.lend?.day === today,
    see = c.door || asking.length,
    open = !!c.door?.open,
    need = out || asking.some((v) => PEOPLE[v.id].aim),
    kid = me.age < 14,
    body = Math.max(0, g.허기 - 55) + Math.max(0, g.목마름 - 55) + Math.max(0, g.피로 - 60);
  if (lend && !see && !M.held && c.h > 7.8 && c.h < 12)
    add('약속', 19 + 8 * T.정직 - body * 0.6, [...(me.at === HERE ? [] : [go(HERE)]), { a: '쉼', pose: '서기', at: HERE, n: 25 }]);
  if (!see) return;
  const kin = c.near.filter((v) => v.asks === '문' && like(me, v.id) > 40).length ? 6 : 0;
  if (need)
    add(
      '문',
      38 * (T.믿음 * 0.95 + T.인정 * 0.25 - T.겁 * (open ? 0.35 : 0.15) - 0.42) +
        kin +
        (lend ? 22 : 0) +
        (me.asks || M.held ? 10 : 0) -
        (kid ? 9 : 0) -
        body * 0.6,
      pray(me, open),
    );
  if (!M.looked || t - M.looked > 300)
    add(
      '구경',
      g.심심 * 0.22 + (kid ? 15 : 3) + T.말수 * 7 - T.겁 * (open ? 18 : 7) - body * 0.6,
      [...(me.at === HERE ? [] : [go(HERE)]), { a: '쉼', pose: '서기', at: HERE, n: 14 }],
      { gaze: 1 },
    );
  if (open && me.at !== me.home) add('무서움', 34 * T.겁 - 14 * T.믿음 - 5 + (kid ? 4 : 0), [go(me.home)]);
}
