// 마음. 받은 값으로 기억을 고치고, 따져 볼 까닭이 있으면 고른다. 세계를 부를 길이 없다
import { make as common } from './common.js';
import { make as memory } from './memory.js';
import { make as ways } from './way.js';
import { make as think } from './think.js';
import { jam, opens } from './jam.js';
import { forget } from './once.js';
import { born as natured, even } from './bent.js';
export const make = (known) => {
  const C = common(known),
    M = memory(C),
    W = ways(C, M),
    T = think(C, M, W);
  // 접어 둔 일 가운데 다시 떠오르는 것이 있나: 막혔던 길이 트인 것을 보았거나, 다시 해 볼 때가 되었다
  const again = (m) => {
    let r = m.fails.some((f) => f.sour && (f.do === 'aim' || f.do === 'haul') && f.t + f.sour === m.t) || opens(m).includes(m.t);
    if (!m.fails.some((f) => f.q)) return r;
    const now = W.print(m),
      open = new Map(),
      ask = (q) => ((k) => open.get(k) ?? open.set(k, W.opened(m, q)).get(k))(JSON.stringify(q));
    m.fails = m.fails.filter((f) => {
      if (!f.q || f.map === now) return true;
      if (ask(f.q)) return !(r = true);
      f.map = now;
      return true;
    });
    return r;
  };
  return {
    // 처음 기억을 담은 마음. 무엇을 아는지는 부르는 쪽(3-run/first)이 정한다
    born: ({ more: extra, ...o }) => {
      const m = { t: o.start, born: o.start, nid: 1, on: known.first.map(() => 0), gone: {}, look: {}, more: [], when: {}, folk: {}, fails: [], been: {}, eats: {}, smelt: {}, places: [], aims: [], movers: [], why: {}, jams: [], dim: [], met: {}, doing: null, next: null, mull: null, woke: 0, ...o, nature: even(o.nature) };
      natured(m);
      for (const p of T.parts) p.born?.(m, extra ?? {});
      return m;
    },
    receive: (m, v) => {
      if (v.floor) {
        /* 하던 일이 있으면 보기 앞의 믿음을 남겨 둔다. 새로 본 것이 하던 일을 바꾸는지는 그것과 견준다(docs/MIND.md 4-0) */ const run = m.doing && m.self?.act && !m.why.done,
          old = run && { on: [...m.on], look: { ...m.look }, more: m.more.map((o) => ({ ...o })), phase: { ...m.phase } },
          fresh = M.round(m, v) ?? [],
          seen = run ? { fresh, old: { ...m, ...old } } : null;
        forget(m);
        let think = 0;
        for (const p of T.parts)
          if (p.round?.(m, v, seen)) {
            think = 1;
            m.why = { ...m.why, by: [...(m.why.by ?? []), p.name] };
          }
        if (again(m)) {
          think = 1;
          m.why = { ...m.why, by: [...(m.why.by ?? []), 'again'] };
        }
        /* 달라진 것 가운데 쓸 데를 아는 것이 있으면 그것이 낀 일을 하던 일과 견주어 본다 */ const nu = seen?.nu?.map((s) => (s.i !== undefined ? { i: s.i } : { id: s.id })) ?? [];
        if (nu.length) m.why = { ...m.why, fresh: nu };
        return { look: 0, think: think || nu.length ? 1 : 0 };
      }
      const was = m.self,
        slept = was?.asleep;
      M.near(m, v);
      forget(m);
      /* 끝낸 칸의 결과는 그 뜻에 모은다. 그 뜻의 다음 차례를 물을 때까지 남는다 */ for (const d of v.did) m.aims.find((a) => a.id === d.tag)?.did.push(d);
      /* 자는 동안에는 고르지 않는다. 때가 된 뜻도 깬 뒤에 떠올린다. 깨우는 것은 몸과 닿은 것이다 */ if (v.self.asleep) {
        m.woke = 0;
        return { look: 0, think: 0 };
      }
      if (slept) m.rose = m.t;
      let think = 0,
        lips = 0,
        turn = 0;
      const by = [];
      /* 내다본 때가 되었다: 이쯤이면 딴것이 나아질 줄 알았던 때 */ if (m.next !== null && m.next <= m.t) {
        m.next = null;
        think = 1;
        by.push('when');
      }
      /* 다 생각했다 */ if (m.mull && m.mull <= m.t) {
        think = 1;
        by.push('when');
      }
      /* 떠올리기로 한 때가 된 뜻 */ for (const a of m.aims)
        if ((a.when && a.when <= m.t) || (a.wait && a.wait <= m.t)) {
          a.when = a.wait = null;
          /* 입으로만 하는 뜻이면 손발이 하던 일은 따지지 않는다 */ if (a.lips) lips = 1;
          else {
            think = 1;
            by.push(a.part);
          }
        }
      for (const p of T.parts) {
        const r = p.near?.(m, v);
        if (r === 'lips') lips = 1;
        /* 누가 부르는지 돌아본다 */ else if (r === 'look') lips = turn = 1;
        else if (r) {
          think = 1;
          by.push(p.name);
        }
      }
      if (again(m)) {
        think = 1;
        by.push('again');
      }
      /* 눈앞에서 붙거나 꺼지거나 커진 불은 하던 일과 상관없이 돌아보게 한다 */ if (v.happened.some((h) => h.lit !== undefined && h.lit !== h.was)) turn = 1;
      /* 살에 닿는 느낌이 앞서 느끼던 것보다 세지면 무엇인지 돌아본다. 보기 앞에는 무엇이 뜨거운지 모른다 */ for (const f of v.felt)
        if (f.n !== undefined) {
          if (f.n > (m.skin?.[f.what] ?? 0)) turn = 1;
          m.skin = { ...m.skin, [f.what]: f.n };
        }
      if (lips) m.why = { ...m.why, lips: 1 };
      if (slept) m.woke = 1;
      const done = !m.doing || !v.self.act,
        soon = v.movers.some((q) => q.soon !== undefined),
        stuck = v.felt.some((f) => f.what === 'blocked');
      if (stuck) jam(m, m.doing?.acts[m.self.act?.i ?? 0]?.act.path ?? m.doing?.acts.find((o) => o.act.path)?.act.path);
      m.why = { ...m.why, ...(done || slept ? { done: 1 } : {}), /* 가다 막혀 그쳤다. 가서 할 일은 아직 해 본 것이 아니다 */ ...(m.doing && ((d) => d?.do === 'go' && d.i < m.doing.acts.length - 1)(v.did.at(-1)) ? { short: 1 } : {}), ...(soon ? { soon: 1 } : {}), ...(stuck ? { done: 1, stuck: 1 } : {}), ...(by.length ? { by: [...(m.why.by ?? []), ...by] } : {}) };
      return { look: done || stuck || slept || turn ? 1 : 0, think: think || lips || m.why.by || done || soon || stuck || slept ? 1 : 0 };
    },
    judge: (m) => {
      forget(m);
      const r = T.judge(m);
      if (!r.keep) m.woke = 0;
      return r;
    },
  };
};
