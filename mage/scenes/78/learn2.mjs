// 검토 78 · 초점 1: 지은 것 둘에도 같은 셈으로 배우나. node scenes/78/learn2.mjs [열매|서늘돌] [시간]
import { yard, L as LOOK, B as TRUTH } from '../tmp/kit.mjs';
const r = (v, n = 1) => (v === undefined ? '-' : Math.round(v * 10 ** n) / 10 ** n), T0 = Date.now(), HRS = +(process.argv[3] ?? 8),
  body = (w) => w.own.bodies.read.of(w.k(1)),
  know = (w, re) => Object.entries(w.mind(1).know).filter(([k]) => re.test(k)).map(([k, v]) => { const i = +k.split(' ').filter((x) => /^\d+$/.test(x))[0]; return `${k}(${LOOK[i]?.like ?? '낯선것'}) ${JSON.stringify(Object.fromEntries(Object.entries(v).filter(([, x]) => Math.abs(x) > 0.3).map(([g, x]) => [g, r(x)])))}`; }).join('\n      ');
const J = {
  // 붉은열매: 속은 마와 똑같다. 짝 하나는 먹고 두 시간 뒤에 앓음이 25 는다. 마도 곁에 있다
  열매() {
    for (const late of [0, 2]) {
      const w = yard({ H: 0, x: 5, n: 6, food: ['마'], h: 8, who: { clad: [{ kind: '옷' }], body: { hunger: 45, thirst: 5, sleepy: 5 } }, kinds: (k) => { k.붉은열매 = structuredClone(k.마); }, truth: { 붉은열매: TRUTH.kinds.마 }, more: Array.from({ length: 12 }, (_, i) => ({ kind: '붉은열매', at: { p: [1 + (i % 4) * 0.3, 0, -1 - Math.floor(i / 4) * 0.3] } })) });
      const seen = [], due = []; let n = 0, yam = 0;
      for (let m = 0; m < HRS * 60; m += 5) {
        w.run(300);
        const E = w.did(1).filter((d) => d.do === 'gulp' && d.n > 0.05), G = E.filter((d) => (d.act.what.in ?? d.act.what.like) === '붉은열매'); yam = E.filter((d) => (d.act.what.in ?? d.act.what.like) === '마').length;
        for (; n < G.length; n++) due.push(m + late * 60);
        while (due.length && due[0] <= m) { due.shift(); if (late) w.own.bodies.do.ail(w.k(1), Math.min(90, body(w).sick + 25)); }
        if (m % 60 === 55) seen.push(`${8 + (m + 5) / 60}시 열매${G.length} 마${yam} 앓음${r(body(w).sick, 0)} 배고픔${r(body(w).g.hunger, 0)}`);
      }
      console.log(late ? `\n먹고 ${late}시간 뒤 앓음 +25` : '\n안 앓는 열매', '\n  ', seen.join('\n   '), '\n  아는 것:\n     ', know(w, /^(l )?e /).slice(0, 1400), '\n  앓음을 탓한 것(큰 차례):', Object.entries(w.mind(1).know).filter(([, v]) => Math.abs(v.sick ?? 0) > 0.3).sort((p, q) => Math.abs(q[1].sick) - Math.abs(p[1].sick)).slice(0, 10).map(([k, v]) => k + ' ' + r(v.sick)).join(' / ') || '없음', '\n  물의 앎 그대로:', JSON.stringify(w.mind(1).know['e 10'] ?? null).slice(0, 300), '| 돈 때', Math.round((Date.now() - T0) / 1000));
    }
  },
  // 서늘돌: 34도 한낮. 2m 옆 판돌을 1분마다 5도로 되돌린다. 짝은 그냥 돌(공기와 같은 온도로 둔다)
  서늘돌() {
    for (const cool of [1, 0]) {
      const w = yard({ H: 0, x: 9, n: 3, food: ['마'], h: 11, sky: { air: { day: 34, night: 34 }, wind: 0.5, cover: 0, rain: 0 }, who: { body: { hunger: 5, thirst: 5, sleepy: 5 } }, kinds: (k) => { k.판돌 = { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.5, 0.05, 1] }] }; }, more: [{ kind: '판돌', at: { p: [2, 0, 1] } }] });
      const o = () => w.T.all().find((t) => t.kind === '판돌'), seen = [];
      for (let m = 0; m < HRS * 60; m++) {
        if (cool) { const t = o(); w.own.things.do.turn(t.k, { heat: 5 - (t.s.heat ?? 0) }); }
        w.run(60);
        if (m % 30 === 29) { const a = w.at(1), b = body(w); seen.push(`${r(11 + (m + 1) / 60, 1)}시 돌까지 ${r(Math.hypot(a[0] - 2, a[2] - 1), 1)}m ${w.T.of(w.k(1)).at.pose ?? ''} 더위${r(b.g.heat, 0)} 돌${r(o().s.heat ?? 0, 0)}도 까닭 ${w.mind(1).doing?.what ?? ''}`); }
      }
      const i = LOOK.findIndex((l) => l && l.like === '돌');
      console.log(cool ? '\n찬 돌' : '\n그냥 돌', '\n  ', seen.join('\n   '), '\n  돌과 낯선 것에 대해 아는 것:\n     ', know(w, new RegExp(`^(l )?[nupo] (\\d{6,}|${i})( |$)`)).slice(0, 1600), '| 돈 때', Math.round((Date.now() - T0) / 1000));
    }
  },
};
for (const n of [process.argv[2] ?? '열매']) { console.log(`== ${n}`); try { J[n](); } catch (e) { console.log('멎음', e.stack.slice(0, 500)); } }
