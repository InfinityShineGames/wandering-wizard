//! 틀 — 코드가 아는 효과 종류와 식이 읽을 수 있는 이름의 목록(JS `game/content.js`의 `EFFECT` · `GLOBAL` · `RELIC_KIND` · `FLAGS` · 반응 종류 ·
//! 읽을 수 있는 값 목록과 같다). 새 종류는 여기와 그것을 적용하는 코드(2-rules)에 함께 더하고, 새 내용은 데이터에 더한다.

/// 마법 하나에 거는 효과 종류(JS `EFFECT`).
pub const EFFECT_KINDS: [&str; 8] = ["mul", "burn", "chill", "range", "chain", "cost", "split", "echo"];
/// 그 가운데 값을 받지 않는 종류(JS에서 값을 쓰지 않는 것). 나머지는 값이 없으면 세울 때 멈춘다.
pub const EFFECT_NO_VALUE: [&str; 2] = ["burn", "chill"];
/// 판 전체에 거는 효과 종류(JS `GLOBAL`).
pub const GLOBAL_KINDS: [&str; 1] = ["max_mana"];
/// 유물의 효과 종류(JS `RELIC_KIND`): 피해 계산 때(add · mul), 얻고 잃을 때(max_hp), 웨이브가 끝날 때(wave_gold).
pub const RELIC_KINDS: [&str; 4] = ["add", "mul", "max_hp", "wave_gold"];
/// 유물의 규칙 이름(JS `FLAGS`).
pub const RELIC_FLAGS: [&str; 2] = ["noFalloff", "echo"];
/// 반응 종류.
pub const REACTION_KINDS: [&str; 3] = ["blast", "mult", "vuln"];

/// 마법 능력치 식이 읽는 값.
pub const SPELL_VARS: [&str; 1] = ["lv"];
/// 강화 값 식이 읽는 값.
pub const META_VARS: [&str; 1] = ["lv"];
/// 밤 전체 식(웨이브 수 · 체력 배율)이 읽는 값.
pub const NIGHT_BASE_VARS: [&str; 2] = ["lv", "day"];
/// 웨이브마다의 식(나오는 쪽 · 마릿수 · 조건)이 읽는 값(JS `NV`).
pub const NIGHT_VARS: [&str; 7] = ["lv", "day", "w", "k", "boar", "last", "waves"];
/// 유물 효과 식이 읽는 값(JS `RELIC_VARS`).
pub const RELIC_VARS: [&str; 10] = ["kind", "tick", "burning", "chilled", "boss", "fullHp", "villagers", "waveKills", "mason", "purse"];
/// 조각 · 특수 칸 효과 식이 읽는 값.
pub const PIECE_VARS: [&str; 2] = ["lv", "kind"];
