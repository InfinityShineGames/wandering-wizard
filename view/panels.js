// 판과 장비, 의뢰 보상 창. 각 명령 뒤에는 엔진이 보내 준 최신 사본을 다시 읽는다.
import { icon } from './skin.js';

export function createPanels(CAT, state, { cmd, show, toast, audioOn, sfx, clamp, renderMap, resetHud }) {
const $ = (id) => document.getElementById(id);
const { ICON, SPELLS, ENEMIES, ALLIES, META, RELIC_SLOTS, RELICS, RUNES, GEMS, SIDE_NAME, SPECIAL, EQUIPS, ACTIVITIES } = CAT;
const MISSIONS = () => CAT.CHAPTERS[0].missions;
const SIDE_KEYS = ['n', 'e', 's', 'w'];
const sigil = (id) => ICON[id] ? `<svg class="sigil" viewBox="0 0 24 24" aria-hidden="true">${ICON[id]}</svg>` : '';
/* ---------- 흐름 선 · 싸움 중 빌드 판과 발동 이펙트 ---------- */
const ARROW = '▶▼◀▲';
const ck = (x, y) => x + ',' + y;
const defOf = (pc) => (pc.type === 'rune' ? RUNES[pc.key] : GEMS[pc.key]);
const cellMap = () => { const m = new Map(); for (const c of state.board.cells) m.set(ck(c.x, c.y), c); return m; };
const pieceAt = (x, y) => state.board.pieces.find((q) => q.cells.some(([a, b]) => a === x && b === y));
const pathOfSpell = (id) => { for (const [side, P] of Object.entries(state.board.paths)) if (P.spell === id) return { side, ...P }; return null; };
const RELIC_ICON = {}; for (const [id, r] of Object.entries(RELICS)) RELIC_ICON[id] = icon(r.art, { '#': r.col, h: '#fff8e0' });
const PC_ICON = {}; for (const [k, g] of [...Object.entries(RUNES), ...Object.entries(GEMS)]) PC_ICON[k] = icon(g.art, { '#': g.col, h: '#fff8e0' });
const pcName = (pc) => defOf(pc).name, pcCol = (pc) => defOf(pc).col, pricePc = (pc) => defOf(pc).price;
function shapeMini(sh, col) { const w = Math.max(...sh.map((v) => v[0])) + 1, h = Math.max(...sh.map((v) => v[1])) + 1; let s = `<i class="mini" style="grid-template-columns:repeat(${w},8px)">`; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) s += `<i style="${sh.some((v) => v[0] === x && v[1] === y) ? 'background:' + col : ''}"></i>`; return s + '</i>'; }
function modText(m) { if (!m) return '강화 없음'; const s = []; if (m.mul !== 1) s.push(`피해 ×${m.mul.toFixed(2)}`); if (m.rMul !== 1) s.push(`범위 ×${m.rMul.toFixed(2)}`); if (m.costMul !== 1) s.push(`마나 ×${m.costMul.toFixed(2)}`); if (m.chainAdd) s.push(`번개 옮김 +${m.chainAdd}`); if (m.split > 1) s.push(`${m.split}개로 나뉨`); if (m.echo) s.push(`메아리 ${Math.round(m.echo * 100)}%`); if (m.add.burn) s.push('맞으면 불탐'); if (m.add.chill) s.push('맞으면 느려짐'); return s.length ? s.join(' · ') : '강화 없음'; }
function drawFlowSvg(box, sel, selS) {
  const cell = (x, y) => box.querySelector(`[data-x="${x}"][data-y="${y}"]`);
  const ctr = (x, y, px, py) => { const c = cell(x, y); if (c) return [c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight / 2]; const p = cell(px, py); const w = p.offsetWidth; return [p.offsetLeft + w / 2 + (x - px) * w * .55, p.offsetTop + w / 2 + (y - py) * w * .55]; };
  let s = `<svg class="fsvg" width="${box.scrollWidth}" height="${box.scrollHeight}">`;
  for (const side of SIDE_KEYS) {
    const P = state.board.paths[side]; if (!P) continue; const { pts } = P, hot = selS === side || (sel && P.pieces.includes(sel.uid)), col = SPELLS[P.spell].col;
    const Pp = pts.map((p, i) => ctr(p[0], p[1], (pts[i - 1] || p)[0], (pts[i - 1] || p)[1]));
    s += `<polyline points="${Pp.map((p) => p.join(',')).join(' ')}" stroke="${col}" stroke-width="${hot ? 5 : 3}" opacity="${hot ? .95 : .55}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
    const [ax, ay] = Pp[Pp.length - 1], [bx, by] = Pp[Pp.length - 2] || Pp[0], a = Math.atan2(ay - by, ax - bx), k = hot ? 9 : 7;
    s += `<polygon points="${ax + Math.cos(a) * k},${ay + Math.sin(a) * k} ${ax + Math.cos(a + 2.4) * k},${ay + Math.sin(a + 2.4) * k} ${ax + Math.cos(a - 2.4) * k},${ay + Math.sin(a - 2.4) * k}" fill="${col}" opacity="${hot ? 1 : .6}"/>`;
    for (const p of Pp.slice(1, -1)) s += `<circle cx="${p[0]}" cy="${p[1]}" r="${hot ? 4 : 3}" fill="${col}" opacity="${hot ? 1 : .6}"/>`;
  }
  box.insertAdjacentHTML('beforeend', s + '</svg>');
}
// 싸움 중: 체력 창 아래 작은 판(몸+장비, 흐름 선)과 유물 줄
function renderBuildHud() {
  const el = $('buildhud'); if (!state.run || !state.board || !state.board.cells.length) { el.innerHTML = ''; el.hidden = true; return; }
  const { x0, y0, x1, y1 } = state.board.bb, W_ = x1 - x0 + 1, H_ = y1 - y0 + 1, MC = Math.max(8, Math.min(13, Math.floor(132 / Math.max(W_, H_)))), MG = 1, MP = 4, cm = cellMap();
  let h = `<div class="mg" style="grid-template-columns:repeat(${W_},${MC}px);grid-auto-rows:${MC}px;gap:${MG}px;padding:${MP}px">`;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = cm.get(ck(x, y));
    if (!c) { h += '<i class="mc no"></i>'; continue; }
    if (c.kind === 'heart') { h += '<i class="mc hr"></i>'; continue; }
    if (c.kind === 'slot') { const id = state.board.slots[c.side]; h += id ? `<i class="mc rn" data-k="s${c.side}" style="--c:${SPELLS[id].col}"></i>` : '<i class="mc"></i>'; continue; }
    const q = pieceAt(x, y); h += q ? `<i class="mc on" data-k="p${q.uid}" style="--c:${pcCol(q)}"></i>` : `<i class="mc${c.kind === 'equip' ? ' eq' : ''}${c.sp ? ' st' : ''}"></i>`;
  }
  h += '</div>';
  const Cc = (x, y) => [MP + (x - x0) * (MC + MG) + MC / 2, MP + (y - y0) * (MC + MG) + MC / 2]; let s = `<svg class="msvg" width="${MP * 2 + W_ * MC + (W_ - 1) * MG}" height="${MP * 2 + H_ * MC + (H_ - 1) * MG}">`;
  for (const side of SIDE_KEYS) { const P = state.board.paths[side]; if (!P) continue; const { pts } = P; const Pp = pts.map((p, i) => { const q = pts[i - 1] || p; return p[2] ? Cc(q[0] + (p[0] - q[0]) * .55, q[1] + (p[1] - q[1]) * .55) : Cc(p[0], p[1]); });
    s += `<polyline class="fl" data-k="f${side}" pathLength="100" points="${Pp.map((p) => p.join(',')).join(' ')}" stroke="${SPELLS[P.spell].col}" fill="none" stroke-linejoin="round"/>`; }
  h += s + '</svg>';
  if (state.run.relics.length) h += `<div class="rr">${state.run.relics.map((id) => `<button class="rs" data-k="r${id}" aria-label="${RELICS[id].name}"><i class="ri" style="background-image:url(${RELIC_ICON[id]})"></i></button>`).join('')}</div>`;
  el.className = 'bh grid'; el.hidden = false; el.innerHTML = h;
}
const lastPulse = {};
// 칸을 번쩍이고 그 위에 짧은 글(+12, ×2 …)을 띄운다
function pulse(k, txt, col, delay) {
  const now = performance.now(); if (lastPulse[k] && now - lastPulse[k] < 110 && !delay) return; lastPulse[k] = now;
  const go = () => {
    const box = $('buildhud'), els = box.querySelectorAll(`[data-k="${k}"]`); if (!els.length) return;
    els.forEach((e) => { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); });
    if (txt) { const e = els[els.length - 1], r = e.getBoundingClientRect(), b = box.getBoundingClientRect(), s = document.createElement('span'); s.className = 'pl'; s.textContent = txt; s.style.color = col || '#ffd27a'; s.style.left = (r.left - b.left + r.width / 2) + 'px'; s.style.top = (r.top - b.top - 4) + 'px'; box.appendChild(s); setTimeout(() => s.remove(), 850); }
  };
  delay ? setTimeout(go, delay) : go();
}
// 마법을 쓸 때: 마법 자리부터 흐름을 따라 조각을 차례로 번쩍인다. 룬·젬은 tag, ★칸은 그 효과 글
function castPulse(id) {
  if (!state.board) return; const P = pathOfSpell(id); if (!P) return; pulse('s' + P.side, null, null);
  const fl = $('buildhud').querySelector(`[data-k="f${P.side}"]`); if (fl) { fl.classList.remove('go'); void fl.getBoundingClientRect(); fl.classList.add('go'); }
  let i = 0; for (const uid of P.pieces) { const q = state.board.pieces.find((p) => p.uid === uid); if (!q) continue; const D = defOf(q); pulse('p' + uid, D.tag ? D.tag(q.lv) : '', D.col, 90 * (++i)); for (const s of P.sps) if (s[0] === uid) pulse('p' + uid, '★' + SPECIAL[s[1]].tag, SPECIAL[s[1]].col, 90 * (++i)); }
}

$('shopb').onclick = () => { renderShop(); show('shop', true); }; $('shopx').onclick = () => { show('shop', false); renderMap(); };
function unlockRow(id, name, desc, cost) { const has = state.meta.unl[id]; return `<div class="row2"><div><b>${sigil(id)}${name}</b><small>${desc}${has ? '' : ' — 해금하면 장착할 수 있다'}</small></div><button data-unl="${id}" ${has || state.meta.gold < cost ? 'disabled' : ''}>${has ? '해금됨' : cost + ' 금화'}</button></div>`; }
function renderShop() {
  $('sgold').textContent = state.meta.gold; const rows = ['<h3>영구 강화</h3>'];
  for (const u of state.meta.upgrades) { const U = META.find((x) => x.id === u.id), max = u.lv >= u.max, c = u.cost; rows.push(`<div class="row2"><div><b>${sigil(u.id)}${U.name} <span class="lv">${u.lv}/${u.max}</span></b><small>${U.desc}</small></div><button data-up="${u.id}" ${max || state.meta.gold < c ? 'disabled' : ''}>${max ? '최대' : c + ' 금화'}</button></div>`); }
  rows.push('<h3>마법 해금</h3>'); for (const [id, s] of Object.entries(SPELLS)) if (s.unlock) rows.push(unlockRow(id, s.name, s.desc, s.unlock));
  rows.push('<h3>동료 해금</h3>'); for (const [id, a] of Object.entries(ALLIES)) if (a.unlock) rows.push(unlockRow(id, a.name, a.desc, a.unlock));
  $('shoplist').innerHTML = rows.join('');
}
$('shoplist').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.up) cmd({ cmd: 'meta_upgrade', id: b.dataset.up }); else cmd({ cmd: 'meta_unlock', id: b.dataset.unl }); sfx('summon'); });

/* ---------- 장착: 마법(심장 상하좌우, 최대 3) · 동료(1) · 장비(네 쪽) ---------- */
function renderLoad() {
  const L = state.meta.load, sp = (s) => { const id = L.spells[s], S = id && SPELLS[id]; return `<button class="ls ls-${s}${S ? ' on' : ''}" data-ls="${s}" ${S ? `style="--c:${S.col}"` : ''}>${S ? `<svg viewBox="0 0 24 24" style="fill:${S.col}">${S.icon}</svg><b>${S.name}</b>` : `<small>${SIDE_NAME[s]}</small><b>빈 자리</b>`}</button>`; };
  const n = SIDE_KEYS.filter((s) => L.spells[s]).length;
  $('lspells').innerHTML = `<div class="cross">${sp('n')}${sp('w')}<i class="lh"><svg viewBox="0 0 24 24">${ICON.heart}</svg></i>${sp('e')}${sp('s')}</div><p class="lnote">마법 ${n}/${state.meta.maxSpells} · 자리를 누르면 마법이 바뀌어요. 흐름은 그 자리에서 바깥쪽으로 나가요</p>`;
  const al = L.ally ? ALLIES[L.ally] : null; $('lally').innerHTML = `<button data-la="1"><b>${sigil(L.ally)}${al ? al.name : '없음'}</b><small>${al ? al.desc : state.meta.known.allies.length ? '누르면 바뀌어요' : '강화에서 해금하면 고를 수 있어요'}</small></button>`;
  $('lequip').innerHTML = SIDE_KEYS.map((s) => { const id = L.equip[s], E = id && EQUIPS[id], own = state.meta.equip.filter((k) => EQUIPS[k] && EQUIPS[k].side === s).length; return `<button data-le="${s}" ${own ? '' : 'disabled'}><small>${SIDE_NAME[s]}</small><b ${E ? `style="color:${E.col}"` : ''}>${E ? sigil(id) + E.name : own ? '없음' : '가진 장비 없음'}</b>${E ? equipMini(id) : ''}</button>`; }).join('');
  $('lpreview').innerHTML = boardPreview();
}
function equipMini(id) { const E = EQUIPS[id], xs = E.cells.map((c) => c[0]), ys = E.cells.map((c) => c[1]), w = Math.max(...xs) - Math.min(...xs) + 1; let s = `<i class="mini" style="grid-template-columns:repeat(${w},8px)">`; for (let o = Math.min(...ys); o <= Math.max(...ys); o++) for (let d = Math.min(...xs); d <= Math.max(...xs); d++) { const c = E.cells.some((v) => v[0] === d && v[1] === o), st = (E.special || []).some((v) => v[0] === d && v[1] === o); s += `<i style="${c ? 'background:' + (st ? '#ffd27a' : E.col) : ''}"></i>`; } return s + '</i>'; }
// 장착 화면 아래 작은 판 미리보기(빈 판 — 엔진이 meta.preview로 보낸 칸)
function boardPreview() {
  const P = state.meta.preview, { x0, y0, x1, y1 } = P.bb, W_ = x1 - x0 + 1, MC = 14, cm = new Map(P.cells.map((c) => [ck(c.x, c.y), c])); let h = `<div class="mg" style="grid-template-columns:repeat(${W_},${MC}px);grid-auto-rows:${MC}px;gap:1px;padding:4px">`;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = cm.get(ck(x, y)); if (!c) { h += '<i class="mc no"></i>'; continue; } if (c.kind === 'heart') h += '<i class="mc hr"></i>'; else if (c.kind === 'slot') { const id = state.meta.load.spells[c.side]; h += id ? `<i class="mc rn" style="--c:${SPELLS[id].col}"></i>` : '<i class="mc"></i>'; } else h += `<i class="mc${c.kind === 'equip' ? ' eq' : ''}${c.sp ? ' st' : ''}"></i>`; }
  return h + '</div>';
}
$('loadb').onclick = () => { audioOn(); renderLoad(); show('load', true); }; $('loadx').onclick = () => { show('load', false); renderMap(); };
$('load').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.ls) cmd({ cmd: 'load_spell', side: b.dataset.ls }); else if (b.dataset.la) cmd({ cmd: 'load_ally' }); else if (b.dataset.le) cmd({ cmd: 'load_equip', side: b.dataset.le }); else return; sfx('cast'); });

/* ---------- 웨이브 상점 · 연구 · 준비: 판(엔진의 board 사본)을 그리고, 누르면 명령을 보낸다 ---------- */
let selP = 0, selS = null;
function haveOf(t, k) { return state.board.pieces.find((q) => q.type === t && q.key === k) || (state.board.hand && state.board.hand.type === t && state.board.hand.key === k ? state.board.hand : null) || state.board.bag.find((q) => q.type === t && q.key === k); }
function offerHtml(o, i) {
  if (o.sold) return '<div class="offer sold"></div>';
  if (o.type === 'bagged') { const q = state.board.bag.find((p) => p.uid === o.uid); if (!q) return ''; return `<button class="offer" data-o="${i}" ${state.board.hand ? 'disabled' : ''}><i class="ri" style="background-image:url(${PC_ICON[q.key]})"></i><b style="--c:${pcCol(q)}">${pcName(q)}${q.lv > 1 ? ' ' + q.lv : ''}</b>${shapeMini(q.shape, pcCol(q))}<span>가방에 든 조각</span><em>꺼내기</em></button>`; }
  const D = defOf(o), have = haveOf(o.type, o.key), poor = state.screen.purse < o.price, busy = !!state.board.hand && !have, lock = state.screen.freeLeft === 0 && o.price === 0;
  return `<button class="offer" data-o="${i}" ${poor || busy || lock ? 'disabled' : ''}><i class="ri" style="background-image:url(${PC_ICON[o.key]})"></i><b style="--c:${D.col}">${D.name}</b><small class="kind">${o.type === 'rune' ? '룬 · 마법 강화' : '젬 · 수치 강화'}</small>${shapeMini(D.shape, D.col)}<span>${have ? `${D.name} ${have.lv + 1}단계로 합친다` : D.desc}</span><em>${o.price ? o.price + ' 금화' : '무료'}</em></button>`;
}
// 판 칸 크기: 너비와 높이 둘 다에 맞춘다(가로 화면은 오른쪽 칸 안, 세로 화면은 화면 높이의 40% 안)
function boardCell() { const W_ = state.board.bb.x1 - state.board.bb.x0 + 1, H_ = state.board.bb.y1 - state.board.bb.y0 + 1, land = innerWidth > innerHeight && innerHeight <= 540, avail = land ? 310 : Math.min(innerWidth, 560) - 56, availH = land ? innerHeight - 250 : innerHeight * .4; return clamp(Math.min(Math.floor(avail / W_), Math.floor(availH / H_)) - 3, 18, 44); }
function renderBoard() {
  const { x0, y0, x1, y1 } = state.board.bb, W_ = x1 - x0 + 1, sel = state.board.pieces.find((q) => q.uid === selP), linked = new Set(), order = new Map(), cm = cellMap();
  if (selS && state.board.paths[selS]) state.board.paths[selS].pieces.forEach((uid, i) => { linked.add(uid); order.set(uid, i + 1); });
  let h = ''; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = cm.get(ck(x, y));
    if (!c) { h += `<i class="bx" data-x="${x}" data-y="${y}"></i>`; continue; }
    if (c.kind === 'heart') { h += `<i class="bc heart" data-x="${x}" data-y="${y}"><svg viewBox="0 0 24 24">${ICON.heart}</svg></i>`; continue; }
    if (c.kind === 'slot') { const id = state.board.slots[c.side], S = id && SPELLS[id]; h += `<button class="bc bslot${S ? ' on' : ''}${selS === c.side ? ' sel' : ''}" data-x="${x}" data-y="${y}" data-side="${c.side}" ${S ? `style="--c:${S.col}"` : ''} aria-label="${SIDE_NAME[c.side]} 마법 자리${S ? ': ' + S.name : ''}">${S ? `<svg viewBox="0 0 24 24" style="fill:${S.col}">${S.icon}</svg>` : ''}</button>`; continue; }
    const q = pieceAt(x, y), eqc = c.kind === 'equip' ? EQUIPS[c.eq].col : null, sp = c.sp ? `<i class="sp" style="color:${SPECIAL[c.sp].col}">★</i>` : '';
    if (!q) { h += `<button class="bc${eqc ? ' eq' : ''}" data-x="${x}" data-y="${y}" ${eqc ? `style="--e:${eqc}"` : ''}>${sp}</button>`; continue; }
    const col = pcCol(q), anchor = [...q.cells].sort((a, b) => a[1] - b[1] || a[0] - b[0])[0], isA = anchor[0] === x && anchor[1] === y, oc = q.out, isO = oc[0] === x && oc[1] === y;
    const same = (a, b) => { const p = pieceAt(a, b); return p === q; }, edges = `${same(x, y - 1) ? 't' : ''}${same(x + 1, y) ? 'r' : ''}${same(x, y + 1) ? 'b' : ''}${same(x - 1, y) ? 'l' : ''}`;
    h += `<button class="bc on${eqc ? ' eq' : ''}${q === sel ? ' sel' : ''}${linked.has(q.uid) ? ' link' : ''}" data-x="${x}" data-y="${y}" data-e="${edges}" style="--c:${col}${eqc ? ';--e:' + eqc : ''}">${isA ? `<i class="ri" style="background-image:url(${PC_ICON[q.key]})"></i>` : ''}${sp}${isA && q.lv > 1 ? `<small>${q.lv}</small>` : ''}${isO ? `<i class="ar">${ARROW[q.rot % 4]}</i>` : ''}${isA && order.has(q.uid) ? `<em class="ord">${order.get(q.uid)}</em>` : ''}</button>`;
  }
  const box = $('sbook'); box.style.setProperty('--cell', boardCell() + 'px'); box.style.gridTemplateColumns = `repeat(${W_},var(--cell))`; box.innerHTML = h; drawFlowSvg(box, sel, selS);
  const hand = state.board.hand; $('shand').innerHTML = hand ? `<span>손에 든 것</span>${shapeMini(hand.shape, pcCol(hand))}<b>${pcName(hand)} ${ARROW[hand.rot % 4]}</b>` : '';
  $('sinfo').innerHTML = boardInfo(hand, sel, selS);
  const it = hand || sel; $('brot').disabled = !it; $('blift').disabled = !sel || !!hand; $('bsell').disabled = !it;
  $('bsell').textContent = it ? `팔기 +${Math.floor(pricePc(it) / 2)}` : '팔기';
  $('broll').hidden = state.screen.kind !== 'wave'; $('broll').textContent = `새로고침 ${state.screen.rerollCost}`; $('broll').disabled = state.screen.purse < state.screen.rerollCost || !!hand; $('snext').disabled = !!hand;
}
function pathText(id) { const P = pathOfSpell(id); if (!P) return ''; const parts = P.pieces.map((uid) => { const q = state.board.pieces.find((p) => p.uid === uid); const sp = P.sps.filter((s) => s[0] === uid).map((s) => SPECIAL[s[1]].name); return pcName(q) + (sp.length ? `(★${sp.join('·')})` : ''); }); return parts.length ? '→ ' + parts.join(' → ') : '(이어진 조각 없음)'; }
function boardInfo(hand, sel, selS_) {
  if (hand) return '빈칸을 누르면 놓여요. 돌리기로 화살표 방향을 바꿔요. 흐름은 조각을 지나 화살표 쪽으로 나가요';
  if (selS_) { const id = state.board.slots[selS_]; if (!id) return `${SIDE_NAME[selS_]} 마법 자리는 비어 있어요. 마법은 메인화면 장착에서 바꿔요`; return `<b style="color:${SPELLS[id].col}">${SPELLS[id].name} ${state.board.levels[id]}단계</b> ${pathText(id)} · 마나 ${state.board.costs[id]} · ${modText(state.board.mods[id])}`; }
  if (sel) { const D = defOf(sel), who = Object.values(state.board.paths).filter((P) => P.pieces.includes(sel.uid)).map((P) => SPELLS[P.spell].name); return `<b style="color:${D.col}">${D.name}${sel.lv > 1 ? ' ' + sel.lv + '단계' : ''}</b> ${D.desc}${who.length ? ' · 받는 마법: ' + who.join(', ') : ' · 아직 흐름에 안 걸렸어요'}`; }
  return '마법 자리를 누르면 그 마법의 흐름이 보여요. 조각을 누르면 고를 수 있어요. ★칸에 놓인 조각이 흐름에 걸리면 ★ 효과도 더해져요';
}
function boardClick(b) {
  if (b.dataset.side) { selS = selS === b.dataset.side ? null : b.dataset.side; selP = 0; return; }
  if (b.dataset.x != null) {
    const x = +b.dataset.x, y = +b.dataset.y;
    if (state.board.hand) { cmd({ cmd: 'board_place', x, y }); return; }
    const q = pieceAt(x, y); selP = q && q.uid !== selP ? q.uid : 0; selS = null; return;
  }
  if (b.id === 'brot') { cmd({ cmd: 'board_rotate', uid: selP }); return; }
  if (b.id === 'blift') { if (!selP) return; cmd({ cmd: 'board_lift', uid: selP }); selP = 0; return; }
  if (b.id === 'bsell') { const hand = !!state.board.hand; cmd({ cmd: 'board_sell', uid: selP }); if (!hand) selP = 0; return; }
  if (b.id === 'broll') { cmd({ cmd: 'reroll' }); return; }
}
function renderShopW() {
  $('spurse').textContent = state.screen.purse;
  const kind = state.screen.kind; $('soffh').textContent = kind === 'research' ? '연구: 룬 하나를 고르세요' : kind === 'prep' ? '준비' : '룬 · 젬';
  $('swt').textContent = kind === 'wave' ? `웨이브 ${state.screen.wave} 막아냄` : `${state.screen.day}일째 낮 · ${kind === 'research' ? '연구' : '준비'}`; $('snext').textContent = kind === 'wave' ? '다음 웨이브' : '밤을 맞는다';
  const offs = state.screen.offers; $('soffR').innerHTML = offs.length ? offs.map((o, i) => offerHtml(o, i)).join('') : '<p class="sinfo">판을 고친 뒤 밤을 맞으세요</p>';
  if (selP && !state.board.pieces.some((q) => q.uid === selP)) selP = 0;
  renderBoard();
}
$('shopw').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled || state.screen.name !== 'shop') return;
  if (b.dataset.o) { cmd({ cmd: 'offer', i: +b.dataset.o }); return; }
  if (b.id === 'snext') { if (state.board.hand) return; resetHud(); cmd({ cmd: 'shop_next' }); return; }
  boardClick(b); renderShopW();
});

/* ---------- 결과 화면(밤을 지켜냄): 유물 · 다음 밤 미리보기 · 활동 ---------- */
let relPick = null, relSel = -1;
function nightPreviewHtml(p) { return `<b>${p.day}일째 밤</b> · 웨이브 ${p.waves} · ${p.totals.map(([t, c]) => `${ENEMIES[t].name} ${c}`).join(' · ')}${p.boss ? ' · <span class="boss">우두머리</span>' : ''}${p.last ? ' · 마지막 밤' : ''}`; }
function renderDayEnd() {
  const S = state.screen, rel = S.relics; $('dpurse').textContent = S.purse; const full = rel.length >= RELIC_SLOTS, picked = S.relOffer.some((o) => o.taken);
  $('drel').innerHTML = S.relOffer.map((o, i) => { const Rl = RELICS[o.id]; if (o.taken) return '<div class="offer sold"></div>'; return `<button class="offer${relPick === i ? ' on' : ''}" data-r="${i}" ${picked ? 'disabled' : ''}><i class="ri" style="background-image:url(${RELIC_ICON[o.id]})"></i><b style="--c:${Rl.col}">${Rl.name}</b><span>${Rl.desc}</span><em>${relPick === i ? '바꿀 칸을 누르세요' : full ? '칸과 바꾸기' : '받기'}</em></button>`; }).join('');
  let sl = ''; for (let i = 0; i < RELIC_SLOTS; i++) { const id = rel[i]; sl += id ? `<button class="slot${i === relSel ? ' sel' : ''}" data-s="${i}" aria-label="${RELICS[id].name}"><i class="ri" style="background-image:url(${RELIC_ICON[id]})"></i><small>${i + 1}</small></button>` : `<div class="slot empty"><small>${i + 1}</small></div>`; }
  $('dslots').innerHTML = sl; const sel = relSel >= 0 && rel[relSel] ? RELICS[rel[relSel]] : null;
  $('dinfo').innerHTML = relPick != null ? '바꿀 유물 칸을 누르세요' : sel ? `<b style="color:${sel.col}">${sel.name}</b> ${sel.desc}` : '유물은 왼쪽 칸부터 차례로 계산돼요. 누르면 순서를 바꾸거나 팔 수 있어요';
  $('dleft').disabled = !(relSel > 0); $('dright').disabled = !(relSel >= 0 && relSel < rel.length - 1); $('dsell').disabled = !sel; $('dsell').textContent = sel ? `팔기 +${Math.floor(sel.price / 2)}` : '팔기';
  $('dnext').innerHTML = nightPreviewHtml(S.preview);
  $('dact').innerHTML = ACTIVITIES.map((a) => `<button data-a="${a.id}"><b>${sigil(a.id)}${a.name}</b><span>${a.desc}</span></button>`).join('');
}
$('dayend').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled || state.screen.name !== 'dayend') return; const rel = state.screen.relics;
  if (b.dataset.r) { const i = +b.dataset.r; if (rel.length < RELIC_SLOTS) cmd({ cmd: 'relic_take', i }); else relPick = relPick === i ? null : i; }
  else if (b.dataset.s) { const i = +b.dataset.s; if (relPick != null) { cmd({ cmd: 'relic_take', i: relPick, slot: i }); relPick = null; } else relSel = relSel === i ? -1 : i; }
  else if (b.id === 'dleft' || b.id === 'dright') { const i = relSel, j = i + (b.id === 'dleft' ? -1 : 1); cmd({ cmd: 'relic_swap', i, j }); relSel = j; }
  else if (b.id === 'dsell') { cmd({ cmd: 'relic_sell', i: relSel }); relSel = -1; }
  else if (b.dataset.a) { cmd({ cmd: 'activity', id: b.dataset.a }); return; }
  renderDayEnd();
});
// 훈련 카드(엔진이 계산한 단계 수치로 글을 만든다)
function upDesc(c) {
  const s = SPELLS[c.id], a = c.from, b = c.to;
  if (s.kind === 'fire') return `피해 ${Math.round(a.dmg)} → ${Math.round(b.dmg)}, 폭발 반지름 ${a.r.toFixed(1)} → ${b.r.toFixed(1)} m`;
  if (s.kind === 'zap') return `피해 ${Math.round(a.dmg)} → ${Math.round(b.dmg)}, 옮겨 가는 수 ${a.chain} → ${b.chain}`;
  if (s.kind === 'frost') return `피해 ${Math.round(a.dmg)} → ${Math.round(b.dmg)}, 느려지는 시간 ${a.slow} → ${b.slow}초`;
  return `부수는 반지름 ${a.breakR.toFixed(2)} → ${b.breakR.toFixed(2)} m`;
}
function cardView(c) {
  if (c.kind === 'spell') return { title: `${SPELLS[c.id].name} ${c.lv}단계`, desc: upDesc(c), col: SPELLS[c.id].col, icon: SPELLS[c.id].icon };
  if (c.kind === 'ally') return { title: `${ALLIES[c.id].name} ${c.lv}단계`, desc: `동료 체력과 공격 +${c.pct}%`, col: '#f2dcae', icon: ICON[c.id] || ICON.person };
  return { title: '마나 단련', desc: `최대 마나 +${c.v}`, col: '#7ab0ff', icon: ICON.drop };
}
function renderPick() { $('pickt').textContent = '무엇을 훈련할까요'; $('cards').innerHTML = state.screen.cards.map((c0, i) => { const c = cardView(c0); return `<button data-c="${i}" style="--c:${c.col}"><svg viewBox="0 0 24 24">${c.icon}</svg><b>${c.title}</b><span>${c.desc}</span></button>`; }).join(''); }
$('cards').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || state.screen.name !== 'pick') return; cmd({ cmd: 'train', i: +b.dataset.c }); });
const MSG = { weak_next: '다음 밤 무리 -30%', relic_plus: '다음 유물 후보 +1' };
function renderFound() {
  const id = state.screen.id, E = EQUIPS[id], msg = (state.screen.msg || []).map((m) => MSG[m] || m); $('fh').textContent = '새 장비를 얻었다';
  $('ftxt').innerHTML = `<b style="color:${E.col}">${sigil(id)}${E.name}</b> · ${SIDE_NAME[E.side]}에 붙는 회로 ${equipMini(id)}<br><small>${(E.special || []).map((s) => '★ ' + SPECIAL[s[2]].desc).join('<br>')}</small>${msg.length ? `<br><small>${msg.join(' · ')}</small>` : ''}`;
  $('fon').hidden = false;
}
$('fon').onclick = () => cmd({ cmd: 'found_wear' });
$('foff').onclick = () => cmd({ cmd: 'found_skip' });
function renderOver() {
  const S = state.screen, MS = MISSIONS(), M = MS[state.run ? state.run.mi : 0];
  $('overh').textContent = S.win ? `${M.name} 의뢰 완료` : S.wizAlive ? '마을 사람이 모두 쓰러졌다' : '마법사가 쓰러졌다';
  $('overtxt').innerHTML = `${S.day}/${S.days}일 · 쓰러뜨린 적 ${S.kills} · 얻은 금화 ${S.reward}${S.win ? ` (의뢰 보상 ${S.missionReward} 포함)` : ''}${S.eq ? `<br>우두머리가 남긴 장비: <b style="color:${EQUIPS[S.eq].col}">${sigil(S.eq)}${EQUIPS[S.eq].name}</b> (장착에서 낄 수 있어요)` : ''}`;
  $('again').textContent = S.hasNext ? '다음 의뢰' : '다시 도전';
}
$('again').onclick = () => cmd({ cmd: 'again' });
$('tomap').onclick = () => cmd({ cmd: 'to_map' });
$('buildhud').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b || !state.run) return; const k = b.dataset.k; if (k[0] === 'r') { const R_ = RELICS[k.slice(1)]; toast(`${R_.name}: ${R_.desc}`); } else if (k[0] === 'p') { const q = state.board.pieces.find((q) => 'p' + q.uid === k); if (q) toast(pcName(q)); } else if (k[0] === 's') { const id = state.board.slots[k.slice(1)]; if (id) toast(SPELLS[id].name + ' ' + pathText(id)); } });

return {
  renderShop, renderLoad, renderShopW, renderDayEnd, renderOver, renderPick, renderFound,
  renderBuildHud, pulse, castPulse, MSG,
  selectPiece(uid) { selP = uid; },
  resetBoard() { selP = 0; selS = null; },
  resetRelics() { relPick = null; relSel = -1; }
};
}
