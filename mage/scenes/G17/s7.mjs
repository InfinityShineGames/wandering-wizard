// 저장해 이은 세계가 어디서 갈리나. 두 시간 반째부터 2분마다 비교한다(brook). node scenes/G17/s7.mjs
const r='../..';const {load}=await import(r+'/engine/0-land/load.js');const {build}=await import(r+'/engine/3-run/build.js');
const land=load('brook'),S=w=>JSON.parse(JSON.stringify(w.save()));
const d=(x,y,p,o)=>{if(o.length>12||x===y)return;if(x&&y&&typeof x=='object'&&typeof y=='object'){for(const k of new Set([...Object.keys(x),...Object.keys(y)]))d(x[k],y[k],p+'.'+k,o);}else o.push((p.match(/things\.(\d+)\./)?S(a).own.things[p.match(/things\.(\d+)\./)[1]].kind:"")+p+' '+JSON.stringify(x)?.slice(0,120)+' | '+JSON.stringify(y)?.slice(0,120));};
const a=build(land,{strict:true});a.run(9000);
for(let i=1;i<3;i++){const b=build(land,{strict:true,saved:S(a)});const N=3600+137*i;for(let t=0;t<N;t+=120){const n=Math.min(120,N-t);a.run(n);b.run(n);const o=[];d(S(a),S(b),'',o);if(o.length){console.log('다름',i,t+n,'\n'+o.join('\n'));process.exit();}}console.log('같음',i);}
