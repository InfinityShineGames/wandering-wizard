// 쓰기: node scripts/shot.cjs <장면 폴더> '{"v":[390,844,3],"s":[["scene.go(\"bolt\")",1.5],["",0.8]]}' [한 줄 칸 수]
// s = [실행할 코드, 그 뒤 흘릴 초]. 찍은 장면을 한 장(<장면 폴더>/shots/sheet.png)으로 모은다
const path=require('path'),http=require('http'),fs=require('fs'),cp=require('child_process');let pw;for(const m of['playwright','/opt/npm-tools/node_modules/playwright',cp.execSync('npm root -g').toString().trim()+'/playwright'])try{pw=require(m);break}catch{}
if(!pw)throw Error('playwright가 필요합니다: npm i -g playwright');
const D=path.resolve(process.argv[2]),plan=JSON.parse(process.argv[3]),cols=+(process.argv[4]||Math.min(plan.s.length,plan.v[0]>plan.v[1]?2:4)),O=D+'/shots';fs.mkdirSync(O,{recursive:true});
const sv=http.createServer((q,r)=>{const f=D+'/site'+(q.url=='/'?'/index.html':q.url);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('html')?'text/html':f.endsWith('css')?'text/css':f.endsWith('js')?'text/javascript':'application/json'});r.end(fs.readFileSync(f))}).listen(0,async()=>{
const exe=['/usr/bin/google-chrome','/usr/bin/chromium'].find(f=>fs.existsSync(f)),b=await pw.chromium.launch({executablePath:exe,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const[w,h,d]=plan.v,p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:d});
p.on('console',m=>/Driver|404|ERR_/.test(m.text())||console.log(m.text().slice(0,900)));p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(`http://localhost:${sv.address().port}/${plan.live?'':'#shot'}`);await p.waitForFunction('window.E&&window.scene',{timeout:40000}).catch(async()=>{console.log('열리지 않음:',await p.evaluate(()=>document.body.innerText));process.exit(1)});
if(plan.live){await p.waitForTimeout(plan.live*1000);console.log('실시간',await p.evaluate(()=>({time:E.time,ms:E.ms,fx:E.fx.length})));await p.screenshot({path:O+'/live.png'});process.exit()}
await p.evaluate(()=>{scene.hold?.();for(let i=0;i<20;i++)E.step(1/60)});let k=0;for(const[c,t]of plan.s){await p.evaluate(([c,t])=>{(0,eval)(c);for(let i=0;i<Math.round(t*60);i++)E.step(1/60);for(let i=0;i<3;i++)E.draw()},[c,t]);await p.screenshot({path:`${O}/${k++}.png`})}
cp.execFileSync('python3',['-c',`from PIL import Image
n,c=${k},${cols};a=[Image.open(f'${O}/{i}.png') for i in range(n)];w=1920//c;h=int(a[0].height*w/a[0].width);s=Image.new('RGB',(1920,h*((n+c-1)//c)))
for i,x in enumerate(a):s.paste(x.convert('RGB').resize((w,h),Image.LANCZOS),(i%c*w,i//c*h))
s.save('${O}/sheet.png')`]);console.log(O+'/sheet.png');process.exit()});
