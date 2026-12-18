// Content lists for 늑대 마을의 마법사.
// Adding a spell, enemy, ally, augment, permanent upgrade or stage means adding an entry here;
// the engine (main.js) reads these lists and needs no change unless a new behaviour kind is added.

const ICON = {
  fire: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3-1-5 1-8z"/>',
  zap: '<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
  earth: '<path d="M3 21v-6h6v-6h6v6h6v6zM9 9V3h6v6z"/>',
  frost: '<path d="M11 2h2v7l5-4 1 2-5 4h8v2h-8l5 4-1 2-5-4v7h-2v-7l-5 4-1-2 5-4H2v-2h8L5 7l1-2 5 4z"/>',
  person: '<circle cx="12" cy="6" r="3.4"/><path d="M5.5 21v-6a6.5 6.5 0 0 1 13 0v6z"/>',
  heart: '<path d="M12 21 3 12a5 5 0 0 1 9-6 5 5 0 0 1 9 6z"/>',
  drop: '<path d="M12 2 6 11a6 6 0 1 0 12 0z"/>',
  wall: '<path d="M2 20V6h20v14zm2-10h7V8H4zm9 0h7V8h-7zM4 14h3v-2H4zm5 0h6v-2H9zm8 0h3v-2h-3zM4 18h7v-2H4zm9 0h7v-2h-7z"/>',
};
export { ICON };

/**
 * Spells. kind picks the engine behaviour (fire, zap, frost, earth). stats(level) gives the numbers at a level;
 * unlock is the permanent price in the shop (no unlock: known from the start).
 */
export const SPELLS = {
  fire: { name: '화염구', col: '#ff7a2f', hex: 0xff7a2f, icon: ICON.fire, kind: 'fire', cost: 18, cd: 0.4,
    desc: '날아가 폭발한다. 벽을 부수고 가까운 아군도 휘말린다',
    stats: (l) => ({ dmg: 38 * (1 + 0.25 * (l - 1)), r: 2.2 + 0.25 * (l - 1) }) },
  zap: { name: '번개', col: '#7fe7ff', hex: 0x7fe7ff, icon: ICON.zap, kind: 'zap', cost: 28, cd: 0.7, unlock: 120,
    desc: '내리꽂혀 가까운 적에게 옮겨 간다',
    stats: (l) => ({ dmg: 48 * (1 + 0.25 * (l - 1)), chain: 3 + Math.floor((l - 1) / 2) }) },
  earth: { name: '대지', col: '#d9b072', hex: 0xd9b072, icon: ICON.earth, kind: 'earth', cost: 3, cd: 0.04, unlock: 100,
    desc: '빈 땅을 누르면 돌 블록, 벽을 누르면 부순다. 끌면 이어서',
    stats: (l) => ({ height: 3, breakR: 0.55 + 0.1 * (l - 1) }) },
  frost: { name: '서리', col: '#9be8ff', hex: 0x9be8ff, icon: ICON.frost, kind: 'frost', cost: 22, cd: 0.8, unlock: 220,
    desc: '얼음이 터져 둘레의 적을 느리게 한다',
    stats: (l) => ({ dmg: 14 * (1 + 0.25 * (l - 1)), r: 2 + 0.25 * (l - 1), slow: 2.5 + 0.5 * (l - 1) }) },
};
export const SPELL_MAX = 5;

/** Enemies. ai: melee (closes and bites) or charge (winds up, rushes in a line, breaks blocks it hits). */
export const ENEMIES = {
  wolf: { name: '늑대', hp: 42, speed: 3.5, atk: 9, r: 0.24, bs: 0.82, rig: 'wolf', ai: 'melee', gold: 3 },
  boar: { name: '멧돼지', hp: 85, speed: 2.2, atk: 14, r: 0.3, bs: 0.95, rig: 'boar', ai: 'charge', gold: 6 },
  den: { name: '늑대 굴', hp: 380, speed: 0, atk: 0, r: 0.85, bs: 1, rig: 'den', ai: 'den', gold: 20, fixed: true },
  alpha: { name: '우두머리 늑대', hp: 220, speed: 3.2, atk: 18, r: 0.34, bs: 1.3, rig: 'wolf', ai: 'melee', gold: 30, color: 0x34302e, boss: true },
};

