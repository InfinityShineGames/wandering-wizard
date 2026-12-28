import { by } from './fire.mjs';
const [tired, sleepy, h, d, H] = process.argv.slice(2).map(Number);
const log = []; globalThis.TR = [];
const { w } = by({ tired, sleepy, h, d, H: 0, rest: sleepy > 60 ? 3600 : 30 });
let last = null;
for (let s = 0; s < H * 60; s++) { globalThis.TR = []; w.run(1); const m = w.mind(1);
  if (globalThis.TR.length) { const V = globalThis.TR.filter((q) => q[0] === 'val').sort((a, b) => +b[8] - +a[8]), S = globalThis.TR.filter((q) => q[0] === 'skip');
    console.log(`${s}s`, m.self.pose, 'at', w.at(1).map((x) => x.toFixed(2)).join(','), 'wounds', JSON.stringify(m.self.wounds), '-> doing', m.doing?.what, JSON.stringify(m.doing?.key), JSON.stringify(m.doing?.acts?.map((a) => a.act.do + (a.act.pose ?? '') + (a.for ?? ''))));
    for (const q of V.slice(0, 3)) console.log('    ', q.join(' ')); console.log('    서 있기:', (V.find((q) => q[1] === 'stand' && q[2] === '0.00') ?? S.find((q) => q[1] === 'stand') ?? []).join(' '), '| 건너뜀', S.length, S.slice(0, 2).map((q) => q.join(' ')).join(' ; ')); } }
