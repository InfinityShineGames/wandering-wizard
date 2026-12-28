// 고쳤다고 적힌 것이 지금도 나오는지 값으로 본다(불 · 재 · 비 · 앞날 · 값). node scenes/due/two.mjs <지적 번호 …>. 엔진은 읽기만 한다
// 줄마다 적은 「바른 답」은 돌리기 앞에 적었다
import { place, body, hurt, now, acts, mind, play, say, r, K, RAW, B } from './kit.mjs';
import { pose, rest, grip } from '../../engine/test/kit.js';
import { rank } from '../../engine/2-mind/rank.js';
import { make as raise } from '../../tools/raise.mjs';
const walk = (n, x = 5) => ({ act: { do: 'go', path: Array.from({ length: n }, (_, i) => [i % 2 ? -x : x, 0, 0]), pace: 0.3 } }),
  /* 불붙은 가지를 재로 덮어 두면 여섯 시간 뒤에도 살아 있더라(처음 기억에는 아직 없는 줄) */ lids = (l) => {
    const ash = l.look.flatMap((q, i) => (q.like === '재' ? [i] : []));
    l.look.forEach((q, a) => q.like === '나뭇가지' && q.lit && ash.forEach((b) => l.things.push({ a, b, put: { over: 1, gap: 0 }, back: { lit: 1, at: 21600 }, runs: 5 })));
  },
  ash = (w) => w.did(1).filter((d) => d.how === 'lay' && !d.no && (d.left ?? []).some((q) => q.like === '재')).length;
