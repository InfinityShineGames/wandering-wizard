// 검토 69(대원칙) 1의 짝: 사람이라서 다르게 받는 줄. node scenes/69/bodies.mjs [이름의 한 토막 …]. 엔진은 읽기만 한다
// 「살덩이」는 사람과 무게 · 재질 · 모양이 같고 사람이라고 안 적은 것이다. 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다
import { scene, ground } from '../../engine/test/kit4.js';
import { man, rest, pose, inner } from '../../engine/test/kit.js';
const r = (v, n = 2) => (Array.isArray(v) ? v.map((x) => r(x, n)) : typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v),
  say = (...a) => console.log(' ', ...a),
  LIE = { rod: [[0, 0.14, -0.85], [0, 0.14, 0.85]], r: 0.14 },
  UP = { rod: [[0, 0.14, 0], [0, 1.56, 0]], r: 0.14 },
  kinds = {
    살덩이: { mat: '살', parts: [{ ...LIE, fill: 0.6017 }] },
    선살덩이: { mat: '살', parts: [{ ...UP, fill: 0.6017 }] },
    판돌: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.4, 0.05, 1.1] }] },
    큰돌: { mat: '돌', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2] }] },
    널: { mat: '나무', parts: [{ block: [0, 0.01, 0], h: [0.9, 0.01, 0.2] }] },
    항아리: { mat: '질그릇', parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1], fill: 0.2 }] },
  },
  meat = { of: { 물: 0.7, 단백질: 0.2, 기름: 0.1 } },
  S = (first, x = {}) => scene(first, { ...x, more: { ...x.more, kinds: { ...kinds, ...x.more?.kinds }, truth: { 살덩이: meat, 선살덩이: meat, ...x.more?.truth } } }),
  who = (key, p, x = {}) => man(key, p, { ...x, at: { p, dir: [0, 1], pose: x.pose ?? 'lie' }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: 0, ...x.body } }),
  still = { 1: [[rest(1e6)]], 2: [[rest(1e6)]] },
  be = (w, key, how) => {
    const k = w.k(key), D = w.own.bodies.do, t = w.own.time.read.now();
    if (how === '자는 이') D.sleep(k, t);
    if (how === '숨진 이') D.die(k, t, 'x');
    return k;
  },
  put = (w, k, p) => w.bench.sub.submit([['things.move', k, w.T.of(k).n, w.T.of(k).at, { p, q: [0, 0, 0, 1] }]], 0, '검토'),
  hit = (w, b) => w.bench.sub.submit([['blows.put', b]], 0, '검토');
