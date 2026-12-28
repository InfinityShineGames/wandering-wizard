// 고쳤다고 적힌 것이 지금도 나오는지 값으로 본다(늦은 탓 · 자다 데기 · 춥던 데 · 양동이 · 해 질 녘 · 앞날의 자). node scenes/due/three.mjs <지적 번호 …>. 엔진은 읽기만 한다
// 줄마다 적은 「바른 답」은 돌리기 앞에 적었다
import { place, body, hurt, now, acts, mind, play, say, r } from './kit.mjs';
import { pose, rest, grip, gulp } from '../../engine/test/kit.js';
const far = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]),
  grips = (w, like) => w.did(1).filter((d) => d.how === 'grip' && d.act.what?.like === like);
await play({
  '45-늦음': ['낯선 산열매나 늘 먹던 마 하나를 먹고 몇 시간 뒤에 앓음이 30 는다. 짝: 안 먹고 앓는다. 고장: 삼키면 바로 장부를 닫아, 한참 뒤에 오는 것은 먹은 탓이 못 된다. 바른 답: 몇 시간 뒤라도 먹은 것을 조금 탓한다. 늦을수록 덜하고, 안 먹었으면 안 탓한다', () => {
    for (const [eat, h] of [['산열매', 0.5], ['산열매', 3], ['산열매', 6], ['산열매', 10], ['마', 3], [0, 3]]) {
      const w = place({ h: 9, sky: { wind: 0, air: { day: 22, night: 22 } }, pick: ['산열매'], first: [{ kind: eat || '마', at: { p: [0.4, 0, 0] } }], who: { body: { hunger: 40 } }, force: [[...(eat ? [grip([0.4, 0, 0], eat), gulp({ hand: 0, like: eat }, 1)] : []), rest(80000)]] });
      w.run(300);
      const ate = r(w.did(1).filter((d) => d.do === 'gulp').reduce((s, d) => s + (d.n ?? 0), 0));
      w.run(h * 3600 - 300);
      const c = structuredClone(w.mind(1).know);
      w.own.bodies.do.ail(w.k(1), 30);
      /* 한 시간마다는 돌아본다 */ w.run(3700);
      const k = w.mind(1).know, of = (t) => Object.entries(k).filter(([q, e]) => t(q) && e.sick !== undefined && Math.abs(e.sick - (c[q]?.sick ?? 0)) > 0.05).map(([q, e]) => `${q} +${r(e.sick - (c[q]?.sick ?? 0))}`);
      say(eat ? `${eat} ${ate}개를 먹고 ${h}시간 뒤 앓음` : '안 먹고 앓음', '| 먹은 것에 돌린 앓음(e 바로 · l e 나중)', of((q) => /^(l )?e /.test(q)).join(' ') || '없음', '| 딴 것에', of((q) => !/^(l )?e /.test(q)).slice(0, 4).join(' ') || '없음');
    }
  }],
  '50-3': ['졸림 85로 깊이 자는 이 곁에 불붙은 나뭇가지 셋. 제가 고르게 둔다. 고장: 데면서도 6분쯤 그대로 누워 있다. 바른 답: 데기 시작하면 곧 깨서 비켜난다. 멀리 있으면 그냥 잔다', () => {
    for (const d of [0.35, 0.6, 2]) {
      const w = place({ h: 23, sky: { wind: 0, air: { day: 18, night: 18 } }, who: { at: { pose: 'lie' }, body: { sleepy: 85, tired: 40 } }, first: [0, 1, 2].map((i) => ({ kind: '나뭇가지', at: { p: [d + 0.1 * i, 0.03 * i, 0.1 * i] } })), lit: [0, 1, 2].map((i) => ['나뭇가지', i]) }), k = w.k(1);
      w.own.bodies.do.sleep(k, now(w));
      const p0 = w.at(1);
      const L = [];
      let up = null, off = null, first = null, h0 = 0;
      for (let t = 1; t <= 2400; t++) {
        w.run(1);
        if (first === null && hurt(w) > 0) first = t;
        if (up === null && !body(w).asleep) (up = t), (h0 = hurt(w));
        if (off === null && far(w.at(1), p0) > 0.8) off = t;
        if (t % 240 === 0) L.push(`${t / 60}분 ${body(w).asleep ? '잠' : '깸'} ${hurt(w)}`);
      }
      say('불까지', d + 'm', '| 처음 상한 때(초)', first ?? '없음', '깬 때', up ?? '안 깸', '그때 상처', h0, '비켜난 때', off ?? '안 비킴', '| 40분 뒤 상처', hurt(w), '불의 세기(kW)', r(w.bench.from.burn.fires().reduce((s, f) => s + f.W, 0) / 1000, 1), '산 채인가', body(w).alive, '|', L.join(' · '), '|', acts(w, 8));
    }
  }],
  '55-3': ['침대 둘레 2m 안에 있으면 몸이 까닭 없이 식는다 · 안 식는다. 세 시간. 고장: 떠나면 거기가 추웠다는 것을 잊고 되돌아간다. 바른 답: 거기가 추운 데인 줄 남아, 떠난 뒤에도 거기 있으면 딴 데보다 추울 줄 안다', () => {
    for (const on of [1, 0]) {
      const bed = [-3, 0, 2], w = place({ h: 11, water: 5, sky: { wind: 1, air: { day: 18, night: 18 } }, who: { p: [-2.2, 0, 2], body: { cold: 20, tired: 20 } }, first: [{ kind: '침대', at: { p: bed } }, { kind: '양동이', at: { p: [0, 0, 3.5] } }, ...[0, 1, 2, 3].map((i) => ({ kind: '마', at: { p: [1 + 0.3 * i, 0, -3] } }))] });
      let inn = 1, back = 0, hot = 0, top = 0, left = null;
      for (let i = 0; i < 180; i++) {
        const near = far(w.at(1), bed) < 2;
        if (near && on) w.own.things.do.turn(w.k(1), { heat: -0.15, core: -0.15 });
        if (near && !inn) back++;
        if (!near && left === null) left = i;
        inn = near; hot += near;
        w.run(60);
        top = Math.max(top, w.mind(1).self.g.cold);
      }
      const q = mind(w), T = q.F.world(q.m, q.B.things(q.m)), S = (x) => (q.F.rates(q.m, T, x, 'sit', q.R.sky(q.m, x)).cold ?? 0) * 60;
      say(on ? '침대 둘레만 춥다' : '안 춥다', '| 처음 떠난 때(분)', left ?? '안 떠남', '되돌아간 수', back, '거기 있던 분', hot, '| 가장 추웠던 때', r(top, 0), '| 앉아 있으면 한 시간에 추워질 줄 아는 만큼: 침대 곁', r(S([-2.4, 0, 2]), 1), '· 먼 데', r(S([3, 0, 3]), 1), '| 한 일', acts(w, 8));
    }
  }],
  '55-6': ['잠자리 곁의 양동이에 물이 가득(11kg) · 비었다. 물가는 6m. 지친 이가 세 시간. 고장: 가득 찬 것을 채우러 쥐었다 도로 눕기를 여덟 번 한다. 바른 답: 가득 찬 것은 안 쥐고, 빈 것은 많아야 한두 번 채워 온다', () => {
    for (const kg of [11, 0]) {
      const w = place({ h: 10, water: 5, sky: { wind: 1, air: { day: 20, night: 16 } }, who: { p: [-2.4, 0, 1], body: { tired: 60, thirst: 20, hunger: 10 } }, first: [{ kind: '침대', at: { p: [-3, 0, 2] } }, { kind: '양동이', at: { p: [-1.6, 0, 2] } }, ...(kg ? [{ kind: '개울물', n: kg, at: { in: 1 } }] : [])] });
      w.run(3 * 3600);
      say(kg ? '가득' : '빔', '| 양동이를 쥔 수', grips(w, '양동이').length, '| 눕기', w.did(1).filter((d) => d.act.pose === 'lie').length, '| 끝의 물', r(w.T.all().filter((o) => o.kind === '개울물').reduce((s, o) => s + o.n, 0), 1) + 'kg', '|', acts(w, 12));
    }
  }],
  '55-7': ['맨몸으로 낮을 보내던 이. 낮 22도, 밤 4도. 옷이 1.6m 앞에 있다. 짝: 밤도 한낮과 같은 하늘인 줄 아는 이. 고장: 해가 질 때를 안 내다봐 추위 53이 되도록 누워 있는다. 바른 답: 여느 이는 어두워지면 추울 줄 미리 알고, 밤을 모르는 이보다 덜 추울 때 입는다', () => {
    for (const [n, mut] of [['여느 이', undefined], ['밤을 모르는 이', (l) => { l.days = l.days.map((D) => D.map((v, t) => (t % 24 < 9 || t % 24 > 16 ? D[Math.floor(t / 24) * 24 + 12] : v))); }]]) {
      const w = place({ h: 16, mut, sky: { wind: 1, air: { day: 22, night: 4 } }, who: { body: { tired: 30, sleepy: 10 } }, first: [{ kind: '옷', at: { p: [1.6, 0, 0] } }, { kind: '침대', at: { p: [-2, 0, 1] } }] });
      w.run(60);
      const q = mind(w), t = q.V.tally(q.m), will = [0, 1, 2, 3, 4, 5, 6].map((h) => r((t.lasting(t.p, 'stand', t.R0, h * 60, 1).at(-1)[0].cold ?? 0) * 60, 0));
      let on = null, c = null, dark = null;
      for (let i = 1; i <= 420 && on === null; i++) { w.run(60); if (dark === null && (w.bench.sense.near(w.k(1)).weather?.light ?? 1) < 0.1) dark = 16 + (i + 1) / 60; if (w.T.worn(w.k(1)).length) (on = 16 + (i + 1) / 60), (c = w.mind(1).self.g.cold); }
      say(n, '| 네 시에 내다본, 한 시간에 추워질 만큼(지금 · 1 · 2 … 6시간 뒤)', JSON.stringify(will), '| 어두워진 때', dark === null ? '아직' : r(dark, 1), '| 옷을 입은 때', on === null ? '안 입음, 끝 추위 ' + r(w.mind(1).self.g.cold, 0) : r(on, 1) + '시, 그때 추위 ' + r(c, 0), '|', acts(w, 6));
    }
  }],
  '58-7': ['똑같이 여기 서 있는 것 둘을 견준다. 하나는 「그냥 있기」, 하나는 「하는 동안 선 채로 있기」. 고장: 세 시간이면 아침 다섯 시에 -4223, 밤 열 시에 +3460으로 갈린다. 바른 답: 언제든 0', () => {
    for (const h of [5, 11, 17, 22]) {
      const w = place({ h, sky: { wind: 1, air: { day: 20, night: 8 } }, who: { body: { cold: 20, hunger: 40, thirst: 30, tired: 30 } } });
      w.run(60);
      const q = mind(w), t = q.V.tally(q.m);
      say(h + '시', '| 60 · 180 · 360분을 선 채로 있기의 값(그냥 있기보다)', JSON.stringify([60, 180, 360].map((T) => r(t.gain(t.lasting(t.p, 'stand', t.R0, 0, T)).u, 1))), '| 둘로 나눠 이어 있어도', JSON.stringify([180, 360].map((T) => r(t.gain([...t.lasting(t.p, 'stand', t.R0, 0, T / 2), ...t.lasting(t.p, 'stand', t.R0, T / 2, T / 2)]).u, 1))));
    }
  }],
  '58-9': ['가) 졸림 95의 밤, 침대 곁에 양동이. 일곱 시간. 나) 목마른 이가 양동이 위에 올라서 있고 물은 5m 밖. 한 시간. 고장: 딛고 선 양동이를 651번 쥐려 한다. 바른 답: 안 되는 것을 거듭 안 한다', () => {
    const a = place({ h: 21.5, water: 5, sky: { wind: 1, air: { day: 20, night: 16 } }, who: { p: [-2.2, 0, 2], body: { sleepy: 95, tired: 40 } }, first: [{ kind: '침대', at: { p: [-3, 0, 2] } }, { kind: '양동이', at: { p: [-1.8, 0, 2] } }, { kind: '옷', at: { p: [-2.4, 0, 0.6] } }] });
    a.run(7 * 3600);
    say('가) 양동이를 쥐려 한 수', grips(a, '양동이').length, '안 된 것', grips(a, '양동이').filter((d) => d.no).length, '|', acts(a, 10));
    const top = Math.max(...a.T.boxes(a.T.all().find((o) => o.kind === '양동이').k, now(a)).map((b) => b.c[1] + b.e[1])) || 0.3;
    for (const thirst of [30, 80]) {
      const w = place({ h: 10, water: 5, who: { p: [0, top + 0.001, 0], body: { thirst } }, first: [{ kind: '양동이', at: { p: [0, 0, 0] } }] }), k = w.T.all().find((o) => o.kind === '양동이').k;
      const load = r(w.T.load(k), 0);
      w.run(3600);
      say('나) 목마름', thirst, '| 처음에 양동이에 실린 무게', load + 'kg', '| 쥐려 한 수', grips(w, '양동이').length, '안 된 것', grips(w, '양동이').filter((d) => d.no).length, '|', acts(w, 10));
    }
  }],
});
void pose;
