#!/bin/sh
# 둘째 감사(검토 58)가 법칙 하나씩을 뺀 엔진을 /tmp/s58b/<이름> 에 만든다. 원본은 건드리지 않는다
cd "$(dirname "$0")/../.." || exit 1
cut() { n=$1; f=$2; shift 2; rm -rf /tmp/s58b/$n; mkdir -p /tmp/s58b/$n/scenes; cp -r engine /tmp/s58b/$n/; cp -r scenes/45 scenes/49 scenes/laws /tmp/s58b/$n/scenes/; cp package.json /tmp/s58b/$n/; sed -i "$@" /tmp/s58b/$n/engine/$f; echo "== $n $(diff -r engine /tmp/s58b/$n/engine | grep -c '^>')줄"; }
# 앞날을 깎는 데서 성미를 뺀다
cut ahead 2-mind/parts/life.js 's/ahead = (m) => DAY \* (2 - 1.6 \* m.nature.성미)/ahead = () => DAY * 1.2/'
# 덕을 돌리는 데서 성미를 뺀다
cut doubt 2-mind/parts/life.js 's/doubt: 1 - 0.8 \* m.nature.성미/doubt: 0.6/g'
