// 감사 60. 카드 186: 공기 한 덩이의 식만 돌린다(0-kernel/air.js). 물건도 땅도 없다
//   node scenes/laws/s60-sky.mjs <장면> …   장면이 없으면 모두. ENG 로 엔진 사본을 고른다
const ENG = process.env.ENG ?? new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const { calm, column, coverOf, dewOf, fogOf, heatOf, pass, windOf } = await import(ENG + '/engine/0-kernel/air.js');
const { darkAt } = await import(ENG + '/engine/0-kernel/day.js');
const { chance } = await import(ENG + '/engine/0-kernel/rand.js');
const { dries, vapor, GLOW, SHEDS } = await import(ENG + '/engine/0-kernel/dry.js');
const { load } = await import(ENG + '/engine/0-land/load.js');
const r = (x, n = 3) => (typeof x === 'number' ? +x.toPrecision(n) : x),
  show = (...x) => console.log(...x.map((v) => (typeof v === 'string' ? v : JSON.stringify(v, (k, q) => (typeof q === 'number' ? r(q, 4) : q)))));
const A0 = load('sky').truth.sky,
  water = (S) => S.V + S.low + S.cloud + S.mist,
  DAY = 86400;
// 날씨 법칙(2-law/weather.js)과 같은 차례로 부른다. dt 초. rises 하루에 오르는 mm, 'pan' 이면 젖은 땅이 마르는 식으로
const roll = (A, days, { dt = 1800, seed = 1, rises = 3, tilt = [0, 0], each } = {}) => {
  let S = calm(A);
  const L = [];
  let up = 0;
  for (let t = dt; t < days * DAY; t += dt) {
    const high = 1 - darkAt((t % DAY) / 3600),
      T = heatOf(S, A.air, high),
      wet = rises === 'pan' ? Math.max(0, dries({ air: T, has: vapor(T, dewOf(S, T)), wind: windOf(S).v / 2, glow: GLOW * high * (1 - coverOf(S)) * (1 - fogOf(S)) - SHEDS * (1 - coverOf(S)) })) * (dt / DAY) : (rises * dt) / DAY;
    up += wet;
    const dice = (w) => (chance(seed, t, '하늘', w, 0) + chance(seed, t, '하늘', w, 1) + chance(seed, t, '하늘', w, 2) - 1.5) * 2;
    S = pass(S, A, { T, high, up: wet, tilt }, dt / 3600, dice);
    L.push({ t, S, T, wet });
    each?.(S, t);
  }
  const n = L.length,
    m = (f) => L.reduce((s, o) => s + f(o), 0) / n;
  return { L, month: m((o) => o.S.rain) * 24 * 30.4, often: m((o) => (o.S.rain > 0 ? 1 : 0)), wind: m((o) => windOf(o.S).v), cover: m((o) => coverOf(o.S)), dew: m((o) => dewOf(o.S, o.T)), fog: m((o) => (fogOf(o.S) > 0.5 ? 1 : 0)), up: (up / days) * 30.4, S: L.at(-1).S, most: L.reduce((s, o) => Math.max(s, o.S.rain), 0) };
};
const brief = (o) => ({ '한달 비mm': o.month, '비 오는 때': o.often, 바람: o.wind, 구름: o.cover, 이슬점: o.dew, '안개 낀 때': o.fog, '가장 센 비mm/h': o.most }),
  still = (x = {}) => ({ ...A0, steep: { mean: [0, 0], spread: 0 }, damp: { mean: 10, spread: 0 }, lumps: 0, ...x }),
  go = (S, A, o, n = 1, h = 0.5) => { for (let i = 0; i < n; i++) S = pass(S, A, { T: 17, high: 0, ...o }, h, () => 0); return S; };
