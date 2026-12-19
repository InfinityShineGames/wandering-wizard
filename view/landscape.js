// 장소별로 수첩에 그리는 삽화와 전투 바닥의 색을 함께 선택한다.
// 높이와 충돌은 엔진이 보낸 전장 격자만 사용한다.
const palettes = {
  forest: ['#326064','#ffd783','#729974','#36695b','#183b3d','#102833',131,29,29],
  den:    ['#161b39','#dd9976','#825e63','#523f59','#2b233b','#13152b',263,14,29],
  meadow: ['#77c5bc','#ffea9f','#9dbd72','#50875e','#21483d','#102e2a',84,42,39],
  road:   ['#9e6a72','#ffdc88','#c48b5f','#805764','#463951','#22253c',39,27,38],
  river:  ['#5a9db4','#ffe9bc','#60a79d','#3b7f80','#1a5059','#123340',168,27,32],
  village:['#569e9e','#ffde8f','#a9b967','#627c51','#264e45','#14333b',89,31,32],
  market: ['#945775','#ffd195','#b36350','#654456','#322f49','#1e2436',31,31,36],
  tower:  ['#29356b','#dbb8e4','#7e73a2','#584b82','#2c3159','#141d39',232,21,36],
  ruins:  ['#35425e','#edb79c','#8f7870','#5b545f','#333944','#181e2d',27,11,33],
  frost:  ['#7097bb','#f2fbfa','#bdd4e0','#7295af','#35506a','#192f49',202,29,57],
  marsh:  ['#3d6864','#d0d787','#7c9261','#495f4e','#254149','#102935',103,20,26]
};
const series = (n,fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
export function landscape(scene) {
  const [sky,light,hill,pine,edge,night] = palettes[scene] || palettes.forest;
  const water = scene==='river'||scene==='marsh';
  const buildings = ['market','village','tower'].includes(scene);
  const ruin = scene==='ruins';
  const cave = scene==='den';
  const tree = (x,y,s,c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M-1 0v-9h-9l6-10h-4l5-8h-3l6-15 6 15h-3l5 8h-4l6 10H1v9Z"/><path fill="#fff" opacity=".08" d="M0-42l6 15h-3l5 8h-4l6 10H0Z"/></g>`;
  const tower = (x,y,h) => `<g transform="translate(${x} ${y})">
    <path fill="${edge}" d="M-8 0V-${h}H8V0Z"/><path fill="${night}" d="M-12 -${h}L0 -${h+22}L12 -${h}Z"/>
    <path stroke="${light}" stroke-width="2" d="M-3 -${h-4}v5m6-5v5M0-5v-9"/></g>`;
  return `<svg aria-hidden="true" viewBox="0 0 360 128" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="r-sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".76" stop-color="${light}"/></linearGradient></defs>
    <path fill="url(#r-sky)" d="M0 0h360v128H0z"/>
    <circle fill="${light}" opacity=".2" cx="208" cy="47" r="40"/><circle fill="${light}" opacity=".34" cx="208" cy="47" r="30"/>
    <circle fill="#fff5c6" cx="208" cy="47" r="19"/>
    <path opacity=".24" fill="#fff9cf" d="M8 44h109l-26-4-7-6-23 1-11 5zM204 48h116l-24-5-11-3-19 5z"/>
    <path fill="${hill}" d="M0 82l77-41 20 7 12-3 17 10 16-4 44 15 75-36 99 34v64H0z"/>
    <path fill="${pine}" d="M0 40l48 20 36-2 44 16 73 8 91-24 68-8v78H0z"/>
    ${series(42,i=>tree(i*9,69+16*Math.sin(i/14),.15+(i*7%11)*.022,pine))}
    ${buildings ? [21,13,scene==='tower'?47:24,16,12].map((h,i)=>tower(203+i*16,84-Math.abs(i-2),h)).join(''):''}
    ${ruin?'<path fill="'+edge+'" d="M191 93V49h8v12l8-5v34h9V54h-9V40h4v5h21v7h-7v41zm50 0V63h8v30Z"/>':''}
    <path fill="${edge}" d="M0 62q96-3 153 23t207-28v71H0z"/>
    <path fill="${water?'#77aeae':hill}" opacity=".82" d="M201 84q-54 7-13 14t-39 30h${water?171:81}q47-21-22-30t-7-14Z"/>
    ${water ? series(17,i=>`<rect x="${179+i*23%65}" y="${98+i*7%26}" width="${3+i%9}" height=".8" fill="${light}" opacity=".55"/>`):''}
    ${series(13,i=>tree(i*9,91+i*6%15,1+Math.cos(i/4)*.6,edge))}
    ${series(10,i=>tree(273+i*10,93+i*7%13,.65+i/11,edge))}
    ${cave?`<path fill="${night}" d="M0 0h360v128h-50l-30-48-6-33-42-28-52-6-37 14-25 31-14 47L0 128Z"/><path fill="${night}" d="M151 22l6 26 3-29m89 8 7 22 4-11"/>`:''}
    <path fill="${night}" d="M0 56l44 29 22 5 34 13 58 5 12 20H0ZM360 88l-16 6-24 2-40 17-23 15h103Z"/>
    <g transform="translate(133 106)">
      <path stroke="${night}" stroke-width="3" d="M-4 1l2-11M5 1L3-9M12 1l3-26"/>
      <path fill="#734d90" d="M-4-22L-11-3l17-2-3-19Z"/><path fill="#412d63" d="M0-21L-12-5 2-4 6-20Z"/>
      <path fill="#ffc88d" d="M-3-26h8v6h-8z"/><path fill="#372d58" d="M-12-24l6-4 3-12 10 13 5 2Z"/>
      <path fill="#fac569" d="M-6-28h12l1 2H-7Z"/><circle fill="#fff0a5" cx="15" cy="-25" r="2.5"/>
      <path fill="#f1a453" d="M4-20l-8 4-16 1 9-4z"/></g>
    ${series(18,i=>`<circle cx="${(i*71+32)%348}" cy="${(i*19)%115+5}" r=".75" fill="#fff8c4" opacity=".75"/>`)}
  </svg>`;
}

export function trailFloor(scene,x,z,rand) {
  const [,,,,,,h,s,l] = palettes[scene] || palettes.forest;
  const path = Math.abs(x-22-2*Math.sin(z*.34)) < 1.45;
  const patches = Math.sin(x*.65+Math.sin(z)) + Math.cos(z*.43+x*.14);
  return `hsl(${h+rand()*6-3},${s+rand()*5-(path?12:0)}%,${l+patches*2+rand()*5+(path?6:0)}%)`;
}
