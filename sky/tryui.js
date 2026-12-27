// 직접 놓아 보기: 마을은 멈춰 두고, 고른 것을 누른 자리 위에서 놓는다. 떨어진 뒤의 일은 모두 물리(phys.js)가 정한다
import { SAY } from './land.js';
import { CLOTH, high } from './rest.js';
import { word, J } from './voice.js';
const T = SAY.ui?.touch ?? null,
  BY = { 돌: '5kg', 자갈: '0.7kg', 빵: '0.34kg', 달걀: '0.1kg', 그릇: '0.35kg', 열매: '0.5kg', '젖은 나무': '1.8kg', 나물: '0.4kg' };
export const TryUI = {
  canTry() {
    return !!T && !!this.view?.goods?.soft;
  },
  tryOn() {
    if (!this.canTry() || this.busy) return;
    const C = CLOTH[T.at];
    this.tab = null;
    this.sheet.hidden = true;
    this.select(0);
    this.chasing = null;
    this.was = this.speed || 1;
    this.setSpeed(0);
    this.clear();
    this.toast.hidden = true;
    this.free = { x: C.at[0], z: C.at[2] };
    this.view.dist = innerWidth < innerHeight ? 11 : 9.5;
    this.view.snap = true;
    const S = this.view.goods.soft.open(this.W, T.at);
    S.told = (e, x) => this.tryTold(e, x);
    this.pick = T.of[0];
    this.root.classList.add('trying');
    const d = (this.tryBox = document.createElement('div'));
    d.className = 'try';
    d.innerHTML = `<p></p><div class="drops" role="group" aria-label="놓을 것">${T.of.map((x) => `<button data-x="${x}"><b>${word(x)}</b><small>${BY[x] ?? ''}</small></button>`).join('')}</div><nav><button data-t="wind">바람</button><button data-t="clean">치우기</button><button data-t="end">마을로</button></nav>`;
    this.root.append(d);
    d.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.x) this.pick = b.dataset.x;
      else if (b.dataset.t === 'end') return this.tryOff();
      else if (b.dataset.t === 'clean') {
        const S2 = this.view.goods.soft.open(this.W, T.at);
        S2.told = S.told;
        this.trySay('');
      } else {
        const f = this.view.goods.soft.C[T.at].ph;
        f.wind = f.wind ? null : { v: 9, d: [0.8, 0.6], seed: 3 };
      }
      this.tryHud();
    };
    this.trySay('놓을 데를 누르세요');
    this.tryHud();
    this.hud(true);
  },
  tryOff() {
    if (!this.tryBox) return;
    this.view?.goods.soft.shut(T.at);
    this.tryBox.remove();
    this.tryBox = null;
    this.root.classList.remove('trying');
    this.view.snap = true;
    this.setSpeed(this.was || 1);
    this.hud(true);
  },
  trySay(s) {
    this.tryText = s;
    this.tryAt = 0;
  },
  tryTold(e, x) {
    this.trySay(
      e.s === '깨짐'
        ? `${J(word(x), '이', '가')} 깨졌습니다`
        : e.s === '풀림'
          ? '무게를 못 이기고 매듭이 풀렸습니다'
          : e.s === '빠짐'
            ? `${J(word(x), '이', '가')} 강에 빠졌습니다`
            : '',
    );
  },
  tryHud() {
    const d = this.tryBox;
    if (!d) return;
    for (const b of d.querySelectorAll('.drops button')) b.classList.toggle('on', b.dataset.x === this.pick);
    const f = this.view.goods.soft.C[T.at].ph,
      on = f.cloth.ties.filter((q) => q.on),
      k = on.length < 4 ? null : Math.round((Math.max(...on.map((q) => q.f)) / f.cloth.tie) * 100);
    d.querySelector('[data-t=wind]').classList.toggle('on', !!f.wind);
    d.querySelector('p').textContent = [this.tryText, k === null ? `매듭 ${4 - on.length}개 풀림` : `매듭이 받는 힘 ${Math.min(100, k)}%`]
      .filter(Boolean)
      .join(' · ');
  },
  tapTry(px, py) {
    const V = this.view,
      C = CLOTH[T.at],
      a = V.ground(px, py, C.at[1] - 0.1),
      dx = a[0] - C.at[0],
      dz = a[1] - C.at[2],
      S = V.goods.soft;
    let p;
    if (Math.abs(dx * C.u[0] + dz * C.u[1]) < C.half[0] && Math.abs(dx * C.v[0] + dz * C.v[1]) < C.half[1]) p = [a[0], C.at[1] + 0.32, a[1]];
    else {
      let g = V.ground(px, py, 0);
      for (let i = 0; i < 3; i++) g = V.ground(px, py, high(...g));
      if (Math.hypot(g[0] - C.at[0], g[1] - C.at[2]) > 13) return this.trySay('너무 멉니다');
      p = [g[0], high(...g) + 1.0, g[1]];
    }
    S.drop(T.at, this.pick, p);
    this.trySay('');
  },
};
export const TOUCH = T;
