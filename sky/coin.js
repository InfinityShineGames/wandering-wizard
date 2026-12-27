// 부르는 말이 없던 자리에 붙이는 말. 말하는 사람이 거기서 본 것과 한 것에서 나온다. 판단에는 쓰지 않는다
import { core } from './said.js';
import { PEOPLE, SPOTS, HOMES, STUFF as X } from './land.js';
import { named, callsName, hails, dwell, together } from './known.js';
import { guess } from './mind.js';
import { ways } from './matter.js';
const WHAT = { stone: '바위', altar: '제단', roof: '지붕', water: '물가' },
  HOW = { 해넘이: '노을', 앉기: '쉬는', 말: '이야기', 먹기: '밥 먹는' };
const most = (o) => {
  let b = null,
    n = 0,
    all = 0;
  for (const k in o ?? {}) {
    all += o[k];
    if (o[k] > n) {
      n = o[k];
      b = k;
    }
  }
  return [b, n, all];
};
export function coin(P, me) {
  const kind = Object.keys(WHAT).find((k) => P.see[k]),
    noun = WHAT[kind] ?? '터',
    [w, n, all] = most(P.who),
    [d, m] = most(P.did);
  if (w && n > 40 && n > all * 0.6 && (!me || +w === me.id || named(me, +w))) return `${PEOPLE[w].name} ${noun}`;
  if (d && m >= 2 && HOW[d]) return `${HOW[d]} ${noun}`;
  return P.see.view ? `해 지는 ${noun}` : P.see.seat ? `쉬는 ${noun}` : `저쪽 ${noun}`;
}

