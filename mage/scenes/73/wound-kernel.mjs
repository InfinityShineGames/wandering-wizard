// 검토 73 H: 안 아무는 상처가 잠을 얼마나 뺏나. 셈만 본다. node scenes/73/wound-kernel.mjs [H 의 mage]
const E = (process.argv[2] ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, '')) + '/engine/0-kernel/';
const { drift, dozes, wakes, clock } = await import(E + 'sleep.js'), { stirs } = await import(E + 'press.js');
// 밤 22시부터 아침 7시까지 어두운 데 눕고, 낮에는 볕 아래 서 있다. 스무 날. 뒤의 열 날에서 하룻밤에 잔 시간 · 깬 번
const live = (stir) => { let s = 40, a = 0, slept = 0, woke = 0, day = 0; for (let m = 0; m < 20 * 1440; m++) { const h = (m / 60) % 24, night = h >= 22 || h < 7, c = clock(1, h), late = m >= 10 * 1440; if (a) { if (wakes(s, c, stir)) (a = 0), late && woke++; } else if (dozes(s, c, stir, night ? 0 : 1, night ? 0.1 : 0.94)) a = 1; s += drift(s, a, 30); if (late && a) (slept += 1 / 600), !night && (day += 1 / 600); } return `하루에 잔 ${slept.toFixed(1)}시간(낮 ${day.toFixed(1)}) 깬 번 ${(woke / 10).toFixed(1)}`; };
for (const [n, g, w] of [['성한 이', {}, {}], ['팔 50', {}, { arm: 50 }], ['팔 80', {}, { arm: 80 }], ['팔 100', {}, { arm: 100 }], ['팔 100 · 다리 100', {}, { arm: 100, leg: 100 }], ['팔 100 에 R 의 아픔 100 을 더하면', { pain: 100 }, { arm: 100 }], ['목마름 60', { thirst: 60 }, {}]]) console.log(n, '깨우는 힘', stirs(g, w), live(stirs(g, w)));
// 자는 이가 끝까지 아프면(100) 어느 졸음까지 깨나
for (const [n, e] of [['끝까지 아픔', stirs({ pain: 100 }, {})], ['끝까지 아프고 팔이 다 상함', stirs({ pain: 100 }, { arm: 100 })]]) { let t = 0; for (let x = 0; x <= 100; x += 0.5) if (wakes(x, 0, e)) t = x; console.log(n, `졸음 ${t} 까지만 깬다`); }
let s = 17; for (let m = 1; m <= 48 * 60; m++) { s += drift(s, 0, 30); if ([960, 1440, 2880].includes(m)) console.log(`${m / 60}시간 깨어 있은 졸음 ${s.toFixed(1)}`); }