const P = {
  튄물: ['돌 하나가 물에 떨어져 물이 튄다. 물가 같은 거리의 양쪽에 선 사람과 선 살덩이. 짐작: 사람만 젖는다', async () => {
    const g = ground((x) => (Math.abs(x) < 1 ? -60 : 0), (x) => (Math.abs(x) < 1 ? 60 : 0)),
      w = S([{ kind: '선살덩이', at: { p: [1.3, 0, 0] } }, { kind: '큰돌', at: { p: [4, 0, 4] } }], { ground: g, people: [who(1, [-1.3, 0, 0], { pose: 'stand' })], plans: still });
    const k = w.k(1), d = w.find('선살덩이').k;
    put(w, w.find('큰돌').k, [0, 4, 0]);
    w.run(5);
    say('돌', r(w.T.at(w.find('큰돌').k, w.own.time.read.now()).p), '| 젖은 몫: 사람', r(w.T.of(k).s.wet ?? 0, 4), '살덩이', r(w.T.of(d).s.wet ?? 0, 4), '| 그 뒤의 물', w.T.all().filter((o) => /물/.test(o.kind)).map((o) => [r(o.n, 3), JSON.stringify(o.at).slice(0, 60)]).slice(0, 4));
  }],
  상처: ['같은 세기로 같은 데를 친다(30J · 300J). 깬 이, 자는 이, 숨진 이, 살덩이. 짐작: 숨진 이는 아무 자국도 안 남고 살덩이는 갈라진다', async () => {
    for (const J of [30, 300, 3000]) for (const how of ['깬 이', '자는 이', '숨진 이', '살덩이']) {
      const w = S(how === '살덩이' ? [{ kind: '살덩이', at: { p: [0, 0, 0] } }] : [], { people: how === '살덩이' ? [] : [who(1, [0, 0, 0])], plans: still }),
        k = how === '살덩이' ? w.find('살덩이').k : be(w, 1, how);
      hit(w, { on: k, p: [0, 0.28, 0.1], at: [0, 0.28, 0.1], dir: [0, -1, 0], J, P: Math.sqrt(2 * J * 2), E: 0, foot: 0.0001, round: 0.001, hard: Infinity, with: '도끼' });
      w.run(3);
      const b = how === '살덩이' ? null : w.own.bodies.read.of(k), o = w.T.of(k);
      say(J + 'J', how, '| 상처', b ? JSON.stringify(b.wounds) : '-', '| 산', b?.alive ?? '-', '| 물건의 자국', o ? JSON.stringify(o.marks ?? null) : '없어짐', o?.shape ? '모양 달라짐' : '', '| 조각', w.T.all().filter((x) => /살덩이|살/.test(x.kind)).length);
    }
  }],
  데고맞고: ['숨진 이를 80도 돌판에 두 분 눕힌다 / 6m에서 떨어뜨린다. 산 이도. 짐작: 숨진 이는 데기는 하고 떨어져도 안 다친다', async () => {
    for (const how of ['깬 이', '숨진 이']) {
      const a = S([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who(1, [0, 0.1, 0])], plans: still }), k = be(a, 1, how);
      a.own.things.do.turn(a.find('판돌').k, { heat: 80, core: 80 });
      a.run(120);
      const b = S([], { people: [who(1, [0, 6, 0])], plans: still }), q = be(b, 1, how);
      b.run(10);
      say(how, '| 덴 것', JSON.stringify(a.own.bodies.read.of(k).wounds), '| 6m에서 떨어진 것', JSON.stringify(b.own.bodies.read.of(q).wounds), '높이', r(b.at(1)[1]));
    }
  }],
  포개: ['누운 것 위에 사람이 가 눕는다. 밑의 것이 사람(깬 · 숨진)일 때와 살덩이일 때, 크기가 같은 통나무일 때. 짐작: 사람 위에는 겹쳐서 같은 높이에 눕고, 살덩이 위에는 0.28 위에 얹히거나 못 눕는다', async () => {
    for (const how of ['깬 이', '숨진 이', '살덩이']) {
      const w = S(how === '살덩이' ? [{ kind: '살덩이', at: { p: [0, 0, 0] } }] : [], { people: [...(how === '살덩이' ? [] : [who(2, [0, 0, 0])]), who(1, [0.3, 0, 0], { pose: 'stand' })], plans: { 1: [[pose('lie', [0.1, 0, 0], [0, 1]), rest(1e6)]], 2: [[rest(1e6)]] } });
      if (how !== '살덩이') be(w, 2, how);
      w.run(8);
      const u = how === '살덩이' ? w.find('살덩이').k : w.k(2), t = w.own.time.read.now();
      say('밑에', how, '| 누우러 간 이', r(w.at(1)), w.T.pose(w.k(1)), '| 밑의 것', r(w.T.at(u, t).p), '| 겹친 두께(m)', r(Math.max(0, 0.28 - Math.sqrt((w.at(1)[0] - w.T.at(u, t).p[0]) ** 2 + (w.at(1)[1] - w.T.at(u, t).p[1]) ** 2)), 2), '| 느낀 것', JSON.stringify(w.own.bodies.read.of(w.k(1)).felt).slice(0, 120));
    }
  }],
  얹기: ['누운 것 위 5cm에 돌(무게 160kg)을 놓는다. 밑이 산 이, 숨진 이, 살덩이. 짐작: 셋 다 0.28 언저리에 얹히고, 산 이만 눌려 다친다', async () => {
    for (const how of ['깬 이', '숨진 이', '살덩이']) {
      const w = S([{ kind: '큰돌', at: { p: [4, 0, 4] } }, ...(how === '살덩이' ? [{ kind: '살덩이', at: { p: [0, 0, 0] } }] : [])], { people: how === '살덩이' ? [] : [who(1, [0, 0, 0])], plans: still });
      if (how !== '살덩이') be(w, 1, how);
      const s = w.find('큰돌').k;
      put(w, s, [0, 0.35, 0]);
      w.run(10);
      say('밑에', how, '| 돌의 무게', r(w.T.kg(s), 0), '| 돌의 자리', r(w.T.at(s, w.own.time.read.now()).p), '| 상처', how === '살덩이' ? '-' : JSON.stringify(w.own.bodies.read.of(w.k(1)).wounds), how === '살덩이' ? '' : '산 ' + w.own.bodies.read.of(w.k(1)).alive);
    }
  }],
  불곁: ['타는 가지 0.7m 곁에 맨몸으로 누운 숨진 이와 살덩이, 돌이 아닌 같은 것. 30분. 짐작: 셈이 둘이라 데워지는 만큼이 다르다', async () => {
    for (const how of ['숨진 이', '살덩이']) {
      const w = S([{ kind: '가지', at: { p: [0.7, 0, 0] } }, ...(how === '살덩이' ? [{ kind: '살덩이', at: { p: [0, 0, 0] } }] : [])], { people: how === '살덩이' ? [] : [who(1, [0, 0, 0])], plans: still, light: [['가지', 0]] });
      const k = how === '살덩이' ? w.find('살덩이').k : be(w, 1, how), L = [];
      w.own.things.do.turn(k, { heat: 20 - (w.T.of(k).s.heat ?? 0) });
      for (let i = 0; i < 6; i++) (w.run(300), L.push(r(w.T.of(k).s.heat, 1)));
      say(how, '| 5분마다 온도', L.join(' '), '| 불', r(w.fires()[0]?.W ?? 0, 0));
    }
  }],
  식음: ['36도의 숨진 이와 살덩이가 맨땅에서 네 시간 식는다. 산 이는 견줄 것으로. 짐작: 숨진 이와 살덩이는 같다', async () => {
    for (const how of ['깬 이', '숨진 이', '살덩이']) {
      const w = S(how === '살덩이' ? [{ kind: '살덩이', at: { p: [0, 0, 0] } }] : [], { people: how === '살덩이' ? [] : [who(1, [0, 0, 0])], plans: still }), k = how === '살덩이' ? w.find('살덩이').k : be(w, 1, how), L = [];
      if (how === '살덩이') w.own.things.do.turn(k, { heat: 36, core: 36 });
      const a = r(w.T.of(k).s.heat, 1), c = r(w.T.of(k).s.core, 1);
      for (let i = 0; i < 4; i++) (w.run(3600), L.push(r(w.T.of(k).s.heat, 1) + '/' + r(w.T.of(k).s.core, 1)));
      say(how, '| 처음', a, c, '| 시간마다 겉/속', L.join(' '), '| kg', r(w.T.kg(k)), '| 적힌 상태', Object.keys(w.T.of(k).s).join(','));
    }
  }],
  삭음: ['썩은 만큼 0.95인 숨진 이와 살덩이를 젖은 땅에 사흘 둔다. 짐작: 살덩이는 흙이 되어 가벼워지고 숨진 이는 63kg 그대로다', async () => {
    for (const how of ['숨진 이', '살덩이']) {
      const w = S(how === '살덩이' ? [{ kind: '살덩이', at: { p: [0, 0, 0] } }] : [], { people: how === '살덩이' ? [] : [who(1, [0, 0, 0])], plans: still }), k = how === '살덩이' ? w.find('살덩이').k : be(w, 1, how);
      w.own.things.do.turn(k, { rot: 0.95 });
      const a = w.T.kg(k);
      for (let i = 0; i < 3; i++) w.run(86400);
      say(how, '| 처음', r(a, 1), 'kg | 사흘 뒤', w.T.of(k) ? r(w.T.kg(k) * w.T.of(k).n, 2) : '없음', 'kg', '| 썩음', r(w.T.of(k)?.s.rot, 3));
    }
  }],
  닿음: ['벗은 이가 5도쯤의 밤 맨땅에 한 시간 눕는다. 곁(0.29m)에 아무도 없음 · 산 이 · 36도 살덩이 · 5도 살덩이. 짐작: 산 이는 닿은 넓이만 지우고 데워 주지는 않는다', async () => {
    for (const how of ['없음', '산 이', '더운 살덩이', '찬 살덩이']) {
      const w = S(/살덩이/.test(how) ? [{ kind: '살덩이', at: { p: [0.285, 0, 0] } }] : [], { people: [who(1, [0, 0, 0]), ...(how === '산 이' ? [who(2, [0.285, 0, 0])] : [])], plans: still, more: { top: { start: 82800 } } });
      if (how === '더운 살덩이') w.own.things.do.turn(w.find('살덩이').k, { heat: 34, core: 34 });
      w.run(3600);
      const b = w.own.bodies.read.of(w.k(1));
      say('곁에', how, '| 추위', r(b.g.cold, 1), '| 살 온도', r(w.T.of(w.k(1)).s.heat, 1), '| 닿은 것', w.bench.from.bonds.of(w.k(1)).map((x) => [w.T.of(x.k).kind, r(x.S, 3)]).join(' '));
    }
  }],
  밀기: ['같은 20kg·s 를 옆에서 받는다: 선 이, 숨져 누운 이, 자는 이, 살덩이. 짐작: 몸은 미끄러짐 하나로만 가고(이음 없음) 살덩이는 굳은 몸의 셈으로 가서 거리가 다르다', async () => {
    for (const how of ['깬 이', '숨진 이', '살덩이']) {
      const w = S(how === '살덩이' ? [{ kind: '살덩이', at: { p: [0, 0, 0] } }] : [], { people: how === '살덩이' ? [] : [who(1, [0, 0, 0])], plans: still }), k = how === '살덩이' ? w.find('살덩이').k : be(w, 1, how);
      hit(w, { on: k, p: [-0.14, 0.14, 0], at: [-0.14, 0.14, 0], dir: [1, 0, 0], J: 60, P: 120, E: 0, foot: 0.04, round: 0.1, hard: Infinity, with: '돌' });
      w.run(6);
      say(how, '| 간 만큼(m)', r(w.T.at(k, w.own.time.read.now()).p));
    }
  }],
  밑의것: ['1.5m에서 누운 채 떨어진 것이 질항아리와 널(양 끝을 괸 것)에 부딪힌다. 산 이, 숨진 이, 살덩이. 짐작: 몸은 곧게만 떨어지고 살덩이는 굳은 몸의 셈이라 밑에 준 세기가 다르다', async () => {
    for (const how of ['깬 이', '숨진 이', '살덩이']) {
      const w = S([{ kind: '항아리', at: { p: [0, 0, 0] } }, ...(how === '살덩이' ? [{ kind: '살덩이', at: { p: [4, 0, 4] } }] : [])], { people: how === '살덩이' ? [] : [who(1, [4, 0, 4])], plans: still }), k = how === '살덩이' ? w.find('살덩이').k : be(w, 1, how);
      put(w, k, [0, 1.7, 0]);
      const J = w.find('항아리').k;
      w.run(4);
      const B = w.own.ledger.read.lines().flatMap((l) => (l.ops ?? []).filter((o) => o[0] === 'blows.put').map((o) => o[1]));
      say(how, '| 항아리', w.T.of(J)?.kind ?? '깨짐', '| 항아리가 받은 세기(J)', r(B.filter((b) => b.on === J).map((b) => b.J), 0), '| 제가 받은 세기', B.filter((b) => b.on === k).map((b) => (b.part ?? '') + r(b.J, 0)).slice(0, 5).join(' '), '| 멈춘 데', r(w.T.at(k, w.own.time.read.now()).p));
    }
  }],
  낮은턱: ['자는 이가 돌판 위로 떨어진다. 높이 0.25 · 0.29 · 0.31 · 0.35m. 짐작: 0.3에서 갈려 밑으로는 아무것도 안 받는다', async () => {
    for (const h of [0.25, 0.29, 0.31, 0.35, 0.6]) {
      const w = S([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who(1, [4, 0, 4])], plans: still }), k = be(w, 1, '자는 이');
      put(w, k, [0, 0.1 + h, 0]);
      w.run(3);
      const b = w.own.bodies.read.of(k), B = w.own.ledger.read.lines().flatMap((l) => (l.ops ?? []).filter((o) => o[0] === 'blows.put' && o[1].on === k).map((o) => (o[1].part ?? '') + r(o[1].J, 1)));
      say(h, 'm | 받은 세기(J)', B.join(' ') || '없음', '| 상처', JSON.stringify(b.wounds), '| 자나', b.asleep ? 1 : 0);
    }
  }],
  물결: ['2m 물에 큰 돌이 떨어져 물결이 퍼진다. 3m 옆에 떠 있는 숨진 이 · 산 이 · 살덩이. 짐작: 살덩이만 밀린다', async () => {
    for (const how of ['깬 이', '숨진 이', '살덩이']) {
      const g = ground(() => -200, () => 200), P0 = [3, -0.3, 0],
        w = S([{ kind: '큰돌', at: { p: [6, -2, 6] } }, ...(how === '살덩이' ? [{ kind: '살덩이', at: { p: P0 } }] : [])], { ground: g, people: how === '살덩이' ? [] : [who(1, P0)], plans: still, more: { mats: { 살: { dens: 940 } } } });
      const k = how === '살덩이' ? w.find('살덩이').k : be(w, 1, how);
      w.run(5);
      const a = w.T.at(k, w.own.time.read.now()).p;
      put(w, w.find('큰돌').k, [0, 4, 0]);
      w.run(8);
      const B = w.own.ledger.read.lines().flatMap((l) => (l.ops ?? []).filter((o) => o[0] === 'blows.put' && o[1].on === k).map((o) => r(o[1].P, 2)));
      say(how, '| 앞', r(a), '| 뒤', r(w.T.at(k, w.own.time.read.now()).p), '| 물결이 민 양(N·s)', B.join(' ') || '없음');
    }
  }],
  비맞기: ['큰비 속에 십 분 누워 있는 산 이 · 숨진 이 · 살덩이. 짐작: 셋이 같은 만큼 젖는다', async () => {
    for (const how of ['깬 이', '숨진 이', '살덩이']) {
      const w = S(how === '살덩이' ? [{ kind: '살덩이', at: { p: [0, 0, 0] } }] : [], { sky: { air: { day: 20, night: 20 }, wind: 0.2, cover: 1, rain: 20 }, people: how === '살덩이' ? [] : [who(1, [0, 0, 0])], plans: still }), k = how === '살덩이' ? w.find('살덩이').k : be(w, 1, how);
      w.run(601);
      say(how, '| 젖은 몫', r(w.T.of(k).s.wet ?? 0, 3), '| 겉이 품는 물(kg)', r(w.T.sips(k), 3));
    }
  }],
  낮은턱물건: ['같은 높이에서 살덩이와 항아리가 떨어진다. 짐작: 물건은 0.3에서 안 갈리고 이어진다', async () => {
    for (const kind of ['살덩이', '항아리']) for (const h of [0.1, 0.25, 0.29, 0.31, 0.6]) {
      const w = S([{ kind: '판돌', at: { p: [0, 0, 0] } }, { kind, at: { p: [4, 0, 4] } }]), k = w.find(kind).k;
      put(w, k, [0, 0.1 + h, 0]);
      w.run(3);
      say(kind, h, 'm | 받은 세기(J)', w.own.ledger.read.lines().flatMap((l) => (l.ops ?? []).filter((o) => o[0] === 'blows.put' && o[1].on === k).map((o) => r(o[1].J, 1))).slice(0, 3).join(' ') || '없음');
    }
  }],
  튄물둘: ['튄물을 자리를 바꿔 다시. 물가에 선 살덩이, 짚단, 옷, 숨진 이(누움)도 함께. 짐작: 사람이면 숨졌어도 젖고 물건은 다 0', async () => {
    const g = ground((x) => (Math.abs(x) < 1 ? -60 : 0), (x) => (Math.abs(x) < 1 ? 60 : 0)),
      w = S([{ kind: '선살덩이', at: { p: [-1.3, 0, 0] } }, { kind: '짚단', at: { p: [1.45, 0, 0.9] } }, { kind: '옷', at: { p: [-1.3, 0, 0.8] } }, { kind: '큰돌', at: { p: [4, 0, 4] } }], { ground: g, people: [who(1, [1.3, 0, 0], { pose: 'stand' }), who(2, [-1.4, 0, -1.2])], plans: still });
    be(w, 2, '숨진 이');
    put(w, w.find('큰돌').k, [0, 4, 0]);
    w.run(5);
    say('젖은 몫 | 선 사람', r(w.T.of(w.k(1)).s.wet ?? 0, 3), '| 숨진 이', r(w.T.of(w.k(2)).s.wet ?? 0, 3), '|', ['선살덩이', '짚단', '옷'].map((n) => n + ' ' + r(w.find(n).s.wet ?? 0, 3)).join(' | '));
  }],
};
const want = process.argv.slice(2);
for (const [n, [t, f]] of Object.entries(P)) {
  if (want.length && !want.some((x) => n.includes(x))) continue;
  console.log('\n[' + n + '] ' + t);
  try { await f(); } catch (e) { console.log('  멈춤:', e.message, (e.stack ?? '').split('\n').slice(1, 4).join(' | ')); }
}