/** Allies. villager lives in the village (losing them all loses the night); the rest are companions chosen before a run (one for now). */
export const ALLIES = {
  villager: { name: '마을 사람', hp: 50, rig: 'human', ai: 'villager' },
  archer: { name: '궁수', hp: 55, atk: 12, range: 9, speed: 2.6, rig: 'human', ai: 'archer', shirt: 0x3f7a32, hair: 0x6b4423, unlock: 150,
    desc: '거리를 두고 활을 쏜다' },
  knight: { name: '기사', hp: 160, atk: 17, speed: 2.8, rig: 'human', ai: 'knight', shirt: 0x9aa4b0, hair: 0x8a8f98, unlock: 300,
    desc: '앞에 서서 적을 막는다. 적이 기사를 먼저 노린다' },
};

/** Permanent upgrades bought with gold on the main screen. body opens body-circuit cells. */
export const META = [
  { id: 'hp', name: '마법사 체력', desc: '최대 체력 +15', max: 10, cost: (l) => 40 + 30 * l },
  { id: 'mana', name: '마나', desc: '최대 마나 +15', max: 10, cost: (l) => 40 + 30 * l },
  { id: 'regen', name: '마나 회복', desc: '마나 회복 +12%', max: 10, cost: (l) => 50 + 35 * l },
  { id: 'power', name: '마력', desc: '마법 피해 +8%', max: 10, cost: (l) => 60 + 40 * l },
  { id: 'town', name: '마을 사람', desc: '마을 사람 체력 +15%', max: 5, cost: (l) => 50 + 40 * l },
  { id: 'body', name: '몸 회로', desc: '몸 회로 칸 2개가 열린다', max: 6, cost: (l) => 80 + 50 * l },
];

/**
 * UI 재질. 장마다 CHAPTERS[].skin으로 고른다. 새 컨셉의 장은 여기 한 항목 + 장의 skin 한 줄이면 된다.
 * panel·chip·play는 12px 픽셀 틀의 색: 외곽선 o, 밝은 면 hi, 가운데 mid, 그늘 lo, 안쪽 in.
 * deco는 모서리 장식 종류('iron' 쇠 · 'gem' 룬 보석 · 'stitch' 바느질; 새 종류는 skin.js에 그림 추가), c1~c3은 장식 색.
 * ink·dim은 틀 안 글자색, back은 창 바탕.
 */
const FIRE = { o: '#3a1406', hi: '#ffc58a', mid: '#ff7a2f', lo: '#b5461a', in: '#ff8838' };

export const SKINS = {
  // 마을 재료: 나무판에 쇠 모서리
  wood: {
    name: '나무와 쇠', ink: '#f6ead2', dim: '#cdb894', back: 'rgba(34,22,14,.9)',
    panel: { o: '#160c06', hi: '#b8814a', mid: '#7a5030', lo: '#43280f', in: '#2b1c11', deco: 'iron', c1: '#8f949c', c2: '#dfe3e8', c3: '#3a3e46' },
    chip: { o: '#160c06', hi: '#a87444', mid: '#6e4729', lo: '#3d240e', in: '#2b1c11' },
    play: { ...FIRE, deco: 'iron', c1: '#8f949c', c2: '#dfe3e8', c3: '#3a3e46' },
  },
  // 마법사의 탑: 돌 틀에 번개색 룬 보석
  stone: {
    name: '돌과 룬', ink: '#eef1f6', dim: '#a9b0bc', back: 'rgba(22,24,30,.9)',
    panel: { o: '#0b0d12', hi: '#aab0ba', mid: '#686d77', lo: '#363a42', in: '#1d2028', deco: 'gem', c1: '#7fe7ff' },
    chip: { o: '#0b0d12', hi: '#9aa0aa', mid: '#5c616b', lo: '#30333a', in: '#1d2028' },
    play: { ...FIRE, deco: 'gem', c1: '#fff2b0' },
  },
  // 마법서: 양피지에 가죽 테두리와 바느질
  paper: {
    name: '양피지와 가죽', ink: '#3b2414', dim: '#7a5a3c', back: '#e9d6a7',
    panel: { o: '#241309', hi: '#a0623a', mid: '#6b3a1e', lo: '#3f210d', in: '#e9d6a7', deco: 'stitch', c1: '#e2c184' },
    chip: { o: '#241309', hi: '#94592f', mid: '#653719', lo: '#3a1e0b', in: '#e9d6a7' },
    play: { ...FIRE, deco: 'stitch', c1: '#ffe2b8' },
  },
};


