// 검토 71 F: 한결같이 배고파지는 열흘. 참은 한 시간에 rate 점. 한 시간마다(또는 놀라면 그때) 돌아보고, 76에 닿으면 먹어 0이 된다(먹은 때는 새로 시작)
// node scenes/71/feel-kernel.mjs [딴 mage 폴더]. 안 대면 이 장면이 든 폴더의 엔진(지금 엔진)을 잰다. 앞에는 /tmp/r71/F 의 옛 판을 재고 있었다(V, 12-29)
const root = process.argv[2] ?? new URL('../..', import.meta.url).pathname, E = root + '/engine/';
const { credit } = await import(E + '2-mind/credit.js');
const { feel } = await import(E + '0-kernel/gist.js');
const run = (see, rate, days, doubt = 0.5) => {
  let h = 0, b = rate, n = 200, one = 1, was = null, at = 0, jolts = 0, looks = 0; const B = [], idle = { hunger: [rate, 0] };
  for (let i = 0; i < days * 24 * 60; i++) {
    h += rate / 60; if (h >= 76) { h = 0; was = null; }
    const now = see(h); if (was === null) { was = now; at = i; continue; }
    const x = (i - at) / 60, cues = [{ key: 'l', x, b: { hunger: b }, one, n: { hunger: n } }], o = { h: x, idle, doubt };
    const c = x > 0 ? credit(cues, { hunger: was }, { hunger: now }, o) : null;
    if (c && (c.shock || x >= 1)) { looks++; if (c.shock) jolts++; for (const [, , v] of c.know) b = Math.round(v * 100) / 100; ({ one } = c.seen.l); n = c.seen.l.n.hunger; was = now; at = i; B.push(b); }
  }
  const S = B.slice(B.length >> 1);
  return `돌아봄 ${looks} 놀람 ${jolts} 믿음 가장 작을 때 ${Math.min(...S).toFixed(2)} 클 때 ${Math.max(...S).toFixed(2)} 끝의 겪은 셈 ${n}`;
};
for (const rate of [0.5, 2.3, 6]) { console.log(`참 한 시간에 ${rate}점 | 0.1까지:`, run((v) => Math.round(v * 10) / 10, rate, 10)); console.log(`                    | 여덟 칸:`, run(feel, rate, 10)); }
// 문턱에 걸친 느낌: 18.7과 18.8 사이를 오르내린다
const { shocked } = await import(E + '2-mind/credit.js');
let j = 0; for (let i = 1; i < 60; i++) if (shocked([{ key: 'l', x: 1 / 60, b: { cold: 0 }, one: 1, n: { cold: 200 } }], { cold: feel(i % 2 ? 18.7 : 18.8) }, { cold: feel(i % 2 ? 18.8 : 18.7) }, { h: 1 / 60, idle: { cold: [1, 1] }, doubt: 0.5 })) j++;
console.log('추위가 18.7과 18.8 사이를 한 분마다 오가는 한 시간: 놀람', j, '번. 칸', feel(18.7), feel(18.8));
// 짝: 놀람이 죽어서 0번인 것이 아닌가. 한 시간에 2.3점인 줄 아는 배고픔이 한 분 만에 세 칸(12.5 → 50) 뛰면 놀라야 하고, 한 시간에 걸쳐 한 칸도 안 옮기면(12.5 → 12.5) 안 놀라야 한다
const cue = [{ key: 'l', x: 1 / 60, b: { hunger: 2.3 }, one: 1, n: { hunger: 200 } }], how = (h) => ({ h, idle: { hunger: [2.3, 0] }, doubt: 0.5 });
console.log('한 분에 세 칸 뛰면 놀라나:', !!shocked(cue, { hunger: feel(10) }, { hunger: feel(45) }, how(1 / 60)), '· 한 시간에 제 칸이면:', !!shocked([{ ...cue[0], x: 1 }], { hunger: feel(10) }, { hunger: feel(12) }, how(1)), '· 칸', feel(10), feel(45), feel(12));
