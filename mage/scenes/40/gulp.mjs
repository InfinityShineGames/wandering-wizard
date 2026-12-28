// 불붙은 것을 삼켜 본 판: 정말 삼켰나, 그리고 저장소의 앎에 그런 줄이 있나
import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url))), K = JSON.parse(fs.readFileSync(new URL('../../engine/0-land/brook/truth.json', import.meta.url))).kinds;
for (const b of d.body.filter((b) => b.do === 'gulp')) { const l = d.look[b.b]; if (l.lit || !K[l.like].eat) console.log('삼키기 줄:', l.like, l.lit ? '불붙음' : '', l.wet ? '젖음' : '', '삼키는 데', b.sec, '초', JSON.stringify(b.l)); }