/**
 * 장과 의뢰. 의뢰 하나 = 런 하나 = 마을 하나. days일 동안 지키고, 마지막 날 밤에는 우두머리가 온다.
 * look은 메인화면 길가에서 보이는 마을의 겉모습(oak·reed·bridge·mushroom·fog·frost, main.js lobbyVillage).
 * lv는 의뢰의 세기, boar는 멧돼지가 나오는지, villagers는 마을 사람 수, reward는 끝까지 지켰을 때 받는 판 밖 금화.
 * night(M, d, weak)은 d일째(1부터) 밤의 디펜스: 웨이브 목록. weak이면(그 전 낮에 오펜스를 했으면) 무리가 30% 줄어든다.
 */
export const CHAPTERS = [
  {
    name: '늑대 숲', skin: 'wood',
    missions: [
      { name: '참나무 마을', look: 'oak', days: 5, lv: 1, villagers: 6, reward: 60 },
      { name: '갈대 마을', look: 'reed', days: 5, lv: 2, villagers: 6, boar: true, reward: 80 },
      { name: '돌다리 마을', look: 'bridge', days: 5, lv: 3, villagers: 7, boar: true, reward: 100 },
      { name: '버섯 마을', look: 'mushroom', days: 5, lv: 4, villagers: 7, boar: true, reward: 120 },
      { name: '안개 마을', look: 'fog', days: 5, lv: 5, villagers: 8, boar: true, reward: 150 },
      { name: '서리 마을', look: 'frost', days: 5, lv: 6, villagers: 8, boar: true, reward: 180 },
    ],
    night(M, d, weak) {
      const waves = [], W = 2 + (d >= 3 ? 1 : 0), k = weak ? 0.7 : 1, last = d === M.days;
      for (let w = 0; w < W; w++) {
        const list = [['wolf', Math.max(1, Math.round((2 + M.lv + d + w * 2) * k))]];
        if (M.boar && d >= 2) list.push(['boar', Math.round((Math.floor((M.lv + d) / 3) + w - 1) * k)]);
        if (last && w === W - 1) list.push(['alpha', M.lv >= 4 ? 2 : 1]);
        waves.push({ list: list.filter((x) => x[1] > 0), from: ['n', 'e', 's', 'w'][(d + w) % 4] });
      }
      return { waves, hpMul: 1 + 0.06 * (M.lv - 1) + 0.04 * (d - 1), boss: last };
    },
  },
];

/**
 * 원소 반응. 적에게 붙은 상태(on) 위에 다른 마법(by)이 맞으면 일어난다.
 * kind: blast(그 자리에서 터져 둘레 r에 이번 피해×k), mult(이번 피해 ×k), vuln(t초 동안 받는 마법 피해 ×k).
 * consume이면 반응 뒤 그 상태가 사라진다. 새 반응은 여기 한 줄, 새 kind만 엔진(main.js reactHit)에 추가.
 */
export const REACTIONS = [
  { id: 'overload', name: '과부하', on: 'burn', by: 'zap', kind: 'blast', k: 0.8, r: 1.7, consume: true, col: '#ffcf5a' },
  { id: 'steam', name: '증기', on: 'chill', by: 'fire', kind: 'mult', k: 1.6, consume: true, col: '#e8f4ff' },
  { id: 'super', name: '초전도', on: 'chill', by: 'zap', kind: 'vuln', k: 1.5, t: 3, consume: false, col: '#a8b8ff' },
];
/** 마법이 맞힌 적에게 남기는 상태. burn: t초 동안 0.5초마다 dps/2 피해, chill: 느려짐(서리의 slow 값을 씀) */
export const SPELL_STATUS = { fire: { burn: { t: 3, dps: 5 } }, frost: { chill: {} } };

