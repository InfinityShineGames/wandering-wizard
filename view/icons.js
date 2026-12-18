// 방랑 마법사 16×16 아이콘 원화. 서리 · 불꽃 · 황동 등은 작은 칸에서도 서로 다른 명암을 갖는다.
// 한 줄의 한 글자가 한 픽셀이다. 바깥 윤곽은 공통으로 그리고 재질이 같은 장비는 팔레트를 공유한다.
const palette = {
  '#': '150f2a', w: 'fffbee', y: 'fff3a8', g: 'ffd356', a: 'f19935', o: 'bb531c', m:'83321d',
  f: 'ff7538', r: 'f23538', d: '921932', p: 'ffaba1', h: 'f578a8',
  c: 'bcfbfa', t: '56e1f6', b: '3399e1', u: '3152ab', n: '1d275c',
  l: 'daff93', k: '78d554', j: '34935e', i: '176151',
  v: 'dda9ff', q: 'a276f7', z: '6832ad', x: '341c65',
  s: 'dce6f3', e: '93a3c5', S: '586486', D: '393b5c',
  W: 'ffdfaa', A: 'd5a370', O: '8a4b39', M: '503047'
};

const art = {};
function paint(id, source, swap = {}) {
  const rows = source.trim().split('\n').map(row=>row.trim());
  const w = Math.max(...rows.map(row=>row.length)), h = rows.length;
  if (w > 14 || h > 14) throw Error('픽셀 그림 크기 초과: ' + id);
  const grid = Array.from({length:16},()=>Array(16).fill(''));
  const l = (16-w)>>1, t = (16-h)>>1;
  rows.forEach((row,y)=>Array.from(row).forEach((s,x)=>{
    if (s !== '.') grid[y+t][x+l] = swap[s] || s;
  }));
  const pixels = [];
  for (let y=0; y<16; y++) for (let x=0; x<16; x++) {
    let key = grid[y][x];
    if (!key && (grid[y][x-1] || grid[y][x+1] || grid[y-1]?.[x] || grid[y+1]?.[x])) key = '#';
    if (key) pixels.push([x, y, '#' + palette[key]]);
  }
  art[id] = pixels;
}

// HUD, 상점과 장착
paint('gear', `
.....ygy.....
..gg.ygg.ag..
.gyyggggggga.
.aygggggaaga.
..gggOOOgaa..
ygagO###Oaaag
ggagO###Oaaaa
aaggO###Oaaao
..agaOOOaao..
.ggagaaaaaao.
.aaa.aaaoaao.
..oo.aao.oo..
.....ooo.....`);
paint('coin',`
...yyyygg...
..yggggaag..
.ygyyyggaag.
ywygaooggago
gygaaggaagao
ggggaagagggo
gggaaggggago
aggaagggaago
oaggaaaaggao
.oaagggggao.
..ooaaaaoo..
...oooooo...`);
paint('up', `
......y......
.....ywg.....
....ywggg....
...ywgygga...
..ywgylggaa..
.ywgggggaaaa.
gggaagggaoooo
....yggao....
....yggao....
....aggoo....
.............
....gggao....
....aaaoo....`);
paint('book',`
..yyy.....yyy.
.ywwWy...ywwWy
aWswwwy.ywwsWA
aWwwwwwgwwwwWA
aWOAAAWgWAOAWA
aWwwwwWgWWWWWA
aWOAOAWgWOAAWA
aWwwwWWgWWWWWA
aAAAAAWgWAAAAA
moomAAAgAAArom
.mmmooaaooorM.
....mmmom..r..`);
paint('bag',`
....gggaa....
...ao...mg...
..WWAAAAAAO..
.AAgaaaaaagO.
.WyAAoooooaO.
AWWAAAAAOooOM
AAOoooaaoooOM
AAoooggygoOOM
AOoOOgOagOOOM
AOOOMaggaMOOM
OOOAaaOOOaOOM
.oooOaaOoooM.
..MMMMMMMMM..`);
paint('lock',`
...sssse...
..swSSSeS..
..se...eS..
..se...eS..
.yggggggaa.
ygyaaagggga
ggggOOOggao
gggaO#Oggao
aggaaOaggao
agggaOaggao
ogggggggaao
.ooooooooo.`);
paint('check',`
..........lk.
.........lwkj
........lwkj.
.......lwkj..
.lk...lwkj...
lwkk.lwkj....
jklkklkj.....
.jklkkj......
..jkkj.......
...jj........`);
paint('hourglass',`
ygggggggggaa
.aoooooooom.
.AwcccccttO.
.AcyyyyggtO.
..AcyyggtO..
...AcgatO...
....AatO....
....OgaO....
...ActatO...
..ActggbtO..
.ActtgggatO.
.AtggggaaaO.
.yggggggaaO.
gaaaaaaaaaao`);

