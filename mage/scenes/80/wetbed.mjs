// 누운 채 볼일을 보면 그 물이 어디로 가나: 몸 · 옷 · 침대 · 땅에 저마다 몇 kg, 그 뒤 추위. node scenes/80/wetbed.mjs [분] [옷 0/1] [어디 lie/sit/bedless] [도] [시작 시] [침대에 밴 물 0 ~ 1]
import { man, rest, pose } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
import { K } from '../tmp/kit.mjs';
const [min = 60, clad = 1, how = 'lie', T0 = 12, H0 = 22, soaked = 0] = process.argv.slice(2);
const kinds = Object.fromEntries(['침대', '옷', '양동이', '뒷거름', '오줌'].map((k) => [k, structuredClone(K.kinds[k])]));
const V = { act: { do: 'part', how: 'drop', what: { gut: 1 } } };
const go = (void1) => {
  const w = scene(how === 'ground' ? [] : [{ kind: '침대', at: { p: [0, 0, 0] }, ...(+soaked ? { s: { wet: +soaked } } : {}) }], { sky: { air: { day: +T0, night: +T0 }, wind: 0 }, more: { top: { start: H0 * 3600 }, kinds, mats: structuredClone(K.mats) }, people: [man(1, [0, 0, 0], { at: how === 'ground' ? { pose: 'lie' } : { bed: 0 }, clad: +clad ? [{ kind: '옷' }] : [], body: { hunger: 10, thirst: 10, tired: 5, sleepy: 5, gut: 90 } })], plans: { 1: [[pose(how === 'sit' ? 'sit' : 'lie'), ...(void1 ? [V] : []), rest(1e7)]] } });
  const k = w.k(1), T = w.own.things.read, wet = (o) => (o.s.wet ?? 0) * T.sips(o.k);
  const row = (m) => { const b = w.own.bodies.read.of(k); console.log(void1 ? '눔' : '안 눔', m + '분', T.pose(k), T.at(k, w.own.time.read.now()).p.map((v) => v.toFixed(2)).join(), '몸', wet(T.of(k)).toFixed(3) + '/' + T.sips(k).toFixed(2), T.worn(k).map((o) => o.kind + ' ' + wet(o).toFixed(3) + '/' + T.sips(o.k).toFixed(2)).join(), T.all().filter((o) => o.kind === '침대').map((o) => '침대 ' + wet(o).toFixed(3) + '/' + T.sips(o.k).toFixed(2)).join(), '땅', w.own.ground.read.total().toFixed(3), '추위', b.g.cold.toFixed(1), '때', b.g.dirt.toFixed(1), '찬', b.g.full.toFixed(0), T.all().filter((o) => ['오줌', '뒷거름'].includes(o.kind)).map((o) => o.kind + ' ' + T.kg(o.k).toFixed(3) + ' ' + JSON.stringify(o.at)).join(' ; ').slice(0, 0)); };
  for (const m of [0, 1, 10, 30, 60, 120, 240, 480].filter((x) => x <= +min)) { while (w.own.time.read.now() < H0 * 3600 + m * 60 + 1) w.run(m ? 20 : 1); row(m); }
};
go(1); go(0);
