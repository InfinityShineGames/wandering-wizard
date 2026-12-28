import { yard } from '/home/claude/wandering-wizard/mage/scenes/tmp/kit.mjs';
const w=yard({ n: 10, H: 14, who: { nature: { 성미: .2 } } });
w.run((+process.env.MIN||1100)*60);
const m=w.mind(1);
console.log(JSON.stringify(m.self.g), 'belly',m.self.belly,'sick',m.self.sick, JSON.stringify(m.meals), 'tried',JSON.stringify(m.tried),'know',JSON.stringify(m.know).slice(0,3000));
console.log(m.look.filter(q=>q).map(q=>q.like+':'+(q.n??'')).join(' ').slice(0,400), JSON.stringify(m.more).slice(0,1500));
