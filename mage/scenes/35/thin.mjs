import { load } from '../../engine/0-land/load.js';
const S=new Set();for(const n of ['brook','river','sky','hill']){const {known}=load(n);const C={};for(const o of known.first)C[o.kind]=(C[o.kind]??0)+1;for(const [k,K] of Object.entries(known.kinds))for(const p of K.parts??[])if(p.rod&&p.r<=.015)S.add(k+' '+n+' 지름'+(p.r*200).toFixed(1)+'cm 처음 '+(C[k]??0)+'개');}console.log([...S].join(' · '));
