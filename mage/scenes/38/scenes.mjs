import { area, pain, press, step } from './value.mjs';
const SIP = 34, V = 1.35, f = (x) => Math.round(x * 10) / 10;
const drink = (g, L = 1.2) => ({ ...g, thirst: Math.max(0, g.thirst - Math.min(L, g.thirst / SIP) * SIP) });
const eat = (n) => (g) => ({ ...g, hunger: Math.max(0, g.hunger - n) });
const w = (dil) => (t) => Math.exp(-t / (60 * (2 + 22 * dil))); // 부지런 0 이면 두 시간, 1 이면 하루. 문서에 식이 없어 내가 고른 꼴
const trip = (d, then) => [{ act: 'walk', min: (d * 1.25) / V / 60 }, { act: 'stand', min: 0.4, then }, { act: 'walk', min: (d * 1.25) / V / 60 }];
const M = { hunger: 10, thirst: 40, tired: 10, sleepy: 17, cold: 0 };
console.log('## A 목마른 아침 07시. 다음 잠까지 15시간. 넓이(못 견디는 만큼 × 분)');
const H = 900;
console.log('A0 몸의 값만: 100m 걷기의 값', f(area(M, trip(50, (g) => g), H).A - area(M, [], H).A), ' 손쓰며 1분 서기', f(area(M, [{ act: 'stand', min: 1 }], H).A - area(M, [], H).A));
for (const d of [3, 50, 500]) {
  const no = area(M, [], H).A, one = area(M, trip(d, drink), H).A;
  // 앞날에 내가 아무것도 안 한다고 칠 때: 긷기 = 두 번 오가고 마신다
  const haul = area(M, [...trip(d, drink), ...trip(d, (g) => g)], H).A;
  console.log(`A1 앞날의 나는 아무것도 안 함, ${d}m: 마시기 값 ${f(no - one)} 긷기 값 ${f(no - haul)} → ${one <= haul ? '마신다' : '긷는다'}`);
  for (const [n, X] of [[1, 30], [4, 30], [4, 19], [4, 45]]) {
    // 앞날의 내가 목마름 X 에서 마시러 간다고 칠 때. 긷고 나면 3m 의 물독으로. 네 식구는 저마다 가고 가까운 만큼 1
    const pol = (dd) => (g) => (g.thirst >= X ? trip(dd, drink) : null);
    const far = area(M, trip(d, drink), H, { policy: pol(d) }), near = area(M, [...Array(Math.ceil((2.5 * n) / 8)).fill(0).flatMap(() => trip(d, drink))], H, { policy: pol(3) }), other = area(M, trip(3, drink), H, { policy: pol(3) });
    console.log(`   앞날의 나는 목마름 ${X}에 감, ${n}식구: 저마다 감 ${f(far.A * n)} 긷기 ${f(near.A + other.A * (n - 1))} → ${near.A + other.A * (n - 1) < far.A * n ? '긷는다' : '안 긷는다'} (차이 ${f(far.A * n - near.A - other.A * (n - 1))})`);
  }
}
console.log('A2 얼마나 목말라야 50m 를 가나 (안 가고 15시간 버티는 것과 견줌):', [0.5, 3, 10, 19, 40].map((t) => { const g = { ...M, thirst: t }; return `${t}:${f(area(g, [], H).A - area(g, trip(50, drink), H).A)}`; }).join(' '));
console.log('A3 곧바로 다시 갈까. 마시고 10분 뒤 목마름 0.9:', f(area({ ...M, thirst: 0.9 }, [], H).A - area({ ...M, thirst: 0.9 }, trip(50, drink), H).A));
console.log('A4 부지런 0.1 / 0.9 (같은 식, 목마름 3, 50m):', [0.1, 0.9].map((k) => f(area({ ...M, thirst: 3 }, [], H, { w: w(k) }).A - area({ ...M, thirst: 3 }, trip(50, drink), H, { w: w(k) }).A)).join(' / '));
{ const g = { hunger: 10, thirst: 25, tired: 20, sleepy: 45, cold: 0 }; const slp = (p) => area(g, p, 300, { rest: 'sleep' }).A; console.log('A5 자다 깬 새벽 2시, 목마름 25, 200m 개울까지 갔다 다시 자기의 값', f(slp([]) - slp(trip(200, drink)))); }

