#!/bin/sh
# 막는 줄을 푼 엔진 사본을 만든다. 쓰는 법: sh cut.sh <둘 폴더> 흐름|벰|문질림|몸 … → ENG=<폴더> node <번호>.mjs <경우>
set -e
D=$1; shift; H=$(cd "$(dirname "$0")/../../.." && pwd); rm -rf "$D"; cp -r "$H/engine" "$D"
for c in "$@"; do python3 - "$D" "$c" <<'P'
import sys, json
D, c = sys.argv[1:]
def sub(p, a, b):
    p = D + '/' + p; t = open(p).read(); assert a in t, (p, a); open(p, 'w').write(t.replace(a, b, 1))
if c == '흐름':
    M = 'truth.mats[%s.mat]'
    sub('2-law/puddle.js', 'truth.mats[kinds[o.kind].mat].boils;', '(truth.mats[kinds[o.kind].mat].boils || truth.mats[kinds[o.kind].mat].visc !== undefined);')
    sub('2-law/leak.js', '!truth.mats[K.mat].boils)', '!(truth.mats[K.mat].boils || truth.mats[K.mat].visc !== undefined))')
    sub('1-world/2-from/falls.js', 'truth.mats[known.kinds[o.kind].mat].boils !== undefined,', '(truth.mats[known.kinds[o.kind].mat].boils ?? truth.mats[known.kinds[o.kind].mat].visc) !== undefined,')
    sub('1-world/2-from/sunk.js', 'mat(o.kind).boils !== undefined;', '(mat(o.kind).boils ?? mat(o.kind).visc) !== undefined;')
    for l in ['brook', 'hill', 'river', 'sky']:
        p = f'{D}/0-land/{l}/truth.json'; d = json.load(open(p)); d['mats']['날것']['visc'] = 0.01; json.dump(d, open(p, 'w'), ensure_ascii=False)
if c == '벰':
    sub('2-law/harm.js', 'from.now(k, x.i, { grain }));', 'from.now(k, x.i, { grain, cut: Math.min(1, ...from.nicks(k).map((n) => n[1])) }));')
    sub('2-law/harm.js', "'from.now',", "'from.now', 'from.nicks',")
    sub('2-law/strain.js', 'things.form(k).parts.length > 1 || things.form(k).flows || bodies.of(k)', 'things.form(k).flows || bodies.of(k)')
if c == '문질림':
    W = ' * (1 - 0.6 * Math.min(1, things.of(k).s.wet ?? 0));'
    sub('1-world/2-from/hold.js', 'truth.kinds[things.of(k).kind]?.rub ?? RUB;', '(truth.kinds[things.of(k).kind]?.rub ?? RUB)' + W)
    sub('1-world/2-from/motion.js', 'truth.kinds[things.of(k).kind]?.rub ?? 0.6;', '(truth.kinds[things.of(k).kind]?.rub ?? 0.6)' + W)
if c == '몸':
    sub('2-law/strain.js', 'if (OF.has(k) || !solidly(k) || bodies.of(k)) continue;', 'if (OF.has(k) || !solidly(k)) continue;')
    sub('2-law/strain.js', 'r.moves[i] && !bodies.of(k)', 'r.moves[i]')
P
done
