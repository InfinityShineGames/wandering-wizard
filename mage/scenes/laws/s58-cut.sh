#!/bin/sh
# 법칙 하나씩을 뺀 엔진을 /tmp/s58/<이름> 에 만든다. 원본은 건드리지 않는다
cd "$(dirname "$0")/../.." || exit 1
base() { rm -rf /tmp/s58/$1; mkdir -p /tmp/s58/$1/scenes; cp -r engine /tmp/s58/$1/; cp -r scenes/45 scenes/laws /tmp/s58/$1/scenes/; cp package.json /tmp/s58/$1/; }
old() { n=$1; c=$2; shift 2; base $n; for f in "$@"; do git show $c:mage/engine/$f > /tmp/s58/$n/engine/$f; done; echo "== $n $(diff -r engine /tmp/s58/$n/engine | grep -c '^[<>]')줄"; }
cut() { n=$1; f=$2; shift 2; base $n; sed -i "$@" /tmp/s58/$n/engine/$f; echo "== $n $(diff -r engine /tmp/s58/$n/engine | grep -c '^>')줄"; }
# 153 밀려남
old no153 9758a74b^ 2-law/pose.js 1-world/2-from/under.js
# 154 통째로(하늘의 이름 셋) · 앞날에 하늘을 섞는 것만 · 두 시간을 딴 수로
old no154 9758a74b^ 2-mind/parts/life.js
cut nomix 2-mind/parts/life.js 's/w = 1 \/ (1 + (mid \/ STAY) \* (mid \/ STAY)),/w = 1,/'
cut stay30 2-mind/parts/life.js 's/STAY = 120,/STAY = 30,/'
cut stay600 2-mind/parts/life.js 's/STAY = 120,/STAY = 600,/'
# 153 에서 「밑이 0.2m 넘게 떠 있는 것만」을 빼 본다
cut any153 1-world/2-from/under.js 's/things.boxes(o.k, t).every((b) => b.c\[1\] - b.e\[1\] > y + RISE) \&\& //'
# 154 의 셈을 들여다보는 사본. 엔진의 셈은 그대로 두고 값만 밖에서 읽는다. 두 시간은 globalThis.STAY 로 바꾼다
cut probe 2-mind/parts/life.js -e 's/w = 1 \/ (1 + (mid \/ STAY) \* (mid \/ STAY)),/w = 1 \/ (1 + (mid \/ (globalThis.STAY ?? STAY)) * (mid \/ (globalThis.STAY ?? STAY))),/' -e 's/^    x.gauge(.for., Z.sum);$/    globalThis.PROBE?.(m, { G, v, p, T, S, R0, lasting, cost, gain, owe, rule, search, sky, hour, bare, sleeps, A, F, O, state });\n&/'
# 있기에만 심은 것을 먹기와 찾아 나서기에도 심어 본다
cut both 2-mind/parts/life.js -e 's/gain(\[\[R0, search(m, g)\]\], /gain(lasting(p, "stand", R0, 0, search(m, g)), /' -e 's/gain(\[\[R0, D + o.sec \* n\]\], /gain(lasting(p, "stand", R0, 0, D + o.sec * n), /'
# 카드 없이 들어온 것: 젖음의 무게를 옛 0.3 으로 · 멀어도 그대로 믿기
cut wet3 2-mind/lore.js 's/=> 0.4 \* Math.abs(a.wet/=> 0.3 * Math.abs(a.wet/'
cut nofar 2-mind/lore.js 's/sure = Math.max(0, a - (d > CLOSE + 1e-9 ? d - CLOSE : 0));/sure = a;/'
for v in wet3 nofar; do cp /tmp/s58/probe/engine/2-mind/parts/life.js /tmp/s58/$v/engine/2-mind/parts/life.js; done
# 끓어 없어진 것의 속(heat.js 한 줄)
cut nogone 2-law/heat.js 's/ \&\& !ops.some((q) => q\[1\] === x.k \&\& q\[2\] >= x.n - 1e-9)//'
# 하늘을 섞지 않고 가장 닮은 하나로 · 물건의 앞날을 여느 하늘로만 · 누우면 낫는다를 뺌
cut one 2-mind/lore.js 's/    return w.map((x, i) => \[i, x \/ all\])\(.*\)$/    return [[w.indexOf(Math.max(...w)), 1]];/'
cut usual 2-mind/lore.js 's/return L.find((r) => r.sky === s) ?? L.find/return L.find/'
cut noheal 2-mind/lore.js "s/for (const \[k, e\] of BARE) if (k.startsWith('lie ')) for/if (0) for (const [k, e] of BARE) for/"
for v in one usual noheal; do cp /tmp/s58/probe/engine/2-mind/parts/life.js /tmp/s58/$v/engine/2-mind/parts/life.js; done
