// 내용은 data/*.json(엔진이 읽는 것)과 view/look.json(겉모습)에 있다.
// 이 파일은 그것을 읽어 game/content.js로 세우고, 지금 게임 코드가 쓰던 이름으로 내보낸다.
// 새 내용은 JSON에 더하고, 새 효과 종류만 content.js의 틀에 더한다.
import { build, FILES } from './content.js';

const get = async (p) => { const r = await fetch(new URL(p, import.meta.url)); if (!r.ok) throw new Error(`${p} 읽기 실패 (${r.status})`); return r.json(); };
const [look, ...files] = await Promise.all(['../view/look.json', ...FILES.map((f) => `../data/${f}.json`)].map(get));
const C = build(Object.fromEntries(FILES.map((f, i) => [f, files[i]])), look);

export const { ICON, SKINS, SPELLS, SPELL_MAX, ENEMIES, ALLIES, META, CHAPTERS, REACTIONS, SPELL_STATUS, RELIC_SLOTS, RELICS, SHOP,
  BODY, SIDES, SIDE_NAME, SPECIAL, EQUIPS, START_EQUIP, RUNES, GEMS, ACTIVITIES } = C;
