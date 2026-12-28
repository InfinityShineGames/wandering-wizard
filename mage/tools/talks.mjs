// 사람들이 하루 동안 나눈 말과 주고받은 것을 읽는다: node tools/talks.mjs <땅> <시간> [raw]
// 말의 이름(부탁 · 거절 · 고마움)은 여기서 내용을 보고 붙인다. 엔진에는 없다
// <땅>은 하루까지만 처음부터 산다. 그보다 뒤는 마을의 저장을 연다: 'sky-1-30' 은 마지막 저장, 'sky-1-30@7200' 은 그때(분)부터
import { pick } from './village.mjs';
import { build } from '../engine/3-run/build.js';
import { make as mindOf } from '../engine/2-mind/mind.js';
import { make as firstOf } from '../engine/3-run/first.js';
import { core, hole } from '../engine/0-kernel/say.js';
const [, , n = 'brook', hours = '24', raw] = process.argv,
  { land, ...from } = await pick(n),
  M = mindOf(land.known),
  F = firstOf({ ...land, mind: M }),
  hm = (t) => `${Math.floor(t / 86400) ? Math.floor(t / 86400) + '일 ' : ''}${Math.floor((t % 86400) / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`,
  nameOf = (f) => land.known.faces[f]?.name ?? f,
  S = { hunger: '배고픔', thirst: '목마름', sleepy: '졸림', cold: '추움', ill: '아픔', well: '괜찮음', poor: '집에 먹을 것이 적음', sorry: '미안해함' };
const who = (v) => (v === 'i' ? '나' : v === 'you' ? '그대' : v?.nm ? v.nm : v?.at ? '저기 있던 사람' : v === '?' ? '누구' : typeof v === 'number' ? nameOf(v) : JSON.stringify(v)),
  at = (p) => (p ? `(${p.map((x) => Math.round(x)).join()})` : '모르는 데'),
  VERB = { 'join.grip': '집다', 'join.lay': '건네다', 'part.drop': '놓다', gulp: '먹다', force: '치다', say: '말하다', go: '가다' };
const fact = (f) => {
  if (!f) return '?';
  if (f.do)
    return `${who(f.w)}이 ${f.x ?? ''}${f.n > 1 ? ' ' + f.n : ''} ${f.from !== undefined ? who(f.from) + '에게서 ' : ''}${f.touch ? '손 얹다' : (VERB[f.how ? f.do + '.' + f.how : f.do] ?? f.do)}${f.to !== undefined ? ' → ' + who(f.to) : ''}${f.c ? ' 「' + line(f.c) + '」' : ''}${f.took ? ' (남의 것)' : ''}${f.src !== undefined ? ` [${who(f.src)}에게 들음, ${f.hop}다리]` : ''}`;
  if (f.nm !== undefined) return `${who(f.w)}의 이름 ${f.nm ?? '모름'}`;
  if (f.s) return `${who(f.w)} ${S[f.s] ?? f.s}`;
  if (f.eat) return `${f.x} 먹으면 앓음`;
  if (f.p !== undefined) return `${f.x ?? who(f.w)} 있는 데 ${f.p === '?' ? '?' : at(f.p)}`;
  return who(f.w);
};
export const line = (c) => {
  if (c.want?.know) return '물음: ' + fact(c.want.know) + ` (${hole(c.want.know)}?)`;
  if (c.want) return (c.not ? '싫다: ' : '바람: ') + fact(c.want);
  if (c.will) return '하겠다: ' + fact(c.will);
  if (c.feel !== undefined) return (c.feel >= 1 ? '고맙다: ' : c.feel > 0 ? '좋다: ' : c.feel <= -1 ? '싫다/미안: ' : '언짢다: ') + fact(core(c));
  return (c.not ? '아니다: ' : '알림: ') + fact(c);
};
let N = 0,
  J = 0;
const C = {},
  minds = {
    born: F,
    receive: (m, v) => {
      for (const h of v.happened ?? []) if (h.to?.hand === 'me' || h.touch) if (!h.offer) console.log(`${hm(v.t)}    ${nameOf(h.who?.face)} → ${nameOf(m.me)} ${h.like ?? (h.hit ? '침' : '손 얹음')} ${h.n ?? ''}`);
      return M.receive(m, v);
    },
    judge: (m) => {
      const r = M.judge(m);
      J++;
      C[r.why] = (C[r.why] ?? 0) + 1;
      if (r.say) {
        N++;
        console.log(`${hm(m.t)} ${nameOf(m.me)} → ${typeof r.say.to === 'object' ? nameOf(r.say.to.face) : r.say.to} ${r.say.c.hey ? '「' + r.say.c.hey + '」 ' : ''}${raw ? JSON.stringify(r.say.c) : line(r.say.c)}  ${r.say.loud}`);
      }
      return r;
    },
  },
  w = build(land, { ...from, strict: true, minds });
const c0 = process.cpuUsage().user;
w.run(+hours * 3600);
console.log(`말 ${N} · 고른 수 ${J} · CPU ${((process.cpuUsage().user - c0) / 1e6).toFixed(1)}초`, JSON.stringify(C));
for (const [, m] of w.save().minds)
  console.log(
    nameOf(m.me),
    '외로움',
    Math.round(m.heart.lonely),
    '심심',
    Math.round(m.heart.bored),
    '사이',
    Object.entries(m.rel)
      .map(([f, r]) => `${nameOf(f)} ${Math.round(r.like)}/${Math.round(r.sore)}`)
      .join(' · ')
      .slice(0, 300),
    '일',
    m.ev.length,
    '빚',
    JSON.stringify(m.goods.owe).slice(0, 200),
  );
