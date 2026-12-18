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
  alpha: { name: '우두머리 늑대', hp: 220, speed: 3.2, atk: 18, r: 0.34, bs: 1.3, rig: 'wolf', ai: 'melee', gold: 30, color: 0x34302e, boss: true },
};

/** Allies. villager lives in the village (losing them all loses the stage); the rest join through augments. */
export const ALLIES = {
  villager: { name: '마을 사람', hp: 50, rig: 'human', ai: 'villager' },
  archer: { name: '궁수', hp: 55, atk: 12, range: 9, speed: 2.6, rig: 'human', ai: 'archer', shirt: 0x3f7a32, hair: 0x6b4423, unlock: 150,
    desc: '거리를 두고 활을 쏜다' },
  knight: { name: '기사', hp: 160, atk: 17, speed: 2.8, rig: 'human', ai: 'knight', shirt: 0x9aa4b0, hair: 0x8a8f98, unlock: 300,
    desc: '앞에 서서 적을 막는다. 적이 기사를 먼저 노린다' },
};

/** Permanent upgrades bought with gold between stages. */
export const META = [
  { id: 'hp', name: '마법사 체력', desc: '최대 체력 +15', max: 10, cost: (l) => 40 + 30 * l },
  { id: 'mana', name: '마나', desc: '최대 마나 +15', max: 10, cost: (l) => 40 + 30 * l },
  { id: 'regen', name: '마나 회복', desc: '마나 회복 +12%', max: 10, cost: (l) => 50 + 35 * l },
  { id: 'power', name: '마력', desc: '마법 피해 +8%', max: 10, cost: (l) => 60 + 40 * l },
  { id: 'town', name: '마을 사람', desc: '마을 사람 체력 +15%', max: 5, cost: (l) => 50 + 40 * l },
];

/**
 * Augments offered after each wave, three at a time. Each candidate says when it can appear (ok), how likely
 * (w) and what it does through the engine's api: addSpell, levelSpell, spawnAlly, addMaxMana, mulRegen,
 * addWizardHp, healVillagers, repairWalls.
 */
export function augmentPool(run, meta) {
  const out = [];
  for (const [id, s] of Object.entries(SPELLS)) {
    const lv = run.spells[id];
    if (lv && lv < SPELL_MAX)
      out.push({ key: 'up-' + id, title: `${s.name} ${lv + 1}단계`, desc: upDesc(id, lv), col: s.col, icon: s.icon, w: 3, apply: (api) => api.levelSpell(id) });
    if (!lv && (!s.unlock || meta.unl[id]))
      out.push({ key: 'new-' + id, title: `새 마법: ${s.name}`, desc: s.desc, col: s.col, icon: s.icon, w: 4, apply: (api) => api.addSpell(id) });
  }
  for (const [id, a] of Object.entries(ALLIES))
    if (a.unlock && meta.unl[id])
      out.push({ key: 'ally-' + id, title: `동료: ${a.name}`, desc: a.desc + ' (이번 판 동안)', col: '#f2dcae', icon: ICON.person, w: 3, apply: (api) => api.spawnAlly(id) });
  out.push(
    { key: 'mana', title: '마나 샘', desc: '최대 마나 +20', col: '#7ab0ff', icon: ICON.drop, w: 2, apply: (api) => api.addMaxMana(20) },
    { key: 'regen', title: '빠른 회복', desc: '마나 회복 +25%', col: '#7ab0ff', icon: ICON.drop, w: 2, apply: (api) => api.mulRegen(1.25) },
    { key: 'body', title: '단단한 몸', desc: '마법사 최대 체력 +25, 모두 회복', col: '#ff8a7a', icon: ICON.heart, w: 2, apply: (api) => api.addWizardHp(25) },
    { key: 'heal', title: '마을의 안식', desc: '살아 있는 마을 사람을 모두 회복', col: '#8ee07a', icon: ICON.heart, w: 2, apply: (api) => api.healVillagers() },
    { key: 'walls', title: '돌벽 보강', desc: '마을 집 벽을 모두 다시 쌓는다', col: '#d9b072', icon: ICON.wall, w: 1.5, apply: (api) => api.repairWalls() },
  );
  return out;
}
function upDesc(id, lv) {
  const a = SPELLS[id].stats(lv), b = SPELLS[id].stats(lv + 1);
  if (id === 'fire') return `피해 ${Math.round(a.dmg)} → ${Math.round(b.dmg)}, 폭발 반지름 ${a.r.toFixed(1)} → ${b.r.toFixed(1)} m`;
  if (id === 'zap') return `피해 ${Math.round(a.dmg)} → ${Math.round(b.dmg)}, 옮겨 가는 수 ${a.chain} → ${b.chain}`;
  if (id === 'frost') return `피해 ${Math.round(a.dmg)} → ${Math.round(b.dmg)}, 느려지는 시간 ${a.slow} → ${b.slow}초`;
  return `부수는 반지름 ${a.breakR.toFixed(2)} → ${b.breakR.toFixed(2)} m`;
}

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


/** Chapters and their stages. stage(n) builds stage n (from 1): its waves, villagers and clear reward. */
export const CHAPTERS = [
  {
    name: '늑대 숲', count: 10, skin: 'wood',
    stage(n) {
      const waves = [], W = 2 + Math.floor((n + 1) / 3);
      for (let w = 0; w < W; w++) {
        const list = [['wolf', 3 + n + w * 2]];
        if (n >= 3) list.push(['boar', Math.floor((n - 1) / 2) + w - 1]);
        if (w === W - 1 && n % 5 === 0) list.push(['alpha', n / 5]);
        waves.push({ list: list.filter((x) => x[1] > 0), from: ['n', 'e', 's', 'w'][(n + w) % 4] });
      }
      return { name: `1-${n}`, waves, villagers: 6 + Math.min(4, Math.floor(n / 3)), gold: 20 + n * 8 };
    },
  },
];
