#!/bin/sh
# 법칙 하나씩을 뺀 엔진을 /tmp/s59a/<이름> 에 만든다. 원본은 건드리지 않는다
cd "$(dirname "$0")/../.." || exit 1
cut() { n=$1; f=$2; shift 2; rm -rf /tmp/s59a/$n; mkdir -p /tmp/s59a/$n; cp -r engine package.json /tmp/s59a/$n/; sed -i "$@" /tmp/s59a/$n/engine/$f; echo "== $n $(diff -r engine /tmp/s59a/$n/engine | grep -c '^>')줄"; }
cut no155 1-world/2-from/works.js 's/crush: f.flows \&\& m.bond/crush: 0 \&\& f.flows \&\& m.bond/'
sed -i 's/^export const fineness = (was, work, bond) => {/&\n  return was;/' /tmp/s59a/no155/engine/0-kernel/mash.js
cut no156 0-kernel/mash.js 's/^export const pasty = (s) => .*/export const pasty = () => 0;/'
cut no157 1-world/1-own/things.js 's/return K.flows \&\& o.shape ? Math.max(300, 3 \* read.stands(k)) : /return /'
cut no158 1-world/1-own/things.js 's/K.flows \&\& o.s?.fine ? v + holds(sizeOf(o)) - holds(grainOf(o.kind)) : v/v/'
sed -i 's/const quick = o.s.fine ? .*;$/const quick = 1;/' /tmp/s59a/no158/engine/2-law/wet.js
cut no159 1-world/2-from/works.js 's/const run = w ? null : mill(k, act);/const run = null;/'
cut no161 0-kernel/stuff.js 's/ \* (1 - HUMUS),/ * 0,/'
