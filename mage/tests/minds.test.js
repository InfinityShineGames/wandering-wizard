// 규약: 판단은 제 기억과 지금 보고 들은 것만으로 한다. 판단하는 동안 남의 속을 읽으면 어긴 것이다.
// 봐주는 목록을 두지 않는다. 걸리면 그 자리를 지각이나 말이나 기억으로 바꾼다
globalThis.LAND = 'brook';
import test from 'node:test';
import assert from 'node:assert/strict';
const { World } = await import('../sky/world.js');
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
              if (s.some((l) => /\b(ponder|heart|weigh|view|sight)\b/.test(l))) {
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
  const act = World.prototype.act;
  W.act = function (me) {
    const a = cur,
      b = on;
    cur = me;
    on = true;
    try {
      return act.call(this, me);
    } finally {
      cur = a;
      on = b;
    }
  };
  return hits;
}

test('판단하는 동안 남의 속을 한 번도 읽지 않는다', () => {
  const W = new World(125),
    hits = watch(W);
  for (let i = 0; i < 2 * 1440; i++) W.step();
  const L = Object.entries(hits).sort((a, b) => b[1] - a[1]);
  assert.equal(L.length, 0, '\n' + L.map(([k, n]) => `${n}번 ${k}`).join('\n'));
});
