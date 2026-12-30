// 표시가 닿는 데를 세는 자(reach.mjs)를 일부러 속여 본다: node --test tools/reach.test.mjs
// 모으고 옮기고 이름을 바꿔도 수가 안 줄어야 하고, 정말 지우거나 물성으로 바꾸면 줄어야 한다
import test from 'node:test';
import assert from 'node:assert/strict';
import { split } from './count.mjs';
import { sources } from './big.mjs';
const T1 = 'engine/1-world/1-own/things.js',
  /* 물건의 소유자. more 는 거기 더하는 함수 */ own = (more = '') => `export const make = () => ({ of: (k) => k, still: (k) => k > 0, stiff: (k) => k * 2,${more}\n });\n`,
  law = (rows, top = '') => `${top}export const make = ({ things, bodies }) => {\n${rows.join('\n')}\n};\n`,
  of = (S, g = '표시', ok) => split(new Map(Object.entries(S)), ok)[g].length,
  two = (things, rows, top) => ({ [T1]: own(things), 'engine/2-law/a.js': law(rows, top), 'engine/1-world/2-from/b.js': law(rows, top) }),
  IF = (c) => [`  const one = (o) => { if (${c}) return o.k + 1; go(o); };`, `  const two = (o) => { while (${c}) go(o); };`],
  HAND = 'o.at.hung === undefined && o.at.twig === undefined',
  WAS = of(two('', IF(HAND)));
test('네 군데의 조건은 네 줄이다', () => assert.equal(WAS, 4));
test('함수 하나로 모아도 그대로다. 이름을 무엇으로 짓든, 두 번 세 번 거치든 같다', () => {
  const body = 'at.hung === undefined && things.of(k).at.twig === undefined';
  assert.equal(of(two(`\n lies: (k) => things.of(k).${body},`, IF('things.lies(o.k)'))), WAS);
  assert.equal(of(two(`\n zq9: (k) => {\n  const o = things.of(k);\n  return !!o && ${HAND};\n },`, IF('things.zq9(o.k)'))), WAS);
  assert.equal(of(two(`\n lies: (k) => things.of(k).${body},\n firmly: (k) => things.lies(k) && things.still(k),\n fine: (k) => !!things.firmly(k),`, IF('things.fine(o.k)'))), WAS);
});
test('돌려주는 것이 참거짓이 아니어도, 갈라 돌려줘도, 골라낸 목록이어도 따라간다', () => {
  assert.equal(of(two('\n thick: (k) => (things.of(k).at.twig === undefined ? things.stiff(k) : undefined),', IF('things.thick(o.k) === undefined'))), WAS);
  assert.equal(of(two('\n thick: (k) => {\n  if (things.of(k).at.twig !== undefined) return null;\n  return things.stiff(k);\n },', IF('things.thick(o.k)'))), WAS);
  /* 속이 두 줄이면 한 줄 더 센다 */ assert.equal(of(two('\n holders: (k) => { let r = false;\n  if (things.of(k).at.twig !== undefined) r = true;\n  return r; },', IF('things.holders(o.k)'))), WAS + 1);
  assert.equal(of(two('\n laid: (L) => L.filter((o) => o.at.twig === undefined),', ['  const one = (L) => { for (const o of things.laid(L)) go(o); };', '  const two = (L) => things.laid(L).forEach(go);'])), WAS);
});
test('다르게 읽어도 센다: 꺼내 받기 · 따옴표 · 이름의 목록 · 변수에 담기', () => {
  for (const c of [['const { twig } = o.at;', 'twig !== undefined'], ['', "o.at['twig'] !== undefined"], ['const held = o.at.twig !== undefined;', 'held'], ['', 'HOLD.some((h) => o.at[h] !== undefined)'], ['const b = o.at?.twig ?? null;', 'b !== null']])
    assert.ok(of(two('', [`  const one = (o) => { ${c[0]} if (${c[1]}) return 1; go(o); };`, `  const two = (o) => { ${c[0]} while (${c[1]}) go(o); };`], "const HOLD = ['in', 'hung', 'twig'];\n")) >= WAS, c.join(' '));
});
test('정말 지우거나 물성으로 바꾸면 준다', () => {
  assert.equal(of(two('', IF('things.still(o.k)'))), 0);
  assert.equal(of(two('\n bends: (k) => things.stiff(k) < 3,', IF('things.bends(o.k)'))), 0);
  /* 모아 둔 함수의 속만 물성으로 바꾸면 부르는 데가 모두 준다 */ assert.equal(of(two('\n lies: (k) => things.stiff(k) > 2,', IF('things.lies(o.k)'))), 0);
  /* 한 군데만 지우면 하나 준다 */ const S = two('\n lies: (k) => things.of(k).at.twig === undefined,', IF('things.lies(o.k)'));
  S['engine/2-law/a.js'] = law([IF('things.lies(o.k)')[0], IF('things.still(o.k)')[1]]);
  assert.equal(of(S), WAS - 1);
});
test('산 것인지 · 물건 이름 · 자세도 같다', () => {
  for (const [g, c, f] of [['산 것인지', 'bodies.of(o.k)', '!!bodies.of(k)'], ['물건 이름', "o.kind === '사과'", "things.of(k).kind === '사과'"], ['자세', "o.pose === 'lie'", "things.of(k).pose === 'lie'"]]) {
    assert.equal(of(two('', IF(c)), g), WAS, g);
    assert.equal(of(two(`\n zq: (k) => ${f},`, IF('things.zq(o.k)')), g), WAS, g + ' 모음');
  }
});
test('정당하다고 적힌 함수를 부르는 줄은 안 센다. 그 줄의 글이 바뀌면 도로 센다', () => {
  const row = 'lies: (k) => things.of(k).at.twig === undefined,',
    S = two('\n ' + row, IF('things.lies(o.k)')),
    ok = [{ file: '1-world/1-own/things.js', line: row }];
  /* 남는 것은 적힌 그 줄 하나이고, 그것은 less.mjs 가 뺀다 */ assert.equal(of(S, '표시', ok), 1);
  assert.equal(of(S, '표시', [{ ...ok[0], line: row + ' ' }]), WAS);
});
test('읽을 수 없는 코드는 넘어가지 않고 선다', () => assert.throws(() => of({ [T1]: 'const = ;' }), /코드를 못 읽는다/));
test('진짜 엔진에서 b8fe2cdc 를 흉내 내어 달림과 걸림을 묻는 조건을 함수 하나로 모아도 표시의 수가 안 준다', () => {
  const S = new Map(sources(null)),
    was = split(S)['표시'].length,
    RE = /(\w+(?:\.of\([\w.]+\))?)\.at\.hung === undefined && \1\.at\.twig === undefined/g;
  let n = 0;
  for (const [f, s] of S) S.set(f, s.replace(RE, (_, o) => (n++, `things.lies(${o}.k)`)));
  if (!n) return; /* 모을 것이 없어졌으면 할 일도 없다 */
  S.set(T1, S.get(T1).replace(/\n( +)still: \(k\) =>/, '\n$1lies: (k) => M.get(k).at.hung === undefined && M.get(k).at.twig === undefined,\n$1still: (k) =>'));
  assert.match(S.get(T1), /lies: /);
  assert.ok(split(S)['표시'].length >= was, `${n}군데를 모으니 ${was} → ${split(S)['표시'].length}`);
});
