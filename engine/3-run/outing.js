// 자유 일정. 의뢰나 전투 판을 만들지 않고 같은 일 데이터·현장·효과를 쓴다.
import { emit } from '../0-base/events.js';
import { resolveField } from './field.js';
import { actionEffects } from './requestday.js';
import { applyEffects } from './quest.js';
import { spendBudget, trustOf } from './villages.js';
import { passTime } from './world.js';
import { emitRoam } from './roam.js';

export function outing(G, cmd) {
  const s = G.meta.prog, r = s.roam;
  if (!s.tut || !r || G.run || G.saved || s.req.active || r.node || r.battle || r.threat) return;
  const p = G.C.PROG, at = s.at, v = s.villages[at], id = cmd.id;
  if (typeof id !== 'string') return;
  const a = p.ACTIONS[id], where = G.data.requests.roam.outings[id];
  if (!a || ![at,p.PLACES[at].kind,'*'].includes(where) || (!v && a.slots !== 'wiz')) return;
  const reject = why => emit(G.E,'notice',{id:'cant_assign',why});
  if (!a.cond({fame:s.rep.fame, infamy:s.rep.infamy, trust:trustOf(s.villages,at)})) return reject('cond');
  if (G.meta.gold < a.cost.gold) return reject('gold');
  if ((v?.budget ?? 0) < a.cost.budget) return reject('budget');
  const bonuses = resolveField(G,cmd,[id]);
  if (!bonuses) { emit(G.E,'notice',{id:'invalid_site'}); return; }
  if (v) spendBudget(s.villages,at,a.cost.budget);
  G.meta.gold -= a.cost.gold;
  const effects = [];
  actionEffects(s,at,a,effects);
  applyEffects(G,bonuses,effects);
  emitRoam(G,'action:'+id,1);
  passTime(G,a.span);
}
