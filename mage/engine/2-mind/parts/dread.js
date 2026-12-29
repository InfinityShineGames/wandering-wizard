// 타고난 꺼림. 겪지 않아도 처음부터 마음이 안 놓이는 것 하나(불안 0 ~ 1)를 세 감각이 올린다: 눈에 드는 빛이 적은 만큼, 다가오거나 다가올 수 있는 낯선 것이 크고 빠르고 가까운 만큼, 갑자기 커진 소리만큼
// 이름도 산 것인지도 안 읽는다. 아픔 · 뜨거움 · 추움은 몸의 느낌이, 썩은 냄새는 코(LURE)가 벌써 꺼리게 하므로 여기에 없다
// 세기는 타고난 겁이고 견디는 것은 의지다. 겪어도 아무 일 없으면 무뎌지고 그때 아프면 더해진다. 안 겪는 동안에는 둘 다 흐려진다. 못 견디는 만큼은 딴 것과 같은 자(price 의 savor)로 잰다. 무엇을 할지는 여기에 없다
import { gist, PLAIN, STEP } from '../../0-kernel/gist.js';
import { fade } from '../../0-kernel/say.js';
import { exp } from '../../0-kernel/num.js';
import { force, swell } from '../../0-kernel/sound.js';
import { gap } from '../memory.js';
import { once } from '../once.js';
import { LATE } from '../recall.js';
const /* 겁이 가운데인 이가 캄캄한 낯선 데서 느끼는 만큼. 어두우면 놀람 반사가 커진다(성한 어른 스물, PMC2093988)는 것까지가 근거이고 수는 잠정 */ DARK = 0.6,
  /* 다가오는 것이 눈을 덮은 몫에 곱하는 것. 갓난이의 뇌도 다가오는 소리를 멀어지는 소리와 달리 듣는다(Commun Psychol 2024, 00105-5). 낯선 이는 천천히 와서 떨어져 서면 덜 꺼린다(Sroufe 1977, PMC6716607에서). 수는 잠정 */ LOOMS = 2,
  STROLL = 1.35,
  /* 고요한 데서 놀람이 반인 크기: 85dB(들리는 끝에서 80 ~ 90dB 위에서 놀란다, BMC Neurosci 12:30)를 말소리의 자로 */ BANG = 1.4,
  /* 놀랐다고 돌아보는 역치 */ START = 0.5,
  /* 줄곧 나는 소리에 귀가 맞춰지는 초 · 놀란 것이 반으로 가라앉는 초. 잠정 */ TUNES = 20,
  CALMS = 60,
  /* 아무 일 없이 이만큼(초) 겪으면 반으로 무뎌진다 · 늘 다니던 데는 이만큼 겪은 셈이다 · 갑작스러운 소리는 한 번이 이만큼이다(쥐의 놀람은 앞의 몇 번에 거의 준다). 잠정 */ DULLS = 1200,
  LIVED = 28800,
  ONCE = 300,
  /* 그런 데서 나온 뒤에도 마음에 남아 있는 분 · 누워 잠들기까지 · 지나가는 것이 곁에 있는 분. 잠정 */ LINGER = 5,
  FALLS = 15,
  PASSES = 1,
  /* 같은 데로 치는 거리(m) · 외우는 것의 수 */ SAME = 3,
  KEEP = 40,
  /* 믿는 이가 곁에 있으면 이만큼까지 준다(어미가 곁에 있으면 갓난이가 낯선 이를 덜 꺼린다, PMC6716607). 이만큼 안이면 곁이다(m). 수는 잠정 */ EASES = 0.5,
  /* 가려던 데의 이만큼 앞에서 멎을 수 있다(m). 잠정 */ EDGE = 0.6,
  BY = 5;