const D = {
  // 1. 안 적힌 것
  '기울기는 같고 기압만': () => { for (const p of [40, 0, -10, -20, -40, -80]) show('기압', p, '기울기 1hPa/100km', '바람 m/s', windOf({ g: [1, 0], p }).v); },
  간격: () => { for (const dt of [300, 900, 1800, 3600, 7200]) { const q = [1, 2, 3].map((seed) => roll(A0, 600, { dt, seed })); show('간격', dt / 60 + '분', '한달 비', q.map((o) => r(o.month)), '비 오는 때', q.map((o) => r(o.often)), '가장 센', q.map((o) => r(o.most))); } },
  // 2. 적힌 것
  '마른 양': () => { for (const rises of [0, 0.3, 3, 10, 30]) show('하루에 오르는 mm', rises, brief(roll(A0, 600, { rises }))); },
  '바깥 물기': () => { for (const mean of [-10, 0, 5, 9.1, 15, 20, 25]) show('바깥 이슬점', mean, brief(roll({ ...A0, damp: { ...A0.damp, mean } }, 600))); },
  기압: () => { for (const p of [200, 50, 15, 0, -5, -15, -50, -200]) { const A = still({ press: p, damp: { mean: 9.1, spread: 0 }, steep: { mean: [0.3, 0], spread: 0 } }); let S = calm(A), rain = 0; for (let i = 0; i < 96; i++) (S = go(S, A, {})), (rain += S.rain / 2); show('기압', p, '이틀 비mm', rain, '구름mm', S.cloud, '김mm', S.V + S.low); }
    for (const p of [0, 20, 80]) { const A = still({ press: p }); let S = { ...calm(A), cloud: 1.2, p }; S = go(S, A, {}, 6); show('구름 1.2mm가 낀 하늘에서 세 시간 뒤. 기압', p, '구름', S.cloud); } },
  비탈: () => { const A = { ...A0, steep: { mean: A0.steep.mean.map((v) => v * 2), spread: 0.15 } }, { dir } = windOf({ p: 0, g: A.steep.mean }); for (const k of [-2, -0.2, -0.02, 0, 0.02, 0.05, 0.2, 2]) show('바람 쪽 기울기', k, brief(roll(A, 400, { tilt: dir.map((v) => v * k) }))); },
  볕: () => { for (const high of [0, 0.1, 0.5, 1]) { const A = still({ damp: { mean: 11, spread: 0 } }); let S = { ...calm(A), lump: 1.5 }, m = 0; for (let i = 0; i < 6; i++) { const w = water(S); S = { ...go(S, A, { T: 20, high }), lump: 1.5 }; m += S.rain / 2; } show('볕', high, '세 시간 비', m, '구름', S.cloud); }
    for (const lump of [0, 0.15, 0.5, 1, 1.5, 3, 15]) { const A = still({ damp: { mean: 11, spread: 0 } }); let S = { ...calm(A), lump }, m = 0; for (let i = 0; i < 6; i++) { S = { ...go(S, A, { T: 20, high: 1 }), lump }; m += S.rain / 2; } show('덩이', lump, '세 시간 비', m, '구름', S.cloud); } },
  '구름 문턱': () => { for (const cloud of [0.13, 0.6, 1.2, 1.3, 1.36, 1.4, 1.5, 2, 4, 13]) { const A = still({ damp: { mean: 16.9, spread: 0 } }), S = go({ ...calm(A), cloud }, A, {}); show('구름mm', cloud, '반 시간 뒤 비mm/h', S.rain, '남은 구름', S.cloud); } },
  '바람에 갈림': () => { for (const g of [0, 0.3, 1.5, 9]) { const A = still({ steep: { mean: [g, 0], spread: 0 }, damp: { mean: -15, spread: 0 } }), S0 = { ...calm(A), ...{ V: column(16.9), low: 4.3, cloud: 1.2, mist: 0.1 } }, S = go(S0, A, {}, 1), S6 = go(S0, A, {}, 6); show('바람 m/s', windOf(S).v, '메마른 바깥 공기가 갈아든 반 시간 뒤: 김', S.V + S.low, '구름', S.cloud, '세 시간 뒤: 김', S6.V + S6.low, '구름', S6.cloud, '안개', S6.mist); } },
  '젖은 바깥에 갈림': () => { for (const g of [0, 0.3, 1.5, 9]) { const A = still({ steep: { mean: [g, 0], spread: 0 }, damp: { mean: 16.9, spread: 0 } }), S0 = { ...calm(A), cloud: 1.2 }, S = go(S0, A, {}, 48); show('바람 m/s', windOf(S).v, '하루 뒤 구름', S.cloud, '김', S.V + S.low); } },
  '비탈 자세히': () => { for (const [n, A] of [['시험의 하늘(이슬점 11, 바람 6.6)', { ...A0, damp: { mean: 11, spread: 2.5 }, steep: { mean: A0.steep.mean.map((v) => v * 2), spread: 0.15 } }], ['하늘섬의 하늘 그대로', A0], ['서울 7월', { ...A0, air: { day: 28.8, night: 22.3 }, damp: { mean: 20.5, spread: 2.5 } }]]) { const { dir } = windOf({ p: 0, g: A0.steep.mean }); for (const k of [-0.2, -0.05, 0, 0.01, 0.02, 0.05, 0.1, 0.2]) { const Q = [1, 2, 3, 4].map((seed) => roll(A, 600, { seed, tilt: dir.map((v) => v * k) })); show(n, '바람 쪽 기울기', k, '한달 비', Q.map((o) => r(o.month)), '가운데', Q.reduce((s, o) => s + o.month, 0) / 4, '구름', Q[0].cover); } } },
  '기압 자세히': () => { for (const press of [30, 0, -3, -6, -10, -15, -30]) { const Q = [1, 2, 3, 4].map((seed) => roll({ ...A0, press }, 600, { seed })); show('여느 기압', press, '한달 비', Q.map((o) => r(o.month)), '가운데', Q.reduce((s, o) => s + o.month, 0) / 4, '구름', Q[0].cover, '바람', Q[0].wind); } },
  '볕 없이': () => { for (const k of [0, 0.02, 0.05, 0.2]) { let m = 0; const A = still({ steep: { mean: [1.36, 0], spread: 0 }, damp: { mean: 11, spread: 0 } }), { dir } = windOf({ p: 0, g: [1, 0] }); let S = calm(A); S = go(S, A, { T: 14, high: 0, tilt: dir.map((v) => v * k) }, 96); show('볕도 덩이도 없는 밤. 기울기', k, '비mm/h', S.rain, '구름', S.cloud); } },
  우연: () => { for (const [n, x] of [['그대로', {}], ['덩이의 우연만 뺌', { lumps: 0 }], ['기압의 우연만 뺌', { steep: { ...A0.steep, spread: 0 } }], ['물기의 우연만 뺌', { damp: { ...A0.damp, spread: 0 } }], ['덩이가 두 배', { lumps: 2 }]]) { const Q = [1, 2, 3].map((seed) => roll({ ...A0, ...x }, 600, { seed })); show(n, '한달 비', Q.map((o) => r(o.month)), '비 오는 때', Q[0].often); } },
  // 3. 비교의 경우
  식음: () => { for (const [T0, T1] of [[20, 20], [20, 15], [20, 10], [20, 0], [30, 5]]) { const A = { ...still({ damp: { mean: T0, spread: 0 } }), wide: 1e12 }; let S = calm(A); const full = column(T1) * (1 + 0.12); const L = [1, 6, 24, 96].map((h) => { let s = S; s = go(s, A, { T: T1 }, h * 2); return [h + '시간', '김', r(s.V + s.low), '구름', r(s.cloud), '안개', r(s.mist), '비', r(s.rain)]; }); show(`이슬점 ${T0}도로 가득 찬 공기를 ${T1}도로(솟지 않고 바람도 없음). 다 지닐 수 있는 김`, full, L); } },
  갇힘: () => { for (const rises of [1, 3, 6]) show('바깥과 안 섞임. 하루에 오르는 mm', rises, brief(roll({ ...A0, wide: 1e12 }, 1500, { rises })), '한 달에 오른 것', rises * 30.4); },
  // 4. 든 양과 나간 양
  셈: () => { let bad = 0, was = null, A = A0, up = 0; roll(A0, 400, { each: (S) => { if (was) bad = Math.max(bad, Math.abs(water(S) - water(was) - 3 / 48 - S.came + S.rain / 2)); was = S; } }); show('400날 동안 가장 크게 어긋난 물 mm', bad); const S = go({ ...calm(still()), low: 0.5 }, still(), { up: -2 }); show('땅이 2mm를 빨아들였는데 땅 가까운 켜에 0.5mm뿐일 때: 줄어든 김', calm(still()).V + 0.5 - S.V - S.low, '(2 이어야 한다)'); },
  // 6. 딴 고을. 낮 · 밤 기온, 이슬점(평년)
  고을: () => { const P = { '서울 5월(진짜 103.6)': [23.6, 13.5, 10.3, 3], '서울 7월(진짜 414.4)': [29, 22.3, 20.7, 3.5], '서울 1월(진짜 16.8)': [2.1, -5.5, -9.5, 0.8], '카이로 7월(진짜 0)': [35, 23.8, 17.5, 0.2], '런던 11월(진짜 66.6)': [11.5, 5.3, 6, 0.6], '싱가포르 7월': [31.4, 25.4, 24.2, 4] };
    for (const [n, [day, night, q, rises]] of Object.entries(P)) { const Q = [1, 2, 3].map((seed) => roll({ ...A0, air: { day, night }, damp: { mean: q - 0, spread: 2.5 } }, 900, { rises, seed })); show(n, '한달 비', Q.map((o) => r(o.month)), brief(Q[0])); } },
  '하루 가운데': () => { const { L } = roll(A0, 1500), H = Array(8).fill(0); for (const o of L) H[Math.floor((o.t % DAY) / 10800)] += (o.S.rain / 2 / 1500) * 30.4; show('세 시간마다의 비(한 달 mm)', H.map((v) => r(v))); },
};
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(D)) { show('\n== ' + n); D[n](); }
