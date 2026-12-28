#!/bin/sh
# 같은 장면을 넣은 엔진과 뺀 엔진에서. s58-both.sh <뺀 것> <장면 파일> [이름 …]
cd "$(dirname "$0")/../.." || exit 1
v=$1; f=$2; shift 2
cp scenes/laws/*.mjs /tmp/s58/$v/scenes/laws/
echo "=== 넣음"; timeout 500 node scenes/laws/$f "$@" 2>&1
echo "=== 뺌($v)"; (cd /tmp/s58/$v && timeout 500 node scenes/laws/$f "$@" 2>&1)
