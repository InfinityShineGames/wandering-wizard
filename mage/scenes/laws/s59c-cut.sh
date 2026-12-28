#!/bin/sh
# 법칙 167 · 168 · 169 · 174 · 175 · 176 · 178 을 뺀 사본. sh scenes/laws/s59c-cut.sh → /tmp/s59c/engine. 켜고 끄기는 CUT=167,169 처럼 환경으로 한다. CUT 이 비면 지금 엔진 그대로다
set -e
D=/tmp/s59c; mkdir -p $D; rm -rf $D/engine; cp -r engine package.json $D/
cd $D/engine
python3 - <<'P'
import re
C="(globalThis.process?.env.CUT ?? '').split(',').includes('%s')"
def sub(f,a,b):
    s=open(f,encoding='utf8').read(); assert s.count(a)==1,(f,a,s.count(a)); open(f,'w',encoding='utf8').write(s.replace(a,b))
# 167 하루에 늘 같은 만큼(2.5kg/㎡). 김의 압력도 바람도 볕도 안 읽는다
sub('0-kernel/dry.js',"  const blow = PAN * (1 + GUST * wind);","  if (%s) return 2.5;\n  const blow = PAN * (1 + GUST * wind);"%(C%167))
# 168 드러난 넓이는 늘 제 겉 모두
sub('2-law/wet.js',"    if (o.at.in !== undefined) {\n      const h = things.of(o.at.in),\n        all","    if (%s) return { A: f.skin * o.n, wind: o.at.in !== undefined ? 0 : sky.wind(), glow: o.at.in !== undefined ? 0 : GLOW * sky.sun(t) };\n    if (o.at.in !== undefined) {\n      const h = things.of(o.at.in),\n        all"%(C%168))
# 169 속에서 바로 나온다
sub('2-law/wet.js',"      deep = T * WAVE * SEEP * (film","      deep = %s ? 1e9 : T * WAVE * SEEP * (film"%(C%169))
# 174 손은 늘 같은 힘이고 무게도 다친 것도 안 읽는다
sub('2-law/blow.js',"    return Math.max(0, Math.min(clasp(b","    if (%s) return 240;\n    return Math.max(0, Math.min(clasp(b"%(C%174))
# 175 물은 밀지도 띄우지도 않는다(바람만)
sub('1-world/2-from/currents.js',"    if (ground.water(at.p[0], at.p[2]) > 0)\n      for","    if (ground.water(at.p[0], at.p[2]) > 0 && !%s)\n      for"%(C%175))
# 176 떠 있는 것은 물의 빠르기로만 간다
sub('2-law/drift.js',"    if (from.float.draft(k) === null || !(sunk < 1)) return v;","    if (%s || from.float.draft(k) === null || !(sunk < 1)) return v;"%(C%176))
# 178 흐르는 것도 굳은 것처럼
sub('0-kernel/heat.js',"export const stills = (m) => (m.visc === undefined ? Infinity","export const stills = (m) => (m.visc === undefined || %s ? Infinity"%(C%178))
P
echo 됨