/**
 * 유물(발라트로의 조커). 칸은 RELIC_SLOTS개, 피해는 왼쪽 칸부터 차례로 계산된다.
 * mod(c)가 {add:n}이면 지금 값에 더하고, {mul:n}이면 곱한다. 그래서 더하는 유물을 곱하는 유물 앞에 두면 더 세다.
 * c: kind(fire·zap·frost·burn·overload·echo) · tick(지속 피해인가) · burning · chilled · boss · fullHp · reaction · villagers · run
 * shape: 흐름 격자에서 차지하는 칸(없으면 1칸). 나머지 훅: onAcquire/onRemove(api), onWaveEnd(run) → 받는 이번 판 금화, flag(엔진이 읽는 특수 규칙: noFalloff·echo)
 */
export const RELIC_SLOTS = 5;
export const RELICS = {
  ember: { name: '불씨 반지', tag: () => '불', price: 6, col: '#ff9a4a', desc: '불붙은 적에게 맞히는 마법 피해 +12',
    art: ['....#....', '...#h#...', '....#....', '..#####..', '.##...##.', '.#.....#.', '.##...##.', '..#####..', '.........'],
    mod: (c) => (!c.tick && c.burning ? { add: 12 } : null) },
  hunter: { name: '사냥꾼의 표식', price: 7, col: '#e8d9a8', desc: '이번 웨이브에 쓰러뜨린 적마다 마법 피해 +2',
    art: ['..#####..', '.#.....#.', '#..###..#', '#..#h#..#', '#..###..#', '.#.....#.', '..#####..', '.........', '.........'],
    mod: (c) => (!c.tick && c.run.waveKills ? { add: 2 * c.run.waveKills } : null) },
  mason: { name: '석공의 망치', price: 6, shape: [[0, 0], [0, 1]], col: '#d9b072', desc: '돌 블록을 세울 때마다 다음 화염구 피해 +3 (쏘면 처음부터)',
    art: ['.#####...', '.#hhh##..', '.#####...', '...#.....', '...#.....', '...#.....', '...#.....', '...#.....', '.........'],
    mod: (c) => (c.kind === 'fire' && c.run.mason ? { add: 3 * c.run.mason } : null) },
  storm: { name: '폭풍 병', price: 8, shape: [[0, 0], [1, 0]], col: '#ffcf5a', desc: '과부하 피해 ×2',
    art: ['...###...', '....#....', '...#.#...', '..#.h.#..', '.#..h..#.', '.#.h...#.', '.#..h..#.', '..#####..', '.........'],
    mod: (c) => (c.kind === 'overload' ? { mul: 2 } : null) },
  frostheart: { name: '서리 심장', price: 8, col: '#9be8ff', desc: '느려진 적에게 맞히는 마법 피해 ×1.4',
    art: ['.##...##.', '#hh#.#..#', '#h..#...#', '#.......#', '.#.....#.', '..#...#..', '...#.#...', '....#....', '.........'],
    mod: (c) => (c.chilled ? { mul: 1.4 } : null) },
  giant: { name: '거인 사냥꾼', price: 7, shape: [[0, 0], [1, 0], [0, 1], [1, 1]], col: '#ff6a4d', desc: '보스에게 맞히는 마법 피해 ×2',
    art: ['..#####..', '.#######.', '##..#..##', '#h..#..h#', '#########', '.#######.', '.#.#.#.#.', '.........', '.........'],
    mod: (c) => (c.boss ? { mul: 2 } : null) },
  first: { name: '선제 일격', price: 7, shape: [[0, 0], [1, 0]], col: '#f4ecdc', desc: '체력이 가득한 적에게 맞히는 마법 피해 ×1.5',
    art: ['........#', '.......#h', '......#h.', '.....#h..', '#...#h...', '.#.#h....', '..#......', '.#.#.....', '#...#....'],
    mod: (c) => (c.fullHp && !c.tick ? { mul: 1.5 } : null) },
  lantern: { name: '마을의 등불', price: 8, shape: [[0, 0], [1, 0], [1, 1]], col: '#ffd27a', desc: '살아 있는 마을 사람 1명마다 마법 피해 ×1.05',
    art: ['...###...', '..#...#..', '.#######.', '.#hhhhh#.', '.#hh#hh#.', '.#hhhhh#.', '.#######.', '...#.#...', '.........'],
    mod: (c) => (c.villagers ? { mul: Math.pow(1.05, c.villagers) } : null) },
  glass: { name: '유리 지팡이', price: 9, shape: [[0, 0], [1, 0], [2, 0]], col: '#bfefff', desc: '모든 마법 피해 ×1.5. 대신 마법사 최대 체력 -30%',
    art: ['.......#h', '......#h#', '.....###.', '....#....', '...#.....', '..#......', '.#.......', '#........', '.........'],
    mod: () => ({ mul: 1.5 }), onAcquire: (api) => api.scaleWizardHp(0.7), onRemove: (api) => api.scaleWizardHp(1 / 0.7) },
  chain: { name: '연쇄 부적', price: 7, shape: [[0, 0], [0, 1], [1, 1]], col: '#7fe7ff', desc: '번개가 옮겨 가도 피해가 줄지 않는다', flag: 'noFalloff',
    art: ['.##......', '#..#.....', '#..##....', '.####....', '...####..', '....##..#', '....#..#.', '.....##..', '.........'] },
  echo: { name: '메아리 불꽃', price: 8, shape: [[0, 0], [1, 0]], col: '#ff7a2f', desc: '화염구가 터지면 30% 확률로 같은 자리에서 절반 피해로 한 번 더', flag: 'echo',
    art: ['..#...#..', '.##..##..', '.#h#.#h#.', '#hh##hh#.', '#hh##hh#.', '.##..##..', '.........', '.........', '.........'] },
  greed: { name: '탐욕의 주머니', price: 5, col: '#f2d26a', desc: '웨이브가 끝날 때 남은 이번 판 금화 5마다 +1 (최대 +5)',
    art: ['...#.#...', '....#....', '..#####..', '.#hhhhh#.', '#hh###hh#', '#hh#hhhh#', '#hhhh#hh#', '.#######.', '.........'],
    onWaveEnd: (run) => Math.min(5, Math.floor(run.purse / 5)) },
};

