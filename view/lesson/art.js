const cache={};
export function sprite(id){
 if(cache[id])return cache[id];
 const c=document.createElement('canvas');c.width=c.height=24;let g=c.getContext('2d'),dk='#100f21',g1='#875028',g2='#daa04a',g3='#ffe38b',w='#fffce1',b='#52dbff',l='#e0fbff',v='#bd88ff',r='#ff7746';
 function R(col,x,y,a=1,h=1){g.fillStyle=col;g.fillRect(x|0,y|0,a,h)}
 function L(col,x,y,X,Y,t=1){let n=Math.max(Math.abs(X-x),Math.abs(Y-y));for(let i=0;i<=n;i++)R(col,Math.round(x+(X-x)*i/n),Math.round(y+(Y-y)*i/n),t,t)}
 function P(col,...a){g.fillStyle=col;g.beginPath();for(let j=0;j<a.length;j+=2)g.lineTo(a[j],a[j+1]);g.closePath();for(let j=0;j<24;j++)for(let i=0;i<24;i++)if(g.isPointInPath(i+.5,j+.5))R(col,i,j)}
 function O(col,x,y,m,n=m){for(let j=-n;j<=n;j++)for(let i=-m;i<=m;i++)if((j*j/n/n+i*i/m/m)<=1.08)R(col,x+i,y+j)}
 function star(x,y,col){R(col,x-2,y,5,1);R(col,x,y-2,1,5);R(w,x,y)}
 function gem(x,y,col=b){P(dk,x,y-5,x+5,y,x,y+5,x-5,y);P(col,x,y-4,x+4,y,x,y+4,x-4,y);L(w,x-2,y,x,y-2);R(l,x,y)}
 switch(id){
 case 'hit':case 'target':for(let j=9;j>0;j-=2)O(j%4===1?id=='hit'?g2:'#cd4733':id=='hit'?'#473124':w,11,12,j);if(id=='hit'){R(g3,11,1,1,23);R(g3,0,12,23);O(w,11,12,2)}else L(g1,11,12,21,2,2);break;
 case 'hat':P('#8060cd',2,17,6,14,14,2,21,6,15,6,17,14,23,18,20,20,4,20);R(g2,6,14,12,2);R('#be95ff',4,17,17);gem(13,14,g3);break;
 case 'crystal':P('#2155bb',12,0,21,9,18,18,12,24,4,15,3,9);P('#2cadff',12,0,12,24,4,15,3,9);P('#64f5ff',3,9,12,0,21,9,12,14);P('#0a80ed',12,14,21,9,18,17,12,24);P('#b1ffff',3,9,12,0,9,8,12,14);P('#3793fa',12,0,21,9,15,9);P('#66feff',9,8,12,14,12,24);P(w,9,8,12,3,15,8,12,13);break;
 default:P(g2,12,0,16,8,23,12,16,16,12,24,8,16,1,12,8,8);P(g3,12,2,14,10,21,12,14,14,12,22,10,14,3,12,10,10);gem(12,12,b)
 }
 return cache[id]=c;
}
