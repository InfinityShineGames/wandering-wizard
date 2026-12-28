// 끝만 쥔 혼자, 함께 든 채 잠들거나 지침, 저장해 잇기와 번호 바꾸기
import { run } from './lift.mjs';
import { world, man, rest, go, grip, drop, pose } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
run({ n: 1, X: [1.8], dirs: [[0, 3]], name: '혼자 끝(1.8m)만 쥠 34kg' });
run({ n: 1, X: [1.95], strong: [30], kind: '들보', dirs: [[0, 3]], name: '센 이 혼자 들보 끝 101kg' });
run({ n: 2, X: [1.0, 1.8], dirs: [[0, 3], [0, 3]], name: '둘이 한쪽 끝에만 34kg' });
run({ n: 3, X: [0.6, 1.2, 1.8], kind: '들보', dirs: [[0, 3], [0, 3], [0, 3]], name: '셋이 한쪽에만 101kg' });
const A = [[-4, 0], [0, 4], [4, 0]];
const S = (w) => JSON.stringify(w.save().own);
const pos = (w) => JSON.stringify(['서까래'].flatMap((k) => w.show(k)).concat([1, 2, 3].map((k) => w.at(k))));
const a = run({ n: 3, dirs: A, sec: 9, name: '앞 9초' }), s = a.save(), b = run({ n: 3, dirs: A, sec: 1, name: '이어 1초', saved: s });
a.run(15); b.run(14);
console.log('저장 같나', S(a) === S(b), pos(a).slice(0, 200));
const p = [0, 1, 7, 13].map((salt) => pos(run({ n: 3, dirs: A, sec: 20, name: '번호 ' + salt, salt }))); console.log('번호 같나', new Set(p).size);