// 마법은 모양과 색을 함께 구분한다.
paint('fire',`
......r.......
......fr......
......ffr...r.
.....rfffr..f.
..f.rfyfffrff.
..fffgaygffr..
.rffygyggfffr.
.rfgywwygagffr
rfgywwwwyggafr
rfywwwwwwygafr
rfywwwwwwygfrd
.rfgywwwygfrd.
..rfggggffrd..
....rrrrdd....`);
paint('zap',`
.......wccccc.
......wcccct..
.....wccctt...
....wccctb....
...wccctb.....
..wccctccccctt
.wccccccctttb.
ccttttcccttb..
bbbbbwccctb...
....wccctb....
...wccctb.....
..wcttb.......
.cctb.........
.tb...........`);
paint('earth',`
.....yyyWW....
....WAAAaAO...
....WAaaaAO...
....WAgAaOO...
....AAAAOOO...
..y.yOOOOOM.A.
.yWWAA.yWWAAA.
yAAAAAOWAaaOOA
WAgAAOOaAAaOOA
AAAAOOOaOOOOOM
OOOOOOMMMMMMMM
..MA...Ao..M..
.A....O..M..A.`);
paint('frost',`
......w......
...c..w..c...
....t.w.c....
..c..cwc..c..
...ctcwctc...
.c..tcwct..c.
wwwcwwwwwcwww
.t..tcwct..t.
...tbcwcbt...
..b..cwc..b..
....b.c.b....
...b..t..b...
......t......`);
paint('heart',`
..ppp...ppp..
.pwwpr.pprrr.
pwprrrrrrrrrr
pprrrrrrrrrrd
prrrrrrrrrrdd
rrrrrrrrrrddd
.drrrrrrrddd.
..drrrrrddd..
...drrrddd...
....drddd....
.....ddd.....
......d......`);
paint('drop',`
.....c.....
.....wt....
....wct....
....wctb...
...wctttb..
..wctttttb.
.wcctttttb.
.wcttttttbb
cwtttttttbb
cttttttttbu
ctttttttbbu
.btttttbbuu
..tbbbbuuu.
...uuuuuu..`);
paint('person',`
....WWW....
...WAAAA...
..WAAAAOO..
..WWWAWAO..
..WWMWMWO..
..WWWWWAO..
...AAAWO...
..ffaaaao..
.kkrffrokj.
lkkkrrkkkjj
lkkkkrkjjjj
jjkkkakjjii
.ijjjajjii.`);
paint('wall',`
sssss#sssssss
seeee#seeeeeS
eeeee#eeeeeeS
SSSSS#SSSSSSS
#############
ss#sssssss#ss
se#seeeeeS#se
ee#eeeeeeS#ee
SS#SSSSSSS#SS
#############
sssss#sssssss
seeee#seeeeeS
SSSSS#SSSSSSS`);
paint('archer',`
......ygg.....
.....gokjk....
....lkjjkkk...
...lkkklikjj..
..jkllkkkkkjj.
.jjAMMMMOOjjj.
.jjWWWAWAAjjj.
.jiWMWWAMAiji.
.jiWWWWAAAijj.
..irffrrddi...
..lkimrkkkj.a.
wlkkaoikkjjga.
kkkkoaghkjjaO.
jjjiimaoiii.m.`);
paint('knight',`
.....prrrrrd..
....pfrd..rd..
....rfrr......
...sswssse....
..swegygeee...
..seegageeSS..
..eSSgaSSSSS..
..s##ga####S..
..segagSSSeS..
..e#ege#e#SS..
...S#e#S#SS...
.sserrrrddess.
geseSrrrdSeseg
aSSSDDggDDSssa`);

