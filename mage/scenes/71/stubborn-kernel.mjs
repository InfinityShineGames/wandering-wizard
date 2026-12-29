// 검토 71 F × H: 한결같이 배고파지는 열흘에 「지난번과 같은 쪽으로 또 고쳤나」가 어떻게 쌓이나. 까닭을 가르려고 느낌의 눈금만 바꾼다
// node scenes/71/stubborn-kernel.mjs [딴 mage 폴더]. H 의 heed 를 그대로 부르고, 적힌 것(marks 의 fix)만 센다
// 안 대면 이 장면이 든 폴더의 엔진(지금 엔진)을 잰다. 앞에는 /tmp/r71/all 의 옛 판을 재고 있었다(V, 12-29)
// 줄기에는 아직 H 의 heed 가 없다. 없으면 origin/wip-H 의 bent.js 를 꺼내 지금 엔진의 credit · worth 에 이어 붙인다: 「F 와 H 를 합치면」을 지금 줄기에서 잰다
import { execFileSync } from 'node:child_process';
const root = process.argv[2] ?? new URL('../..', import.meta.url).pathname, E = root + '/engine/';
const { credit } = await import(E + '2-mind/credit.js'), { feel } = await import(E + '0-kernel/gist.js');
let bent = await import(E + '2-mind/bent.js'), from = '이 엔진의 bent.js';
if (!bent.heed) {
  const src = execFileSync('git', ['show', 'origin/wip-H:mage/engine/2-mind/bent.js'], { encoding: 'utf8', cwd: new URL('.', import.meta.url) }).replace(/from '(\.\.?\/[^']+)'/g, (_, p) => `from '${new URL(p, 'file://' + E + '2-mind/bent.js').href}'`);
  bent = await import('data:text/javascript,' + encodeURIComponent(src));
  from = 'origin/wip-H(' + execFileSync('git', ['rev-parse', '--short', 'origin/wip-H'], { encoding: 'utf8', cwd: new URL('.', import.meta.url) }).trim() + ')의 bent.js';
}
const { born, even, heed } = bent;
console.log('heed:', from);
const run = (see, rate, know, real = () => rate, n0 = 200) => {
  const m = { nature: even({}), self: { g: { hunger: 0 } }, know: {} }; born(m);
  let h = 0, b = know, n = n0, one = 1, was = null, at = 0, same = 0, turn = 0; const idle = { hunger: [rate, 0] };
  for (let i = 0; i < 14400; i++) {
    h += real(i) / 60; if (h >= 76) { h = 0; was = null; }
    const now = see(h); if (was === null) { was = now; at = i; continue; }
    const x = (i - at) / 60; if (!(x > 0)) continue;
    const L = [{ key: 'l stand', x, b: { hunger: b }, one, n: { hunger: n } }], o = { h: x, idle, doubt: 0.5 }, c = credit(L, { hunger: was }, { hunger: now }, o);
    if (!c.shock && x < 1) continue;
    /* H 의 heed 는 credit 이 「내다본 데」(way)도 돌려주는 줄 안다. 줄기의 credit 은 안 돌려준다: 합칠 때 맞춰야 할 데다. 여기서는 내다본 데(앞의 느낌 + 믿음 × 지난 시간)를 채워 건넨다. 세는 것(같은 쪽 · 거꾸로)은 이 값을 안 읽는다 */
    heed(m, L, c.way ? c : { ...c, way: { hunger: was + b * x } }, { hunger: was }, { hunger: now }, x * 3600, o);
    for (const [, , v] of c.know) b = Math.round(v * 100) / 100; ({ one } = c.seen.l ?? c.seen['l stand']); n = c.seen['l stand'].n.hunger; was = now; at = i;
  }
  for (const k of m.marks) for (const [, , , again] of k.fix) again > 0 ? same++ : again < 0 && turn++;
  return `또 같은 쪽 ${same} 거꾸로 ${turn}`;
};
for (const rate of [2.3, 6]) for (const know of [rate, 0]) console.log(`참 ${rate} 처음 앎 ${know} | 0.1까지: ${run((v) => Math.round(v * 10) / 10, rate, know)} | 여덟 칸: ${run(feel, rate, know)}`);
// 짝: 세는 것이 죽어서 0번인 것이 아닌가. 참이 정말로 하루걸러 1점과 8점을 오가면(세계가 바뀐다) 고침이 적혀야 하고 거꾸로 고침도 나와야 한다
// 많이 겪어 굳은 앎(겪은 셈 200)은 하루 어긋난 것으로는 한 점도 안 옮긴다. 덜 겪은 앎(겪은 셈 1)으로도 잰다
const swing = (i) => (Math.floor(i / 1440) % 2 ? 8 : 1);
for (const n0 of [200, 1]) console.log(`참이 하루걸러 1 ↔ 8, 처음 앎 2.3, 겪은 셈 ${n0} | 0.1까지: ${run((v) => Math.round(v * 10) / 10, 2.3, 2.3, swing, n0)} | 여덟 칸: ${run(feel, 2.3, 2.3, swing, n0)}`);
