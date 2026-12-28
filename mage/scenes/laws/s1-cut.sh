#!/bin/sh
# 전수 조사(눈 · 기억 · 고르기): 법칙 하나씩을 빼거나 숫자를 바꾼 엔진을 /tmp/s1-<이름> 에 만든다. 원본은 건드리지 않는다
cd "$(dirname "$0")/../.." || exit 1
N="belly known try p2 p4 walk60 walksick sure0 brink70 own0 band trust base0 seek10 seek900 sour600 sitnight held3 fix"
for n in $N; do rm -rf /tmp/s1-$n; mkdir -p /tmp/s1-$n/scenes; cp -r engine /tmp/s1-$n/; cp -r scenes/45 scenes/laws /tmp/s1-$n/scenes/; cp package.json /tmp/s1-$n/; done
L=engine/2-mind/parts/life.js
# 삼킨 것은 삭은 만큼만 배를 채운다
sed -i 's/for (const o of things.gut(k)) {/for (const o of []) {/' /tmp/s1-belly/engine/2-law/sense/self.js
# 다니는 데 둘레를 저절로 알지 않는다
sed -i 's/^const ROUND = 12,/const ROUND = 0,/' /tmp/s1-known/engine/2-mind/tools.js
# 해 보기가 찾기보다 먼저. 해 볼 것이 없을 때만 찾아 나선다
sed -i 's/if (!eased.has(g) \&\& !(m.self.belly < STUFFED \&\& seek(m, x, g, r0(g)))) attempt(m, x, T, g, r0(g));/if (!eased.has(g)) { const n0 = x.L.length; attempt(m, x, T, g, r0(g)); if (x.L.length === n0) seek(m, x, g, r0(g)); }/' /tmp/s1-try/$L
W=engine/2-mind/worth.js
# 제곱과 네제곱. 넓이와 가장 싸게 사는 법도 함께 바꾼다
python3 - <<'P'
import re
s=open('engine/2-mind/worth.js').read()
def w(d,t): open('/tmp/s1-%s/engine/2-mind/worth.js'%d,'w').write(t)
a=s.replace('(x * x * x) / 1e4','(x * x) / 1e2').replace('(3 * x * x) / 1e4','(2 * x) / 1e2').replace('(v * v * v * v) / 4e4','(v * v * v) / 3e2').replace('root4((4e4 * K * r) / 3)','Math.cbrt((3e2 * K * r) / 2)').replace('(at * at * at) / 4e4','(at * at) / 3e2')
w('p2',a)
b=s.replace('(x * x * x) / 1e4','(x * x * x * x) / 1e6').replace('(3 * x * x) / 1e4','(4 * x * x * x) / 1e6').replace('(v * v * v * v) / 4e4','(v * v * v * v * v) / 5e6').replace('root4((4e4 * K * r) / 3)','Math.pow((5e6 * K * r) / 4, 0.2)').replace('(at * at * at) / 4e4','(at * at * at * at) / 5e6')
w('p4',b)
P
# 움직이는 것에 대해 믿는 것을 바꿔 태어난다
sed -i "s/^      m.know = {};/      m.know = { w: { tired: 60 } };/" /tmp/s1-walk60/$L
sed -i "s/^      m.know = {};/      m.know = { w: { sick: 30 } };/" /tmp/s1-walksick/$L
sed -i 's/SURE = 0.6,/SURE = 0,/' /tmp/s1-sure0/$L
sed -i 's/BRINK = 90,/BRINK = 70,/' /tmp/s1-brink70/$L
sed -i 's/^const own = .*$/const own = () => 0,/' /tmp/s1-own0/engine/2-mind/credit.js
sed -i "s/\['hunger', 'thirst', 'tired', 'sleepy', 'cold'\].map/['hunger', 'thirst', 'tired', 'sleepy', 'cold', 'sore', 'full'].map/" /tmp/s1-band/engine/2-mind/mind.js
sed -i 's/TRUST = { stand: 60, sit: 1800, kneel: 600, crawl: 30, lie: 28800 }/TRUST = { stand: 60, sit: 60, kneel: 60, crawl: 60, lie: 60 }/' /tmp/s1-trust/engine/2-mind/memory.js
# 사는 데는 지금 선 데
sed -i 's/C.first\[m.bed\].p : (m.places\[0\]?.p ?? m.self.p)),/C.first[m.bed].p : m.self.p),/' /tmp/s1-base0/$L
sed -i 's/SEEK = 90,/SEEK = 10,/' /tmp/s1-seek10/$L
sed -i 's/SEEK = 90,/SEEK = 900,/' /tmp/s1-seek900/$L
sed -i 's/SOUR = 7200;/SOUR = 600;/' /tmp/s1-sour600/engine/2-mind/memory.js
sed -i "s/      if (o.pose !== 'lie') continue;/      if (o.pose === 'stand') continue;/" /tmp/s1-sitnight/$L
sed -i 's/HELD = 30,/HELD = 3,/' /tmp/s1-held3/$L
# 고장을 고친 것: 든 그릇 속의 것은 in 으로 가리킨다
sed -i 's/what: { hand: s.hand, like: s.like }, n } }\];/what: s.in ? { hand: s.hand, in: s.like } : { hand: s.hand, like: s.like }, n } }];/' /tmp/s1-fix/$L
for n in $N; do printf '%s %s\n' $n "$(diff -r engine /tmp/s1-$n/engine | grep -c '^>')"; done
