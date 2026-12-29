// 때가 간다. 언제 무엇을 부를지만 안다. 몸짓의 이름도 까닭의 이름도 모른다
import { whole, flow, room, sum } from '../0-kernel/share.js';
import { overlap } from '../0-kernel/shape.js';
import { lawOf } from './laws.js';
import { make as walker } from './walk.js';
import { secs } from '../0-kernel/say.js';
import { reaches } from '../2-law/sense/ears.js';
import { FAR } from '../0-kernel/sight.js';
import { holderOf } from '../1-world/1-own/things.js';
// 저절로 되는 느린 것의 간격 · 아무 일이 없어도 둘러보는 간격(초)
const SLOW = 60,
  ROUND = 240;
export const make = (W, minds, { strict } = {}) => {
  const { own, acts, slow, react: on, sense, sub, from } = W,
    lands = on.find((L) => L.land),
    B = own.bodies.read,
    T = own.things.read,
    now = own.time.read.now,
    tell = own.bodies.do,
    walk = walker({ own, go: acts.go, lift: from.lift, floors: from.floors }),
    treads = on.find((L) => L.tread),
    steps = on.find((L) => L.step);
  const law = (c) => {
    const L = acts[lawOf(c.act)];
    if (!L) throw new Error('모르는 몸짓 ' + JSON.stringify(c.act));
    return L;
  };
  const isFeet = (c) => !!law(c).feet;
  // 손에 든 것을 겉모습마다 센 것
  const count = (k) => {
    const m = {};
    for (const o of T.held(k)) {
      const j = JSON.stringify([o.kind, o.marks ?? 0]);
      m[j] = (m[j] ?? 0) + o.n / o.at.hand.length;
    }
    return m;
  };
  // 눈으로 좇기 시작한다
  const eye = (k, g) => {
    for (const w of ['what', 'after', 'on'])
      if (g[w]?.p) {
        const f = from.find(k, g[w], 0, 1);
        if (f) return { ...g, eyes: f.k };
      }
    /* 손을 뻗는 상대도 눈으로 좇는다 */ const q = g.to?.hand ?? g.to?.worn ?? g.to?.back,
      f = q?.p && from.find(k, q, 0, 1);
    return f ? { ...g, eyes: f.k } : g;
  };
  const endOf = (k, L, g, c, t) => {
    const d = L.due(g, k),
      e = Math.min(d === null ? Infinity : t + Math.max(1, Math.ceil(d - 1e-9)), c.for ? t + Math.max(1, Math.ceil(c.for)) : Infinity);
    /* 끝도 때도 없는 것은 둘러볼 때까지다 */ return e === Infinity ? t + ROUND : e;
  };
  // 되풀이해 휘두르는 몸짓: 휘두를 때가 되었으면 휘두르고 다음 때를 적어 둔다
  const beat = (ks) => {
    if (!ks.length) return;
    /* 같은 초에 휘두르는 이들은 모두 그 초 앞의 세계를 본다 */ sub.gather();
    for (const k of ks) {
      const h = B.of(k).hands,
        n = h && law(h.list[h.i]).beat?.(h.act, k);
      if (n || h?.beat) tell.step(k, { beat: n ?? null });
    }
    sub.settle();
  };
  // 남의 일과 함께 세다가 이 초에 이뤄져 다음 칸으로 넘어갈 이들. 그 초 안에 비운다
  const NEXT = [];
  // 차례의 i 째를 시작한다. K [[몸, 차례, i]] 를 함께
  const start = (K) => {
    const t = now();
    for (const [k, list, i, tag] of K) {
      const c = list[i],
        L = law(c),
        p = T.at(k, t).p;
      tell.begin(k, { list, i, ...(tag ? { tag } : {}), act: c.act, from: t, since: t, end: t + 1, had: count(k), p0: p });
      const g = eye(k, { ...c.act, ...(c.till ? { till: c.till } : {}), ...(c.let ? { let: 1 } : {}), ...(c.for ? { for: c.for } : {}) });
      if (L.feet || c.feet) {
        /* 손이 일하는 동안의 걸음은 그 칸의 것이다 */ const f = L.feet ? g : eye(k, c.feet);
        const on = walk.start(k, f);
        if (L.feet) {
          /* 걷는 칸은 발이 끝낸다. 끝없음은 글로 못 적으므로 비워 둔다 */ tell.step(k, { act: g, end: on ? null : t + 1 });
          continue;
        }
      }
      L.begin(g, k);
      /* 무엇에 손을 대고 있나. 같은 것에 걸린 이들을 함께 세는 데 쓴다 */ const w = L.feet ? null : L.wants(g, k, 0)[0];
      tell.step(k, { act: g, on: w && w.on !== 'room' ? w.on : null });
      tell.step(k, { end: endOf(k, L, g, c, t) });
    }
    beat(K.map(([k]) => k).filter((k) => B.of(k).hands));
    /* 새로 손댄 것에 이미 걸려 있던 이들은 그때까지를 센다 */ const fresh = new Set(K.map(([k]) => k)),
      on = new Set();
    for (const [k, list, i] of K) if (!isFeet(list[i])) for (const w of law(list[i]).wants(B.of(k).hands.act, k, 0)) if (w.on !== 'room') on.add(w.on);
    if (on.size) settle([], on, fresh);
    const more = NEXT.splice(0).filter(([k]) => !fresh.has(k));
    if (more.length) start(more);
  };
  // 이 초에 끝나거나 끊긴 몸짓들과, 같은 것에 걸려 있던 이어지는 몸짓들을 함께 푼다. E [{ k, cut }]
  const settle = (E, more = new Set(), skip = new Set()) => {
    const t = now(),
      on = new Set(more),
      ask = (e) => {
        const h = B.of(e.k).hands;
        e.h = h;
        e.L = law(h.list[h.i]);
        e.W = e.L.feet ? [] : e.L.wants(h.act, e.k, t - h.since).filter((w) => (!w.on || w.on === 'room' ? !e.cut : 1));
      };
    for (const e of E) {
      ask(e);
      for (const w of e.W) if (w.on !== 'room') on.add(w.on);
    }
    const inE = new Set(E.map((e) => e.k));
    for (const b of B.all()) {
      if (!b.alive || !b.hands || inE.has(b.k) || skip.has(b.k)) continue;
      const L = law(b.hands.list[b.hands.i]);
      /* 때가 차야 되는 것은 그사이에 나눠 세지 않는다 */ if (L.feet || !L.sofar || L.once?.(b.hands.act, b.k)) continue;
      const e = { k: b.k, mid: 1 };
      ask(e);
      if (e.W.some((w) => on.has(w.on))) E.push(e);
      else if (!e.W.length && b.hands.on && on.has(b.hands.on)) E.push({ ...e, lost: 1 });
    }
    if (!E.length) return E;
    const by = new Map();
    for (const e of E) {
      e.got = [];
      for (const w of e.W) (by.get(w.on) ?? by.set(w.on, []).get(w.on)).push({ ...w, e, by: B.of(e.k).key });
    }
    for (const [on, Q] of by) {
      Q.sort((a, b) => (a.by < b.by ? -1 : a.by > b.by ? 1 : 0));
      const of = (kind) => Q.filter((w) => w.kind === kind),
        R = of('room'),
        F = of('flow'),
        A = of('whole'),
        P = of('force');
      if (R.length) {
        const g = room(R, overlap);
        for (const w of R) w.e.got.push({ on, p: g.get(w.by) });
        continue;
      }
      let left = Q.find((w) => w.have !== undefined)?.have ?? T.of(on)?.n ?? 0;
      if (F.length) {
        const g = flow(left, F);
        for (const w of F) {
          w.e.got.push({ on, n: g.get(w.by), ...(w.pool ? { pool: w.pool } : {}), ...(w.into ? { into: w.into } : {}) });
          left -= g.get(w.by);
        }
      }
      if (A.length) {
        const g = whole(left, A);
        for (const w of A) {
          const m = g.both.find((x) => x.by.includes(w.by));
          w.e.got.push({
            on,
            n: g.got.get(w.by),
            ...(m
              ? {
                  bothN: m.n,
                  both: A.filter((x) => m.by.includes(x.by))
                    .map((x) => x.e.k)
                    .sort((a, b) => a - b),
                }
              : {}),
          });
        }
      }
      /* 누구에게만 놓으려는 손: 그 사람이 이 초에 가져간 만큼 */ for (const w of of('let')) {
        const o = [...F, ...A].filter((x) => x.e.k === w.to);
        w.e.got.push({ on, to: w.to, n: o.reduce((s, x) => s + x.e.got.filter((g) => g.on === on).reduce((a, g) => a + (g.n ?? 0) + (g.bothN ?? 0), 0), 0) });
      }
      if (P.length) {
        const f = sum(P.map((w) => w.f));
        /* 옮기는 제출은 그 가운데 하나만 낸다 */ P.forEach((w, i) => w.e.got.push({ on, f, ...(i ? {} : { lead: 1 }) }));
      }
    }
    // 하는 동안 읽는 것은 모두 그 초 앞의 세계다. 낸 것은 한꺼번에 받는다
    sub.gather();
    for (const e of E) {
      const h = e.h;
      if (e.L.feet) continue;
      if (e.mid || e.cut) e.rest = e.L.once?.(h.act, e.k) ? undefined : e.L.sofar?.(h.act, e.k, e.got);
      else {
        const r = e.L.done(h.act, e.k, e.got);
        e.no = r === false;
        /* 이어지는 몸짓은 남은 만큼을 돌려준다 */ if (r?.do) e.rest = r;
      }
    }
    /* 같은 초의 다른 이에게 밀려 안 된 것도 안 된 것이다 */ const late = sub.settle();
    for (const e of E) if (late.has(e.k)) e.no = true;
    for (const e of E) {
      const h = e.h;
      if (e.mid) {
        const g = e.rest,
          /* 남의 손이 보태져 바라던 것이 그 초에 이뤄졌다. 끊긴 것이 아니라 끝난 것이다 */ over = g?.over,
          can = !e.lost && !over && e.L.wants(g, e.k, 1).length;
        tell.step(e.k, { act: g, since: t });
        if (can) {
          tell.step(e.k, { end: Math.min(endOf(e.k, e.L, g, h.list[h.i], t), h.list[h.i].for ? h.from + h.list[h.i].for : Infinity) });
          continue;
        }
        /* 더 이을 수 없게 됐다 */ if (over) e.over = 1;
        else e.broke = 1;
      }
      const had = h.had,
        has = count(e.k),
        got = [],
        left = [];
      for (const key of new Set([...Object.keys(had), ...Object.keys(has)])) {
        const d = (has[key] ?? 0) - (had[key] ?? 0),
          like = JSON.parse(key)[0];
        if (d > 1e-6) got.push({ like, n: round(d) });
        if (d < -1e-6) left.push({ like, n: round(-d) });
      }
      const p = T.at(e.k, t).p;
      tell.note(e.k, {
        i: h.i,
        ...(h.tag ? { tag: h.tag } : {}),
        act: h.list[h.i].act,
        do: h.act.do,
        ...(h.act.how ? { how: h.act.how } : {}),
        sec: t - h.from,
        moved: round(Math.sqrt((p[0] - h.p0[0]) * (p[0] - h.p0[0]) + (p[2] - h.p0[2]) * (p[2] - h.p0[2]))),
        at: p.map(round),
        got,
        left,
        ...(amount(h.list[h.i].act, e.rest) ?? {}),
        ...(e.cut || e.broke ? { cut: 1 } : {}),
        ...(e.no ? { no: 1 } : {}),
      });
      e.short = e.broke || e.no || short(h.act, p);
      /* 함께 세던 이는 여기서 끝난다. 이뤄졌으면 다음 칸으로, 끊겼으면 다시 고른다 */ if (e.mid) {
        const next = [e.k, h.list, h.i + 1, h.tag];
        if (!e.short && h.list[h.i + 1] && ready(...next)) NEXT.push(next);
        else tell.begin(e.k, null);
      }
    }
    return E;
  };
  // 차례의 다음 칸을 할 수 있나: 가리킨 것이 손이나 닿는 데에 있다. 제 뱃속은 늘 제게 있다
  const ready = (k, list, i) => {
    const c = list[i];
    return isFeet(c) || !!c.feet || !c.act.what || !!c.act.what.gut || !!from.find(k, c.act.what) || !!from.pool(k, c.act.what);
  };
  const round = (v) => Math.round(v * 1000) / 1000;
  // 양이 있는 이어지는 몸짓이 그동안 한 만큼
  const amount = (g, rest) => (rest?.n === undefined ? null : { n: round((g.n ?? 1) - rest.n) });
  // 길의 끝에 못 닿았나. 손과 자세의 일이 안 된 것은 법칙이 알려 준다
  const short = (g, p) => {
    const q = g.path?.at(-1);
    return !!q && (q[0] - p[0]) * (q[0] - p[0]) + (q[2] - p[2]) * (q[2] - p[2]) > 0.09;
  };
  // 바뀐 것이 부르는 법칙. 그 초에 이어서 부르고, 새로 바뀐 것이 없으면 멈춘다
  // near 이제 느낌을 내놓을 사람들. 느린 법칙이 그 앞에 그 몸의 그때까지를 센다('feel')
  const react = (near) => {
    for (let n = 0; ; n++) {
      const moves = sub.moves(),
        names = sub.changed();
      if (near?.size && !n) names.set('feel', near);
      if (!moves.length && !names.size) return;
      for (const L of on) if (L.needs.on.some((x) => names.has(x))) L.run(moves, names);
      if (n > 50) throw new Error('같은 초에 끝없이 바뀐다');
    }
  };
  // 글로 적었다가 다시 읽은 것만 오간다. 함수도 함께 쥔 것도 없다. 시험이 아닐 때는 얼려 있다고 믿고 그대로 건넨다
  const pass = (v) => (strict ? JSON.parse(JSON.stringify(v)) : v);
  // glance: 사람 → 눈길이 갈 바닥 칸들. 둘레를 다 보게 되면 거기 든다
  // news: 소식 때문에만 부른 사람들. 벽에 가려 들리지도 보이지도 않았으면 부르지 않은 것과 같다: 불렀다는 것만으로도 못 본 일이 새어 든다
  const feel = (K, news = new Set(), glance = new Map()) => {
    const t = now(),
      R = [];
    /* 모두 같은 세계를 본다: 다 고른 뒤에 움직인다 */ for (const k of K) {
      const M = minds.get(k);
      if (!M) continue;
      let v = sense.near(k),
        part = glance.has(k) && !B.of(k).asleep ? sense.round(k, new Set(glance.get(k))) : null;
      if (part && !part.floor.length && !part.things.length && !part.people.length) part = null;
      if (news.has(k) && !part && !v.heard.length && !v.happened.length && !v.felt.length) continue;
      if (B.of(k).asleep) {
        /* 잠결에 닿을 만큼 큰 소리와 몸에 닿은 것은 깨운다. 아니면 고르지 않고 계속 잔다 */ if (v.felt.length || v.heard.length) {
          sub.submit([['bodies.wake', k, t]], k, 'wake');
          v = sense.near(k);
        } else {
          M.receive(pass(v));
          tell.looked(k, t);
          tell.heard(k);
          /* 하던 몸짓은 잠들면서 끊긴다 */ if (B.of(k).hands?.act.do !== 'rest') R.push([k, { acts: [{ act: { do: 'rest' }, for: ROUND }], why: '잠' }]);
          continue;
        }
      }
      const due = t - B.of(k).sawAt >= ROUND;
      let r = M.receive(pass(v));
      let think = r.think;
      if (due || r.look) tell.looked(k, t);
      if (r.look || due || part) think = M.receive(pass(r.look || due ? sense.round(k) : part)).think || think;
      tell.heard(k);
      if (think || !B.of(k).hands) R.push([k, pass(M.judge())]);
    }
    const G = R.filter(([k, a]) => !a.keep || !B.of(k).hands),
      cut = G.filter(([k]) => B.of(k).hands).map(([k]) => ({ k, cut: 1 }));
    if (cut.length) settle(cut);
    for (const [k] of G) if (B.of(k).feet) walk.stop(k);
    react();
    const S = [];
    for (const [k, a] of R) {
      if (a.say) speak(k, a.say);
      if ((a.mind ?? null) !== B.of(k).mindAt) tell.mind(k, a.mind ?? null);
      own.ledger.do.line({ t, who: k, why: a.why, acts: a.acts, keep: a.keep });
      if (a.keep && B.of(k).hands) continue;
      const list = a.acts?.length ? a.acts : [{ act: { do: 'rest' }, for: ROUND }];
      S.push([k, list, 0, a.tag]);
    }
    S.push(...NEXT.splice(0).filter(([k]) => !S.some((x) => x[0] === k)));
    if (S.length) start(S);
    react();
  };
  // 입. 말은 내용의 길이만큼 걸리고, 끝난 초에 들린다. 하던 말이 있으면 거기서 끊긴다
  const speak = (k, say) => {
    const t = now(),
      was = B.of(k).mouth;
    if (was) utter(k, was, 1);
    /* 입이 물에 잠기면 소리가 안 난다 */ if (B.of(k).told.deep === 'under') return;
    let to = say.to;
    if (to?.p) {
      /* 그 점에 있는 그 얼굴 */ const L = B.all().filter((b) => b.k !== k && b.alive && (to.face === undefined || b.face === to.face));
      const d = (b) => {
        const p = T.at(b.k, t).p;
        return (p[0] - to.p[0]) * (p[0] - to.p[0]) + (p[2] - to.p[2]) * (p[2] - to.p[2]);
      };
      to = L.filter((b) => d(b) < 9).sort((a, b) => d(a) - d(b))[0]?.k ?? 'all';
    }
    tell.speak(k, { to: to ?? 'all', loud: say.loud ?? 0.3, c: say.c, from: t, end: t + secs(say.c) });
  };
  const utter = (k, m, cut) => {
    const p = T.at(k, now()).p;
    /* 하다 만 말은 이 초의 소리를 나눠 준 뒤에 끊긴다. 다음 초에 닿는다 */ own.news.do.put({ t: now() + (cut ? 1 : 0), kind: 'say', by: k, voice: B.of(k).voice, p: [p[0], p[1] + 1.2, p[2]], to: m.to, loud: m.loud, c: cut ? { cut: 1 } : m.c });
    tell.speak(k, null);
  };
  // 하던 것이 손을 떠났거나 없어졌으면 그 초에 안다. 몸짓이 끝날 때까지 빈손으로 잇지 않는다. 끊긴 이들의 이름을 돌려준다
  // 저절로 놓치는 것도 남이 채 가는 것도 떨어지는 것도 같다: 다루던 것이 옮겨졌고, 이제 그것에 할 수 있는 것이 없다
  let held = T.last();
  const lost = () => {
    const K = new Set(T.moved(held)?.ks ?? []),
      t = now();
    held = T.last();
    if (!K.size) return [];
    const L = B.all().filter((b) => {
      const h = b.hands;
      if (!h?.on || !K.has(h.on)) return false;
      const c = h.list[h.i],
        l = law(c);
      /* 다가가며 뻗는 손은 닿을 때까지 기다린다 */ return !c.feet && !l.feet && l.sofar && !l.once?.(h.act, b.k) && !l.wants(h.act, b.k, Math.max(1, t - h.since)).length;
    });
    return L.length ? settle([], new Set(L.map((b) => b.hands.on))).filter((e) => e.broke || e.over).map((e) => e.k) : [];
  };
  // 옮겨지거나 생기거나 없어진 것은 눈에 들 것을 바꾼다: 떠난 데와 온 데의 바닥 칸(c)을 눈이 미치는 데 있는 이들이 다음 초에 본다. 소리 없는 일이다. 제 손이 옮긴 것은 손이 안다(by)
  let marked = T.last();
  const stirred = () => {
    const s = T.moved(marked),
      t = now(),
      S = new Set();
    marked = T.last();
    for (const [n, k] of (s?.ks ?? []).entries()) {
      const at = s.ats[n];
      /* 누구의 손이나 어느 그릇에 들었으면 그이와 그 그릇이 있는 데다 */ let i = k,
        a = at;
      for (let h; (h = holderOf(a)[0]) !== undefined && !a.p && T.of(h); ) (i = h), (a = T.of(h).at);
      const p = i === k && at.p && at.on === undefined ? at.p : T.of(i) ? T.at(i, t).p : (at.p ?? null),
        c = p ? from.see.spot(p) : -1;
      if (c < 0 || S.has(i + ' ' + c)) continue;
      S.add(i + ' ' + c);
      own.news.do.put({ t, kind: 'stir', p, c, loud: 0, far: FAR, ...(B.of(i) ? { by: i } : {}) });
    }
  };
  const step = () => {
    const t = now(),
      wake = new Set(),
      news = new Set(),
      glance = new Map();
    for (const b of B.all()) if (b.mouth && b.mouth.end <= t) b.alive ? utter(b.k, b.mouth) : tell.speak(b.k, null);
    if (t % SLOW === 0) {
      /* 이어지는 몸짓도 그때까지를 센다. 먹던 빵과 뜨던 물이 겉에서도 그만큼 줄어 보인다 */ settle(
        [],
        new Set(
          B.all()
            .filter((b) => b.alive && b.hands?.on && b.hands.end > t)
            .map((b) => b.hands.on),
        ),
      );
      /* 그 초에 옮겨진 것이 부르는 법칙이 먼저다. 삼킨 국은 배에서 식기 앞에 뜨거운 채로 목을 지난다 */ react();
      const slept = new Map(B.all().map((b) => [b.k, !!b.asleep]));
      for (const L of slow) L.run(SLOW);
      for (const b of B.all()) if (slept.get(b.k) !== !!b.asleep) wake.add(b.k);
      react();
    }
    for (const k of T.ways()) {
      const a = T.of(k)?.at;
      if (a?.falls && a.end <= t) lands.land(k);
    }
    for (const [k, i, p] of walk.treads()) if (T.of(k)?.at.way && T.of(i)) steps.step(k, i, p);
    /* 밟은 것이 무너지면 걷던 몸도 거기서 떨어진다 */ for (const [k, i, p] of walk.upon())
      if (T.of(k)?.at.way && T.of(i) && treads.tread(k, i, p)) {
        walk.stop(k);
        const h = B.of(k).hands;
        if (h && isFeet(h.list[h.i])) tell.step(k, { end: t + 1 });
      }
    react();
    /* 걸음을 먼저 풀고, 손은 그 뒤의 자리로 본다 */ const ended = walk.arrive();
    /* 앞 초에 닿은 것을 느낀 사람과 할 일이 빈 사람 */ for (const b of B.all()) if (b.alive && (b.felt.length || !b.hands)) wake.add(b.k);
    const E = B.all()
      .filter((b) => b.alive && b.hands && ((b.hands.end !== null && b.hands.end <= t) || (ended.has(b.k) && isFeet(b.hands.list[b.hands.i]))))
      .filter((b) => {
        /* 다가가며 뻗는 손은 닿거나 때가 다할 때까지 기다린다 */ const h = b.hands,
          c = h.list[h.i];
        if (!c.feet || !b.feet || !c.for || t >= h.from + c.for || law(c).wants(h.act, b.k, t - h.since).length) return true;
        tell.step(b.k, { end: t + 1 });
        return false;
      })
      .map((b) => ({ k: b.k }));
    beat(
      B.all()
        .filter((b) => b.alive && b.hands?.beat && b.hands.beat <= t && !(b.hands.end !== null && b.hands.end <= t))
        .map((b) => b.k),
    );
    const done = settle(E),
      S = [];
    react();
    for (const e of done) {
      if (e.mid) {
        if (e.broke || e.over) wake.add(e.k);
        continue;
      }
      const n = e.h.i + 1;
      if (!e.short && e.h.list[n] && ready(e.k, e.h.list, n)) S.push([e.k, e.h.list, n, e.h.tag]);
      else {
        tell.begin(e.k, null);
        wake.add(e.k);
      }
    }
    S.push(...NEXT.splice(0));
    if (S.length) start(S);
    /* 닿은 말과 일. 들리지도 보이지도 않을 만큼 먼 사람은 깨우지 않는다 */ for (const n of own.news.read.due(t))
      for (const b of B.all()) {
        if (!b.alive || n.by === b.k) continue;
        const p = T.at(b.k, t).p,
          d = Math.sqrt((p[0] - n.p[0]) * (p[0] - n.p[0]) + (p[2] - n.p[2]) * (p[2] - n.p[2]));
        if (!reaches(n, d, !!b.asleep)) continue;
        if (!wake.has(b.k)) news.add(b.k);
        if (n.c !== undefined) glance.set(b.k, [...(glance.get(b.k) ?? []), n.c]);
      }
    for (const b of B.all()) {
      if (!b.alive) continue;
      if (t - b.sawAt >= ROUND) wake.add(b.k);
      /* 떠올리기로 한 때. 자면 깰 때까지 미뤄진다 */ if (b.mindAt && b.mindAt <= t && !b.asleep) {
        tell.mind(b.k, null);
        wake.add(b.k);
      }
    }
    /* 걷는 이의 눈에는 다가가는 것이, 선 이의 눈에는 다가오는 것이 달라져 보인다 */ if (T.ways().some((k) => B.of(k)))
      for (const k of minds.keys()) {
        const C = sense.nearer(k);
        if (C.length) glance.set(k, [...(glance.get(k) ?? []), ...C]);
      }
    for (const k of glance.keys()) if (!wake.has(k)) news.add(k);
    for (const k of wake) news.delete(k);
    /* 데고 있는 살이 눈에 띄게 달라진 몸도 이 초에 센다. 자는 이도 그래서 깬다 */ react(new Set([...wake, ...B.all().flatMap((b) => (b.due <= t ? [b.k] : []))]));
    for (const k of lost()) wake.add(k), news.delete(k);
    feel(
      [...wake, ...news].filter((k) => B.of(k).alive).sort((a, b) => a - b),
      news,
      glance,
    );
    own.news.do.clear(t);
    walk.clash();
    react();
    lost();
    stirred();
  };
  // 다음에 무슨 일이 있는 초
  const next = () => {
    const t = now();
    let n = (Math.floor(t / SLOW) + 1) * SLOW;
    for (const b of B.all()) {
      if (!b.alive) continue;
      if (b.mouth) n = Math.min(n, Math.max(t + 1, b.mouth.end));
      if (b.hands?.beat) n = Math.min(n, Math.max(t + 1, b.hands.beat));
      if (b.felt.length || (b.feet && T.of(b.k).at.way)) n = t + 1;
      if (b.mindAt && !b.asleep) n = Math.min(n, Math.max(t + 1, b.mindAt));
      if (b.due) n = Math.min(n, Math.max(t + 1, b.due));
      n = Math.min(n, Math.max(t + 1, b.hands ? (b.hands.end ?? t + ROUND) : t + 1), Math.max(t + 1, b.sawAt + ROUND));
    }
    for (const k of T.ways()) if (T.of(k).at.falls) n = Math.min(n, Math.max(t + 1, T.of(k).at.end));
    return Math.min(n, walk.next(), Math.max(t + 1, own.news.read.next()));
  };
  return {
    // 저장한 것을 읽었거나 벤치가 무엇을 옮겼으면 걷는 길의 닿는 때를 다시 센다
    again: walk.all,
    react,
    // sec 초를 살린다
    run: (sec) => {
      const end = now() + sec;
      /* 그사이 벤치가 바꾼 것이 부르는 법칙부터 */ react();
      stirred();
      for (;;) {
        const n = next();
        if (n > end) break;
        own.time.do.step(n - now());
        step();
      }
      if (now() < end) own.time.do.step(end - now());
    },
  };
};
