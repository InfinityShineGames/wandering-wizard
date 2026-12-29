// 하루-8을 다시 봄: tools/why.mjs 0.3 6 은 이제 불 곁을 안 지나서 옷에 불이 안 붙는다. 그래서 잰 것이 아니다. 여기서는 앉아 먹는 이의 옷에 정말 불을 놓고 다섯 분을 본다
// 짝: 불을 안 놓으면 벗지 않는다 · 옷이 아니라 3m 밖의 토막에 놓으면 벗지 않는다. node scenes/V/cloth.mjs
import { place, body, hurt, acts, r } from '../due/kit.mjs';
const yams = [0, 1, 2].map((i) => ({ kind: '마', at: { p: [0.7, 0, 0.2 * i] } }));
for (const [what, o] of [['옷에 불(10초 뒤)', { cloth: 10 }], ['옷에 불(40초 뒤, 먹는 중)', { cloth: 40 }], ['옷에 불(누워 쉬는 중)', { cloth: 10, pose: 'lie', hunger: 5 }], ['불 없음', {}], ['3m 밖 토막에 불', { log: 1 }]]) {
  const w = place({ first: [...yams, { kind: '디딤나무', at: { p: [3, 0, 0] } }], h: 12, who: { at: { pose: o.pose ?? 'sit' }, clad: [{ kind: '옷' }], body: { hunger: o.hunger ?? 60 } }, lit: o.log ? [['디딤나무', 0]] : [] }), L = [];
  let off = null, end = null;
  for (let s = 0; s < 420; s += 10) {
    if (o.cloth === s) { const k = w.T.all().find((q) => q.kind === '옷').k; w.own.things.do.turn(k, { heat: 500 }); w.own.fire.do.light({ k, t: w.own.time.read.now() }); }
    w.run(10);
    const c = w.T.all().find((q) => q.kind === '옷'), b = body(w), on = !!c && c.at.on === w.k(1) || !!c && c.at.worn !== undefined;
    if (!on && off === null) off = s + 10;
    if (b.died !== undefined || b.dead) end ??= s + 10;
    if (s % 30 === 0) L.push(`${s + 10}초 ${JSON.stringify(c?.at ?? '없음').slice(0, 60)} 다침 ${hurt(w)} 아픔 ${r(w.mind(1).self.g.hurt ?? 0, 0)}`);
  }
  console.log(`${what}: 벗은 때 ${off ?? '안 벗음'} · 숨진 때 ${end ?? '없음'} · 다침 ${hurt(w)} · 한 일 ${acts(w, 14)}`);
  if (process.argv[2]) console.log('   ' + L.join('\n   '));
}
