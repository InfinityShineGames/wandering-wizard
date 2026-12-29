// 검토 84의 3. 같은 큰 소리를 몇 번 듣고(2분마다) 얼마 쉰 뒤의 놀람. node scenes/84/bang.mjs
const {world}=await import('../G12/dread.mjs');
for(const [n,rest] of [[6,120],[6,72000],[30,120],[30,72000]]){const w=world({force:{1:[[{act:{do:'rest'},for:999999}]]}}),b=()=>{w.own.news.do.put({kind:'sound',t:w.own.time.read.now()+1,p:[3,0,-2],loud:8,noise:'쿵'});w.run(1);return w.bench.minds.get(w.k(1)).save().bang.v};w.run(5);b();for(let i=1;i<n;i++){w.run(120);b()}w.run(rest);console.log(n,rest,b())}process.exit(0)
