// 처음 기억 도구의 모습 가짓수와 판 수
import { make, states } from '../../tools/raise.mjs';
const R = make('brook'), t = Date.now(), S = states(R);
console.log('모습', S.length, 'as', JSON.stringify(S.reduce((s, o) => ((s[o.as] = (s[o.as] ?? 0) + 1), s), {})), '판(5놓임)', S.length * S.length * 5, (Date.now() - t) / 1000 + '초');
