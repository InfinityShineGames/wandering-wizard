import { load } from '../../engine/0-land/load.js';
import { build } from '../../engine/3-run/build.js';
import { make as common } from '../../engine/2-mind/common.js';
import { make as memory } from '../../engine/2-mind/memory.js';
import { make as ways } from '../../engine/2-mind/way.js';
import { make as nature } from '../../engine/2-mind/nature.js';
const L=load('river'),C=common(L.known),M=memory(C),W=ways(C,M),T=nature(C,M,W),w=build(L,{});
const m=[...w.bench.minds.values()].map(h=>h.save()).find(m=>L.known.faces[m.me]?.name==='아셀');
const y=0.075;for(const [n,p] of [['놓으려는 점',[-6.5,y,9.5]],['놓인 데',[-6.57,0.12,9.43]]])for(const d of [0,0.5])console.log(n,'머리 높이',(p[1]-d+1.7).toFixed(2),'덮였나',T.lid(m,[p[0],p[1]-d,p[2]]));