// ---- 무엇을 이름으로 부르고 무엇을 보이는 대로 말하나. 말하는 사람이 아는 만큼이다. 판단에는 쓰지 않는다
const far = (me) => PEOPLE[me.id].from;
// 물건의 이름을 아나
export const nameX = (me, x) => !!X[x] && !X[x].odd && (!X[x].see || !!me.mem.nx?.[x] || (far(me) ? far(me).names.includes(x) : !X[x].far));
// [잇는 꼴, 꾸미는 꼴]
export const LOOKS = {
  빨강: ['빨갛고', '빨간'],
  단내: ['단내 나고', '단내 나는'],
  둥긂: ['둥글고', '둥근'],
  고움: ['곱고', '고운'],
  비린내: ['비리고', '비린'],
};
const MORE = {
  ...LOOKS,
  맑음: ['맑고', '맑은'],
  흐름: ['흐르고', '흐르는'],
  비늘: ['비늘 있고', '비늘 있는'],
  매끈: ['매끈하고', '매끈한'],
  껍데기: ['껍데기가 있고', '껍데기 있는'],
  걸쭉: ['걸쭉하고', '걸쭉한'],
  구수: ['구수하고', '구수한'],
  뿌리: ['뿌리 같고', '뿌리 같은'],
  흙내: ['흙내 나고', '흙내 나는'],
  노릇: ['노릇하고', '노릇한'],
  잎: ['잎이 달리고', '잎 달린'],
  푸름: ['푸르고', '푸른'],
  덩이: ['두툼하고', '두툼한'],
  줄기: ['길쭉하고', '길쭉한'],
  마름: ['바싹 마르고', '바싹 마른'],
  나무: ['나무 같고', '나무 같은'],
  축축: ['축축하고', '축축한'],
  낟알: ['자잘하고', '자잘한'],
  가루: ['보드랍고', '보드라운'],
  흼: ['하얗고', '하얀'],
};
// 이름을 모르면 아는 것 가운데 닮은 것에 빗대고, 닮은 것도 없으면 생김새를 말한다
export function describe(me, x) {
  if (nameX(me, x) || !X[x] || X[x].odd) return x;
  const g = guess(me, x),
    l = g.like;
  if (l && g.odd <= 0.5 && nameX(me, l)) return X[x].d && !X[x].h && X[l].d && !X[l].h ? l : `${l} 같은 것`;
  const L = X[x].see.filter((q) => MORE[q]).slice(-2);
  return L.length ? L.map((q, i) => MORE[q][i === L.length - 1 ? 1 : 0]).join(' ') + ' 것' : '저것';
}
// 자리의 이름. 모르면 null
export function placeNm(me, r) {
  if (HOMES[r]) {
    if (!far(me)) return '';
    const L = dwell(me, r)
      .filter((q) => q !== me.id && named(me, q))
      .sort((a, b) => PEOPLE[b].age - PEOPLE[a].age);
    return L.length ? `${PEOPLE[L[0]].name}네` : null;
  }
  if (!SPOTS[r]) return '';
  const nm = me.mem.place[r]?.nm;
  return nm ?? (far(me) ? null : (SPOTS[r].name ?? null));
}
const num = (r) => +String(r).slice(1);
// 말 하나에 나오는 사람 · 물건 · 자리 가운데 말하는 사람이 이름을 모르는 것을 적어 둔다. no 1 얼굴만 안다 2 이름만 들었다
export function annotate(me, e) {
  const no = {},
    nx = {},
    pl = {},
    seen = (q, bn) => {
      if (q > 0 && PEOPLE[q] && !named(me, q)) no[q] = bn ? 2 : 1;
    },
    item = (x) => {
      if (X[x] && !X[x].odd && !nameX(me, x)) nx[x] = describe(me, x);
    };
  const walk = (c) => {
    if (!c) return;
    seen(c.w, c.bn);
    seen(c.who);
    for (const r of [c.to, c.from, c.at, c.own, c.on]) {
      if (typeof r === 'number') seen(r);
      else if (/^[pm]\d/.test(r ?? '')) seen(num(r));
      else if (HOMES[r] || SPOTS[r]) {
        const n = placeNm(me, r);
        if (n === null || (n && far(me))) pl[r] = n;
      }
    }
    if (/^p\d/.test(c.x ?? '')) seen(num(c.x));
    else item(c.x);
    item(c.give?.x);
    if (c.p) {
      const w = ways().find((k) => k.name === c.p);
      if (w) {
        item(w.out);
        for (const x in w.need) item(x);
      }
    }
    for (const k of [c.want, c.will, c.know, c.of, c.c]) if (k && typeof k === 'object') walk(k);
  };
  if (typeof e.to === 'number') seen(e.to);
  seen(e.src);
  walk(e.c);
  if (core(e.c)?.nm !== undefined) for (const k in nx) delete nx[k];
  if (Object.keys(no).length) e.no = no;
  if (Object.keys(nx).length) e.nx = nx;
  if (Object.keys(pl).length) e.pl = pl;
  if (typeof e.to === 'number' && hails(e.c) && callsName(me, e.to)) e.hey = 1;
  return e;
}
// 말에 이름으로 나온 사람들
export function namesIn(e) {
  const L = new Set(),
    walk = (c) => {
      if (!c || c.nm === 1) return;
      for (const q of [c.w, c.who, typeof c.to === 'number' ? c.to : /^[pm]\d/.test(c.to ?? '') ? num(c.to) : 0])
        if (q > 0 && q !== e.w && q !== e.to && !e.no?.[q]) L.add(q);
      for (const k of [c.want, c.will, c.know, c.of, c.c]) if (k && typeof k === 'object') walk(k);
    };
  walk(e.c);
  return [...L];
}
export function itemsIn(e) {
  const L = new Set(),
    walk = (c) => {
      if (!c) return;
      for (const x of [c.x, c.give?.x]) if (X[x] && !X[x].odd && !e.nx?.[x]) L.add(x);
      for (const k of [c.want, c.will, c.know, c.of, c.c]) if (k && typeof k === 'object') walk(k);
    };
  walk(e.c);
  return [...L];
}
// 말에 정말 나오는 자리
export const spoken = (f) => (f.a === '이동' ? f.to : f.a ? null : f.at);
export const lived = (me, q) => together(me.id, q);
