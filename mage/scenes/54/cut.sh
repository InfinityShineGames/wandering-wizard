#!/bin/sh
# 「까닭을 모르는 것은 1m 밖이면 덜하다」는 줄만 「어디서나 같다」로 바꾼 엔진 사본으로 온데추움을 다시 돌린다. 사본은 지운다
cd "$(dirname "$0")" && mkdir -p cut/scenes/54 && cp -r ../../engine cut/engine && cp ../../package.json cut/ && cp pairs.mjs cut/scenes/54/
sed -i 's|(1 / (1 + (gap(p, q) / REACH) \* (gap(p, q) / REACH)))|(1)|' cut/engine/2-mind/parts/life.js
cmp -s ../../engine/2-mind/parts/life.js cut/engine/2-mind/parts/life.js && echo '안 바뀌었다'
timeout 100 node cut/scenes/54/pairs.mjs 온데추움
rm -rf cut
