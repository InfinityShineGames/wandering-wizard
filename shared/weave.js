// 한 번의 시전. 경로마다 가장 좁은 룬이 한 박에 보낼 수 있는 양만 꺼낸다.
// 제일 긴 경로에 맞춰 짧은 경로의 첫 출발을 늦춘다. 합류 지점은 발현이다.
import { catalog, ids, neighbors, slot, compile, machine } from './substrate.js';
import { D, run, packet, advance, propagate } from './physics.js';

export function prepare(c, nodes=catalog) {
  if (!c || !/^[a-l.]{12}$/.test(c.board) || typeof c.sources!=='string' ||
      !/^[a-l]+$/.test(c.sources) || !c.links || typeof c.links!=='object') return null;
  const hw = machine(c.board);
  for (const u of Object.keys(hw)) hw[u] = nodes[slot(c.board[slot(u)])];
  const used = new Set(), lines = [];
  for (const start of [...c.sources].sort()) {
    let u = start, charge = hw[u]?.charge, delay = 0;
    if (!charge) return null;
    while (u !== '*') {
      const v = c.links[u], n = hw[u];
      if (!n || used.has(u) || typeof v!=='string' || v.length!==1 || !neighbors[u].includes(v)) return null;
      used.add(u); delay += n.delay; charge = Math.min(charge, n.rate); u = v;
    }
    lines.push({start, charge, delay});
  }
  if (used.size !== Object.keys(c.links).length) return null;
  const time = Math.max(...lines.map(r=>r.delay));
  if (time >= 64) return null;
  for (const r of lines) hw[r.start] = {...hw[r.start], charge:r.charge, delay:hw[r.start].delay+time-r.delay};
  return { graph:compile(hw,c), time, cost:Math.ceil(lines.reduce((s,r)=>s+r.charge,0)/8) };
}

const quant = x=>Math.round(x*1e8)/1e8;
export function atDistance(p, distance) {
  const q={...p};
  for(let t=1;t*q.v<distance && t<=64;t++) advance(q,{bath:0});
  const hot=q.burn>0;
  return {hot, dmg: Math.round(100*q.v*q.v + (hot?q.h:0)), r:hot?quant(q.r):0, heat:quant(q.h)};
}
export function solve(c,nodes=catalog) {
  const prep=prepare(c,nodes);
  if (!prep) return null;
  const {graph,time,cost}=prep;
  const q=packet(propagate(graph)[time].p,time,1);
  if (q.v<=.1 || q.v*(65-time)<D) return null;
  const p={v:quant(q.v), h:quant(q.h), k:quant(q.k), r:1, fuel:quant(q.fuel), burn:0,lit:false};
  return {p,time,cost,...atDistance(p,D)};
}
export function preview(c,nodes=catalog) {
  const prep=prepare(c,nodes);
  return run(prep?.graph||{nodes:[],edges:[]},{incoming:false});
}
export function routeOf(weave, id, fallback) {
  if (!weave) return fallback;
  const path=weave.routes[id];
  return path && {...path,board:weave.board};
}
export function validBoard(board, open) {
  if (typeof board!=='string'||board.length!==ids.length) return false;
  const parts=[...board].filter(v=>v!=='.');
  return new Set(parts).size===parts.length && [...board].every((v,i)=>v==='.'||(ids.includes(v)&&open.includes(ids[i])));
}
