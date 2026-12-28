#!/bin/sh
# 법칙을 뺀 엔진을 /tmp/j3-<번호> 에 만든다. 원본은 건드리지 않는다. 옛 줄이 무엇이었는지는 모르므로 카드의 문장이 하는 일을 지웠다
cd "$(dirname "$0")/../.." || exit 1
for n in 16 17 17b 17c 18 19; do rm -rf /tmp/j3-$n; mkdir -p /tmp/j3-$n/scenes/laws; cp -r engine /tmp/j3-$n/; cp scenes/laws/j3.mjs /tmp/j3-$n/scenes/laws/; [ -f package.json ] && cp package.json /tmp/j3-$n/; done
H=engine/2-law/heat.js
# 16 입은 것을 길 위에서 세지 않고 여느 물건처럼 센다(몸과 맞닿은 길 + 공기)
sed -i 's/\.\.\.(bodies\.of(o\.at\.worn)?\.alive ? { fix: 1, on: o\.at\.worn, way: from\.mantle(o\.at\.worn) } : {})//' /tmp/j3-16/$H
# 17 뜨거운 것에 닿은 몸이 아무것도 안 얻는다
sed -i 's/if (N\[b\]\.body && l\.G !== undefined && N\[x\]\.o\.s\.heat !== undefined) gain/if (0) gain/' /tmp/j3-17/$H
# 17b 0에서 자르지 않는다
sed -i 's/gain(N\[b\]\.o\.k, Math\.max(0, \(.*\)) \* T);/gain(N[b].o.k, (\1) * T);/' /tmp/j3-17b/$H
# 17c 벌써 셌던 나가는 열을 물리지 않는다(두 번 센다)
sed -i 's/ + from\.mantle(N\[b\]\.o\.k)\.by(N\[x\]\.o\.k) \* l\.S//' /tmp/j3-17c/$H
# 18 바람은 손아귀가 아니라 드는 힘과 견준다
sed -i 's/import { clasp }/import { strength }/; s/<= clasp(b)/<= strength(b) * 9.8/' /tmp/j3-18/engine/2-law/blow.js
# 19 뜬 것은 매였어도 여기서 세지 않는다
sed -i 's/(joins\.of(k)\.length || !afloat(k))/!afloat(k)/' /tmp/j3-19/engine/2-law/strain.js
for n in 16 17 17b 17c 18 19; do echo "$n: 달라진 줄 $(diff -r engine /tmp/j3-$n/engine | grep -c '^>')"; done
