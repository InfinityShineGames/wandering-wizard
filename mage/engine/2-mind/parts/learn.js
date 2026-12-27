// 겪어서 배운다. 무엇을 먹고 나서 앓았나, 남이 무엇을 먹나. 까닭을 잘못 짚을 수 있다
// 이만큼 넘게 갑자기 아파지면 먹은 탓인가 한다(0 ~ 100). 잠정
const SICK = 8;
export const make = (C, M, W, X) => ({
  born: (m) => {
    /* 요즈음 먹은 것 [{ x, t }] */ m.bit = [];
    m.sick0 = null;
  },
  near: (m, v) => {
    m.bit = m.bit.filter((q) => v.t - q.t < 14400);
    for (const d of v.did) if (d.act.do === 'gulp' && d.n > 0 && d.act.what.like !== undefined) m.bit.push({ x: d.act.what.like, t: v.t });
    const s = v.self.sick,
      was = m.sick0 ?? s;
    m.sick0 = Math.min(s, was);
    let think = 0;
    /* 굶고 목마르고 못 자서 앓는 것은 먹은 탓이 아니다 */ if (s - was >= SICK) {
      m.sick0 = s;
      if (Math.max(v.self.g.hunger, v.self.g.thirst, v.self.g.sleepy) < 93 && X.blame(m, s)) think = 1;
    }
    /* 남이 먹는 것을 보면 먹을 만한 것인 줄 안다 */ for (const f of m.saw) if (f.do === 'gulp' && f.w !== 'me' && f.x !== '?') X.heed(m, f.x, f.w);
    return think;
  },
});
