// 이름 없는 마음: 장소, 물건, 일, 힘, 솜씨의 이름을 모두 뜻 없는 글자로 바꿔도 하루가 한 줄도 달라지지 않는다. 판단은 성질과 기억에만 묶여 있다
import test from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process';
const RUN = `
const land = process.argv[1], days = +process.argv[2], hide = process.argv[3] === '1'; globalThis.LAND = land;
const names = new Map(), back = new Map(); let n = 0; const raw = await import(process.argv[4] + 'sky/lands/' + land + '.js'); const FOLK = new Set(raw.PEOPLE.filter(Boolean).map((p) => p.name));
const see = (k) => { if (!k || names.has(k) || FOLK.has(k)) return; const v = 'ㅋ' + (n * 7919 % 100003).toString(36) + 'ㅎ' + n++; names.set(k, v); back.set(v, k); };
for (const x in raw.STUFF) see(x); see(raw.SPOIL); for (const s in raw.SPOTS) see(s.slice(2)); for (const f in raw.FORCE) see(f); for (const k in raw.THING) see(raw.THING[k]); for (const r of raw.TURNS) { see(r.as); see(r.name); see(r.out); } for (const p of raw.PEOPLE) for (const k in p?.sk ?? {}) see(k);
const KEEP = new Set(['열', '절로', '빛남']); for (const k of KEEP) names.delete(k);
const word = (s) => names.get(s) ?? (s.startsWith('s:') && names.has(s.slice(2)) ? 's:' + names.get(s.slice(2)) : s);
const FIX = new Set(['see', 'use', 't', 'name', 'f', 'h', 'gate', 'lost']);
const cover = (v, key) => { if (key === 'name' && typeof v === 'string') return word(v); if (typeof v === 'string') return word(v); if (Array.isArray(v)) return v.map((q) => cover(q)); if (v && typeof v === 'object' && Object.getPrototypeOf(v) !== null && Object.getPrototypeOf(v) !== Object.prototype) return v; if (v && typeof v === 'object') { const o = {}; for (const k in v) o[['see', 'use', 't'].includes(key) ? k : word(k)] = ['see', 'use', 't'].includes(k) ? v[k] : cover(v[k], k); return o; } return v; };
if (hide) globalThis.LAND_MASK = (m) => { const o = {}; for (const k of Object.keys(m)) { const v = m[k]; o[k] = typeof v === 'function' ? (...a) => v(...a.map((q) => (typeof q === 'string' ? open(q) : q))) : cover(v, k); } return o; };
const open = (s) => s.replace(/ㅋ[0-9a-z]+ㅎ[0-9]+/g, (q) => back.get(q) ?? q);
const { World } = await import(process.argv[4] + 'sky/world.js'); const W = new World(4); for (let i = 0; i < days * 1440; i++) W.step(); const J = JSON.stringify(W.log); if (hide) for (const k of names.keys()) if (k.length > 1 && J.includes('"' + k + '"')) throw new Error('가려지지 않은 이름: ' + k); console.log(open(J));
`;
const run = (land, days, hide) => execFileSync(process.execPath, ['--input-type=module', '-e', RUN, land, String(days), hide ? '1' : '0', new URL('../', import.meta.url).href], { maxBuffer: 1 << 28 }).toString();
for (const [land, days] of [['sky', 3], ['river', 4]]) test(`이름을 모두 가려도 ${land}의 ${days}일은 한 줄도 달라지지 않는다`, () => { const a = JSON.parse(run(land, days, false)), b = JSON.parse(run(land, days, true)); assert.ok(a.length > 500); for (let i = 0; i < a.length; i++) assert.deepEqual(b[i], a[i], `${i}번째 일`); assert.equal(a.length, b.length); });
test('어느 땅에서나 어버이가 아이보다 나이가 많다', async () => { for (const l of ['sky', 'river', 'hill']) { const { FAMILY: F, PEOPLE: P } = await import(`../sky/lands/${l}.js`); for (const a in F.parent) for (const b of F.parent[a]) assert.ok(P[a].age > P[b].age + 14, `${l} ${P[a].name} ${P[b].name}`); } });
