// 자유 여정. 시간과 장소는 기존 세계 시계에만 있고 의뢰 수첩은 사실과 물품을 읽는다.
import { claimFor } from './journey.js';
import { addGold } from './meta.js';
import { newWorld } from './night.js';
import { isOpen } from './places.js';
import { refresh } from './progress.js';
import { repResult } from './reputation.js';
import { addTrust } from './villages.js';
import { passTime } from './world.js';
import { advanceStory } from './story.js';
import { beginEncounter } from './encounter.js';

const has = (R, need) => Object.entries(need || {}).every(([id,n]) => (R.bag[id] || 0) >= n);
function transfer(R, goods, delta) {
  for (const [id,n] of Object.entries(goods || {})) R.bag[id] = (R.bag[id] || 0) + n * delta;
}
function log(R, line) {
  R.history ??= [];
  R.history.push(line);
  if (R.history.length > 12) R.history.shift();
}
export function emitRoam(G, event, n = 1) {
  const R = G.meta.prog.roam;
  if (!R || !event || !n) return;
  R.facts ??= {};
  R.facts[event] = (R.facts[event] || 0) + n;
}
function consequence(G, job, result) {
  const S = G.meta.prog;
  repResult(G.C, S.rep, result);
  if (S.villages[job.place]) addTrust(S.villages, job.place, G.C.PROG.RESULTS[result].trust);
  refresh(G.C, S);
}
export function updateRoam(G) {
  const S = G.meta.prog, R = S.roam;
  if (!R) return;
  for (const k of ['jobs','done','bag','facts','wounds']) R[k] ??= {};
  R.history ??= [];
  const jobs = G.data.requests.roam.jobs;
  for (const id of Object.keys(R.jobs).sort()) {
    if (R.jobs[id].deadline >= S.clock.day) continue;
    if (jobs[id]) {
      consequence(G, jobs[id], 'failed');
      log(R, jobs[id].name + ' · 기한 만료');
    }
    delete R.jobs[id];
  }
}
const events = job => [...(job.any || []), ...(job.event ? [job.event] : [])];
function take(G, id, offered = false) {
  const S = G.meta.prog, R = S.roam, D = G.data.requests.roam, job = D.jobs[id];
  if (!Object.hasOwn(D.jobs,id) || R.jobs[id] || (job.require && !R.facts[job.require])) return;
  const old = G.C.PROG.REQUESTS[id], repeated = R.done[id] || S.req.done[id];
  if (repeated && (!job.repeat || (job.until && R.facts[job.until]))) return;
  if (!offered && (S.at !== job.place || (old && !job.localAccess && !S.req.incoming.some(x => x.id === id)))) return;
  const entry = {deadline:S.clock.day + job.days - 1};
  if (repeated) entry.base = Object.fromEntries(events(job).map(k => [k,R.facts[k] || 0]));
  R.jobs[id] = entry;
  log(R, job.name + ' · 수락');
}
function settle(G, id, drop) {
  const S = G.meta.prog, R = S.roam, D = G.data.requests.roam, job = D.jobs[id], entry = R.jobs[id];
  if (!Object.hasOwn(R.jobs,id) || !job) return;
  if (drop) {
    delete R.jobs[id];
    consequence(G,job,'abandoned');
    log(R, job.name + ' · 포기');
    return;
  }
  if (entry.deadline < S.clock.day || (job.turn || job.place) !== S.at || !has(R,job.need)) return;
  const ok = k => (R.facts[k] || 0) - (entry.base?.[k] || 0) >= (job.count || 1);
  if ((job.event && !ok(job.event)) || (job.any && !job.any.some(ok))) return;
  transfer(R,job.need,-1);
  delete R.jobs[id];
  R.done[id] = (R.done[id] || 0) + 1;
  const old = G.C.PROG.REQUESTS[id], result = job.result || old?.ends[0].result || 'done';
  if (old) {
    S.req.done[id] = (S.req.done[id] || 0) + 1;
    S.req.incoming = S.req.incoming.filter(q => q.id !== id);
    claimFor(G,id,result);
  }
  consequence(G,job,result);
  addGold(G.meta,job.reward);
  log(R, job.name + ' · 완료 +' + job.reward + '골드');
}
function enter(R, node) {
  if (node === 'return') delete R.node;
  else if (node) R.node = node;
}
function choose(G,id) {
  const S = G.meta.prog, R = S.roam, D = G.data.requests.roam;
  const choice = D.nodes[R.node]?.choices.find(x => x.id === id);
  const mark = 'choice:' + R.node + ':' + id;
  if (!choice || (choice.require && !R.facts[choice.require]) || (choice.unless && R.facts[choice.unless]) ||
    (choice.once && R.facts[mark]) || (choice.place && !isOpen(S.places,choice.place)) ||
    !has(R,choice.need) || G.meta.gold < (choice.cost || 0)) return;
  const key = choice.fight;
  if (key && (R.facts['won:'+key] || !D.encounters[key])) return;
  G.meta.gold -= choice.cost || 0;
  transfer(R,choice.need,-1);
  transfer(R,choice.give,1);
  emitRoam(G,mark);
  emitRoam(G,choice.event);
  if (choice.infamy) { S.rep.infamy += choice.infamy; refresh(G.C,S); }
  log(R,choice.name);
  if (choice.offer) take(G,choice.offer,true);
  if (choice.span) passTime(G,choice.span);
  if (choice.place && choice.place !== S.at) {
    S.at = choice.place;
    emitRoam(G,'visit:'+S.at);
    if (G.world.kind === 'village') newWorld(G,'village',true);
  }
  if (key) {
    const spec = { ...D.encounters[key], key, ambush:!!choice.ambush };
    if (R.wounds[key]) spec.enemies = R.wounds[key];
    beginEncounter(G,spec);
  } else enter(R,choice.next);
}
export function roam(G,c) {
  const S = G.meta.prog, R = S.roam, D = G.data.requests.roam;
  if (!S.tut || !R || G.run || G.saved || R.battle) return;
  const id = typeof c.id === 'string' ? c.id : '';
  if (R.node) {
    if (c.op === 'choice') choose(G,id);
    else if (c.op === 'return') delete R.node;
    return;
  }
  switch (c.op) {
    case 'take': take(G,id); break;
    case 'drop': case 'turn': settle(G,id,c.op === 'drop'); break;
    case 'explore': enter(R,D.starts[S.at]); break;
    case 'buy': {
      const item = D.items[id];
      if (item?.place !== S.at || item.price == null || item.price > G.meta.gold) return;
      G.meta.gold -= item.price;
      transfer(R,{[id]:1},1);
      log(R,item.name + ' · 구매');
      break;
    }
    case 'defend':
      if (!R.threat) return;
      beginEncounter(G,{...R.threat,defense:true});
      break;
  }
}
export function encounterEnd(G, result, survivors) {
  const S = G.meta.prog, R = S.roam, spec = R.battle;
  delete R.battle;
  const win = result === 'win', loss = result === 'loss';
  log(R,spec.name + (win ? ' · 승리' : loss ? ' · 패배' : ' · 후퇴'));
  for (const enemy of spec.enemies) emitRoam(G,'kill:'+enemy.kind);
  for (const enemy of survivors) emitRoam(G,'kill:'+enemy.kind,-1);
  if (spec.defense) {
    if (win) emitRoam(G,'guard:'+S.at);
    if (win || loss) delete R.threat;
    else R.threat.enemies = survivors;
    advanceStory(G);
    return;
  }
  if (win) {
    delete R.wounds[spec.key];
    emitRoam(G,'won:'+spec.key);
    emitRoam(G,spec.event);
  } else R.wounds[spec.key] = survivors;
  enter(R,win ? spec.win : loss ? 'return' : spec.retreat);
  advanceStory(G);
}
