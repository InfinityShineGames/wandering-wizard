// 검토 42(52번)의 뒤집은 짝. node pairs.mjs <이름>. 지금 떨어지는 것만 두었다
import { yard, line, g, know, L, RAW, K } from '../51/kit.mjs';
import { make as lore } from '../../engine/2-mind/lore.js';
const say = (ok, ...a) => console.log(ok ? '붙음' : '떨어짐', ...a);
const until = (w, f, H, each = 5) => { w.run(1); for (let t = 0; t < H * 3600; t += each) { if (f(w.mind(1))) return t / 60; w.run(each); } return Infinity; };
const at = (id) => L.findIndex((l) => l.like === id && !l.lit && !l.wet);
const P = {
  // 까닭: 할 일이 두 걸음인가. 양동이를 쥐는 데까지는 뜻대로 됐다. 물 떠 오기가 안 된 일로 적히면 떨어진다
  두걸음: () => {
    const w = yard({ H: 0, n: 0, food: [], who: { body: { hunger: 5, thirst: 15 } } });
    const got = until(w, (m) => m.self.hands.some((q) => q.like === '양동이'), 1), k = 'for{"near":"개울물"}';
    w.run(30); const bad = w.mind(1).tried[k]; const full = until(w, (m) => m.self.hands.concat(m.more ?? []).some((q) => q.like === '양동이' && ((q.in ?? q.look?.in) ?? []).some((c) => c.n > 0.5)), 2);
    say(!bad, '쥔 때', got.toFixed(1), '분 · 쥐자마자 적힌 안 된 수', bad?.k ?? 0, '· 쥐고 나서 물이 담기기까지', full.toFixed(1), '분');
  },
  // 까닭: 가진 먹을 것의 수. 한 끼를 몇 번에 나눠 먹나. 같은 배고픔이면 앞에 든 것을 한두 번에 먹어야 한다
  조금씩: () => {
    for (const n of (process.env.N ? [+process.env.N] : [6, 60])) { const w = yard({ H: 0.4, n, food: ['구운 마'], who: { body: { hunger: 70, thirst: 5 } } }); const D = w.did(1).filter((d) => d.act.do === 'gulp' && d.act.what.like !== '개울물').map((d) => +d.n.toFixed(2)); say(D.length <= 4, n + '개일 때 먹은 몸짓', D.length, '번', D.join(' '), '배고픔', g(w).hunger); }
  },
  // 까닭: 누울 데가 물속인가. 떨고 있는 밤에 개울 바닥에 누워 본다
  물속눕기: () => {
    for (const fear of [0, 0.5, 1]) { const w = yard({ H: 0, h: 20, n: 2, who: { nature: { 겁: fear }, body: { cold: 70 } } }); const S = []; let last = '';
      for (let t = 0; t < 2 * 3600; t += 5) { w.run(5); const m = w.mind(1), d = m.doing ?? {}, s = d.what + d.t; if (s !== last) { last = s; if (d.what === '숨') S.push('숨'); else if (d.key?.try === 'u 2') S.push('물에 눕기'); } }
      say(!S.length, '겁', fear, '물에 눕기', S.filter((s) => s !== '숨').length, '번 · 숨 막혀 일어서기', S.filter((s) => s === '숨').length, '번 · 끝 추위', g(w).cold, '앓음', Math.round(w.mind(1).self.sick)); }
  },
  // 까닭: 추위. 덜 춥다고 아는 침대와 아무 덕도 모르는 마 더미가 다 곁에 있다. 어디에 눕나
  모르는자리: () => {
    for (const cold of [0, 70]) { const w = yard({ H: 0, h: 21, n: 2, who: { p: [-2.6, 0, 3.9], body: { hunger: 5, thirst: 5, sleepy: 50, cold } } }), S = []; let last = '';
      for (let t = 0; t < 3600; t += 5) { w.run(5); const m = w.mind(1), d = m.doing ?? {}, s = d.what + d.t; if (s !== last) { last = s; if (d.key?.pose === 'lie') S.push(d.key.try ? '해 보기 ' + d.key.try : '아는 데'); } }
      say(S[0] === '아는 데', '추위', cold, '눕는 차례', S.join(' → '), '· 끝 추위', g(w).cold); }
  },
  // 까닭: 겁. 하나도 안 닮은 먹을 것뿐이고 배가 고프다. 겁이 많으면 늦게 입에 대야 한다
  겁: () => {
    const f = (fear) => { const w = yard({ H: 0, n: 6, food: ['마'], kinds: (k) => Object.assign(k.마, { see: ['알록달록', '쓴내'], mat: '돌' }), who: { nature: { 겁: fear }, body: { hunger: 80, thirst: 5 } } }); const t = until(w, () => w.did(1).some((d) => d.act.do === 'gulp' && d.act.what.like === '마'), 3); return [t, w.did(1).length, g(w).hunger]; };
    const [a, b] = [f(0), f(1)]; say(b[0] > a[0], '처음 입에 대기까지 겁 0', a[0].toFixed(1), '분 · 겁 1', b[0].toFixed(1), '분 · 그때 배고픔', a[2], b[2]);
  },
  // 까닭: 그 느낌이 저절로 금세 풀리나. 서 있으면 한 시간에 15 풀리는 배김을, 누워서 재어 하루에 7.5 풀린다고 센다
  배김: () => {
    for (const [sore, bad] of [[0, 1], [60, 0], [60, 1]]) { const w = yard({ H: 0, n: 20, food: ['구운 마'], who: { body: { hunger: 45, thirst: 5, sore } }, mut: (l) => bad && l.body.find((r) => r.b === 1 && r.do === 'gulp').l.push({ what: 'sore', rate: 1.25, for: 14400 }) }); const t = until(w, () => w.did(1).some((d) => d.act.do === 'gulp' && d.act.what.like === '구운 마'), 4, 30); say(t < 60, '배김', sore, bad ? '먹으면 5 배긴다고 앎' : '그런 앎 없음', '· 처음 먹기까지', t.toFixed(0), '분 · 그때 배고픔', g(w).hunger, '배김', g(w).sore); }
  },
  // 까닭: 한 번에 삼킨 만큼. 처음 보는 흐르는 것을 0.4 마시고 안 것이, 같은 것 8 앞에서도 이어지나
  새물: () => {
    const kinds = structuredClone(K.kinds); kinds.개울물.see = ['맑음', '흐름', '쇠내']; const C = { kinds, form: () => ({ boxes: [{ c: [0, 0, 0], e: [0.1, 0.1, 0.1] }] }) }, A = lore(C, RAW);
    const I = [0.24, 0.42, 1.2, 8, 60].map((n) => [n, A.same(A.kin({ like: '개울물', n, look: {} }).i)]); say(new Set(I.map((x) => x[1])).size === 1, '같은 물의 이름표', I.map((x) => x.join('kg → ')).join(' · '));
  },
};
const t = Date.now(); for (const k of process.argv[2] ? process.argv.slice(2) : Object.keys(P)) { console.log('# ' + k); try { P[k](); } catch (e) { console.log('못 돌림', e.message, e.stack.split('\n')[1]); } } console.log('걸린 초', ((Date.now() - t) / 1000).toFixed(1));
