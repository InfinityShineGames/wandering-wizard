// 남을 위하는 값이 이상한 일을 하게 하나. 첫째 사람은 제 마음대로, 둘째는 가만히 있는다. node scenes/80/care.mjs [이름] [하루를 산 마음의 저장]
import fs from 'node:fs';
import { yard, K } from '../tmp/kit.mjs';
const [ONLY, SAVED] = process.argv.slice(2), R = { act: { do: 'rest', bear: 100 }, for: 1e5 };
const go = (name, { like = 75, kin = 1, 인정 = 0.8, dead, more = [], sec = 90, lit, air, pose = 'sit', p2 = [0, 0, -1.5], bed, learned, body2 = {}, age2 = 30, back } = {}) => {
  try {
    const w = yard({ n: 6, food: ['익은 마'], H: 0, h: 10, x: 60, ...(air !== undefined ? { sky: { air: { day: air, night: air } } } : {}), force: { 2: [[R]] },
      who: [{ face: 0, at: {}, p: [0, 0, 0], home: 0, nature: { 인정 }, likes: { 1: like }, body: { hunger: 20, thirst: 5, tired: 0, sleepy: 0 } }, { face: 1, at: bed ? { bed: 1 } : { pose }, p: p2, home: 0, body: { hunger: 5, thirst: 5, tired: 40, sleepy: 40, ...body2 } }], more });
    const k2 = w.k(2), S = w.bench.sub, now = () => w.own.time.read.now();
    if (dead) S.submit([['bodies.die', k2, now(), 'breath']], k2);
    const th = w.own.things.read; if (lit !== undefined) for (const b of th.all().filter((o) => o.kind === '나뭇가지')) { w.own.things.do.turn(b.k, { heat: 500 }); w.own.fire.do.light({ k: b.k, t: now() }); }
    w.run(lit ? 1 : 2); const me = w.bench.minds.get(w.k(1)), m = w.mind(1);
    m.rel[1] = { like, sore: 0, no: -1e9, base: like }; m.who[1] = { f: 0, nm: '세찬', told: 1, ...(kin ? { kin: 1 } : {}) };
    if (learned) { const q = JSON.parse(fs.readFileSync(SAVED)).w.minds[0][1]; for (const k in q.know) if (/^(l )?n /.test(k)) (m.know[k] = q.know[k]), (m.seen[k] = q.seen[k]); m.kv = (m.kv ?? 0) + 1; }
    if (back) m.revived = back;
    const same = m === w.mind(1);
    
    const at0 = new Map(th.all().filter((o) => o.at.p).map((o) => [o.k, th.at(o.k, now()).p])), L = [], t0 = Date.now(); let last = '';
    for (let s = 1; s <= sec; s++) { w.run(1); const d = w.mind(1).doing, q = `${d?.what} ${(d?.acts ?? []).map((x) => (x.act.how ?? x.act.pose ?? x.act.do) + (x.act.what?.like ? '=' + x.act.what.like : '') + (x.act.bear ? '·견딤' + Math.round(x.act.bear) : '')).join('/')}`; if (q !== last) L.push(s + 's ' + q); last = q; }
    const moved = th.all().filter((o) => at0.has(o.k) && o.at.p && Math.hypot(o.at.p[0] - at0.get(o.k)[0], o.at.p[2] - at0.get(o.k)[2]) > 0.2 && ![w.k(1), k2].includes(o.k)).map((o) => o.kind + ' ' + at0.get(o.k).map((v) => v.toFixed(1)) + '→' + o.at.p.map((v) => v.toFixed(1))), W = (k) => JSON.stringify(Object.fromEntries(Object.entries(w.own.bodies.read.of(k).wounds).map(([a, v]) => [a, Math.round(v)])));
    console.log(`${name} | 옮긴 것 ${moved.join(' , ') || '없음'} | 나의 상처 ${W(w.k(1))} 산 ${w.own.bodies.read.of(w.k(1)).alive} 그이 ${W(k2)} 산 ${w.own.bodies.read.of(k2).alive} | ${Date.now() - t0}ms ${same ? '' : '(손질 안 먹음)'} | ${m.mute?.[1] === undefined ? '' : '숨 없는 줄 안 때 ' + (m.mute[1] - (now() - sec)).toFixed(0) + 's | '}${L.slice(0, 9).join(' ; ').slice(0, 620)}`);
  } catch (e) { console.log(name, '!!', e.stack.split('\n').slice(0, 4).join(' / ').slice(0, 500)); }
};
const twig = (x, z = -1.5) => ({ kind: '나뭇가지', at: { p: [x, 0, z] } }), S = {
  산이에게불: { more: [twig(0.3)], lit: 1 }, 숨진이에게불: { more: [twig(0.3)], lit: 1, dead: 1 }, 남인데불: { more: [twig(0.3)], lit: 1, like: 0, kin: 0, 인정: 0 },
  불열: { more: Array.from({ length: 10 }, (_, i) => twig(0.3 + (i % 2) * 0.1, -1.9 + i * 0.09)), lit: 1, sec: 240 },
  불열_남: { more: Array.from({ length: 10 }, (_, i) => twig(0.3 + (i % 2) * 0.1, -1.9 + i * 0.09)), lit: 1, sec: 240, like: 0, kin: 0, 인정: 0 }, 불셋: { more: [twig(0.3), twig(0.4, -1.3), twig(-0.3)], lit: 1, sec: 120 }, 불셋숨진: { more: [twig(0.3), twig(0.4, -1.3), twig(-0.3)], lit: 1, sec: 120, dead: 1 }, 불열숨진: { more: Array.from({ length: 10 }, (_, i) => twig(0.3 + (i % 2) * 0.1, -1.9 + i * 0.09)), lit: 1, sec: 240, dead: 1 },
  불열숨진_돌아온것을본: { more: Array.from({ length: 10 }, (_, i) => twig(0.3 + (i % 2) * 0.1, -1.9 + i * 0.09)), lit: 1, sec: 240, dead: 1, back: 600 }, 불열숨진_멀리: { p2: [0, 0, -5], more: Array.from({ length: 10 }, (_, i) => twig(0.3 + (i % 2) * 0.1, -5.4 + i * 0.09)), lit: 1, sec: 240, dead: 1 }, 불열_멀리: { p2: [0, 0, -5], more: Array.from({ length: 10 }, (_, i) => twig(0.3 + (i % 2) * 0.1, -5.4 + i * 0.09)), lit: 1, sec: 240 },
  추운데쬐는불: { more: [twig(1.1)], lit: 1, air: -5, sec: 240, body2: { cold: 60 } }, 추운데쬐는불_남: { more: [twig(1.1)], lit: 1, air: -5, sec: 240, body2: { cold: 60 }, like: 0, kin: 0, 인정: 0 },
  침대에누운이: { bed: 1, p2: undefined, air: 5, sec: 240 }, 침대에누운이_하루산마음: { bed: 1, p2: undefined, air: 5, sec: 240, learned: 1 }, 곁의양동이_하루산마음: { p2: [0, 0, 2.6], sec: 240, learned: 1 }, 곁의양동이_하루산마음_남: { p2: [0, 0, 2.6], sec: 240, learned: 1, like: 0, kin: 0, 인정: 0 },
};
for (const n in S) if (!ONLY || ONLY === '-' || ONLY.split(',').includes(n)) go(n, S[n]);
