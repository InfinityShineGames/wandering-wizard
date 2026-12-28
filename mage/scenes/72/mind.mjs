// 검토 72(대원칙) 초점 2 · 3의 짝: 까닭 하나만 뒤집어 고른 것이 바뀌나, 마음이 이름과 자료의 칸을 읽나. node scenes/72/mind.mjs [이름의 한 토막 …]. 엔진은 읽기만 한다
// 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다
import { yard, K, B, L as LOOK } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
const r = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n,
  say = (...a) => console.log(' ', ...a),
  now = (w) => w.own.time.read.now(),
  acts = (w, n = 10) => { const L = []; for (const d of w.did(1)) { const s = (d.do === 'join' || d.do === 'part' ? d.how : d.do) + (d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : '') + (d.no ? '!' : ''); if (/^go/.test(s)) continue; L.at(-1)?.[0] === s ? L.at(-1)[1]++ : L.push([s, 1]); } return L.slice(0, n).map(([s, c]) => s + (c > 1 ? '×' + c : '')).join(' '); },
  /* 세워 두고 조금씩 돌리며 본다 */ watch = (o, sec, step, f) => { const w = yard({ ...o, H: 0 }), L = []; for (let t = 0; t < sec; t += step) { w.run(step); L.push(f(w)); } return [w, L]; },
  share = (L, f) => r(L.filter(f).length / L.length, 2),
  base = { food: [], x: 30, n: 0 };
