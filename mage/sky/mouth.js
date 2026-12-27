// 입과 귀. 말은 소리로 나가고, 크기와 거리와 막힌 것이 누가 듣는지를 정한다. 들은 뒤는 저마다의 마음(talk.js)이 한다
import { JOIN, WATER, SPOTS, STUFF as X } from './land.js';
import { TAKE, HAND, core, feels } from './said.js';
import { grab, loose, sit } from './limbs.js';
import * as M from './mind.js';
import * as T from './talk.js';
import { together, named, about } from './known.js';
import { coin, annotate, placeNm, namesIn, itemsIn, nameX, spoken } from './coin.js';
import { HERE } from './rite.js';
import { STREAM } from './stream.js';
import { isSpan } from './span.js';
import { isSite } from './shell.js';
import { irk } from './want.js';
const sq = (v) => v * v,
  d2 = (a, b) => sq(a.x - b.x) + sq(a.z - b.z),
  P_ = (q) => 'p' + q;
// 이만큼 떨어진 사람에게 말이 닿으려면 얼마나 크게 말해야 하나 (sense.js 의 들리는 식을 거꾸로 푼 것에 조금 더)
const reachOf = (d) => ((d + 40) * 0.35 * 1.25) / 700;
export const Mouth = {
  do_say(me, s) {
    if (s.fetch && (me.mem.fetch ??= {})[s.fetch] !== this.t) me.mem.fetch[s.fetch] = this.t;
    if (s.to === '신') return this.prays(me, s);
    if (s.to[0] === 'h') {
      /* 그 집에 대고 말한다. 거기 깨어 있는 사람 가운데 가장 가까운 사이가 받는다 */ if (me.at !== s.to) return false;
      const q = this.p
        .filter((o) => o && o.home === s.to && !o.sleep && !o.down && o.age > 13 && this.open(o, me) && d2(o, me) < 30)
        .sort((a, b) => M.rel(me, b.id).like - M.rel(me, a.id).like)[0];
      if (!q) {
        me.mem.empty[s.to] = this.t;
        return false;
      }
      if (!together(me.id, q.id)) {
        const w = about(me, q.id);
        if (!w.h) {
          w.h = s.to;
          me.mem.wv = (me.mem.wv ?? 0) + 1;
        }
      }
      /* 집에 있는 것은 그 사람이 꺼내 주기를 바라고, 밖에 둔 것은 내가 가서 가져오기를 바란다 */ const f = { ...s.c.want, ...(s.c.want.from === s.to ? { a: HAND, w: q.id, to: P_(me.id) } : { a: TAKE, w: me.id }) };
      if (f.give) {
        const n = Math.min(f.give.n, this.has(P_(me.id), f.give.x));
        if (n >= 1) f.give = { ...f.give, n };
        else delete f.give;
      }
      me.wait = { t: this.t, c: f };
      this.say(me, { to: q.id, c: { ...s.c, w: me.id, want: f } });
      return true;
    }
    const q = this.p[s.to];
    if (s.open) {
      if (q.sleep || d2(q, me) > 40 || !this.open(q, me)) {
        /* 와 보니 없거나 잔다. 한동안은 다시 오지 않는다 */ const K = me.mem.seen[s.to];
        (me.mem.nogo ??= {})[s.to] = this.t;
        if (K && K.at === me.at && !q.sleep) {
          K.at = null;
          K.x = undefined;
        }
        return false;
      }
      if (d2(q, me) > 3 && !q.path && !s.near) {
        s.near = 1;
        if (this.shift(me, this.beside(me, q))) return;
      }
      if (!me.chat && this.t - (me.met[s.to] ?? -1e9) > 60) this.chat(me, q);
      return true;
    }
    if (s.done) {
      if (q.sleep || !this.open(q, me) || (d2(q, me) > 30 && !(STREAM && this.cutOff(me, q) && this.callable(me, q)))) {
        s.done.tried = this.t;
        return false;
      }
      if (me.mem.say.includes(s.done)) this.say(me, s);
      return true;
    }
    const near = q && !q.sleep && this.open(q, me);
    /* 더 다가갈 길이 없으면 소리가 닿는 데까지는 외친다 */ if (near && (d2(q, me) <= 16 || (STREAM && this.cutOff(me, q) && this.callable(me, q)))) {
      this.say(me, s);
      return true;
    }
    if (q?.down) {
      this.say(me, s);
      return true;
    }
    return !!s.c.want;
  },
  // 신에게 하는 말. 듣는 것은 곁의 사람들이고, 이 땅에서는 제단이 바라는 원자재를 내린다
  prays(me, s) {
    const holy = !!SPOTS[me.at]?.use?.빔,
      c = { ...s.c, w: me.id },
      f = c.want,
      e = annotate(me, { w: me.id, a: '말', to: '신', c, true: true });
    this.emit(e);
    me.said = { e, t: this.t };
    if (s.did) {
      s.did.told = true;
      me.mem.guilt *= 0.3;
    }
    if (f?.s && f.w === undefined && f.of === undefined) me.mem.askedRain = this.t;
    if (s.thank) me.mem.askedRain = -1e9;
    me.g.신심 = Math.max(0, me.g.신심 - (holy ? 29 : 12));
    me.g.외로움 = Math.max(0, me.g.외로움 - 3);
    if (holy) {
      me.mem.awe *= 0.7;
      me.mem.guilt *= 0.78;
      me.mem.bell = -1e9;
      me.prayed = this.t;
    }
    if (f?.x) {
      if (me.at === HERE) me.asks = f.x;
      if (SPOTS[me.at]?.use?.청함) {
        me.mem.begged = this.t;
        if (X[f.x]?.pray) this.grace(me, f.x);
      }
    } else if (SPOTS[me.at]?.use?.청함) me.mem.begged = this.t;
    return true;
  },
  // ---- 입. 말은 몸이 하는 일과 함께 갈 수 있다
  say(me, k, wait = 0) {
    me.voice.push({ at: this.t + wait, k });
    if (me.voice.length > 4) me.voice.shift();
  },
  speak(me) {
    if (!me.voice.length || me.sleep || (me.down && me.sick > 75)) return;
    if (this.t - me.spokeAt < 3) return;
    const v = me.voice[0];
    if (v.at > this.t) return;
    me.voice.shift();
    const k = v.k,
      q = this.p[k.to];
    if (!q || q.sleep || !this.callable(me, q)) {
      if (k.re !== undefined && q?.wait) q.wait.done = false;
      return;
    }
    this.utter(me, q, k);
  },
  // 힘껏 외치면 저 사람에게 들리나
  callable(me, q) {
    return !q.away && this.open(q, me) && this.hears(q, me.x, me.z, 1) > 0;
  },
  // 얼마나 크게 말하나: 그 사람에게 닿을 만큼. 화가 나면 저도 모르게 커지고, 가까이 있는 사람 이야기는 낮춘다
  loudness(me, q, c) {
    const f = core(c),
      anger = c.feel < 0 && f?.w !== me.id ? 0.045 * -c.feel * (0.5 + me.t.성미) : 0,
      about3 = f?.w && f.w !== q.id && f.w !== me.id ? this.p[f.w] : null,
      hush = about3 && !about3.away && (f.sly || c.feel < 0) && d2(about3, me) < 144 ? 0.6 : 1;
    return Math.round((Math.max(0.028, reachOf(d2(q, me))) * hush + anger) * 1000) / 1000;
  },
  utter(me, q, k) {
    const f = core(k.c) ?? {},
      e = { w: me.id, a: '말', ...(STREAM && this.cutOff(me, q) ? { far: 1 } : {}), to: q.id, loud: this.loudness(me, q, k.c), c: k.c };
    if (k.re !== undefined) e.re = k.re;
    if (k.src !== undefined) e.src = k.src;
    if (k.hop) e.hop = k.hop;
    e.true = !k.lie && this.real(k.c);
    if (k.lie) e.lie = true;
    const nl = [spoken(f)].find((r) => SPOTS[r] && !SPOTS[r].name);
    if (nl && me.mem.place[nl]) {
      const P = me.mem.place[nl];
      if (!P.nm) {
        P.nm = coin(P, me);
        this.knew(me, '이름', nl, { nm: P.nm });
      }
      e.nm = P.nm;
      const S = (P.said ??= {});
      S[P.nm] = (S[P.nm] ?? 0) + 0.7;
    }
    annotate(me, e);
    if (f.at === '?' && f.x) me.mem.quest = f.x;
    else if (f.s === '목마름' && f.w === me.id && !together(me.id, q.id)) me.mem.quest = M.drinks(me)[0];
    this.emit(e);
    this.names(me, q, e);
    me.said = { e, t: this.t };
    me.spokeAt = this.t;
    q.spokeAt = Math.max(q.spokeAt, this.t);
    T.spoke(me, q.id, k);
    for (const p of [me, q]) p.g.외로움 = Math.max(0, p.g.외로움 - 7);
    me.mem.seen[q.id] ??= { t: this.t };
    me.mem.seen[q.id].met = this.t;
    if (me.chat?.w === q.id) me.chat.said = this.t;
    const heed = this.heeds(q, me);
    /* 낯선 사이는 걸음을 멈추고 마주 본다. 들은 쪽은 대꾸할 마음이 있을 때만 선다 */ if (!together(me.id, q.id)) for (const p of heed ? [me, q] : [me]) if (p.key !== '놀이') p.hold = this.t + 5;
    if (!me.path && !q.path) {
      this.turn(me, q);
      if (heed && !q.doing) this.turn(q, me);
    }
    if (k.act) this.acts(me, q, k.act);
    if (k.c.feel <= -1 && f.w !== me.id) {
      /* 싫은 소리를 하고 나면 조금 풀리고, 무른 사람은 나중에 마음에 걸린다 */ me.shun = this.t - 180;
      M.rel(me, q.id).sore *= 0.7;
      if (this.pick(10, 71, me.id) < 2 + me.t.인정 * 5 && !f.sure && !f.took)
        me.mem.say.push({ to: q.id, c: feels(me.id, -1, { a: '말', w: me.id }), t: this.t + 300 });
    }
    this.heard(me, q, e, f, k);
  },
  // 들은 사람에게 일어나는 것
  heard(me, q, e, f, k) {
    const ate = f.x ? q.mem.tried[f.x] : null,
      ill = f.ill && ate?.ill;
    let r = T.hear(q, e, this.view(q));
    if (f.a === '물길' && k.c.feel < 0 && f.w === q.id) {
      if (WATER && f.s === '보냄') this.told2(q, f, me.id);
      if (STREAM && f.s === '막음' && 0.55 * q.t.인정 + 0.3 * q.t.정직 + M.rel(q, me.id).like / 260 - 0.3 * q.t.성미 > 0.4) {
        (q.mem.craft ??= {}).vent = 1;
        const k2 = q.mem.deep?.k;
        if (k2) {
          irk(q, k2, 3, this.t, 0);
          this.repic(q, k2);
        }
      }
    }
    if (q.mem.lost2) {
      const o = q.mem.lost2;
      delete q.mem.lost2;
      this.accuse(q, o.x, o.n);
    }
    /* 함께 든 것을 어디로 가져가는지 들었다 */ if (e.c.will && f.a === HAND && q.mem.yank?.w === me.id && q.mem.yank.x === f.x) q.mem.yank.to = f.to;
    if (JOIN && f.pic?.parts) r = this.follows(q, f, me.id) ?? r;
    if (JOIN && f.irk && f === k.c) {
      let on = f.irk;
      if (isSpan(on)) {
        this.heardDeep(q, on);
        on = q.mem.deep?.k ?? on;
      }
      if (!isSite(on)) irk(q, on, 0.9, this.t, 0);
      else if (q.home === me.home && this.agree(q, on, me)) irk(q, on, 5, this.t, 0);
      /* 같은 불편을 나도 겪고 있으면 함께 하겠다고 한다 */ const mind = (q.mem.irk[on]?.n ?? 0) > 1.6;
      r ??= {
        to: me.id,
        c:
          mind || on[0] === 'n' || (isSpan(on) && f.s !== '물에 막힘')
            ? { w: q.id, will: { a: '지음', irk: on, also: f.s } }
            : feels(q.id, -0.5, { w: me.id }),
      };
    }
    if (f.at && f.x && !ate && q.mem.tried[f.x]) {
      this.knew(q, '써도 된다고 들음', f.x, { of: me.id });
      if (q.hunt && !q.eating) {
        this.stop(q);
        q.hunt = undefined;
        q.hold = 0;
      }
    }
    if (f.a === '떨어짐' && f.how === '무게') this.holds(q, f.to, f.x, '무게', 0, me.id, true);
    if (f.ill && !ill && q.mem.tried[f.x]?.ill) {
      this.knew(q, '앓는다고 들음', f.x, { of: me.id });
      this.spit(q, f.x);
    }
    const ref = [spoken(f)].find((o) => SPOTS[o]);
    if (ref) {
      if (!q.mem.place[ref]) {
        M.meet(q, ref, SPOTS[ref]);
        this.knew(q, '있다고 들음', ref, { of: me.id });
      }
      const P = q.mem.place[ref];
      if (!P.nm && SPOTS[ref].name && placeNm(q, ref) === null && placeNm(me, ref) !== null) {
        P.nm = SPOTS[ref].name;
        this.knew(q, '이름 들음', ref, { of: me.id, nm: P.nm });
      }
      if (e.nm) {
        const S = (P.said ??= {});
        S[e.nm] = (S[e.nm] ?? 0) + 1;
        if (!P.nm || S[e.nm] > (S[P.nm] ?? 0) + 0.5) {
          const was = P.nm;
          P.nm = e.nm;
          if (was !== e.nm) this.knew(q, '이름 들음', ref, { of: me.id, nm: e.nm });
        }
      }
    }
    if (r) this.say(q, { ...r, re: e.i }, 3);
  },
  // 하겠다고 말한 사람이 제 손으로 한다. 말이 대신 해 주지 않는다
  acts(me, q, o) {
    if (o.lodge) return this.lodge(me, o.lodge);
    if (o.go) {
      if (!me.doing && !me.sleep)
        this.set(me, {
          why: '함께',
          s: [
            { a: '이동', to: o.go.to, with: o.go.with },
            ...sit(o.go.to, 40),
          ],
        });
      return;
    }
    // 건네주기로 했다. 하던 일 앞에 꺼내는 것과 건네는 것을 끼워 넣는다
    const g = o.give,
      id = P_(me.id),
      own = this.has(id, g.x),
      inn = this.nook(me) === me.home || me.at === me.home,
      more = { side: this.t * 32 + me.id, asker: q.id },
      n = Math.floor(Math.min(g.n, own + (inn ? this.avail(me, me.home, g.x) : 0)));
    if (n < 1) {
      if (q.wait) q.wait.done = false;
      return;
    }
    if (me.path) {
      me.path = null;
      if (me.plan[0]) me.plan[0].on = undefined;
      if (!me.at) me.at = this.where(me);
    }
    me.pose = null;
    const L = [];
    if (own < n) L.push(grab(g.x, n - own, me.home, more));
    L.push(loose(g.x, n, P_(q.id), { re: 1, swap: g.give, of: g.of, ...(g.mk ? { mk: g.mk } : {}), ...more }));
    me.plan.splice(me.eating ? 1 : 0, 0, ...L);
  },
  // 바란 것이 손에 들어왔다. 바꾸기로 했으면 맞바꿀 것을 주고, 아니면 서로의 기억에 빚으로 남는다
  answered(q, me, s, e) {
    if (me.wait) me.wait.done = !!e;
    if (!e) return;
    if (s.swap) {
      const y = Math.max(1, Math.round((s.swap.n * e.n) / s.of)),
        b = this.give(me, q, s.swap.x, y, { give: 1 });
      if (b) this.stow(q, s.swap.x, b.n);
      return;
    }
    const k = s.mk ? { x: s.mk, n: 1, mk: 1 } : { x: s.x, n: e.n };
    me.mem.owe.push({ to: q.id, ...k, t: this.t });
    q.mem.lent.push({ to: me.id, x: k.x, n: k.n, t: this.t });
  },
  // 말 속의 이름을 곁에서 들은 사람이 익힌다. 부르는 소리와 제 이름을 대는 말은 얼굴에 붙고, 이야기 속의 이름은 이름으로만 남는다
  names(me, q, e) {
    const L = [q, ...(e.seen ?? []).map((i) => this.p[i])],
      f = core(e.c) ?? {},
      t = this.t;
    for (const o of new Set(L)) {
      const learn = (who) => {
        if (o.id === who || named(o, who)) return;
        const how = M.learnName(o, who, t);
        if (how) this.knew(o, how, null, { of: who, by: me.id });
      };
      if (e.hey) learn(q.id);
      if (f.w === me.id && ((f.nm !== undefined && f.nm !== '?') || e.c.self)) learn(me.id);
      for (const w of namesIn(e))
        if (w !== o.id && !named(o, w)) {
          const a = about(o, w);
          if (!a.hn) {
            a.hn = t;
            this.knew(o, '이름만 들음', null, { of: w });
          }
        }
      for (const x of itemsIn(e))
        if (!nameX(o, x)) {
          const there = [me, q, o].some((p) => M.n0(p.hand[x])) || (me.at && this.has(me.at, x) >= 1) || e.re !== undefined || f.nm !== undefined;
          if (there) {
            (o.mem.nx ??= {})[x] = t;
            this.knew(o, '물건 이름', x, { of: me.id });
          }
        }
    }
  },
  // 말한 것이 사실인가. 사람들은 모르고, 보는 쪽만 안다
  real(c) {
    if (c.want || c.will || c.know) return true;
    const f = core(c) ?? {};
    if (f.ill) return !!X[f.x].ill;
    if (f.a === TAKE && f.sly) {
      const yes =
        f.i !== undefined ? this.facts[f.i]?.w === f.w && !f.big : !f.w || this.grabs.some((d) => d.w === f.w && d.own === f.own && d.x === f.x);
      return f.not ? !yes : yes;
    }
    if (f.a === '떨어짐' && f.miss) {
      const yes = !f.w || (this.breaks ?? []).some((d) => d.w === f.w && d.x === f.x && d.at === f.to);
      return f.not ? !yes : yes;
    }
    if (f.i !== undefined && this.facts[f.i]?.a === f.a) {
      const o = this.facts[f.i];
      return o.w === f.w && !f.big && (o.s === undefined || o.s === f.s);
    }
    if (!f.a && f.x && f.at && f.at !== '?' && !f.low) return this.has(f.at, f.x) >= 1;
    if (f.s === '앓음' && f.w) return this.p[f.w].sick > 20;
    return true;
  },
};
