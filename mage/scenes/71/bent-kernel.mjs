// 검토 71 H: 하룻밤을 여러 번 깨면. node scenes/71/bent-kernel.mjs <H 의 mage 폴더>
const root = process.argv[2] ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, '');
const { born, even, sleep, tell } = await import(root + '/engine/2-mind/bent.js');
const life = (n, v, days = 1) => { const m = { nature: even({}) }; born(m); for (let d = 0; d < days; d++) for (let i = 0; i < n; i++) { tell(m, '겁', v / n, 0); sleep(m); } return m.nature.겁; };
for (const v of [1e3, 1e4, 1e5, 1e6]) console.log('하루에 겪은 값', v, '한 번 자면', life(1, v), '세 번 깨면', life(3, v), '열 번 깨면', life(10, v), '| 열흘:', life(1, v, 10), life(3, v, 10), life(10, v, 10));