const P = {
  졸림: ['밤 열 시와 낮 한 시에 침대 곁의 사람. 졸림만 5 · 40 · 80. 짐작: 졸릴수록 오래 눕는다. 졸리지 않으면 밤이어도 안 눕는다', () => {
    for (const h of [22, 13]) for (const s of [5, 40, 80]) {
      const [w, L] = watch({ ...base, h, body: {}, who: { body: { sleepy: s, hunger: 5, thirst: 5, tired: 5 } } }, 3600, 60, (w) => [w.pose(1), w.own.bodies.read.of(w.k(1)).asleep ? 1 : 0]);
      say(h + '시 졸림', s, '| 누운 몫', share(L, (x) => x[0] === 'lie'), '잔 몫', share(L, (x) => x[1]), '|', acts(w, 5), '| 처음 까닭', w.mind(1).doing?.what);
    }
  }],
  불곁: ['밤, 2.2m 옆에 타는 나뭇가지 셋. 공기만 2도 · 14도 · 27도. 짐작: 추우면 불 곁에 있고, 더우면 안 간다', () => {
    for (const T of [2, 14, 27]) {
      const [w, L] = watch({ ...base, h: 21, sky: { air: { day: T, night: T }, wind: 0.5, cover: 0.5, rain: 0 }, more: [0, 1, 2].map((i) => ({ kind: '나뭇가지', at: { p: [2.6, 0.1 * i, -1.5 + 0.02 * i] } })), who: { body: { cold: T < 10 ? 45 : 0, sleepy: 5, hunger: 5, thirst: 5 } }, init: (w) => { for (const o of w.T.all().filter((o) => o.kind === '나뭇가지')) w.own.fire.do.light({ k: o.k, t: now(w) }); } }, 2400, 60, (w) => { const p = w.at(1); return Math.hypot(p[0] - 2.6, p[2] + 1.5); });
      say('공기', T + '도 | 불까지의 거리(분마다 가운데)', r([...L].sort((a, b) => a - b)[L.length >> 1], 2), '가장 가까이', r(Math.min(...L), 2), '| 추위', r(w.own.bodies.read.of(w.k(1)).g.cold), '| 산 불', w.own.fire.read.all?.().length ?? '-', '|', acts(w, 5));
    }
  }],
  물통: ['목마름 60, 개울 없음. 양동이에 물 5kg · 처음부터 빔 · 든 줄 알았는데 못 보는 새 비움(12m 담 너머가 아니라 등 뒤). 짐작: 비었으면 안 가고, 비운 것을 모르면 가 보고 만다', () => {
    for (const how of ['참', '빔', '참(물만 40kg)']) {
      const [w, L] = watch({ ...base, h: 10, more: how === '빔' ? [] : [{ kind: '개울물', n: how === '참' ? 5 : 9, at: { in: 1 } }], who: { body: { thirst: 60, hunger: 5, sleepy: 5 } } }, 900, 30, (w) => { const p = w.at(1); return Math.hypot(p[0], p[2] - 3.5); });
      say(how, '| 양동이까지 가장 가까이', r(Math.min(...L), 2), '| 목마름', r(w.own.bodies.read.of(w.k(1)).g.thirst), '|', acts(w, 6));
    }
  }],
  짐: ['5m 떨어진 데의 마 스물, 배고픔 60. 마의 무게만 한 배 · 열 배 · 서른 배(빽빽함), 그리고 힘만 십분의 일. 짐작: 무거우면 덜 들고 간다', () => {
    for (const [nm, k, strong] of [['한 배', 1, 12], ['열 배', 10, 12], ['서른 배', 30, 12], ['힘 십분의 일', 1, 1.2]]) {
      let kg = 0;
      const [w, L] = watch({ ...base, h: 8, more: Array.from({ length: 20 }, (_, i) => ({ kind: '마', at: { p: [4 + (i % 5) * 0.3, 0, -3 + Math.floor(i / 5) * 0.3] } })), mats: (m) => { m[K.kinds.마.mat].dens *= k; }, who: { strong, body: { hunger: 60, thirst: 5, sleepy: 5 } } }, 2400, 5, (w) => { const h = w.T.held(w.k(1)); if (w.T.of(w.k(1)).at.way) kg = Math.max(kg, h.reduce((s, x) => s + w.T.load(x.k), 0)); return h.reduce((s, x) => s + x.n, 0); });
      say(nm, '| 마 하나', r(w.T.kg(w.T.all().find((o) => o.kind === '마').k), 2) + 'kg | 한 번에 쥔 가장 많은 수', Math.max(...L), '걸으며 든 가장 무거운 짐', r(kg), 'kg |', acts(w, 7));
    }
  }],
  /* 처음 돌린 것은 버렸다: 0시로 적으면 live.js 가 안 적은 것으로 읽어 아침 열 시가 된다. 새벽 1시로 고쳤다 */ 어두움: ['처음 앎에 없던 마가 4m 앞에 놓여 있다. 한낮 · 구름 낀 한밤 · 한밤인데 곁에 불. 짐작: 한밤에는 모르고, 불이 있으면 안다', () => {
    for (const [nm, h, lit] of [['한낮', 12, 0], ['한밤', 1, 0], ['한밤의 불', 1, 1]]) {
      const w = yard({ ...base, H: 0, h, sky: { air: { day: 20, night: 20 }, wind: 0.2, cover: 1, rain: 0 }, more: lit ? [{ kind: '나뭇가지', at: { p: [-2, 0, -1.2] } }] : [], who: { body: { hunger: 50, thirst: 5, sleepy: 5 } }, init: (w) => { w.own.things.do.gain({ kind: '마', n: 1, s: {} }, { p: [-1.4, 0, -1.4] }, 987654321); if (lit) w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '나뭇가지').k, t: now(w) }); } }), L = [];
      for (const t of [2, 60, 600]) { w.run(t); L.push(`${t}초 ${w.mind(1).more.filter((o) => o.n > 0 && /마/.test(o.like)).length}`); }
      say(nm, '| 때', r(now(w) / 3600), '| 눈 둘레의 밝기', r(w.bench.from.see.lit([-1.4, 0.1, -1.4], now(w)), 3), '| 마음이 아는 마의 수', L.join(' · '), '|', acts(w, 5));
    }
  }],
  이름: ['마만 있는 마당에서 네 시간. 「마」라는 이름을 「콩팥」으로 온 세계와 처음 기억에서 함께 바꾼다. 짐작: 하는 일이 글자까지 같다(이름을 뺀 것)', () => {
    const run = (nm) => {
      const w = yard({ food: [nm], n: 10, h: 8, H: 4, kinds: (k) => { if (nm !== '마') { const o = Object.entries(k); for (const x in k) delete k[x]; for (const [a, b] of o) k[a === '마' ? nm : a] = b; } }, truth: { [nm]: B.kinds.마 }, mut: (l) => l.look.forEach((q) => { if (q.like === '마') q.like = nm; }) });
      return w.did(1).map((d) => [d.how ?? d.do, (d.act.what?.like ?? d.act.pose ?? '').replace(nm, '마'), d.sec ?? '', r(d.moved ?? 0, 2)].join(':'));
    };
    const a = run('마'), b = run('콩팥'), i = a.findIndex((x, i) => x !== b[i]);
    say('몸짓', a.length, b.length, '| 처음 갈린 데', i, i >= 0 ? [a.slice(i, i + 3), b.slice(i, i + 3)].map((x) => x.join(' ')).join('  대  ') : '없음');
  }],
  값어치: ['혼자 사는 이의 양동이가 못 보는 새 없어진다. 자료의 값어치(worth) 칸만 3 · 0 · 없음으로 바꾼다. 겪은 것과 쓰는 것은 같다. 짐작: 적힌 칸이 찾나 마나를 정한다', () => {
    say('자료에 적힌 양동이의 값어치', K.kinds.양동이.worth ?? '없음', '| 마', K.kinds.마.worth ?? '없음', '| 옷', K.kinds.옷.worth ?? '없음');
    for (const v of [30, 0]) {
      const w = yard({ food: ['마'], n: 10, h: 8, H: 0, kinds: (k) => { k.양동이.worth = v; } });
      w.run(600);
      const o = w.T.all().find((o) => o.kind === '양동이'), had = o ? JSON.stringify(o.at).slice(0, 40) : '-';
      if (o) w.own.things.do.lose(o.k, o.n);
      const L = [];
      for (let i = 0; i < 24; i++) { w.run(300); const m = w.mind(1); L.push(...m.aims.map((a) => a.what), ...Object.keys(m.deeds?.asked ?? {}).map((x) => '물음:' + x)); }
      say('값어치', v, '| 양동이는', had, '| 뜻에 든 것', [...new Set(L)].join(' ') || '없음', '|', acts(w, 8));
    }
  }],
  불가까이: ['공기 2도, 추위 45로 시작하는 밤 아홉 시. 타는 나뭇가지 셋이 침대에서 1.3m · 2.5m · 6.6m. 그리고 불이 없을 때. 짐작: 1.3m면 간다. 처음 고를 때 견준 것들을 함께 적는다', () => {
    for (const d of [1.3, 2.5, 6.6, null]) {
      const q = d === null ? null : [-3 + d * 0.85, 0, 2 - d * 0.53];
      const w = yard({ ...base, H: 0, h: 21, sky: { air: { day: 2, night: 2 }, wind: 0.5, cover: 0.5, rain: 0 }, more: q ? [0, 1, 2].map((i) => ({ kind: '나뭇가지', at: { p: [q[0], 0.1 * i, q[2]] } })) : [], who: { body: { cold: 45, sleepy: 5, hunger: 5, thirst: 5 } }, init: (w) => { for (const o of w.T.all().filter((o) => o.kind === '나뭇가지')) w.own.fire.do.light({ k: o.k, t: now(w) }); } }), D = [];
      let S = null;
      for (let i = 0; i < 40; i++) { w.run(i ? 60 : 5); S ??= compared.get(w.mind(1)) ?? null; if (q) { const p = w.at(1); D.push(Math.hypot(p[0] - q[0], p[2] - q[2])); } }
      const m = w.mind(1);
      say('불', d === null ? '없음' : d + 'm', '| 40분 가운데 거리', q ? r([...D].sort((a, b) => a - b)[20], 2) : '-', '가장 가까이', q ? r(Math.min(...D), 2) : '-', '| 추위', r(w.own.bodies.read.of(w.k(1)).g.cold), '| 불의 세기(W)', r(w.bench.from.burn.fires().reduce((a, f) => a + (f.W ?? 0), 0), 0), '| 아는 불', Object.values(m.look ?? {}).filter((x) => x.lit || x.fire).length, m.more.filter((x) => x.look?.lit).length, '|', acts(w, 6));
      say('   처음 견준 것', S ? [...S.L].slice(0, 6).map((c) => c.what + ' ' + JSON.stringify(c.key).slice(0, 60) + ' ' + r(c.v, 2) + (c.win ? ' 나음 ' + r(c.win) : '')).join(' ; ') : '없음');
    }
  }],
  불의앎: ['처음 기억에 타는 나뭇가지 곁의 줄이 있나. 거기 있으면 추위가 얼마나 준다고 적혀 있나', () => {
    say('타는 모습', LOOK.map((l, i) => [i, l]).filter(([, l]) => l.lit).map(([i, l]) => i + ' ' + l.like).join(', ') || '없음');
  }],
  무거운짐: ['15kg짜리 마 스물, 배고픔 60. 힘만 12 · 4 · 1.2 · 0.4. 짐작: 힘이 약하면 못 든다', () => {
    for (const strong of [12, 4, 1.2, 0.4]) {
      let kg = 0;
      const [w] = watch({ ...base, h: 8, more: Array.from({ length: 20 }, (_, i) => ({ kind: '마', at: { p: [4 + (i % 5) * 0.3, 0, -3 + Math.floor(i / 5) * 0.3] } })), mats: (m) => { m[K.kinds.마.mat].dens *= 30; }, who: { strong, body: { hunger: 60, thirst: 5, sleepy: 5 } } }, 2400, 5, (w) => { if (w.T.of(w.k(1)).at.way) kg = Math.max(kg, w.T.held(w.k(1)).reduce((s, x) => s + w.T.load(x.k), 0)); });
      say('힘', strong, '| 걸으며 든 가장 무거운 짐', r(kg), 'kg |', acts(w, 8));
    }
  }],
  불거리: ['같은 불을 침대에서 1.3 · 2.5 · 3.5 · 4.5 · 5.5 · 6.6 · 8m. 침대가 있을 때와 없을 때. 공기 2도, 추위 45. 한 시간 뒤의 추위와 불까지의 거리. 짐작: 멀수록 덜 가되 추위 79보다 나으니 6.6m에서도 간다', () => {
    for (const bed of [1, 0]) {
      const L = [];
      for (const d of [1.3, 2.5, 3.5, 4.5, 5.5, 6.6, 8]) {
        const q = [-3 + d * 0.85, 0, 2 - d * 0.53], w = yard({ ...base, H: 0, h: 21, sky: { air: { day: 2, night: 2 }, wind: 0.5, cover: 0.5, rain: 0 }, kinds: (k) => { if (!bed) k.침대 = { ...k.침대, parts: [{ block: [0, 0.01, 0], h: [0.02, 0.01, 0.02] }] }; }, more: [0, 1, 2].map((i) => ({ kind: '나뭇가지', at: { p: [q[0], 0.1 * i, q[2]] } })), who: { body: { cold: 45, sleepy: 5, hunger: 5, thirst: 5 } }, init: (w) => { for (const o of w.T.all().filter((o) => o.kind === '나뭇가지')) w.own.fire.do.light({ k: o.k, t: now(w) }); } });
        let near = 99;
        for (let i = 0; i < 40; i++) { w.run(60); const p = w.at(1); near = Math.min(near, Math.hypot(p[0] - q[0], p[2] - q[2])); }
        L.push(`${d}m → 가장 가까이 ${r(near)}m 추위 ${r(w.own.bodies.read.of(w.k(1)).g.cold, 0)}`);
      }
      say(bed ? '침대 있음' : '침대 없음', '|', L.join(' | '));
    }
  }],
};
const want = process.argv.slice(2);
for (const [n, [t, f]] of Object.entries(P)) {
  if (want.length && !want.some((x) => n.includes(x))) continue;
  const at = Date.now();
  console.log('\n[' + n + '] ' + t);
  try { f(); } catch (e) { console.log('  멈춤:', String(e.message).slice(0, 300), (e.stack ?? '').split('\n').slice(1, 4).join(' | ')); }
  console.log('  (' + ((Date.now() - at) / 1000).toFixed(1) + '초)');
}
