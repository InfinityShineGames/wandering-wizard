// 앎만 바꿔 하는 일이 바뀌나: 사흘째에 볼일의 믿음을 처음 것으로 되돌린 짝
import { yard, line, g } from './kit.mjs';
for (const back of [0, 1]) {
  const w = yard({ H: 54, who: { nature: { 성미: 0.5 } } }), m = w.mind(1), a = [Math.round(m.self.g.full), line(w).part, m.know['s part']?.full];
  if (back) { m.know['s part'] = { ...m.know['s part'], full: -61 }; m.kv++; }
  w.run(12 * 3600);
  console.log(back ? '되돌림' : '그대로', '60시', ...a, '→ 72시 급함', Math.round(w.mind(1).self.g.full), '볼일', line(w).part);
}
