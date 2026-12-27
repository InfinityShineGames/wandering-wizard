// 문 너머의 화면. 마을은 그동안에도 산다: 문을 붙든 사람이 지치면 문이 닫힌다
import { Field, DT } from './field.js';
import { WHY, REST, GATE } from './ash.js';
import { PEOPLE } from './land.js';
import { sentence, plain, J } from './voice.js';
import { PARTS, SHELL } from './war.js';
const el = (t, c, h) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (h !== undefined) e.innerHTML = h;
    return e;
  },
  X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  EYE =
    '<svg viewBox="0 0 24 24"><path d="M2.500 12C5 7.500 8.300 5.500 12 5.500S19 7.500 21.500 12C19 16.500 15.700 18.500 12 18.500S5 16.500 2.500 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  TURN =
    '<svg viewBox="0 0 24 24"><rect x="2.500" y="11" width="19" height="10" rx="2"/><path d="M5.500 14.500v3M5 7.500c3.500-4 9.500-4.500 13.500-1M18.800 2.800v4h-4"/></svg>';
// 속을 글로 옮긴다. 고르는 것은 nerve.js 이고 여기서는 읽기만 한다
const nm = (id) => (id === 'U' ? '재의 대공' : plain(id)),
  WHY2 = {
    막아섬: (w) => (w ? `${nm(w)} 앞을 막아서는 중` : '앞을 막아서는 중'),
    막음: () => '방패로 받아 내는 중',
    버팀: () => '자리를 지키는 중',
    물러남: () => '휩쓸기 밖으로 물러나는 중',
    비킴: () => '비켜나는 중',
    숙임: () => '칼 밑으로 숙이는 중',
    움츠림: () => '모르는 자세를 보고 움츠리는 중',
    나감: () => '문으로 돌아가는 중',
    '다시 빎': () => '제단에서 빌어 문을 여는 중',
    '뒤를 막음': () => '남이 나갈 동안 뒤를 막는 중',
    달아남: () => '무서워서 달아나는 중',
    '낫게 함': (w, me) => (w === me ? '제 상처를 낫게 하는 중' : `${nm(w)}에게 가서 손을 대는 중`),
    '빛을 모음': () => '빌면서 빛을 모으는 중',
    데려옴: () => '쓰러진 사람을 업어 옮기는 중',
    '빛의 벽': () => '방패에 빛을 실어 벽을 세우는 중',
    밀침: () => '방패로 밀치는 중',
    침: () => '틈을 보고 치는 중',
    '빛을 실어 침': () => '무기에 빛을 실어 치는 중',
    다가감: () => '다가가는 중',
    '잔불을 덮음': () => '잔불을 재로 덮는 중',
    숨죽임: () => '숨죽이고 가만히 있는 중',
    떨어짐: () => '대공에게서 떨어지는 중',
    맞섬: () => '틈을 보는 중',
    살핌: () => '살피는 중',
    찾아감: (w) => `${nm(w)}을 찾아가는 중`,
    '대공을 찾음': () => '대공을 찾는 중',
    찾음: () => '대공을 찾는 중',
    데움: () => '온기를 쬐는 중',
    잔불로: () => '식어서 잔불로 가는 중',
    문으로: () => '문의 온기 쪽으로 가는 중',
    기다림: () => '지켜보는 중',
  },
  BLOWN = { 휘두름: '휩쓸기', 내리침: '내리찍기', 뿜음: '빛줄기' },
  doing = (p, id) =>
    id === 'U' && p.why === '침' && p.last?.[0]?.how
      ? `${nm(p.whom)}에게 ${BLOWN[p.last[0].how]}`
      : (WHY2[p.why]?.(p.last?.[0]?.whom, id) ?? '둘러보는 중'),
  NOUN = {
    데움: '온기 쬐기',
    잔불로: '잔불로 가기',
    문으로: '문으로 가기',
    기다림: '지켜보기',
    버팀: '자리 지키기',
    맞섬: '틈 보기',
    '빛을 모음': '빛 모으기',
    침: '치기',
    '빛을 실어 침': '빛을 실어 치기',
    '낫게 함': '낫게 하기',
    막아섬: '막아서기',
    막음: '방패로 받기',
    물러남: '물러나기',
    비킴: '비키기',
    숙임: '숙이기',
    움츠림: '움츠리기',
    나감: '문으로 나가기',
    '다시 빎': '빌어서 문 열기',
    '뒤를 막음': '뒤 막기',
    달아남: '달아나기',
    데려옴: '업어 오기',
    '빛의 벽': '빛의 벽 세우기',
    밀침: '밀치기',
    다가감: '다가가기',
    '잔불을 덮음': '잔불 덮기',
    숨죽임: '숨죽이기',
    떨어짐: '떨어지기',
    살핌: '살피기',
    찾아감: '찾아가기',
    '대공을 찾음': '대공 찾기',
    찾음: '대공 찾기',
  },
  label = (k, id) =>
    k.how
      ? `${nm(k.whom)}에게 ${BLOWN[k.how]}`
      : k.why === '다가감' && id === 'U'
        ? `${nm(k.whom)}에게 다가가기`
        : k.whom && k.whom !== id && !['침', '빛을 모음'].includes(k.why)
          ? `${NOUN[k.why] ?? k.why} · ${nm(k.whom)}`
          : (NOUN[k.why] ?? k.why);
