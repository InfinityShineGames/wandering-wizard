#!/bin/sh
# 법칙 하나씩을 뺀 엔진을 /tmp/j1-<번호> 에 만든다. 원본은 건드리지 않는다
cd "$(dirname "$0")/../.." || exit 1
for n in 10 11 12 13 14 15; do rm -rf /tmp/j1-$n; mkdir -p /tmp/j1-$n/scenes; cp -r engine /tmp/j1-$n/; cp -r scenes/45 scenes/laws /tmp/j1-$n/scenes/; [ -f package.json ] && cp package.json /tmp/j1-$n/; done
L=engine/2-mind/parts/life.js
sed -i 's/if (!(b.g.full > 0) \&\& !L.length) return false;/if (!(b.g.full > 30)) return false;/' /tmp/j1-10/engine/2-law/drop.js
sed -i 's/Math.min(q.at, BRINK)/q.at/; s/Math.min(q.c, press(BRINK))/q.c/' /tmp/j1-11/$L
sed -i 's/0.4 \* unsure(cue(m, key, 1), g, how)/0.4 * 20/' /tmp/j1-12/$L
sed -i 's/foes = night ? \[\] :/foes = 1 ? [] :/' /tmp/j1-13/$L
sed -i 's/(t.s.hand === undefined ? I.heat : I.held).push(t)/I.heat.push(t)/; s/return !L.length ? 0 : once(m, .drag/return 1 ? 0 : once(m, '"'drag"'/' /tmp/j1-14/$L
sed -i 's/m.self.hands.length \&\& m.self.pose === .stand.$/false/' /tmp/j1-15/$L
for n in 10 11 12 13 14 15; do echo "== $n"; diff -r engine /tmp/j1-$n/engine | grep -c '^>'; done
