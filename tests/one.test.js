// 규약(PLAN.md 맨 위): 규칙은 모든 마을에서 하나다. 마을끼리 다른 것은 땅 · 날씨 · 재료 · 사람뿐이다.
// 한 마을에서만 켜지는 규칙은 아래 「빚」에 적은 것만 봐준다. 빚은 줄기만 한다: 갚으면 여기서도 지운다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const dir = new URL('../sky/', import.meta.url), LANDS = fs.readdirSync(new URL('lands/', dir)).filter((f) => f.endsWith('_ground.js')).map((f) => f.slice(0, -10));
const code = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => [f, fs.readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, '')]);
const 빚 = {
  스위치: { free: 0 }, // 짓기가 한 벌이다
  물살없음: ['river'], // 강이 있는데 물살이 없다. 폭과 깊이를 주면 지운다
};
test('짓기와 물의 자료는 마을마다 같은 칸을 가진다: 한 마을에만 있는 칸은 규칙을 가르는 스위치다', async () => {
  const D = await Promise.all(LANDS.map((l) => import(new URL(`lands/${l}.js`, dir))));
  for (const part of ['JOIN', 'WATER']) { const all = new Set(D.flatMap((d) => Object.keys(d[part] ?? {}))); assert.ok(D.every((d) => d[part]), part + ' 이 없는 마을이 있다');
    for (const k of all) if (!(k in 빚.스위치)) assert.ok(D.every((d) => k in d[part]), `${part}.${k} 가 ${LANDS.filter((_, i) => !(k in D[i][part]))} 에 없다`); }
});
test('알고 있는 스위치를 엔진이 더 묻지 않는다', () => {
  for (const k in 빚.스위치) { const n = code.reduce((s, [, t]) => s + (t.match(new RegExp(`JOIN\\??\\.${k}\\b`, 'g')) ?? []).length, 0); assert.equal(n, 빚.스위치[k], `${k} 를 묻는 곳 ${n}. 늘었으면 되돌리고, 줄었으면 이 수를 고친다`); }
});
test('사람과 물건의 규칙은 어느 마을인지 묻지 않는다', () => {
  const PIC = new Set(['land.js', 'scenes.js', 'ui.js']); // 자료를 고르고, 장면 책과 그림을 고르는 곳
  for (const [f, t] of code) if (!PIC.has(f)) assert.ok(!/\bLAND\b|globalThis\.LAND/.test(t), f + ' 이 마을 이름을 묻는다');
});
test('강이나 개울이 있는 마을은 물살을 가진다', async () => {
  for (const l of LANDS) { const G = await import(new URL(`lands/${l}_ground.js`, dir)), wet = 'WIDE' in G || 'STREAM' in G; if (wet) assert.equal(!G.STREAM, 빚.물살없음.includes(l), l); }
});
// 판단과 사건이 「무슨 일이라고 부르나」를 묻는 곳. 몸이 하는 여섯 가지(a)와 어조(tone)는 낱말의 조각이라 세지 않는다. 줄기만 한다(감사 뒤 103에서 시작)
test('일과 상태의 이름을 묻는 곳이 늘지 않는다', () => {
  const PIC = new Set(['book.js', 'labels.js', 'scenes.js', 'ui.js', 'tryui.js', 'thingsui.js', 'voice.js', 'span_words.js']), n = code.reduce((s, [f, t]) => s + (PIC.has(f) ? 0 : (t.match(/\.(?:s|how|use|why) === '/g) ?? []).length), 0), 빚2 = 90;
  assert.equal(n, 빚2, `이름을 묻는 곳 ${n}. 늘었으면 법칙으로 바꾸고, 줄었으면 이 수를 고친다`);
});
test('한 묶음 안에 같은 이름이 둘 있어 앞의 것이 지워지는 일이 없다', () => { for (const [f, t] of code) { const S = new Set(); for (const m of t.matchAll(/^  (?:async )?([A-Za-z0-9_]+)\([^)]*\) \{/gm)) { if (['if', 'for', 'while', 'switch'].includes(m[1])) continue; assert.ok(!S.has(m[1]), f + ' ' + m[1]); S.add(m[1]); } } });
