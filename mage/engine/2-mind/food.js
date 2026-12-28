// 먹으면 어떻게 되는지. 겉모습은 누구에게나 같고, 먹어 본 것과 들은 것만 저마다 안다
// 모르는 것은 아는 것 가운데 가장 닮은 것에 비춰 짐작한다. 단내와 구수한 냄새에는 타고나기를 끌린다(m.lure). 옛 엔진(sky/mind.js guess)의 식
const AGAIN = 86400;
export const make = (C) => {
  // 본 것과 맡아 본 것. 맡아 본 적 없는 냄새는 모른다
  const words = (m, like) => [...(C.kinds[like]?.see ?? []), ...Object.keys(m.smelt?.[like] ?? {})];
  // { h 배가 차는 만큼, d 목마름이 풀리는 만큼, sure 얼마나 닮은 것을 아나 0 ~ 1 }. 못 먹을 것 같으면 null
  const guess = (m, like) => {
    const S = words(m, like);
    /* 이름을 알 만큼 보고 살면서 먹지 않은 것은 먹는 것이 아니다 */ if (!S.length || m.names?.includes(like)) return null;
    let near = null,
      sure = 0;
    for (const k in m.eats) {
      const Q = words(m, k),
        s = S.filter((q) => Q.includes(q)).length / Math.max(S.length, Q.length);
      if (s > sure) {
        sure = s;
        near = m.eats[k];
      }
    }
    const pull = S.reduce((u, q) => Math.max(u, m.lure?.[q] ?? 0), 0) * 0.8;
    if (!near && !pull) return null;
    return { h: Math.max(pull, (near?.h ?? 0) * sure * 0.8), d: (near?.d ?? 0) * sure * 0.8, sure, ...(near?.no ? { no: near.no } : {}) };
  };
  // 먹어 보았거나 들었으면 그대로, 아니면 짐작. 못 먹겠더라던 것도 하루가 지나면 다시 물어본다
  const eff = (m, like) => {
    const e = m.eats[like] ?? guess(m, like);
    return e?.no && m.t - e.no > AGAIN ? { ...e, no: undefined } : e;
  };
  // 어려서부터 먹은 것인가. 몇 번인지 세지 않고, 누구에게 배운 것도 아니다
  const old = (e) => !!e && e.n === undefined && e.src === undefined;
  // 먹고 나서 몸이 달라진 만큼으로 배운다. was now 삼키기 앞과 뒤의 { hunger, thirst }, n 삼킨 만큼. 배가 다 찬 뒤로는 얼마나 더 찼는지 못 느낀다
  // 처음 먹어 본 것은 그대로 믿고, 먹어 온 것은 조금씩 고쳐 안다
  const felt = (m, like, was, now, n) => {
    const e = m.eats[like];
    if (!e || !(n > 0.1)) return;
    const per = (a, b, old) => {
        const v = Math.max(0, (a - b) / n);
        if (b < 1) return Math.max(v, old);
        return e.sure === undefined ? old + (v - old) * 0.3 : v;
      },
      { sure: _, ...k } = e;
    m.eats = { ...m.eats, [like]: { ...k, h: Math.round(per(was.hunger, now.hunger, e.h) * 10) / 10, d: Math.round(per(was.thirst, now.thirst, e.d) * 10) / 10 } };
  };
  // 먹어 봤다. 못 삼켜 봤다(no): 이대로는 못 먹는 것이다. 어려서부터 먹은 것이 아니면 몇 번 먹었는지 센다
  const tried = (m, like, no) => {
    const was = m.eats[like],
      n = old(was) ? undefined : no ? (was?.n ?? 0) : Math.min(9, (was?.n ?? 0) + 1);
    if (was && !no && !was.no && was.n === n) return;
    const { no: _, n: __, src, ...k } = eff(m, like) ?? { h: 0, d: 0, sure: 0 };
    m.eats = { ...m.eats, [like]: { ...k, ...(n === undefined ? {} : { n }), ...(no ? { no, ...(src === undefined ? {} : { src }) } : {}) } };
  };
  // 남이 먹는 것을 보았거나 먹을 것이라고 들었다. 먹을 만한 것으로 안다. 옛 엔진(mind.heed)의 수. 새로 배웠으면 참
  const heed = (m, like, src) => {
    if (m.eats[like] || !words(m, like).length) return false;
    const g = guess(m, like) ?? { h: 0, d: 0 },
      wet = C.kinds[like].flows;
    m.eats = { ...m.eats, [like]: { h: wet ? g.h : Math.max(g.h, 10), d: wet ? Math.max(g.d, 20) : g.d, src } };
    return true;
  };
  // 먹고 앓는 것이라고 안다. src 는 겪은 사람('me')이거나 말해 준 사람, hurt 는 앓은 만큼 0 ~ 100. 여러 번 먹고 멀쩡했던 것은 말만 듣고 믿지 않는다. 문턱은 옛 엔진(talk.tell)의 셋
  const warn = (m, like, src, hurt = 60) => {
    const e = m.eats[like];
    if (e?.ill || (src !== 'me' && (old(e) || e?.n > 3))) return false;
    const { sure: _, ...k } = eff(m, like) ?? { h: 0, d: 0 };
    m.eats = { ...m.eats, [like]: { ...k, ill: 1, by: src, hurt, t: m.t, ...(e || src === 'me' ? {} : { src }) } };
    /* 지금 그것을 먹으러 가던 길이면 갈 까닭이 없어졌다 */ if (m.doing?.key?.like === like) m.doing = { ...m.doing, v: 0 };
    return true;
  };
  // 앓는다. 네 시간 안에 먹은 것 가운데 가장 낯선 것을 탓한다. 틀릴 수 있다. 옛 엔진(mind.blame)
  const blame = (m, hurt) => {
    let b = null,
      bn = 4;
    for (const q of m.bit) {
      const e = m.eats[q.x],
        n = old(e) ? 9 : (e?.n ?? 0);
      if (m.t - q.t < 14400 && n < bn) {
        bn = n;
        b = q.x;
      }
    }
    return b !== null && warn(m, b, 'me', hurt) ? b : null;
  };
  // 입에 넣기 겁나는 만큼: 앓는 줄 아는 것과 낯선 것. 옛 엔진(mind.dare)의 식
  const dare = (m, e) => (e.ill ? 20 + e.hurt * 0.8 : 0) + (e.sure === undefined ? 0 : (1 - e.sure) * (9 + 26 * m.nature.겁 - (m.age < 14 ? 7 : 0)));
  return { eff, tried, felt, heed, warn, blame, dare };
};
