// 기대값 뽑기 — JS 엔진의 결과를 파일로 남겨 Rust 엔진(crates/0-base)이 같은지 시험한다.
//   node tools/gen-expr-cases.mjs
// 뽑는 것:
//   crates/0-base/tests/expr_cases.json   식(engine/0-base/expr.js) — data/*.json의 모든 식 × 값 + 경계 경우
//   crates/0-base/tests/night_cases.json  밤 웨이브(game/content.js의 night) — 모든 의뢰 × 1~6일 × weak 둘
//   crates/0-base/tests/base_cases.json   씨앗 난수(rand.js) · 틱 시계(clock.js) · Math.hypot
// 기대값 파일은 시험 중에 자동으로 고치지 않는다. JS 쪽 규칙이 바뀌어 다시 뽑을 때만 이 도구를 돌리고, 까닭을 "_why"와 커밋 메시지에 적는다.
import { readFileSync, writeFileSync } from 'node:fs';
import { parse, evaluate, names } from '../engine/0-base/expr.js';
import { Rand } from '../engine/0-base/rand.js';
import { Clock } from '../engine/0-base/clock.js';
import { build, FILES } from '../engine/2-rules/content.js';

const root = new URL('../', import.meta.url);
const readJson = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const out = (p) => new URL(`crates/0-base/tests/${p}`, root);
const WHY = process.argv[2] || '처음 만듦(2026-12-18) — Rust 0-base가 JS 엔진과 같은 값을 내는지 비교';

// f64는 비트(16진)로 남긴다 — JSON 수는 NaN · 무한 · -0을 담지 못한다. num은 읽기용.
const bits = (x) => { const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, x); return d.getBigUint64(0).toString(16).padStart(16, '0'); };
const num = (x) => ({ num: Number.isFinite(x) ? x : String(x), bits: bits(x) });
const enc = (v) => (typeof v === 'number' ? num(v) : typeof v === 'string' ? { str: v } : { other: typeof v });

function run(src, env) {
  let tree;
  try { tree = parse(src); } catch (e) { return { parse_error: e.message }; }
  const nm = [...names(tree)];
  try { return { names: nm, ...enc(evaluate(tree, env)) }; } catch (e) { return { names: nm, eval_error: e.message }; }
}

