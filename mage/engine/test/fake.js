// 마을 도구(tools/village.mjs)의 시험이 쓰는 가짜 세계. node --import 로 먼저 부르면 build 를 감싼다. 진짜 마을은 이 파일을 모른다
// 땅 파일의 known.fake 에 적힌 대로 산다: { crash 초 } 그때 엔진이 멈춘다 · { leak 1 } 저장을 열 때 한 칸을 잃는다 · { how 이름 } 사람이 그렇게 산다(아래 LIFE)
import { registerHooks } from 'node:module';
// kit.js 를 부르지 않는다: 그것이 build 를 먼저 불러 버려서 감쌀 수 없게 된다
const act = (o, sec) => ({ act: o, ...(sec ? { for: sec } : {}) }),
  rest = (sec) => act({ do: 'rest' }, sec),
  gulp = (what, n = 1) => act({ do: 'gulp', what, n }),
  grip = (p, like) => act({ do: 'join', how: 'grip', what: { p, like }, n: 1 }),
  wind = (p) => act({ do: 'join', how: 'wind', what: { hand: 0 }, to: { p } }),
  peel = (p, like) => act({ do: 'part', how: 'peel', what: { p, like } }),
  lay = (p) => act({ do: 'join', how: 'lay', what: { hand: 0 }, to: { p } }),
  ROPE = [0.4, 0, 0.1],
  pose = (p) => act({ do: 'pose', pose: p });
// 발밑의 빵과 물로 산다. 진짜 마음은 처음 기억이 없는 땅에서 굶으므로 도구를 재는 데 못 쓴다
const well = (g) => (g.hunger > 40 ? [pose('stand'), grip([-0.4, 0, 0.3], '빵'), gulp({ hand: 0 }), lay([-0.6, 0, 0])] : g.thirst > 40 ? [pose('stand'), gulp({ p: [0.6, 0, 0.6], like: '물' })] : g.sleepy > 50 ? [pose('lie'), rest(3600)] : [rest(1800)]);
const LIFE = {
  /* 아무것도 안 먹고 안 마신다 */ 굶기: () => [rest(3600)],
  /* 목만 축인다 */ 배만: (g) => well({ ...g, hunger: 0 }),
  /* 배만 채운다 */ 목만: (g) => well({ ...g, thirst: 0 }),
  /* 1분도 못 채우고 다시 고른다 */ 헛돎: (g) => (g.thirst > 40 ? well(g) : [rest(30)]),
  /* 없는 것을 자꾸 먹으려 한다 */ 헛손: (g) => (g.thirst > 40 ? well(g) : [gulp({ p: [-0.4, 0, 0.3], like: '떡' }), rest(20)]),
  /* 들었다 놓기를 15분마다. 한 시간에 네 번이라 거듭 고르는 것으로는 안 걸린다 */ 들었다놓기: (g) => (g.thirst > 40 ? well(g) : [grip(ROPE, '띠'), rest(5), lay(ROPE), rest(850)]),
  /* 묶었다 풀기를 한 시간마다 */ 묶었다풀기: (g, n) => (n ? [peel([0, 0.08, 0.5], '띠'), rest(5), lay(ROPE), rest(1800)] : [grip(ROPE, '띠'), wind([0, 0.08, 0.5]), rest(1500)]),
};
const brain = (how) => ({
  born: (q) => ({ key: q.key, n: 0, doing: null }),
  receive: (m, v) => {
    if (v.self) m.self = v.self;
    return { look: 0, think: !v.floor && !v.self.act && !v.self.asleep ? 1 : 0 };
  },
  judge: (m) => {
    const acts = (LIFE[how] ?? well)(m.self.g, m.n++ % 2);
    m.doing = { what: how ?? '산다', key: how === '헛손' ? { n: m.n } : {}, acts };
    return { acts, why: how ?? '산다' };
  },
});
export const wrap = (real) => (land, o) => {
  const F = land.known.fake ?? {},
    w = real(land, { ...o, minds: brain(F.how) }),
    { bodies, time } = w.bench.own;
  if (F.leak && o.saved) bodies.do.need(bodies.read.all()[0].k, { sore: 1 });
  return {
    ...w,
    run: (sec) => {
      if (F.crash && time.read.now() >= F.crash) throw new Error('가짜 고장');
      return w.run(sec);
    },
  };
};
registerHooks({
  load: (url, ctx, next) => {
    const r = next(url, ctx);
    if (!url.endsWith('/engine/3-run/build.js')) return r;
    const s = String(r.source),
      to = s.replace('export const build =', 'const real =');
    if (to === s) throw new Error('build 를 못 감쌌다');
    return { ...r, source: `${to}\nimport { wrap } from ${JSON.stringify(import.meta.url)};\nexport const build = wrap(real);` };
  },
});
