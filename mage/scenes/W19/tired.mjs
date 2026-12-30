// 지친 이가 남을 건지러 들어가면 둘 다 사나. node scenes/W19/tired.mjs
import { save } from './save.mjs';
for (const far of [3, 8]) for (const tired of [60, 85, 95, 99, 100]) for (const know of [1, 0]) { const r = save({ far, tired, know, sec: 400 }); console.log(far, '지침', tired, know ? '아는' : '남', '구함', r.구함, '그이', r.그이, '나', r.나, '물에', r.물에, '외침', r.외침); }