/** 웨이브 사이 상점: 룬과 젬을 이번 판 금화로 산다. 판 값은 산 값의 절반 */
export const SHOP = { offers: 4, rerollBase: 2, rerollStep: 1, waveBonus: 4 };

/**
 * 몸 회로. size×size 칸, 가운데가 심장이고 심장의 상하좌우 칸이 마법 자리다.
 * 흐름은 마법 자리에서 바깥쪽으로 나간다. 판 밖 성장(META body)으로 칸이 열린다:
 * 0단계는 심장 둘레 3×3과 네 팔 끝(13칸), 한 단계마다 OPEN_ORDER에서 2칸씩 더 열린다.
 * 좌표는 심장 기준(dx, dy).
 */
export const BODY = {
  size: 5,
  OPEN_ORDER: [[-1, -2], [1, -2], [2, -1], [2, 1], [-1, 2], [1, 2], [-2, -1], [-2, 1], [-2, -2], [2, -2], [2, 2], [-2, 2]],
};
/** 네 방향. 마법 자리와 장비가 붙는 쪽 */
export const SIDES = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
export const SIDE_NAME = { n: '위', e: '오른쪽', s: '아래', w: '왼쪽' };

/**
 * ★ 특수칸. 이 칸에 놓인 조각이 흐름에 걸리면 효과가 더해진다. apply(m, kind)는 룬·젬과 같은 고침 값 m을 고친다.
 * m: mul(피해 곱) · rMul(범위 곱) · costMul(마나 곱) · chainAdd(번개 옮김 수) · split(화염구 나뉨 수) · echo(한 번 더 확률) · add.burn/add.chill
 */
export const SPECIAL = {
  pow: { name: '위력 칸', tag: '×1.2', col: '#ffd27a', desc: '이 칸을 지나는 마법 피해 ×1.2', apply: (m) => { m.mul *= 1.2; } },
  burn: { name: '불씨 칸', tag: '불', col: '#ff7a2f', desc: '이 칸을 지나는 마법에 맞은 적이 불탄다', apply: (m) => { m.add.burn = 1; } },
  wide: { name: '확산 칸', tag: '범위↑', col: '#9be8ff', desc: '이 칸을 지나는 마법 범위 ×1.25', apply: (m) => { m.rMul *= 1.25; } },
  chain: { name: '전도 칸', tag: '+1', col: '#7fe7ff', desc: '이 칸을 지나는 번개가 1번 더 옮겨 간다', apply: (m, k) => { if (k === 'zap') m.chainAdd += 1; } },
  thrift: { name: '절약 칸', tag: '마나↓', col: '#7ab0ff', desc: '이 칸을 지나는 마법 마나 ×0.8', apply: (m) => { m.costMul *= 0.8; } },
};

