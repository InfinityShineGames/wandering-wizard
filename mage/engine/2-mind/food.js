// 먹으면 어떻게 되는지. 겉모습은 누구에게나 같고, 먹어 본 것과 들은 것만 저마다 안다
// 모르는 것은 아는 것 가운데 가장 닮은 것에 비춰 짐작한다. 단내와 구수한 냄새에는 타고나기를 끌린다(m.lure). 옛 엔진(sky/mind.js guess)의 식
const AGAIN = 86400;
export const make = (C) => {
  const words = (like) => C.kinds[like]?.see ?? [];
  // { h 배가 차는 만큼, d 목마름이 풀리는 만큼, sure 얼마나 닮은 것을 아나 0 ~ 1 }. 못 먹을 것 같으면 null
  const guess = (m, like) => {
    const S = words(like);
    /* 이름을 알 만큼 보고 살면서 먹지 않은 것은 먹는 것이 아니다 */ if (!S.length || m.names?.includes(like)) return null;
    let near = null,
      sure = 0;
    for (const k in m.eats) {
      const Q = words(k),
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
  // 먹어 봤다. 못 삼켜 봤다(no): 이대로는 못 먹는 것이다
  const tried = (m, like, no) => {
    const e = eff(m, like) ?? { h: 0, d: 0, sure: 0 };
    if (m.eats[like] && !m.eats[like].no === !no) return;
    const { no: _, ...k } = e;
    m.eats = { ...m.eats, [like]: no ? { ...k, no } : k };
  };
  return { eff, tried, felt };
};
