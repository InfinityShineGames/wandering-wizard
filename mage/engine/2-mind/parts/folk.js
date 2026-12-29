// 사람과 사람 사이. 외로움과 심심함이 쌓이고, 보고 싶은 사람을 찾아가고, 안아 주고, 고맙다고 하고, 나무라고, 때리고, 뉘우친다
// 사이(정 · 서운함)는 일에서 바뀐다(people.sway). 여기서는 그 사이가 무엇을 하고 싶게 하나를 고른다
import { press, cl } from '../tools.js';
import { feels } from '../../0-kernel/say.js';
import { armOf } from '../../0-kernel/arm.js';
const /* 한 번 안아 준 사람을 다시 안기까지(초). 옛 엔진(mind.onSee)의 900분 */ HELD = 54000;
// 내게서 그쪽으로. 힘의 쪽은 세계에서 잰다
const toward = (a, b) => {
  const x = b[0] - a[0],
    z = b[2] - a[2],
    n = Math.sqrt(x * x + z * z);
  return n < 0.05 ? [0, 0, 1] : [Math.round((x / n) * 100) / 100, 0, Math.round((z / n) * 100) / 100];
};
export const make = (C, M, W, X) => {
  const P = X.who;
  // 어린 만큼(0 ~ 1): 뛰노는 것이 좋은 나이에서 차츰 준다. 옛 엔진(mind.youth)
  const youth = (m) => cl((17 - m.age) / 5, 0, 1);
  const later = (m, to, c, wait = 0) => {
    if (m.talk.say.some((s) => s.to === to && JSON.stringify(s.c) === JSON.stringify(c))) return;
    m.talk.say.push({ to, c, t: m.t + wait });
  };
  // 이 말이 내 마음에 얹는 무게. 나를 위한 바람은 가볍게 하고, 내 일이 싫다는 말은 무겁게 한다. 옛 엔진(said.weighs)의 수
  const weighs = (c, by) => {
    if (c.want) return c.not ? -6 : c.want.s && c.want.w === 'me' ? 8 : 0;
    if (c.feel === undefined) return 0;
    const w = c.of?.w;
    return c.feel > 0 ? 6 * c.feel : w === by ? 10 : w === 'me' ? 14 * c.feel : 0;
  };
  // 지금 화가 치미는 만큼. 옛 엔진(mind.onSee)의 식
  const rage = (m, f) => P.rel(m, f).sore + m.nature.성미 * 34 - m.nature.겁 * 12;
  return {
    near: (m, v) => {
      const H = m.heart,
        /* 잔 동안은 외롭지도 심심하지도 않다. 깬 때부터 센다 */ dt = (v.t - Math.max(H.t, m.rose ?? H.t)) / 60;
      H.t = v.t;
      if (!v.self.asleep && dt > 0) {
        /* 깨어 있는 동안 쌓인다. 옛 엔진(world.body)의 분마다의 수 */ /* 좋아하는 이가 곁에 있으면 말이 없어도 그만큼 덜 외롭다. 잠정: 쌓이는 빠르기 그대로 풀린다 */ const by = Object.keys(m.spot).some((f) => P.here(m, +f, 4) && P.awake(m, +f) && P.rel(m, +f).like > 0) ? -1 : 1;
        H.lonely = cl(H.lonely + by * (0.03 + 0.04 * (m.nature.말수 ?? 0.5)) * dt, 0, 100);
        H.bored = cl(H.bored + ((m.age < 14 ? 0.11 : 0.045) - (v.self.act && !['rest', 'pose'].includes(v.self.act.do) ? 0.03 : 0)) * dt, 0, 100);
      }
      let think = 0;
      for (const f of m.saw) {
        if (f.to !== 'me' || typeof f.w !== 'number') continue;
        const r = P.rel(m, f.w);
        if (f.touch) {
          /* 좋아하는 사람의 손이면 덜 외롭고, 아니면 성가시다. 잠정: 정이 0보다 크면 */ if (r.like > 0) {
            H.lonely = Math.max(0, H.lonely - 30);
            if (m.age < 17) H.bored = Math.max(0, H.bored - 8);
          } else r.sore = Math.min(100, r.sore + 6);
          think = 1;
        } else if (f.do === 'force') think = 1;
        else if (f.how === 'lay' && !f.offer && !f.owed) {
          /* 받았다. 고맙다고 한다 */ if (P.worthOf(f.x, f.n) >= 1) X.reply(m, f.w, feels(1, { do: f.do, how: f.how, w: f.w, x: f.x, n: f.n, to: 'me' }));
          if (!think) think = 'lips';
        }
      }
      for (const { by, me, c } of m.heard) {
        if (!me || by === null) continue;
        const r = P.rel(m, by),
          n = weighs(c, by);
        if (n) P.sway(m, { w: by }, [['me', '마음', n]]);
        if (!think) think = 'lips';
        if (c.feel === undefined) {
          if (c.want?.s && c.want.w === 'me') X.reply(m, by, feels(0.5, { w: by }));
          continue;
        }
        const f = c.of ?? {};
        if (c.feel < 0 && f.w === by && f.s !== 'sorry') {
          /* 제가 한 일이 싫다는 말. 뉘우친다 */ r.sore *= 0.3;
          X.reply(m, by, feels(r.sore < 25 ? 0.2 : -0.2, { s: 'sorry', w: by }));
        } else if (c.feel <= -1 && f.w === 'me' && !f.took) {
          /* 내가 한 일이 싫다는 말. 성미가 더 세면 맞받고, 아니면 미안하다고 한다. 옛 엔진(talk.blamed)의 식에서 던지던 것을 뺐다 */ const hot = m.nature.성미 + r.sore / 90 + 0.15 > 0.62 + 0.4 * m.nature.인정;
          /* 말로 받은 말에는 다시 맞받지 않는다 */ if (f.do && !hot) X.reply(m, by, feels(-1, { ...f, w: 'me' }));
          else if (f.do && f.do !== 'say') X.reply(m, by, feels(-1, { do: 'say', w: by }));
        } else if (typeof f.w === 'number' && f.w !== by && !f.do) {
          /* 남을 좋다 싫다 하는 말. 믿는 만큼 조금 물든다. 잠정 */ const q = P.rel(m, f.w);
          q.like = cl(q.like + c.feel * 2 * cl(0.35 + r.like / 130, 0.05, 1), -100, 100);
        }
      }
      /* 제가 한 것 */ for (const d of v.did) {
        const g = d.act,
          w = g.to?.hand?.face ?? g.on?.face;
        if (w === undefined || d.cut) continue;
        if (d.no) {
          /* 못 잡았다. 거듭 못 잡으면 한동안 그만둔다 */ if (g.what?.self) m.folks.miss[w] = { n: v.t - (m.folks.miss[w]?.t ?? -1e9) < 1200 ? m.folks.miss[w].n + 1 : 1, t: v.t };
          continue;
        }
        if (g.what?.self) {
          H.lonely = Math.max(0, H.lonely - 15);
          m.folks.held[w] = v.t;
          if (m.age < 17) H.bored = Math.max(0, H.bored - 12);
        }
        if (g.do === 'force') {
          /* 치고 나면 조금 풀리고, 무른 사람은 마음에 걸려 미안하다고 하고 싶다. 옛 엔진(mind.regrets)의 3 + 7 × 인정을 반을 넘는지로 */ const f = { do: 'force', w: 'me', to: w, size: g.size, t: v.t };
          P.rel(m, w).sore *= 0.45;
          P.note(m, f);
          if (0.3 + 0.7 * m.nature.인정 > 0.5) later(m, w, feels(-1, f), 200);
        }
      }
      return think;
    },
    born: (m) => {
      m.folks = { held: {}, miss: {}, shun: -1e9 };
    },
    cand: (m, x) => {
      if (m.self.asleep) return;
      const t = m.t,
        H = m.heart,
        T = m.nature,
        near = Object.keys(m.spot)
          .map(Number)
          .filter((f) => P.here(m, f, 6));
      for (const f of near) {
        const r = P.rel(m, f),
          q = m.folk[f],
          s = m.spot[f];
        /* 다치거나 떠는 가까운 사람을 감싸 안는다 */ if (q && t - q.t < 300 && (q.hurt || q.ill || q.shivers) && r.like > 38 && t - (m.folks.held[f] ?? -1e9) > HELD && P.awake(m, f))
          x.add('정', ((10 + r.like * 0.1) * P.hope(m, f)) / X.odds(m, 'touch', s[0], f) - X.cost(m, x.far(s[0]), x.dark) - (X.worse?.(m, s[0]) ?? 0), () => ((A) => A && [...A, { act: { do: 'join', how: 'lay', what: { self: 1 }, to: { hand: { p: s[0], face: f } } } }])(X.visit(m, f, armOf(m.tall) - 0.12)), { w: f });
        if (P.kin(m, f)) continue;
        const a = rage(m, f);
        if (m.age > 13 && r.sore > 40 && a > 58 && P.here(m, f, 2.6)) x.add('화', (a - 50) * 0.6, () => ((A) => A && [...A, { act: { do: 'force', with: null, on: { p: s[0], face: f }, dir: toward(m.self.p, s[0]), size: Math.round(cl(a / 130, 0.2, 1) * 100) / 100 } }])(X.visit(m, f, armOf(m.tall) - 0.12)), { w: f });
        /* 보기 싫은 사람 곁을 떠난다 */ else if ((r.sore > 34 || r.like < -28) && t - m.folks.shun > 14400 && !(m.home !== null && P.flat(m.homes[m.home].p, m.self.p) < 3))
          x.add(
            '피함',
            5 + r.sore * 0.06,
            () => {
              const A = W.off(m, 8, (a0, h, b0) => (a0 - s[0][0]) * (a0 - s[0][0]) + (b0 - s[0][2]) * (b0 - s[0][2]) > 42);
              m.folks.shun = t;
              return A && [...X.go(m, A), { act: { do: 'rest' }, for: 60 }];
            },
            { w: f },
          );
      }
      if (x.late) return;
      /* 보고 싶은 사람에게 간다. 옛 엔진(mind.consider 외로움)의 식 */ const lone = press(H.lonely) * 0.42,
        bore = press(H.bored) * (m.age < 14 ? 0.75 : 0.3);
      let b = null,
        bv = 0;
      for (const k in m.rel) {
        const f = +k;
        if (!m.who[f] || P.here(m, f, 4) || !P.where(m, f) || t - (m.lost[f] ?? -1e9) < 60 * (170 - 60 * T.성미 - 0.7 * Math.max(0, m.rel[f].like))) continue;
        const v = m.rel[f].like - (P.kin(m, f) && m.who[f].home === m.home ? 40 : 0) - (P.young(m, f) !== m.age < 14 ? 25 : 0) - (t - (m.talk.met[f] ?? -1e9) < 24000 ? 30 : 0);
        if (v > bv || (b !== null && v === bv && (m.talk.met[f] ?? -1e9) < (m.talk.met[b] ?? -1e9))) {
          bv = v;
          b = f;
        }
      }
      /* 곁에 좋아하는 사람이 있으면 딴 사람을 찾아 나서지 않는다 */ if (b !== null && m.age >= 10 && !near.some((f) => P.awake(m, f) && P.rel(m, f).like > 30)) {
        const p = P.where(m, b);
        x.add('외로움', lone * (0.6 + bv / 140) + bore * 0.4 - X.cost(m, x.far(p.p), x.dark) - 1, () => ((A) => A && { acts: [...A, { act: { do: 'rest' }, for: 60 }], aim: { w: b, n: 0 } })(X.visit(m, b)), { w: b }, p.p);
      }
      /* 아이는 곁의 아이를 쫓아가 손을 댄다. 잡힌 아이가 되쫓을지는 그 아이가 정한다 */ if (youth(m) > 0 && m.self.g.tired < 82 && m.self.g.hunger < 76 && H.bored > 5)
        for (const f of near)
          if (P.young(m, f) && P.awake(m, f) && !m.folk[f]?.ill && P.rel(m, f).like >= 0 && t - (m.folks.held[f] ?? -1e9) > 20 && !(m.folks.miss[f]?.n >= 2 && t - m.folks.miss[f].t < 1200))
            x.add('심심', (bore + 6) * youth(m) + P.rel(m, f).like * 0.05, () => [{ act: { do: 'join', how: 'lay', what: { self: 1 }, to: { hand: { p: m.spot[f][0], face: f } } }, for: 20, feet: { after: { p: m.spot[f][0], face: f }, pace: 0.8, gap: 0.5 } }], { w: f });
    },
    // 찾아간 사람이 있으면 곁에 얼마쯤 머문다. 이야기는 입이 따로 한다. 없으면 없더라고 적는다
    next: (m, a) => {
      if (!P.here(m, a.w, 6) || m.t - m.spot[a.w][1] > 240) {
        m.lost[a.w] = m.t;
        return {};
      }
      return a.n >= 3 || m.heart.lonely < 12 ? {} : { acts: [{ act: { do: 'rest' }, for: 120 }], aim: { ...a, n: a.n + 1 } };
    },
    worth: (m, a, x) => Math.max(0.5, press(m.heart.lonely) * 0.42 + 2 - (x.late ? 20 : 0)),
  };
};
