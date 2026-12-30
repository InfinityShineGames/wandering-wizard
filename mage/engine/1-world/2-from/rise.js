// 자세를 바꾸는 몸. 몸이 들어설 데에 있는 것은 몸이 미는 힘을 받고, 몸은 그만큼 도로 눌린다. 들리는지 · 미끄러지는지 · 끊기는지 · 부러지는지 · 끄떡없는지는 받침과 떨어짐의 법칙이 그 힘으로 정한다
import { moved, boxOf, overlap, facing, spanAt, lowOver, laps, spin } from '../../0-kernel/shape.js';
import { BEND, SHIFT, TAKES, astride } from '../../0-kernel/body.js';
import { FLESH } from '../../0-kernel/drape.js';
import { FULL } from './pushes.js';
import { fit, limb } from '../../0-kernel/might.js';
import { RISE, SQUEEZE } from './under.js';
// 이만큼 가까우면 몸에 닿은 것이다(m). 잠정
const NEAR = 0.05;
export const make = ({ things, bodies, kinds, truth, time, up, glide, grips, burden }) => {
  const matOf = (o, i) => truth.mats[things.form(o.k).parts[i]?.mat ?? kinds[o.kind].mat],
    head = (B) => Math.max(...B.map((b) => b.c[1] + b.e[1])),
    /* 비집고 들 만큼만 스친 것은 얹힌 것이 아니다 */ over = (a, b) => laps(a, b).every(([d, half]) => d > Math.min(SQUEEZE * a.h[0], half)),
    /* 몸이 자리를 차지하는 데에 있을 수 있는 것들. 걸리거나 달린 것과 흐르는 것은 밀지 않는다 */ about = (who, p) => things.near(p, 1.2, time.now()).filter((o) => o.k !== who && (o.at.p || o.at.way) && o.at.hung === undefined && o.at.twig === undefined && !things.form(o.k).flows);
  // 어디에 어떻게 할 셈인가. 한 걸음 안에서만
  const plan = (g, who) => {
    const here = things.at(who, time.now()),
      p = g.at ?? here.p,
      x = p[0] - here.p[0],
      z = p[2] - here.p[2];
    if (x * x + z * z > SHIFT * SHIFT) return null;
    const q = g.dir ? facing(g.dir[0], g.dir[1]) : here.q,
      a = moved(boxOf(up(who, g.pose)[0]), p, q),
      tall = 2 * a.e[1],
      /* 머리 위의 가만히 있는 것까지 굽힌다. 굽혀도 못 드는 데면 민다 */ room = about(who, p).filter((o) => things.still(o.k)).flatMap((o) => things.boxes(o.k, time.now())).filter((b) => over(a, b)).map((b) => lowOver(b, a) - p[1]).filter((y) => y >= BEND * tall);
    return { p, q, from: here.p, shape: up(who, g.pose, Math.min(...room)) };
  };
  // 그 자세가 되려면 밀어야 할 것들 [{ k, p 몸이 미는 점, bars 이것이 비키지 않으면 못 한다 }]: 몸이 들어설 데에 있는 것과, 지금 몸에 얹혀 있거나 밀려 올라가는 중인 것. 무른 것은 몸에 걸쳐진다
  const pressed = (who, g) => {
    const m = plan(g, who);
    if (!m) return [];
    const t = time.now(),
      A = things.boxes(who, t),
      B = m.shape.map((s) => moved(boxOf(s), m.p, m.q)),
      top = head(A),
      /* 지금까지 일어선 만큼의 높이 */ now = top + (head(B) - top) * (1 - Math.max(0, Math.min(1, ((bodies.of(who).hands?.end ?? t) - t) / TAKES(g.pose)))),
      far = ([, x, z]) => (x - m.p[0]) * (x - m.p[0]) + (z - m.p[2]) * (z - m.p[2]);
    return about(who, m.p).flatMap((o) => {
      const still = things.still(o.k);
      let bars = false,
        into = false;
      const all = things.boxes(o.k, t),
        /* 두 다리 사이에 들어가나. 들어가면 밀지 않는다 */ legs = astride(m.shape[0], bodies.of(who).tall, all, m.p);
      /* 몸에 걸린 조각 가운데 몸의 축에 가장 가까운 밑면 */ const L = all
        .map((b, i) => ({ ...b, i }))
        .filter((b) => {
          const /* 제 몸 위에 있는 것은 낮아도 밀어야 선다 */ mine = A.some((a) => over(a, b) && lowOver(b, a) > a.c[1]),
            in2 = (mine || !legs) && B.some((a) => over(a, b) && /* 선 몸은 뼈가 버텨 살이 눌리는 만큼만 들어간다 */ overlap(b, a) > (Math.abs(a.v[1]) > 0.7 ? FLESH : SQUEEZE * a.h[0]) && lowOver(b, a) > m.p[1] + RISE),
            /* 낮추는 몸이 들어설 데에, 올라앉기에는 높게 서 있다. 비키지 않으면 앉을 수 있는지는 받침이 본다 */ by = head(B) < top && B.some((a) => over(a, b) && overlap(b, a) > FLESH && b.c[1] + b.e[1] > m.p[1] + RISE && lowOver(b, a) <= m.p[1] + RISE),
            on = A.some((a) => over(a, b) && ((low) => low > top - NEAR && low < (still ? top : now) + NEAR)(lowOver(b, a)));
          into ||= in2;
          bars ||= in2 || (on && still);
          return in2 || by || on;
        })
        .map((b) => {
          /* 둥근 것은 제 축 밑을, 네모난 것은 가장 가까운 밑면을 민다 */ const s = Math.max(-b.h[1], Math.min(b.h[1], [0, 1, 2].reduce((n, i) => n + b.v[i] * (m.p[i] - b.c[i]), 0)));
          return things.form(o.k).parts[b.i]?.rod && Math.abs(b.v[1]) < 0.7 ? [b, b.c[0] + b.v[0] * s, b.c[2] + b.v[2] * s] : [b, ...[0, 2].map((i) => Math.max(b.c[i] - b.e[i], Math.min(b.c[i] + b.e[i], m.p[i])))];
        })
        .sort((a, c) => far(a) - far(c));
      if (!L.length) return [];
      const [b, x, z] = L[0];
      return [{ k: o.k, p: [x, spanAt(b, x, z)?.[0] ?? b.c[1] - b.e[1], z], bars, into }];
    });
  };
  // 그 자세로 가며 몸이 { v 솟는 빠르기(m/s), N 제 몸과 지닌 것을 들고도 남아 위의 것을 밀 힘(N) }. 등에 졌든 배에 얹혔든 드는 힘은 하나다. 성한 어른의 다리가 제 몸을 들고 더 낼 수 있는 힘을 팔과 같게 친 것은 잠정
  const lifts = (g, who, m = plan(g, who)) =>
    ((b) => ({ v: m ? (head(m.shape.map((s) => moved(boxOf(s), m.p, m.q))) - head(things.boxes(who, time.now()))) / TAKES(g.pose) : 0, N: FULL * fit(b) * limb(b, 'leg') - 9.8 * Math.max(0, things.load(who) - things.kg(who) - /* 밀어 올릴 것의 무게는 그것이 받침에서 버틴다. 여기서 또 빼면 두 번 센다 */ (m ? pressed(who, g).reduce((n, x) => n + (things.of(x.k).at.on === who ? things.load(x.k) : 0), 0) : 0)) }))(bodies.of(who));
  // 것들 L 의 밑에서 빠져나올 수 있나. 비켜 가는 데에 그것이 없으면 들지 않아도 된다: 몸에 실린 무게가 문지르는 것만 이기면 몸이 미끄러져 나온다. 제 다리로 서 있는 침대는 닿았어도 실린 것이 없다
  const slides = (g, who, L, { N }) => L.every((x) => !x.into) && (!L.length || 9.8 * burden(who) * ((p) => Math.max(...L.map((x) => grips(x.k, who, p))))(things.at(who, time.now()).p) < N);
  // k 가 지금(ago 초 앞에) 받는 힘 [{ who, p, F 힘(N), v 이보다 빨리 가면 몸이 못 따라간다 }]. 닿은 것들이 나눠 받는다
  const pushes = (k, ago = 0) =>
    bodies.all().flatMap((b) => {
      const g = b.hands?.act;
      if (!b.alive || b.asleep || g?.do !== 'pose' || b.hands.end <= time.now() - ago) return [];
      const A = pressed(b.k, g);
      if (!A.length) return [];
      const m = plan(g, b.k),
        { v: up, N: all } = lifts(g, b.k, m),
        /* 일어서며 비켜 갈 데에 없는 것은 들지 않고 그 밑에서 빠져나온다 */ L = up > 0 && slides(g, b.k, A.filter((x) => !x.into), { N: all }) ? A.filter((x) => x.into) : A;
      if (!L.length) return [];
      const N = all / Math.max(1, L.length),
        /* 낮추는 몸은 옮겨 앉는 쪽으로 민다 */ go = [m.p[0] - m.from[0], 0, m.p[2] - m.from[2]],
        far = Math.sqrt(go[0] * go[0] + go[2] * go[2]),
        v = up > 0 ? up : far / TAKES(g.pose);
      if (!(v > 0 && N > 0)) return [];
      const axis = (o, q) => ((d, n) => d.map((y) => y / n))(...((d) => [d, Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2])])(spin(q, o.rod[1].map((y, i) => y - o.rod[0][i])))),
        a = axis(things.form(b.k).parts[0], things.at(b.k, time.now()).q),
        /* 누운 몸이 서면 위를 보던 배가 발 쪽을 본다. 얹힌 것은 그리로 밀려 내려간다. 돌아간 만큼은 지난 때의 몫이다 */ turned = (1 - Math.max(0, Math.min(1, (b.hands.end - time.now() + ago / 2) / TAKES(g.pose)))) * Math.max(0, axis(m.shape[0], m.q)[1] - a[1]),
        way = !(up > 0) ? go.map((y) => y / far) : [-a[0] * turned, Math.sqrt(Math.max(0, 1 - turned * turned)), -a[2] * turned],
        s = glide.bears(b.k, way.map((y) => y * N)),
        F = way.map((y) => y * N * s),
        lost = [0, 0, 0];
      return L.flatMap((x) => (x.k === k ? [{ who: b.k, p: x.p, F, v, lost }] : k === b.k ? [{ who: b.k, p: x.p, F: F.map((y) => -y), v, lost }] : []));
    });
  return { plan, pressed, lifts, slides, pushes };
};
