// 백 일을 지켜보는 화면. 세계에 아무것도 넣지 않는다
import { World } from './world.js';
import { spotOf } from './span.js';
import { whoOf } from './scenes.js';
import { SCENES, GROUPS } from './scenes.js';
import { PEOPLE, SPOTS, HOMES, PARTY, LAND, SAY } from './land.js';
import { sentence, plain, J, place } from './voice.js';
import { labelOf, doingOf, steps, meaningOf, thought } from './labels.js';
import { word, seenAs, itemAs, placeAs, looksOf } from './voice.js';
import { face, named } from './known.js';
import { annotate } from './coin.js';
import { POS } from './nav.js';
import { ThingsUI } from './thingsui.js';
import { TryUI, TOUCH } from './tryui.js';
import { rel } from './mind.js';
import { STRICT } from './strict.js';
import { padOf } from './solid.js';
const under = (x, z) => padOf(x, z);
const UI = {
    isle: '섬',
    name: '하늘섬',
    days: 100,
    dir: 'days',
    far: '섬 전체 보기',
    first: '처음 섬',
    dry: ' · 저수조에 물이 얼마 없음',
    fog: '구름이 올라옴',
    lead: '',
    open: null,
    sel: 0,
    ...SAY.ui,
  },
  SPAN = UI.days === 100 ? '백 일' : `${UI.days}일`;
