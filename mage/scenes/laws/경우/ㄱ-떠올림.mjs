// ㄱ 떠올림의 경우 다섯. node scenes/laws/경우/ㄱ-떠올림.mjs [이름 …]
import { place, open, thinks, go, twin, K, B, RAW, r, G } from './함께.mjs';
import { weigh } from '../../../engine/2-mind/lore.js';
export const eat = (like, p, n = 1) => [{ act: { do: 'join', how: 'grip', what: { p, like }, n } }, { act: { do: 'gulp', what: { hand: 0, like }, n } }], hold = (sec) => [{ act: { do: 'rest' }, for: sec }];
// 독이 든 것: 겉은 from 과 같다
const bad = (to, from = '마', x = 0.003) => ({ [to]: { ...B.kinds[from], of: { ...B.kinds[from].of, 물: B.kinds[from].of.물 - x, '떫은 독': x } } });
const e = (q) => [q.sure, q.base, q.eats, q.dim];
// 빛깔만 다른 둘
const dyed = (from, to, hue) => ({ kinds: (k) => { k[to] = { ...structuredClone(K.kinds[from]), hue }; }, truth: { [to]: { ...B.kinds[from], hue } } });
export const S = {
  // 똑같다 가. 독이 든 것을 먹고 앓은 뒤, 똑같은 것과 이름만 다른 똑같은 것을 본다. 나와야 하는 것: 둘 다 앓을 줄 알고 값이 같다
  '똑같다-먹은것': () => { // 앓은 탓을 무엇에 돌렸나도 함께 적는다
    const t = twin('마', '참마'), w = place({ put: ['마', '마', '참마'].map((kind, i) => ({ kind, at: { p: [0.7, 0, i * 0.5] } })), kinds: t.kinds, truth: { ...bad('마'), ...bad('참마') }, who: { p: [0, 0, 0], body: { hunger: 50 } }, force: { 1: [eat('마', [0.7, 0, 0]), hold(10800)] } });
    const a = thinks(open(w), '마'); w.run(10900); const o = open(w);
    return { 먹기앞: e(a), 먹은뒤_같은것: e(thinks(o, '마')), 먹은뒤_이름만다른것: e(thinks(o, '참마')), 정말: G(w), 앓은탓: Object.fromEntries(Object.entries(o.know).filter(([, v]) => v.sick > 0.5).map(([k, v]) => [k, v.sick])) };
  },
  // 똑같다 나. 겪은 적 없는 하늘(찬 안개와 센 바람)에 두 시간 서 있고, 같은 하늘을 다시 본다. 나와야 하는 것: 그 하늘에서 추워진 만큼이 그대로 떠오른다
  '똑같다-하늘': () => {
    const sky = { cover: 1, wind: 9, air: { day: 4, night: 2 } }, w = place({ sky, H: 0.3, who: { p: [0, 0, 0], clad: [{ kind: '옷' }] }, force: { 1: [hold(300), hold(700), hold(7300)] } }), o0 = open(w), s0 = o0.m.sky, L0 = o0.R.sky(o0.m), b0 = o0.R.bare(o0.m, 'stand', L0).cold, g0 = G(w).cold;
    w.run(3600); const g1 = G(w).cold; w.run(3700); const o = open(w), L = o.R.sky(o.m);
    return { 하늘: s0, 닮은몫: L0, 얼마나믿나: o0.A.skySure(s0), 겪기앞_한시간에추위: b0, 정말_첫시간: g1 - g0, 정말_둘째: G(w).cold - g1, 겪은뒤: o.R.bare(o.m, 'stand', L).cold, 고친것: Object.fromEntries(Object.entries(o.know).filter(([k]) => /^p stand/.test(k)).map(([k, v]) => [k, v.cold])), 닮은하늘의_맑은낮_도바뀌었나: o.R.bare(o.m, 'stand', [[4, 1]]).cold };
  },
  // 아주 다르다. 처음 보는 열매 둘(이름만 다름)과 처음 보는 짐승. 나와야 하는 것: 닮은 몫이 0에 가깝고 모르는 폭이 끝(20)에 가깝다
  '아주다르다': () => {
    const o = open(place({ pick: ['산열매', '고양이', '들꽃'], kinds: (k) => { k.붉은알 = structuredClone(K.kinds.산열매); }, truth: { 붉은알: B.kinds.산열매 }, put: [{ kind: '산열매', at: { p: [1, 0, 0] } }, { kind: '붉은알', at: { p: [1, 0, 1] } }] })), L = o.B.things(o.m);
    return { ...Object.fromEntries(['산열매', '붉은알', '고양이', '들꽃'].map((n) => [n, e(thinks(o, n, L.find((s) => s.like === n)?.look ?? {}))])), 돌: e(thinks(o, '돌')), 재질: ['산열매', '고양이', '들꽃'].map((n) => [K.kinds[n]?.mat, K.kinds[n]?.see]) };
  },
  // 비슷하다 가. 썩어 가는 마를 열 단계로. 나와야 하는 것: 앓을 줄 아는 만큼이 조금씩 이어져 는다
  '비슷하다-썩은마': () => {
    const R = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9], w = place({ put: R.map((x, i) => ({ kind: '마', at: { p: [0.8, 0, (i - 4.5) * 0.35] }, s: { rot: x } })), who: { p: [0, 0, 0], dir: [1, 0] }, H: 0.01 }), o = open(w), L = o.B.things(o.m).filter((s) => s.like === '마').sort((a, b) => a.p[2] - b.p[2]);
    return L.map((s, i) => { const q = thinks(o, '마', s.look ?? {}); return [R[i], '모습', s.look && { hue: s.look.hue, smell: s.look.smell }, '떠올린것', q.base, '닮은몫', r(q.sure, 2), '배고픔', r(q.eats?.hunger, 3), '앓음', r(q.eats?.sick ?? 0, 3)]; });
  },
  // 비슷하다 나. 바람만 조금씩 센 하늘. 나와야 하는 것: 추위가 이어져 는다
  '비슷하다-바람': () => {
    const o = open(place({ who: { p: [0, 0, 0] } })), s = { ...o.m.sky };
    return { 하늘: s, 바람마다: [0, 1, 2, 3, 4, 5, 6, 8, 10, 14].map((wind) => { const L = o.A.skyOf({ ...s, wind }); return [wind, L.map(([i, x]) => [i, r(x, 2)]), '추위', r(o.R.bare(o.m, 'stand', L).cold), '믿는몫', r(o.A.skySure({ ...s, wind }), 2)]; }), 처음기억에_없는칸을_빼면: [0, 2, 4, 6, 8, 10].map((wind) => { const { chill, ...q } = s, L = o.A.skyOf({ ...q, wind }); return [wind, L.map(([i, x]) => [i, r(x, 2)]), r(o.R.bare(o.m, 'stand', L).cold)]; }) };
  },
  // 비슷하다 다. 흐린 데서 아는 사람. 밝기를 낮추며 얼굴을 아는 만큼. 나와야 하는 것: 아는 몫이 이어져 준다
  '비슷하다-얼굴': () => [10, 18, 19, 19.5, 20, 21, 23].map((h) => { const F = [{ name: '갑' }, { name: '을' }], w = place({ faces: F, who: [{ p: [0, 0, 0], dir: [1, 0] }, { p: [5, 0, 0], dir: [-1, 0] }], h, H: 0.02, force: { 1: [hold(400)], 2: [hold(400)] } }); const m = w.mind(1); return [h, '밝기', r(m.light, 2), '아는얼굴', Object.keys(m.folk), '마지막본사람', w.log[1].filter((v) => v.people).at(-1)?.people?.map((q) => [q.face, q.build])]; }),
  // 칸 하나만 다르다. 먹으면 앓는 붉은 열매와 멀쩡한 푸른 열매를 겪는다. 빛깔만 다른 옷 둘도 겪는다. 나와야 하는 것: 열매의 빛깔은 가르고 옷의 빛깔은 안 가른다
  '칸하나-살면서': () => {
    const A = dyed('마', '붉은마', [0.9, 0.1, 0.1]), Z = dyed('마', '푸른마', [0.1, 0.3, 0.9]);
    const w = place({ kinds: (k) => { A.kinds(k); Z.kinds(k); }, truth: { ...bad('붉은마', '마'), 푸른마: { ...B.kinds.마, hue: [0.1, 0.3, 0.9] } }, put: ['붉은마', '푸른마', '붉은마', '푸른마'].map((kind, i) => ({ kind, at: { p: [0.7, 0, i * 0.5] } })), who: { p: [0, 0, 0], body: { hunger: 60 } }, force: { 1: [eat('붉은마', [0.7, 0, 0]), hold(10800)] } });
    const a = open(w), b = [e(thinks(a, '붉은마')), e(thinks(a, '푸른마')), a.A.kin({ like: '붉은마', n: 1, look: {} }).i, a.A.kin({ like: '푸른마', n: 1, look: {} }).i]; w.run(10900); const o = open(w);
    return { 먹기앞: b, 붉은것만_먹고앓은뒤: { 붉은마: e(thinks(o, '붉은마')), 푸른마: e(thinks(o, '푸른마')) }, 정말: G(w), 빛깔의무게: Object.fromEntries(Object.entries(RAW.weigh.look).filter(([k]) => /^hue/.test(k))) };
  },
  // 같은 물음을 처음 기억의 셈(weigh)에: 겪은 것이 그러했으면 무게가 갈래마다 달라지나
  '칸하나-처음기억': () => { const L = [{ g: '열매', x: { 붉음: 1 }, y: { 앓음: 30 } }, { g: '열매', x: { 붉음: 0 }, y: { 앓음: 0, 배: 20 } }, { g: '옷', x: { 붉음: 1 }, y: { 따뜻: 10 } }, { g: '옷', x: { 붉음: 0 }, y: { 따뜻: 10 } }]; return { 열매만: weigh(L.slice(0, 2)), 옷만: weigh(L.slice(2)), 함께: weigh(L) }; },
  // 여럿을 겪었다 가. 비 오는 하늘을 한 번 겪은 아이와 백 번 겪은 노인이 똑같이 한 시간 비를 맞는다. 나와야 하는 것: 노인은 덜 흔들린다
  '여럿을겪었다-비': () => [1, 100].map((n) => { const w = place({ mut: (l) => l.body.forEach((q) => { if (q.sky !== undefined && l.skies[q.sky].sky.rain > 0.2) q.runs = n; }), sky: { rain: 12, wind: 6, air: { day: 6, night: 4 } }, who: { p: [0, 0, 0] }, force: { 1: [hold(4000)] } }), o0 = open(w), L = o0.R.sky(o0.m), k = 'p stand ' + L[0][0], a = o0.R.belief(o0.m, k).cold; w.run(4000); const o = open(w); return { 처음기억의판수: o0.A.times(k), 하늘: L, 앞에믿던추위: a, 한시간젖은뒤: o.R.belief(o.m, k).cold, 센번: o.seen[k]?.n.cold, 정말: G(w).cold }; }),
  // 여럿을 겪었다 나. 마를 한 번 먹어 본 이와 백 번 먹어 본 이. 이름만 다른 참마로도. 나와야 하는 것: 백 번 쪽이 모르는 폭이 작다
  '여럿을겪었다-마': () => [1, 100].map((n) => { const t = twin('마', '참마'), o = open(place({ kinds: t.kinds, truth: t.truth, put: [{ kind: '마', at: { p: [1, 0, 0] } }], mut: (l) => l.body.forEach((q) => { if (q.b === 0) q.runs = n; }) })); return { 판수: o.A.times('e 0'), 마_모르는폭: thinks(o, '마').dim, 참마_모르는폭: thinks(o, '참마').dim }; }),
  // 똑같다 다. 처음 보는 열매를 먹고 겪은 뒤 똑같은 것을 다시 본다(이름만 다른 것도). 나와야 하는 것: 배가 찬 만큼이 그대로 떠오르고 모르는 폭이 준다
  '똑같다-새열매': () => {
    const w = place({ pick: ['산열매'], kinds: (k) => { k.붉은알 = structuredClone(K.kinds.산열매); }, truth: { 붉은알: B.kinds.산열매 }, put: ['산열매', '산열매', '붉은알'].map((kind, i) => ({ kind, n: 1, at: { p: [0.7, 0, i * 0.5] } })), who: { p: [0, 0, 0], body: { hunger: 50, thirst: 50 } }, force: { 1: [eat('산열매', [0.7, 0, 0]), hold(9000)] } });
    const a = thinks(open(w), '산열매'), g0 = G(w); w.run(1200); const g1 = G(w); w.run(6000); const o = open(w);
    return { 먹기앞: e(a), 정말: [g0.hunger, g1.hunger, g0.thirst, g1.thirst], 삼킨것: w.did(1).filter((d) => d.do === 'gulp').map((d) => [d.act.what.like, d.n]), 먹은뒤: e(thinks(o, '산열매')), 이름만다른것: e(thinks(o, '붉은알')), 고친것: o.know[thinks(o, '산열매').key] };
  },
  // 똑같다 라. 겪은 하늘과 똑같은 하늘, 나를 때린 얼굴과 안 때린 얼굴
  '똑같다-겪은하늘': () => { const o = open(place({ who: { p: [0, 0, 0] } })); return RAW.skies.map((s, i) => [i, o.A.skyOf(s.sky), r(o.A.skySure(s.sky), 2)]); },
  // 나를 때린 이와 곁에 선 이를 때린 뒤에 다시 본다. 때린 이의 얼굴 번호만 바꿔도 같아야 한다
  '똑같다-얼굴': () => [1, 2].map((bad) => {
    const F = ['갑', '을', '병'].map((name) => ({ name, home: null })), rest = (n) => ({ act: { do: 'rest' }, for: n });
    const w = place({ faces: F, put: [{ kind: '돌', at: { p: [0.6, 0, -0.4] } }], who: [{ p: [0, 0, 0], dir: [1, 0], face: 0 }, { p: [0.6, 0, 0], dir: [-1, 0], face: bad }, { p: [0.6, 0, 1.2], dir: [-1, 0], face: 3 - bad }], H: 0.002, force: { 1: [[rest(200)]], 2: [[{ act: { do: 'join', how: 'grip', what: { p: [0.6, 0, -0.4], like: '돌' }, n: 1 } }, rest(5), { act: { do: 'force', with: { hand: 0 }, on: { p: [0, 0, 0], face: 0 }, dir: [-1, 0, 0], size: 1 }, for: 1 }, rest(200)]], 3: [[rest(200)]] } });
    w.run(100); const m = w.mind(1);
    return { 때린얼굴: bad, 다친만큼: m.self.wounds, 사이: Object.fromEntries(Object.entries(m.rel).map(([f, q]) => [f, r(q.like)])), 남은일: m.ev.filter((q) => q.f.to === 'me').map((q) => q.f.w), 앞날에_그사람곁의아픔: Object.keys(m.know).filter((k) => /사람/.test(k)) };
  }),
};
await go(S);
