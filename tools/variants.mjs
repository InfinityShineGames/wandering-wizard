// 데이터만 바꾸는 시험의 정의 — 옮긴 수 몇 개를 데이터 사본에서만 바꿔, 같은 입력 줄로 엔진을 돌린다(레포의 data는 그대로).
// 쓰는 곳: tools/gen-variant-cases.mjs(JS 엔진의 메시지 지문을 crates/3-run/tests/variant_cases.json으로 — Rust data_variants.rs가 비교),
//          tests/variants.test.mjs(JS 엔진에서 바꾼 값이 결과를 바꾸는지).
// 입력 줄(steps)은 엔진 상태를 보지 않고 정해 둔다 — 바꾸기 전 데이터와 바꾼 데이터에 같은 줄을 민다.
import { runner, cmd, dbg, frames, cast, WAIT } from './runner.mjs';

/** 데이터 사본에 바꿀 것을 적용한다: { file, path: [칸…], value } */
export function applyChanges(data, changes) {
  const d = JSON.parse(JSON.stringify(data));
  for (const c of changes) {
    let o = d[c.file];
    for (const k of c.path.slice(0, -1)) o = o[k];
    const last = c.path[c.path.length - 1];
    if (!(last in o)) throw new Error(`${c.file}.${c.path.join('.')}: 없는 칸`);
    o[last] = c.value;
  }
  return d;
}

// 시작: 튜토리얼 의뢰를 받고 칸을 넘겨 첫 싸움까지(공격 칸은 진행의 씨앗으로 정해져 판 씨앗과 무관 — 싸움이 시작된 뒤의 next_slot은 무시된다)
const START = [cmd({ cmd: 'hello' }), cmd({ cmd: 'accept', id: 'tut_oak' }), ...[0, 1, 2, 3].map(() => cmd({ cmd: 'next_slot' }))];
const ONLY_FIRE = { spells: { n: null, e: null, s: null, w: 'fire' }, ally: null, equip: { n: null, e: null, s: null, w: 'oakstaff' } };
/** 화염구 한 번(장착이 화염구 하나라 고른 번호 0) */
const FIRE0 = 0;

/** 메시지 줄에서 첫 화염구가 날아간 틱부터 터진 틱까지 */
const flightTicks = (out) => {
  const at = (t) => { const m = out.find((o) => o.ev && o.ev.includes(t)); return m ? m.tick : null; };
  const a = at('ball'), b = at('explode'); return a == null || b == null ? null : b - a;
};

export const VARIANTS = [
  {
    name: 'upgrade_formula',
    what: '강화 공식: wizard.max_hp "100+15*hp" → "120+30*hp" (체력 강화 2단계)',
    changes: [{ file: 'rules', path: ['wizard', 'max_hp'], value: '120+30*hp' }],
    seed: 3, meta: { gold: 0, lv: { hp: 2 }, unl: {}, equip: ['oakstaff'], load: ONLY_FIRE },
    steps: [...START, ...frames(5), cmd({ cmd: 'full' })],
    observe: (R) => ({ '마법사 최대 체력': R.G.player.maxhp }),
  },
  {
    name: 'fireball_speed',
    what: '화염구 빠르기: missiles.ball.speed 15 → 6',
    changes: [{ file: 'rules', path: ['missiles', 'ball', 'speed'], value: 6 }],
    seed: 3, meta: { gold: 0, lv: {}, unl: {}, equip: ['oakstaff'], load: ONLY_FIRE },
    steps: [...START, ...frames(2), ...cast(FIRE0, 30, 22.5), ...frames(40, WAIT)],
    observe: (R) => ({ '화염구가 날아간 틱 수': flightTicks(R.out) }),
  },
  {
    name: 'offense_equip',
    what: '오펜스 장비 확률: offense.equip_p 0.6 → 0 (시작 장비 말고도 가진 장비가 있어 「늘 떨어짐」이 걸리지 않음)',
    changes: [{ file: 'rules', path: ['offense', 'equip_p'], value: 0 }],
    seed: 2, meta: { gold: 0, lv: {}, unl: {}, equip: ['oakstaff', 'stormglove'], load: ONLY_FIRE },
    steps: [...START, ...frames(10), dbg({ op: 'offense' }), ...frames(30), dbg({ op: 'kill_enemies' }), ...frames(5)],
    observe: (R) => ({ '오펜스를 이긴 뒤 화면': R.G.run.phase, '떨어진 장비': R.G.run.found.join(',') || '없음' }),
  },
  {
    name: 'tree_count',
    what: '나무 수: world.trees.max 74 → 10',
    changes: [{ file: 'rules', path: ['world', 'trees', 'max'], value: 10 }],
    seed: 3, meta: { gold: 0, lv: {}, unl: {}, equip: ['oakstaff'], load: ONLY_FIRE },
    steps: [...START, cmd({ cmd: 'full' })],
    observe: (R) => ({ '마을의 나무 수': [...R.G.grid.tree].filter((t) => t > 0).length }),
  },
  {
    name: 'body_open',
    what: '몸 회로 열림 식: board.open "2*body" → "4*body" (몸 회로 강화 2단계)',
    changes: [{ file: 'rules', path: ['board', 'open'], value: '4*body' }],
    seed: 3, meta: { gold: 0, lv: { body: 2 }, unl: {}, equip: ['oakstaff'], load: ONLY_FIRE },
    steps: [...START, cmd({ cmd: 'full' })],
    observe: (R) => ({ '판의 몸 칸 수': R.G.board.cells ? [...R.G.board.cells.values()].filter((c) => c.kind === 'body').length : null }),
  },
];

/** 정의 하나를 데이터 data로 돌린다 → { out(메시지 지문 줄), obs(보이는 결과), ticks } */
export function runVariant(data, v) {
  const R = runner(data, v.seed, v.meta);
  R.run(v.steps);
  return { out: R.out, obs: v.observe(R), ticks: R.G.tick, steps: R.steps };
}

/** 메시지 줄 전체의 지문(메시지마다 종류 · 틱 · 지문을 이어 FNV — Rust 시험도 같은 규칙) */
export function streamPrint(out, fnv) { return fnv(out.map((o) => `${o.step}:${o.tick}:${o.t}:${o.h}`).join('\n')); }
