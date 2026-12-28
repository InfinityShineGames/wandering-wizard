// 검토 74-1: 바람 없는 비에 땅이 물러 쓰러지는 푯대를 쓰러지기 앞에 저장해 잇는다. MAGE=<딴 판의 mage> 로 견준다. node scenes/74/pole.mjs
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname;
const { scene } = await import(M + '/engine/test/kit4.js'), { steady } = await import(M + '/engine/test/skies.js'), { copy } = await import(new URL('./same.mjs', import.meta.url));
const up = (w) => { const o = w.find('푯대'); if (!o) return '없음'; const q = w.T.at(o.k, w.own.time.read.now()).q; return Math.abs(q[0]) + Math.abs(q[2]) < 0.05 ? '섬' : '쓰러짐'; };
for (const [mat, deep, arm, wind] of [['돌', 0.2, 0.7, 1], ['돌', 0.3, 0.9, 1], ['돌', 0.2, 0.7, 5], ['나무', 0.1, 0.9, 1], ['나무', 0.06, 0.7, 1]]) {
  const kinds = { 푯대: { mat, parts: [{ rod: [[0, 0, 0], [0, 2, 0]], r: 0.06 }, { block: [arm / 2, 1.9, 0], h: [arm / 2, 0.06, 0.06] }] } }, make = (saved) => scene([{ kind: '푯대', at: { p: [0, -deep, 0] } }], { saved, more: { kinds, top: { start: 36000, sky: steady({ rain: 6, wind }) } } });
  const a = make(), S = []; let fell = null; for (let i = 1; i <= 360; i++) { a.run(60); if (up(a) !== '섬') { fell = i; break; } S.push(copy(a.save())); }
  const R = fell ? [1, 10, 30, 60].filter((d) => fell - d - 1 >= 0).map((d) => { const b = make(S[fell - d - 1]); let n = null; for (let i = 1; i <= 360 + d; i++) { b.run(60); if (up(b) !== '섬') { n = i; break; } } return `${d}분 앞에 저장 → ${n === null ? `${360 + d}분 뒤에도 서 있다` : `${n}분 뒤 쓰러짐`}`; }) : [];
  console.log(`${mat} 푯대, 박힌 깊이 ${deep}m, 가로대 ${arm}m, 바람 ${wind}: 줄곧 산 것은 ${fell ? fell + '분에 쓰러짐' : '여섯 시간 내내 섬'}. ${R.join(' · ')}`);
}
