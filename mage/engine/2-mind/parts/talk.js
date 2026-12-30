// 말을 걸고 묻고 대답하고 옮긴다. 대꾸가 없을 수 있다. 들은 것은 참이 아니라 「누가 그렇게 말했다」로 남는다
// 들은 말은 여기서 먼저 알아듣고 m.heard 에 적어 둔다. 무엇을 달라는 말은 give 가, 누가 가져갔느냐는 말은 own 이, 고맙고 미안한 말은 folk 가 거기서 읽는다
import { press, cl, BOTHER } from '../tools.js';
import { ask, bid, core, hole, isAsk, secs } from '../../0-kernel/say.js';
// 같은 말을 같은 사람에게 다시 하지 않는 동안 · 대꾸를 기다리는 동안 · 이야기를 새로 걸기까지 · 식구에게(초). 앞의 하나와 셋째 넷째는 옛 엔진(world.talks)의 수, 나머지는 잠정
const AGAIN = 21600,
  WAIT = 8,
  GAP = 9000,
  KIN = 15600,
  /* 말을 걸 만한 거리(m) · 이만큼 멀어지면 이야기가 끊긴다 */ CLOSE = 4,
  FAR = 9,
  /* 다시 외치기까지 마음이 차는 동안(초). 잠정 */ CRY = 600,
  /* 내 눈으로 본 지 이만큼은 남의 말보다 앞선다(초). 잠정 */ EYES = 300;
const HOURS = 3600,
  DAY = 86400;
