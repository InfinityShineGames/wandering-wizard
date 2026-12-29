// 사람에 대한 기억. 얼굴과 이름, 사는 데, 사이, 마지막으로 본 데. 남의 속은 없다: 겉모습과 말에서 안 것뿐이다
// 말을 제 기억으로 알아듣는 것과 제 뜻을 말로 바꾸는 것, 본 일과 들은 일을 새기는 것도 여기 있다. talk · folk · give · own 이 함께 쓴다
//
// m.nm 내 이름 · m.age · m.home 제집 · m.who { 얼굴: { nm 이름, home 사는 집, kin 식구, young 아이, f 처음 본 때, told 내 이름을 말했다 } }
// m.rel { 얼굴: { like -100 ~ 100, sore 0 ~ 100, no 내 바람을 마다한 때, base 돌아가는 값 } } · m.voices { 목소리: 얼굴 }
// m.spot { 얼굴: [점, 때, 1 목소리로만 안 것] } 마지막으로 본 데 · m.lost { 얼굴: 때 } 가 봤더니 없더라 · m.homes { 집: { p, r, from, to 처음 표의 몇째부터 몇째까지 } }
// m.ev [{ id, f 사실, t, src 누구에게 들었나, hop, sal 얼마나 남나, d 누구의 무엇이 얼마나, told { 얼굴: 1 }, by [함께 본 얼굴] }]
// m.tags [{ like, marks }] 내 것에 난 자국. 어디서 보아도 알아본다
// m.laid [{ like, p, w 누가 거기 두었나, own 누구 것인가, marks, t }] · m.carry { 'me' 나 얼굴: { 무엇: { own, marks, t } } } 쥐고 있는 그것이 누구 것인가
// 누가 두었나와 누구 것인가는 다르다. 집을 때 알던 임자가 손을 거쳐 놓은 데까지 따라가고, 준 사람이 주었을 때만 바뀐다
// · m.may [{ x, w 누가 써도 된다고 했나, n, t }] · m.liar { 얼굴: 얼마나 못 믿나 }
import { swap, core, loudFor, PERSON } from '../0-kernel/say.js';
import { gap } from './memory.js';
import { BETWEEN } from '../0-kernel/body.js';
import { exp } from '../0-kernel/num.js';
// 이름을 모르는 사람이 거기 있던 사람인지 맞춰 보는 거리(m) · 기억하는 일의 수 · 같은 일로 보는 때의 어긋남(초). 잠정
const THERE = 2.5,
  KEEP = 70,
  ONCE = 240,
  /* 답이 없던 사람에게 다시 물을 마음이 반으로 돌아오는 동안(초). 옛 엔진(mind.lostFor)이 다시 묻기까지의 300분 */ HUSH = 18000,
  /* 자던 사람이 깼을 만하다고 여기기까지(초). 잠정 */ NAP = 14400,
  /* 잠긴 채 이만큼 지나면 살아 있으리라는 바람이 줄기 시작한다(초). 물속의 숨은 4분이다 · 살려 달라는 말을 들으면 이만큼은 그 말을 믿는다(초) · 허우적거리는 이의 위태로움. 잠정 */ BREATH = 300,
  /* 이 안에 놓인 것이면 한 살림으로 본다(m). 방 하나의 반. 잠정 */ ROOM = 3,
  LONG = 600,
  /* 재워 준다고 권한 자리를 비워 두는 동안(초). 하룻밤 */ OFFER = 43200,
  FLAILS = 85,
  DAY = 86400,
  cl = (x, a, b) => (x < a ? a : x > b ? b : x);
