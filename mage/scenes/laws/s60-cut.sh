#!/bin/sh
# 감사 60: 바꾼 엔진 셋을 /tmp/s60 에 만든다. ENG=/tmp/s60/<이름> 으로 고른다
#   both 솟음을 0에서 자르지 않는다(높은 기압과 내리막이 내려앉힌다) · cool 식어서 못 지니는 김은 솟지 않아도 구름이 된다 · level 바람이 기울기만 읽는다
#   stop 길을 다 못 뒤졌으면 찾은 데까지만 · flip 두 점을 놓는 차례를 뒤집는다
#   open 소리를 막는 것에서 눈길의 거름(0.6m · 몸 · 매달림 · 흐름)을 뺀다 · tries 길을 열 배 뒤진다 · deaf 소리를 막는 것이 없다 · leak 마른 물이 하늘에 안 간다
set -e
cd "$(dirname "$0")/../.."
for n in open tries deaf leak both cool level stop flip; do rm -rf /tmp/s60/$n; mkdir -p /tmp/s60/$n; cp -r engine package.json /tmp/s60/$n/; done
O=/tmp/s60/open/engine/1-world/2-from/solid.js
sed -i 's/if (!o || !things.still(k) || bodies.of(k) || o.at.hung !== undefined || o.at.twig !== undefined) return;/if (!o || !things.still(k)) return;/; s/^    if (f.flows) return;$//; s/if (f.wide > HIDES) {/if (true) {/' $O
grep -c 'if (true) {' $O
sed -i 's/TRIES = 60/TRIES = 600/' /tmp/s60/tries/engine/1-world/2-from/muffles.js
sed -i 's/if (far < 0.05) return 1;/return 1;/' /tmp/s60/deaf/engine/1-world/2-from/muffles.js
sed -i 's/if (how \&\& how === air) own.sky?.do.rise(-d);//' /tmp/s60/leak/engine/1-world/3-submit/submit.js
grep -c 'do.rise' /tmp/s60/leak/engine/1-world/3-submit/submit.js || true
sed -i 's/if (i >= TRIES) return Math.max(best, most);/if (i >= TRIES) return best;/' /tmp/s60/stop/engine/1-world/2-from/muffles.js
sed -i 's/< 0 ? \[p, q\] : \[q, p\];/< 0 ? [q, p] : [p, q];/' /tmp/s60/flip/engine/1-world/2-from/muffles.js
python3 - <<'P'
f='/tmp/s60/both/engine/0-kernel/air.js'; s=open(f).read()
a='slow = Math.max(0, PUMP * Math.max(0, -p) + CLIMB * v * (dir[0] * tilt[0] + dir[1] * tilt[1])) * Math.max(0, 1 - far / (1000 * TALL)),'
assert a in s
s=s.replace(a,'lift = PUMP * -p + CLIMB * v * (dir[0] * tilt[0] + dir[1] * tilt[1]), slow = Math.max(0, lift) * Math.max(0, 1 - far / (1000 * TALL)), sink = (3.6 * h * Math.max(0, -lift)) / TALL,')
a='held = (falls) => (S.cloud + made + h * falls * HOLD) / (1 + h * (fade + falls)),'
assert a in s
s=s.replace('fade = FADE * Math.max(0, 1 - V1 / column(T)),','fade = FADE * Math.max(0, 1 - V1 / column(T)) + sink / h * 10,')
open(f,'w').write(s)
f='/tmp/s60/cool/engine/0-kernel/air.js'; s=open(f).read()
a='made = V1 * turned,'
assert a in s
s=s.replace(a,'made = Math.max(V1 * turned, Math.min(V1, V1 - column(T))),')
open(f,'w').write(s)
f='/tmp/s60/level/engine/0-kernel/air.js'; s=open(f).read()
a='k = BLOWS * (1 + Math.max(0, -S.p) / DEEP),'
assert a in s
s=s.replace(a,'k = BLOWS,')
open(f,'w').write(s)
P
