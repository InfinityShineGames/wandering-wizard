// 규약: 판단은 제 기억과 지금 보고 들은 것만으로 한다. 판단하는 동안 남의 속을 읽으면 어긴 것이다.
// 봐주는 목록을 두지 않는다. 걸리면 그 자리를 지각이나 말이나 기억으로 바꾼다
globalThis.LAND = 'brook';
import test from 'node:test';
import assert from 'node:assert/strict';
const { World } = await import('../sky/world.js');
const PARTS = [await import('../sky/mind.js'), await import('../sky/rite.js')];
// 판단하는 함수들. 이 가운데 하나를 지나는 동안 남의 속을 읽으면 어긴 것이다
const JUDGES = ['ponder', 'heart', 'weigh', 'view', 'sight', 'look', 'tugs', 'onward', 'vow'],
  JUDGING = new RegExp(`\\b(${JUDGES.join('|')})\\b`);
const INNER = { mem: '기억', plan: '계획', goal: '바람', why: '까닭', g: '몸의 느낌', t: '성미', sk: '솜씨' };

export function watch(W) {
  let cur = null,
    on = false;
  const hits = {};
  Error.stackTraceLimit = 14;
  for (const p of W.p)
    if (p)
      for (const k in INNER) {
        let v = p[k];
        Object.defineProperty(p, k, {
          configurable: true,
          enumerable: true,
          get() {
            if (on && cur && cur !== p) {
              on = false;
              const s = new Error().stack.split('\n').slice(2).filter((l) => l.includes('/sky/'));
              if (s.some((l) => JUDGING.test(l))) {
                const f = s[0].match(/at (?:async )?(\S+).*\/sky\/([a-z0-9_]+\.js):(\d+)/) ?? [0, '?', '?', 0],
                  key = `${f[2]}:${f[3]} ${f[1]} 남의 ${INNER[k]}`;
                hits[key] = (hits[key] ?? 0) + 1;
              }
              on = true;
            }
            return v;
          },
          set(x) {
            v = x;
          },
        });
      }
  // 누구를 위해 도는 함수인가: 첫 칸에 사람을 받은 함수는 그 사람의 일이다. 내 판단 끝에 세계가 남에게 보여 주는 것은 그 사람의 지각이다
  const P = new Set(W.p.filter(Boolean));
  for (const n of Object.getOwnPropertyNames(World.prototype)) {
    const f = Object.getOwnPropertyDescriptor(World.prototype, n).value;
    if (n === 'constructor' || typeof f !== 'function' || f.constructor.name === 'GeneratorFunction') continue;
    W[n] = function (...L) {
      if (!P.has(L[0])) return f.apply(this, L);
      const a = cur,
        b = on;
      cur = L[0];
      on = b || n === 'act';
      try {
        return f.apply(this, L);
      } finally {
        cur = a;
        on = b;
      }
    };
  }
  return hits;
}

test('지켜보는 이름은 모두 엔진에 있는 판단 함수다', () => {
  for (const n of JUDGES) assert.ok([World.prototype, ...PARTS].some((o) => typeof o[n] === 'function'), `${n}: 엔진에 없는 이름`);
});
test('판단하는 동안 남의 속을 한 번도 읽지 않는다', () => {
  const W = new World(125),
    hits = watch(W);
  for (let i = 0; i < 2 * 1440; i++) W.step();
  const L = Object.entries(hits).sort((a, b) => b[1] - a[1]);
  assert.equal(L.length, 0, '\n' + L.map(([k, n]) => `${n}번 ${k}`).join('\n'));
});
