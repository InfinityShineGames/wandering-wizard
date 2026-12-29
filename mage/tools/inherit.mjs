// 땅의 사람이 처음부터 아는 것을 그 땅의 자리에 엮어 넣는다: node tools/inherit.mjs <땅> [벌써 겪은 땅] → engine/0-land/<땅>/lived.json
// 여느 어른이 벌써 겪은 것(engine/test/lived.json. 땅을 대면 그 땅의 것)에, 그 땅의 것을 겪은 줄(run/raise/<땅>-few.json)을 잇는다. 법칙이 같으니 같은 물성의 것은 땅이 달라도 한 번만 겪는다
// 겪게 하는 것은 raise.mjs 다: node tools/raise.mjs <땅> again 것=<벌써 겪은 것>,<새것> 겪은것=<벌써 겪은 것> 1번
import fs from 'node:fs';
import { join } from './weave.mjs';
const [, , land, had] = process.argv,
  at = (f) => new URL(f, import.meta.url),
  read = (f) => JSON.parse(fs.readFileSync(at(f), 'utf8')),
  out = join(read(had ? `../engine/0-land/${had}/lived.json` : '../engine/test/lived.json'), read(`../run/raise/${land}-few.json`), land),
  F = at(`../engine/0-land/${land}/lived.json`);
fs.writeFileSync(F, JSON.stringify(out));
console.log(`${land}: 겪은 것 ${new Set(out.look.map((q) => q.g)).size}가지, 모습 ${out.look.length}, 물건끼리 ${out.things.length}줄, 몸 ${out.body.length}줄, 손 ${out.hands.length}줄, ${Math.round(fs.statSync(F).size / 1000)}KB (${['look', 'things', 'body', 'hands'].map((k) => k + ' ' + Math.round(Buffer.byteLength(JSON.stringify(out[k])) / 1000)).join(' · ')})`);
process.exit(0);
