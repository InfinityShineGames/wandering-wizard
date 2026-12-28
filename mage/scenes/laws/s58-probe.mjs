// 154 의 셈을 들여다본다. /tmp/s58/probe 에서 돌린다. 첫 판단 하나만 읽는다
import { yard, RAW } from '../45/kit.mjs';
import { calm as still } from '../../engine/0-kernel/air.js';
import { steady } from '../../engine/test/skies.js';
/* 첫 초에는 하늘의 법칙이 아직 안 돌았다. 그 하늘을 미리 놓는다 */ const veil = (sky) => (w) => sky && w.own.sky.do.turn(still(steady(sky)));
const r = (x, n = 1) => Math.round(x * 10 ** n) / 10 ** n;
const twig = Array.from({ length: 1 }, (_, i) => ({ kind: '나뭇가지', at: { p: [1.5 + i * 0.3, 0, -1.5] } }));
const light = (w) => { const k = w.T.all().find((q) => q.kind === '나뭇가지').k; w.own.fire.do.light({ k, t: w.own.time.read.now() }); };
const calm = { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 };
export const look = (o, stays = [120], f) => {
  const out = [];
  let done = 0;
  globalThis.PROBE = (m, X) => {
    if (done++) return;
    for (const s of stays) {
      globalThis.STAY = s;
      out.push([s, f(m, X)]);
    }
    globalThis.STAY = undefined;
  };
  yard({ n: 1, food: ['익은 마'], H: 5 / 3600, ...o, init: (w) => (veil(o.sky)(w), o.init?.(w)) });
  return out;
};
/* 선 채로 n 분을 견디는 동안의 토막마다: 가운데 때(분)와 한 시간에 추워지는 만큼 */ const cold = (m, { lasting, p, R0 }, n = 720) => { let a = 0; return lasting(p, 'stand', R0, 0, n).map(([e, k]) => ((a += k), [a - k / 2, r(60 * (e.cold ?? 0)), r(60 * (e.wet ?? 0), 2)])); };
export const S = {
  /* 여러 하늘에서 선 몸의 추위 · 젖음 */ 여러하늘: () => look({ h: 12 }, [120], (m, X) => Object.entries({ 맑음: [0, 4, 0, 1, 0, 0.99], 바람: [0, 9, 0, 1, 0, 0.99], 옅은안개: [0, 4, 0.02, 1, 0, 0.99], 이슬비: [0.5, 4, 0, 0, 1, 0.7], 비: [1, 4, 0, 0, 1, 0.7], 센비: [3, 4, 0, 0, 1, 0.7], 저녁: [0, 4, 0, 0, 0, 0.5], 밤: [0, 3, 0, 0, 0, 0.05] }).map(([n, [rain, wind, fog, sun, wets, light]]) => { const L = X.A.skyOf({ rain, wind, fog, sun, wets, warm: 0, light }), b = X.bare(m, 'stand', L); return [n, L[0][0], r(L[0][1], 2), r(b.cold ?? 0), r(b.wet ?? 0, 2)]; })),
  /* 추운 밤에 맨몸으로 여덟 시간: 앓을 만큼까지 넣어 견디는 값 */ 밤새: () => look({ h: 22, who: { body: { ...calm, cold: 10 } } }, [120], (m, X) => ['stand', 'sit', 'lie'].map((q) => { const e = Object.fromEntries(Object.entries(X.bare(m, q, X.sky(m))).map(([g, v]) => [g, v / 60])); return [q, '앓음/시간', r(60 * (e.sick ?? 0), 2), '견디기', r(X.cost(X.lasting(X.p, q, e, 0, 480)), 0)]; })),
  /* 겪은 하늘에 없던 안개. 한낮의 맑은 하늘에 안개만 더한다 */ 안개: () => look({ h: 12 }, [120], (m, X) => [0, 0.02, 0.04, 0.1, 0.3, 1].map((fog) => { const L = X.A.skyOf({ rain: 0, wind: 4, fog, sun: 1, wets: 0, warm: 0, light: 0.99 }); return [fog, L.slice(0, 3).map(([i, w]) => [i, r(w, 2)]), '선몸 추위', r(X.bare(m, 'stand', L).cold ?? 0)]; })),
  /* 몸은 하늘을 섞는데 물건은 가장 닮은 하늘 하나로 센다: 불붙은 나뭇가지(17째)의 남은 분 */ 불의앞날: () => look({ h: 12 }, [120], (m, X) => [0, 0.2, 0.4, 0.5, 0.6, 0.8, 1].map((k) => { const L = X.A.skyOf({ rain: 1.125 * k, wind: 4, fog: 0, sun: 1 - k, wets: k > 0 ? 1 : 0, warm: 0, light: 0.99 - 0.29 * k }); return [k, L[0][0], r(L[0][1], 2), '불 남은 분', X.A.ends(17, L[0][0]) === Infinity ? '끝없음' : r(X.A.ends(17, L[0][0]), 0), '몸 추위', r(X.bare(m, 'stand', L).cold ?? 0)]; })),
  /* 누우면 · 앉으면 · 서면 낫는 줄로 아나(한 시간에) */ 낫기: () => look({ h: 12 }, [120], (m, X) => ['stand', 'sit', 'lie'].map((p) => [p, X.A.skies.map((_, i) => [r(X.A.bare(p, i).sick ?? 0, 2), r(X.A.bare(p, i).hurt ?? 0, 2)])])),
  /* 때마다 앞날의 추위. 1e9 는 지금 하늘이 끝까지 이어진다고 보는 것 */ ...Object.fromEntries([[17, null], [17.5, null], [5, null], [11, null], [11, '비'], [22, null], [22, '비']].map(([h, sky]) => [`앞날${h}${sky ?? ''}`, () => look({ h, sky, who: { body: { ...calm, cold: 10 } } }, [120, 30, 600, 1e9], (m, X) => ({ 하늘: X.sky(m).slice(0, 4).map(([i, w]) => [i, r(w, 2)]), 한시간에추워짐: cold(m, X), 여섯시간견디기: r(X.cost(X.lasting(X.p, 'stand', X.R0, 0, 360)), 0) }))])),
  /* 90분 찾아 나서기를 섞은 셈과 안 섞은 셈으로 */ ...Object.fromEntries([16, 17, 18, 5, 11].map((h) => [`찾기${h}`, () => look({ h, who: { body: { ...calm, cold: 10 } } }, [120], (m, X) => { const n = X.search(m, 'hunger'); return { 분: n, 지금셈: r(X.gain([[X.R0, n]], null, 0), 1), 섞은셈: r(X.gain(X.lasting(X.p, 'stand', X.R0, 0, n), null, 0), 1), 여덟시간안섞음: r(X.gain([[X.R0, 480]], null, 0), 0) }; })])),
};
if (process.argv[1]?.endsWith('s58-probe.mjs')) for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(S)) { const t = Date.now(); console.log(n, JSON.stringify(S[n]()), Math.round((Date.now() - t) / 100) / 10 + '초'); }