/**
 * 장비. 장비마다 자기 회로가 있고 몸 회로의 side 쪽 가장자리에 붙는다.
 * cells는 [d, o]: d는 몸 가장자리에서 바깥으로 몇 칸(0이 바로 옆), o는 심장 줄에서 옆으로 몇 칸.
 * special은 [d, o, ★종류]. 장비는 런 안의 오펜스·보스에서 떨어지고, 런이 끝나도 남는다.
 */
export const EQUIPS = {
  oakstaff: { name: '참나무 지팡이', side: 'w', col: '#c89a5a', cells: [[0, 0], [1, 0]], special: [[1, 0, 'pow']] },
  emberstaff: { name: '불씨 지팡이', side: 'w', col: '#ff7a2f', cells: [[0, 0], [1, 0], [2, 0]], special: [[2, 0, 'burn']] },
  frostorb: { name: '서리 오브', side: 'n', col: '#9be8ff', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], special: [[1, 1, 'wide']] },
  sunorb: { name: '햇빛 오브', side: 'n', col: '#ffd27a', cells: [[0, 0], [1, 0], [1, -1]], special: [[1, 0, 'pow']] },
  stormglove: { name: '폭풍 장갑', side: 'e', col: '#7fe7ff', cells: [[0, 0], [1, 0]], special: [[1, 0, 'chain']] },
  irongauntlet: { name: '무쇠 장갑', side: 'e', col: '#aab0ba', cells: [[0, 0], [0, 1], [1, 0]], special: [[0, 1, 'pow']] },
  wellamulet: { name: '샘 목걸이', side: 's', col: '#4b8bff', cells: [[0, -1], [0, 0], [0, 1]], special: [[0, 0, 'thrift']] },
  runeamulet: { name: '룬 목걸이', side: 's', col: '#c39bff', cells: [[0, 0], [1, 0]], special: [[1, 0, 'pow']] },
};
export const START_EQUIP = ['oakstaff'];

/**
 * 끼우는 조각. 모든 조각에 화살표가 있어서, 흐름이 조각을 지나면 화살표 쪽으로 나간다.
 * 룬 = 마법 강화(마법의 성질을 바꿈), 젬 = 수치 강화. 같은 것을 또 사면 합쳐져 단계가 오른다(max까지).
 * shape는 칸 좌표, apply(m, lv, kind)는 위 SPECIAL과 같은 고침 값 m을 고친다. global(r, lv)은 흐름에 안 걸려도 되는 효과.
 */
