import {homedir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual} from 'node:util'
const engine=pathToFileURL(homedir()+'/wandering-wizard/mage/engine/').href
const {world,man,rest}=await import(engine+'test/kit.js')
const {more}=await import(engine+'test/tools.js')
const {load}=await import(engine+'0-land/load.js')
// Same fixture as mage/engine/test/break.test.js, including floor offset.
const L = load('river'),
  slab = { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.8, 0.15, 0.8] }] };
// 강가의 물건들을 시험 땅에 들인다
const bring = (kinds, x = {}) => ({ ...more, kinds: { ...more.kinds, 판돌: slab, ...Object.fromEntries(kinds.map((k) => [k, L.known.kinds[k]])), ...x }, mats: { ...more.mats, ...L.truth.mats }, truth: { ...more.truth, ...Object.fromEntries(kinds.map((k) => [k, L.truth.kinds[k]])) } });
const all = (w, kind) => w.T.all().filter((o) => o.kind === kind),
  broke = (w, kind) => all(w, kind).some((o) => o.marks?.broken);
const fall = (w, kind, p) => {
  const o = all(w, kind)[0],
    t = w.own.time.read.now();
  w.bench.sub.submit([['things.move', o.k, o.n, o.at, { way: [p], from: t, v: 0, end: t + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]]);
};
const dropped = (kind, h, on) => {
  const w = world([man(1, [-3, 0, 0])], [...(on ? [{ kind: '판돌', at: { p: [0, 0, 0] } }] : []), { kind, at: { p: [2, 0, 0] } }], { 1: [[rest(99)]] }, { more: bring([kind]) });
  fall(w, kind, [0, h + (on ? 0.3 : 0), 0]);
  return w
}
export function runDrop({kind,cm,stone}){
  if(!['솥','그릇','요강','재 단지'].includes(kind)||!Number.isInteger(cm)||cm<5||cm>300||typeof stone!=='boolean')throw Error('입력 범위 오류')
  const make=()=>dropped(kind,cm/100,stone)
  const base=make(), observed=make()
  const start={t:0,y:cm/100,broken:false,pieces:1,points:[[0,cm/100]]}
  function frame(w,t){
    const points=all(w,kind).map(o=>w.T.at(o.k,w.own.time.read.now())?.p).filter(Boolean)
      .map(([x,y])=>[x,y-(stone?0.3:0)])
    return {t,y:points[0]?.[1]??null,broken:broke(w,kind),pieces:all(w,kind).length,points}
  }
  base.run(4)
  const samples=[]
  for(let t=1;t<=4;t++){observed.run(1); samples.push(frame(observed,t))}
  const same=isDeepStrictEqual(base.save(),observed.save())
  return {kind,cm,stone,frames:[start,...(same?samples.slice(0,3):[]),frame(base,4)]}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  process.stdout.write(JSON.stringify(runDrop(JSON.parse(process.argv[2]))))
}
