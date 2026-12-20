import { sprite } from './art.js';
import { prepareField, paintField } from './scenery.js';
import { trace, exercise, trial } from './course.js';

export function openLesson({ nodes, wizard, save, sound, reduced }) {
  const dialog = document.getElementById('tower');
  if (dialog.open) return;
  prepareField(wizard);
  dialog.innerHTML = `
    <header><i class="t-hat"></i><div><small>마탑 · 첫 수업</small><h2 id="t-title">마나 공기탄</h2></div>
      <div class="t-progress"><b></b><div></div></div></header>
    <div class="t-work">
      <section class="t-panel" aria-label="두 칸씩 두 줄인 룬판">
        <div class="t-tools"><strong>내 룬판</strong><small>2 × 2</small><button id="t-back">한 단계 전</button></div>
        <div class="t-board">${[...'ghjk'].map(u => '<button data-cell="'+u+'"></button>').join('')}
          <button data-cell="*">발현</button>
        </div>
      </section>
      <section class="t-teach">
        <div class="t-range"><canvas width="488" height="234" aria-label="마법사와 연습용 과녁"></canvas><span>마탑 연습장</span></div>
        <div class="t-words" aria-live="polite"><small>스승 에드란</small><strong></strong><p></p></div>
        <button id="t-action"></button>
      </section>
    </div>`;
  const q = s => dialog.querySelector(s);
  const board = q('.t-board'), canvas = q('canvas'), action = q('#t-action'), back = q('#t-back');
  const moves = [];
  let selected = false, hit = false, busy = false, drag, skipClick = false;
  const cell = u => q('[data-cell="'+u+'"]');
  const icon = id => 'url('+sprite(id).toDataURL()+')';
  q('.t-hat').style.backgroundImage = icon('hat');
  function render() {
    const [u, v] = moves, n = moves.length;
    const [allowed, line, detail] = exercise(moves, selected, hit);
    q('.t-progress b').textContent = hit ? '수업 완료' : ['달샘 놓기','노을눈 놓기','룬 잇기','발현 잇기','첫 시전'][n] + '  ' + (n+1) + '/5';
    q('.t-progress div').innerHTML = Array.from({length:5},(_,i)=>'<i class="'+(i<n || hit?'done':i===n?'now':'')+'"></i>').join('');
    q('.t-words strong').textContent = line;
    q('.t-words p').textContent = detail;
    back.disabled = busy || (!n && !selected);
    for (const key of 'ghjk*') {
      const b = cell(key), active = !busy && allowed.includes(key);
      const rune = key === u ? '달샘' : key === v ? '노을눈' : '';
      const offer = active && n < 2 ? n ? '노을눈' : '달샘' : '';
      const name = rune || offer;
      b.classList.toggle('next', active);
      b.classList.toggle('placed', !!rune);
      b.classList.toggle('wired', key === u && n >= 3 || key === v && n >= 4);
      b.classList.toggle('selected', selected && key === (n===2 ? u : v));
      b.disabled = !active && !b.classList.contains('selected');
      const label = key === '*' ? '발현' : rune || (offer ? '+ '+offer+' 놓기' : '＋');
      b.setAttribute('aria-label', key === '*' ? label : ['왼쪽 위','오른쪽 위','왼쪽 아래','오른쪽 아래']['ghjk'.indexOf(key)]+' '+label);
      b.innerHTML = (name ? '<i></i>' : '') + '<span>'+label+'</span>';
      if (name) b.firstChild.style.backgroundImage = icon(name === '달샘' ? 'crystal' : 'hit');
    }
    action.disabled = busy || n < 4;
    action.textContent = hit ? '마법서에 적고 떠나기' : busy ? '시전 중…' : '마나 공기탄 쏘기';
    if (!busy && !hit) paintField(canvas, trial(trace(moves),nodes).result, 0);
    dialog.dataset.step = hit ? 'complete' : String(n+1);
  }
  function choose(key) {
    if (busy || hit || !key || cell(key).disabled) return;
    if (moves.length < 2) moves.push(key);
    else if (!selected || cell(key).classList.contains('selected')) selected = !selected;
    else { moves.push(key); selected = false; }
    sound('cast');
    render();
    if (moves.length === 4) action.focus({preventScroll:true});
    else q('.next')?.focus({preventScroll:true});
  }
  board.onclick = e => {
    if (!skipClick || !e.detail) choose(e.target.closest('button')?.dataset.cell);
    skipClick = false;
  };
  board.onpointerdown = e => {
    skipClick = false;
    if (!e.isPrimary || busy || selected || moves.length < 2 || moves.length >= 4) return;
    const b = e.target.closest('.next');
    if (b) { drag = { b, y:e.clientY }; b.setPointerCapture(e.pointerId); }
  };
  board.onpointermove = e => {
    if (!drag || !e.isPrimary || selected || e.clientY - drag.y < 8) return;
    choose(drag.b.dataset.cell);
    skipClick = true;
  };
  board.onpointerup = e => {
    if (!drag || !e.isPrimary) return;
    drag = null;
    if (selected) choose(document.elementFromPoint(e.clientX, e.clientY)?.closest('#tower .next')?.dataset.cell);
  };
  board.onpointercancel = () => { drag = null; };
  back.onclick = () => {
    if (!selected && !hit) moves.pop();
    selected = hit = false;
    render();
  };
  action.onclick = () => {
    if (busy || moves.length < 4) return;
    busy = true;
    const circuit = trace(moves);
    if (hit) {
      action.disabled = back.disabled = true;
      action.textContent = '마법서에 적는 중…';
      save(circuit);
      return;
    }
    const shot = trial(circuit,nodes);
    sound('cast');
    render();
    board.classList.add('firing');
    const start = performance.now();
    function draw(now) {
      const t = reduced ? shot.end : Math.min(shot.end, Math.max(0, Math.floor((now-start)/41)));
      paintField(canvas, shot.result, t);
      if (t < shot.end) return requestAnimationFrame(draw);
      board.classList.remove('firing');
      busy = false;
      hit = shot.hit;
      if (hit) sound('thud');
      render();
      if (!hit) q('.t-words strong').textContent = '빗나갔구나. 연결을 다시 살펴보렴.';
      action.focus({preventScroll:true});
    }
    requestAnimationFrame(draw);
  };
  dialog.oncancel = e => e.preventDefault();
  render();
  dialog.showModal();
  q('.next').focus({preventScroll:true});
}