const P9 = (s) => s.split('/');
export const RUNES = {
  split: { name: '연발 룬', tag: (lv) => (lv > 1 ? '5연발' : '3연발'), shape: [[0, 0], [1, 0]], price: 8, max: 2, col: '#ff9a4a',
    desc: '화염구가 셋으로 나뉘어 날아간다, 하나에 70% (2단계 다섯)',
    art: P9('#.......#/.#.....#./..#...#../...#.#.../....#..../....#..../...###.../..#hhh#../...###...'),
    apply: (m, lv, k) => { if (k === 'fire') m.split = lv > 1 ? 5 : 3; } },
  ember: { name: '불씨 룬', tag: () => '불', shape: [[0, 0]], price: 6, max: 1, col: '#ff7a2f', desc: '맞은 적이 불탄다 (과부하 재료)',
    art: P9('....#..../...##..../...#h#.../..#hh#.../..#hhh#../.#hhhhh#./.#hh#hh#./..#####../.........'),
    apply: (m) => { m.add.burn = 1; } },
  rime: { name: '서리 룬', tag: () => '얼음', shape: [[0, 0]], price: 6, max: 1, col: '#9be8ff', desc: '맞은 적이 2초 느려진다 (증기·초전도 재료)',
    art: P9('....#..../.#..#..#./..#.#.#../...###.../#########/...###.../..#.#.#../.#..#..#./....#....'),
    apply: (m) => { m.add.chill = 1; } },
  conduct: { name: '연쇄 룬', tag: (lv) => (lv > 1 ? '+4' : '+2'), shape: [[0, 0], [0, 1]], price: 6, max: 2, col: '#7fe7ff', desc: '번개가 2번 더 옮겨 간다 (2단계 4번)',
    art: P9('.....##../....##.../...##..../..######./.....##../....##.../...##..../..##...../.........'),
    apply: (m, lv, k) => { if (k === 'zap') m.chainAdd += lv > 1 ? 4 : 2; } },
  echo: { name: '메아리 룬', tag: (lv) => (lv > 1 ? '60%' : '30%'), shape: [[0, 0], [1, 0]], price: 7, max: 2, col: '#ff6a4d', desc: '터진 자리에서 30% 확률로 절반 피해로 한 번 더 (2단계 60%)',
    art: P9('..#...#../.##..##../.#h#.#h#./#hh##hh#./#hh##hh#./.##..##../........./........./.........'),
    apply: (m, lv) => { m.echo = Math.max(m.echo, lv > 1 ? 0.6 : 0.3); } },
};
export const GEMS = {
  power: { name: '위력 젬', tag: (lv) => `+${lv * 10}%`, shape: [[0, 0]], price: 4, max: 5, col: '#ff6a8a', desc: '마법 피해 +10% (단계마다 +10%)',
    art: P9('....#..../...###.../..#hhh#../.#hh#hh#./#hh###hh#/.#hh#hh#./..#hhh#../...###.../....#....'),
    apply: (m, lv) => { m.mul *= 1 + 0.1 * lv; } },
  might: { name: '큰 위력 젬', tag: (lv) => (lv > 1 ? '+50%' : '+25%'), shape: [[0, 0], [0, 1]], price: 8, max: 2, col: '#ff3a5a', desc: '마법 피해 +25% (2단계 +50%)',
    art: P9('...###.../..#hhh#../.#hhhhh#./#hhh#hhh#/#hh###hh#/#hhh#hhh#/.#hhhhh#./..#hhh#../...###...'),
    apply: (m, lv) => { m.mul *= lv > 1 ? 1.5 : 1.25; } },
  wide: { name: '확산 젬', tag: () => '범위↑', shape: [[0, 0], [1, 0]], price: 6, max: 2, col: '#ffd27a', desc: '마법 범위 +30% (2단계 +60%)',
    art: P9('........./#.......#/##.....##/###.#.###/#########/###.#.###/##.....##/#.......#/.........'),
    apply: (m, lv) => { m.rMul *= lv > 1 ? 1.6 : 1.3; } },
  thrift: { name: '절약 젬', tag: () => '마나↓', shape: [[0, 0]], price: 5, max: 2, col: '#7ab0ff', desc: '마법 마나 -25% (2단계 -45%)',
    art: P9('....#..../...###.../..#hhh#../.#hhhhh#./.#hhhhh#./.#hhhhh#./..#hhh#../...###.../.........'),
    apply: (m, lv) => { m.costMul *= lv > 1 ? 0.55 : 0.75; } },
  well: { name: '마나 샘 젬', tag: () => '', shape: [[0, 0], [1, 0], [0, 1], [1, 1]], price: 5, max: 2, col: '#4b8bff', desc: '최대 마나 +30 (2단계 +60). 흐름에 안 걸려도 된다',
    art: P9('........./..#####../.#hhhhh#./#hh#hhhh#/#hhhhhhh#/#hhhh#hh#/.#hhhhh#./..#####../.........'),
    global: (r, lv) => { r.maxManaAdd += lv > 1 ? 60 : 30; } },
};

/** 디펜스 사이 낮에 고르는 활동 */
export const ACTIVITIES = [
  { id: 'offense', name: '오펜스', desc: '늑대 굴을 친다. 다음 유물 후보 +1, 다음 밤 무리 -30%, 장비가 나올 수 있다' },
  { id: 'research', name: '연구', desc: '룬 3개 중 하나를 얻는다' },
  { id: 'training', name: '훈련', desc: '마법이나 동료의 단계를 올린다' },
  { id: 'rest', name: '휴식', desc: '체력을 모두 회복하고, 쓰러진 마을 사람이 돌아온다' },
];