await play({
  '34-나중1': ['불붙은 나뭇가지를 쥐고 70초 걷고, 그대로 열 분을 더 든다. 가지의 길이만 다르다. 고장: 얼마를 들어도 손이 안 덴다. 바른 답: 짧은 것은 곧 덴다. 긴 것은 식은 쪽을 쥐어 안 데다가, 불이 손까지 타 오면 덴다', () => {
    for (const half of [0.05, 0.1, 0.36, 1]) {
      const T = K.kinds.나뭇가지, rod = { ...T.parts[0], rod: [[0, 0.03, -half], [0, 0.03, half]], r: 0.03 },
        w = place({ h: 10, sky: { wind: 1, air: { day: 18, night: 18 } }, kinds: { 막대: { mat: '나무', parts: [rod], hue: T.hue } }, first: [{ kind: '막대', at: { p: [0.4, 0, 0] } }], lit: [['막대', 0]], force: [[grip([0.4, 0, 0], '막대'), walk(40), rest(3000)]] }), L = [];
      let got = null, off = null, pain = 0;
      for (let t = 2; t <= 1800; t += 2) {
        w.run(2);
        if (got === null && w.T.held(w.k(1)).length) got = t;
        pain = Math.max(pain, w.mind(1).self.pain ?? 0);
        if (got !== null && off === null && !w.T.held(w.k(1)).length) off = t - got;
        if (got !== null && [10, 30, 70, 300, 600, 1200].includes(t - got)) L.push(`${t - got}초 ${hurt(w)}${w.T.held(w.k(1)).length ? '' : '(놓음)'}`);
      }
      say('길이', 2 * half + 'm', '| 쥔 때', got ?? '쥐자마자 놓음', '| 쥔 뒤의 상처', L.join(' · '), '| 놓은 때', off === null ? '안 놓음' : off + '초', '| 가장 아팠던 때', r(pain, 0), '| 끝의 상처', hurt(w));
    }
  }],
  '37-1-3': ['다 젖은 옷을 불꽃 곁 0.5m · 3m에 두 시간 두고, 홀로 둔 판과 견주는 도구(tools/raise)로 잰다. 고장: 3m 밖의 불이 옷을 말린다고 배운다. 바른 답: 3m는 홀로와 같아 적히는 것이 거의 없고 0.5m만 적힌다', () => {
    const R = raise('brook', ['옷', '나뭇가지']), wet = { like: '옷', s: { wet: 1 } }, fire = { like: '나뭇가지', s: { heat: 500 }, fire: { W: 5000, ember: 0 } },
      dry = (T) => r(T.at(-1)[1].wet ?? 0, 2);
    const alone = R.trial({ a: wet, sec: 7200 });
    say('홀로 두 시간 뒤 젖은 만큼', dry(alone));
    for (const gap of [0.5, 3]) {
      const near = R.trial({ a: wet, b: fire, put: { gap }, sec: 7200 });
      say('불까지', gap + 'm', '| 두 시간 뒤 젖은 만큼', dry(near), '| 견줘 적히는 줄', JSON.stringify(R.tell(alone, near, 7200)), '| 견주지 않으면', JSON.stringify(R.tell(null, near, 7200).filter((q) => q.what === 'wet')));
    }
    const far = RAW.body.filter((q) => q.gap >= 3 && RAW.look[q.b].lit).flatMap((q) => q.l.filter((x) => x.what === 'cold').map((x) => x.rate));
    say('처음 기억에서 3m 넘게 떨어진 불이 한 시간에 바꾸는 추위', JSON.stringify(far), '· 0.4m', JSON.stringify(RAW.body.filter((q) => q.gap === 0.4 && RAW.look[q.b].lit === 2).map((q) => q.l.find((x) => x.what === 'cold')?.rate)));
  }],
  '40-3-1': ['끝나는 때가 있는 일 둘: 아이까지 9분(10분 안에 못 가면 155,000을 잃는다), 지붕의 불 2분(10분 안에 못 끄면 50,000). 고장: 나눗셈으로 급함을 내 지붕부터 끄고 아이를 잃는다. 바른 답: 아이부터. 되는대로 만든 쌍에서도 더 잃는 차례를 안 고른다', () => {
    const job = (n, D, by, v) => ({ n, D, loss: (t) => (t > by ? v : 0) }), sum = (L) => { let t = 0, s = 0; for (const c of L) { t += c.D; s += c.loss(t); } return s; }, old = (L) => [...L].sort((a, b) => b.loss(1e9) / b.D - a.loss(1e9) / a.D);
    const Q = [job('지붕', 2, 10, 50000), job('아이', 9, 10, 155000)];
    say('지금 차례', rank(Q, () => 0, [0, 0, 0]).map((c) => c.n).join(' → '), '잃는 것', sum(rank(Q, () => 0, [0, 0, 0])), '| 나눗셈으로 고르면', old(Q).map((c) => c.n).join(' → '), '잃는 것', sum(old(Q)));
    let s = 7, bad = 0, badOld = 0, lost = 0, best = 0;
    const roll = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let i = 0; i < 5000; i++) {
      const L = [0, 1].map((k) => job(k, 1 + roll() * 20, 2 + roll() * 30, 1000 + roll() * 150000)), b = Math.min(sum(L), sum([L[1], L[0]])), a = sum(rank(L, () => 0, [0, 0, 0]));
      bad += a > b + 1; badOld += sum(old(L)) > b + 1; lost += a; best += b;
    }
    say('되는대로 만든 5000쌍에서 더 잃는 차례를 고른 수', bad, '(나눗셈이면', badOld + ')', '| 잃은 것을 다 더하면 가장 좋은 차례의', r(lost / best, 3) + '배');
  }],
  '40-3-5아': ['목마름 60인 이가 물 1.2kg을 마신다. 고장: 한 번에 주는 것을 네 시간에 나눠 적어, 마셔도 목마름이 느는 줄 안다. 바른 답: 마시면 그 자리에서 한꺼번에 주는 줄 알고, 정말 그만큼 준다', () => {
    const think = (w) => { const q = mind(w), s = q.B.things(q.m).find((s) => s.like === '개울물'); return r(q.R.eats(q.m, s.kin).thirst, 1); };
    const run = (kg) => {
      const w = place({ h: 10, water: 1.5, sky: { wind: 1, air: { day: 20, night: 20 } }, who: { p: [0.9, 0, 0], body: { thirst: 60, hunger: 5 } }, force: [[...(kg ? [{ act: { do: 'gulp', what: { p: [1.75, -0.05, 0.25], like: '개울물' }, n: kg } }] : []), rest(90000)]] }), L = [], b = (w.run(1), think(w));
      for (const t of [60, 600, 1800, 3600, 7200, 14400]) { w.run(t - (L.at(-1)?.[0] ?? 0)); L.push([t, r(body(w).g.thirst, 0)]); }
      return { b, a: think(w), ate: r(w.did(1).filter((d) => d.do === 'gulp').reduce((s, d) => s + (d.n ?? 0), 0)), L: L.map(([t, v]) => `${t / 60}분 ${v}`).join(' · ') };
    };
    for (const kg of [1.2, 0]) { const o = run(kg); say(kg ? '마심 ' + o.ate + 'kg' : '안 마심', '| 정말 목마름(60에서)', o.L, '| 1kg에 줄 줄 아는 만큼: 마시기 앞', o.b, '네 시간 뒤', o.a); }
  }],
  '40-4-1': ['사람의 특성 하나만 바꾼다. 고장: 부지런 하나가 귀찮음 · 내다보는 만큼 · 목숨값을 다 정한다. 바른 답: 부지런은 움직이는 값만 바꾼다. 내다보는 만큼은 성미가 바꾼다. 다치는 값은 부지런으로 안 바뀐다', () => {
    const w = place({ h: 10, who: { body: { tired: 40, thirst: 40 } } });
    w.run(60);
    const see = (n, v) => {
      const w = place({ h: 10, who: { nature: { [n]: v }, body: { tired: 40, thirst: 40 } } });
      w.run(60);
      const q = mind(w), t = q.V.tally(q.m), hit = -t.gain([[{}, 60]], { hurt: 60 }).u;
      say(n, v, '| 움직이는 1분의 값', r(t.v, 2), '| 앞날을 무겁게 보는 분', Math.round(t.ahead), '| 60 다치는 값', Math.round(hit), '| 60 앓는 값', Math.round(-t.gain([[{}, 60]], { sick: 60 }).u));
    };
    for (const n of ['부지런', '성미', '의지']) for (const v of [0.1, 0.9]) see(n, v);
  }],
  '42-0': ['밤 여덟 시, 1.5m 앞에 불붙은 가지, 곁에 재 2kg. 「재로 덮으면 여섯 시간 간다」를 처음 기억에 넣어 준다. 짝: 추운 밤에 추운 이 · 더운 밤에 하나도 안 추운 이. 고장: 안 추운 이도 똑같이 덮는다. 바른 답: 덮는다면 추운 이만 덮는다', () => {
    for (const [n, cold, air, know] of [['추운 밤, 추위 45', 45, 4, 1], ['더운 밤, 추위 0', 0, 26, 1], ['추운 밤, 그 앎 없음', 45, 4, 0]]) {
      const w = place({ h: 20, mut: know ? lids : undefined, sky: { wind: 1, air: { day: air + 2, night: air } }, who: { p: [0, 0, -1.5], body: { cold }, at: { p: [0, 0, -1.5], dir: [1, 0] }, clad: [{ kind: '옷' }] }, first: [{ kind: '나뭇가지', at: { p: [1.5, 0, -1.5] } }, { kind: '침대', at: { p: [-2, 0, 0] } }, ...[0, 1, 2, 3].map((i) => ({ kind: '나뭇가지', at: { p: [3 + i * 0.25, 0, -1.5] } })), { kind: '재', n: 2, at: { p: [2.2, 0, -1.2] } }], lit: [['나뭇가지', 0]] });
      let n0 = 0, at = [];
      for (let i = 0; i < 180; i++) { w.run(60); const k = ash(w); if (k > n0) { const d = w.did(1).filter((d) => d.how === 'lay' && !d.no && (d.left ?? []).some((q) => q.like === '재')).at(-1); at.push(`${i + 1}분 ${k - n0}번(불에서 ${r(Math.hypot((d.act.to?.p?.[0] ?? 9) - 1.5, (d.act.to?.p?.[2] ?? 9) + 1.5), 1)}m, 불 ${w.bench.from.burn.fires().length})`); n0 = k; } }
      say(n, '| 세 시간에 재를 놓은 수', n0, at.slice(0, 6).join(' '), '| 한 일', acts(w, 14), '| 끝 추위', r(w.mind(1).self.g.cold, 0));
    }
  }],
  '42-0값': ['같은 밤. 불붙은 가지를 재로 덮는 것이 앞으로 사는 데 얼마나 덜어 주는 줄 아나. 앎만 바꾼다. 고장: 값이 쓸모가 아니라 숫자 90분에서 나와, 불이 쓸모없는 이도 똑같이 덮는다. 바른 답: 불 곁이 안 따뜻한 줄 알거나 밤이 안 추운 줄 아는 이에게는 0에 가깝다', () => {
    for (const [n, mut] of [['여느 이', () => {}], ['불 곁이 안 따뜻한 줄 아는 이', (l) => l.body.forEach((b) => b.b !== undefined && l.look[b.b].lit && (b.l = b.l.filter((x) => x.what === 'hurt' || x.what === 'sick')))], ['어떤 하늘에도 안 추운 줄 아는 이', (l) => l.body.forEach((b) => b.pose && b.l.forEach((x) => x.what === 'cold' && (x.rate = 0)))]]) {
      const w = place({ h: 20, mut: (l) => (lids(l), mut(l)), sky: { wind: 1, air: { day: 6, night: 4 } }, who: { body: { cold: 45 }, at: { p: [0, 0, -1.5], dir: [1, 0] }, clad: [{ kind: '옷' }] }, first: [{ kind: '나뭇가지', at: { p: [1.5, 0, -1.5] } }, { kind: '침대', at: { p: [-2, 0, 0] } }, { kind: '재', n: 2, at: { p: [2.2, 0, -1.2] } }], lit: [['나뭇가지', 0]] });
      w.run(4);
      const q = mind(w), S = q.B.things(q.m), f = S.find((s) => s.like === '나뭇가지'), a = S.find((s) => s.like === '재'), T = q.F.world(q.m, S), on = q.F.world(q.m, q.F.moved(q.m, a, { p: [f.p[0], f.p[1] + 0.2, f.p[2]], on: f }, 0)), row = (T) => T.filter((t) => t.s === f).map((t) => `${Math.round(t.to)}분까지${t.hid ? '(덮임)' : ''}`).join();
      say(n, '| 불이 가는 줄 아는 때: 그대로', row(T), '· 덮으면', row(on), '| 앞으로 하루에 드는 것: 그대로', Math.round(q.V.living(q.m, T).sum), '· 덮으면', Math.round(q.V.living(q.m, on).sum), '| 덮어서 더는 것', Math.round(q.V.living(q.m, T).sum - q.V.living(q.m, on).sum));
    }
  }],
  '42-재': ['재를 쥔 이에게 불붙은 가지 위에 0.4kg을 붓게 시키고, 그다음 1초 뒤에 무엇을 아는지 본다. 고장: 방금 제가 부은 재를 몰라 다섯 번 붓는다. 바른 답: 부은 그때부터 거기 재가 있는 줄 안다. 그 뒤 제가 고르게 두어도 거듭 안 붓는다', () => {
    const w = place({ h: 20, mut: lids, sky: { wind: 1, air: { day: 6, night: 4 } }, who: { p: [1.5, 0, -0.9], body: { cold: 45 } }, first: [{ kind: '나뭇가지', at: { p: [1.5, 0, -1.5] } }, { kind: '재', n: 2, at: { p: [2, 0, -1] } }], lit: [['나뭇가지', 0]], force: [[grip([2, 0, -1], '재', 0.4), { act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { p: [1.5, 0.16, -1.5] } } }]] });
    let t = 0;
    for (; t < 60 && !ash(w); t++) w.run(1);
    const m = w.mind(1), B0 = m.more.filter((q) => q.like === '재' && q.n > 0);
    say('부은 때', t + '초', '| 그때 아는 재', JSON.stringify(B0.map((q) => [r(q.p, 1), r(q.n, 2)])), '| 가지 위의 것으로 아나', B0.some((q) => Math.hypot(q.p[0] - 1.5, q.p[2] + 1.5) < 0.2));
    w.run(1800);
    say('그 뒤 서른 분에 더 부은 수', ash(w) - 1, '|', acts(w, 10));
  }],
  '42-10': ['비 오는 낮 한데에 선 맨몸. 처음 기억에서 비 오는 하늘의 줄만 바꾼다(비를 맞으면 한 시간에 추위 100 · 0). 고장: 비에 대한 앎은 하나도 안 쓴다. 바른 답: 비 오는 날에는 내다보는 것이 갈리고, 맑은 날에는 안 갈린다', () => {
    const wet = RAW.skies.flatMap((q, i) => (q.sky.rain > 0.3 ? [i] : [])), mut = (v) => (l) => l.body.forEach((b) => { if (b.pose && !b.heal && wet.includes(b.sky)) { const x = b.l.find((x) => x.what === 'cold'); x ? (x.rate = v) : b.l.push({ what: 'cold', rate: v, for: 3600 }); } });
    for (const rain of [8, 0]) for (const v of [100, 0]) {
      const w = place({ h: 11, mut: mut(v), sky: { rain, wind: 3, air: { day: 22, night: 22 } }, who: { body: { cold: 0 } }, first: [{ kind: '옷', at: { p: [3, 0, 0] } }, { kind: '침대', at: { p: [-2, 0, 2] } }] });
      w.run(120);
      const q = mind(w);
      const think = r(q.R.bare(q.m, 'stand', q.R.sky(q.m, q.m.self.p)).cold ?? 0, 1);
      w.run(3480);
      say(rain ? '비' : '맑음', '| 비의 줄을', v + '으로', '| 서 있으면 한 시간에 추워질 줄 아는 만큼', think, '| 닮은 하늘', JSON.stringify(r(q.R.sky(q.m, q.m.self.p)).slice(0, 3)), '| 한 시간에 한 일', acts(w, 8));
    }
  }],
});
void now; void B;