// 무엇에 대한 말인지. 같은 말을 되풀이하지 않는 데 쓴다
const sig = (c) => {
  const f = core(c) ?? {};
  return JSON.stringify([c.want ? (c.not ? 'nay' : isAsk(c) ? 'ask' : 'want') : c.will ? 'will' : c.feel !== undefined ? 'feel' : '', f.do, f.how, f.w, f.x, f.to, f.s, f.nm === undefined ? 0 : 1, f.eat, f.new, f.do ? Math.round((f.t ?? 0) / 600) : 0]);
};
const pow = (v, n) => {
  let o = 1;
  for (let i = 0; i < n; i++) o *= v;
  return o;
};
export const make = (C, M, W, X) => {
  const P = X.who;
  // 제 몸에서 가장 모자란 것
  const lack = (m) => {
    const g = m.self.g,
      k = ['hunger', 'thirst', 'sleepy', 'cold'].sort((a, b) => g[b] - g[a])[0];
    return m.self.sick > 40 ? 'ill' : g[k] > 45 ? k : 'well';
  };
  // ---- 들었다
  // 알고 싶다는 말에 제 기억에서 찾아 답한다. 모르면 모른다고 한다
  const fill = (m, by, f) => {
    const h = hole(f);
    if (h === 'nm') return X.reply(m, by, f.w === 'me' ? { w: 'me', nm: m.nm } : { w: f.w, nm: m.who[f.w]?.nm ?? null });
    if (h === 'yn') return X.reply(m, by, { s: lack(m) === f.s || m.self.g[f.s] > 41 ? f.s : 'well', w: 'me' });
    if (h === 's') return X.reply(m, by, { s: lack(m), w: 'me' });
    if (h === 'p' && f.w !== undefined) {
      const s = typeof f.w === 'number' ? P.where(m, f.w) : null;
      return X.reply(m, by, s && !s.home ? { w: f.w, p: s.p.map((v) => Math.round(v * 10) / 10), t: s.t } : { w: f.w, p: null });
    }
    if (h === 'p' && f.x !== undefined) {
      /* 남의 집 것은 그 집 사람이 아닌 이에게 일러 주지 않는다 */ const L = X.stock(m)
          .filter((s) => s.n >= 0.5 && ((o) => !o || o.h === undefined || o.h === m.who[by]?.home || P.ours(m, o))(P.owner(m, s)))
          .sort((a, b) => X.gap(m.self.p, a.p) - X.gap(m.self.p, b.p)),
        e = m.eats[f.x],
        /* 그것이 없으면 그만큼 배를 채우거나 목을 축일 다른 것이라도 */ s = L.find((s) => s.like === f.x) ?? (e && L.find((s) => ((k) => m.eats[s.like]?.[k] > 5 && !m.eats[s.like].ill && !m.eats[s.like].no)(e.d > e.h ? 'd' : 'h')));
      return X.reply(m, by, s ? { x: s.like, p: s.p.map((v) => Math.round(v * 10) / 10), n: Math.round(s.n * 10) / 10 } : { x: f.x, p: null });
    }
    return null;
  };
  // 그 사람 말을 얼마나 믿나. 옛 엔진(talk.tell)의 식
  const trusts = (m, by, me) => (by === null ? 0.3 : cl(0.35 + P.rel(m, by).like / 130 - (m.liar[by] ?? 0) * 0.35, 0.05, 1)) * (me ? 1 : 0.85);
  // 일어난 일과 상태를 들었다. 믿는 만큼 내 기억이 된다. 무엇이 달라졌으면 참
  const tell = (m, by, f, me) => {
    const T = trusts(m, by, me);
    if (f.nm) {
      if (typeof f.w === 'number' && P.learn(m, f.w, f.nm)) return 1;
      return 0;
    }
    if (T < 0.3) return 0;
    if (f.x === undefined && f.own === undefined && !f.do && !f.s && f.p && typeof f.w === 'number') {
      const s = m.spot[f.w];
      if (!s || (f.t ?? m.t) > s[1]) {
        m.spot[f.w] = [f.p, Math.min(f.t ?? m.t, m.t - 301)];
        delete m.lost[f.w];
        if (m.talk.sought?.w === f.w) {
          m.talk.sought = null;
          m.talk.led = { w: f.w, t: m.t };
          return 1;
        }
      }
      return 0;
    }
    if (f.s && typeof f.w === 'number') {
      m.said[f.w] = { s: f.s, t: m.t, ...(f.p ? { p: f.p } : {}) };
      /* 물에 빠졌다고 들은 이는 거기서 허우적거리는 줄 안다. 방금 제 눈으로 본 것이 말보다 앞선다 */ if (f.s === 'sunk' && f.p && !(m.t - (m.folk[f.w]?.t ?? -1e9) < EYES)) m.folk[f.w] = { hands: [], worn: [], tall: m.tall, ...m.folk[f.w], gone: undefined, face: f.w, p: f.p, t: m.t, pose: 'crawl', swims: 1, flails: 1 };
      /* 어디 쓰러져 있다고 들었다 */ if (f.p && !(m.spot[f.w]?.[1] > m.t - 300)) {
        m.spot[f.w] = [f.p, m.t - 301];
        delete m.lost[f.w];
      }
      /* 배고프거나 아프거나 물에 빠졌다는 말이면 무엇을 해 줄지 따져 본다 */ return f.s === 'hunger' || f.s === 'ill' || f.s === 'sunk' ? 1 : 0;
    }
    if (f.own !== undefined && !f.do && typeof f.w === 'number') {
      /* 누구네 집에 산다더라 */ if (typeof f.own === 'string') P.lives(m, f.w, +f.own.slice(1), f.p);
      return 0;
    }
    if (f.eat && f.x) {
      /* 지금 그것을 먹으러 가던 길일 수도 있다 */ return X.warn(m, f.x, by ?? '?') ? 1 : 0;
    }
    if (f.x && f.p && !f.do) {
      /* 거기 있다더라. 가 보고 없으면 그 사람 말을 덜 믿게 된다(round) */ const o = m.more.find((q) => q.like === f.x && X.gap(q.p, f.p) < 0.6);
      if (!o && f.n > 0) m.more.push({ id: m.nid++, like: f.x, p: f.p, look: {}, n: f.n, t: m.t, said: by ?? '?' });
      /* 먹을 것이 어디 있느냐고 물은 데 대한 답이면, 모르던 것도 먹을 것인 줄 안다 */ if (me && f.n > 0 && m.talk.quest && m.t - m.talk.quest.t < 60) X.heed(m, f.x, by ?? '?');
      return m.eats[f.x] && press(Math.max(m.self.g.hunger, m.self.g.thirst)) > BOTHER ? 1 : 0;
    }
    if (f.do && f.w !== 'me') {
      const { src, hop, hey, ...e } = f;
      const N = f.not ? null : P.note(m, e, { src: by ?? '?', hop: hop ?? 0, trust: T });
      /* 마음에 크게 닿는 소식이면 그렇다고 한다 */ const v = N ? P.felt(m, N.d) : 0;
      if (me && by !== null && (v > 4 || v < -4)) X.reply(m, by, { feel: v > 0 ? 0.5 : -0.5, of: { do: f.do, how: f.how, w: f.w } });
      return v < -4 ? 1 : 0;
    }
    return 0;
  };
  // 지금 남 때문에 견디는 것(life 의 plight). 이만큼은 한담할 마음이 없다. 겪은 줄이 없는 땅에서는 모른다
  const plight = (m) => X.plight?.(m) ?? [],
    fret = (m) => plight(m)[0]?.v ?? 0;
  // 제 힘으로 못 나오는 이를 보면 소리쳐 알린다. 누구에게랄 것 없이 들리는 데까지. 외치고 나면 한동안 마음이 찬다. 5단계에서 소리를 낸 줄이 생기면 없앤다
  const cry = (m, x) => {
    for (const { f, q, v } of plight(m)) {
      if (m.bears === f) continue;
      const u = v * cl((m.t - (m.talk.cried?.[f] ?? -1e9)) / CRY, 0, 1) - BOTHER;
      x.say('외침', u, () => {
        m.talk.cried = { ...m.talk.cried, [f]: m.t };
        return { to: 'all', loud: 1, c: P.tells(m, null, { s: q.swims || q.sunk ? 'sunk' : 'ill', w: f, p: q.p.map((n) => Math.round(n * 10) / 10) }) };
      }, { w: f });
    }
  };
  // 이야기의 제 쪽. 들은 사람은 대꾸할 마음이 있을 때 제 쪽을 연다. 옛 엔진(world.heeds)의 문턱
  const chat = (m) => m.aims.find((a) => a.part === 'talk' && a.what === '이야기');
  const open = (m, f, heard) => X.plant(m, { part: 'talk', what: '이야기', key: { w: f }, aim: { w: f, left: 1 + Math.round((m.nature.말수 ?? 0.5) * 1.6) + (m.heart.lonely > 45 ? 1 : 0), said: 0, heard, dud: 0 }, when: m.t + 1, lips: 1 });
  const listen = (m, by, h, F) => {
    const me = h.to === 'me';
    let think = 0;
    if (F.hey && h.whom !== undefined) P.learn(m, h.whom, F.hey);
    if (me && by !== null) {
      P.answered(m, by);
      m.heart.lonely = Math.max(0, m.heart.lonely - 7);
      const c = chat(m);
      if (c?.aim.w === by) {
        c.aim = { ...c.aim, heard: m.t, dud: 0 };
        c.when = m.t + 1;
      } else if (!c && m.self.g.hunger < 78 && m.self.g.thirst < 76 && P.rel(m, by).like >= -5 && !(m.t - (m.talk.met[by] ?? -1e9) < HOURS) && !m.self.asleep) open(m, by, m.t);
      think = 'lips';
    }
    if (isAsk(F)) return (me && by !== null && fill(m, by, F.want.know)) || think ? 'lips' : 0;
    if (F.want || F.will || F.feel !== undefined) return think;
    /* 곁에서 들은 말도 귀에 들어온 사실은 내 것이 된다 */ return tell(m, by, F, me) || think;
  };
  // ---- 무엇을 꺼낼까: 할 말, 소식, 상대, 내 몸
  const topic = (m, w, x) => {
    const L = [],
      t = m.t,
      T = m.nature,
      r = P.rel(m, w),
      g = m.self.g,
      told = (m.talk.told[w] ??= {}),
      q = m.folk[w] && t - m.folk[w].t < 300 ? m.folk[w] : null,
      h = x.h,
      old = m.age >= 50;
    const add = (v, c, o) => {
      const k = sig(c);
      if (v > 0 && !(t - (told[k] ?? -1e9) < AGAIN)) L.push({ v, c, k, ...o });
    };
    for (const s of m.talk.say) {
      if (s.to === w) add(60, s.c, { say: s });
      /* 그 사람 식구에게 전해 달라고 한다. 싫은 소리는 남에게 맡기지 않는다 */ else if (!s.via && t - s.t > HOURS && !s.sent && r.like > 30 && !(s.c.feel < 0) && m.who[w]?.home !== undefined && m.who[w].home === m.who[s.to]?.home) add(30, bid({ do: 'say', w, to: s.to, c: s.c }), { pass: s });
    }
    for (const e of m.ev) {
      const f = e.f;
      if (e.told[w] || f.w === w || f.to === w || f.from === w || e.by?.includes(w) || (f.w === 'me' && f.sly)) continue;
      const age = (t - e.t) / DAY,
        v = e.sal * pow(0.86, Object.keys(e.told).length) * (age < 3 ? 1 - age * 0.25 : age > 10 ? (old ? 0.5 : 0.16) : 0.14) * (typeof f.w === 'number' && P.kin(m, f.w) && f.took ? 0.1 : 1) * (0.6 + 0.7 * (T.말수 ?? 0.5)) * 0.6,
        { let: _, ...plain } = f;
      add(v, { ...plain, ...(e.src !== undefined ? { src: e.src, hop: e.hop + 1 } : {}) }, { ev: e.id });
    }
    if (q) {
      if (q.ill || q.hurt) add(44, bid({ s: 'well', w }));
      if (q.thin) add(24, ask({ s: 'hunger', w, yn: '?' }));
    }
    const s = lack(m);
    if (s !== 'well') add(12 + (s === 'ill' ? 10 : press(g[s]) * 0.2), { s, w: 'me' });
    if (m.talk.sought && m.talk.sought.w !== w && t - m.talk.sought.t < 14400 && !m.talk.sought.asked.includes(w)) add(58, ask({ w: m.talk.sought.w, p: '?' }), { seek: 1 });
    /* 어디 있는지 모르는 먹을 것과 마실 것은 곁의 사람에게 묻는다 */ for (const [n, k] of [
      ['hunger', 'h'],
      ['thirst', 'd'],
    ])
      if (press(g[n]) > BOTHER) {
        const A = Object.keys(m.eats)
          .filter((y) => m.eats[y][k] > (k === 'h' ? 5 : 8) && !m.eats[y].ill)
          .sort((a, b) => m.eats[b][k] - m.eats[a][k] || (a < b ? -1 : 1));
        if (A.length && !x.stock().some((o) => o.n >= 0.3 && m.eats[o.like]?.[k] > 2 && P.shy(m, o) === 0)) /* 허기 42에서 옛 엔진의 값(20)과 같고, 그 밑에서는 수고만큼 준다. 잠정 */ add(20 * Math.min(1, (press(g[n]) - BOTHER) / 5.6) + press(g[n]) * 0.4 - (P.named(m, w) ? 0 : 14 * T.겁), ask({ x: A[0], p: '?' }));
      }
    if (m.home !== null && m.who[w]?.home !== m.home && m.age > 10) {
      const n = X.larder(m, x.stock());
      if (n < P.crew(m) * 45) add(14, { s: 'poor', w: 'me' });
    }
    /* 사람에 대한 마음 */ if (r.like > 25) {
      let z = null,
        v = 16;
      for (const k in m.rel) {
        if (+k === w || (m.who[k]?.home !== undefined && m.who[k].home === m.who[w]?.home)) continue;
        const b = m.rel[k].sore * 0.6 + Math.max(0, -m.rel[k].like) * 0.4;
        if (b > v) {
          v = b;
          z = +k;
        }
      }
      if (z !== null) add(Math.min(30, 8 + v * 0.4), { feel: -0.9, of: { w: z } });
      else for (const k in m.rel) if (+k !== w && !P.kin(m, +k) && m.rel[k].like > 62) add(9, { feel: 0.9, of: { w: +k } });
    }
    /* 처음 보는 사람: 누구인지 묻고 제 이름을 댄다 */ if (!P.named(m, w)) add(26 + 12 * (T.말수 ?? 0.5) - 10 * T.겁 + (old ? 5 : 0), ask({ w, nm: '?' }));
    if (m.nm !== null && !m.who[w]?.told && !P.named(m, w)) add(20 + 14 * (T.말수 ?? 0.5) - 12 * T.겁, { w: 'me', nm: m.nm });
    /* 잘 데가 없어 보이는 사람에게 묵고 가라고 한다. 옛 엔진(talk.topic 묵음)의 식 */ if (m.age > 25 && m.home !== null && P.meet(m, w).home === undefined) {
      const b = P.spare(m, w);
      if (b) add(6 + 18 * T.인정 + r.like * 0.3 - 8 * T.겁 + (h > 15 ? 16 : 0), bid({ do: 'pose', pose: 'lie', w, p: b }), { room: b });
    }
    /* 못 보던 사람이 왔다 */ for (const k in m.who) {
      const o = m.who[k];
      if (+k !== w && o.nm === undefined && t - o.f < 2 * DAY && P.named(m, w) && Object.keys(o.spread ?? {}).length < 4) add(34 - (t - o.f) / 9600, { w: +k, p: m.spot[k]?.[0], t: m.spot[k]?.[1], new: 1 }, { spread: +k });
    }
    for (const k in m.eats) if (m.eats[k].ill && m.eats[k].by !== w) add(42 - (t - (m.eats[k].t ?? t)) / 13200, { x: k, eat: 'ill' });
    /* 묻는 것은 모르기 때문이다. 어떤지 들은 지 오래일수록 궁금하고, 눈앞에서 성해 보이면 덜 궁금하다 */ const heard = m.said[w] ? t - m.said[w].t : Infinity,
      unsure = (dt) => (dt === Infinity ? 1 : dt / (dt + DAY));
    add(14 * unsure(heard) * (0.4 + P.caring(m, w)) * (q ? 0.6 : 1), ask({ w, s: '?' }));
    /* 반가움은 못 본 동안에서 나온다. 시각이 정하지 않는다 */ const met = m.talk.met[w] === undefined ? Infinity : t - m.talk.met[w];
    add(16 * unsure(met * 2) * (0.4 + Math.max(0, r.like) / 100), { feel: 0.5, of: { w } });
    /* 밖에서 본 먹을 것은 그 사람에게도 쓸모가 있다 */ for (const o of m.more)
      if (o.n >= 1 && o.said === undefined && t - o.t < DAY && m.eats[o.like]?.h > 2 && !m.eats[o.like].ill && !m.eats[o.like].no && P.owner(m, { like: o.like, p: o.p, marks: o.marks }) === null)
        add(5 + press(P.caring(m, w) * 60), { x: o.like, p: o.p.map((v) => Math.round(v * 10) / 10), n: Math.round(o.n * 10) / 10 });
    L.sort((a, b) => b.v - a.v || (a.k < b.k ? -1 : 1));
    return L[0]?.v > BOTHER ? L[0] : null;
  };
  // 말했다. 무엇을 누구에게 했는지 기억한다
  const spoke = (m, w, k) => {
    const told = (m.talk.told[w] ??= {});
    told[k.k] = m.t;
    for (const s in told) if (m.t - told[s] > AGAIN) delete told[s];
    if (k.ev) m.ev.find((e) => e.id === k.ev).told[w] = 1;
    if (k.say) m.talk.say = m.talk.say.filter((s) => s !== k.say);
    if (k.pass) k.pass.sent = 1;
    if (isAsk(k.c) && k.c.want.know.x !== undefined) m.talk.quest = { x: k.c.want.know.x, t: m.t };
    if (k.seek) m.talk.sought.asked.push(w);
    if (k.room) P.offer(m, k.room, w);
    if (k.spread) (m.who[k.spread].spread ??= {})[w] = 1;
    if (k.c.nm !== undefined && k.c.w === 'me') P.meet(m, w).told = 1;
    m.heart.lonely = Math.max(0, m.heart.lonely - 2);
  };
  // 이름을 아는 사람은 부르며 말한다. 어버이에게는 이름을 부르지 않는다
  const hey = (m, w, c) => (P.named(m, w) && !m.who[w].elder && (c.want?.do || c.feel <= -1) ? { ...c, hey: m.who[w].nm } : c);
  const speak = (m, w, k) => {
    const say = P.call(m, w, hey(m, w, k.c));
    spoke(m, w, k);
    m.talk.until = m.t + secs(say.c);
    return say;
  };
  // 할 말을 마음에 담아 둔 만큼. 제 잘못은 정직한 만큼, 남의 잘못은 성미만큼 민다. 옛 엔진(talk.urge)의 식
  const urge = (m, s) => (s.push ?? 0) + (!(s.c.feel < 0) ? 7 : core(s.c)?.w === 'me' ? 6 + 12 * (m.nature.정직 ?? 0.5) : 5 + 12 * m.nature.성미 + P.rel(m, s.to).sore * 0.12);
  return {
    born: (m, o) => {
      P.born(m, o);
      Object.assign(m, { talk: { told: {}, met: {}, say: [], sought: null, led: null, odd: [] }, said: {}, heard: [], saw: [], let: {}, heart: { lonely: 30, bored: 20, t: m.t, ...(o.heart ?? {}) } });
    },
    near: (m, v) => {
      P.fade(m);
      m.heard = [];
      for (const q of v.movers)
        if (q.face !== undefined) {
          P.meet(m, q.face);
          m.spot[q.face] = [q.p, v.t];
          delete m.lost[q.face];
        }
      let think = 0;
      /* 눈앞에서 손들이 한 일을 알아보고 새긴다. 나에게 내민 손과 내 몸에 닿은 것은 갈래들이 m.saw 에서 읽는다 */ m.saw = [];
      for (const h of v.happened) {
        /* 손놀림이 보인 사람은 거기 있다 */ if (h.who?.face !== undefined && h.p) {
          P.meet(m, h.who.face);
          m.spot[h.who.face] = [h.p, v.t];
          delete m.lost[h.who.face];
        }
        const f = P.sees(m, h);
        if (!f) continue;
        m.saw.push(f);
        if (!f.offer && !f.both && f.x !== '?') P.note(m, f, { by: P.beside(m, f) });
      }
      /* 돌아보고 누구인지 안 말은 이제 알아듣는다 */ const late = m.talk.odd.filter((h) => m.voices[h.voice] !== undefined && v.t - h.t < 5);
      m.talk.odd = [];
      for (const h of [...late, ...v.heard]) {
        if (h.voice === undefined) continue;
        const by = P.voice(m, h);
        /* 모르는 목소리가 나를 부른다. 그쪽을 돌아본다 */ if (by === null && h.to === 'me' && h.t === undefined && !m.self.asleep) {
          m.talk.odd.push({ ...h, t: v.t });
          think ||= 'look';
        }
        if (by !== null) {
          P.meet(m, by);
          m.spot[by] = [[m.self.p[0] + h.from[0], m.self.p[1], m.self.p[2] + h.from[1]], v.t, 1];
          delete m.lost[by];
        }
        if (h.c === undefined || h.c.cut) continue;
        if (m.talk.odd.some((o) => o.voice === h.voice)) continue;
        const F = P.hears(m, by, h);
        m.heard.push({ by, me: h.to === 'me' ? 1 : 0, c: F });
        const r = listen(m, by, h, F);
        if (r && think !== 1 && think !== 'look') think = r;
      }
      return think;
    },
    round: (m, v) => {
      for (const q of v.people)
        if (q.face !== undefined) {
          P.meet(m, q.face);
          m.spot[q.face] = [q.p, v.t];
          delete m.lost[q.face];
        }
      /* 부른 이의 얼굴이 보이면 다음 초에 알아듣는다 */ if (m.talk.odd.filter((h) => P.voice(m, h) !== null).length) X.plant(m, { part: 'talk', what: '돌아봄', key: {}, aim: {}, when: m.t + 1, lips: 1 });
      /* 있다더니 가 보니 없다. 그 사람 말을 덜 믿는다 */ for (const o of m.more) {
        if (o.said === undefined) continue;
        if (o.n > 0 && o.t !== v.t) continue;
        if (o.n === 0 && o.said !== '?') m.liar[o.said] = (m.liar[o.said] ?? 0) + 0.3;
        delete o.said;
      }
      return 0;
    },
    lips: (m, x) => {
      cry(m, x);
      const t = m.t,
        busy = !!m.self.says,
        g = m.self.g;
      for (const a of [...m.aims]) {
        if (a.part !== 'talk') continue;
        const w = a.aim.w;
        if (a.what === '돌아봄') {
          if (!a.when) X.uproot(m, a);
          continue;
        }
        if (a.what === '대꾸') {
          /* 대꾸할지도 제 마음이다: 미운 사람, 몸이 급한 때에는 말이 안 나온다 */ const r = P.rel(m, w),
            v = 8 + a.aim.push + r.like * 0.2 + 4 * (m.nature.말수 ?? 0.5) - r.sore * 0.25 - press(Math.max(g.hunger, g.thirst)) * 0.15; /* 잠정 */
          if (t - a.since > 60 || !P.here(m, w, 14) || !(v > 0)) X.uproot(m, a);
          else if (busy) a.when = Math.max(t + 1, m.talk.until ?? 0);
          else
            x.say('대꾸', 20 + v, () => {
              X.uproot(m, a);
              /* 물어서 답한 것도 한 말이다 */ (m.talk.told[w] ??= {})[sig(a.aim.c)] = t;
              const say = P.call(m, w, a.aim.c);
              m.talk.until = t + secs(say.c);
              return say;
            });
          continue;
        }
        if (a.what !== '이야기') continue;
        const c = a.aim,
          end = () => {
            m.talk.met[w] = t;
            X.uproot(m, a);
          };
        /* 가 버렸거나 잠들었거나 할 말을 다 했으면 내 쪽을 닫는다 */ if (!P.here(m, w, FAR) || !P.awake(m, w) || c.left <= 0 || g.hunger > 78 || g.thirst > 76) {
          end();
          continue;
        }
        if (busy || t < c.heard + 1) {
          a.when = Math.max(t + 1, m.talk.until ?? 0);
          continue;
        }
        /* 대꾸를 기다리다 없으면 한 번 더 말해 보고, 그래도 없으면 그만둔다 */ let dud = c.dud;
        if (c.said > c.heard) {
          if (t < c.said + WAIT) {
            a.when = c.said + WAIT;
            continue;
          }
          if (++dud > 1) {
            end();
            continue;
          }
        }
        const k = topic(m, w, x);
        if (!k) {
          end();
          continue;
        }
        x.say(
          '이야기',
          10 + k.v * 0.1 - fret(m),
          () => {
            const say = speak(m, w, k),
              done = t + secs(say.c);
            return { say, aim: { ...c, left: c.left - 1, said: done, dud }, mind: done + WAIT };
          },
          { w },
        );
      }
      /* 이야기를 새로 건다. 할 말이 있는 사람부터, 그다음은 오래 말 안 한 사람 */ if (!busy && !chat(m)) {
        let b = null,
          bv = 0;
        for (const k in m.spot) {
          const w = +k,
            r = P.rel(m, w),
            gap = t - (m.talk.met[w] ?? -DAY),
            due = m.talk.say.some((s) => s.to === w);
          if (!P.here(m, w, CLOSE) || !P.awake(m, w) || (due ? gap < 480 : gap < (P.kin(m, w) ? KIN : GAP) || r.like < -5 || x.late)) continue;
          /* 말하고 싶은 만큼. 옛 엔진은 여섯 분마다 이 수(%)로 던졌다. 마음에는 우연이 없으므로 오래 말 안 한 만큼 커지게 한다 */ const v = due
            ? 60
            : ((1 + 4 * (m.nature.말수 ?? 0.5) + m.heart.lonely * 0.22 + r.like * 0.02 + (P.named(m, w) ? 0 : 3 + 4 * (m.nature.말수 ?? 0.5) - 6 * m.nature.겁)) * Math.min(24, gap / HOURS)) / 3 - 6;
          if (v > bv) {
            bv = v;
            b = w;
          }
        }
        const k = b === null ? null : topic(m, b, x);
        if (k)
          x.say(
            '이야기',
            bv - fret(m),
            () => {
              const w = b,
                say = speak(m, w, k),
                done = t + secs(say.c),
                a = open(m, w, 0);
              return { say, aim: { ...a.aim, left: a.aim.left - 1, said: done }, mind: done + WAIT };
            },
            { w: b },
          );
      }
    },
    cand: (m, x) => {
      if (m.self.asleep) return;
      const t = m.t;
      /* 할 말이 남은 사람에게 간다 */ m.talk.say = m.talk.say.filter((s) => t - s.t < 2 * DAY);
      if (!x.late)
        for (const s of m.talk.say) {
          if (t - (s.tried ?? -1e9) < 10800 || P.here(m, s.to, CLOSE)) continue;
          const p = P.where(m, s.to);
          if (p) x.add('할 말', urge(m, s) - X.cost(m, x.far(p.p), x.dark), () => ((A) => A && { acts: [...A, { act: { do: 'rest' }, for: 5 }], aim: { w: s.to, say: 1 } })(X.visit(m, s.to)), { w: s.to }, p.p);
        }
      /* 일러 준 데로 가 본다 */ const l = m.talk.led;
      if (l && t - l.t < 10800 && !P.here(m, l.w, 6)) {
        const p = P.where(m, l.w);
        if (p) x.add('걱정', 16 + 8 * m.nature.인정 - X.cost(m, x.far(p.p), x.dark), () => ((A) => A && { acts: [...A, { act: { do: 'rest' }, for: 5 }], aim: { w: l.w } })(X.visit(m, l.w)), { w: l.w }, p.p);
      } else m.talk.led = null;
    },
    // 찾아갔는데 없더라. 어디 있는지 남에게 묻게 된다
    next: (m, a) => {
      if (a.c !== undefined || a.left !== undefined) return { aim: a, mind: m.t + 2 };
      if (!P.here(m, a.w, 5) || m.t - m.spot[a.w][1] > 240) {
        m.lost[a.w] = m.t;
        m.talk.led = null;
        m.talk.sought = { w: a.w, t: m.t, asked: m.talk.sought?.w === a.w ? m.talk.sought.asked : [] };
        for (const s of m.talk.say) if (s.to === a.w) s.tried = m.t;
      }
      return {};
    },
    worth: (m, a) => (a.c !== undefined || a.left !== undefined ? 0.01 : 8),
  };
};
