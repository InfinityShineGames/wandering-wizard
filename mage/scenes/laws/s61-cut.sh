#!/bin/sh
# 거르는 줄 넷을 지운 사본 /tmp/s61/engine. ENG=/tmp/s61/engine node scenes/laws/s61-….mjs
set -e
D=/tmp/s61; rm -rf $D; mkdir -p $D; cp -r engine package.json $D/; cd $D/engine
python3 - <<'P'
def sub(f,a,b):
    s=open(f,encoding='utf8').read(); assert s.count(a)>=1,(f,a); open(f,'w',encoding='utf8').write(s.replace(a,b))
sub('2-law/puddle.js',"if (things.form(q.k).flows || things.at(q.k, t).p[1]","if (q.k === o.k || wets(q) || things.at(q.k, t).p[1]")
sub('2-law/wet.js'," && o.at.twig === undefined","")
sub('2-law/wet.js',"y > low + 0.004 &&","y > low + 1e-6 &&")
sub('1-world/2-from/bath.js',"x.n > 0.05","x.n > 1e-6")
P
