#!/bin/sh
# 카드 108 ~ 152 감사: 법칙 하나씩을 뺀 엔진을 /tmp/s6-<번호> 에 만든다. 원본은 안 건드린다
cd "$(dirname "$0")/../.." || exit 1
for n in 108 109 110 111 112 122 130 147 148 151 152; do rm -rf /tmp/s6-$n; mkdir -p /tmp/s6-$n/scenes/laws; cp -r engine package.json /tmp/s6-$n/; cp scenes/laws/a6*.mjs /tmp/s6-$n/scenes/laws/; done
K=engine/0-kernel
# 무엇이든 든 기운을 다 내고 앓게 하지 않는다
sed -i 's/d = raw + (1 - raw) \* (s.set ?? 0);/d = 1;/; s/harm: m.harm \* b + FOUL \* r \* r/harm: 0/' /tmp/s6-108/$K/stuff.js
# 삼키면 그 분에 다 내려간다
sed -i 's/^  return L.map((x) => 1 \/ .*$/  return L.map(() => 1);/' /tmp/s6-109/$K/gut.js
# 모자란 만큼을 그대로 느낀다
sed -i 's/^export const hungry = .*$/export const hungry = (lack) => lack;/; s/^export const thirsty = .*$/export const thirsty = (lack) => lack;/' /tmp/s6-110/$K/gut.js
# 누구나 60kg 의 몸만큼 지닌다
sed -i 's/^export const points = (kg) => /export const points = (_, kg = 60) => /' /tmp/s6-111/$K/body.js
# 기압이 바람도 솟음도 안 바꾼다
sed -i 's/DEEP = 40/DEEP = 1e9/; s/LOW = 11/LOW = 1e9/' /tmp/s6-112/$K/air.js
sed -i 's/M.get(k).alive \&\& d > 0 ? {/false ? {/' /tmp/s6-122/engine/1-world/1-own/bodies.js
sed -i 's/return s + 50 \* v \* v \* v \* v;/return s;/' /tmp/s6-130/$K/sleep.js
sed -i 's/g.breath = under ? .*$/g.breath = 0;/' /tmp/s6-147/engine/2-law/sense/self.js
sed -i 's/^export const LURE = .*$/export const LURE = {};/' /tmp/s6-148/$K/body.js
sed -i 's/if (far < 0.05) return 1;/return 1;/' /tmp/s6-151/engine/1-world/2-from/muffles.js
sed -i 's/for (const \[c, W\] of ground.rushes())/for (const [c, W] of [])/' /tmp/s6-152/engine/1-world/2-from/rushes.js
for n in 108 109 110 111 112 122 130 147 148 151 152; do diff -rq engine /tmp/s6-$n/engine | wc -l | xargs echo $n 달라진 파일; done
