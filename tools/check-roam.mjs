// 여정 데이터의 연결과 전장 좌표를 실제 월드 생성기로 확인한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Rand } from '../engine/0-base/rand.js';
import { createGrid, buildWorld, solidAt, WM } from '../engine/1-world/grid.js';

const load = key => JSON.parse(readFileSync(new URL('../data/'+key+'.json', import.meta.url)));
const {requests,roam:r}=load('requests'), world=load('world'), rules=load('rules').world;
const places=new Map(load('places').places.map(p=>[p.id,p]));
const actions=load('actions').actions, enemies=load('enemies').enemies, results=load('progress').results;
const ref=(obj,id,at)=>assert.ok(Object.hasOwn(obj,id),at+' → 없는 항목 '+id);
const pos=n=>Number.isInteger(n) && n>0;
const facts = new Set(), reachable = new Set(), fights = new Set(), sources = new Set();
for (const [id,p] of places) {
  ref(r.starts,id,'starts');
  ref(r.nodes,r.starts[id],id);
  reachable.add(r.starts[id]);
  facts.add('visit:'+id);
  if(p.kind==='village') assert.equal(r.raids.filter(x=>x.place===id).length,1,id);
}
for(const [id,scope] of Object.entries(r.outings)) {
  assert.ok(actions.some(a=>a.id===id),id);
  assert.ok(['*','village'].includes(scope)||places.has(scope),scope);
}
const goods=(entries,id)=> {
  for(const [k,n] of Object.entries(entries||{})) {
    ref(r.items,k,id); assert.ok(pos(n),id+' / '+k);
  }
};
for(const [id,i] of Object.entries(r.items)) {
  assert.ok(i.name,id);
  if (i.place) { assert.ok(places.has(i.place) && pos(i.price),id); sources.add(id); }
}
function battle(x,site) {
  const q=requests.find(a=>a.id===x.id);
  assert.ok(q && x.name && x.enemies?.length,site);
  const village = !!x.place;
  if(village) {
    assert.ok(q.goal==='guard' && q.place===x.place && places.get(x.place)?.kind==='village',site);
    assert.ok(pos(x.power) && pos(x.period) && Number.isInteger(x.offset) && x.offset>=0 && x.offset<x.period,site);
    facts.add('guard:'+x.place);
    assert.ok(Number.isInteger(x.reserve||0) && (x.reserve||0)>=0 && (x.reserve||0)<x.enemies.length,site);

  } else {
    assert.ok(pos(x.seed) && Number.isInteger(x.trees) && x.trees>=0 && x.entry.length===2 && x.scene,site);
    for (const u of x.ruins) {
      assert.ok([u.a0,u.a1,u.b0,u.b1].every(n=>Number.isInteger(n)&&n>=0&&n<WM) &&
        u.a0<=u.a1 && u.b0<=u.b1 && pos(u.height) && u.height<=255,site);
      ref(world.materials,u.mat,site);
    }
    facts.add('won:'+site);
    if(x.event) facts.add(x.event);
    for (const k of [x.win,x.retreat]) if(k && k!=='return') ref(r.nodes,k,site);
  }
  const layout=village?places.get(x.place).terrain:x, grid=createGrid(world.materials);
  buildWorld(grid,new Rand(layout?.seed??rules.seed),{...world,ruins:[...world.ruins,...(layout?.ruins||[])]},
    {...rules,trees:{...rules.trees,max:layout?.trees??rules.trees.max}},village);
  const occupied=[];
  function point(a,b,radius) {
    const msg=site+' / '+a+','+b;
    assert.ok(Number.isFinite(a)&&Number.isFinite(b),msg);
    for(const dx of [-radius,0,radius]) for(const dz of [-radius,0,radius]) {
      assert.ok(!solidAt(grid,a+dx,b+dz),msg+' 지형 충돌');
      if(!village) assert.ok(!x.ruins.some(u=>a+dx>=u.a0&&a+dx<u.a1+1&&b+dz>=u.b0&&b+dz<u.b1+1),msg);
    }
    assert.ok(occupied.every(([x,z,r])=>Math.hypot(x-a,z-b)>radius+r),msg+' 개체 충돌');
    occupied.push([a,b,radius]);
  }
  if(!village) point(...x.entry,load('rules').wizard.r);
  for(const e of x.enemies) {
    ref(enemies,e.kind,site);
    if(e.hp!=null) assert.ok(pos(e.hp),site);
    point(e.x,e.z,enemies[e.kind].r);
    facts.add('kill:'+e.kind);
  }
}
for(const x of r.raids) battle(x,x.place);
for(const [k,x] of Object.entries(r.encounters)) battle(x,k);
for(const [id,n] of Object.entries(r.nodes)) {
  assert.ok(n.scene && n.name && n.text && n.choices.length,id);
  assert.equal(new Set(n.choices.map(x=>x.id)).size,n.choices.length,id);
  assert.ok(n.choices.some(x=>x.next==='return' && !x.require && !x.place && !x.span),id+' 귀환 불가');
  for (const x of n.choices) {
    assert.ok(x.id && x.name && Number.isInteger(x.span) && x.span>=0,id);
    if(x.next && x.next!=='return') ref(r.nodes,x.next,id);
    if(x.offer) ref(r.jobs,x.offer,id);
    if(x.fight) { ref(r.encounters,x.fight,id); fights.add(x.fight); }
    if(x.place) assert.ok(places.has(x.place),id);
    if(x.cost!=null) assert.ok(pos(x.cost),id);
    if(x.event) facts.add(x.event);
    goods(x.need,id); goods(x.give,id);
    for(const k of Object.keys(x.give||{})) sources.add(k);
  }
}
// 이야기 규칙은 기록된 사실, 의뢰 완료, 세계 날짜만 읽는다. 모든 참조와 연결을 검사한다.
if (r.story) {
  const rules = r.story.rules, clusters = r.story.clusters;
  const ids = new Set(rules.map(x=>x.id));
  assert.equal(ids.size,rules.length,'중복 이야기 사건');
  for (const id of ids) facts.add('story:'+id);
  for (const [id,c] of Object.entries(clusters)) {
    assert.ok(c.name && c.intro && rules.some(x=>x.clusters.includes(id)),id);
    assert.ok(rules.some(x=>x.clusters.includes(id)&&x.clusters.length>1),id+' 고립된 클러스터');
  }
  for (const x of rules) {
    assert.ok(x.id && x.line && x.places.length && x.clusters.length,x.id);
    for (const id of x.clusters) ref(clusters,id,x.id);
    for (const k of [...x.places,...(x.open||[])]) assert.ok(places.has(k),x.id+' / '+k);
    for (const k of Object.keys(x.when)) assert.ok(['day','all','any','none','doneAny','after'].includes(k),x.id+' / '+k);
    if (x.when.after) assert.ok(ids.has(x.when.after.id) && pos(x.when.after.slots),x.id+' / 지연');
    if (x.when.day!=null) assert.ok(pos(x.when.day),x.id);
    for (const k of [...(x.when.all||[]),...(x.when.any||[]),...(x.when.none||[])]) assert.ok(facts.has(k),x.id+' / '+k);
    for (const k of x.when.doneAny||[]) ref(r.jobs,k,x.id);
  }
  // Positive + negative story dependencies must be acyclic, so same-slot evaluation is unambiguous.
  const visited=new Set(), stack=new Set();
  function visit(id) {
    assert.ok(!stack.has(id),'순환 이야기 사건 '+id);
    if(visited.has(id)) return;
    stack.add(id);
    const rule=rules.find(x=>x.id===id);
    for(const k of [...(rule.when.all||[]),...(rule.when.any||[]),...(rule.when.none||[])]) if(k.startsWith('story:')) visit(k.slice(6));
    if(rule.when.after) visit(rule.when.after.id);
    stack.delete(id);visited.add(id);
  }
  for (const id of ids) visit(id);
  for(const [id,n] of Object.entries(r.nodes)) for(const v of n.variants||[]) {
    assert.ok(v.text && facts.has(v.require) && (!v.unless || facts.has(v.unless)),id);
  }
  for(const q of r.raids) for(const m of q.storyModifiers||[]) {
    assert.ok(facts.has(m.require) && (!m.unless || facts.has(m.unless)) && Number.isInteger(m.delta),q.place);
  }
}
for(const id of reachable) {
  for(const x of r.nodes[id].choices) {
    const battle=r.encounters[x.fight];
    for(const k of [x.next,battle?.win,battle?.retreat]) if(k && k!=='return') reachable.add(k);
    for(const k of [x.require,x.unless]) if(k) assert.ok(facts.has(k),id+' / '+k);
  }
}
for(const k of Object.keys(r.nodes)) assert.ok(reachable.has(k),'고립된 장소 '+k);
for(const k of Object.keys(r.encounters)) assert.ok(fights.has(k),'고립된 전투 '+k);
for(const q of requests) if(!q.tutorial) ref(r.jobs,q.id,'jobs');
for(const [id,j] of Object.entries(r.jobs)) {
  assert.ok(j.name && j.desc && places.has(j.place) && places.has(j.turn||j.place) && pos(j.days) && pos(j.reward),id);
  assert.ok(j.event || j.any?.length || Object.keys(j.need||{}).length,id);
  if(j.result) ref(results,j.result,id);
  for(const k of [j.event,j.require,j.until,...(j.any||[])]) if(k) assert.ok(facts.has(k),id+' / '+k);
  goods(j.need,id);
  for(const k of Object.keys(j.need||{})) assert.ok(sources.has(k),id+' 획득처 없음 '+k);
}
console.log('여정 검사 통과 · 장소 '+reachable.size+' · 의뢰 '+Object.keys(r.jobs).length+' · 전투 '+fights.size+' · 야습 '+r.raids.length+' · 이야기 사건 '+(r.story?.rules.length||0));
