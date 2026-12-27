// 옛 엔진(sky)의 함수마다 어디로 옮겼나를 적은 표(DESIGN 9절 S12). 남음이 0이 되면 sky 를 지운다
//   node tools/ledger.mjs            표가 없는 파일은 만들고, 파일마다 남은 수를 센다
//   node tools/ledger.mjs left [파일] 남은 것의 이름
// 표는 docs/ledger/<파일>.json: [{ name, line, to, why }]. to 는 '새 파일#함수' · 'sky 의 그림' 같은 옮긴 데, 버렸으면 'x' 와 why. 아직이면 to 가 없다
import fs from 'node:fs';
const SKY = new URL('../sky/', import.meta.url),
  OUT = new URL('../docs/ledger/', import.meta.url);
const names = (src) => {
  const L = [],
    seen = new Set(),
    put = (name, i) => {
      if (seen.has(name) || ['if', 'for', 'while', 'switch', 'catch', 'function', 'return'].includes(name)) return;
      seen.add(name);
      L.push({ name, line: src.slice(0, i).split('\n').length });
    };
  /* 파일 맨 위와 세계의 메서드(두 칸 들여 쓴 것). 함수 속의 함수는 그 함수와 함께 간다 */ for (const m of src.matchAll(/^(?:export )?(?:async )?function\s*\*?\s*([\w$]+)|^(?:export )?(?:const|let)\s+([\w$]+)\s*=\s*(?:async )?(?:\([^\n]*\)|[\w$]+)\s*=>|^ {2}(?:async )?([\w$]+)\([^\n]*\)\s*\{\s*$|^ {2}([\w$]+):\s*(?:function|\([^\n]*\)\s*=>)/gm)) put(m[1] ?? m[2] ?? m[3] ?? m[4], m.index);
  return L;
};
fs.mkdirSync(OUT, { recursive: true });
const [, , cmd, only] = process.argv;
let all = 0,
  left = 0;
for (const f of fs.readdirSync(SKY).filter((x) => x.endsWith('.js')).sort()) {
  const P = new URL(f.replace('.js', '.json'), OUT),
    had = fs.existsSync(P) ? JSON.parse(fs.readFileSync(P, 'utf8')) : [],
    L = names(fs.readFileSync(new URL(f, SKY), 'utf8')).map((o) => ({ ...o, ...(had.find((h) => h.name === o.name) ?? {}), line: o.line }));
  fs.writeFileSync(P, '[\n' + L.map((o) => ' ' + JSON.stringify(o)).join(',\n') + '\n]\n');
  const N = L.filter((o) => !o.to);
  all += L.length;
  left += N.length;
  if (cmd === 'left') {
    if (!only || only === f) console.log(f, N.map((o) => `${o.name}:${o.line}`).join(' '));
  } else console.log(f.padEnd(16), `${L.length - N.length}/${L.length}`);
}
console.log('남음', left, '/', all);
