// 걷기. 마음이 고른 점들을 따라 몸을 옮기다가 막히면 거기서 선다. 어디가 막혔는지 미리 알려 주지 않는다
import { cellOf, midOf, floorsOf, stepOn, line, stalls, strideMap } from '../0-kernel/path.js';
import { strides, costs, climbs } from '../0-kernel/toil.js';
import { fit } from '../0-kernel/might.js';
import { might } from '../1-world/2-from/pushes.js';
export const needs = { read: ['things.of', 'things.dry', 'things.at', 'things.pose', 'things.seat', 'things.load', 'things.kg', 'things.held', 'things.form', 'things.back', 'bodies.of', 'time.now', 'from.walls', 'from.floors', 'from.find', 'from.up', 'from.leave', 'from.float', 'from.tied', 'from.burden', 'from.lift', 'from.grips', 'from.glide', 'from.hard', 'ground.level', 'ground.water', 'ground.y'], submit: ['things.move', 'things.shape', 'bodies.need', 'bodies.feel', 'blows.put'] };
// 손이 아니라 발의 일이다. 손이 다른 일을 하는 동안에도 간다
export const feet = 1;
// 온 힘으로 뛰는 빠르기(m/s). 어른 4.5. 잠정 · 여느 걸음은 그 이만큼이다
const RUN = 4.5,
  WALK = 0.3,
  /* 턱이나 벽에서 이만큼 떨어져 선다(m) */ EDGE = 0.002,
  /* 물에서 짚고 오를 수 있는 높이는 키의 이만큼. 잠정 */ CLIMB = 0.4,
  /* 맨손으로 힘껏 끄는 힘(N, 힘 1). 잠정 */ PULL = 450,
  /* 물인 줄 알고 들어서면 기슭에서 이만큼까지 뛰어내린다(m). 잠정 */ DROP = 2;