// 유물
paint('ring',`
......yg.....
.....yfgg....
....yfrfgg...
...gfrddfaa..
..gggggggga..
.ygaaoooagga.
ygaoo....agga
ggo.......ago
gao.......ago
gao.......ago
.agg.....aao.
.oaggggggao..
..oogyaaao...
....ooooo....`);
paint('hunter',`
.....yg......
...ggagga....
..gaagggga...
.gg.lkkk.ga..
.a.lkkkjj.a..
ga.lk##kk.agg
go.jk##kk.agy
.a.jjjkkj.go.
.oa.jjkj.ga..
..oaaggaga...
...ooggao....
.....ag......
.....aa......`);
paint('hammer',`
....ssss......
...sweeeS.....
..sseeeeyg....
..eeeeSygss...
...eSSygseeS..
....SggseeeeS.
.....aeeeSSSSD
....WaaSSSSSD.
...WAOO.DDDD..
..WAAO........
.yAAO.........
yggO..........
agm...........
.o............`);
paint('storm',`
....WAAO....
....AAOO....
...ggggaa...
....cttb....
...swcttb...
..scctcytb..
.sctbyygttb.
wctbyygtutbu
wttbyyyybubu
cttbuyybuubu
ctbbyybuutbu
.bbuyutttbu.
..bttcctbu..
...uuuuuu...`);
const gemHeart=`
..www...ccc..
.wccct.ctttt.
wcctttttttttb
wcctcttttctbb
ccttttcttttbb
ttcctwwwtctbb
.tbbtccttbbb.
..tbbctttbu..
...tbbttbu...
....tbbbu....
.....tbu.....
......u......`;
paint('frostheart',gemHeart);
paint('skull',`
W...sssss...W
WA.swwwsse.AW
.WAsssssssAW.
.AAsssssssAA.
..ssseseese..
..s##es##eS..
..e##se##eS..
..ees#esSeS..
...eSSeSSD...
...e#e#e#S...
..O.eSeSS.O..
.WAO.....OAW.
WA.........AW`);
paint('sword',`
...........sw
..........sws
.........swsS
........swsS.
.......swsS..
..y...swsS...
..gg.swsS....
...ggwsS.....
....gga......
...Wagggg....
..Oa..ooa....
.ygO.........
gao..........
.o...........`);
paint('lantern',`
.....aaa.....
....a...a....
...WWAAAAO...
..WgaaaaggO..
.yggggggaaao.
.oooyyyyoooo.
.OygaffrgyOo.
.OygfywfgyOo.
.OygywwygyOo.
.OygwwwwgyOo.
.OyyggggyyOo.
.yggggggaaao.
..ooooooooo..
.....aa......`);
const staff=`
........www..
......wwccttb
......wctcttb
......cttttbu
.....ygtbbbu.
.....yyggaa..
.....aagao...
....wctoo....
...wctt......
..wctt.......
.wctt........
wctb.........
ctb..........
tb...........`;
paint('glass',staff);
paint('chain',`
..cccc.......
.cwtttb......
cwtt.btb.....
ctb..ttb.....
ctb.ccttc....
.tbctcttb....
..btctbt.cc..
...tbtb.wctb.
....bb.ctbtb.
.....tctb.tb.
.....btb..tb.
......btcttb.
.......bbbu..`);
paint('twin',`
...f......r..
...fr.....fr.
..fyf....rff.
.fgyff...fgf.
.ffyyff.fggfr
rgywyf.rfyyfr
fywwgyf.fywgf
fywwygf.fywgr
rfygyff.rfgfr
.rfffr...rrr.
..rrd........`);
paint('purse',`
....ga.gga...
...ygaayga...
....OAAAO....
...rrffrrr...
..WAaaaAAOO..
.WWWAAgAAAAO.
.WWAgwwgAAOO.
AWAaaggoAAOOM
WWAAAAAAAOOOM
WAAAAAAOOOOOM
.AAoaaaoooOM.
..OOOOOOOOM..`);

// 룬은 음각으로 새긴 돌, 젬은 밝은 결정을 쓴다.
function rune(id, face, swap) {
  paint(id,`
...ssssssse...
..ssDnnnnnSe..
.sSnnnnnnnnSe.
.sD${face[0]}S.
.sD${face[1]}S.
.sD${face[2]}S.
.eD${face[3]}S.
.eD${face[4]}S.
.eD${face[5]}S.
.eD${face[6]}S.
.eD${face[7]}S.
.eSDnnnnnnnSS.
..eSSSSSSSSD..
...DDDDDDDD...`, swap);
}
rune('split',['ynnyynnyn','gynggnygn','nggggggnn','nnnggnnnn','nnnggnnnn','nnyyygnnn','nnygwgnnn','nnnggnnnn']);
rune('ember',['nnnfnnnnn','nnnffnnnn','nnfffnfnn','nffgffffn','nfywyfffn','nfyyyfffn','nrfyffrnn','nnrrrdnnn']);
rune('rime',['nnncnnnnn','ncncncnnn','nntctnnnn','ctcwctcnn','nntctnnnn','ncncncnnn','nnncnnnnn','nnntnnnnn']);
rune('conduct',['nnnncctnn','nnncctnnn','nncctnnnn','ncccccctn','nnnnctnnn','nnnctnnnn','nnctnnnnn','ntnnnnnnn']);
rune('echo',['nnfnnnfnn','nffnnffnn','fgfnfgfnn','fyfnfyfnn','fyfnfyfnn','fffnfffnn','nrnnnrnnn','nnnnnnnnn']);
paint('power',`
.....ppp.....
....pwwpp....
...pwpffpp...
..pwpffrrpp..
.pwpfrrrdrrp.
pwpffrrrddrrr
ppffrrrdddrdd
.pfrrrdddrdd.
..prrrddrdd..
...prddrdd...
....pdrdd....
.....rdd.....
......d......`);
paint('might',`
....pp.pp....
...pwp.pwp...
..pwrrprrrp..
.pwr.r.r.rrp.
pwrr.ppp.rrrp
ppr.pwwrp.rrr
prr.pwrrr.rrd
.prr.prr.rrd.
..rrr.r.rrd..
...rrrdrrd...
....rrdrd....
.....ddd.....
......d......`);
paint('wide',`
......y......
.....ywg.....
..y.aygag.y..
.yyagygaagyy.
ywgaggyaaggyg
ggagyywyggagg
gggagggggaggg
.agoagggaoga.
..a.oaago.a..
.....ago.....
......o......`);
paint('thrift',`
.....c.....
....cwt....
...cwtbt...
..cwtbbbt..
.cwtubbbtt.
cwtutctbbbt
cttbcttbbbu
ttbuutbbubu
tbbutbbubbu
.bbuubbuun.
..bbubuun..
...uuunn...
.....n.....`);
paint('well',`
...wccccct...
..wcttttttt..
.wctbbbbbbtt.
wctbbuuubbttb
ctbbutctubtbb
ttbutwctbubtb
tbbubctbbuubb
.bbtbuuubttb.
..bbtttttbb..
...bbbbbbu...
....uuuuu....`);

