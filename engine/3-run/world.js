// 자유 여정의 시간 경계. 마을 밖에 있는 동안에도 밤과 의뢰 기한을 한 칸씩 처리한다.
import { passSlots } from './progress.js';
import { aloneFight } from './alone.js';
import { isOpen, travelSlots } from './places.js';
import { emitRoam, roam, updateRoam } from './roam.js';
import { advanceStory } from './story.js';
import { hurtVillage } from './villages.js';

export function busy(s) {
  const r = s.roam;
  return !!(r?.node || r?.battle || r?.threat);
}
function budget(G) {
  const s = G.meta.prog, r = s.roam;
  if (r.budgetDay === s.clock.day) return;
  for (const v of Object.values(s.villages)) v.budget = Math.floor(G.C.PROG.budget(v.trust));
  r.budgetDay = s.clock.day;
}
function nextRaid(s, raid, day) {
  const f = s.roam.facts, id = raid.place;
  if (!isOpen(s.places,id) || f['boss:'+id]) return null;
  const delay = f['delay:'+id] || 0;
  const due = day + ((raid.offset + delay - day) % raid.period + raid.period) % raid.period;
  const mods = (raid.storyModifiers || []).filter(m => f[m.require] && (!m.unless || !f[m.unless]));
  const base = raid.enemies.length - (raid.reserve || 0);
  const count = Math.max(1,Math.min(raid.enemies.length,base - (f['ambush:'+id] || 0) + mods.reduce((n,m)=>n+(m.delta||0),0)));
  return {day:due, count, name:raid.name};
}
export function forecast(G) {
  const s = G.meta.prog;
  if (!s.roam || s.roam.threat) return null;
  const raid = G.data.requests.roam.raids.find(q=>q.place===s.at);
  return raid ? nextRaid(s,raid,s.clock.day + Number(s.clock.slot===G.C.PROG.SLOTS.length-1)) : null;
}
function delegate(G, threat) {
  const s = G.meta.prog, r = s.roam, v = s.villages[threat.place];
  const net = k => Math.max(0,(v.grown[k] || 0) - (v.damage[k] || 0));
  const {lost,broken} = aloneFight(G.C,{wall:net('wall'),folk:net('folk'),watch:net('watch')},threat.power,1);
  const people = Math.min(lost,Math.max(0,G.C.PROG.FOLK + (v.grown.folk||0) - (v.damage.folk||0)-1));
  const walls = Math.min(broken,net('wall'));
  if (people) hurtVillage(s.villages,threat.place,'folk',people);
  if (walls) hurtVillage(s.villages,threat.place,'wall',walls);
  r.history.push(threat.name+' · 주민 방어 · 주민 피해 '+people+'명 · 목책 피해 '+walls);
  if (r.history.length>12) r.history.shift();
}
export function passTime(G,n,away=false) {
  const s = G.meta.prog, r = s.roam;
  if (!r) return passSlots(G.C,s,n);
  for(let i=0;i<n;i++) {
    passSlots(G.C,s,1);
    budget(G); updateRoam(G); advanceStory(G);
    if (s.clock.slot !== G.C.PROG.SLOTS.length-1) continue;
    for (const q of G.data.requests.roam.raids) {
      const next = nextRaid(s,q,s.clock.day);
      if (next?.day !== s.clock.day) continue;
      const threat = {...q, defense:true, enemies:q.enemies.slice(0,next.count), power:q.power*next.count/(q.enemies.length-(q.reserve||0))};
      if (!away && !r.node && !r.battle && q.place===s.at) r.threat = threat;
      else delegate(G,threat);
    }
  }
}
export function travelFree(G,to) {
  const s=G.meta.prog;
  if (busy(s) || s.at===to || !G.C.PROG.PLACES[to] || !isOpen(s.places,to)) return -1;
  const n=travelSlots(G.C,s.at,to);
  passTime(G,n,true);
  s.at=to;
  emitRoam(G,'visit:'+to);
  advanceStory(G);
  return n;
}
export function journeyCommand(G,c) {
  const s=G.meta.prog;
  if (!s.tut || G.run || G.saved || s.req.active || !G.data.requests.roam) return;
  if (!s.roam) {
    s.roam={};
    updateRoam(G); budget(G);
  }
  advanceStory(G);
  const r=s.roam;
  if (r.battle) return;
  if (r.threat && c.op==='delegate') { delegate(G,r.threat); delete r.threat; }
  else if (!busy(s) && c.op==='wait') passTime(G,1);
  else if (!r.threat || c.op==='defend') roam(G,c);
  advanceStory(G);
}
