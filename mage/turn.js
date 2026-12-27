// 가로로 하기. 기기가 화면을 돌려 주면 그대로 쓰고, 돌려 주지 않으면 같은 게임을 옆으로 눕힌 틀(wide.html) 안에서 연다.
// 틀 안에서는 폭과 높이, 누른 자리가 모두 가로 기준이라 게임은 돌아간 것을 몰라도 된다
const KEY = 'ww-wide', root = document.documentElement, inner = root.classList.contains('turned'), portrait = () => innerHeight > innerWidth;
export const wanted = () => { try { return !inner && portrait() && localStorage.getItem(KEY) === '1'; } catch { return false; } };
const keep = (on) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* 다음에 다시 누르면 된다 */ } };
const pads = () => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(d); const s = getComputedStyle(d), v = [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft]; d.remove(); return v; };
// 틀을 연다. 열리지 않으면 거짓을 준다
export function openWide() {
  document.querySelector('#wide')?.remove(); const w = document.createElement('div'), f = document.createElement('iframe'); w.id = 'wide'; w.className = 'side'; w.innerHTML = '<p>가로로 돌리는 중</p>'; f.allow = 'fullscreen; autoplay'; f.title = '가로 화면'; f.src = 'wide.html'; w.append(f); document.body.append(w);
  const tell = () => { const [t, r, b, l] = pads(), side = w.classList.contains('side') && portrait(); f.contentWindow?.postMessage({ wide: 'pads', side, up: portrait(), v: side ? [r, b, l, t] : [t, r, b, l] }, '*'); };
  return new Promise((done) => { let up = false; const end = () => { if (up) return; removeEventListener('message', hear); removeEventListener('resize', tell); w.remove(); keep(false); done(false); }, hear = (e) => { if (e.source !== f.contentWindow) return; if (e.data?.wide === 'up') { up = true; w.querySelector('p')?.remove(); tell(); f.focus(); done(true); } if (e.data?.wide === 'flip') { const on = w.classList.toggle('side'); keep(on); tell(); } }; addEventListener('message', hear); addEventListener('resize', tell); f.onerror = end; setTimeout(end, 20000); });
}
// 단추. leave 는 지금 게임을 멈추고 적어 둔다, back 은 틀이 안 열렸을 때 되돌린다
export function setup(leave, back) {
  const small = () => Math.min(innerWidth, innerHeight) < 620, show = () => root.classList.toggle('canturn', inner ? up : (small() && portrait()) || locked); let up = true, locked = false, busy = false; show(); addEventListener('resize', () => { if (locked && portrait()) locked = false; show(); });
  if (inner) { addEventListener('message', (e) => { if (e.source !== parent || e.data?.wide !== 'pads') return; root.classList.toggle('side', e.data.side); up = e.data.up; show(); ['--t', '--r', '--b', '--l'].forEach((k, i) => root.style.setProperty(k, e.data.v[i])); }); parent.postMessage({ wide: 'up' }, '*'); }
  return async () => {
    if (inner) return parent.postMessage({ wide: 'flip' }, '*'); if (busy) return; busy = true;
    try { if (locked) { screen.orientation.unlock?.(); locked = false; await document.exitFullscreen?.(); return; }
      try { if (!document.fullscreenElement) await root.requestFullscreen(); await screen.orientation.lock('landscape'); locked = true; await new Promise((r) => setTimeout(r, 350)); if (!portrait()) return show(); locked = false; } catch { /* 기기가 돌려 주지 않는다 */ }
      keep(true); leave(); if (!(await openWide())) back(); } finally { busy = false; }
  };
}

// 돌려 놓은 동안의 밀기: 손가락을 따라가고, 놓으면 미끄러지다 멈춘다
if (inner) {
  const box = (e) => { for (let n = e.target; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if ((/auto|scroll/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1) || (/auto|scroll/.test(s.overflowX) && n.scrollWidth > n.clientWidth + 1)) return n; } return null; }; let d = null, run = 0, ate = false;
  addEventListener('pointerdown', (e) => { cancelAnimationFrame(run); ate = false; d = null; if (!root.classList.contains('side') || e.pointerType === 'mouse') return; const n = box(e); if (n) d = { n, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, vx: 0, vy: 0, t: performance.now(), on: false }; }, true);
  addEventListener('pointermove', (e) => { if (!d) return; if (!d.on && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) return; d.on = true; const dx = e.clientX - d.x, dy = e.clientY - d.y, t = performance.now(), k = Math.max(1, t - d.t); d.n.scrollLeft -= dx; d.n.scrollTop -= dy; d.vx = d.vx * 0.6 + (dx / k) * 0.4; d.vy = d.vy * 0.6 + (dy / k) * 0.4; d.x = e.clientX; d.y = e.clientY; d.t = t; }, true);
  const up = () => { if (!d) return; const q = d; d = null; if (!q.on) return; ate = true; setTimeout(() => (ate = false), 60); if (performance.now() - q.t > 60) return; let was = performance.now(); const go = (n) => { const k = Math.min(40, n - was); was = n; q.n.scrollLeft -= q.vx * k; q.n.scrollTop -= q.vy * k; const f = Math.exp(-k / 320); q.vx *= f; q.vy *= f; if (Math.abs(q.vx) + Math.abs(q.vy) > 0.02) run = requestAnimationFrame(go); }; run = requestAnimationFrame(go); };
  addEventListener('pointerup', up, true); addEventListener('pointercancel', () => { d = null; }, true); addEventListener('click', (e) => { if (ate) { e.stopPropagation(); e.preventDefault(); ate = false; } }, true);
}
