import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim } from '../sim.js'; import { SCENES } from '../scenes.js';
const line = (when, ...acts) => ({ when, acts }); const S = (core, ...lines) => ({ core, lines });
const run = (sim, sec) => { const ev = []; for (let i = 0; i < sec * 60; i++) { sim.step(1 / 60); ev.push(...sim.take()); } return ev; };
const hpsum = (s) => s.foes.map((w) => Math.round(w.hp));
const at = (s, i) => [s.foes[i].x, s.foes[i].z];

test('장면 1: 불타는 상자 위로 쏜 얼음구가 녹아 물로 떨어지고, 전하 한 발에 늑대 둘이 쓰러진다', () => {
  const s = new Sim(SCENES.borrow); s.cast(S('ice'), -1.1, -3.3); const ev = run(s, 0.95);
  assert.ok(ev.some((e) => e.type === 'note' && e.text === '불꽃에 녹음'), '세계가 마법을 녹인다');
  assert.ok(s.foes.every((w) => w.W > 0.7), '둘 다 젖는다 ' + s.foes.map((w) => w.W));
  const p = s.bodies.find((b) => b.kind === 'spell'); assert.equal(p.state, 'liquid');
  s.cast(S('spark'), ...at(s, 0)); run(s, 2.5); console.log('  불을 빌린 연쇄', hpsum(s), '체력', s.player.hp); assert.deepEqual(hpsum(s), [0, 0]);
});
test('불을 비켜 쏘면 녹지 않는다', () => { const s = new Sim(SCENES.borrow); s.player.x = 4; s.cast(S('ice'), 0.6, -3.6); const ev = run(s, 1); assert.ok(!ev.some((e) => e.text?.includes('녹음'))); });
test('같은 자리에서 전하만 세 번은 연쇄보다 약하다', () => {
  const s = new Sim(SCENES.borrow); s.foes.forEach((w) => (w.alert = false)); s.player.x = -3; for (let i = 0; i < 3; i++) { s.cast(S('spark'), ...at(s, 0)); run(s, 0.8); }
  const left = s.foes.reduce((n, w) => n + w.hp, 0); console.log('  전하 세 번', hpsum(s)); assert.ok(left > 90);
});
test('장면 3: 부딪히면 열 · 녹으면 전기를 적은 얼음구 한 발로 둘을 쓰러뜨린다', () => {
  const s = new Sim(SCENES.self); s.cast(S('ice', line('hit', 'heat'), line('melt', 'volt')), ...at(s, 0)); const ev = run(s, 3);
  assert.ok(ev.some((e) => e.text === '스스로 녹음')); console.log('  한 발', hpsum(s), s.lastTrace.lines.map((t) => t?.toFixed(2))); assert.deepEqual(hpsum(s), [0, 0]);
});
test('열만 적거나 전기만 적으면 한 발로 끝나지 않는다', () => { for (const l of [line('hit', 'heat'), line('hit', 'volt')]) { const s = new Sim(SCENES.self); s.cast(S('ice', l), ...at(s, 0)); run(s, 2); console.log('  ', l.acts, hpsum(s)); assert.ok(s.foes.some((w) => w.hp > 0)); } });
test('적어 두지 않은 연쇄: 날아가는 물덩이가 전하를 맞으면 전기를 띤다', () => {
  const s = new Sim(SCENES.self); s.cast(S('ice', line('cast', 'heat')), ...at(s, 0)); run(s, 0.16); const b = s.bodies.find((o) => o.flying); assert.equal(b.state, 'liquid');
  s.cast(S('spark'), b.x + b.vx * 0.06, b.z + b.vz * 0.06, b.y); const ev = run(s, 2); assert.ok(ev.some((e) => e.text === '전기를 띰'), '띠어야 한다');
});
test('열을 두 번 받으면 끓어 김이 되고, 식으면 다시 물이 된다', () => { const s = new Sim(SCENES.self); s.cast(S('ice', line('hit', 'heat', 'heat')), ...at(s, 0)); const ev = run(s, 14); const st = ev.filter((e) => e.type === 'state').map((e) => e.to); console.log('  ', st); assert.ok(st.includes('steam')); assert.equal(st.at(-1), 'liquid'); });
test('마구 짠 마법도 값이 깨지지 않는다', () => {
  let r = 7; const R = (n) => (r = (r * 48271) % 2147483647) % n; const A = ['heat', 'cold', 'volt', 'burst', 'split', 'seek', 'avoid'], W = ['cast', 'dist', 'time', 'hit', 'melt', 'freeze', 'charge', 'boil', 'sWet', 'sHot', 'sCold', 'sVolt'], C = ['ice', 'spark', 'ember'];
  let max = 0; for (let k = 0; k < 500; k++) { const s = new Sim(SCENES.free); s.player.mana = 999; const sp = S(C[R(3)], ...Array.from({ length: 1 + R(4) }, () => ({ when: W[R(12)], n: 1 + R(4), acts: Array.from({ length: 1 + R(3) }, () => A[R(7)]) }))); s.cast(sp, R(12) - 6, -R(6)); run(s, 5); max = Math.max(max, s.bodies.length); for (const b of s.bodies) for (const f of ['x', 'z', 'y', 'T', 'Q', 'W', 'r']) assert.ok(Number.isFinite(b[f]), f + JSON.stringify(sp)); } console.log('  물체 최대', max);
});

const mixed = (warm = 0) => { const s = new Sim(SCENES.mixed); run(s, warm); return s; }; const folk = (s) => s.folk[0];
test('장면 4: 첫 slice의 한 발은 마을 사람까지 감전시킨다', () => { for (const w of [0, 0.7, 1.6]) { const s = mixed(w); s.cast(S('ice', line('hit', 'heat'), line('melt', 'volt')), ...at(s, 0)); run(s, 2.5); console.log('  옛 한 발', hpsum(s), '사람', Math.round(folk(s).hp), '악명', Math.round(s.infamy)); assert.ok(s.infamy > 20); } });
test('장면 4: 젖은 것을 쫓는 전하는 한 발로 늑대만 쓰러뜨린다', () => { let ok = 0, n = 0; for (const w of [0, 0.4, 0.8, 1.2, 1.6, 2, 2.4]) { const s = mixed(w); s.cast(S('spark', line('cast', 'volt', 'split'), line('sWet', 'seek')), folk(s).x, folk(s).z - 2.5); run(s, 2.2); n++; if (s.foes.every((f) => f.hp <= 0) && s.infamy < 1) ok++; console.log('  쫓는 전하', hpsum(s), '사람', Math.round(folk(s).hp), '악명', Math.round(s.infamy)); } assert.ok(ok >= n - 2, ok + '/' + n); });
test('장면 4: 따뜻한 것을 쫓으면 마른 마을 사람에게 간다', () => { const s = mixed(0.4); s.cast(S('spark', line('sHot', 'seek')), ...at(s, 0)); run(s, 1.5); console.log('  따뜻한 것', hpsum(s), '악명', Math.round(s.infamy)); assert.ok(s.infamy > 5); });
test('장면 4: 그냥 두면 마을 사람이 버티지 못한다', () => { const s = mixed(0); s.player.x = 12; s.player.z = 9; let t = 0; while (folk(s)?.hp > 0 && t < 30) { run(s, 0.5); t += 0.5; } console.log('  버틴 시간', t); assert.ok(t > 5 && t < 16); });