const PAST = {
  맞음: (e) => `${BLOWN[e.how]}에 ${e.part === '몸' ? '몸을' : J(e.part, '을', '를')} 맞았다`,
  쓰러짐: (e) => `${J(nm(e.who), '이', '가')} 쓰러지는 것을 봤다`,
  숨짐: (e) => `${J(nm(e.who), '이', '가')} 숨지는 것을 봤다`,
  나음: (e) => `${J(nm(e.by), '이', '가')} 손을 대 주어 나았다`,
  낫게함: (e) => `${J(nm(e.who), '을', '를')} 낫게 했다`,
  때림: (e) => `대공의 ${J(e.part, '을', '를')} ${e.lit ? '빛으로 ' : ''}쳤다`,
};
export class Beyond {
  constructor(sky, done) {
    this.sky = sky;
    this.done = done;
    this.F = new Field([], sky.seed);
    this.acc = 0;
    this.wacc = 0;
    this.tags = new Map();
    this.free = null;
    this.hand = 0;
    this.shot = 0;
  }
  // 미리 열어 둔다. 들어서는 순간에 기다리지 않게
  async ready() {
    const B = (this.box = el('div', 'beyond'));
    B.style.visibility = 'hidden';
    this.cv = el('canvas');
    this.lab = el('div', 'tags');
    this.top = el('header', 'top', '<h1>문 너머</h1><p></p>');
    this.toast = el('div', 'toast');
    this.toast.hidden = true;
    this.toast.setAttribute('aria-live', 'polite');
    this.tools = el(
      'div',
      'tools',
      `<button data-k="why" aria-label="왜 이렇게 생겼나">${EYE}</button> <button class="spd" aria-pressed="false" aria-label="두 배로 빠르게">×2</button><button data-k="turn" class="turn" aria-label="화면 돌리기">${TURN}</button>`,
    );
    this.foot = el('div', 'foot', '');
    this.sheet = el('section', 'sheet');
    this.sheet.hidden = true;
    B.append(this.cv, this.lab, this.top, this.toast, this.tools, this.foot, this.sheet);
    this.sky.root.append(B);
    const { AshView } = await import('./pix/ashview.js');
    this.view = await AshView.open(this.cv);
    this.view.snap = true;
    this.view.dist = 16;
    this.view.draw(this.F, 0.02, { x: GATE[0], z: GATE[1] - 1, y: 0.8 });
    this.bind();
    this.rate = 1;
    return this;
  }
  open() {
    this.box.style.visibility = '';
    this.on = true;
    const W = this.sky.W;
    W.watched = true;
    if (W.far) this.F = W.far;
  }
  close() {
    this.on = false;
    delete this.sky.W.watched;
    removeEventListener('resize', this.rs);
    this.view?.dispose();
    this.box.remove();
  }
  say(a, b, t = 6) {
    this.toast.innerHTML = `<b>${a}</b><span>${b}</span>`;
    this.toast.hidden = false;
    this.toastT = t;
  }
  frame(dt) {
    const dt0 = dt;
    dt *= this.rate;
    const F = this.F,
      W = this.sky.W;
    this.wacc += dt;
    while (this.wacc >= 1) {
      this.wacc -= 1;
      this.sky.tick(true);
    }
    this.acc += dt;
    while (this.acc >= DT && W.far) {
      this.acc -= DT;
      W.farStep();
    }
    if (this.acc > 1) this.acc = 0;
    while (F.said.length) this.bubble(F.said.shift());
    this.camera(dt0);
    this.view.draw(F, dt, this.look);
    this.place(dt0);
    if (this.toastT > 0 && (this.toastT -= dt0) <= 0) this.toast.hidden = true;
    if ((this.hudT = (this.hudT ?? 0) - dt) <= 0) {
      this.hudT = 0.3;
      this.hud();
    }
    if (
      F.p.length &&
      F.over &&
      F.p.every((p) => !p.in || p.dead) &&
      !this.end &&
      (this.endT = (this.endT ?? 0) + dt0) > (F.p.every((p) => p.dead) ? 4 : 0.6)
    ) {
      this.end = 1;
      this.done(F);
    }
  }
  // 카메라: 들어서는 문 → 넓게 → 깨어나는 대공 → 마주 선 자리. 손으로 움직이면 그만둔다
  camera(dt) {
    const F = this.F,
      U = F.duke,
      P = F.p.filter((p) => p.in),
      V = this.view,
      tall = innerWidth < innerHeight,
      mid = P.length ? [P.reduce((n, p) => n + p.x, 0) / P.length, P.reduce((n, p) => n + p.z, 0) / P.length] : [GATE[0], GATE[1] - 1];
    let L, d;
    if (F.over && U.wake >= 3.6) {
      const q = this.sel && this.sel !== 'U' ? P.find((p) => p.id === this.sel) : null,
        A = P.filter((p) => !p.dead && Math.hypot(p.x - U.x, p.z - U.z) < 13),
        end = F.done && F.t - F.done > 5 && P.some((p) => !p.dead),
        S = end ? P.filter((p) => !p.dead) : q ? [q] : A,
        pts = S.flatMap((p) => [
          [p.x, 0, p.z, 0.6],
          [p.x, 2.1, p.z, 0.6],
        ]);
      if (!end) pts.push([U.x, 0, U.z, 2], [U.x, 6.9, U.z, 1.6]);
      L = this.fit(pts, dt, end ? 17 : 21);
      d = L.d;
    } else if (U.wake >= 0 && U.wake < 4.6) {
      L = { x: U.x * 0.7 + (tall ? 0 : 0.6), z: U.z + (tall ? 2.6 : 3.9), y: tall ? 3.0 : 2.4 };
      d = tall ? 27 : 27;
    } else if (U.wake >= 4.6) {
      L = { x: (mid[0] + U.x) / 2, z: (mid[1] + U.z) / 2 + 0.6, y: 1.8 };
      d = tall ? 35 : 29;
    } else if (F.p.some((p) => p.mem.lord && F.t - p.mem.lord > 0.6)) {
      L = { x: 0, z: -11.4, y: 1.6 };
      d = tall ? 37 : 31;
    } else {
      L = { x: mid[0], z: mid[1] - 0.6, y: 0.9 };
      d = P.length > 2 ? 19 : 16;
    }
    L.up = L.d ? 0 : tall ? innerHeight * 0.03 : -innerHeight * 0.05;
    if (this.hand) {
      L = { ...this.free, up: L.up };
      d = V.dist;
    } else V.dist = d;
    if (!this.sheet.hidden && (!L.d || this.hand)) {
      if (tall) L.up = innerHeight * 0.24;
      else L.side = 190;
    }
    this.look = L;
    void dt;
  }
  // 볼 것이 다 들어오게 자리와 거리를 잡는다. 단추와 창이 가린 곳은 뺀다
  fit(pts, dt, min) {
    const E = this.view.E,
      V = this.view,
      w = innerWidth,
      h = innerHeight,
      tall = w < h,
      open = !this.sheet.hidden,
      box = tall ? [18, 92, w - 18, open ? h * 0.42 : h - (this.toast.hidden ? 40 : 130)] : [30, 58, w - (open ? 400 : 30), h - 24],
      o = V.center,
      at = (x, y, z) => E.project(x, y, z),
      p0 = at(o.x, 0, o.z),
      px = at(o.x + 1, 0, o.z),
      pz = at(o.x, 0, o.z + 1),
      py = at(o.x, 1, o.z),
      J2 = [px[0] - p0[0], px[1] - p0[1], pz[0] - p0[0], pz[1] - p0[1]],
      up = p0[1] - py[1],
      one = Math.hypot(J2[0], J2[2]);
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (const [x, y, z, r] of pts) {
      const X = (x - o.x) * J2[0] + (z - o.z) * J2[2],
        Y = (x - o.x) * J2[1] + (z - o.z) * J2[3] - y * up;
      x0 = Math.min(x0, X - r * one);
      x1 = Math.max(x1, X + r * one);
      y0 = Math.min(y0, Y);
      y1 = Math.max(y1, Y);
    }
    const D0 = V.dd ?? V.dist,
      want = Math.max(min, Math.min(tall ? 46 : 38, D0 * Math.max((x1 - x0) / (box[2] - box[0]), (y1 - y0) / (box[3] - box[1])))),
      g = D0 / want,
      dx = (x0 + x1) / 2 - ((box[0] + box[2]) / 2 - w / 2) / g,
      dy = (y0 + y1) / 2 - ((box[1] + box[3]) / 2 - h / 2) / g,
      det = J2[0] * J2[3] - J2[2] * J2[1],
      X = o.x + (dx * J2[3] - dy * J2[2]) / det,
      Z = o.z + (dy * J2[0] - dx * J2[1]) / det,
      k = 1 - Math.exp(-dt * 1.6);
    /* 이어받을 때 화면이 튀지 않게, 지금 화면 가운데에 있는 땅에서 시작한다 */ if (!this.cam) {
      const a = w / 2 - p0[0],
        b = h / 2 - p0[1];
      this.cam = { x: o.x + (a * J2[3] - b * J2[2]) / det, z: o.z + (b * J2[0] - a * J2[1]) / det, d: V.dist };
      o.x = this.cam.x;
      o.z = this.cam.z;
    }
    const c = this.cam;
    c.x += (X - c.x) * k;
    c.z += (Z - c.z) * k;
    c.d += (want - c.d) * k;
    return { x: c.x, z: c.z, y: 0, d: c.d };
  }
  bubble(e) {
    const s = sentence(e);
    if (!s) return;
    this.tags.get(e.w)?.el.remove();
    const b = el('div', 'say' + (/!$/.test(s) ? ' loud' : ''));
    b.textContent = s;
    this.lab.append(b);
    this.tags.set(e.w, { el: b, t: 1.7 + s.length * 0.07 });
  }
  place(dt) {
    const V = this.view,
      L = [];
    for (const [id, b] of this.tags) {
      b.t -= dt;
      const p = this.F.p.find((q) => q.id === id);
      if (b.t <= 0 || !p.in) {
        b.el.remove();
        this.tags.delete(id);
        continue;
      }
      const [x, y] = V.screen(p.x, p.down ? 0.8 : 2.15, p.z);
      L.push({ b, x, y });
    }
    const top = 66,
      R2 = [];
    for (const q of L.sort((a, c) => c.y - a.y)) {
      const w = (q.b.w ??= q.b.el.offsetWidth),
        h = (q.b.h ??= q.b.el.offsetHeight),
        x = Math.max(w / 2 + 8, Math.min(innerWidth - w / 2 - 8, q.x));
      let y = Math.max(top + h, Math.min(innerHeight - (this.toast.hidden ? 80 : 170), q.y));
      for (let i = 0; i < 5; i++) {
        const o = R2.find((r) => Math.abs(r.x - x) < (r.w + w) / 2 + 4 && y > r.y - r.h - 4 && y - h < r.y + 4);
        if (!o) break;
        y = o.y - o.h - 6;
      }
      y = Math.max(top + h, y);
      R2.push({ x, y, w, h });
      q.b.el.style.transform = `translate(-50%,-100%) translate(${x}px,${y}px)`;
      q.b.el.style.opacity = Math.min(1, q.b.t * 3);
    }
  }
  hud() {
    const F = this.F,
      W = this.sky.W,
      U = F.duke,
      H = W.p.filter((p) => p && W.begs(p) === '문' && !p.aim).sort((a, b) => b.t.믿음 - a.t.믿음),
      G = W.door,
      low = F.lent < 0.35;
    this.top.lastChild.textContent = !G.open
      ? '문이 닫혔습니다'
      : H.length
        ? `비는 이웃 ${H.length}명 · 빛 ${F.lent > 0.85 ? '넉넉함' : low ? '약함' : '보통'}`
        : '비는 이웃 없음 · 빛 약함';
    this.top.classList.toggle('low', !G.open || low);
    const once = (k, on, a, b, t) => {
      if (on && !this[k]) {
        this[k] = 1;
        this.say(a, b, t);
      }
    };
    once('t0', 1, '같은 제단, 다른 섬', '문은 같은 제단끼리 이어집니다.', 5);
    once('t1', U.wake >= 1.2, '재의 대공', '무너지는 재 소리에 눈을 떴습니다. 식어 가는 그는 문 너머의 온기를 바랍니다.', 6);
    once('t2', F.over && F.t - F.over > 9, '누르면 속이 보입니다', '사람도 대공도 누르면 본 것과 믿는 것이 나옵니다.', 6);
    once('h1', U.mem.knows && F.t - U.mem.knows < 3, '대공이 보았습니다', '손을 대자 다친 사람이 낫는 것을 보았습니다.', 5);
    once(
      'h2',
      F.p.some((p) => p.why === '잔불을 덮음'),
      '잔불을 덮습니다',
      '대공이 어디서 몸을 데우는지 알아챘습니다.',
      5,
    );
    once(
      'h3',
      F.over && F.p.some((p) => (p.passed ?? 0) > 1.2 && !U.mem.knows),
      '재 사람으로 여깁니다',
      '무릎 꿇고 가만히 있는 사람을 대공이 지나칩니다.',
      5,
    );
    once('e1', U.dead, '심장이 깨졌습니다', '갑주를 붙들던 결정이 부서졌습니다.', 7);
    once('e2', U.stiff, '대공이 다 식었습니다', '온기를 잃고 그 자리에 굳었습니다.', 7);
    once('e3', !U.dead && !U.stiff && F.p.some((p) => p.mem.quit), '돌아가자고 합니다', '이길 수 없다고 믿기 시작했습니다.', 5);
    for (const p of F.p) if (p.dead) once('d' + p.id, 1, `${J(nm(p.id), '이', '가')} 숨졌습니다`, '돌아오지 못합니다.', 6);
    if (this.sel && !this.sheet.hidden) this.inside();
  }
  // 누른 이의 속: 몸, 하는 일, 고른 것과 버린 것, 아는 것, 겪은 것
  inside() {
    const S = this.sheet,
      F = this.F,
      id = this.sel,
      big = id === 'U',
      p = big ? F.duke : F.p.find((q) => q.id === id);
    if (!p) return;
    const y = S.querySelector('.body')?.scrollTop ?? 0,
      M = p.mem,
      W = (v) => (v > 0.8 ? '크게 다침' : v > 0.45 ? '다침' : '스침'),
      li = (L) => (L.length ? `<ul>${L.map((q) => `<li>${q}</li>`).join('')}</ul>` : '<p class="lead">아직 없음</p>'),
      top = Math.max(...(p.last ?? []).map((k) => k.v), 1),
      T2 = (t) => `${Math.max(0, Math.round(F.t - t))}초 전`;
    let bodyT,
      know,
      past = '';
    if (big) {
      const h = p.heat,
        C = SHELL.filter((k) => p.w[k] > 0.08).map((k) => `${k}에 ${p.w[k] > 0.7 ? '큰 금' : '금'}`);
      bodyT = [
        p.dead ? '심장이 깨져 무너짐' : p.stiff ? '다 식어 굳음' : h > 0.7 ? '뜨거움' : h > 0.4 ? '식어 가는 중' : '몹시 식음. 움직임이 느림',
        ...C,
      ];
      const f = M.f ?? {},
        near = F.p.filter((q) => q.in && !q.down);
      know = [
        ...near.filter((q) => f[q.id]?.heal > 0.5).map((q) => `${J(nm(q.id), '은', '는')} 쓰러진 사람을 일으킨다`),
        ...near
          .filter((q) => f[q.id]?.hurt > 0.35)
          .sort((a, b) => f[b.id].hurt - f[a.id].hurt)
          .slice(0, 2)
          .map((q) => `${J(nm(q.id), '이', '가')} 나를 아프게 한다`),
        ...near.filter((q) => F.t - (f[q.id]?.t ?? -9) > 1.3).map((q) => `${nm(q.id)}: 움직이지 않는다. 재 사람이다`),
        ...F.p.filter((q) => q.in && q.down).map((q) => `${nm(q.id)}: 다 탔다`),
        ...near.filter((q) => (f[q.id]?.miss.휘두름 ?? 0) > 1).map((q) => `${J(nm(q.id), '은', '는')} 휩쓸기를 피한다`),
        Object.keys(M.cold ?? {}).length ? '어떤 잔불은 이제 차갑다' : '',
      ].filter(Boolean);
    } else {
      const K = M.know ?? {};
      bodyT = [
        p.dead ? '숨짐' : p.down ? '쓰러져 있음' : '',
        ...PARTS.filter((k) => p.w[k] > 0.12).map((k) => `${k} ${W(p.w[k])}`),
        p.blood < 0.75 ? (p.blood < 0.55 ? '피를 많이 흘림' : '피를 흘림') : '',
        p.breath < 0.35 ? '숨이 참' : '',
        p.dread > 60 ? '몹시 무서워함' : p.dread > 28 ? '무서워함' : '',
      ].filter(Boolean);
      if (!bodyT.length) bodyT = ['성함'];
      know = [
        ...Object.keys(BLOWN)
          .filter((k) => K[k] >= 0.5)
          .map(
            (k) => `${BLOWN[k]} 자세를 안다${K[k] >= 1 ? '. 피해 봤다' : K[k] >= 0.75 ? '. 맞아 봤다' : K[k] >= 0.6 ? '. 봤다' : '. 말로 들었다'}`,
          ),
        M.ember >= 2 ? '대공은 잔불에서 몸을 데운다' : '',
        (M.still ?? 0) > 2.6 ? '가만히 있으면 대공이 알아보지 못한다' : '',
        M.hope !== undefined ? (M.hope > 0.62 ? '이길 수 있다고 믿는다' : M.hope > 0.36 ? '이길 수 있을지 모르겠다' : '이길 수 없다고 믿는다') : '',
      ].filter(Boolean);
      past = `<h3>겪은 것</h3>${li(
        (M.log ?? [])
          .slice(-6)
          .reverse()
          .map((e) => `${PAST[e.a](e)} <em>${T2(e.t)}</em>`),
      )}`;
    }
    S.innerHTML = `<header><h2>${nm(id)}</h2><button class="shut" aria-label="닫기">${X}</button></header><div class="body"><p class="lead">${p.dead ? '숨졌습니다.' : p.down ? '쓰러져 움직이지 못합니다.' : p.stun > 0 ? '비틀거리는 중' : doing(p, id)}</p><h3>몸</h3><p class="lead">${bodyT.join(' · ')}</p>${p.down || p.dead || p.stiff ? '' : `<h3>고른 것과 버린 것</h3><div class="picks">${(p.last ?? []).map((k, i) => `<div class="${i ? '' : 'on'}"><span>${label(k, id)}</span><i style="width:${Math.max(4, (k.v / top) * 100)}%"></i></div>`).join('')}</div>`}<h3>${big ? '여기는 것' : '아는 것'}</h3>${li(know)}${past}</div>`;
    const B = S.querySelector('.body');
    if (B) B.scrollTop = y;
  }
  tap(x, y) {
    const V = this.view,
      F = this.F;
    let b = null,
      bd = 60;
    for (const p of F.p)
      if (p.in) {
        const [a, c] = V.screen(p.x, p.down ? 0.3 : 1.0, p.z),
          d = Math.hypot(a - x, c - y);
        if (d < bd) {
          bd = d;
          b = p.id;
        }
      }
    const U = F.duke,
      [a0, c0] = V.screen(U.x, 0.4, U.z),
      [, c1] = V.screen(U.x, 6, U.z);
    if ((!b || bd > 34) && Math.abs(x - a0) < Math.abs(c0 - c1) * 0.36 && y < c0 + 10 && y > c1 - 14) b = 'U';
    if (!b || (b === this.sel && !this.sheet.hidden)) {
      if (this.sel) {
        this.sel = null;
        this.sheet.hidden = true;
      }
      return;
    }
    this.sel = b;
    this.sheet.hidden = false;
    this.sheet.dataset.k = 'in';
    this.inside();
  }
  why() {
    const S = this.sheet;
    if (this.sel) {
      this.sel = null;
      S.hidden = true;
    }
    S.hidden = !S.hidden;
    if (S.hidden) return;
    S.innerHTML = `<header><h2>왜 이렇게 생겼나</h2><button class="shut" aria-label="닫기">${X}</button></header><div class="body"><p class="lead">하늘섬과 똑같이 놓인 섬이 다 타고 난 뒤로 정하고, 불이 실제로 남기는 것에서 끌어냈습니다.</p>${WHY.map(([a, b, c]) => `<h3>${a}</h3><p class="lead">${b} <em>${c}</em></p>`).join('')}</div>`;
  }
  bind() {
    this.tools.onclick = (e) => {
      const k = e.target.closest('button')?.dataset.k;
      if (k === 'why') this.why();
      else if (k === 'turn') this.sky.turn?.();
    };
    this.sheet.onclick = (e) => {
      if (e.target.closest('.shut')) {
        this.sel = null;
        this.sheet.hidden = true;
      }
    };
    this.tools.querySelector('.spd').onclick = (e) => {
      this.rate = this.rate === 1 ? 2 : 1;
      e.currentTarget.setAttribute('aria-pressed', this.rate === 2);
    };
    const C = this.cv,
      P = new Map();
    let mv = 0,
      pd = 0,
      pa = 0;
    C.style.touchAction = 'none';
    const grab = () => {
      if (this.hand) return;
      this.hand = 1;
      const c = this.view.center;
      this.free = { x: c.x, z: c.z, y: this.look?.y ?? 1 };
    };
    C.onpointerdown = (e) => {
      P.set(e.pointerId, [e.clientX, e.clientY]);
      try {
        C.setPointerCapture(e.pointerId);
      } catch {
        /* 가짜 손가락 */
      }
      mv = 0;
      if (P.size === 2) {
        const [a, b] = [...P.values()];
        pd = Math.hypot(a[0] - b[0], a[1] - b[1]);
        pa = Math.atan2(b[1] - a[1], b[0] - a[0]);
      }
    };
    C.onpointermove = (e) => {
      const o = P.get(e.pointerId);
      if (!o) return;
      const dx = e.clientX - o[0],
        dy = e.clientY - o[1];
      P.set(e.pointerId, [e.clientX, e.clientY]);
      mv += Math.hypot(dx, dy);
      const V = this.view;
      if (P.size === 2) {
        grab();
        const [a, b] = [...P.values()],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]),
          g = Math.atan2(b[1] - a[1], b[0] - a[0]);
        V.dist = Math.max(10, Math.min(80, (V.dist * pd) / Math.max(20, d)));
        let q = g - pa;
        if (q > 3) q -= 6.283;
        if (q < -3) q += 6.283;
        V.yaw += q;
        pd = d;
        pa = g;
        return;
      }
      if (mv < 9) return;
      grab();
      if (e.buttons === 2) {
        V.yaw -= dx * 0.006;
        return;
      }
      const k = ((V.dd ?? 30) * 0.93) / V.h,
        c = Math.cos(V.yaw),
        s = Math.sin(V.yaw),
        a = -dx * k * 0.5,
        b = (-dy * k) / 1.5,
        f = this.free;
      f.x = Math.max(-14, Math.min(14, f.x + a * c + b * s));
      f.z = Math.max(-26, Math.min(4, f.z - a * s + b * c));
      V.center.x = f.x;
      V.center.z = f.z;
    };
    const up = (e) => {
      if (!P.delete(e.pointerId)) return;
      if (e.type === 'pointerup' && mv < 9 && !P.size) this.tap(e.clientX, e.clientY);
    };
    C.onpointerup = up;
    C.onpointercancel = up;
    C.oncontextmenu = (e) => e.preventDefault();
    C.onwheel = (e) => {
      e.preventDefault();
      grab();
      this.view.dist = Math.max(10, Math.min(80, this.view.dist * Math.exp(e.deltaY * 0.0011)));
    };
    this.rs = () => this.view?.resize();
    addEventListener('resize', this.rs);
    void REST;
  }
}
