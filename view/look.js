import { glyph } from './icons.js';
// 뷰가 쓰는 내용 목록: 엔진이 full 메시지로 보낸 내용 데이터(data/*.json의 값 — 이름 · 설명 · 값 · 모양)에
// 겉모습(view/look.json: 색 · 아이콘 · 픽셀 그림 · 표시 글)을 합친다. 식 계산이나 규칙은 여기 없다(엔진이 계산한 값은 메시지로 온다).
export function catalog(J, look) {
  const L = (k) => look[k] || {};
  const withLook = (list, lk) => Object.fromEntries(Object.entries(list).map(([k, v]) => [k, { ...v, ...(lk[k] || {}) }]));
  const pieces = (list, lk) => Object.fromEntries(Object.entries(list).map(([k, p]) => { const l = lk[k] || {}; return [k, { ...p, col: l.col, art: l.art, tag: (lv) => (l.tags || [])[(lv || 1) - 1] ?? '' }]; }));
  const icons = Object.fromEntries(Object.entries(L('icon')).map(([key,id]) => [key,glyph(id)]));
  const spells = withLook(J.spells.spells, L('spells'));
  for (const spell of Object.values(spells)) spell.icon = glyph(spell.icon);
  return {
    SPELLS: spells, SPELL_MAX: J.spells.max_level,
    ENEMIES: withLook(J.enemies.enemies, L('enemies')), ALLIES: withLook(J.allies.allies, L('allies')),
    RELICS: Object.fromEntries(Object.entries(J.relics.relics).map(([k, r]) => { const l = L('relics')[k] || {}; return [k, { ...r, col: l.col, art: l.art, tag: l.tag }]; })), RELIC_SLOTS: J.relics.slots,
    RUNES: pieces(J.pieces.runes, L('runes')), GEMS: pieces(J.pieces.gems, L('gems')),
    SPECIAL: withLook(J.board.special, L('special')), EQUIPS: withLook(J.board.equips, L('equips')), SIDES: J.board.sides, SIDE_NAME: J.board.side_name,
    REACTIONS: Object.fromEntries(J.reactions.reactions.map((r) => [r.id, { ...r, col: (L('reactions')[r.id] || {}).col }])),
    META: J.meta.upgrades, CHAPTERS: J.missions.chapters, ACTIVITIES: J.activities.activities, SHOP: J.shop,
    ICON: icons, SKINS: look.skins, LABELS: look.labels || {},
  };
}
