// 검토 68: 붙들어 둔 답 가운데 저를 바꾸는 것을 안 묻는 데. 줄곧 산 세계의 답과, 그 자리에서 저장해 이은 세계의 답을 견준다. 같아야 한다
// node scenes/68/stale.mjs [엔진 폴더]
// 짐작(돌리기 앞): 바람을 버틴 줄 아는 막대는 썩어도 안 넘어가다가 이으면 부러진다 · 빻은 낟알 더미를 지나는 빛은 옛 굵기로 센다 · 자리를 이어받은 불빛은 옛 불의 번호를 쥔다
import { pathToFileURL } from 'node:url';
const E = process.argv[2] ? pathToFileURL(process.argv[2].replace(/\/?$/, '/')).href : '../../engine/';
const { scene } = await import(E + 'test/kit4.js'), { steady } = await import(E + 'test/skies.js');
const J = (x) => JSON.parse(JSON.stringify(x)), pick = (process.argv[3] ?? '막대,낟알,불빛').split(',');
const kinds = { 막대: { mat: '나무', parts: [{ rod: [[0, 0, 0], [0, 3, 0]], r: 0.01 }] }, 낟더미: { mat: '낟알', flows: 1, fill: 0.6 } };
const top = (wind, S) => ({ start: 36000, sky: steady({ wind }), first: S.map((s) => ({ s })) });
if (pick.includes('막대'))
  for (const [name, d, wind] of [['성한 막대 · 바람 9', {}, 9], ['썩은 막대 · 바람 9', { rot: 0.9 }, 9], ['썩은 막대 · 바람 1', { rot: 0.9 }, 1], ['밑동을 구 할 벤 막대 · 바람 9', { cut: 0.9 }, 9], ['불에 구 할 탄 막대 · 바람 9', { burnt: 0.65 }, 9]]) {
    const F = [{ kind: '막대', at: { p: [0, -0.4, 0] } }], mk = (saved, s0 = {}) => scene(F, { saved, more: { kinds, top: top(wind, [s0]) } }), a = mk();
    a.run(600);
    if (Object.keys(d).length) a.own.things.do.turn(a.find('막대').k, d.cut ? { work: { 'cut:0:-1.1': d.cut * a.bench.from.need(a.find('막대').k, 0) } } : d);
    a.run(600);
    const b = mk(J(a.save())), say = (w) => w.own.things.read.all().filter((o) => o.kind === '막대').map((o) => `${o.shape ? '부러진 도막' : '온전'} 높이 ${w.own.things.read.at(o.k, 0).p[1].toFixed(2)} 기운 ${(w.own.things.read.at(o.k, 0).q[0] ** 2 + w.own.things.read.at(o.k, 0).q[2] ** 2).toFixed(2)}`).join(' / ');
    a.run(1800); b.run(1800);
    console.log(`${name}: 산 것 [${say(a)}] · 이은 것 [${say(b)}]`, JSON.stringify(a.save()) === JSON.stringify(b.save()) ? '같다' : '다르다');
  }
if (pick.includes('낟알')) {
  const mk = (saved) => scene([{ kind: '낟더미', n: 3, at: { p: [0, 0, 0] } }], { saved, more: { kinds, top: top(1, [{}]) } }), a = mk(), P = [[-0.5, 0.02, 0], [0.5, 0.02, 0]];
  a.run(60);
  const see = (w) => w.bench.from.between.passes(P[0], P[1], { sky: 1 }), was = see(a);
  a.own.things.do.turn(a.find('낟더미').k, { fine: 20000 });
  const b = mk(J(a.save()));
  console.log('낟알 더미를 지나는 빛: 빻기 앞', was, '· 빻은 뒤 산 것', see(a), '· 이은 것', see(b), '굵기(m)', a.own.things.read.grain(a.find('낟더미').k));
}
if (pick.includes('불빛')) {
  const mk = (saved) => scene([{ kind: '가지', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: [0, 0.16, 0] } }], { saved, more: { top: top(0, [{}, {}]) } }), a = mk();
  a.run(1);
  const [x, y] = a.own.things.read.all().filter((o) => o.kind === '가지').map((o) => o.k), F = a.own.fire.do, T = a.own.things.do, t = () => a.own.time.read.now();
  T.turn(x, { heat: 600 }); F.light({ k: x, t: t() }); a.bench.from.burn.lights();
  F.out(x); T.turn(x, { heat: -600 }); T.turn(y, { heat: 600 }); F.light({ k: y, t: t() });
  const L = a.bench.from.burn.lights(), b = mk(J(a.save())), M = b.bench.from.burn.lights();
  console.log('불빛: 지금 타는 것', y, '산 것', JSON.stringify(L), '이은 것', JSON.stringify(M));
}
