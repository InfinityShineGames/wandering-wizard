import { spots, scat } from './lib.mjs';
const w = scat(spots(+process.argv[2])); w.run(24 * 3600);
for (const d of w.did(1)) if (d.no) console.log(JSON.stringify(d).slice(0, 260));
