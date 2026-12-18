// host 단위 시험: 메모리 통로(복사해 넘김 · 받는 쪽이 늦게 붙어도 쌓아 둠) · 3D 뷰 조각(칸 → 겉면)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryLink } from '../host/link.js';
import { createView3d } from '../host/view3d.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATA } from './rig.mjs';
import { root } from './load.mjs';
const LOOK = JSON.parse(readFileSync(join(root, 'view', 'look.json'), 'utf8'));

test('메모리 통로는 메시지를 복사해 넘기고, 받는 쪽이 붙기 전 메시지는 쌓아 둔다', async () => {
  const { engineEnd, viewEnd } = memoryLink(); const msg = { t: 'tick', a: [1] }; engineEnd.send(msg); msg.a.push(2);
  await new Promise((r) => setTimeout(r, 0)); const got = []; viewEnd.onMessage((m) => got.push(m));
  assert.deepEqual(got, [{ t: 'tick', a: [1] }]);
});
test('겉면: 나무 벽 높이 3 → 블록 셋, 맨 위가 다치면 어둡게', () => {
  const v = createView3d(DATA.world.materials, LOOK.surface), s = v.surface([[10, 3, 2, 1, 0, 0]], false);
  const [k, mat, h, rise, ...sh] = s.cols[0];
  assert.deepEqual([k, mat, h, rise, sh.length], [10, 2, 3, 0, 3]); assert.ok(sh[2] < 0.7 && sh[0] >= 0.8);
});
