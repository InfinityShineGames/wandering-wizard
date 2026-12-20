// 판을 한 번에 검증한 다음에만 판 밖 저장과 진행 중 전투 양쪽을 바꾼다.
import { solve, routeOf, validBoard } from '../../shared/weave.js';
import { SIDE_KEYS, buildBoard, handToBag } from '../2-rules/board.js';
import { syncBoard } from '../2-rules/spells.js';
import { rack } from '../../shared/rack.js';

export function applyWeave(G, {weave, gear, order}) {
  if (G.run ? !['plan','shop'].includes(G.run.phase) : G.saved) return;
  const m=G.meta, C=G.C;
  if (!Array.isArray(order) || !order.length || order.length>C.RULES.load.max_spells ||
      order.some(id=>typeof id!=='string') || new Set(order).size!==order.length || !gear ||
      Object.keys(gear).length!==4 || !weave?.routes || Array.isArray(weave.routes)) return;
  for (const s of SIDE_KEYS) {
    const id=gear[s];
    if(id!==null && (!m.equip.includes(id) || C.EQUIPS[id]?.side!==s))return;
  }
  const {open,parts}=rack(G.data.spells.kit,gear,m,G.board);
  if (!validBoard(weave.board,open) || [...weave.board].some(k=>k!=='.'&&!parts.includes(k))) return;
  const routes={};
  for (const [id,path] of Object.entries(weave.routes)) {
    const def=C.SPELLS[id], shot=solve(routeOf(weave,id), C.NODES);
    if (!def?.circuit || !shot || shot.hot !== def.hot) return;
    routes[id]={sources:path.sources,links:{...path.links}};
  }
  if (!Object.keys(routes).length || order.some(id=>!Object.hasOwn(C.SPELLS,id) ||
      (C.SPELLS[id].circuit ? !routes[id] : C.SPELLS[id].unlock && !m.unl[id]))) return;
  const slots=Object.fromEntries(SIDE_KEYS.map((s,i)=>[s,order[i]??null]));
  m.weave={board:weave.board,routes};
  m.load.spells=slots;
  m.load.equip={...gear};
  for (const id of Object.keys(routes)) m.unl[id]=m.books[id]=true;
  if(G.board){
    const B=G.board;
    handToBag(B);
    const levels=Object.fromEntries(order.map(id=>[id,B.levels[id]||1+(m.mastery[id]||0)]));
    Object.assign(B,{weave:m.weave,equip:{...gear},slots:Object.fromEntries(Object.entries(slots).filter(([,id])=>id)),order:[...order],levels});
    buildBoard(C,B,G.run.open); syncBoard(G); G.dirty.board=true;
  }
  G.saveDirty=G.dirty.meta=true;
}