// 장비
paint('oakstaff',`
........llk..
.......lkkj..
......jkkj.k.
......WAgAjj.
....lWAaaoij.
....kAOOAm...
.....WAm.....
....WAm......
...WAm.......
..ygg........
..ga.........
.WOm.........
WAm..........
OM...........`);
paint('emberstaff',staff,{w:'y', c:'f',t:'r',b:'d',u:'m'});
const orb=`
....wwccc....
..wwccttttb..
.wccttttttbb.
.wctttctttbb.
.cttttcttbbb.
.cttccwccbbb.
.tttttcttbbb.
.bttttctbbbu.
..btttttbbbu.
.agbbbbbbga..
..aaggggaa...
....aooo.....
...ygagga....
..gaaaaooo...`;
paint('frostorb',orb);
paint('sunorb',orb,{w:'w',c:'y',t:'g',b:'f',u:'o'});
const glove=`
......sgg....
...sg#geS#se.
.sg#g#eeS#eS.
.sS#s#eSS#eS.
.eS#e#eSS#eS.
.eSeessseeeS.
.eesygggaaeS.
.eegawctgaeS.
..egactbgaSS.
..SegggaaSS..
...SSSSSSD...
...ggaagaa...
...eesseeS...
...SSSSSSD...`;
paint('irongauntlet',glove);
paint('stormglove',glove,{s:'c',g:'t',e:'b',S:'u',D:'n',c:'w',t:'y',b:'g'});
const amulet=`
y...........g
.g.........a.
.g.........g.
..g.......a..
..a.......g..
...g..g..a...
....ggyggo...
....agctga...
...ygwctbgo..
...acwtbbgo..
...agtbbuao..
....agbugo...
.....agoo....
......o......`;
paint('wellamulet',amulet);
paint('runeamulet',amulet,{w:'w',c:'v',t:'q',b:'z',u:'x'});
paint('moon',`
.....ygg...w.
...ygg.....c.
..yga....cttc
.yga.......c.
.ygo..y......
ygg..........
ygg..........
yggg......g..
.gggg...yg...
.aggggggga...
..aagggaa....
....ooo......`);

// 같은 원화를 SVG 도형이나 작은 PNG로 사상해 쓴다.
export function glyph(id) {
  const pixels = art[id];
  if (!pixels) return '';
  const groups = new Map();
  for (const [x,y,color] of pixels) {
    groups.set(color,(groups.get(color) || '') + `M${x} ${y}h1v1h-1z`);
  }
  let svg='<g shape-rendering="crispEdges" transform="scale(1.5)">';
  for (const [color,path] of groups) svg += `<path fill="${color}" d="${path}"/>`;
  return svg+'</g>';
}
const cache = new Map();
export function picture(id) {
  if (cache.has(id)) return cache.get(id);
  const pixels = art[id];
  if (!pixels) return '';
  const cv = document.createElement('canvas');
  cv.width = cv.height = 16;
  const ctx=cv.getContext('2d');
  for(const [x,y,color] of pixels) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,1,1);
  }
  const url = cv.toDataURL();
  cache.set(id,url);
  return url;
}
