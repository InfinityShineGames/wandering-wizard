// 물건을 보는 화면: 눌러서 자취를 읽고, 따라가고, 사람이 지닌 것과 한 자리에 놓인 것을 본다
import { PEOPLE, STUFF as X, HOMES, SPOTS, JOIN, WATER } from './land.js';
import { cellAt, roomOf } from './wet.js';
import { depthOf } from './course.js';
import { style } from './want.js';
import { plain, place, word, J } from './voice.js';
import { trail, ending, madeOf, whereIs, weigh, find, kindred } from './trail.js';
import { POS } from './nav.js';
const esc = (s) => String(s).replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`),
  P = (r) => r?.[0] === 'p' && /\d/.test(r[1]);
const many = (x, n) => {
  const k = Math.round(n * 10) / 10;
  return n < 0.95 ? '조금' : k === 1 ? '하나' : `${Math.round(n)}`;
};
const row = (x, l, n, small) =>
  `<div class="row"><button data-thing="${l.k}"><b>${esc(word(x))} <em>${many(x, n)}</em></b><small>${esc(small)}</small></button></div>`;
const lots = (S) => Object.entries(S ?? {}).flatMap(([x, L]) => L.filter((l) => l.n > 0.05 && X[x]).map((l) => [x, l])),
  KG = (L) => L.reduce((v, [x, l]) => v + (X[x].w ?? 0) * l.n, 0),
  kg = (v) => (v >= 9.95 ? Math.round(v) : v.toFixed(1).replace(/\.0$/, '')) + 'kg';
// 같은 물건 여러 뭉치는 한 줄로 모으고, 가장 큰 뭉치를 따라가게 한다
const heap = (S) => {
  const O = new Map();
  for (const [x, l] of lots(S)) {
    const q = O.get(x) ?? O.set(x, { x, n: 0, l }).get(x);
    q.n += l.n;
    if (l.n > q.l.n) q.l = l;
  }
  return [...O.values()];
};
export const ThingsUI = {
  // 화면에 그려진 하나가 세계의 어느 것인가
  lotOf([r, x, i, l0]) {
    if (l0) return l0;
    const L = (this.W.store[r]?.[x] ?? []).filter((l) => !l.at);
    let n = 0;
    for (const l of L) {
      n += l.n;
      if (i < n - 1e-6) return l;
    }
    return L.at(-1) ?? null;
  },
  tapThing(x, y) {
    const e = this.view.thing?.(x, y);
    if (e?.frame) {
      this.openFrame(e.frame);
      return true;
    }
    const l = e && (e.k ? { k: e.k } : this.lotOf(e.tag));
    if (!l?.k) return this.tapGround(x, y);
    this.openThing(l.k);
    return true;
  },
  // 물이나 판 자리를 눌렀나
  tapGround(x, y) {
    const S = this.W.sea;
    if (!S || !this.view.ground || this.view.dd > 42) return false;
    const c = cellAt(...this.view.ground(x, y)),
      h = roomOf(c);
    if (c < 0 || (h && !(this.view.op[h] < 0.5))) return false;
    const near = [c, c + 1, c - 1, c + 96, c - 96],
      f = (this.W.cuts ?? []).find((f) => f.cells.some((q) => q.up && near.includes(q.c)));
    if (!f && S.depth(c) < 0.004) return false;
    this.pool = { c, k: f?.k };
    this.tab = null;
    this.show2('water');
    return true;
  },
  pan_water() {
    const S = this.W.sea,
      { c, k } = this.pool,
      f = (this.W.cuts ?? []).find((q) => q.k === k),
      d = S.depth(c),
      h = roomOf(c),
      P2 = (v) => Math.round(v * 100),
      cm = d >= 0.01 ? `${(d * 100).toFixed(1)}cm` : `${Math.max(1, Math.round(d * 1000))}mm`,
      wet = d > 0.002 ? `지금 물이 ${cm} 깊이로 ${S.runs(c) && this.W.pour ? '흐릅니다' : '고여 있습니다'}.` : '지금은 물이 없습니다.',
      soak = h ? '' : ` 흙은 머금을 수 있는 물의 ${P2(S.damp(c))}%를 머금었습니다.`;
    if (!f)
      return [
        '물',
        `<p class="lead">${h ? `${esc(place(h))} 방바닥입니다. ` : ''}${wet}${soak}</p><p class="lead">비는 먼저 흙에 스밉니다. 스미지 못하고 남은 물이 낮은 데로 흐르고, 막힌 데에 고입니다.</p>`,
      ];
    const up = f.cells.filter((q) => q.up),
      W2 = Object.entries(up.reduce((o, q) => ((o[q.w] = (o[q.w] ?? 0) + 1), o), {})).sort((a, b) => b[1] - a[1]),
      L = (up.reduce((s, q) => s + (q.d ?? 0), 0) / 100000) * 0.25;
    return [
      '판 자리',
      `<p class="lead">${esc(place(f.ref))}${f.fill ? ' 둘레를 파서 안쪽 바닥을 돋운 자리입니다.' : '에 드는 물을 돌리려고 판 자리입니다.'} ${f.done ? `${this.when(f.done)}에 다 팠습니다.` : `${f.cells.length}자리 가운데 ${up.length}자리를 팠습니다.`} ${wet}</p><h3>누가 팠나</h3><ul class="mem">${W2.map(([w, n]) => `<li><b>${esc(plain(+w))}</b><small>${n}자리</small></li>`).join('')}</ul><h3>얼마나 팠나</h3><p class="lead">${P2(f.deep)}cm 깊이로 ${(up.length * 0.5).toFixed(1)}m. 파낸 흙 ${Math.round(L * 1000)}리터는 ${f.fill ? '안쪽 바닥에' : '집 쪽에'} 돋웠습니다.${f.over ? ` ${this.when(f.over)}에 넘친 적이 있습니다.` : ''}</p>`,
    ];
  },
  openFrame(k) {
    this.frameK = k;
    this.tab = null;
    this.show2('frame');
  },
  // 사람들이 세운 것: 조각마다 누가 어떻게 이었고, 지금 어디가 가장 버거운가
  pan_frame() {
    const f = this.W.frame?.(this.frameK),
      J2 = JOIN;
    if (!f) return ['세운 것', '<p class="lead">이제 없습니다.</p>'];
    const up = f.parts.filter((q) => q.up),
      who = (q) => `${esc(plain(q.w))} · ${this.when(q.up)}`,
      KIND = (q) =>
        q.big
          ? '두 사람이 얹은 들보'
          : q.slope
            ? '서까래'
            : q.girt
              ? '가로대'
              : q.leaf
                ? '드나드는 데에 단 거적'
                : q.side
                  ? `세워 두른 ${JOIN.mat.x}`
                  : q.bed
                    ? `바닥에 깐 ${JOIN.mat.x}`
                    : q.post
                      ? '땅에 박은 장대'
                      : q.sheet
                        ? `덮은 ${JOIN.mat.x}`
                        : q.roll
                          ? '가장자리에 댄 조각'
                          : Math.abs(q.a[1] - q.b[1]) > 0.1
                            ? '비스듬히 건 장대'
                            : '가로로 건 장대',
      more = (q) => [q.post ? `${Math.round(q.deep * 100)}cm 깊이` : '', q.ties ? `끈 ${q.ties}번 감음` : ''].filter(Boolean).join(' · ');
    {
      // 지금 정말로 걸린 힘과, 지금까지 가장 버거웠던 때
      const t = this.W.worst(this.W.bears(f, this.W.gustNow())),
        AT = { 뽑힘: '땅에 박은 밑동', 풀림: '묶은 데', '묶은 데': '이어 묶은 데', 떠내려감: '묶은 데', 부러짐: '나무의 허리' },
        now = t && t.r > 0.005 ? { r: t.r, how: t.how, by: t.by } : null,
        why = (p) =>
          typeof p === 'number'
            ? `${esc(plain(p))}의 무게`
            : ({ air: '바람', water: '물', hit: '날아와 부딪힌 것', thing: '얹어 둔 것' }[p] ?? '제 무게'),
        bar = (o, w) =>
          `<span>${w}<i class="${o.r > 0.85 ? 'hot' : 'ok'}"><b style="width:${Math.min(100, Math.max(3, o.r * 100))}%"></b></i><small>${why(o.by)} · ${AT[o.how] ?? ''}</small></span>`;
      const pics = this.W.p
          .filter((q) => q?.mem.pic?.[this.frameK]?.parts)
          .map((q) => [q, q.mem.pic[this.frameK]])
          .sort((a, b) => b[1].t - a[1].t)[0],
        left = pics ? Math.max(0, pics[1].parts.length - f.parts.length) : 0,
        mid = !f.done && f.parts.length;
      const lead = mid
        ? `${f.fell ? `${this.when(f.fell.t)}에 무너져 다시 짓는 중입니다.` : '짓는 중입니다.'} 조각 ${up.length}개를 놓았고${left ? `, ${esc(plain(pics[0].id))} 생각에는 ${left}개가 남았습니다.` : ' 마무리가 남았습니다.'}`
        : `조각 ${up.length}개가 서로 기대어 있습니다.${f.over ? (f.tilt >= J2.mat.sheds ? ' 넉넉히 기울어 빗물이 겉으로 흘러내립니다.' : ' 덜 기울어 빗물이 스밉니다.') : ''}${f.wet > 0.15 ? ' 비를 머금어 무거워졌습니다.' : ''}`;
      return [
        f.z !== undefined ? '개울에 걸친 것' : f.edge ? '턱' : f.rest ? '새 집' : '비를 막으려고 세운 것',
        `<p class="lead">${lead}</p>${now || f.peak ? `<h3>걸린 힘</h3><div class="bars">${now ? bar(now, '지금') : ''}${f.peak ? bar(f.peak, this.when(f.peak.t)) : ''}</div><p class="lead">${f.peak ? '아래는 지금까지 가장 버거웠던 때입니다. ' : ''}막대가 끝까지 차면 거기부터 무너집니다.</p>` : ''}<h3>조각마다</h3><ul class="mem">${up.map((q) => `<li><b>${KIND(q)}${more(q) ? ` · ${more(q)}` : ''}</b><small>${who(q)}</small></li>`).join('')}</ul>`,
      ];
    }
  },
  // 겪은 불편과 몸에 밴 짓는 버릇
  builds(p) {
    if (!JOIN) return '';
    const I = Object.entries(p.mem.irk ?? {}).filter(([k, o]) => o.n > 0.5 && !(k[0] === '~' && k.includes('.'))),
      S = p.age > 13 ? style(p) : null,
      c = p.mem.craft;
    return `${I.length ? `<h3>마음에 걸리는 불편</h3><ul class="mem">${I.map(([k, o]) => `<li><b>${k[0] === '~' ? `비가 오면 ${esc(place(k.slice(1)))} 방에 물이 든다` : k.includes('|') ? '올려 둔 것이 굴러떨어진다' : k[0] === 'n' ? '방이 자꾸 젖어 마른 데로 옮기고 싶다' : k.startsWith('c:') ? '개울에 막혀 저쪽에 못 간다' : k.startsWith('l:') ? '집에 못 가 한데서 자야 한다' : `비가 오면 ${esc(place(k))} 일을 접는다`}</b><small>${o.c}번 겪거나 들음</small></li>`).join('')}</ul>` : ''}${S ? `<h3>짓는 버릇</h3><p class="lead">장대를 ${Math.round(S.deep * 100)}cm 박고, 끈을 ${S.turns}번 감고, ${Math.round(Math.atan(S.tilt) * 57.3)}도 기울입니다.${c ? ' 겪거나 보고 고친 것입니다.' : ''}${WATER && c?.cut ? ` 물을 돌릴 때는 ${Math.round(depthOf(p) * 100)}cm 깊이로 팝니다.` : ''}</p>` : ''}`;
  },
  openThing(k) {
    const f = find(this.W, k);
    this.track = { k, x: f?.x, last: f?.ref, id: f?.l.id, H: f ? trail(f.l) : [], of: f ? madeOf(f.l) : [] };
    this.tab = null;
    this.show2('thing');
  },
  chase(k) {
    this.select(0);
    this.chasing = k;
    this.view.dist = Math.min(this.view.dist, 17);
    if (innerWidth < 760 || innerHeight < 560) this.show2('thing');
    const f = find(this.W, k);
    this.say(`${word(this.track.x)}, 따라가는 중`, f ? whereIs(f.ref) : '');
    this.toastT = 3.5;
    this.chaseAt = f?.ref;
    this.hud(true);
  },
  // 따라가는 물건이 지금 있는 데. 손이 바뀌면 알린다
  chaseSpot() {
    if (!this.chasing) return null;
    const f = find(this.W, this.chasing);
    if (!f) {
      const e = ending(this.W.fate[this.chasing], this.track?.x);
      this.say(`${word(this.track?.x)}, 여기까지`, e?.text ?? '없어졌다');
      this.chasing = null;
      return null;
    }
    if (f.ref !== this.chaseAt) {
      const h = trail(f.l).at(-1);
      this.chaseAt = f.ref;
      this.say(word(f.x), h?.text ?? whereIs(f.ref));
      this.toastT = 4;
    }
    const id = f.ref[0] === 'b' || P(f.ref) ? +f.ref.slice(1) : 0;
    if (id) {
      const v = this.view.folks.get(id);
      return v ? { x: v.x, z: v.z } : null;
    }
    const e = this.view.spotOf?.(f.ref, f.x, f.l),
      a = f.l.at ?? null,
      b = POS[f.ref];
    return e ? { x: e.x, z: e.z } : a ? { x: a[0], z: a.at(-1) } : HOMES[f.ref] ? HOMES[f.ref] : b ? { x: b[0], z: b[1] } : null;
  },
  pan_thing() {
    const T = this.track,
      W = this.W,
      f = find(W, T.k);
    if (f) {
      T.x = f.x;
      T.last = f.ref;
      T.H = trail(f.l);
      T.of = madeOf(f.l);
      T.id = f.l.id;
    }
    const x = T.x,
      w = (t) => this.when(t);
    const end = f ? null : ending(W.fate[T.k], x),
      S = X[x] ?? {},
      kin = kindred(W, T.id).filter((q) => q.k !== T.k),
      own = f?.l.own && P('p' + String(f.l.own).slice(1)) ? null : null;
    void own;
    const id = f && (f.ref[0] === 'b' || P(f.ref)) ? +f.ref.slice(1) : 0;
    return [
      esc(word(x)),
      `<p class="lead">${f ? `지금 ${esc(whereIs(f.ref))}. ${S.w ? `무게 ${weigh(x, f.l.n)}${f.l.n > 1.5 ? ` (${Math.round(f.l.n)}개)` : ''}.` : ''}` : esc((end?.text ?? '이제 없습니다') + '.')}</p>${f ? `<div class="chips"><button data-chase="${T.k}">${this.chasing === T.k ? '따라가는 중' : '따라가기'}</button>${id ? `<button data-bag="${id}">${esc(plain(id))}의 소지품</button>` : ''}</div>` : ''}${T.of.length ? `<h3>무엇으로 만들었나</h3><ul class="mem">${T.of.map((u) => `<li><b>${esc(word(u.x))}</b><small>${esc(u.text)}${u.t ? ` · ${w(u.t)}` : ''}</small></li>`).join('')}</ul>` : ''}<h3>지나온 길</h3>${T.H.length || end ? `<ul class="mem trail">${[...(end ? [{ ...end, fin: 1 }] : []), ...T.H.slice().reverse()].map((h) => `<li><b>${esc(h.text)}</b><small>${w(h.t)}</small></li>`).join('')}</ul>` : `<p class="lead">늘 여기 있던 것입니다.</p>`}${
        kin.length
          ? `<h3>함께 생긴 것들</h3>${kin
              .slice(0, 12)
              .map((q) => row(q.x, q, q.n, whereIs(q.ref)))
              .join('')}`
          : ''
      }`,
    ];
  },
  pan_bag() {
    const p = this.W.p[this.sel];
    if (!p) return ['소지품', '<p class="lead">사람을 누르면 지닌 것이 보입니다.</p>'];
    const W = this.W,
      H = heap(p.hand),
      L = lots(p.hand),
      kit = PEOPLE[p.id].kit ?? [],
      mine = [],
      home = HOMES[p.home] ? heap(W.store[p.home]).filter((q) => !X[q.x].trash) : [];
    for (const x of kit) {
      if (p.clad === x) continue;
      const at = Object.keys(W.store).find((r) => W.store[r]?.[x]?.some((l) => l.n > 0));
      if (at && !p.hand[x]) mine.push([x, W.store[at][x][0], at]);
    }
    const last = (l) => trail(l).at(-1),
      lent = (p.mem.lent ?? []).filter((d) => X[d.x]);
    return [
      `${esc(plain(p.id))}의 소지품`,
      `<h3>손에 든 것${L.length ? ` <em>${kg(KG(L))}</em>` : ''}</h3>${H.length ? H.map((q) => row(q.x, q.l, q.n, [weigh(q.x, q.n), last(q.l) ? this.when(last(q.l).t) + '에 집음' : ''].filter(Boolean).join(' · '))).join('') : '<p class="lead">빈손입니다.</p>'}${p.clad ? `<h3>몸에 걸친 것</h3>${p.cladLot?.k ? row(p.clad, p.cladLot, 1, weigh(p.clad, 1)) : `<p class="lead">${esc(word(p.clad))}</p>`}` : ''}${mine.length ? `<h3>제 물건인데 두고 온 것</h3>${mine.map(([x, l, at]) => row(x, l, l.n, whereIs(at))).join('')}` : ''}${lent.length ? `<h3>빌려준 것</h3><ul class="mem">${lent.map((d) => `<li><b>${esc(word(d.x))}</b><small>${esc(J(plain(d.to), '이', '가'))} 가져감 · ${this.when(d.t)}</small></li>`).join('')}</ul>` : ''}${
        home.length
          ? `<h3>사는 집에 있는 것</h3><p class="lead">한집 사람이 함께 씁니다.</p>${home
              .sort((a, b) => b.n * (X[b.x].w ?? 0) - a.n * (X[a.x].w ?? 0))
              .map((q) => row(q.x, q.l, q.n, weigh(q.x, q.n)))
              .join('')}`
          : ''
      }`,
    ];
  },
  laidAt(s) {
    const L = heap(this.W.store[s]);
    return `<h3>여기 놓인 것</h3>${L.length ? L.map((q) => row(q.x, q.l, q.n, weigh(q.x, q.n))).join('') : '<p class="lead">아무것도 없습니다.</p>'}`;
  },
  // 카드에 한 줄로: 손에 무엇이 있나
  handLine(p) {
    const H = heap(p.hand);
    return H.length
      ? `손에 ${H.slice(0, 3)
          .map((q) => `${word(q.x)}${q.n > 1.5 ? ' ' + Math.round(q.n) : ''}`)
          .join(', ')}`
      : '';
  },
};
void place;
void SPOTS;
