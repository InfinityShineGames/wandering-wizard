// 시험과 장면을 바로 띄워도(node engine/test/x.test.js, node scenes/…) tools/run.mjs 와 같은 줄에 선다. 함께 쓰는 kit.js 와 yard.js 가 부르고, 그 둘을 안 쓰는 시험은 스스로 부른다
// 만드는 이 열넷이 이 기계(심 둘)에서 시험을 저마다 띄워 부하가 35까지 올랐다(12-29). 말로 하는 약속은 새므로 부르는 순간 줄을 서게 한다
// run.mjs 가 띄운 것은 이미 자리를 받았으므로(MAGE_SEAT) 그냥 간다. 이 기계가 아니면(사용자의 PC) 아무 일도 안 한다
import fs from 'node:fs';
import path from 'node:path';
if (!process.env.MAGE_SEAT && process.platform === 'linux' && fs.existsSync('/home/claude')) {
  const { HOME, seat } = await import('../../tools/run.mjs'),
    { Worker } = await import('node:worker_threads'),
    what = path.basename(process.argv[1] ?? '?'),
    born = Date.now(),
    /* 하루를 재는 도구는 글이 오래 안 나오면 멎은 것으로 안다. 기다리는 동안에도 말한다 */ still = setInterval(() => console.error(`${what}: 자리가 나기를 ${Math.round((Date.now() - born) / 60000)}분째 기다린다`), 60000),
    free = await seat(`바로 띄움 ${what}`, (s) => console.error(`${s}. node tools/run.mjs 로 돌리면 앞의 결과가 있을 때 바로 받고, 긴 것은 PC에서 돌린다`));
  clearInterval(still);
  /* 여기서 띄우는 것은 이 자리를 함께 쓴다 */ process.env.MAGE_SEAT = '1';
  /* 엔진은 몇 분씩 숨 돌릴 틈 없이 센다. 그동안에도 자리를 쥐고 있다고 딴 갈래에서 만진다 */ const mine = fs.readdirSync(HOME).filter((f) => f.startsWith('seat-')).map((f) => path.join(HOME, f)).find((f) => fs.readFileSync(f, 'utf8').includes(`"me":"${process.pid}-`));
  if (mine) new Worker(`const fs = require('node:fs'), f = ${JSON.stringify(mine)}, me = fs.readFileSync(f, 'utf8'); const t = setInterval(() => { try { fs.readFileSync(f, 'utf8') === me ? fs.utimesSync(f, new Date(), new Date()) : clearInterval(t); } catch { clearInterval(t); } }, 3000);`, { eval: true, env: {}, stdout: true, stderr: true }).unref();
  process.on('exit', free);
}
