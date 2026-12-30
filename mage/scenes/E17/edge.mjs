// 검토 85 · 선 그 사람이 그 1초에 쓴 힘. 멀쩡하면 68J, 튀면 2.6e17J. 저장 파일은 lives.mjs river 12분의 것
import fs from 'node:fs'; import { load } from '../../engine/0-land/load.js'; import { build } from '../../engine/3-run/build.js';
const S = JSON.parse(fs.readFileSync('/tmp/r85-river.json')), w = build(load('river'), { strict: true, saved: S.saved }); w.run(8); const k = 3740499318220860; console.log('그 줄을 앞 것으로 돌리면: 쓴 힘', w.bench.own.bodies.read.of(k).burn.J, JSON.stringify(w.bench.own.things.read.of(k).at).slice(0, 300));
