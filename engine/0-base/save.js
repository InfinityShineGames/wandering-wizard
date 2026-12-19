// 저장 값 바꾸기 — 엔진 데이터를 JSON에 담을 수 있는 값으로 바꾸고 되돌린다(docs/SAVE.md).
//   개체를 가리키는 칸은 {$a: id}(refOf가 id를 주는 객체), Set · Map · 형식 배열은 표시를 붙이고, 무한대 · NaN · undefined도 표시로.
//   함수는 저장할 수 없다 — 만나면 멈춘다(늦은 일 · 타이머는 데이터 꼴로 둔다).
const TA = { Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array };

/** v를 JSON 값으로. refOf(o): o가 다른 모듈의 소유 객체(개체)면 그 id, 아니면 null */
export function enc(v, refOf) {
  if (v === undefined) return { $u: 1 };
  if (v === null) return null;
  const t = typeof v;
  if (t === 'number') return Number.isFinite(v) ? v : { $n: String(v) };
  if (t === 'string' || t === 'boolean') return v;
  if (t === 'function') throw new Error('저장할 수 없는 값(함수)');
  const id = refOf ? refOf(v) : null; if (id != null) return { $a: id };
  if (v instanceof Set) return { $set: [...v].map((x) => enc(x, refOf)) };
  if (v instanceof Map) return { $map: [...v].map(([k, x]) => [enc(k, refOf), enc(x, refOf)]) };
  if (ArrayBuffer.isView(v)) return { $ta: v.constructor.name, d: Array.from(v, (x) => (Number.isFinite(x) ? x : { $n: String(x) })) };
  if (Array.isArray(v)) return v.map((x) => enc(x, refOf));
  const o = {}; for (const k of Object.keys(v)) o[k] = enc(v[k], refOf); return o;
}
/** enc의 반대. deref(id): 개체 id → 객체 */
export function dec(v, deref) {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map((x) => dec(x, deref));
  if ('$u' in v) return undefined;
  if ('$n' in v) return Number(v.$n);
  if ('$a' in v) return deref ? deref(v.$a) : null;
  if ('$set' in v) return new Set(v.$set.map((x) => dec(x, deref)));
  if ('$map' in v) return new Map(v.$map.map(([k, x]) => [dec(k, deref), dec(x, deref)]));
  if ('$ta' in v) return TA[v.$ta].from(v.d.map((x) => dec(x)));
  const o = {}; for (const k of Object.keys(v)) o[k] = dec(v[k], deref); return o;
}
/** 객체의 칸을 enc로(객체 자신은 가리킴으로 바꾸지 않는다 — 목록의 소유자가 자기 객체를 저장할 때) */
export const encFields = (o, refOf) => { const r = {}; for (const k of Object.keys(o)) r[k] = enc(o[k], refOf); return r; };
