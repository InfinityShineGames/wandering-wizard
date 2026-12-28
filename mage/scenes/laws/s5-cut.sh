#!/bin/sh
# 카드 113 · 135 ~ 146: 법칙 하나씩을 뺀 엔진을 /tmp/s5-<번호> 에 만든다. 뒤의 둘(벌순서 · 모임)은 고장을 고쳐 본 것이다. 원본은 건드리지 않는다
cd "$(dirname "$0")/../.." || exit 1
N="113 135 136 137 138 139 140 141 142 143 144 145 146 벌순서 모임"
for n in $N; do rm -rf /tmp/s5-$n; mkdir -p /tmp/s5-$n/scenes/laws; cp -r engine package.json /tmp/s5-$n/; cp scenes/laws/s5-heat.mjs /tmp/s5-$n/scenes/laws/; done
H=engine/2-law/heat.js B=engine/1-world/2-from/bonds.js F=engine/1-world/2-from/burn.js C=engine/1-world/2-from/cloak.js
sed -i 's/SHADE = 0.6,/SHADE = 0,/' /tmp/s5-113/engine/0-kernel/air.js
sed -i 's/ \* (1 - coverOf(now())) \* (1 - now().mist),/,/; s/veil: () => .*/veil: () => 0,/' /tmp/s5-113/engine/1-world/1-own/sky.js
sed -i 's/clothe(live, I, N, L);/clothe([], I, N, L);/' /tmp/s5-135/$H
sed -i 's/G = x.S \/ (x.R + side(a) + side(b));/G = 0;/' /tmp/s5-136/$H
sed -i 's/return (Math.sqrt(1 + x \* x) - x) \* Math.max(0, 1 - y \* y);/return y < 1 ? 1 : 0;/' /tmp/s5-137/$B
sed -i 's/return \[Math.min(1, (w \* w).*$/return [1, 1];/' /tmp/s5-138/$B
sed -i 's/part: Math.min(1, HEATED \/ A)/part: 1/' /tmp/s5-138/$F
sed -i 's/if (B.length > 1 \&\& inward.*$//' /tmp/s5-139/$B
sed -i 's/mat(o).boils || f.half/f.half/' /tmp/s5-140/$F
sed -i 's/mat(o).boils || f.half\[0\] <= R ? dry : Math.min(dry, A \* R \* rho)/dry/' /tmp/s5-141/$F
sed -i 's/r = (T \* WAVE/r = (1e6 * T * WAVE/' /tmp/s5-141/$H
sed -i 's/    if (!v) return out;/    return out;/' /tmp/s5-142/engine/1-world/2-from/room.js
sed -i 's/export const chills = (kg, c) => 0.03 \* kg \* c;/export const chills = (kg, c) => 0.03 * 63 * c;/' /tmp/s5-143/engine/0-kernel/heat.js
sed -i 's/    if (!a) return 0;/    return 0;/' /tmp/s5-144/engine/2-law/burn.js
sed -i 's/blow = breezy(.*$/blow = 0,/' /tmp/s5-145/$F
sed -i 's/ \* (path || bodies.of(x.k) ? 1 : 1 - pass);/;/' /tmp/s5-146/$B
# 고장 둘: 똑같은 옷은 따뜻한 것이 안쪽이다 · 적게 쓴 공기도 적어 모은다
sed -i 's/(a.s.heat ?? 0) - (b.s.heat ?? 0));$/(b.s.heat ?? 0) - (a.s.heat ?? 0));/' /tmp/s5-벌순서/$C
sed -i 's/stale = used > 0.01 ? /stale = used > 1e-4 ? /' /tmp/s5-모임/engine/2-law/burn.js
for n in $N; do printf '%s %s\n' $n "$(diff -r engine /tmp/s5-$n/engine | grep -c '^>')"; done
