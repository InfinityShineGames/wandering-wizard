import { load } from '../../engine/0-land/load.js';
for(const n of ['brook','river','sky','hill']){const {truth,known}=load(n);console.log(n,Object.entries(truth.mats).filter(([k,m])=>m.soft).map(([k,m])=>k+':'+m.hard).join(' '), Object.entries(known.kinds).filter(([k,K])=>truth.mats[K.mat]?.soft).length);}
