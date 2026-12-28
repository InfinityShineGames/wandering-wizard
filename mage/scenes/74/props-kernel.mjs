// 검토 74-1: 땅에 누운 1.5kg 나뭇가지를 세 데가 받친다. 반 길이의 끝자리 하나만 다르게 준다. 셈만 본다(세계를 안 만든다). node scenes/74/props-kernel.mjs
import { props } from '../../engine/0-kernel/strain.js';
for (const l of [0.36, 0.36000000000000004, 0.3600000000000001, 0.36000000001, 0.3601]) for (const kg of [1.511, 1.534, 1.566]) console.log(`반 길이 ${l} 무게 ${kg}kg: 받치는 힘 ${JSON.stringify(props(l, [-0.36, 0, 0.36], [], (9.8 * kg) / (2 * l))?.map((v) => +v.toPrecision(4)))} (더하면 ${(9.8 * kg).toFixed(1)}N 이어야 한다)`);
