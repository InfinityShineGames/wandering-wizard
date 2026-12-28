// 검토 70: 한 번의 부딪힘에 붙인 번호가 겹치나. 다 쓴 것이 빠진 뒤에 새로 적히면
import { make } from '../../engine/1-world/1-own/blows.js';
const B = make(), J = () => B.read.all().map((b) => `${b.on}:${b.J}(번호 ${b.pair})`).join('  ');
B.do.put({ on: 1, J: 100, P: 1 }, { on: 2, J: 100, P: 1 });
B.do.put({ on: 3, J: 100, P: 1 }, { on: 4, J: 100, P: 1 });
console.log('둘 부딪힘      ', J());
B.do.spend(1); B.do.spend(2);
console.log('첫 것이 부러짐  ', J());
B.do.put({ on: 5, J: 100, P: 1 }, { on: 6, J: 100, P: 1 });
console.log('새로 부딪힘    ', J());
B.do.spend(5, B.read.all().findIndex((b) => b.on === 5), 0.1);
console.log('새것만 0.1 남김', J());