const el = (t, c, h) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (h !== undefined) e.innerHTML = h;
    return e;
  },
  esc = (s) => String(s).replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`),
  DAYS = UI.days,
  D = 1440;
const clock = (t) => {
    const h = Math.floor((t / 60) % 24),
      m = Math.floor(t % 60);
    return `${h < 5 ? '밤' : h < 8 ? '새벽' : h < 12 ? '아침' : h < 17 ? '낮' : h < 20 ? '저녁' : '밤'} ${h % 12 || 12}:${String(m).padStart(2, '0')}`;
  },
  when = (t) => `${Math.floor(t / D) + 1}일 ${clock(t)}`;
const IC = {
    book: '<path d="M12 6C9.5 4.500 6.500 4.300 4 5v13c2.500-.7 5.500-.5 8 1 2.500-1.500 5.500-1.700 8-1V5c-2.500-.7-5.500-.5-8 1zM12 6v13"/>',
    folk: '<circle cx="9" cy="8" r="3.200"/><path d="M3 19c.4-4 2.700-6 6-6s5.600 2 6 6"/><circle cx="17" cy="9" r="2.400"/><path d="M16.500 13.300c2.700 0 4.200 1.700 4.500 4.700"/>',
    far: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    next: '<path d="M5 5l8 7-8 7zM18 5v14"/>',
  },
  svg = (k) => `<svg viewBox="0 0 24 24">${IC[k]}</svg>`,
  SP = [0, 1, 4, 20, 100],
  G6 = ['허기', '목마름', '피로', '외로움', '신심', '심심'],
  NICK = {
    굽기: '빵 굽는',
    빻기: '방아 찧는',
    끓이기: '죽 끓이는',
    씨뿌리기: '씨 뿌리는',
    거두기: '밀 거두는',
    가꾸기: '채마밭 가꾸는',
    '장작 패기': '장작 패는',
    '그물 손질': '그물 손보는',
    '등 켜기': '등 켜는',
    물주기: '물 주는',
    ...SAY.nick,
  },
  EXPL = Object.fromEntries(SCENES.map((s) => [s.key, s]));
export class Sky {
  constructor(root, leave) {
    this.root = root;
    this.leave = leave;
    this.speed = 1;
    this.acc = 0;
    this.sel = 0;
    this.tags = new Map();
    this.free = { x: 1, z: -1 };
    this.tab = null;
    this.toastT = 0;
    this.busy = false;
    this.live = false;
  }
  async open() {
    const R = this.root;
    R.hidden = false;
    R.innerHTML = '';
    this.cv = el('canvas');
    this.lab = el('div', 'tags');
    this.lab.setAttribute('aria-hidden', 'true');
    this.top = el('header', 'top', '<h1></h1><p></p>');
    this.toast = el('div', 'toast');
    this.toast.hidden = true;
    this.toast.setAttribute('aria-live', 'polite');
    this.tools = el(
      'div',
      'tools',
      `<button data-k="scene" aria-label="장면 목록">${svg('book')}</button><button data-k="folk" aria-label="사람 목록">${svg('folk')}</button><button data-k="far" aria-label="${UI.far}">${svg('far')}</button><button data-k="turn" class="turn" aria-label="화면 돌리기"><svg viewBox="0 0 24 24"><rect x="2.500" y="11" width="19" height="10" rx="2"/><path d="M5.500 14.500v3M5 7.500c3.500-4 9.500-4.500 13.500-1M18.800 2.800v4h-4"/></svg></button><button data-k="x" aria-label="${UI.name}에서 나가기">${svg('x')}</button>`,
    );
    this.foot = el(
      'div',
      'foot',
      `<div class="who" hidden></div><div class="run"><div class="sp" role="group" aria-label="시간 빠르기">${SP.map((s) => `<button data-s="${s}">${s ? s + '배' : '멈춤'}</button>`).join('')}</div><button class="go next">${svg('next')}<span>다음 장면</span></button></div>`,
    );
    this.sheet = el('section', 'sheet');
    this.sheet.hidden = true;
    this.veil = el('div', 'veil', `<p>${UI.name}을 짓는 중</p><i><b></b></i>`);
    R.append(this.cv, this.lab, this.top, this.toast, this.tools, this.foot, this.sheet, this.veil);
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
    this.view = await this.scene();
    this.view.dist = innerWidth < innerHeight ? 24 : 26;
    try {
      this.ix = (await import(`./${UI.dir}/index.js`)).default;
    } catch {
      this.ix = null;
    }
    this.begin(this.ix?.seed ?? 1, this.ix?.hits);
    this.bind();
    this.on = true;
    this.prevT = performance.now();
    this.view.eager = false;
    this.loop = (n) => {
      if (!this.on) return;
      const dt = Math.min(0.06, (n - this.prevT) / 1000);
      this.prevT = n;
      this.frame(dt);
      requestAnimationFrame(this.loop);
    };
    if (this.manual) return;
    requestAnimationFrame(this.loop);
  }
  // 픽셀 화면으로 연다. 열리지 않는 기기에서는 예전 화면으로 그린다
  async scene() {
    const m = await import(LAND === 'sky' ? './pix/view.js' : `./pix/${LAND}view.js`);
    return await (m.PixView ?? Object.values(m)[0]).open(this.cv);
  }
  again() {
    this.on = true;
    this.prevT = performance.now();
    requestAnimationFrame(this.loop);
  }
  close() {
    this.tryOff();
    this.beyond?.close();
    this.beyond = null;
    this.on = false;
    removeEventListener('resize', this.rs);
    this.view?.dispose();
    this.view = null;
    this.root.innerHTML = '';
    this.root.hidden = true;
    this.leave();
  }
  begin(seed, hits) {
    this.seed = seed;
    this.live = !hits;
    this.hits = hits ? structuredClone(hits) : Object.fromEntries(SCENES.map((s) => [s.key, []]));
    this.full = [];
    this.W = new World(seed);
    this.ck = {};
    this.snap();
    this.seen = 0;
    this.feed(true);
    this.vis = 0;
    this.select(0);
    this.auto();
  }
  snap() {
    this.prev = this.W.p.map((p) => (p ? [p.x, p.z] : null));
  }
  // ---- 시간
  tick(quiet) {
    this.snap();
    this.W.step();
    this.feed(quiet);
    if (this.live && this.W.t % (D * 5) === 0) this.ck[this.W.t] = this.W.save();
  }
  feed(quiet) {
    const W = this.W,
      end = W.base + W.log.length;
    for (; this.seen < end; this.seen++) {
      const e = W.log[this.seen - W.base];
      if (this.live) {
        this.full.push(e);
        this.judge(this.full.length - 1);
      }
      if (!quiet) this.show(e);
    }
    if (!quiet || W.log.length > 9000) W.trim(4000);
  }
  judge(i) {
    const e = this.full[i];
    for (const s of SCENES) {
      const H = this.hits[s.key],
        l = H.at(-1);
      if (H.length > 8 || (l && e.t - l[0] < D)) continue;
      if (s.test(this.full, i, PEOPLE) && (STRICT[s.key]?.(e) ?? true))
        H.push([e.t, whoOf(e), !whoOf(e) ? e.to : typeof e.to === 'number' ? e.to : /^[pm]\d/.test(e.to ?? '') ? +e.to.slice(1) : 0]);
    }
  }
  show(e) {
    const v = this.view.folks.get(e.w);
    if (e.a === '앎') {
      const s = this.speed <= 20 && thought(e);
      if (s) this.bubble(e, s);
    }
    if (e.a === '말') {
      if (v) {
        v.talk = 1.6;
        v.told = typeof e.to === 'number' ? e.to : 0;
        const u = v.told && this.view.folks.get(v.told);
        if (u && !(u.talk > 0)) {
          u.talk = 0;
        }
      }
      if (this.speed <= 20) this.bubble(e);
    } else if (e.a === '닿음') {
      if (SPOTS[e.to]?.use?.부름) {
        this.view.ring = 5;
        if (v) v.ring = 3;
      } else if (v && e.how === 1) v.hug = 2;
      else if (v && e.how >= 3) v.hit = 0.5;
    }
    if (this.speed <= 20) {
      let k = null;
      for (const q in this.hits)
        for (const h of this.hits[q])
          if (h[0] === e.t && h[1] === whoOf(e) && this.told !== q + h[0]) {
            if (!k || q === this.want) k = q;
          }
      if (
        k &&
        (e.w
          ? this.near(e.w)
          : k === this.want || (POS[e.to] && Math.hypot(POS[e.to][0] - this.view.center.x, POS[e.to][1] - this.view.center.z) < 12)) &&
        (k === this.want || !(this.hold > 0 && this.toastT > 0))
      ) {
        this.told = k + e.t;
        this.hold = k === this.want ? 1 : 0;
        if (k === this.want) this.want = null;
        this.say(EXPL[k].title, EXPL[k].text);
      }
    }
    if (this.tab === 'scene' && this.live) this.dirty = true;
  }
  near(q) {
    const v = this.view.folks.get(q);
    return this.sel === q || (v && Math.hypot(v.x - this.view.center.x, v.z - this.view.center.z) < 12);
  }
  say(a, b) {
    this.toast.innerHTML = `<b>${esc(a)}</b><span>${esc(b)}</span>`;
    this.toast.hidden = false;
    this.toastT = 6.5;
  }
  async jump(t, w) {
    // 그때로 간다: 가까운 보관본에서 다시 살아 본다
    if (this.busy) return;
    this.busy = true;
    const W0 = this.W;
    this.calm();
    let from = Math.floor(t / (D * 5)) * 5,
      src = null;
    if (!(W0.t <= t && (t - W0.t < D * 1.2 || W0.t >= from * D))) {
      for (; from > 0 && !src; from -= 5) {
        if (this.live) src = this.ck[from * D] ?? null;
        else
          try {
            src = (await import(`./${UI.dir}/d${from}.js`)).default;
          } catch {
            src = null;
          }
        if (src) break;
      }
      this.W = src ? World.load(src) : new World(this.seed);
      if (this.live) this.full = this.full.filter((e) => e.t <= this.W.t);
      this.seen = this.W.base + this.W.log.length;
    }
    const a = this.W.t,
      V = this.veil;
    V.hidden = t - a < 200;
    V.querySelector('p').textContent = `${when(t)}까지 살아 보는 중`;
    const live = this.live;
    if (live) this.live = (this.full.length > 0 && t > (this.full.at(-1)?.t ?? 0) - 1) || !this.full.length ? true : false;
    let last = performance.now();
    while (this.W.t < t) {
      const until = performance.now() + 28;
      while (this.W.t < t && performance.now() < until) this.tick(true);
      V.querySelector('b').style.width = `${((this.W.t - a) / Math.max(1, t - a)) * 100}%`;
      await new Promise((r) => (this.manual ? setTimeout(r, 0) : requestAnimationFrame(r)));
      last = performance.now();
    }
    void last;
    this.live = live;
    this.snap();
    this.acc = 0;
    V.hidden = true;
    this.clear();
    if (w) this.select(w);
    this.view.snap = true;
    this.prevT = performance.now();
    this.busy = false;
    this.hud();
  }
  order() {
    const L = [];
    for (const k in this.hits) for (const h of this.hits[k]) L.push([h[0], k, h[1], h[2]]);
    return L.sort((a, b) => a[0] - b[0]);
  }
  auto() {
    const n = this.order().find((h) => h[0] > this.W.t + 1);
    this.up = n ?? null;
    return n;
  }
  // 다음 장면이 나오기 조금 전으로
  async next() {
    const t = this.W.t,
      L = this.order().filter((h) => h[0] > t + 2 && h[1] !== this.lastKey && h[1] !== 'smalltalk');
    let h = L.find((q) => !this.shown?.has(q[1])) ?? L[0];
    if (!h && this.live) {
      this.busy = true;
      const V = this.veil;
      V.hidden = false;
      V.querySelector('p').textContent = '다음 장면이 나올 때까지 살아 보는 중';
      const n0 = this.order().length,
        lim = this.W.t + D * 6;
      while (this.W.t < lim && this.order().length === n0) {
        const u = performance.now() + 26;
        while (performance.now() < u) this.tick(true);
        await new Promise((r) => requestAnimationFrame(r));
      }
      this.busy = false;
      V.hidden = true;
      h = this.order().at(-1);
      if (h) {
        this.select(h[2]);
        this.say(EXPL[h[1]].title, EXPL[h[1]].text);
        this.view.snap = true;
      }
      return;
    }
    if (!h) return this.say(`${SPAN}이 지났습니다`, '장면 목록에서 지나온 날로 돌아갈 수 있습니다.');
    (this.shown ??= new Set()).add(h[1]);
    this.lastKey = h[1];
    await this.goTo(h);
  }
  async goTo(h) {
    const [t, k, w] = h;
    this.sheet.hidden = true;
    this.tab = null;
    await this.jump(Math.max(331, t - (k === 'dawnbell' || k === 'tag' || k === 'smalltalk' ? 16 : 9)), w);
    if (!w && h[3]?.[1] === ':') spotOf(h[3]);
    if (!w && POS[h[3]]) {
      this.select(0);
      this.free = { x: POS[h[3]][0], z: POS[h[3]][1] + 1 };
      this.view.snap = true;
    }
    this.view.dist = Math.min(this.view.dist, innerWidth < innerHeight ? 23 : 20);
    this.setSpeed(1);
    this.said = null;
    this.want = k;
    this.hold = 0;
    this.toast.hidden = true;
    this.toastT = 0;
    this.hud(true);
  }
  // ---- 화면
  // ---- 문을 여는 날: 그날 아침으로 간다. 날은 정해 둔 것이 아니라 백 일 동안 넷이 스스로 잡은 날이다
  async rite() {
    if (this.busy) return;
    const h = this.hits.doorday?.[0];
    if (!h) return this.say('아직 날을 잡지 않았습니다', '넷이 마을에서 살면서 함께 빌어 줄 사람을 찾는 중입니다.');
    this.busy = true;
    const V = this.veil;
    this.calm();
    this.sheet.hidden = true;
    this.tab = null;
    V.hidden = false;
    V.querySelector('p').textContent = `${Math.floor(h[0] / D) + 1}일째 아침으로 가는 중`;
    V.querySelector('b').style.width = '30%';
    await new Promise((r) => setTimeout(r, 40));
    let ok = 0;
    if (!this.live)
      try {
        this.W = World.load((await import('./days/door.js')).default);
        this.seen = this.W.base + this.W.log.length;
        ok = 1;
      } catch (e) {
        console.error(e);
      }
    this.busy = false;
    if (!ok) await this.jump(Math.max(331, h[0] - 60));
    this.W.luck = this.luck ?? 0;
    await this.view.more?.();
    this.watch();
    this.snap();
    this.acc = 0;
    this.clear();
    this.setSpeed(1);
    this.select(0);
    this.free = { x: 0, z: -8.6 };
    this.view.dist = innerWidth < innerHeight ? 25 : 22;
    this.view.yaw = 0.24;
    this.view.snap = true;
    V.hidden = true;
    this.toast.hidden = true;
    this.say('문을 여는 날', '재의 대공을 쫓는 넷이 약속한 아침입니다.');
    this.hud(true);
  }
  // 제단 곁에서 지켜보고 있으면 함께 넘어간다. 다른 데를 보고 있으면 넷은 저희끼리 다녀온다
  watch() {
    if (this.riting) return;
    this.riting = true;
    this.crossing = 0;
    this.root.classList.add('riting');
    if (!this.manual) setTimeout(() => this.riting && this.warm(), 1500);
  }
  // 문 너머를 미리 연다
  warm() {
    return (this.warming ??= (async () => {
      const { Beyond } = await import('./beyond.js'),
        b = new Beyond(this, (F) => this.back2(F));
      await b.ready();
      this.next2 = b;
      return b;
    })().catch((e) => {
      console.error(e);
      this.warming = null;
      this.say('문 너머를 그리지 못했습니다', '이 기기에서는 열리지 않습니다.');
    }));
  }
  calm() {
    this.redo?.remove();
    if (!this.riting) return;
    this.riting = false;
    this.root.classList.remove('riting');
    this.next2?.close();
    this.beyond?.close();
    this.next2 = this.beyond = this.warming = null;
    this.crossing = 0;
  }
  async cross() {
    if (this.crossing) return;
    this.crossing = 1;
    this.W.watched = true;
    const f = el('div', 'flash');
    this.root.append(f);
    await new Promise((r) => setTimeout(r, 60));
    f.classList.add('on');
    await new Promise((r) => setTimeout(r, 700));
    await this.warm();
    if (!this.riting || !this.next2) {
      f.remove();
      return;
    }
    this.beyond = this.next2;
    this.beyond.open();
    this.clear();
    f.classList.remove('on');
    setTimeout(() => f.remove(), 900);
  }
  // 넷이 다 돌아왔다
  back2(F) {
    const U = F.duke,
      dead = F.p.filter((p) => p.dead).map((p) => plain(p.id)),
      bad = F.p.filter((p) => !p.dead && (p.down || Object.values(p.w).some((v) => v > 0.45))).map((p) => plain(p.id)),
      f = el('div', 'flash on');
    this.root.append(f);
    this.beyond.close();
    this.beyond = this.next2 = this.warming = null;
    this.crossing = 2;
    this.seen = this.W.base + this.W.log.length - 6;
    this.snap();
    this.view.resize();
    this.free = { x: 0, z: -6.4 };
    this.view.snap = true;
    this.prevT = performance.now();
    setTimeout(() => f.classList.remove('on'), 120);
    setTimeout(() => f.remove(), 1100);
    this.say(
      dead.length === 4
        ? '아무도 돌아오지 못했습니다'
        : U.dead
          ? '대공의 심장을 깨고 돌아왔습니다'
          : U.stiff
            ? '대공이 식어 굳었습니다'
            : '이기지 못하고 돌아왔습니다',
      dead.length === 4
        ? '이웃들은 아직 모르고 빌고 있습니다.'
        : `${dead.length ? `${dead.join(', ')} 돌아오지 못함. ` : ''}${bad.length ? `${bad.join(', ')} 다침. ` : ''}${dead.length || bad.length ? '' : '넷 다 걸어 나왔습니다.'}${bad.length ? '상처는 마을에서 아뭅니다.' : ''}`,
    );
    this.toastT = 9;
    this.redo?.remove();
    this.redo = el('button', 'go redo');
    this.redo.textContent = '다른 우연으로 다시 보기';
    this.redo.onclick = () => {
      this.luck = (this.luck ?? 0) + 1;
      this.redo.remove();
      this.rite();
    };
    this.root.append(this.redo);
    setTimeout(() => this.redo?.remove(), 40000);
  }
  frame(dt) {
    if (this.beyond?.on) return this.beyond.frame(dt);
    {
      const W = this.W,
        c = this.view.center,
        at = Math.hypot(c.x, c.z + 6) < 11 && this.speed > 0 && this.speed <= 4 && this.view.dist < 60;
      if (PARTY.length && !this.riting && at && W.door.k > 0.3 && !W.p.some((p) => p?.away) && !W.p.some((p) => p?.aim && p.mem.been)) this.watch();
      if (this.riting && !this.crossing) {
        if (W.far) {
          if (at) this.cross();
          else this.calm();
        } else if (!W.door.k && W.h > 15.2) this.calm();
      }
      if (this.riting && this.crossing === 2 && !W.door.k) this.calm();
    }
    if (this.busy) return;
    const W = this.W;
    this.acc += dt * this.speed;
    let n = 0;
    while (this.acc >= 1 && n < 40) {
      this.acc -= 1;
      n++;
      this.tick(false);
    }
    if (n >= 40) this.acc = 0;
    this.draw(dt);
    if (this.map) this.drawMap(dt);
    this.hudT = (this.hudT ?? 0) - dt;
    if (this.hudT <= 0) {
      this.hudT = 0.25;
      this.hud();
      this.tryHud();
    }
    if (this.toastT > 0 && (this.toastT -= dt) <= 0) this.toast.hidden = true;
    void W;
  }
  draw(dt) {
    const p = this.sel && this.W.p[this.sel],
      v = this.sel && this.view.folks.get(this.sel),
      k = this.speed ? Math.min(1, this.acc) : 1;
    const go = this.chasing && !p ? this.chaseSpot() : null;
    if (go) this.free = { x: go.x, z: go.z };
    this.view.focusIn = p ? under(p.x, p.z) : go ? under(go.x, go.z) : null;
    if (this.map) this.view.focusIn = null;
    const look = this.map ? { x: innerWidth < innerHeight ? 1 : 0, z: 0 } : v ? { x: v.x, z: v.z } : this.free,
      wide = innerWidth > 760,
      open = !this.sheet.hidden;
    look.up = innerWidth < innerHeight ? (open ? innerHeight * 0.26 : innerHeight * 0.05) : -innerHeight * 0.07;
    look.side = open && wide ? 190 : this.map && innerWidth > innerHeight ? -Math.min(150, innerWidth * 0.15) : 0;
    look.who = this.map ? 0 : this.sel;
    const all = this.view.draw2(this.W, this.prev, k, dt, look, this.speed);
    if (all && !this.ready) {
      this.ready = true;
      this.veil.hidden = true;
    } else if (!this.ready) this.veil.querySelector('b').style.width = `${this.view.folks.size * 5}%`;
    this.place(dt);
  }
  bubble(e, th) {
    const s = th ?? sentence(e);
    if (!s || this.map) return;
    const old = this.tags.get(e.w);
    old?.el.remove();
    const b = el('div', 'say' + (th ? ' think' : e.to === '신' ? ' pray' : ['나무람'].includes(e.tone) ? ' loud' : ''));
    b.textContent = s;
    this.lab.append(b);
    this.tags.set(e.w, { el: b, t: Math.max(1.6, (2.4 + s.length * 0.075) / Math.max(1, Math.sqrt(this.speed))) });
  }
  clear() {
    for (const [, b] of this.tags) b.el.remove();
    this.tags.clear();
  }
  place(dt) {
    const V = this.view,
      L = [];
    for (const [id, b] of this.tags) {
      b.t -= dt;
      const v = V.folks.get(id),
        d = v ? Math.hypot(v.x - V.center.x, v.z - V.center.z) : 99,
        out = !v || b.t <= 0 || ((r) => r && r !== V.focusIn && V.op[r] > 0.5)(under(this.W.p[id].x, this.W.p[id].z));
      if (b.t <= 0) {
        b.el.remove();
        this.tags.delete(id);
        continue;
      }
      const [x, y] = v ? V.screen(v.x, 1.75 * v.L.tall + 0.15, v.z) : [0, 0],
        hide = out || V.dd > 48 || x < -20 || x > innerWidth + 20 || y < 40 || y > innerHeight - 60;
      b.el.style.display = hide ? 'none' : '';
      if (!hide) L.push({ b, x, y, d });
    }
    L.sort((a, c) => a.y - c.y);
    const R = [],
      TOP = this.toast.hidden ? 62 : this.toast.getBoundingClientRect().bottom + 6;
    for (const q of L.sort((a, c) => a.d - c.d)) {
      const w = (q.b.w ??= q.b.el.offsetWidth),
        h = (q.b.h ??= q.b.el.offsetHeight);
      let x = Math.max(w / 2 + 8, Math.min(innerWidth - w / 2 - 8, q.x)),
        y = q.y;
      for (let i = 0; i < 6; i++) {
        const o = R.find((r) => Math.abs(r.x - x) < (r.w + w) / 2 + 4 && y > r.y - r.h - 4 && y - h < r.y + 4);
        if (!o) break;
        y = o.y - o.h - 6;
      }
      if (y - h < TOP) y = TOP + h;
      if (R.length > 6 || R.some((r) => Math.abs(r.x - x) < (r.w + w) / 2 + 4 && y > r.y - r.h && y - h < r.y)) {
        q.b.el.style.display = 'none';
        continue;
      }
      R.push({ x, y, w, h });
      q.b.el.style.transform = `translate(-50%,-100%) translate(${x}px,${y}px)`;
      q.b.el.style.opacity = Math.min(1, q.b.t * 3);
    }
    const s = this.sel && V.folks.get(this.sel);
    this.pin ??= (() => {
      const p = el('div', 'pin');
      this.lab.append(p);
      return p;
    })();
    this.pin.style.display = s && !this.map && !this.tags.has(this.sel) ? '' : 'none';
    if (s) {
      const [x, y] = V.screen(s.x, (this.W.p[this.sel].sleep ? 0.9 : 1.72) * s.L.tall, s.z);
      this.pin.textContent = plain(this.sel);
      this.pin.style.transform = `translate(-50%,-100%) translate(${x}px,${y}px)`;
    }
  }
  hud(force) {
    if (this.riting) {
      const G = this.W.door,
        n = this.W.p.filter((p) => p && this.W.begs(p) === '문').length;
      this.top.dataset.gate = G.open
        ? `문 열림${n ? ` · 비는 사람 ${n}` : ''}`
        : n
          ? `문 ${Math.round(G.k * 100)}% · 비는 사람 ${n}`
          : G.over || this.crossing === 2
            ? '문이 닫혔습니다'
            : '제단으로 가는 중';
    }
    const W = this.W,
      d = Math.floor(W.t / D) + 1,
      w = W.water;
    this.top.firstChild.textContent = `${d}일째 ${clock(W.t)}`;
    this.top.lastChild.textContent = `${{ 맑음: '맑음', 안개: UI.fog, 비: W.pour >= 15 ? '큰비' : '비', 바람: '바람 셈' }[W.sky]}${w < 0.3 ? UI.dry : ''}`;
    if (this.riting) this.top.lastChild.textContent = this.top.dataset.gate;
    this.top.classList.toggle('low', w < 0.3);
    for (const b of this.foot.querySelectorAll('.sp button')) b.classList.toggle('on', +b.dataset.s === this.speed);
    const box = this.foot.firstChild,
      p = this.sel && W.p[this.sel];
    box.hidden = !p || (!this.sheet.hidden && innerWidth < 760);
    if (p) {
      const P = PEOPLE[p.id],
        tx = [doingOf(p), this.handLine(p)].filter(Boolean).join(' · '),
        g = ['허기', '목마름', '피로'];
      if (box.dataset.id !== String(p.id)) {
        box.dataset.id = p.id;
        box.innerHTML = `<h2></h2><p></p><div class="g">${g.map((k) => `<span><i><b></b></i>${k}</span>`).join('')}</div><nav><button data-k="mind">마음</button><button data-k="bag">소지품</button><button data-k="map">지도</button><button data-k="off">그만</button></nav>`;
        box.querySelector('h2').textContent = this.map ? `${P.name}의 지도` : `${P.name} ${P.age}세`;
        if (this.map)
          box.querySelector('nav').innerHTML =
            '<button data-k="prev">이전</button><button data-k="nextp">다음</button><button data-k="map">닫기</button>';
      }
      const q = box.querySelector('p');
      if (q.textContent !== tx) q.textContent = tx;
      box.querySelectorAll('.g b').forEach((b, i) => {
        b.style.width = `${p.g[g[i]]}%`;
        b.parentNode.classList.toggle('hot', p.g[g[i]] > 70);
      });
    }
    if (this.tab && (force || (this.tab !== 'scene' && (this.panT = (this.panT ?? 0) - 1) <= 0) || this.dirty)) {
      this.panT = 4;
      this.dirty = false;
      this.panel();
    }
  }
  setSpeed(s) {
    this.speed = s;
    if (s > 20) this.clear();
    this.hud();
  }
  // ---- 그 사람의 지도: 아는 자리만 밝다. 자리마다 그 사람에게 무엇인지 적힌다
  atlas(on) {
    if (on && !this.sel) return;
    this.view.noon = 0;
    this.map = on ? 1 : 0;
    this.root.classList.toggle('mapping', !!on);
    this.fog?.remove();
    this.marks?.remove();
    this.fog = this.marks = null;
    if (on) {
      this.back = this.view.dist;
      this.clear();
      this.sheet.hidden = true;
      this.tab = null;
      this.fog = el('canvas', 'fog');
      this.marks = el('div', 'marks');
      this.cv.after(this.fog, this.marks);
      this.marks.onclick = (e) => {
        const b = e.target.closest('button');
        if (b) {
          this.spot = b.dataset.s;
          this.tab = null;
          this.show2('spot');
        }
      };
      this.view.dist = innerWidth < innerHeight ? 118 : 78;
      this.view.noon = 1;
      this.toast.hidden = true;
    } else {
      if (this.back) this.view.dist = Math.min(24, this.back);
      if (this.tab === 'spot') this.show2('spot');
    }
    this.markT = 0;
    this.markSig = '';
    const b = this.foot.firstChild;
    if (b) b.dataset.id = '';
    this.hud();
  }
  turnTo(d) {
    const n = PEOPLE.length - 1;
    let q = this.sel;
    do q = ((q - 1 + d + n) % n) + 1;
    while (this.W.p[q].dead);
    this.select(q);
    this.markT = 0;
  }
  drawMap(dt) {
    const p = this.W.p[this.sel],
      V = this.view,
      F = this.fog;
    if (!p) return this.atlas(false);
    const w = Math.ceil(innerWidth / 3),
      h = Math.ceil(innerHeight / 3);
    if (F.width !== w || F.height !== h) {
      F.width = w;
      F.height = h;
    }
    const g = F.getContext('2d'),
      o = V.screen(0, 0, 0),
      u = V.screen(1, 0, 0),
      k = Math.hypot(u[0] - o[0], u[1] - o[1]) / 3;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(14,18,38,.84)';
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-out';
    const hole = (x, z, r, a) => {
      const [X, Y] = V.screen(x, 0, z),
        q = g.createRadialGradient(0, 0, 0, 0, 0, r * k);
      q.addColorStop(0, `rgba(0,0,0,${a})`);
      q.addColorStop(0.62, `rgba(0,0,0,${a * 0.92})`);
      q.addColorStop(1, 'rgba(0,0,0,0)');
      g.save();
      g.translate(X / 3, Y / 3);
      g.scale(1, 0.72);
      g.fillStyle = q;
      g.beginPath();
      g.arc(0, 0, r * k, 0, 7);
      g.fill();
      g.restore();
    };
    for (const s in p.mem.place) {
      const S = SPOTS[s],
        P = p.mem.place[s];
      hole(S.x, S.z, S.r + (P.been ? 4.6 : 2.4), P.been ? 1 : 0.55);
    }
    for (const s in p.mem.stock) if (HOMES[s]) hole(HOMES[s].x, HOMES[s].z, 5, s === p.home ? 1 : 0.6);
    hole(p.x, p.z, 4, 1);
    this.markT -= dt;
    if (this.markT <= 0) {
      this.markT = 1;
      const sum = (P) => Object.values(P.did ?? {}).reduce((a, b) => a + b, 0),
        L = Object.keys(p.mem.place)
          .map((s) => [s, meaningOf(p, s), p.mem.place[s]])
          .filter((q) => q[1])
          .sort((a, b) => (b[2].been ?? 0) - (a[2].been ?? 0) || sum(b[2]) - sum(a[2]));
      if (HOMES[p.home] && p.mem.stock[p.home]) L.unshift([p.home, '자는 곳', { been: 1 }]);
      const sig = p.id + L.map((q) => q[0] + q[1] + (q[2].nm ?? '') + (HOMES[q[0]] ? placeAs(p, q[0]) : '')).join();
      if (sig !== this.markSig) {
        this.markSig = sig;
        this.marks.innerHTML = L.map(
          ([s, m, P]) =>
            `<button data-s="${s}" class="${P.been ? '' : 'far'}"><b>${esc(PEOPLE[p.id].from ? (HOMES[s] || P.nm ? placeAs(p, s) : '이름 모르는 곳') : HOMES[s] ? place(s) : (SPOTS[s].name ?? P.nm ?? '부르는 말 없음'))}</b><small>${esc(m)}</small></button>`,
        ).join('');
        this.markL = L.map(([s]) => s);
      }
    }
    const top = innerHeight < 560 ? 58 : 74,
      low = innerHeight - 10,
      R = [...this.foot.children]
        .map((e) => e.getBoundingClientRect())
        .filter((r) => r.width)
        .map((r) => [r.x + r.width / 2, r.y + r.height / 2, r.width, r.height]);
    [...this.marks.children].forEach((b, i) => {
      const P = POS[this.markL[i]] ?? [0, 0],
        [x0, y0] = V.screen(P[0], 0, P[1]),
        W2 = (b.w2 ??= b.offsetWidth),
        H2 = (b.h2 ??= b.offsetHeight);
      let ok = null;
      for (const [dx, dy] of [
        [0, 0],
        [0, -1.05],
        [0, 1.05],
        [0.55, 0],
        [-0.55, 0],
        [0.5, -1.05],
        [-0.5, 1.05],
        [0.5, 1.05],
        [-0.5, -1.05],
        [0, 2.1],
        [0, -2.1],
      ]) {
        const x = Math.max(W2 / 2 + 6, Math.min(innerWidth - W2 / 2 - 6, x0 + dx * W2)),
          y = Math.max(top + H2 / 2, Math.min(low - H2 / 2, y0 + dy * H2));
        if (!R.some((r) => Math.abs(r[0] - x) < (r[2] + W2) / 2 + 3 && Math.abs(r[1] - y) < (r[3] + H2) / 2 + 3)) {
          ok = [x, y];
          break;
        }
      }
      b.style.visibility = ok ? '' : 'hidden';
      if (ok) {
        R.push([...ok, W2, H2]);
        b.style.transform = `translate(-50%,-50%) translate(${ok[0]}px,${ok[1]}px)`;
      }
    });
  }
  // 한 자리가 사람마다 무엇인가
  pan_spot() {
    const s = this.spot,
      nm = {};
    for (const p of this.W.p) if (p?.mem.place[s]?.nm) nm[p.mem.place[s].nm] = (nm[p.mem.place[s].nm] ?? 0) + 1;
    if (HOMES[s])
      return [
        place(s),
        `<p class="lead">${esc(
          PEOPLE.filter((p) => p && 'h' + p.home === s)
            .map((p) => p.name)
            .join(', '),
        )}의 집입니다.</p>${this.laidAt(s)}`,
      ];
    const N = Object.entries(nm).sort((a, b) => b[1] - a[1]),
      S = SPOTS[s].see ?? {},
      SEE = {
        seat: '걸터앉을 만하다',
        view: '서쪽이 트여 해 지는 것이 보인다',
        stone: '돌이 있다',
        roof: '비를 가린다',
        altar: '제단이 있다',
        water: '물이 흐른다',
        foul: '냄새가 난다',
      };
    return [
      SPOTS[s].name ?? N[0]?.[0] ?? '부르는 말 없는 자리',
      `<p class="lead">보면 아는 것: ${
        Object.keys(S)
          .filter((k) => SEE[k])
          .map((k) => SEE[k])
          .join(', ') || '눈에 띄는 것이 없다'
      }</p>${N.length ? `<p class="lead">부르는 말: ${N.map(([k, n]) => `「${esc(k)}」 ${n}명`).join(', ')}</p>` : ''}${this.laidAt(s)}<h3>사람마다 이 자리는</h3>${this.W.p
        .filter(Boolean)
        .map(
          (p) =>
            `<div class="row ${p.id === this.sel ? 'me' : ''}"><button data-p="${p.id}"><b>${plain(p.id)}</b><small>${esc(meaningOf(p, s) ?? '모르는 곳')}</small></button></div>`,
        )
        .join('')}`,
    ];
  }
  // 겪거나 보거나 들어서 새로 안 것. 처음부터 알던 것은 적지 않는다
  learned(p) {
    const T = p.mem.tried,
      L = Object.keys(T).filter((x) => T[x].src || T[x].ill || T[x].n < 9);
    return L.length
      ? `<h3>새로 알게 된 것</h3><ul class="mem">${L.map((x) => {
          const k = T[x],
            no = k.ill && !this.W.real({ ill: 1, x });
          return `<li><b>${esc(itemAs(p, x))}: ${k.ill ? '먹으면 앓는다' : k.d > k.h ? '마실 수 있다' : '먹을 수 있다'}</b><small>${k.src ? `${esc(seenAs(p, k.src))}${k.ill || k.ear ? '에게 들음' : '의 것을 보고 앎'}` : k.n ? '겪어 봄' : '봄'}${no ? ' · <em>사실과 다름</em>' : ''}</small></li>`;
        }).join('')}</ul>`
      : '';
  }
  // 처음 만난 사람들에 대해 아는 만큼
  folkOf(p) {
    const W0 = p.mem.who,
      L = Object.keys(W0 ?? {}).map(Number);
    if (!L.length) return '';
    return `<h3>처음 만난 사람들</h3><ul class="mem">${L.sort((a, b) => (W0[a].f ?? 1e9) - (W0[b].f ?? 1e9))
      .map((q) => {
        const k = W0[q],
          nm = named(p, q);
        return `<li><b>${esc(!k.f ? `이름만 들은 ${plain(q)}` : nm ? plain(q) : looksOf(p.id, q))}</b><small>${!k.f ? '얼굴은 모름' : [nm ? looksOf(p.id, q) : k.hn ? '이름을 들었지만 이 사람인 줄 모름' : '이름 모름', k.h ? (k.h === p.home ? '한집에서 지냄' : `${placeAs(p, k.h)}에 삶`) : '사는 집 모름'].join(' · ')}</small></li>`;
      })
      .join('')}</ul>`;
  }
  select(id) {
    if (id) this.chasing = null;
    if (!id && this.map) this.atlas(false);
    this.sel = id;
    if (!id && this.view) this.free = { x: this.view.center.x, z: this.view.center.z };
    const b = this.foot?.firstChild;
    if (b) b.dataset.id = '';
    this.hud(true);
  }
  show2(tab) {
    this.tab = this.tab === tab ? null : tab;
    this.sheet.hidden = !this.tab;
    this.openKey = null;
    if (this.tab) this.panel(true);
    this.hud();
  }
  panel(fresh) {
    const S = this.sheet,
      y = S.querySelector('.body')?.scrollTop ?? 0,
      [h, b] = this['pan_' + this.tab]();
    S.innerHTML = `<header><h2>${h}</h2><button class="shut" aria-label="닫기">${svg('x')}</button></header><div class="body">${b}</div>`;
    if (!fresh) S.querySelector('.body').scrollTop = y;
  }
  pan_scene() {
    const n = SCENES.filter((s) => this.hits[s.key].length).length;
    return [
      `나온 장면 ${n} / ${SCENES.length}`,
      `${UI.lead ? `<p class="lead">${UI.lead}</p>` : ''}<p class="lead">살아 있는 마을이라면 보여야 할 장면을 먼저 적어 두고, ${SPAN} 동안 저절로 나왔는지 셌습니다. 사람들은 이 목록을 모릅니다.</p>${this.canTry() ? `<button class="trybtn doorday"><b>직접 놓아 보기</b><small>${TOUCH.text}</small></button>` : ''}${this.hits.doorday?.[0] ? `<button class="doorday"><b>문을 여는 날</b><small>${Math.floor(this.hits.doorday[0][0] / D) + 1}일째 아침, 재의 대공을 쫓는 넷이 제단에 모입니다</small></button>` : ''}` +
        GROUPS.map(
          (g) =>
            `<h3>${g}</h3>` +
            SCENES.filter((s) => s.group === g)
              .map((s) => {
                const H = this.hits[s.key],
                  op = this.openKey === s.key;
                return `<div class="row ${H.length ? '' : 'no'} ${op ? 'op' : ''}"><button data-key="${s.key}" aria-expanded="${op}"><b>${s.title}</b><small>${H.length ? `${Math.floor(H[0][0] / D) + 1}일째 처음` : '아직 없음'}</small></button>${op ? `<p>${s.text}</p>${H.length ? `<div class="chips">${H.map((q, i) => `<button data-go="${s.key}:${i}">${when(q[0])} <i>${plain(q[1])}</i></button>`).join('')}</div>` : ''}` : ''}</div>`;
              })
              .join(''),
        ).join('') +
        `<button class="other">${this.live && this.ix ? `${UI.first}${UI.isle === '섬' ? '으로' : '로'} 돌아가기` : `다른 ${J(UI.isle, '을', '를')} 새로 만들기`}</button><p class="lead">새로 만든 ${UI.isle}도 사람은 같지만 날씨와 우연이 달라 다르게 삽니다. 살아 보기 전에는 목록이 비어 있습니다.</p>`,
    ];
  }
  pan_folk() {
    return [
      `${UI.isle}에 사는 ${PEOPLE.length - 1}명`,
      [...Object.keys(HOMES), null]
        .filter((h) => h || this.W.p.some((p) => p && !HOMES[p.home]))
        .map(
          (h) =>
            `<h3>${h ? place(h) : '잘 집이 없는 사람'}</h3>` +
            PEOPLE.map((P, i) =>
              P && (h ? this.W.p[i].home === h : !HOMES[this.W.p[i].home])
                ? `<div class="row ${this.sel === i ? 'me' : ''}"><button data-p="${i}"><b>${P.name} <em>${P.age}세${P.lodge ? (P.kind ? ` · 묵는 ${P.kind === '사제' ? '치유사제' : '성기사'}` : ' · 하늘섬에서 옴') : ''}</em></b><small>${this.W.p[i].dead ? '문 너머에서 돌아오지 못했다' : this.W.p[i].away ? '문 너머에 있다' : esc(doingOf(this.W.p[i]))}</small></button></div>`
                : '',
            ).join(''),
        )
        .join(''),
    ];
  }
  pan_mind() {
    const p = this.W.p[this.sel];
    if (!p) return ['마음', '<p class="lead">사람을 누르면 그 사람의 마음이 보입니다.</p>'];
    const P = PEOPLE[p.id],
      W = this.W,
      day = Math.max(1, W.day),
      job = Object.entries(p.done ?? {}).sort((a, b) => b[1].n - a[1].n),
      hot = job[0] && job[0][1].n > day * 0.4 && day > 6 ? (NICK[job[0][0]] ?? job[0][0] + ' 잘하는') + ' 사람' : '';
    const mv = (p.last ?? []).slice(0, 4),
      mx = Math.max(1, ...mv.map((k) => k.v));
    const step = (k) => {
      const r = steps(k.s, p);
      return r.name ? `${r.name}: ${r.text}` : r.text;
    };
    const ev = p.mem.ev
        .slice()
        .sort((a, b) => b.t - a.t)
        .slice(0, 9),
      ear = !PEOPLE[20] ? (p.id === 2 ? 1 : 2) : p.id === 20 ? 2 : 20,
      R = Object.entries(p.mem.rel)
        .map(([q, r]) => [+q, r.like, r.sore])
        .filter(([q]) => W.p[q].home !== p.home && face(p, q))
        .sort((a, b) => b[1] - a[1]),
      tie = [...new Set([...R.slice(0, 3), ...R.slice(-3).filter((r) => r[1] < 12 || r[2] > 20)])];
    return [
      `${P.name} ${P.age}세`,
      `${hot ? `<p class="lead">사람들이 보기에는 ${hot}입니다. 직업을 정해 준 것이 아니라, 솜씨가 있고 자주 해서 붙은 이름입니다.</p>` : ''}<h3>지금 몸과 마음</h3><div class="bars">${G6.map((k) => `<span>${k}<i class="${p.g[k] > 70 ? 'hot' : ''}"><b style="width:${p.g[k]}%"></b></i></span>`).join('')}</div>${mv.length ? `<h3>마지막으로 따져 본 것</h3><ol class="why">${mv.map((k, i) => `<li class="${i ? '' : 'first'}"><b>${esc(step(k) || '쉬기')}</b><small>${k.why === '쉼' ? '할 일이 없음' : k.why}${k.whom ? ` · ${esc(seenAs(p, k.whom))}` : ''}</small><i><b style="width:${Math.max(3, (k.v / mx) * 100)}%"></b></i></li>`).join('')}</ol>` : ''}<h3>기억하는 일</h3>${
        ev.length
          ? `<ul class="mem">${ev
              .map((v) => {
                const who = v.e.w === ear || v.e.to === ear || v.e.to === 'p' + ear ? (ear === 1 ? 3 : p.id === 1 ? 4 : 1) : ear,
                  s = sentence(annotate(p, { a: '말', w: p.id, to: who === p.id ? 9 : who, tone: '알림', c: v.e, src: v.src, t: W.t })),
                  no = !W.real(v.e);
                return `<li><b>${esc(s)}</b><small>${v.src ? `${esc(seenAs(p, v.src))}에게 들음${v.hop ? ` · ${v.hop + 1}사람을 거침` : ''}` : v.e.w === p.id ? '제가 한 일' : '직접 봄'}${no ? ' · <em>사실과 다름</em>' : ''}</small></li>`;
              })
              .join('')}</ul>`
          : '<p class="lead">마음에 남은 일이 아직 없습니다.</p>'
      }${this.learned(p)}${this.builds?.(p) ?? ''}${this.folkOf(p)}<h3>이웃을 어떻게 여기나</h3><div class="bars">${tie.map(([q, l, s]) => `<span>${esc(seenAs(p, q))}<i class="${l < 0 || s > 25 ? 'hot' : 'ok'}"><b style="width:${Math.min(100, Math.abs(l))}%"></b></i><small>${s > 25 ? '마음 상함' : l < 0 ? '싫음' : l > 45 ? '좋음' : '보통'}</small></span>`).join('')}</div>${Object.keys(p.wound ?? {}).length || p.scar?.length ? `<h3>몸의 상처</h3><p class="lead">${[...Object.entries(p.wound ?? {}).map(([k, v]) => `${k} ${v > 0.8 ? '크게 다침' : v > 0.4 ? '다침' : '아무는 중'}`), ...new Set((p.scar ?? []).filter((k) => !p.wound?.[k]).map((k) => `${k} 흉터`))].join(' · ')}</p>` : ''}${
        job.length
          ? `<h3>지금까지 해 온 일</h3><p class="lead">${job
              .slice(0, 5)
              .map(([k, v]) => `${k} ${v.n}일`)
              .join(' · ')}</p>`
          : ''
      }`,
    ];
  }
  bind() {
    const T = this.tools,
      C = this.cv;
    T.onclick = (e) => {
      const k = e.target.closest('button')?.dataset.k;
      if (k === 'x') this.close();
      else if (k === 'turn') this.turn?.();
      else if (k === 'far') {
        const f = this.view.dist < 50;
        this.view.dist = f ? (innerWidth < innerHeight ? 150 : 100) : 24;
        if (f) {
          this.select(0);
          this.free = { x: 0, z: 0 };
        }
      } else if (k) this.show2(k);
    };
    this.foot.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.s) this.setSpeed(+b.dataset.s);
      else if (b.classList.contains('next')) this.next();
      else if (b.dataset.k === 'mind' || b.dataset.k === 'bag') this.show2(b.dataset.k);
      else if (b.dataset.k === 'map') this.atlas(!this.map);
      else if (b.dataset.k === 'prev' || b.dataset.k === 'nextp') this.turnTo(b.dataset.k === 'prev' ? -1 : 1);
      else if (b.dataset.k === 'off') {
        this.select(0);
        if (this.tab === 'mind' || this.tab === 'bag') this.show2(this.tab);
      }
    };
    this.sheet.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('trybtn')) return this.tryOn();
      if (b.classList.contains('doorday')) return this.rite();
      if (b.classList.contains('shut')) return this.show2(this.tab);
      if (b.dataset.thing) return this.openThing(+b.dataset.thing);
      if (b.dataset.chase) return this.chase(+b.dataset.chase);
      if (b.dataset.bag) {
        this.select(+b.dataset.bag);
        this.tab = null;
        return this.show2('bag');
      }
      if (b.dataset.key) {
        this.openKey = this.openKey === b.dataset.key ? null : b.dataset.key;
        return this.panel();
      }
      if (b.dataset.go) {
        const [k, i] = b.dataset.go.split(':'),
          h = this.hits[k][+i];
        return this.goTo([h[0], k, h[1], h[2]]);
      }
      if (b.dataset.p) {
        this.select(+b.dataset.p);
        this.view.dist = Math.min(this.view.dist, 20);
        if (innerWidth < 760) this.show2(this.tab);
        else this.panel();
      }
      if (b.classList.contains('other')) {
        this.clear();
        const back = this.live && this.ix;
        this.begin(back ? this.ix.seed : 1 + Math.floor(Math.random() * 9000), back ? this.ix.hits : null);
        this.show2(this.tab);
        this.view.snap = true;
        this.say(back ? UI.first : `새로운 ${UI.isle}`, '첫째 날 새벽입니다.');
      }
    };
    const P = new Map();
    let mv = 0,
      pd = 0,
      pa = 0;
    C.style.touchAction = 'none';
    C.onpointerdown = (e) => {
      P.set(e.pointerId, [e.clientX, e.clientY]);
      C.setPointerCapture?.(e.pointerId);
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
        const [a, b] = [...P.values()],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]),
          g = Math.atan2(b[1] - a[1], b[0] - a[0]);
        V.dist = Math.max(9, Math.min(165, (V.dist * pd) / Math.max(20, d)));
        let q = g - pa;
        if (q > 3) q -= 6.283;
        if (q < -3) q += 6.283;
        V.yaw += q;
        pd = d;
        pa = g;
        return;
      }
      if (mv < 9) return;
      if (e.buttons === 2) {
        V.yaw -= dx * 0.006;
        return;
      }
      if (this.sel) this.select(0);
      if (this.chasing) {
        this.chasing = null;
        this.free = { x: V.center.x, z: V.center.z };
      }
      const k = (V.dd * 0.93) / V.h,
        c = Math.cos(V.yaw),
        s = Math.sin(V.yaw),
        X = -dx * k * 0.5,
        Z = (-dy * k) / 1.5;
      const f = this.free;
      f.x = Math.max(-33, Math.min(33, f.x + X * c + Z * s));
      f.z = Math.max(-33, Math.min(33, f.z - X * s + Z * c));
      V.center.x = f.x;
      V.center.z = f.z;
    };
    const upx = (e) => {
      const was = P.size;
      P.delete(e.pointerId);
      if (was === 1 && mv < 9 && e.type === 'pointerup') {
        const id = this.tryBox ? 0 : this.view.who(e.clientX, e.clientY);
        if (this.tryBox) this.tapTry(e.clientX, e.clientY);
        else if (id) {
          this.select(id);
          this.view.dist = Math.min(this.view.dist, 22);
          if (this.tab === 'mind' || this.tab === 'bag') this.panel(true);
          else if (this.tab === 'thing') this.show2('thing');
        } else if (!this.map) this.tapThing(e.clientX, e.clientY);
      }
    };
    C.onpointerup = upx;
    C.onpointercancel = upx;
    C.oncontextmenu = (e) => e.preventDefault();
    C.onwheel = (e) => {
      e.preventDefault();
      this.view.dist = Math.max(9, Math.min(165, this.view.dist * Math.exp(e.deltaY * 0.0011)));
    };
    this.rs = () => this.view?.resize();
    addEventListener('resize', this.rs);
    this.setSpeed(4);
    if (UI.sel) {
      this.select(UI.sel);
      this.setSpeed(1);
    }
    if (UI.open) this.say(...UI.open);
    void J;
    void SPOTS;
    void labelOf;
    void rel;
  }
}
Sky.prototype.when = when;
for (const M of [ThingsUI, TryUI])
  for (const k in M) {
    if (k in Sky.prototype) throw Error(`이름이 겹친다: ${k}`);
    Sky.prototype[k] = M[k];
  }