console.log('\n## B 불씨와 밤. 지금 chill.js 의 추위 식. 추위 0에서 8시간 뒤의 추위 / 넓이');
const N = { hunger: 10, thirst: 10, tired: 30, sleepy: 60, cold: 0 };
for (const [name, act, env] of [['닫힌 방 자기', 'sleep', { air: 0 }], ['트인 데 12도 자기', 'sleep', { air: 1, T: 12 }], ['트인 데 2도 자기', 'sleep', { air: 1, T: 2 }], ['트인 데 12도 앉기', 'sit', { air: 1, T: 12 }], ['트인 데 2도 앉기', 'sit', { air: 1, T: 2 }], ['12도 센 바람 9m/s 앉기', 'sit', { air: 1, T: 12, wind: 9 }], ['다 젖어 12도 자기', 'sleep', { air: 1, T: 12, wet: 1 }]]) {
  const cold = (e) => { let g = { ...N }, A = 0; for (let i = 0; i < 480; i++) { g = step(g, act, e); A += press(g.cold); } return [f(g.cold), f(A)]; };
  console.log(`  ${name}: 불 없이 ${cold(env)}  불 곁(q=150) ${cold({ ...env, q: 150 })} → 불씨의 값 ${f(cold(env)[1] - cold({ ...env, q: 150 })[1])}`);
}
console.log('  「다음 잠까지」만 보면: 22시에 눕기 앞의 사람이 보는 앞날은 0 ~ 몇 분. 덮는 값은', 0, '- 손 두 번', f(area(N, [{ act: 'stand', min: 0.3 }], 60).A - area(N, [], 60).A));

console.log('\n## C 짚불. 집이 없어진 밤의 넓이(잠 8시간)');
{ const s = (e) => f(area(N, [], 480, { rest: 'sleep', env: e }).A); console.log(`  닫힌 방 ${s({ air: 0 })} · 집 없음 맑음 12도 ${s({ air: 1, T: 12 })} · 집 없음 비 맞음 9도 ${s({ air: 1, T: 9, wet: 1 })}`); }
{ const day = { ...M, hunger: 30 }; const has = area(day, [{ act: 'sit', min: 5, then: eat(27) }], H).A, not = area(day, [], H).A, far = area(day, [{ act: 'walk', min: 10 }, { act: 'sit', min: 5, then: eat(27) }], H).A; console.log(`  쌀자루: 그것밖에 없으면 ${f(not - has)} · 10분 거리에 다른 먹을 것을 알면 ${f(far - has)}`); }
console.log('  탁자 · 침대 · 옷 · 화관이 없어진 앞날: live.js 와 sleep.js 가 침대도 탁자도 읽지 않으므로 넓이의 차이 0');

console.log('\n## D 할 일 없는 밤 20시. 두 시간 뒤 잠. 알아볼 값 = 모르는 만큼 0.5 × 호기심 × 줄어드는 넓이');
for (const [name, g] of [['배부르고 편함', { hunger: 5, thirst: 5, tired: 10, sleepy: 45, cold: 0 }], ['조금 허기', { hunger: 25, thirst: 10, tired: 10, sleepy: 45, cold: 0 }], ['굶주림', { hunger: 70, thirst: 10, tired: 10, sleepy: 45, cold: 0 }]]) {
  const no = area(g, [], 120).A, yes = area(g, [{ act: 'stand', min: 0.5, then: eat(13) }], 120).A, cost = area(g, [{ act: 'stand', min: 0.5 }], 120).A - no, bed = area(g, [], 120, { rest: 'sleep' }).A;
  console.log(`  ${name}: 낯선 열매 줄어드는 넓이 ${f(no - yes)} → 호기심 0.9: ${f(0.45 * (no - yes) - cost)} · 0.1: ${f(0.05 * (no - yes) - cost)} · 돌로 나무 켜 보기 ${f(-cost)} · 그냥 눕기 ${f(no - bed)}`);
}
console.log('\n## E 낯선 열매를 먹을까(허기 40, 다섯 번 멀쩡 · 한 번 앓음). 앓음 = 넓이 3000 으로 침');
{ const g = { ...M, thirst: 10, hunger: 40 }, gain = area(g, [], H).A - area(g, [{ act: 'stand', min: 0.5, then: eat(13) }], H).A; console.log(`  얻는 넓이 ${f(gain)}. 문서대로(믿는 만큼은 얻는 것에만, 잃는 것은 통째) ${f((6 / 8) * gain - 3000)} · 갈래마다 확률 ${f((6 / 8) * gain - (2 / 8) * 3000)} · 앓은 적 없음(그 줄이 없음) ${f((7 / 8) * gain)}`); }
console.log('\n## F 강에 빠진 사람에게 헤엄치기. 겁 0.1 과 0.9: 5-3 에 겁의 자리가 없다 → 같은 값');
console.log('\n## G 아이 배고픔 60, 나 배고픔 60, 마 하나. 가까운 만큼 1.15(제 아이) / 0.5(이웃 아이)');
{ const g = { ...M, thirst: 10, hunger: 60 }, k = area(g, [], H).A - area(g, [{ act: 'sit', min: 2, then: eat(27) }], H).A; console.log(`  내가 먹기 ${f(k)} · 제 아이에게 ${f(1.15 * k)} · 이웃 아이에게 ${f(0.5 * k)} · 반씩 나누기 ${f((area(g, [], H).A - area(g, [{ act: 'sit', min: 2, then: eat(13.5) }], H).A) * 2.15)}`); }
const T0 = performance.now(); for (let i = 0; i < 200; i++) area(M, [], H); console.log('\n넓이 하나 세는 데(15시간, 1분씩)', f((performance.now() - T0) / 200 * 1000), 'µs');
