import { scene, say, man, rest, grip, lay, wear, world, pose, yard, live, one } from './k.mjs';
import { load } from '../../engine/0-land/load.js';
const { truth: B, known: K } = load('brook'), { truth: T, known: KH } = load('hill');
{ // 누운 사람 위에 천
  const cloth = { mat: '천', parts: [{ block: [0, 0.02, 0], h: [0.3, 0.02, 0.3] }] };
  for (const who of [1, 0]) {
    const w = scene([{ kind: '홑천', at: { p: [0.4, 0, 0.3] } }, ...(who ? [] : [{ kind: '판자', at: { p: [0, 0, 0.9] } }])], { people: [man(1, [0, 0, 0]), ...(who ? [man(2, [0, 0, 1.4], { at: { p: [0, 0, 1.4], pose: 'lie', dir: [0, 1] } })] : [])], plans: { 1: [[grip([0.4, 0.02, 0.3], '홑천'), lay(0, { p: [0, 0.25, 0.9] })], [rest(1e6)]], 2: [[pose('lie'), rest(1e6)]] }, more: { kinds: { 홑천: cloth, 판자: { mat: '나무', parts: [{ block: [0, 0.1, 0], h: [0.3, 0.1, 0.8] }] } } } });
    w.run(20); say('천을 놓기', who ? '누운 사람 위' : '널 위', JSON.stringify(w.show('홑천')));
  }
}
{ // 화로 위에 올린 마. 도구의 세계와 이 땅의 법
  const pit = KH.kinds.화로.pit.p, b = KH.kinds.화로.parts;
  const hot = T.kinds.화로.hearth; say('화로', JSON.stringify(hot), JSON.stringify(KH.kinds.화로.pit));
  for (const [n, turns] of [['도구(turns 없음)', []], ['이 땅의 법', T.turns]]) {
    const w = scene([{ kind: '화로', at: { p: [0, 0, 0] } }, { kind: '나뭇가지', at: { p: pit } }, { kind: '나뭇가지', at: { p: [pit[0] + 0.1, pit[1], pit[2]] } }, { kind: '마', at: { p: [pit[0] - 0.25, 0.3, pit[2]] } }], { more: { kinds: KH.kinds, truth: T.kinds, top: { turns, first: [{}, { s: { burnt: 0.75 } }, { s: { burnt: 0.75 } }, {}] } } });
    for (const o of w.T.all().filter((o) => o.kind === '나뭇가지')) w.own.fire.do.light({ k: o.k, t: w.own.time.read.now() });
    try { for (const s of [600, 1800, 1200]) { w.run(s); say('화로의 마', n, s, JSON.stringify(w.T.all().filter((o) => !['화로', '나뭇가지'].includes(o.kind)).map((o) => [o.kind, +o.n.toFixed(2), Math.round(o.s.heat ?? 0), 'done', +(o.s.done ?? 0).toFixed(2), 'burnt', +(o.s.burnt ?? 0).toFixed(2)]))); } } catch (e) { say(n, 'ERR', e.message.slice(0, 200)); }
  }
}
{ // 볕에 둔 나물 이틀: 도구의 세계에는 볕의 법이 있나
  for (const [n, turns] of [['도구(turns 없음)', []], ['이 땅의 법', load('river').truth.turns]]) {
    const L = yard('river', { first: [{ kind: '나물', n: 1, at: { p: [1, 0, 1] } }], people: [one(1, [-5, 0, -5])] });
    L.truth = { ...L.truth, turns };
    const w = live(L, { plans: { 1: [[rest(1e7)]] } }); w.run(30 * 3600); say('볕의 나물 30시간', n, '나물', w.many('나물'), '마른 나물', w.many('마른 나물'));
  }
}