export const make = (C, M, W, X) => {
  const A = C.lore,
    cl = (x) => Math.max(0, Math.min(1, x)),
    /* 하늘의 밝기는 두 배짜리 칸으로 온다(sense/land). 바닥과 제 자리의 밝기도 같은 칸으로 가른다. 한낮이 1이다 */ lit = (b) => gist(b, 1, PLAIN) / gist(1, 1, PLAIN);
  const near = (a, b) => !b || gap(a, b) < SAME,
    /* 겪은 초 n 이 안 겪은 동안 흐려지고 남은 것. 딴 겪은 것과 같은 자(recall 의 LATE)로 흐려지고, 거듭 겪은 만큼(left 가 무뎌지는 그 몫) 천천히 흐려진다: 몇 번뿐인 것은 몇 시간에, 하루 내내 겪은 것은 여러 날에. 지금 겪고 있는 것은 안 흐려진다 */ kept = (m, o) => (m.scare?.L.some(([k, p]) => k === o.k && (!o.p || near(o.p, p))) ? o.n : o.n / (1 + (m.t - o.t) / 3600 / LATE / (1 + Math.abs(o.n) / DULLS)));
  // 그것을 겪은 초(지금 남은 것). 0 아래면 그때 아팠다
  const find = (m, k, p) => m.tame?.find((o) => o.k === k && near(o.p, p)),
    met = (m, k, p) => ((o) => (o ? kept(m, o) : 0))(find(m, k, p)),
    /* 무뎌지고 남은 몫 0 ~ 2 */ left = (n) => (n >= 0 ? 1 / (1 + n / DULLS) : 1 + Math.min(1, -n / DULLS)),
    live = (m, k, p, f) => {
      const o = find(m, k, p) ?? { k, ...(p ? { p: p.map((v) => Math.round(v * 10) / 10) } : {}), n: 0, t: m.t };
      m.tame = [...(m.tame ?? []).filter((q) => q !== o), { ...o, n: Math.round(f(kept(m, o))), t: m.t }].slice(-KEEP);
    };
  // 거기가 얼마나 밝다고 믿나 0 ~ 1. 제가 선 데도 딴 데와 같이 바닥을 본 대로다: 다른 자로 재면 옆 칸이 늘 더 밝아 보여 왔다 갔다 한다. 어둑한 데는 하늘에 댄 몫으로, 불빛이 드는 데는 본 대로 외운다
  const bright = (m, p) => {
    const c = C.spot(p),
      g = m.glow?.[c],
      sky = m.sky0 ?? 1;
    return g === undefined ? sky : g.b !== undefined ? (m.t - g.t < 3600 ? Math.max(g.b, sky) : sky) : g.of * sky;
  };
  const known = (m, p) => m.places.some((o) => !o.fresh && gap(o.p, p) < (o.r ?? 0) + SAME) || (typeof m.bed === 'number' && gap(C.first[m.bed].p, p) < SAME);
  /* 바닥은 2m 칸으로만 안다. 칸의 금 가까이면 이쪽 칸의 어둠도 함께 친다: 벽 너머 밝은 칸의 끝을 노려 안에서 맴돌지 않게 */ const short = (m, p) => ((d) => (d > 0.01 ? p.map((v, i) => v + ((m.self.p[i] - v) * Math.min(d, EDGE)) / d) : p))(gap(p, m.self.p));
  const dark = (m, p) => DARK * (1 - Math.min(bright(m, p), bright(m, short(m, p)))) * left((known(m, p) ? LIVED : 0) + met(m, 'dark', p));
  // 움직이는 것 q 가 무엇인 줄 아나 { k 외우는 이름, odd 낯선 만큼 0 ~ 1 }. 이름을 아는 사람은 안 낯설다
  const who = (m, q) => {
    if (q.like === undefined) return q.face === undefined ? { k: 'b ' + q.build?.join(), odd: 1 } : { k: 'f ' + q.face, odd: X.who.named(m, q.face) ? 0 : 1 };
    const { p, v, soon, dir, ...look } = q;
    return { k: 'l ' + q.like, odd: m.names?.includes(q.like) ? 0 : A ? 1 - A.trust(A.kin({ like: q.like, n: q.n ?? 1, look }).i, m.nature.응용력) : 1 };
  };
  // 눈에 든 것들과, 거기 가만히 있는 줄 아는 몸들. 몸이면 본 대로의 키와 향한 쪽을 붙인다
  const beings = (m) => once(m, 'beings', () => {
    const L = m.movers ?? [],
      B = M.bodies(m),
      seen = (q) => (q.like !== undefined ? null : B.find((b) => (q.face !== undefined ? b.face === q.face : gap(b.p, q.p) < 2 * STROLL)));
    const S = L.map((q) => [q, seen(q)]),
      used = new Set(S.map(([, b]) => b));
    return [...S.map(([q, b]) => (b ? { ...b, ...q } : q)), ...B.filter((b) => !used.has(b)).map((b) => ({ ...b, v: [0, 0] }))].map((q) => ({ ...q, of: who(m, q), can: can(m, q) }));
  });
  const height = (q) => q.tall ?? (q.build?.[0] ?? 17) / 10;
  // 저 스스로 이쪽으로 올 수 있는 빠르기 [x, z]. 스스로 움직이는 것으로 본 몸(숨이 보이거나, 무엇을 하고 있거나, 제 힘으로 버티고 있다)이 향한 쪽으로, 나보다 큰 만큼. 눈을 감았으면 아무 데도 안 향한 것이다. 그런 것을 못 본 것(바위, 숨이 없는 줄 아는 몸)은 0이다
  const can = (m, q) => {
    const wakes = q.breath ?? (q.act !== undefined && (q.act !== 'rest' || q.pose !== 'lie') && m.mute?.[q.face] === undefined),
      more = wakes && !q.shut && q.dir ? STROLL * Math.max(0, height(q) / m.tall - 1) : 0;
    return more ? q.dir.map((x) => x * more) : [0, 0];
  };
  // 눈을 덮은 몫 × 이쪽으로 오는 빠르기. 오고 있는 것과 올 수 있는 것을 더한 하나의 빠르기다. 멀어지는 것과 등을 돌린 것은 0이다
  const looms = (m, q, p) => {
    const d = gap(q.p, p),
      x = q.v[0] + q.can[0],
      z = q.v[1] + q.can[1],
      v = Math.sqrt(x * x + z * z),
      size = q.like !== undefined ? C.form(q).wide : height(q),
      to = d > 0.01 && v > 0 ? (v + (x * (p[0] - q.p[0]) + z * (p[2] - q.p[2])) / d) / 2 : v;
    return ((LOOMS * size) / (size + d)) * (to / (to + STROLL));
  };
  const coming = (m, p) => Math.max(0, ...beings(m).map((q) => (q.of.odd ? q.of.odd * looms(m, q, p) * left(met(m, q.of.k)) : 0))),
    boom = (m, p) => (m.bang ? (m.bang.v * fade(1, gap(m.bang.p, p))) / (1 + (m.t - m.bang.t) / CALMS) : 0),
    /* 곁에 있는 믿는 이 가운데 가장 믿는 만큼 덜어진다 */ alone = (m) => once(m, 'alone', () => 1 - EASES * Math.max(0, ...Object.keys(m.folk).filter((f) => !m.folk[f].gone && m.t - m.folk[f].t < 600 && gap(m.folk[f].p, m.self.p) < BY).map((f) => cl(X.who.caring(m, +f))))),
    /* 거기 있으면 0 ~ 1 [줄곧 있을 것, 지나갈 것까지] */ at = (m, p) => once(m, 'dread ' + p.map((v) => Math.round(v * 10)).join(), () => ((k, s) => [cl(k * s), cl(k * (s + coming(m, p) + boom(m, p)))])(2 * m.nature.겁 * alone(m), dark(m, p)));
  // 거기 min 분 깨어 있으면 못 견딜 넓이. savor 는 price 의 자
  X.dread = {
    at,
    FALLS,
    /* 이쪽으로 오던 그것이 안 부딪히고 지나가 온 만큼 덜 걱정한다. 아팠으면 더 한다 */ wary: (m, q) => left(met(m, who(m, q).k)),
    /* 거기 있는 동안 1분에 못 견디는 만큼 */ now: (m, p, savor) => savor(m, -at(m, p)[1]),
    cost: (m, p, min, savor) => (([s, a]) => savor(m, -a) * (Math.min(min, PASSES) + LINGER) + savor(m, -s) * Math.max(0, min - PASSES))(at(m, p)),
    /* 처음 보는 것의 빛깔이 진한 만큼 0 ~ 1. 입에 넣을 때만 묻는다. 겪은 적 없는 병아리가 붉은 것을 덜 쫀다는 것뿐이고 사람에게서 잰 것은 못 찾았다. 수는 잠정 */ gaudy: (m, s) => ((h) => (h ? 0.6 * m.nature.겁 * (Math.max(...h) - Math.min(...h)) : 0))(s.look?.hue ?? C.kinds[s.like]?.hue),
  };
  // 지금 겪고 있는 것들. 아무 일 없으면 그만큼(sec) 익고, 아프면(hurt) 거꾸로 간다. 마음이 더 안 놓이게 됐으면 참
  const lives = (m, sec, hurt) => {
    const p = m.self.p,
      L = [...(dark(m, p) > 0.1 ? [['dark', p]] : []), ...beings(m).flatMap((q) => (q.of.odd && looms(m, q, p) > 0.1 ? [[q.of.k, null]] : []))];
    for (const [k, at] of L) live(m, k, at, (n) => (hurt ? Math.min(n, 0) - DULLS : n));
    if (!hurt) for (const [k, at] of m.scare?.L ?? []) if (sec > 0 && find(m, k, at)) live(m, k, at, (n) => n + sec);
    m.scare = { t: m.t, L };
    const now = Math.round(100 * at(m, p)[1]),
      up = now - (m.eerie ?? 0) >= STEP;
    m.eerie = up ? now : Math.min(m.eerie ?? 0, now);
    return up;
  };
  return {
    near: (m, v) => {
      m.sky0 = v.weather ? lit(v.weather.light) : m.sky0;
      let turn = 0;
      /* 느낌이 달라진 초에만 불린다. 그 앞에 겪던 것은 그동안 줄곧 겪은 것이다. 잔 동안은 아니다 */ const sec = m.scare && m.rose !== m.t ? m.t - m.scare.t : 0;
      /* 앞의 소리에 견주어 갑자기 커진 만큼 */ const loud = swell(v.heard.reduce((s, h) => s + force(h.loud), 0)),
        jump = Math.max(0, loud - (m.din ?? loud)),
        most = v.heard[0];
      m.din = Math.round(1000 * ((m.din ?? loud) + (loud - (m.din ?? loud)) * (1 - exp(-Math.max(1, sec) / TUNES)))) / 1000;
      const x = (jump * jump) / (jump * jump + BANG * BANG);
      if (most && x > 0.1) {
        const k = 'n ' + (most.voice !== undefined ? 'voice' : most.noise),
          b = Math.round(100 * x * left(met(m, k))) / 100;
        /* 아직 덜 가라앉은 놀람 위에 새 놀람이 온다. 큰 쪽이다 */ m.bang = { v: Math.max(b, m.bang ? Math.round(100 * boom(m, m.bang.p)) / 100 : 0), t: m.t, p: [m.self.p[0] + most.from[0], m.self.p[1], m.self.p[2] + most.from[1]] };
        live(m, k, null, (n) => n + ONCE);
        if (2 * m.nature.겁 * b >= START) turn = 1;
      } else if (m.bang && m.t - m.bang.t > 10 * CALMS) delete m.bang;
      const hurt = v.self.pain - (m.sting ?? v.self.pain) >= STEP;
      m.sting = v.self.pain;
      const up = lives(m, sec, hurt);
      return turn ? 'look' : up ? 1 : 0;
    },
    // 본 바닥마다 하늘에 대어 얼마나 어둑하거나 밝은가. 하늘과 같은 칸이면 안 적는다
    round: (m, v) => {
      const sky = m.sky0;
      if (sky === undefined) return 0;
      m.glow ??= {};
      for (const [c, b] of v.floor) {
        const x = lit(b);
        if (x > 1.05 * sky) m.glow[c] = { b: Math.round(100 * x) / 100, t: v.t };
        else if (x < 0.95 * sky) m.glow[c] = { of: Math.round((100 * x) / sky) / 100 };
        else delete m.glow[c];
      }
      /* 둘러보아 새로 안 몸과 어둠도 그 자리에서 마음에 걸린다 */ return !m.self.asleep && lives(m, m.scare ? m.t - m.scare.t : 0, false) ? 1 : 0;
    },
  };
};
