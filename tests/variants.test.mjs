// 데이터만 바꾸는 시험(JS 엔진): 옮긴 수를 데이터 사본에서만 바꾸면 결과가 바뀐다 — 레포의 data는 그대로. 정의는 tools/variants.mjs.
// Rust 엔진이 같은 사본에서 같은 결과를 내는지는 crates/3-run/tests/data_variants.rs(기대값 variant_cases.json — tools/gen-variant-cases.mjs가 뽑음).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fnv } from '../tools/runner.mjs';
import { VARIANTS, applyChanges, runVariant, streamPrint } from '../tools/variants.mjs';
import { DATA } from './rig.mjs';

/** 정의마다 바꾸기 전 → 바꾼 뒤에 보여야 하는 결과 */
const EXPECT = {
  upgrade_formula: [{ '마법사 최대 체력': 130 }, { '마법사 최대 체력': 180 }],
  fireball_speed: [{ '화염구가 날아간 틱 수': 29 }, { '화염구가 날아간 틱 수': 75 }],
  offense_equip: [{ '오펜스를 이긴 뒤 화면': 'plan', '떨어진 장비': 'irongauntlet' }, { '오펜스를 이긴 뒤 화면': 'plan', '떨어진 장비': '없음' }],
  tree_count: [{ '마을의 나무 수': 74 }, { '마을의 나무 수': 10 }],
  body_open: [{ '판의 몸 칸 수': 12 }, { '판의 몸 칸 수': 16 }],
};
for (const v of VARIANTS) {
  test(`데이터만 바꿈 — ${v.what}`, () => {
    const before = JSON.stringify(DATA);
    const a = runVariant(DATA, v), b = runVariant(applyChanges(DATA, v.changes), v);
    assert.equal(JSON.stringify(DATA), before, '레포 데이터는 그대로');
    assert.deepEqual([a.obs, b.obs], EXPECT[v.name]);
    assert.notEqual(streamPrint(a.out, fnv), streamPrint(b.out, fnv), '메시지 줄이 바뀐다');
  });
}
