// 값과 앞날의 작은 장면들. 까닭을 뒤집은 짝으로 적는다(docs/BIG.md 의 ㄴ · ㄷ · ㄹ)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { home } from './home.js';
import { man, grip, gulp, rest } from './kit.js';
import { ground } from './kit4.js';
import { load } from '../0-land/load.js';
import { make as common } from '../2-mind/common.js';
import { make as memory } from '../2-mind/memory.js';
import { make as ways } from '../2-mind/way.js';
import { make as tools } from '../2-mind/tools.js';
import { make as nature } from '../2-mind/nature.js';
import { make as recall } from '../2-mind/recall.js';
import { make as trust } from '../2-mind/trust.js';
import { make as ahead } from '../2-mind/ahead.js';
import { make as price } from '../2-mind/price.js';
import { day, scat, spots, tale, those } from './lives.js';
import { whiff } from '../0-kernel/nose.js';
const { known: K, truth: B } = load('brook'),
  RAW = fs.readFileSync(new URL('./lived.json', import.meta.url));
// 마 셋을 둔 배고픈 사람. 둘은 시켜서 먹이고 그 뒤로는 제가 고른다. rot 마가 썩은 만큼
const farm = (rot, sec, nature = {}, { cold = 0, thirst = 5, water, hunger = 60, gut = 0, mut, clad } = {}) => {
  const lived = JSON.parse(RAW);
  mut?.(lived);
  const names = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름', '오줌'],
    w = home([man(1, [0, 0, 1], { nature, body: { hunger, thirst, tired: 5, sleepy: 5, gut, cold }, ...(clad ? { clad } : {}), force: 1 })], [{ kind: '마', n: 3, at: { p: [0.6, 0, 1] } }, ...(water ? [{ kind: '양동이', at: { p: [-1.6, 0, 1] } }, { kind: '개울물', n: 6, at: { in: 1 } }] : [])], {
      ground: ground(),
      start: 9 * 3600,
      force: { 1: [[grip([0.6, 0, 1], '마', 2), gulp({ hand: 0, like: '마' }, 2)]] },
      more: { kinds: Object.fromEntries(names.map((k) => [k, K.kinds[k]])), truth: B.kinds, top: { dung: '뒷거름', urine: '오줌' }, known: { lived } },
    });
  if (rot) w.own.things.do.turn(w.T.all().find((o) => o.kind === '마').k, { rot });
  w.run(sec);
  return w;
};
test('겪은 것은 그때 지각한 모습으로 남는다: 썩은 마를 먹고 앓으면 썩은 마를 탓하고, 성한 마의 앎은 그대로다', () => {
  const A = common({ ...K, lived: JSON.parse(RAW) }).lore,
    fine = 'e ' + A.same(A.kin({ like: '마', n: 1, look: {} }).i),
    /* 앓음은 배가 비는 두 시간쯤까지 는다. 마지막으로 는 것을 느낀 때가 먹은 지 2.0시간이고, 그만큼을 더 안 달라져야 멎은 줄 아니 4.0시간에 돌아본다 */ bad = farm(0.9, 5 * 3600).mind(1),
    good = farm(0, 5 * 3600).mind(1);
  assert.equal(bad.know[fine], undefined, '성한 마를 탓하지 않는다');
  assert.ok(Object.entries(bad.know).some(([k, v]) => /^(l )?e /.test(k) && v.sick > 3), '먹은 것이 앓게 했다고 안다');
  assert.ok(good.know[fine] && !(good.know[fine].sick > 0), '성한 마를 먹은 짝은 성한 마의 앎이 는다');
});
test('썩은 마가 앓게 하는 줄 모르던 사람도 먹고 앓으면 안다. 옷을 입었든 벗었든. 성한 마를 먹은 짝은 앓는다고 안 배운다', () => {
  /* 썩은 냄새가 나는 마를 먹어 본 줄을 뺀다 */ const mut = (l) => (l.body = l.body.filter((r) => !(r.do === 'gulp' && l.look[r.b].like === '마' && l.look[r.b].smell?.foul))),
    /* 먹은 것 때문에 앓는 줄로 아는 만큼과, 벗고 있으면 앓는 줄로 아는 만큼 */ knows = (rot, clad) => ((k) => [Math.max(0, ...Object.entries(k).filter(([q]) => q.startsWith('e ')).map(([, v]) => v.sick ?? 0)), Math.max(0, ...Object.entries(k).filter(([q]) => q.startsWith('c ')).map(([, v]) => -(v.sick ?? 0)))])(farm(rot, 5 * 3600, {}, { mut, clad }).mind(1).know);
  for (const clad of [undefined, [{ kind: '옷' }]]) {
    const [bad, bare] = knows(0.9, clad),
      [good] = knows(0, clad);
    assert.ok(bad > 5 && good < 1, `${clad ? '입음' : '벗음'}: 썩은 마 ${bad}, 성한 마 ${good}`);
    assert.ok(bare < 10, `벗은 탓 ${bare}`);
  }
});
/* 처음 보는 열매 열 알 곁의 사람. 한 알은 시켜서 먹이고 그 뒤로는 제가 고른다. bad 떫은 몫, H 시간, ail 처음부터 앓는 만큼. 시킨 한 알 뒤로 먹은 알 */
const berries = (bad, H, ail = 0) => {
  const names = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름', '오줌'],
    of = structuredClone(B.kinds.마.of),
    first = [0.6, 0, 1],
    hue = [0.8, 0.1, 0.1];
  of['떫은 것'] = bad;
  of.물 -= bad;
  const w = home([man(1, [0, 0, 1], { clad: [{ kind: '옷' }], body: { hunger: 60, thirst: 5, tired: 5, sleepy: 5, gut: 0, sick: ail }, force: 1 })], [{ kind: '양동이', at: { p: [-1.6, 0, 1] } }, { kind: '개울물', n: 6, at: { in: 0 } }, { kind: '열매', n: 1, at: { p: first } }, ...Array.from({ length: 9 }, (_, i) => ({ kind: '열매', at: { p: [0.6 + 0.12 * (i % 5), 0, 1.15 + 0.12 * Math.floor(i / 5)] } }))], {
    ground: ground(),
    start: 8 * 3600,
    force: { 1: [[grip(first, '열매'), gulp({ hand: 0, like: '열매' }, 1)]] },
    more: { kinds: { ...Object.fromEntries(names.map((k) => [k, K.kinds[k]])), 열매: { mat: '날것', parts: [{ name: '몸', mat: '날것', rod: [[0, 0.03, -0.05], [0, 0.03, 0.05]], r: 0.03 }], fill: 0.8, count: '알', worth: 1, hue } }, truth: { ...B.kinds, 열매: { ...B.kinds.마, of, hue } }, top: { dung: '뒷거름', urine: '오줌' }, known: { lived: JSON.parse(RAW) } },
  });
  w.run(H * 3600);
  return { eaten: w.did(1).reduce((s, d) => s + (d.do === 'gulp' && d.act.what.like === '열매' ? d.n : 0), 0) - 1, sick: w.own.bodies.read.of(w.k(1)).sick };
};
test('먹고 앓은 열매는 배가 고파도 덜 먹는다. 해롭지 않은 열매면 먹는다. 딴 일로 똑같이 앓는 이도 먹는다', () => {
  const [bad, good, ill] = [berries(0.004, 6), berries(0, 6), berries(0, 6, 60)];
  assert.ok(bad.sick > 30 && good.eaten > 4 && bad.eaten < good.eaten / 2 && ill.eaten > 2 * bad.eaten, JSON.stringify({ bad, good, ill }));
});
test('역한 것은 겪어 본 것이든 아니든 그만큼 못 견딜 것이다: 냄새를 꺼리지 않는 사람이 여느 사람보다 제 똥을 갑절 넘게 삼킨다', () => {
  /* 지키는 시험: 한 장면에서는 그날 어디 앉았느냐로 뒤집힌다(배고픔 64로 시작하면 앞의 엔진에서도 0.39와 0.34). 처음 배고픔 다섯에서 삼킨 것을 더해 본다(여덟 칸으로 느끼면 하루에 덜 자주 돌아봐 한 사람이 덜 집는다) */ const dung = (nature) => [56, 64, 72, 80, 88].reduce((sum, hunger) => sum + farm(0, 5 * 3600, nature, { hunger, gut: 70 }).did(1).filter((d) => d.do === 'gulp' && ['뒷거름', '오줌'].includes(d.act.what.like)).reduce((s, d) => s + (d.n ?? 0), 0), 0),
    plain = dung({}),
    blunt = dung({ 끌림: 0 });
  /* 맛본 것은 닮은 겪은 것(뒷거름)의 겪음으로도 쌓인다. 한 번 맛보고 아니면 그만둔다(앞에는 0.03kg씩 거듭 맛봐 다섯 장면에 0.69kg) */ assert.ok(blunt > 2 * plain && blunt > 0.1, `여느 ${plain}kg, 안 꺼리는 이 ${blunt}kg`);
});
test('목마르고 물이 없으면 여느 사람도 제 오줌을 마신다. 물이 남아 있는 동안은 오줌보다 물을 갑절 넘게 마신다', () => {
  /* 통이 엎어져 물이 없어지면 그 뒤는 물이 없는 쪽과 같다. 그래서 물이 남아 있는 동안만 센다. 60에서 시작하면 마의 물기로 다섯 시간 내내 50을 안 넘어, 마실지가 그때 누운 자리로 갈린다 */ const drank = (water) => {
      const w = farm(0, 1, {}, { hunger: 88, gut: 70, thirst: 75, water });
      for (let t = 0; t < 5 * 3600 && !(water && !w.T.all().some((o) => o.kind === '개울물' && o.at.in !== undefined && o.n > 0.5)); t += 300) w.run(300);
      return w.did(1).filter((d) => d.do === 'gulp' && d.n > 0).reduce((o, d) => ((k) => ({ ...o, [k]: (o[k] ?? 0) + d.n }))(d.act.what.in ?? d.act.what.like), {});
    },
    [dry, wet] = [drank(false), drank(true)];
  assert.ok(dry['오줌'] > 0.05, JSON.stringify(dry));
  assert.ok(wet['개울물'] > 0.5 && wet['개울물'] > 2 * (wet['오줌'] ?? 0), JSON.stringify(wet));
});
// 느낌은 100에서 멎지만 해는 멎지 않는다. 앞에는 둘 다 100에 닿으면 같다고 쳐서, 타는 옷을 입은 채 숨졌다
test('끝까지 다칠 일이라도 덜 다치는 쪽이 낫다. 무엇을 해도 똑같이 다치면 하나 마나다', () => {
  const { m, V } = ask(farm(0, 60)),
    t = V.tally(m),
    burn = (r, n, from = 0) => t.here(from, n).map(([e, ...q]) => [{ ...e, hurt: r }, ...q]),
    /* 가만히 있으면 한 시간 내내 분마다 r 씩 다친다. 0.4분 만에 떼면 그 뒤로 분마다 after 씩 */ u = (r, after) => t.cost(burn(r, 60)) - t.cost([...burn(r, 0.4), ...burn(after, 59.6, 0.4)]);
  assert.ok(u(1347, 0) > u(1347, 700) && u(1347, 700) > 1000, [u(1347, 0), u(1347, 700)].join());
  assert.ok(Math.abs(u(1347, 1347)) < 1e-6 * t.cost(burn(1347, 60)), String(u(1347, 1347)));
  assert.ok(Math.abs(u(0, 0)) < 1, String(u(0, 0)));
});
test('그려 본 데와 정말 놓는 데가 같다: 놓았다 집었다를 되풀이하지 않는다', () => {
  for (const s of [1, 2]) {
    const w = scat(spots(s));
    w.run(7 * 3600);
    const { n } = tale(w);
    assert.ok((n['grip:마'] ?? 0) < 45 && (n.lay ?? 0) < 45, `${s}: ${JSON.stringify(n)}`);
  }
});
test('마저 올 것은 때에 맞춰 온다: 먹으면 몇 시간에 걸쳐 덜 춥다고 아는 사람도, 1분 뒤를 내다볼 때는 아직 춥다', () => {
  /* 마를 삼키고 돌아본 뒤에, 여기 그대로 있으면 추위가 어디로 갈 줄 아나 */ const then = (rate) => {
    const { m, V } = ask(farm(0, 600, {}, { cold: 70, mut: (l) => l.body.filter((r) => r.do === 'gulp' && those(l, '마').includes(r.b)).forEach((r) => (r.late.find((x) => x.what === 'cold').rate = rate)) })),
      t = V.tally(m);
    return [m.self.g.cold, ...[1, 3, 60].map((n) => t.bears(t.here(0, n)).cold.x)];
  };
  const [now, one, three, hour] = then(-20),
    [was, , , flat] = then(0);
  assert.ok(now > 20 && now - one < 10 && now - three < 10, `${now} → ${one} ${three}`);
  assert.ok(now - hour > 10, `${now} → ${hour}`);
  /* 짝: 마저 올 것이 없다고 알면 한 시간 뒤에도 춥다 */ assert.ok(flat > was - 10, `${was} → ${flat}`);
});
test('안 하면 못한 일은 안 한다: 배부르고 목 안 마르면 눈앞의 아는 마와 물을 고픈 이의 넷에 하나도 안 삼킨다', () => {
  const ate = (hunger) => day(undefined, { body: { hunger, thirst: 0 }, h: 10, H: 1 }).did(1).filter((d) => d.do === 'gulp').reduce((s, d) => s + (d.n ?? 0), 0),
    [full, hungry] = [ate(0), ate(60)];
  /* 배고픔이 1쯤 되면 한 입씩은 집는다 */ assert.ok(hungry > 1 && full < hungry / 4, `배부른 이 ${full}kg, 고픈 이 ${hungry}kg`);
});
// 그 순간의 마음에 값을 묻는다. 엔진이 고를 때 쓰는 셈 그대로다
const ask = (w) => {
  const m = w.mind(1),
    C = common(w.land?.known ?? { ...K, lived: JSON.parse(RAW) }),
    M = memory(C),
    W = ways(C, M),
    X = { ...tools(C, M, W), T: nature(C, M, W) },
    R = recall(C, M, X),
    T = trust(C, M, X, R),
    F = ahead(C, X, R, T);
  return { m, R, F, V: price(C, X, R, T, F) };
};
test('금방 되는 일도 안 했을 때 한 시간 견딜 것과 견준다: 마려운 사람은 나중에 조금 배길 줄 알아도 볼일의 값이 견딜 것만 하다', () => {
  const worth = (full, sore) => {
    const { m, V } = ask(farm(0, 1));
    Object.assign(m.self.g, { full, sore: 21, hunger: 5 });
    m.know['l s part'] = { sore };
    const t = V.tally(m),
      { o } = t.O.find(({ o }) => o.self === 'part'),
      add = Object.fromEntries(Object.entries(o.e).filter(([g]) => g !== 'sec'));
    return [t.gain(t.lasting(m.self.p, 'stand', t.R0, 0, o.min), add).u - t.v * o.min, V.bear(m, 'full', full, 0, 60)];
  };
  for (const sore of [0, 2]) {
    const [gain, hour] = worth(82, sore);
    assert.ok(gain > hour * 0.8, `배 82, 나중에 ${sore}: ${gain} 과 ${hour}`);
  }
  /* 조금 마려울 때는 그만큼 작다 */ assert.ok(worth(20, 0)[0] < worth(82, 0)[0] / 10);
});
// 70-5: 앉아 있으면 아주 조금씩 덜 마렵더라고 한 번 잘못 안 것이 「가장 싼 길」이 되어, 빈 배의 0.1을 푸는 값이 139,000이 됐다
test('느리게 푸는 길을 하나 더 안다고 남은 느낌이 더 무거워지지 않는다. 빈 배의 0.1은 거의 아무것도 아니다', () => {
  const owes = (slow) => {
    const { m, V } = ask(farm(0, 1));
    Object.assign(m.self.g, { full: 5, hunger: 5, thirst: 5 });
    if (slow) for (let i = 0; i < 8; i++) m.know['p sit ' + i] = { full: -slow };
    const { owe } = V.tally(m);
    return [0, 0.1, 1, 10, 50, 100].map((x) => owe('full', x));
  };
  const was = owes(0);
  assert.ok(was.every((v, i) => !i || v >= was[i - 1]), was.join(' '));
  assert.ok(was[1] - was[0] < 0.01 * was[5], was.join(' '));
  for (const slow of [0.0001, 0.01, 1]) owes(slow).forEach((v, i) => assert.ok(v <= was[i] * 1.01 + 0.5, `한 시간에 ${slow}: ${v} 와 ${was[i]}`));
});
// 법칙-2: 추위가 100인데 낮에 배운 「서 있으면 나중에 더워진다」가 밤에도 더해져, 더위를 덜려고 자리를 옮겼다
test('한 몸이 얼면서 덥지는 않다: 언 몸은 다 녹은 뒤에야 더워지고, 안 추운 몸은 바로 더워진다. 거꾸로도 같다', () => {
  const at = (cold, heat, e, later) => {
    const { m, V } = ask(farm(0, 1));
    Object.assign(m.self.g, { cold, heat, hunger: 5 });
    const { cold: c, heat: h } = V.tally(m).bears([[e, 10]], later);
    return [c.x, h.x, c.s, h.s].map((v) => Math.round(v * 100) / 100);
  };
  assert.deepEqual(at(100, 0, { heat: 1 }, { heat: 30 }).slice(1, 2), [0]);
  assert.equal(at(100, 0, { heat: 1 }, { heat: 30 })[3], 0, '더위로 드는 것이 없다');
  assert.deepEqual(at(0, 0, { heat: 1 }).slice(0, 2), [0, 10]);
  /* 10이 2씩 풀리면 5분에 다 녹고 남은 5분을 더워진다 */ assert.deepEqual(at(10, 0, { cold: -2, heat: 1 }).slice(0, 2), [0, 5]);
  assert.deepEqual(at(0, 10, { cold: 1, heat: -2 }).slice(0, 2), [5, 0]);
  /* 둘 다 나중에 온다고 여기면 큰 쪽만 */ const [, , c, h] = at(0, 0, {}, { cold: 5, heat: 30 });
  assert.ok(c === 0 && h > 0, `${c} ${h}`);
});
// 75-2: 입은 뒤는 누운 것으로, 안 입는 쪽은 선 것으로 세어, 누운 것이 선 것보다 나은 만큼이 젖은 옷의 덕이 됐다
test('견주는 두 쪽이 다른 것은 그 일 하나뿐이다: 선 이에게든 누운 이에게든 옷의 덕은 옷의 앎만큼이고, 이대로 있는 것은 저와 견주어 0이다', () => {
  const at = (pose) => {
    const { m, V } = ask(farm(0, 1));
    Object.assign(m.self, { pose });
    Object.assign(m.self.g, { cold: 40, sleepy: 60, tired: 40, hunger: 5 });
    const t = V.tally(m);
    /* 한 시간에 추위를 6 던다고 아는 것 하나를 몸에 더한다 */ return [t.gain(t.here(0, 60)), t.gain(t.here(0, 60).map(([e, n, ...x]) => [{ ...e, cold: (e.cold ?? 0) - 0.1 }, n, ...x]))];
  };
  for (const pose of ['stand', 'sit', 'lie']) {
    const [same, warm] = at(pose);
    assert.ok(Math.abs(same.u) < 1e-6, `${pose}: 이대로 있는 덕 ${same.u}`);
    assert.equal(warm.g, 'cold', pose);
    for (const [g, v] of Object.entries(warm.share)) assert.ok(g === 'cold' ? v > 0 : Math.abs(v) < 1e-6, `${pose}: ${g} ${v}`);
  }
});
// 무른 마는 누운 몸에 눌려 등이 바닥에 닿는다. 마 위로 솟아 있지 않다고 「깔아 본 적 없는 것」으로 남아, 하루에 열네 번을 새로 깔아 봤다
test('마 위에 누우면 깐 것으로 겪는다. 옆에 누우면 아니다', () => {
  const lay = (x) => {
    const w = home([man(1, [0, 0, 1], { body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5 }, force: 1 })], [{ kind: '마', n: 1, at: { p: [1, 0, 1] } }], {
      ground: ground(),
      start: 9 * 3600,
      force: { 1: [[{ act: { do: 'pose', pose: 'lie', at: [x, x === 1 ? 0.09 : 0, 1] } }, rest(3000)]] },
      more: { kinds: Object.fromEntries(['마', '침대', '흙'].map((k) => [k, K.kinds[k]])), truth: B.kinds, known: { lived: JSON.parse(RAW) } },
    });
    w.run(2400);
    return Object.keys(w.mind(1).seen).filter((k) => k.startsWith('u '));
  };
  assert.equal(lay(1).length, 1);
  assert.equal(lay(2.2).length, 0);
});
// 침대의 꼭대기를 베개 끝(0.51m)으로 재서, 요(0.415m)에 누운 몸을 침대 곁에 닿은 것으로 적었다
test('침대에 누우면 침대를 깐 것으로 겪는다. 옆에 누우면 아니다', () => {
  const lay = (p) => {
    const w = home([man(1, [0, 0, 1], { body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5 }, force: 1 })], [{ kind: '침대', at: { p: [1.2, 0, 1] } }], {
      ground: ground(),
      start: 9 * 3600,
      force: { 1: [[{ act: { do: 'pose', pose: 'lie', at: p } }, rest(3000)]] },
      more: { kinds: Object.fromEntries(['침대', '흙'].map((k) => [k, K.kinds[k]])), truth: B.kinds, known: { lived: JSON.parse(RAW) } },
    });
    w.run(2400);
    assert.equal(w.mind(1).self.pose, 'lie');
    return Object.keys(w.mind(1).seen).filter((k) => k.startsWith('u ')).length;
  };
  assert.equal(lay([1.2, 0.415, 1]), 1);
  assert.equal(lay([-0.6, 0, 1]), 0);
});
// 타다 만 토막을 덮고 누워 네 시간에 40을 데던 것을 한 시간에 10으로 알아, 손대면 1분에 40을 덴다고 알면서도 덮었다. 그 침대에 불이 붙어 숨졌다
test('덮은 것은 몸에 닿아 있다: 손대면 데는 것을 덮으면 덴다고 내다보고, 물이 든 통을 덮으면 물에 닿는 줄 안다', () => {
  const w = home(
    [man(1, [0, 0, 1], { body: { hunger: 5, thirst: 5, tired: 5, sleepy: 40, cold: 40 }, force: 1 })],
    [{ kind: '디딤나무', at: { p: [2, 0, 1] } }, { kind: '나뭇가지', at: { p: [-2, 0, 1] } }],
    { ground: ground(), start: 21 * 3600, more: { kinds: Object.fromEntries(['디딤나무', '나뭇가지', '흙', '개울물'].map((k) => [k, K.kinds[k]])), truth: B.kinds, known: { lived: JSON.parse(RAW) } } },
  );
  w.run(1);
  const { m, F, R } = ask(w),
    T = F.world(m, []),
    at = (kin, in1) => F.rates(m, in1 ? [{ kin: in1, from: 0, p: [9, 0, 9], s: { in: 1 } }] : T, m.self.p, 'lie', R.sky(m), { wrap: { kin, p: [9, 0, 9], s: {} } }),
    looks = JSON.parse(RAW).look,
    lit = looks.findIndex((l) => l.like === '디딤나무' && l.lit),
    log = looks.findIndex((l) => l.like === '디딤나무' && !l.lit),
    water = looks.findIndex((l) => l.like === '개울물');
  assert.ok(at(lit).hurt * 60 > 0.5 * R.beside(m, lit, 0).hurt, `한 시간에 ${at(lit).hurt * 60}`);
  assert.ok(!(at(log).hurt > 0));
  assert.ok(at(log, water).cold > at(log).cold, `${at(log, water).cold} ${at(log).cold}`);
});
// 눈은 어림한 것에 얼마나 거칠게 본 것인지(r 1 ~ 5)를 함께 적는다. 그것을 모습으로 세어, 네 걸음 밖의 먹다 남은 마가 「겪어 본 적 없는 것」이 됐다(닮은 만큼 0.03). 배고픔 0에 마를 하루 7개씩 맛보고, 불붙은 토막을 먹어 보려고 쥐었다
test('거칠게 본 것도 그것이다: 얼마나 멀리서 봤든 같은 모습이면 똑같이 믿고, 모습이 다르면 덜 믿는다', () => {
  const A = common({ ...K, lived: JSON.parse(RAW) }).lore,
    at = (like, look) => A.kin({ like, n: look.n ?? 1, look });
  for (const [like, look] of [['마', { n: 0.35 }], ['마', { n: 0.35, wet: 0.35 }], ['디딤나무', { lit: 1, burnt: 0.71, hue: [0.1, 0.1, 0.1] }]])
    for (const r of [1, 3, 4, 5]) assert.equal(at(like, { ...look, r }).i, at(like, look).i, `${like} ${r}`);
  assert.equal(A.trust(at('마', { n: 0.35, r: 4 }).i), 1);
  assert.ok(A.trust(at('마', { n: 0.35, r: 4, smell: { foul: 1 } }).i) < 0.9, '냄새가 다르면 덜 믿는다');
});
// 추위 100에 찬물을 열세 번 마셨다. 스무 번 넘게 마셔 본 물이 「해 보는 값」 3,000이었다: 더 춥게 하더라고 아는 만큼을 0으로 치고 거기에 모르는 만큼을 더했고, 추위가 끝에 가 있어 더 나빠질 것이 없다고 쳤다
test('나쁘게 하더라고 아는 것은 해 볼 값이 없다. 느낌이 끝에 가 있어도 그렇다. 나쁘지 않더라는 것은 그래도 해 볼 만하다', () => {
  const at = (cold, does, times) => {
    const { m, V } = ask(farm(0, 1)),
      key = 'e ' + common({ ...K, lived: JSON.parse(RAW) }).lore.same(common({ ...K, lived: JSON.parse(RAW) }).lore.kin({ like: '개울물', n: 5 }).i);
    Object.assign(m.self.g, { cold, hunger: 5, thirst: 5 });
    m.know[key] = { cold: does };
    if (times) m.seen[key] = { t: m.t, one: 1, n: Object.fromEntries([...Object.keys(m.self.g), 'sick', 'hurt'].map((g) => [g, times])) };
    const t = V.tally(m);
    return t.luck(key, 1, 1, 0, 0);
  };
  /* 그날 그 사람은 찬물에 대해 추위를 190번 겪은 셈이었고(seen), 1kg에 2씩 더 춥게 하더라고 알았다. 짝은 아직 덜 겪었고 아무렇지 않더라고 안다 */ for (const cold of [60, 100]) {
    const [bad, open] = [at(cold, 2, 190), at(cold, 0, 60)];
    assert.ok(open > 500 && bad < 0.05 * open, `추위 ${cold}: 더 춥게 하더라는 것 ${bad}, 아직 모르는 것 ${open}`);
  }
});
test('오는 것을 비킬지는 맞으면 어떨 줄 아는지가 가른다: 돌은 비키고 짚단은 그냥 둔다. 맞아 본 적 없으면 짚단도 비킨다', async () => {
  const { come } = await import('../../scenes/Y/coming.mjs'),
    did = (o) => come({ sec: 3, ...o }).비킴;
  assert.equal(did({}), 1);
  assert.equal(did({ what: '짚63' }), 0);
  assert.equal(did({ 앎: 0, what: '짚63' }), 1);
  assert.equal(did({ 앎: 0, 겁: 0, what: '짚63' }), 0);
});
// 하루의 볼일 · 잠자리(V4). 번호가 큰 낯선 것은 거리마다 외운 것이 한데 섞여, 침대에서 2.6m 떨어진 오줌 46g을 물에 잠긴 것으로 알고 침대를 피했다
test('낯선 모습의 물에 닿은 것과 그 곁은 딴 일이다. 어느 쪽을 먼저 떠올려도 같다', () => {
  const at = (L) => {
    const w = farm(0, 1),
      { m, R } = ask(w),
      i = common(w.land?.known ?? { ...K, lived: JSON.parse(RAW) }).lore.kin({ like: '오줌', n: 0.046, look: { n: 0.046, thin: 0.71, hue: [0.8, 0.7, 0.4] } }).i;
    assert.ok(i >= JSON.parse(RAW).look.length, '장면이 틀렸다: 겪어 본 그것이다');
    return Object.fromEntries(L.map((d) => [d, R.beside(m, i, d)?.cold ?? 0]));
  };
  const [one, two] = [at([0, 2.58]), at([2.58, 0])];
  assert.deepEqual(one, two);
  assert.ok(one[0] > 5 && one[2.58] === 0, JSON.stringify(one));
});
test('안 되던 자리는 거듭 해야 할 만큼 비싸질 뿐, 거기까지 가는 때가 길어지지 않는다. 길어지면 그동안 서 있는 덕까지 그 일의 덕이 된다', () => {
  const go = (k) => {
    const { m, F } = ask(day(undefined, { h: 10, H: 0.02 }));
    const S = F.spots(m, F.view(m).T, m.self.p, 0, 1).filter((o) => o.bed),
      p = S[0]?.p;
    assert.ok(p, '장면이 틀렸다: 깔 것이 없다');
    if (k) m.fails.push({ do: 'pose', p, t: m.t - 3, k });
    return F.spots(m, F.view(m).T, m.self.p, 0, 1).filter((o) => o.bed && !o.wrap)[0].min;
  };
  assert.equal(go(5), go(0));
});
test('같은 냄새를 줄곧 맡으면 무뎌진다: 여섯 시간 누워 있을 데의 냄새도 몇 분어치다. 잠깐이면 그대로다', () => {
  assert.ok(whiff(360) < 2 * whiff(5) && Math.abs(whiff(0.1) - 0.1) < 0.01, [whiff(360), whiff(5), whiff(0.1)].join());
});
test('깔고 눕는 덕은 깔고 누워 본 줄 하나로만 센다: 침대에 닿아 앉은 줄을 바꿔도 침대 위는 그대로고 곁만 달라진다. 배긴 몸에는 침대가 맨땅보다 낫고, 깔아 본 적이 없으면 닿았을 때와 같은 줄 안다', () => {
  const bed = (l, r) => l.look[r.b]?.like === '침대' && !l.look[r.b].lit,
    lead = (mut) => {
      const { m, V } = ask(farm(0, 60, {}, { mut })),
        k = common({ ...K, lived: JSON.parse(RAW) }).lore.kin({ like: '침대', n: 1, look: {} }).i;
      m.self.g.sore = 60;
      const t = V.tally(m),
        at = (own) => t.ease(t.guess('lie', own)) - t.ease(t.guess('lie', ''));
      return [at('u ' + k), at(`n ${k} 0`)];
    },
    [on, by] = lead(),
    /* 닿으면 훨씬 덥혀 주더라고 겪었으면 */ [on1, by1] = lead((l) => l.body.filter((r) => r.gap === 0 && bed(l, r)).forEach((r) => (r.l = [{ what: 'cold', rate: 60, for: 3600 }]))),
    [bare, bare1] = lead((l) => (l.body = l.body.filter((r) => !(r.under && bed(l, r)))));
  assert.ok(on > 0, `배긴 몸의 침대 ${on}`);
  assert.ok(Math.abs(on1 - on) < 1e-9 && Math.abs(by1 - by) > 1, `위 ${on} → ${on1}, 곁 ${by} → ${by1}`);
  assert.ok(Math.abs(bare - bare1) < 1e-9, `${bare} ${bare1}`);
});
test('가다 막힌 것은 해 본 것이 아니다: 배고픈 이가 먹을 것으로 나섰다가 빈 양동이에 걸려도 돌아서 가서 먹는다. 양동이가 없는 길과 같이', async () => {
  const { yard } = await import('../../scenes/tmp/kit.mjs'),
    ate = (x) => {
      const w = yard({ n: 12, food: ['익은 마', '익은 마'], h: 10, H: 0, who: { p: [x, 0, 2.2], at: {}, nature: { 성미: 0.3 }, body: { hunger: 80 } } });
      w.run(300);
      return w.did(1).some((d) => d.do === 'gulp' && d.n > 0);
    };
  assert.deepEqual([ate(0), ate(-1.5)], [true, true]);
});
test('달려오는 사람도 구르는 돌처럼 다칠 것으로 치고 비킨다. 천천히 걸어오면 다칠 것으로 치지 않는다', async () => {
  const { run } = await import('../../scenes/E14/run.mjs'),
    [fast, slow] = [run({}), run({ pace: 0.3, sec: 10 })];
  assert.ok(fast.hurt === 0 && /hurt/.test(fast.did), JSON.stringify(fast));
  assert.ok(!/hurt/.test(slow.did), JSON.stringify(slow));
});
test('늘 마셔 온 물은 추워도 해 볼 것이 아니다. 마셔 본 적이 없으면 해 볼 것이다', async () => {
  const { yard } = await import('../../scenes/tmp/kit.mjs'),
    odd = (drunk) => {
      const w = yard({ n: 2, h: 12, H: 0, who: { p: [4.3, 0, 0], at: {}, body: { cold: 56 } }, mut: (l) => drunk || (l.body = l.body.filter((r) => !(r.do === 'gulp' && /물/.test(l.look[r.b].like)))) });
      w.run(1);
      const { m, F } = ask(w),
        T = F.view(m).T;
      assert.ok(T.some((t) => t.s.like === '개울물'), '장면이 틀렸다: 물이 안 보인다');
      return F.mouths(m, T, m.self.p, 1).filter((o) => o.odd && o.t.s.like === '개울물').length;
    };
  assert.equal(odd(1), 0);
  assert.ok(odd(0) > 0, '마셔 본 적 없는 물');
});