function writeFile(path, obj) {
  const parts = Object.entries(obj).map(([k, v]) => Array.isArray(v)
    ? `${JSON.stringify(k)}: [\n${v.map((x) => '  ' + JSON.stringify(x)).join(',\n')}\n]`
    : `${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  writeFileSync(path, `{\n${parts.join(',\n')}\n}\n`);
}

// ── 식 ──
const D = Object.fromEntries(FILES.map((f) => [f, readJson(`data/${f}.json`)]));
const sites = new Map(); // 식 글자 → 위치들
const site = (at, src) => { if (src == null) return; const s = String(src); if (!sites.has(s)) sites.set(s, []); sites.get(s).push(at); };
for (const [id, s] of Object.entries(D.spells.spells)) for (const [k, src] of Object.entries(s.stats)) site(`spells.${id}.stats.${k}`, src);
for (const u of D.meta.upgrades) site(`meta.${u.id}.cost`, u.cost);
const N = D.missions.night;
site('missions.night.waves', N.waves); site('missions.night.from_index', N.from_index); site('missions.night.hp_mul', N.hp_mul);
N.spawns.forEach((s, i) => { site(`missions.night.spawns[${i}].count`, s.count); site(`missions.night.spawns[${i}].when`, s.when); });
for (const [id, r] of Object.entries(D.relics.relics)) (r.effects || []).forEach((e, i) => { site(`relics.${id}.effects[${i}].value`, e.value); site(`relics.${id}.effects[${i}].when`, e.when); });
const pieceSites = (where, list) => { for (const [id, p] of Object.entries(list)) (p.effects || []).forEach((e, i) => { site(`${where}.${id}.effects[${i}].value`, e.value); site(`${where}.${id}.effects[${i}].when`, e.when); }); };
pieceSites('board.special', D.board.special); pieceSites('pieces.runes', D.pieces.runes); pieceSites('pieces.gems', D.pieces.gems);

// 이름마다 넣어 볼 값(참거짓 이름은 true/false로 — JS evaluate가 1/0으로 바꾼다)
const B = [false, true];
const DOMAIN = {
  lv: [0, 1, 2, 3, 4, 5, 6, 7, 10], day: [1, 2, 3, 4, 5, 6], w: [0, 1, 2, 3], k: [1, 0.7], boar: B, last: B, waves: [2, 3],
  kind: ['fire', 'zap', 'earth', 'frost', 'overload', 'steam', 'super', ''], tick: B, burning: B, chilled: B, boss: B, fullHp: B,
  villagers: [0, 1, 3, 8], waveKills: [0, 1, 5, 12], mason: [0, 2, 7], purse: [0, 4, 5, 24, 25, 26, 100],
};
function grid(nm) {
  let envs = [{}];
  for (const n of nm) {
    if (!DOMAIN[n]) throw new Error(`값 범위가 없는 이름: ${n}`);
    envs = envs.flatMap((e) => DOMAIN[n].map((v) => ({ ...e, [n]: v })));
  }
  return envs;
}
const cases = [];
for (const [src, at] of sites) {
  const nm = [...names(parse(src))];
  for (const env of grid(nm)) cases.push({ at, src, env, ...run(src, env) });
  if (nm.length) cases.push({ at, src, env: {}, ...run(src, {}) }); // 값이 없으면 계산 오류
}
// 경계 경우: [식, 값, (Rust가 JS와 다르게 내는 것)]
const EDGE = [
  // 우선순위 · 묶음
  ['1+2*3'], ['(1+2)*3'], ['2*3-4/2'], ['1-2-3'], ['8/4/2'], ['2^3'], ['-2*3'], ['--3'], ['2--3'], ['2*-3'], ['-2*-2'], ['-(2+3)'], ['-(-(-1))'],
  ['!0'], ['!!5'], ['!-1'], ['!1+1'], ['2-!0'], ['1<2==1'], ['1<2<3'], ['3>2>1'], ['1+2>2&&0||1'], ['0||0&&1'], ['1==1!=0'], ['(((1)))'],
  ['1<=1'], ['1>=2'], ['2>1'], ['2<1'], ['1!=1'],
  // 나머지 · 0으로 나눔 · -0
  ['10%3'], ['-10%3'], ['10%-3'], ['-10%-3'], ['5.5%2'], ['-5.5%2'], ['1%0'], ['0%5'], ['-0%5'], ['5%(1/0)'], ['(1/0)%5'],
  ['0/0'], ['1/0'], ['-1/0'], ['0*-1'], ['-0'], ['0-0'], ['-0+0'], ['-0-0'], ['-(0)'], ['1/(0*-1)'], ['x/0', { x: 3 }], ['lv/0', { lv: 0 }],
  ['0/0==0/0'], ['0/0!=0/0'], ['0==-0'], ['1/0>99999999'], ['0.1+0.2'], ['1/3*3'], ['9007199254740993'], ['0.1*3'], ['1e3'],
  // 함수
  ['floor(-0.5)'], ['floor(2.7)'], ['ceil(-0.5)'], ['ceil(2.1)'], ['round(-0.5)'], ['round(2.5)'], ['round(-2.5)'], ['round(-0.2)'], ['round(0.49999999999999994)'],
  ['round(1/0)'], ['floor(0/0)'], ['abs(-3)'], ['abs(-0)'], ['abs(0/0)'],
  ['pow(2,10)'], ['pow(2,-1)'], ['pow(-8,1/3)'], ['pow(0,0)'], ['pow(0/0,0)'], ['pow(1,0/0)'], ['pow(-1,1/0)'], ['pow(1,1/0)'], ['pow(1.05,8)'], ['pow(1.05,villagers)', { villagers: 7 }],
  ['pow(-0,-1)'], ['pow(0,-1)'], ['pow(-2,3)'], ['pow(2,0.5)'], ['pow(10,-3)'], ['pow(1.5,1.5)'],
  ['min(3)'], ['min(3,1,2)'], ['max(1,2,3,-4)'], ['min(0,-0)'], ['min(-0,0)'], ['max(-0,0)'], ['max(0,-0)'], ['min(1,0/0)'], ['max(0/0,1)'], ['min(1/0)'], ['max(-1/0,-5)'],
  ['max(1,round((2+lv+day+w*2)*k))', { lv: 3, day: 2, w: 1, k: 0.7 }],
  ['if(1,2,3)'], ['if(0,2,3)'], ['if(\'\',1,2)'], ['if(\'a\',1,2)'], ['if(0/0,1,2)'], ['if(-0,1,2)'], ['if(1,\'a\',\'b\')'], ['if(0,\'a\',2)'],
  ['if(lv>3,if(lv>5,3,2),if(lv>1,1,0))', { lv: 0 }], ['if(lv>3,if(lv>5,3,2),if(lv>1,1,0))', { lv: 2 }], ['if(lv>3,if(lv>5,3,2),if(lv>1,1,0))', { lv: 4 }], ['if(lv>3,if(lv>5,3,2),if(lv>1,1,0))', { lv: 6 }],
  ['if(if(0,1,0),5,if(1,if(0,7,8),9))'], ['if(1,if(1,if(1,if(1,42,0),0),0),0)'],
  // 짧게 끊기 · 없는 이름
  ['if(0,missing,5)'], ['if(1,missing,5)'], ['if(missing,1,2)'], ['0&&missing'], ['1||missing'], ['1&&missing'], ['0||missing'], ['missing'], ['missing+1'], ['1+missing'],
  ['min(1,missing)'], ['-missing'], ['!missing'], ['a&&b', { a: 0 }], ['a||b', { a: 'x' }], ['a+b', { b: 1 }],
  // 글자
  ["'a'=='a'"], ["'a'=='b'"], ["'a'!='b'"], ["'a'<'b'"], ["'b'<'a'"], ["'a'<'aa'"], ["'B'<'a'"], ["'가'>'나'"], ["'가'<'나'"], ["''==''"], ["''<'a'"], ["'a'<='a'"], ["'b'>='a'"],
  ["'\u{1F600}'<'\uFFFF'"], ["'fire'==kind", { kind: 'fire' }], ["kind=='fire'&&lv>1", { kind: 'fire', lv: 2 }], ["kind=='fire'&&lv>1", { kind: 'zap', lv: 2 }],
  ["1=='1'"], ["1!='1'"], ["'a'+'b'"], ["''+''"], ['"dq"==\'dq\''], ["'it\"s'"], ['"it\'s"'], ["!''"], ["!'a'"], ["''||0"], ["'x'&&1"], ["-0=='0'"],
  ['kind', { kind: '' }], ['kind', { kind: '가나' }], ['kind==kind', { kind: 'x' }],
  // 수 · 이름 꼴
  ['true'], ['false'], ['true+true'], ['!true'], ['.5'], ['5.'], ['007'], ['00.50'], ['1\t+\n2'], ['  3  '], ['a_b1', { a_b1: 4 }], ['_x', { _x: -2 }], ['X', { X: 1 }],
  ['boar', { boar: true }], ['boar+last', { boar: true, last: false }], ['if', { if: 9 }], ['min', { min: 2 }],
  // 파싱 오류
  ['1.2.3'], ['.'], ['1 2'], ['(1'], ['1)'], ['()'], [''], ['   '], ['1+'], ["'abc"], ['"abc'], ['1 @ 2'], ['1\r'], ['a=b'], ['a&b'], ['a|b'], ['2lv', { lv: 1 }],
  ['min()'], ['max()'], ['floor()'], ['floor(1,2)'], ['pow(1)'], ['pow(1,2,3)'], ['if(1,2)'], ['if(1,2,3,4)'], ['abs(1,2)'], ['foo(1)'], ['true(1)'], ['lv(1)'],
  ['min(1,2,)'], ['min(,1)'], ['min(1'], ['min 1'], ['(1,2)'], [','], ['+1'], ['1*'], ['*1'], ['!'], ['-'], ['1==='], ['1=!2'], ['가'],
  ['max(' + Array.from({ length: 99 }, (_, i) => i).join(',') + ')'], ['max(' + Array.from({ length: 100 }, (_, i) => i).join(',') + ')'],
  // 수와 글자를 섞음 — JS는 암묵 변환한다, Rust는 계산 오류
  ["'a'+1", null, 'type_error'], ["1+'a'", null, 'type_error'], ["'3'*2", null, 'type_error'], ["'3'-1", null, 'type_error'], ["'6'/2", null, 'type_error'], ["'7'%2", null, 'type_error'],
  ["-'a'", null, 'type_error'], ["-'3'", null, 'type_error'], ["'a'<1", null, 'type_error'], ["2>='1'", null, 'type_error'], ["min('a',1)", null, 'type_error'], ["floor('2')", null, 'type_error'],
  ["pow('2',2)", null, 'type_error'], ['kind*2', { kind: '3' }, 'type_error'], ["if(1,'a',2)+1", null, 'type_error'], ["''*2", null, 'type_error'],
  // JS의 기벽 — 글자 토큰을 괄호로 읽음 · 객체 원형의 이름
  ["min'('1)", null, 'parse_error'], ["(1')'", null, 'parse_error'], ["min(1','2)", null, 'parse_error'], ['toString', null, 'missing'], ['constructor', null, 'missing'],
];
for (const [src, env, rust] of EDGE) cases.push({ at: ['경계'], src, env: env || {}, ...run(src, env || {}), ...(rust ? { rust } : {}) });
writeFile(out('expr_cases.json'), { _why: `${WHY} — JS engine/0-base/expr.js의 결과`, cases });

// ── 밤 웨이브 ──
const look = readJson('view/look.json');
const C = build(D, look);
const night = [];
C.CHAPTERS.forEach((ch, ci) => ch.missions.forEach((M, mi) => {
  for (let d = 1; d <= 6; d++) for (const weak of [false, true]) {
    const r = ch.night(M, d, weak);
    night.push({ mission: [ci, mi], name: M.name, day: d, weak, waves: r.waves.map((w) => ({ list: w.list.map(([e, n]) => [e, num(n)]), from: w.from })), hpMul: num(r.hpMul), boss: r.boss });
  }
}));
writeFile(out('night_cases.json'), { _why: `${WHY} — JS game/content.js의 night`, cases: night });

// ── 난수 · 시계 · hypot ──
const rand = [];
for (const seed of [0, 1, 42, 12345, 2654435769, 4294967295]) {
  const a = new Rand(seed); const u32 = Array.from({ length: 16 }, () => a.u32());
  const b = new Rand(seed); const list = ['a', 'b', 'c'];
  const ops = [
    ['next', 0, num(b.next())], ['int', 7, b.int(7)], ['range', [-3, 5], num(b.range(-3, 5))], ['pick', 3, list.indexOf(b.pick(list))],
    ['next', 0, num(b.next())], ['int', 1, b.int(1)], ['int', 0, b.int(0)], ['range', [2, 2], num(b.range(2, 2))], ['int', 1000000, b.int(1000000)], ['u32', 0, b.u32()],
  ];
  rand.push({ seed, u32, ops });
}
const clock = [];
const SEQS = [
  [[1 / 60, 1, 30], [1 / 60, 1, 30], [0.016, 1, 30], [0.0166667, 1, 30], [0.033, 1, 30], [0.25, 1, 30], [0.5, 1, 30], [0.001, 1, 30]],
  [[0.1, 0.5, 30], [0.1, 0.1, 30], [0.1, 0, 30], [0.2, 0.25, 30], [1 / 30, 0.75, 30], [0.07, 0.3, 30]],
  [[1, 1, 30], [0.2, 1, 5], [0.05, 1, 5], [3, 0.01, 5], [0.016, 1, 0]],
];
for (const seq of SEQS) {
  const c = new Clock();
  clock.push(seq.map(([real, scale, max]) => { c.scale = scale; const n = c.advance(real, max); return { real: num(real), scale: num(scale), max, n, tick: c.tick, acc: num(c.acc) }; }));
}
const hypot = [];
const hr = new Rand(7);
const SPECIAL = [[3, 4], [0, 0], [-0, 0], [-0, -0], [1e-320, 1e-320], [1e300, 1e300], [1e308, 1e308], [-5, 12], [1, Infinity], [NaN, -Infinity], [NaN, 1], [0, NaN], [Infinity, Infinity], [0.1, 0.2], [1e-10, 1]];
for (const [x, z] of SPECIAL) hypot.push({ x: num(x), z: num(z), out: num(Math.hypot(x, z)) });
for (let i = 0; i < 300; i++) {
  const s = 10 ** Math.floor(hr.range(-6, 6)); const x = hr.range(-1, 1) * s, z = hr.range(-1, 1) * s * (i % 3 === 0 ? 1e-3 : 1);
  hypot.push({ x: num(x), z: num(z), out: num(Math.hypot(x, z)) });
}
writeFile(out('base_cases.json'), { _why: `${WHY} — JS engine/0-base/rand.js · clock.js · Math.hypot`, rand, clock, hypot });
console.log(`expr ${cases.length}, night ${night.length}, rand ${rand.length}, clock ${clock.length}, hypot ${hypot.length}`);