const flat = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[2] - b[2]) * (a[2] - b[2]));
// 못 견디게 된 만큼 0 ~ 100(tools.press 와 같은 식. 저쪽이 이 파일을 부르므로 여기 따로 둔다)
const press = (v) => (v <= 18 ? 0 : ((v - 18) / 82) * ((v - 18) / 82) * 100);
const r1 = (v) => Math.round(v * 10) / 10;
export const make = (C) => {
  // 물건의 값어치. 겉으로 아는 것이다. 옛 엔진(feel.worth)의 식
  const worthOf = (x, n = 1) => Math.min(80, n * (C.kinds[x]?.worth ?? 0.2) * 4);
  const O = {
    flat,
    worthOf,
    born: (m, o) => {
      Object.assign(m, { nm: o.nm ?? null, age: o.age ?? 30, home: o.home ?? null, who: o.who ?? {}, rel: o.rel ?? {}, voices: o.voices ?? {}, homes: o.homes ?? {}, kit: o.kit ?? {}, spot: {}, lost: {}, ev: [], used: {}, laid: [], may: [], liar: {}, tags: [], carry: {}, relT: m.t });
      const H = m.homes[m.home];
      /* 제 것과 제집 것에 난 자국은 손에 익었다 */ for (const o of C.first) if (o.marks && (m.kit[o.i] === 'me' || (H && m.kit[o.i] === undefined && o.i >= H.from && o.i <= H.to))) O.tag(m, { like: o.kind, marks: o.marks });
    },
    // 거기 있던 것에 난 자국. 본 적이 없으면 없는 줄로 안다
    marks: (m, like, p) => (m.more.find((o) => o.like === like && o.marks && gap(o.p, p) < 0.4) ?? C.first.find((o) => o.kind === like && o.marks && o.p && gap(o.p, p) < 0.4))?.marks,
    // 내 것의 자국을 외운다
    tag: (m, s) => {
      if (s.marks && !O.marked(m, s)) m.tags = [...m.tags, { like: s.like, marks: s.marks }].slice(-30);
    },
    // 내 것에 있던 그 자국인가. 자국이 없는 것은 똑같이 생긴 것과 가리지 못한다
    marked: (m, s) => !!s.marks && m.tags.some((o) => o.like === s.like && JSON.stringify(o.marks) === JSON.stringify(s.marks)),
    kin: (m, f) => !!m.who[f]?.kin,
    // 아이인가. 아는 사람은 기억에서, 모르는 사람은 키에서
    young: (m, f) => (m.who[f]?.nm !== undefined ? !!m.who[f].young : (m.folk[f]?.tall ?? 9) < 1.35),
    named: (m, f) => m.who[f]?.nm !== undefined,
    // 그 사람과의 사이. 처음 보는 사람은 믿음과 겁이 정한다. 옛 엔진(mind.rel)의 식
    rel: (m, f) => {
      const b = 6 + 10 * (m.nature.믿음 ?? 0.5) - 8 * m.nature.겁;
      return (m.rel[f] ??= { like: b, sore: 0, no: -1e9, base: b });
    },
    meet: (m, f) => (m.who[f] ??= { f: m.t }),
    // 어디 있다고 믿나: 요즈음 본 데, 아니면 사는 집. { p, t, home? }. 모르면 null
    where: (m, f) => {
      const s = m.spot[f],
        ok = s && !(m.lost[f] >= s[1]),
        h = m.homes[m.who[f]?.home];
      return ok && m.t - s[1] < 7200 ? { p: s[0], t: s[1] } : h ? { p: h.p, t: -1e9, home: 1 } : ok ? { p: s[0], t: s[1] } : null;
    },
    // 지금 곁에 있는 줄로 아나. d 거리(m)
    here: (m, f, d = 6) => {
      const s = m.spot[f];
      return !!s && m.t - s[1] < 300 && flat(s[0], m.self.p) < d;
    },
    // 눈을 감고 있는 것을 보지 못했으면 깨어 있는 줄로 안다
    awake: (m, f) => m.wet[f]?.is !== 'sunk' && !(m.folk[f]?.shut && m.t - m.folk[f].t < 1800),
    // 여럿 가운데 하나를 고른다. 값이 같으면 가까이 있다고 믿는 이, 그다음은 이름의 차례다. 번호는 아무것도 정하지 않는다
    first: (m, F, fit = () => 0) => {
      const far = (f) => ((s) => (s ? flat(s.p, m.self.p) : 1e6))(O.where(m, f)),
        name = (f) => m.who[f]?.nm ?? '';
      return [...F].sort((a, b) => fit(b) - fit(a) || far(a) - far(b) || (name(a) < name(b) ? -1 : name(a) > name(b) ? 1 : 0))[0];
    },
    // 그 집에 산다고 아는 사람들. 나는 빼고
    dwell: (m, h) =>
      h === null || h === undefined
        ? []
        : Object.keys(m.who)
            .map(Number)
            .filter((f) => m.who[f].home === h),
    crew: (m) => (m.home === null ? 1 : O.dwell(m, m.home).length + 1),
    // 그 집에 남는 잠자리. 자리가 거기 사는 줄 아는 사람보다 많을 때만. 없으면 null
    // 그 집에 무엇이 있던지는 그 땅에 산 사람이 안다(first). 없어진 것을 본 적이 없으면 있는 줄 안다
    // to 에게 권할 자리. 방금 딴 사람에게 권한 자리는 뺀다
    room: (m, h, to) => {
      const H = m.homes[h],
        L = H ? C.first.filter((o) => o.i >= H.from && o.i <= H.to && o.p && m.gone[o.i] === undefined && C.can(o.kind, 'lie') && !(m.t - (m.lent?.[o.i]?.t ?? -1e9) < OFFER && m.lent[o.i].w !== to)) : [];
      /* 식구가 누구의 자리인지 아는 데는 뺀다 */ return L.length > O.dwell(m, h).length + (h === m.home ? 1 : 0) ? (L.find((o) => o.i !== m.bed && m.kit[o.i] === undefined)?.p ?? null) : null;
    },
    // 이 자리를 그 사람에게 권했다
    offer: (m, p, to) => {
      const i = C.first.findIndex((o) => o.p && C.can(o.kind, 'lie') && flat(o.p, p) < 0.5);
      if (i >= 0) m.lent = { ...m.lent, [i]: { w: to, t: m.t } };
      return p;
    },
    spare: (m, to) => (m.home === null ? null : O.room(m, m.home, to)),
    // 그 사람이 이 집에 산다고 안다. 우리 집에 묵게 되면 내 집이 된다
    // p 는 그 사람의 잠자리
    lives: (m, f, h, p) => {
      O.meet(m, f).home = h;
      const i = p ? C.first.findIndex((o) => o.p && C.can(o.kind, 'lie') && flat(o.p, p) < 0.5) : -1;
      if (i >= 0) m.kit[i] = f;
    },
    // 그 점에 있던 사람
    near: (m, p, d = THERE) => {
      let b = null,
        bd = d;
      for (const f in m.spot) {
        const n = flat(m.spot[f][0], p);
        if (n < bd) {
          bd = n;
          b = +f;
        }
      }
      return b;
    },
    // 목소리의 얼굴. 처음 듣는 목소리면 그 소리가 난 데에 보이는 얼굴을 붙인다. 안 보이면 모른다
    // 여럿이 붙어 서 있으면 잘못 붙이기도 한다. 소리가 난 데에 딴 얼굴 하나만 방금 보였으면 고쳐 안다. 잠정: 방금은 5초, 거기는 1m
    voice: (m, h) => {
      const had = m.voices[h.voice],
        p = [m.self.p[0] + h.from[0], 0, m.self.p[2] + h.from[1]];
      if (had !== undefined) {
        const L = Object.keys(m.spot).filter((f) => !m.spot[f][2] && m.t - m.spot[f][1] < 5 && flat(m.spot[f][0], p) < 1);
        if (L.length === 1 && +L[0] !== had) m.voices[h.voice] = +L[0];
        return m.voices[h.voice];
      }
      const f = O.near(m, p, 1);
      if (f === null || !O.here(m, f, 30)) return null;
      m.voices[h.voice] = f;
      return f;
    },
    // 들은 말을 제 눈으로: 나 · 너 · 이름 · 가리킨 데가 얼굴이 된다. by 말한 이, h 들린 것
    hears: (m, by, h) => {
      const one = (v) => {
        if (v === 'i') return by ?? '?';
        if (v === 'you') return h.to === 'me' ? 'me' : (h.whom ?? '?');
        if (v?.nm !== undefined) {
          if (v.nm === m.nm) return 'me';
          const f = Object.keys(m.who).find((k) => m.who[k].nm === v.nm);
          return f === undefined ? v : +f;
        }
        return v?.at !== undefined ? (O.near(m, v.at) ?? '?') : v;
      };
      /* 누구네 것이라는 말은 그 사람이 사는 집의 것으로 알아듣는다 */ return swap(h.c, (v, k) => {
        const f = one(v),
          home = f === 'me' ? m.home : m.who[f]?.home;
        return k === 'own' && home !== undefined && home !== null ? 'h' + home : f;
      });
    },
    // 제 뜻을 to 에게 할 말로: 얼굴이 나 · 너 · 이름이 된다. 이름을 모르면 있던 데로 가리킨다
    tells: (m, to, c) =>
      swap(c, (v) => {
        if (typeof v === 'string' && v[0] === 'h') {
          /* 어느 집의 것인지는 거기 사는 사람으로 말한다 */ const h = +v.slice(1);
          v = h === m.home ? 'me' : m.who[to]?.home === h ? to : (O.first(m, O.dwell(m, h)) ?? '?');
        }
        if (v === 'me') return 'i';
        if (v === to) return 'you';
        if (typeof v !== 'number') return v ?? '?';
        return O.named(m, v) ? { nm: m.who[v].nm } : m.spot[v] ? { at: m.spot[v][0].map(r1) } : '?';
      }),
    // 그 사람에게 하는 말 하나. 닿을 만큼 크게. 화가 나면 저도 모르게 커지고, 곁에 있는 사람 이야기는 낮춘다. 옛 엔진(mouth.loudness)의 식
    call: (m, to, c) => {
      const s = m.spot[to],
        f = core(c) ?? {},
        d = s ? flat(s[0], m.self.p) : 3,
        hush = typeof f.w === 'number' && f.w !== to && O.here(m, f.w, 12) ? 0.7 : 1,
        hot = c.feel < 0 && f.w !== 'me' ? 0.2 * -c.feel * (0.5 + m.nature.성미) : 0;
      return { to: { p: s ? s[0] : m.self.p, face: to }, loud: Math.round(Math.min(1, loudFor(d) * hush + hot) * 100) / 100, c: O.tells(m, to, c) };
    },
    // 그 몸이 앞으로 무엇을 겪으리라고 믿나 0 ~ 1. 겪은 가장 긴 멎음만큼은 기다리고, 그만큼이 더 지날 때마다 e 분의 1로 준다(그만한 동안 쉬다 마는 것이 이어질 몫). 숨과 숨 사이는 누구나 겪었고, 더 오래 멎었다가 돌아온 것을 본 사람은 그만큼 더 기다린다
    hope: (m, f) => (m.mute?.[f] === undefined ? 1 : ((L) => Math.min(1, exp(1 - (m.t - m.mute[f]) / L)))(Math.max(BETWEEN, m.revived ?? 0))),
    // 그 사람 일이 내 일인 정도. 겪을 것을 믿는 만큼이다. 어린 만큼 덜하다. 옛 엔진(needs.caring · ripe)의 식
    caring: (m, f) => {
      const kin = O.kin(m, f),
        kid = O.young(m, f);
      return O.hope(m, f) * cl((m.age - 4) / 6, 0, 1) * ((kid && kin ? 1 : cl(1.6 - m.self.g.hunger / 100, 0.6, 1)) * (kin ? 1 : (O.rel(m, f).like / 100) * 0.45 + m.nature.인정 * 0.4) + (m.who[f]?.mine ? 0.5 : 0) + (kid ? 0.15 : 0));
    },
    // 물에 든 그 사람이 얼마나 위태로워 보이나 0 ~ 100. 잠겼으면 숨이 남은 동안만 바라고, 허우적거리거나 살려 달라고 하면 곧 잠길 줄 안다
    peril: (m, f) => {
      const w = m.wet[f],
        dt = m.t - (w?.since ?? m.t);
      if (!w) return 0;
      if (w.is === 'sunk') return 100 * cl(BREATH / Math.max(1, dt), 0, 1);
      /* 떠 있기만 한 이는 쉬는지 헤엄치는지 버티는지 겉으로는 모른다. 힘들면 말하거나 허우적거린다 */ return w.is === 'flails' || m.t - (w.cry ?? -1e9) < LONG ? FLAILS : 0;
    },
    // 지금 걱정되는 만큼. 이만큼은 한담할 마음이 없다
    fret: (m) => Object.keys(m.wet).reduce((v, f) => Math.max(v, press(O.peril(m, f)) * O.caring(m, +f)), 0),
    // ---- 일
    // 그 사람이나 그 집의 일이 얼마나 내 일인가. 집은 'h몇'. 옛 엔진(feel.stake)의 식
    stake: (m, who) => {
      if (who === 'me') return 1;
      if (typeof who === 'string') return who === 'h' + m.home ? 1 : 0.15;
      if (typeof who !== 'number') return 0.2;
      return O.kin(m, who) ? 0.85 : cl(0.12 + O.rel(m, who).like / 160 + 0.3 * m.nature.인정, -0.25, 0.8);
    },
    // 그 일이 누구의 무엇을 얼마나 바꿨다고 여기나. 본 것과 아는 것에서만. 옛 엔진(feel.deltas)의 수
    wrought: (m, f) => {
      const D = [];
      if (f.do === 'join' && f.how === 'grip') {
        if (f.own !== undefined) D.push([f.own, '재산', -worthOf(f.x, f.n)]);
        else if (typeof f.from === 'number' || f.from === 'me') D.push([f.from, '재산', -worthOf(f.x, f.n)]);
      } else if (f.do === 'join' && f.how === 'lay' && f.to !== undefined) {
        if (f.touch) D.push([f.to, '마음', 12]);
        else {
          D.push([f.to, '재산', worthOf(f.x, f.n)]);
          /* 주린 줄 알던 사람에게 먹을 것이 갔다 */ const e = m.eats[f.x];
          if (e?.h > 2 && (f.to === 'me' ? m.self.g.hunger > 41 : m.folk[f.to]?.thin)) D.push([f.to, '몸', e.h * 0.6]);
        }
      } else if (f.do === 'force' && f.to !== undefined && f.x === undefined) D.push([f.to, '몸', -(8 + 28 * (f.size ?? 0.5))]);
      return D;
    },
    // 나에게 얼마나 좋고 나쁜 일인가
    felt: (m, D) => D.reduce((s, [w, , n]) => s + n * O.stake(m, w), 0),
    // 얼마나 기억에 남나: 달라진 크기와 내 일인 정도와 드문 정도. 옛 엔진(feel.mark)의 식
    mark: (m, f, D) => {
      let v = 0;
      for (const [w, k, n] of D) v += Math.abs(n) * Math.max(0.3, Math.abs(O.stake(m, w))) * (k === '몸' ? 1.5 : 1);
      if (!v) return 0;
      const key = [f.do, f.how, f.x, f.s].join('|'),
        n = m.used[key] ?? 0;
      m.used[key] = Math.min(40, n + 1);
      if (Object.keys(m.used).length > 60) delete m.used[Object.keys(m.used)[0]];
      if (f.w === 'me') v *= 0.6;
      v *= 1 + 0.8 / (1 + n * 0.5);
      return Math.min(100, (100 * v) / (v + 26));
    },
    // 같은 일인가. 번호가 없으므로 내용으로 맞춰 본다
    same: (a, b) => a.do === b.do && a.how === b.how && a.x === b.x && a.s === b.s && (a.w === b.w || a.w === '?' || b.w === '?') && (a.to ?? null) === (b.to ?? null) && Math.abs((a.t ?? 0) - (b.t ?? 0)) < ONCE,
    // 일을 새긴다. o { src, hop, trust, by, d }. 새로 안 것이면 그것을, 알던 것이거나 남지 않는 일이면 null
    note: (m, f, o = {}) => {
      const D = o.d ?? O.wrought(m, f),
        old = m.ev.find((e) => O.same(e.f, f));
      if (old) {
        if (o.src !== undefined) old.told[o.src] = 1;
        else if (old.src !== undefined) {
          /* 들었던 일을 제 눈으로 보았다 */ delete old.src;
          old.hop = 0;
          old.f = f;
        }
        return null;
      }
      const sal = O.mark(m, f, D) * (o.src !== undefined ? 0.85 : 1);
      O.sway(m, f, D, o.trust ?? 1);
      if (sal < 12) return null;
      const e = { id: m.nid++, f, t: m.t, sal, d: D, told: o.src !== undefined ? { [o.src]: 1 } : {}, ...(o.src !== undefined ? { src: o.src } : {}), hop: o.hop ?? 0, ...(o.by?.length ? { by: o.by } : {}) };
      m.ev.push(e);
      if (m.ev.length > KEEP) {
        const v = (q) => q.sal - (m.t - q.t) / 54000;
        let k = 0;
        m.ev.forEach((q, i) => v(q) < v(m.ev[k]) && (k = i));
        m.ev.splice(k, 1);
      }
      return e;
    },
    // 그 일을 한 사람을 다시 본다: 나와 내 사람에게 좋았으면 고맙고 나빴으면 서운하다. 옛 엔진(feel.sway)의 식
    sway: (m, f, D, trust = 1) => {
      if (typeof f.w !== 'number' || f.let) return 0;
      let v = 0;
      for (const [w, , n] of D) if (w !== f.w) v += n * O.stake(m, w);
      if (!v) return 0;
      const r = O.rel(m, f.w);
      v *= (f.took ? 1.6 : 1) * trust;
      r.like = cl(r.like + (v > 0 ? v * 0.32 : v * 0.55), -100, 100);
      r.sore = cl(r.sore - v * (v < 0 ? 1.5 : 0.8), 0, 100);
      return v;
    },
    // 서운함은 하루에 다섯에 하나씩 옅어지고, 정은 천천히 제자리로 돌아간다. 옛 엔진(world.dawnless)의 수를 시간마다로
    fade: (m) => {
      const k = (m.t - m.relT) / DAY;
      if (k < 1 / 24) return;
      m.relT = m.t;
      for (const f in m.rel) {
        const r = m.rel[f];
        r.sore *= Math.max(0, 1 - 0.22 * k);
        r.like += ((r.base ?? 20) - r.like) * 0.012 * k;
      }
      for (const f in m.liar) m.liar[f] *= Math.max(0, 1 - 0.04 * k);
    },
    // 이름을 알았다. 이름으로만 듣던 일이 이제 이 사람의 일이 된다
    learn: (m, f, nm) => {
      const w = O.meet(m, f);
      if (w.nm !== undefined) return false;
      w.nm = nm;
      for (const e of m.ev) for (const k of PERSON) if (e.f[k]?.nm === nm) e.f = { ...e.f, [k]: f };
      return true;
    },
    // ---- 눈앞의 일
    // 본 것을 일로 적는다. 가져간 것이 남의 것 같으면 own 과 took 이 붙는다. 이름(훔침 · 뺏기 · 선물)은 없다
    sees: (m, h) => {
      const name = (o) => (o === 'me' ? 'me' : (o?.face ?? '?')),
        list = (s) => (s === undefined ? null : (Array.isArray(s) ? s : [s]).map(name)),
        w = name(h.who),
        x = { x: h.like ?? '?', n: h.n ?? 1, t: m.t };
      if (h.fell !== undefined) return null;
      if (h.offer) return { do: 'join', how: 'lay', w, ...x, to: name(h.to.hand), offer: 1 };
      if (h.touch) return { do: 'join', how: 'lay', touch: 1, w, to: name(h.to.hand), t: m.t };
      if (h.hit) return { do: 'force', w, to: name(h.to.hand), size: h.hit, t: m.t };
      const A = list(h.from?.hand),
        B = list(h.to?.hand);
      if (A && B) {
        const lost = A.find((k) => !B.includes(k)),
          got = B.find((k) => !A.includes(k));
        /* 놓은 손과 쥔 손이 한 초에 만났으면 건넨 것이고, 하나만 달라졌으면 손을 댔거나 놓친 것이다 */ if (lost !== undefined && got !== undefined) return { do: 'join', how: 'lay', w: lost, ...x, to: got };
        if (got !== undefined) return { do: 'join', how: 'grip', w: got, ...x, from: A[0], both: 1 };
        return lost === undefined ? null : { do: 'join', how: 'grip', w: B[0], ...x, from: lost };
      }
      if (h.to?.mouth !== undefined) return { do: 'gulp', w: name(h.to.mouth), ...x };
      if (h.to?.worn !== undefined) return name(h.to.worn) === w ? null : { do: 'join', how: 'lay', w, ...x, to: name(h.to.worn) };
      if (A && h.to?.p) return { do: 'part', how: 'drop', w, ...x, p: h.to.p, ...(h.to.in ? { in: h.to.in } : {}) };
      if (B && h.from?.p) return O.judge(m, { do: 'join', how: 'grip', w, ...x, p: h.from.p });
      return null;
    },
    // 남의 것을 가져가는 것을 보고 스스로 판별한다: 누구의 것이라고 믿나, 써도 된다고 한 적이 있나, 그 집 사람이 곁에 있나. 옛 엔진(feel.judge)
    judge: (m, f) => {
      const o = f.w === 'me' ? null : O.owner(m, { like: f.x, p: f.p, marks: O.marks(m, f.x, f.p) });
      if (!o || (f.w !== '?' && (o.w === f.w || (o.h !== undefined && m.who[f.w]?.home === o.h)))) return f;
      const ours = O.ours(m, o),
        L = m.let?.[f.w];
      if (ours && L && m.t - L.t < 2 * DAY && (L.x === undefined || L.x === f.x)) return { ...f, let: 1 };
      /* 남의 집 것이면, 그 집 사람이 곁에 있거나 믿을 만한 사람일 때는 허락을 받았겠거니 한다 */ if (!ours && f.w !== '?' && ((o.h !== undefined && O.dwell(m, o.h).some((q) => O.here(m, q, 9))) || O.rel(m, f.w).like >= 45)) return f;
      return { ...f, own: o.h !== undefined ? 'h' + o.h : o.w, took: 1 };
    },
    // 곁에서 함께 본 사람들
    beside: (m, f) =>
      Object.keys(m.spot)
        .map(Number)
        .filter((k) => k !== f.w && k !== f.to && O.here(m, k, 8) && O.awake(m, k)),
    // ---- 누구 것인가. 제 기억에서만: 누가 거기 두는 것을 보았나, 어느 집에 처음부터 있던 것인가, 어느 집 안인가
    // { w 얼굴이나 'me' } · { h 집 } · 모르면 null
    owner: (m, s) => {
      if (O.marked(m, s)) return { w: 'me', ...(m.home !== null ? { h: m.home } : {}) };
      const L = O.laid(m, s);
      if (L) return L.own;
      if (s.i !== undefined) {
        if (m.kit[s.i] !== undefined) return { w: m.kit[s.i] };
        for (const h in m.homes) if (s.i >= m.homes[h].from && s.i <= m.homes[h].to) return { h: +h };
      }
      for (const h in m.homes) if (flat(m.homes[h].p, s.p) < m.homes[h].r) return { h: +h };
      return null;
    },
    ours: (m, o) => !o || o.w === 'me' || (o.h !== undefined && o.h === m.home),
    // 그 사람 것이라고 하면 이렇게 적는다. 그 사람이 사는 집의 것이기도 하다
    of: (m, f) => ((h) => ({ w: f, ...(h === null || h === undefined ? {} : { h }) }))(f === 'me' ? m.home : m.who[f]?.home),
    // 그 사람(집)의 것인가
    his: (m, o, f) => (f === 'me' ? O.ours(m, o) : !o || o.w === f || (o.h !== undefined && o.h === m.who[f]?.home)),
    // 거기 놓이는 것을 본 기억. 자국이 다르면 다른 것이다
    laid: (m, s) => m.laid.filter((o) => o.like === s.like && gap(o.p, s.p) < 0.4 && JSON.stringify(o.marks ?? 0) === JSON.stringify(s.marks ?? 0)).at(-1),
    // 거기서 집었다. 임자가 따라간다. 임자 없던 것은 집은 사람의 것이다
    lifts: (m, f, like, p) => {
      const marks = O.marks(m, like, p),
        i = C.first.findIndex((o) => o.kind === like && o.p && gap(o.p, p) < 0.4),
        s = { like, p, ...(marks ? { marks } : {}), ...(i < 0 ? {} : { i }) },
        own = O.owner(m, s),
        L = O.laid(m, s);
      m.laid = m.laid.filter((o) => o !== L);
      O.holds(m, f, like, own ?? O.of(m, f), marks);
      return own;
    },
    holds: (m, f, like, own, marks) => ((m.carry[f] ??= {})[like] = { own, ...(marks ? { marks } : {}), t: m.t }),
    // 내려놓았다. 쥐고 있던 것의 임자가 그대로 남는다. 자국 없는 것이 똑같은 것 무더기에 섞이면 거기 것과 가리지 못한다
    lays: (m, f, like, p) => {
      const c = m.carry[f]?.[like],
        has = (L) => !!L?.some((q) => q.like === like && q.n > 0),
        there = m.more.some((o) => gap(o.p, p) < 0.4 && ((o.like === like && o.n > 0) || has(o.look?.in))) || C.first.some((o) => o.p && m.on[o.i] === 1 && gap(o.p, p) < 0.4 && (o.kind === like || has(C.within(m, o.i))));
      if (there && !c?.marks) return;
      const o = { like, p, w: f, own: c?.own ?? O.of(m, f), ...(c?.marks ? { marks: c.marks } : {}), t: m.t },
        was = O.laid(m, o);
      m.laid = [...m.laid.filter((q) => q !== was), o];
    },
    // 손에서 손으로 갔다. 제 것을 주었으면 받은 사람 것이 된다. 남의 것을 건네거나 빌려주는 것(lent)으로는 안 바뀐다
    hands: (m, a, b, like, lent) => {
      const c = m.carry[a]?.[like],
        keeps = lent || (c && !O.his(m, c.own, a)),
        own = keeps ? (c?.own ?? O.of(m, a)) : O.of(m, b);
      O.holds(m, b, like, own, c?.marks);
      if (a === 'me' && !keeps) O.gives(m, like, c?.marks);
    },
    // 내 것이던 것을 아주 주었다. 그 자국은 이제 남의 것의 자국이다
    gives: (m, like, marks) => {
      if (marks) m.tags = m.tags.filter((o) => !(o.like === like && JSON.stringify(o.marks) === JSON.stringify(marks)));
    },
    // 쓰면 없어지는 것인가. 이런 것은 같은 것으로 갚고, 아닌 것은 빌려도 그 사람 것이다
    spent: (m, x) => !!m.eats[x] || !!C.kinds[x]?.flows,
    // ---- 물어도 말이 없더라. 들어줄 만함을 여기서도 읽는다
    asked: (m, f) => {
      const r = O.rel(m, f);
      r.mute = { n: (r.mute?.n ?? 0) + 1, t: m.t };
    },
    answered: (m, f) => delete O.rel(m, f).mute,
    // 물으면 대답해 줄 만한가(0 ~ 1). 답이 없던 사람에게는 방금일수록, 거듭될수록 물을 마음이 준다
    heeds: (m, f) => {
      const q = m.rel[f]?.mute;
      return q ? (m.t - q.t) / (m.t - q.t + HUSH * q.n) : 1;
    },
    // 끝내 말이 없었다. 마다한 것만큼 서운하다
    snubbed: (m, f) => O.here(m, f, 8) && O.awake(m, f) && O.sway(m, { w: f }, [['me', '마음', -6]]),
    // 써도 된다고 들은 것인가
    may: (m, s, o) => m.may.some((a) => a.x === s.like && a.n > 0 && m.t - a.t < 7200 && O.his(m, o, a.w)) || /* 빌려다 둔 것은 돌려줄 때까지 쓴다 */ (O.laid(m, s)?.w === 'me' && !!m.goods?.owe.some((q) => q.x === s.like && O.his(m, o, q.to))),
    // 이만큼까지 써도 된다고 들었다. 내 것이면 끝이 없다
    most: (m, s) => {
      const o = O.owner(m, s);
      if (O.ours(m, o)) return Infinity;
      return m.may.reduce((n, a) => (O.may(m, s, o) && a.x === s.like ? Math.max(n, a.n) : n), 0) || Infinity;
    },
    // 거기 눕기가 얼마나 꺼려지나. 누구의 자리인지 몰라도 둘레에 살림이 있으면 누가 사는 데다. 빈 데 홀로 놓인 침대면 꺼릴 까닭이 없다
    abed: (m, o) => {
      const s = { i: o.i, like: o.kind, p: o.p },
        w = O.owner(m, s);
      if (o.i === m.bed) return 0;
      if (w) return O.shy(m, s, w);
      const n = C.first.filter((q) => q.i !== o.i && q.p && m.on[q.i] === 1 && gap(q.p, o.p) < ROOM).length + m.more.filter((q) => q.n > 0 && gap(q.p, o.p) < ROOM).length;
      return (O.shy(m, s, { w: '?' }) * n) / (n + 1);
    },
    // 허락 없이 집으려면 얼마나 꺼려지나. 부끄러움은 정직에서, 겁은 들킬 것 같은 정도에서. 옛 엔진(mind.reach)의 식
    shy: (m, s, o = O.owner(m, s)) => {
      if (O.ours(m, o) || O.may(m, s, o)) return 0;
      const T = m.nature,
        J = T.정직 ?? 0.5,
        F = o.h !== undefined ? O.dwell(m, o.h) : [o.w],
        eyes = Object.keys(m.spot).filter((f) => m.t - m.spot[f][1] < 300 && flat(m.spot[f][0], s.p) < 6 && O.awake(m, +f) && !O.kin(m, +f)).length || 0.2 + 0.8 * O.up(m, F),
        x = press(m.self.g.hunger);
      /* 그 집 사람이 보고 있으면 손을 거둔다. 몹시 주리면 그래도 집는다. 옛 엔진(mind.dares)의 문턱 */ if (x <= 62 + 30 * T.겁 && F.some((f) => m.t - (m.spot[f]?.[1] ?? -1e9) < 300 && flat(m.spot[f][0], s.p) < 9 && O.awake(m, f))) return 90;
      return Math.max(1, 46 * J * (0.62 + 0.38 * J) + eyes * (14 + 18 * T.겁) - x * 0.12);
    },
    // 그 사람들이 깨어 있을 만한가(0 ~ 1). 보이면 보이는 대로, 아니면 밤이 깊은 만큼. 옛 엔진(mind.awake)의 식
    up: (m, F) => {
      const L = F.filter((f) => O.here(m, f, 12));
      if (L.length) return L.some((f) => O.awake(m, f)) ? 1 : 0.1;
      const h = (m.t % DAY) / 3600,
        n = h > 12 ? h : h + 24,
        /* 자는 것을 보았으면 얼마 동안은 아직 자는 줄 안다 */ rested = (f) => ((q) => (q?.shut ? (m.t - q.t) / (m.t - q.t + NAP) : 1))(m.folk[f]);
      return (cl((23 - n) / 2.5, 0, 1) || cl((n - 28.4) / 1.2, 0, 1)) * F.reduce((v, f) => Math.max(v, rested(f)), 0);
    },
  };
  return O;
};
