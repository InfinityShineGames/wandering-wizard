// 전투와 같은 칸을 쓴다. 명령 전체를 검사한 뒤에만 일정·건설·주민 위치를 바꾼다.
import { G as N, cx, cz, blocked, setCol } from '../1-world/grid.js';
import { nowOf } from './worldclock.js';

const inside = k => Number.isInteger(k) && k >= 0 && k < N*N;
const near = (k, x, z) => Math.abs(cx(k)-x) < 1 && Math.abs(cz(k)-z) < 1;
function footprint(g, line, k, vertical, reserved) {
  if (!inside(k)) return null;
  const cells = [];
  for (let i = 0; i < line.length; i++) {
    const t = k + (i - Math.floor(line.length/2)) * (vertical ? N : 1);
    if (!inside(t) || (!vertical && Math.floor(t/N) !== Math.floor(k/N)) ||
        blocked(g.grid,t) || reserved.has(t) || g.A.list.some(a => !a.dead && near(t,a.x,a.z))) return null;
    cells.push(t);
  }
  return cells;
}
function autoSite(g, line, reserved) {
  const mid = N/2;
  for (let d = 0; d < mid; d++) for (const sign of [-1,1]) {
    const i = mid+sign*d;
    for (const [k, vertical] of [[mid+i*N,false],[i+mid*N,true]]) {
      const cells = footprint(g,line,k,vertical,reserved);
      if (cells) return cells;
    }
  }
  return null;
}
export function fieldWork(g, cmd) {
  const s = g.meta.prog, cell = s.plan.cells[nowOf(g.C,s.clock)];
  const jobs = [...new Set([cell?.wiz,cell?.town].filter(x => x?.first).map(x => x.id))];
  return resolveField(g,cmd,jobs);
}
/** 일정과 자유 행동이 같은 현장 입력을 검증한다. */
export function resolveField(g, cmd, jobs) {
  const s = g.meta.prog;
  if (cmd.at != null && cmd.at !== nowOf(g.C,s.clock)) return null;
  const sites = new Map(), bonuses = [];
  for (const [i,id] of jobs.entries()) {
    const f = g.C.PROG.ACTIONS[id].field, input = cmd.work?.[i];
    if (f?.line) {
      if (g.world.kind !== 'village') return null;
      const cells = input?.k !== undefined ? footprint(g,f.line,input.k,input.vertical === true,sites) : autoSite(g,f.line,sites);
      if (!cells) return null;
      for (const k of cells) sites.set(k,[k,f.line.mat,f.line.height]);
    }
    if (f?.order && Array.isArray(input?.hits) && input.hits.length === f.order.length && f.order.every((n,i) => n === input.hits[i])) bonuses.push(f.bonus);
  }
  const v = s.villages[s.at];
  for (const [k,mat,h] of sites.values()) {
    setCol(g.grid,k,mat,h,true);
    (v.built ??= []).push([k,mat,h]);
  }
  return bonuses;
}

export function rebuildSites(g) {
  const s = g.meta.prog;
  for (const [k,mat,h] of s.villages[s.at]?.built || []) {
    if (inside(k) && !blocked(g.grid,k) && g.grid.mats[mat]) setCol(g.grid,k,mat,h,false);
  }
}

// 같은 주민을 두 번 옮기거나, 살아 있는 다른 개체나 지형을 덮지 않는다.
export function deploy(g, moves, orders = []) {
  if (!Array.isArray(moves)) return false;
  if (!Array.isArray(orders)) return false;
  const directives = new Map();
  for (const item of orders) {
    const a = g.A.list.find(e => e.id === item?.id);
    if (!a || a.dead || a.kind !== g.C.TOWNSFOLK || directives.has(a) || !g.C.PROG.ORDERS.has(item.order)) return false;
    directives.set(a,item.order);
  }
  const pending = new Map();
  for (const move of moves) {
    const k = move?.k, a = g.A.list.find(e => e.id === move?.id);
    if (!inside(k) || !a || a.dead || a.kind !== g.C.TOWNSFOLK || pending.has(a)) return false;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const t = k+i+j*N;
      if (!inside(t) || t%N !== k%N+i || blocked(g.grid,t)) return false;
    }
    if (g.A.list.some(e => e !== a && !e.dead && near(k,e.x,e.z)) ||
        [...pending.values()].some(t => near(k,cx(t),cz(t)))) return false;
    pending.set(a,k);
  }
  for (const [a,order] of directives) a.directive = order;
  for (const [a,k] of pending) { a.x = cx(k); a.z = cz(k); }
  return true;
}
