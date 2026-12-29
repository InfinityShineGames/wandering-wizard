// 몸짓마다 실리는 버틸 양(act.bear): 불붙은 가지를 쥐고 가서 들고 있다 놓는 차례에 얼마가 실리나. 의지와 지친 만큼이 끝을 정한다. node scenes/N/bear3.mjs
import { yard, RAW } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
import { forget } from '../../engine/2-mind/once.js';
const w = yard({ n: 2, food: ['마'], H: 0.01, h: 20 });
const m = w.mind(1), life = compared.get(m).P.find((p) => p.name === 'life');
const { like, ...look } = RAW.look[19];
const acts = [{ act: { do: 'join', how: 'grip', what: { p: [1, 0, 1], like } } }, { act: { do: 'go', path: [[1, 0, 9]] } }, { act: { do: 'rest' }, for: 60 }, { act: { do: 'join', how: 'lay', what: { hand: m.self.hands.length }, to: { p: [1, 0, 9] } } }, { act: { do: 'rest' }, for: 60 }];
const show = (t) => console.log(t, life.bear(m, acts).map((o) => o.act.do + ' ' + (o.act.bear ?? 0)).join(' / '));
m.more.push({ id: 999, like, p: [1, 0, 1], q: [0, 0, 0, 1], n: 1, t: m.t, look });
for (const [의지, tired] of [[0.5, 0], [1, 0], [1, 80], [0, 0]]) { m.nature = { ...m.nature, 의지 }; m.self = { ...m.self, g: { ...m.self.g, tired } }; forget(m); show(`불붙은 가지를 쥐고 8m 가서 1분 들고 있다 놓고 1분: 의지 ${의지} 지침 ${tired} →`); }
// 닿는 그 초에 놓쳐 본 이: 1초에 100 오르더라고(한 시간으로는 360000) 안다. 그제야 끝(의지 × 안 지친 몫)이 드러난다
for (const k of Object.keys(RAW.look).filter((i) => RAW.look[i].like === like && RAW.look[i].lit)) m.know['n ' + k + ' 0'] = { hurt: 360000 };
m.kv = (m.kv ?? 0) + 1;
for (const [의지, tired] of [[0.5, 0], [1, 0], [1, 80]]) { m.nature = { ...m.nature, 의지 }; m.self = { ...m.self, g: { ...m.self.g, tired } }; forget(m); show(`닿는 초에 100 오르더라고 아는 이: 의지 ${의지} 지침 ${tired} →`); }
m.nature = { ...m.nature, 의지: 1 }; const { like: l0, ...look0 } = RAW.look.find((l) => l.like === like && !l.lit); m.more.at(-1).look = look0; forget(m); show('그대로: 안 붙은 가지 →');
