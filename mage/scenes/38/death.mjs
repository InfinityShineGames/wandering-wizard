import { area } from './value.mjs';
const f = (x) => Math.round(x), g = { hunger: 80, thirst: 10, tired: 10, sleepy: 17, cold: 0 };
console.log('배고픔 80, 먹을 것을 모름. 15시간 그대로:', f(area(g, [], 900).A), '· 강에 들어가 4분 뒤 죽음(뒤의 넓이는 없다):', f(area(g, [], 4).A));
const m = { ...g, hunger: 20 }; console.log('멀쩡한 아침 배고픔 20. 15시간 그대로:', f(area(m, [], 900).A), '· 4분 뒤 죽음:', f(area(m, [], 4).A));