export const make = (read, submit, truth) => {
  const { things, bodies, time, ground, from } = read;
  const speed = (who, pace) => {
    const b = bodies.of(who),
      /* 쉰부터 해마다 1%씩 느려진다. 잠정 */ legs = Math.min(1, b.tall / 1.6) * Math.max(0.6, 1 - 0.01 * Math.max(0, b.age - 50)),
      /* 배긴 몸은 뻣뻣하다. 잠정 */ hurt = 1 - Math.min(0.7, (b.wounds.leg ?? 0) / 100) - Math.min(0.4, b.sick / 200) - (b.g.sore ?? 0) / 500,
      load = things.load(who) - things.kg(who);
    /* 물에 잠긴 만큼 다리가 더디다 */ const p = things.at(who, time.now()).p,
      wade = 1 - 0.6 * Math.min(1, Math.max(0, (ground.level(p[0], p[2]) ?? p[1]) - p[1]) / 0.9);
    return Math.max(0.15, RUN * wade * legs * hurt * pace * Math.max(0.3, 1 - load / Math.max(1e-6, 60 * fit(b))) * (1 - 0.006 * Math.max(0, Math.max(b.g.tired, b.g.sleepy) - 50)) * (things.pose(who) === 'crawl' ? 0.25 : 1));
  };
  // 떠 있는 몸이 헤엄쳐 갈 수 있는 높이: 아직 깊으면 물낯에 뜬 높이, 발이 닿거나 손을 짚고 오를 만한 데면 그 바닥. 못 가면 null
  const swims = (m, c, who, tall, dive) => {
    const [x, z] = midOf(m, c),
      top = ground.level(x, z),
      /* 떠 있는 몸이 잠기는 깊이. 힘이 다했으면 제 몸이 뜨는 만큼 */ dip = from.float.draft(who) ?? 0,
      F = floorsOf(m, c),
      y = top ?? things.at(who, time.now()).p[1] + dip,
      f = F.filter((h) => h <= y + CLIMB * tall && h >= y - (dive ? DROP : 1)).at(-1);
    /* 물이 뜬 몸이 잠기는 깊이보다 깊은 동안은 떠서 간다. 바닥에 내려서는 것은 물이 그보다 얕아진 데서다 */ return top !== null && (f !== undefined ? top - f : F.length ? 0 : ground.water(x, z)) > dip + 0.01 ? top - dip : (f ?? null);
  };
  // 지날 점들 [x, y, z]을 발밑으로 따라가 본다. 디딜 면이 없거나 한 걸음에 못 오르는 턱 앞에서 끝난다. 높이는 딛는 면의 것
  // dive: 깊은 물인 줄 알고 들어선다. 그러지 않은 걸음은 물가에서 선다
  const trace = (p, P, who, dive) => {
    const m = who === undefined ? from.walls() : strideMap(from.walls(), bodies.of(who).tall),
      sea = who !== undefined && ((dive && from.float.draft(who) !== null) || (from.float.at(who, p) !== null && stepOn(m, cellOf(m, p[0], p[2]), p[1]) === null)),
      W = [p],
      c0 = cellOf(m, p[0], p[2]);
    let a = p,
      y = stepOn(m, c0, p[1]) ?? p[1],
      last = p[1],
      /* 못 디디는 칸 안에 있나: 벽이나 가구에 몸이 닿을 만큼 붙어 있다. 거기서 떨어지는 쪽으로는 나갈 수 있다 */ inside = !sea && stepOn(m, c0, y) === null;
    for (const b of P) {
      const x = b[0] - a[0],
        z = b[2] - a[2],
        n = Math.sqrt(x * x + z * z) || 1,
        at = (s) => [a[0] + x * s, y, a[2] + z * s];
      /* 턱을 넘은 뒤에 찍을 점의 몫. 바로 다음 일이 더 가까우면 그 가운데에 찍는다 */ let up = null,
        was = 0;
      const flush = (s) => {
        if (up !== null) W.push(at(Math.min(up + EDGE / n, (up + s) / 2)));
        up = null;
      };
      const stop = (s) => {
        flush(s);
        W.push(at(Math.max(was, s - EDGE / n)));
        return false;
      };
      const far = inside ? from.leave(a, b, y) : 1;
      const go = line(m, a, b, (c, s) => {
        let h = c < 0 ? null : stepOn(m, c, y);
        /* 물에 뜬 몸은 물낯을 따라간다. 물속의 단단한 것에는 막힌다. 디딜 바닥이 있어도 물이 뜰 만큼 깊으면 아직 떠 있다 */ if (c >= 0 && sea) {
          const up = swims(m, c, who, bodies.of(who).tall, dive);
          if (h === null) {
            h = up;
            const f = h === null || floorsOf(m, c).length ? 1 : from.leave(a, b, y, c);
            if (f < 1) return stop(Math.min(s, f));
          } else if (up > h) h = up;
        }
        if (inside && s > far) return stop(far);
        if (h === null) return (inside && c >= 0 && (/* 제가 선 칸은 거기 있는 가구의 윗면이 보여도 제가 붙어 있는 데다 */ c === c0 || !floorsOf(m, c).length)) || stop(c < 0 ? s : Math.min(s, from.leave(a, b, y, c)));
        inside = false;
        /* 높이는 늘 그 칸의 것이다. 점은 눈에 띄게 달라질 때만 찍고, 턱에서는 넘기 앞과 뒤에 찍는다 */ if (Math.abs(h - last) > 0.04) {
          flush(s);
          /* 앞 점은 턱의 바로 앞이다. 꼭 금 위면 딴 칸이라, 거기 멎은 몸은 돌아서지도 못한다 */ W.push(at(Math.max(was, s - EDGE / n)));
          y = h;
          up = s;
          last = h;
        }
        y = h;
        was = s;
        return true;
      });
      if (!go) return { W, stopped: 1 };
      if (inside && far < 1) {
        stop(far);
        return { W, stopped: 1 };
      }
      flush(1);
      W.push([b[0], y, b[2]]);
      a = b;
    }
    return { W: W.filter((q, i) => !i || q.some((v, j) => v !== W[i - 1][j])) };
  };
  const len = (W) => W.reduce((s, q, i) => (i ? s + Math.sqrt((q[0] - W[i - 1][0]) * (q[0] - W[i - 1][0]) + (q[1] - W[i - 1][1]) * (q[1] - W[i - 1][1]) + (q[2] - W[i - 1][2]) * (q[2] - W[i - 1][2])) : 0), 0);
  // 점들 W 를 따라 칸마다 pace(그 점, 가는 쪽)의 빠르기로 간다. 빠르기가 달라지면 거기까지를 한 토막으로 뗀다 { P 점들, sec 드는 초, then 그 뒤의 점들 }
  // 토막은 꼭 몇 초가 되는 자리에서 뗀다. 초를 올려 적으면 잘게 뗄수록 오래 걸린다. 1초가 안 되는 동안 달라진 것은 한 토막에 든다. 한 분에 한 칸도 못 갈 데면 그 앞까지다
  // steep(오르내린 높이) 그만큼 몸을 올리거나 내리는 데 드는 초
  const legs = (W, pace, steep) => {
    const C = from.walls().C;
    let t = 0,
      was = null;
    for (let i = 1; i < W.length; i++) {
      const a = W[i - 1],
        b = W[i],
        /* 길은 턱마다 계단으로 적혀 있다. 때는 옆으로 간 만큼과 몸을 올리고 내린 만큼을 따로 세어 더한다: 점을 어디에 찍었는지가 때에 들지 않게 */ l = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[2] - a[2]) * (b[2] - a[2])),
        lift = steep(b[1] - a[1]),
        n = Math.max(1, Math.ceil(l / C)),
        at = (s) => a.map((v, x) => v + (b[x] - v) * s);
      for (let j = 0; j < n; j++) {
        const v = pace(at(j / n), b);
        /* 오르는 빠르기도 같은 자로 잰다. 힘이 없는 몸은 턱 앞에서 선다 */ if (stalls({ C }, lift ? Math.min(v, Math.abs(b[1] - a[1]) / lift) : v)) return { P: [...W.slice(0, i), at(j / n)], sec: t, then: W.slice(i) };
        /* 앞 칸 안에서 꼭 몇 초가 된 자리 */ if (was && v !== was.v && t >= 1) return was.cut(Math.floor(t));
        const t0 = t,
          dt = (l / v + lift) / n,
          seen = was?.mark ?? [];
        t += dt;
        seen.push([t0, dt, i, j / n, 1 / n]);
        while (seen.length > 1 && seen[0][0] + seen[0][1] < Math.floor(t)) seen.shift();
        was = {
          v,
          mark: seen,
          cut: (T) => {
            const [s0, d, k, s, m] = seen.find((x) => x[0] + x[1] >= T) ?? seen.at(-1),
              u = s + (d > 0 ? (m * (T - s0)) / d : m),
              p = W[k - 1].map((v, x) => v + (W[k][x] - v) * u);
            return { P: [...W.slice(0, k), p], sec: T, then: W.slice(k) };
          },
        };
      }
    }
    return { P: W, sec: t, then: [] };
  };
  // 이제까지 제 발로 간 만큼 태운 것. 떠밀리거나 끌리거나 떨어지거나 떠가는 것은 제 힘이 아니다
  const spent = (who, t) => {
    const a = things.of(who).at;
    if (!a.way || a.falls || a.floats || a.keep || t <= a.from) return [];
    const b = bodies.of(who),
      kg = things.kg(who);
    let left = Math.min(t, a.end) === a.end ? Infinity : (t - a.from) * a.v,
      d = 0,
      up = 0;
    for (let i = 1; i < a.way.length && left > 0; i++) {
      const p = a.way[i - 1],
        q = a.way[i],
        n = Math.sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]) + (q[2] - p[2]) * (q[2] - p[2])),
        f = n > left ? left / n : 1;
      /* 옆으로 간 만큼이다. 오른 것은 따로 센다 */ d += Math.sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[2] - p[2]) * (q[2] - p[2])) * f;
      up += Math.max(0, q[1] - p[1]) * f;
      left -= n;
    }
    if (d + up < 1e-6) return [];
    const p = things.at(who, t).p,
      deep = Math.max(0, Math.min(b.tall, (ground.level(p[0], p[2]) ?? p[1]) - p[1]));
    return [['bodies.need', who, costs(strides({ kg, load: things.load(who) - kg, v: a.v, d, up, deep }), b, things.dry(who))]];
  };
  // 그 초에 있는 데에 선다. 디딘 면이 무엇의 위면 거기서 잰 점이 된다
  const stand = (who, t) => {
    const o = things.of(who);
    if (!o.at.way) return;
    const w = things.at(who, t),
      /* 발밑에 깔린 작은 것은 딛고 선 것이 아니다 */ f = from.floors(w.p[0], w.p[2], who).find((s) => !s.slight && s.y <= w.p[1] + 0.1);
    submit([['things.move', who, 1, o.at, things.seat(f && f.y > w.p[1] - 0.1 ? f.k : 0, w.p, w.q, t)], ...spent(who, t)], who);
  };
  // 쥐거나 진 것 때문에 발이 안 떨어진다. 길이 막힌 것과 다르게 느낀다
  const rooted = (who) => (submit([['bodies.feel', who, { what: 'heavy' }]], who), 0);
  // 아직 안 지난 점들
  const left = (who, t) => {
    const w = things.of(who).at;
    if (!w.way) return [];
    let d = (t - w.from) * w.v;
    const P = w.way;
    for (let i = 1; i < P.length; i++) {
      const x = P[i][0] - P[i - 1][0],
        y = P[i][1] - P[i - 1][1],
        z = P[i][2] - P[i - 1][2],
        n = Math.sqrt(x * x + y * y + z * z);
      if (d < n - 1e-6) return P.slice(i);
      d -= n;
    }
    return [];
  };
  return {
    // 점들을 따라 걷기 시작한다. 몸이 「가는 중」이 된다. 갈 수 없으면 0
    begin: (f, who) => {
      const t = time.now(),
        p = things.at(who, t).p,
        up = things.pose(who),
        o = things.of(who).at;
      /* 들리거나 업히거나 떨어지는 몸은 딛고 선 데가 없어 걸을 수 없다. 앉거나 누운 몸도 먼저 일어서야 한다: 일어서는 데는 때가 들고, 위에 있는 것과 진 것을 이겨야 한다(자세의 법칙) */ if (o.hand || o.back !== undefined || o.way?.falls || o.falls || (up !== null && up !== 'stand' && up !== 'crawl')) return 0;
      /* 쥔 것이 무엇에 묶여 있으면 놓기 전에는 못 간다 */ if (things.held(who).some((x) => from.tied(x.k)) || from.burden(who) > from.lift(who)) return rooted(who);
      /* 등에 진 것이 버거우면 발을 땅에 끌며 간다. 끌 힘도 모자라면 못 간다. 물속에서는 물이 받친다 */ const b = bodies.of(who),
        base = from.glide.foot(who, p)?.k ?? 0,
        all = things.back(who).reduce((s, x) => s + things.load(x.k), 0),
        /* 등이 다 못 받친 몫만 땅에 문질리고, 받친 몫은 제 발을 누른다. 문질리는 것은 짐의 겉이다 */ over = Math.max(0, all - from.lift(who)),
        drag = things.back(who).reduce((s, x) => s + 9.8 * things.load(x.k) * (over / all) * from.grips(x.k, base, p), 0);
      if (drag > Math.min(PULL * might(b), from.glide.braces(who, things.kg(who) + all - over)) && !((ground.level(p[0], p[2]) ?? -1e9) - ground.y(p[0], p[2]) > 0.6 * b.tall)) return rooted(who);
      const { W } = trace(p, f.path, who, f.swim),
        ops = [];
      if (W.length < 2) return 0;
      const pace = f.pace ?? WALK,
        want = speed(who, pace),
        { P, sec, then } = legs(W, (q, to) => Math.min(want, from.glide.walks(who, q, to)), /* 힘껏 가는 이는 옆으로든 위로든 그만큼 더 낸다. 여느 걸음이 이어 낼 수 있는 만큼이고, 힘껏 뛰면 잠깐 그 세 곱절 남짓이다 */ (h) => climbs(things.load(who), h, (fit(b) * pace) / WALK));
      /* 첫 칸부터 발이 헛돈다 */ if (!(sec > 0)) return 0;
      const n = len(P),
        /* 바닥이 한결같으면 제 빠르기 그대로다 */ v = Math.abs(n / sec - want) < 1e-9 * want ? want : n / sec;
      ops.push(['things.move', who, 1, things.of(who).at, { way: P, from: t, v, end: t + Math.max(1, Math.ceil(sec - 1e-9)) }]);
      submit(ops, who);
      return then.length ? { then } : 1;
    },
    // 이 초만 다르게 간다: 남의 몸에 닿아 미끄러지거나 선다. p 닿은 데 [x, y, z]
    // keep 이면 보던 쪽을 그대로 본다: 제 발로 가는 것이 아니다
    slip: (who, p, keep) => {
      const t = time.now(),
        w = things.at(who, t),
        d = Math.sqrt((p[0] - w.p[0]) * (p[0] - w.p[0]) + (p[1] - w.p[1]) * (p[1] - w.p[1]) + (p[2] - w.p[2]) * (p[2] - w.p[2]));
      if (d < 1e-3) return stand(who, t);
      submit([['things.move', who, 1, things.of(who).at, { way: [w.p, p], from: t, v: d, end: t + 1, ...(keep ? { q: w.q, keep: 1 } : {}) }], ...spent(who, t)], who);
    },
    // 지금 쪽으로 s 초를 더 달린 몸의 빠르기(m/s). 발이 땅을 민 만큼까지다. 서 있으면 0
    runs: (who, s) => ((a) => (a.way ? Math.min(a.v, from.glide.gains(who, a.v * (s - a.from))) : 0))(things.of(who).at),
    // 두 몸 a b 가 부딪힌다. p a 의 자리, n a 에서 b 로 가는 쪽 [x, z], va vb 그쪽으로 가던 빠르기. 둘이 함께 가게 되며 잃은 세기를 둘 다 받고, 앞에 있던 이는 함께 가게 된 빠르기로 밀려난다. 돌려주는 것 { who 밀려난 이, p 멎은 데 }
    bumps: (a, b, p, q, n, va, vb) => {
      const [ma, mb] = [a, b].map(things.load),
        J = (0.5 * ma * mb * (va - vb) * (va - vb)) / (ma + mb),
        v = (ma * va + mb * vb) / (ma + mb),
        h = 0.7 * Math.min(bodies.of(a).tall, bodies.of(b).tall),
        r = things.form(a).parts[0].r,
        at = [p[0] + n[0] * r, p[1] + h, p[2] + n[1] * r];
      submit([[a, b, -1], [b, a, 1]].map(([on, by, s]) => ['blows.put', { on, p: at, dir: [n[0] * s, 0, n[1] * s], J, P: 0, hard: from.hard(by), foot: h * r }]), a);
      const who = v > 0 ? b : a;
      return { who, p: from.glide.to(who, [n[0] * v, n[1] * v], v > 0 ? q : p).p };
    },
    // 높이 y 에서 a 에서 b 로 가면 { f 벽과 땅 때문에 갈 수 있는 몫, y 닿은 데의 높이 }
    along: (a, b, y) => {
      const { W } = trace([a[0], y, a[1]], [[b[0], y, b[1]]]),
        q = W.at(-1),
        n = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
      return { f: n < 1e-9 ? 1 : Math.min(1, Math.sqrt((q[0] - a[0]) * (q[0] - a[0]) + (q[2] - a[1]) * (q[2] - a[1])) / n), y: q[1] };
    },
    // 좇는 것이 한 초 뒤에 있을 데. 앞 초에 간 만큼 또 갈 줄로 본다. 지금 있는 데로만 가면 걷는 사람은 늘 한 걸음 앞에 있다. 안 보이면 마지막으로 보인 데
    after: (f, who) => {
      const o = from.find(who, f.after, f.eyes, 1),
        t = time.now();
      if (!o) return f.after.p;
      const was = things.of(o.k).at.way ? things.at(o.k, t - 1).p : o.p;
      return o.p.map((v, i) => (i === 1 ? v : 2 * v - was[i]));
    },
    stand,
    left,
  };
};
