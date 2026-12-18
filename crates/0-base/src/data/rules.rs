//! `data/rules.json` — 규칙 수치(엔진만 읽는다 — full 메시지의 content로 뷰에 보내지 않는다). JS `engine/2-rules/content.js`의 `RULES_SHAPE`와 같은 모양.
//!
//! 칸이 빠지거나 꼴이 틀리면 serde가 멈추고(기본값 없음 — `#[serde(default)]`를 두지 않는다), 식은 세울 때 검사([`check`])가 읽는 이름을 본다:
//! 판 밖 강화 식(`wizard` · `units.town_hp` · `board.open`)은 강화 이름(`meta.upgrades`의 id), 파는 값 식은 `price` · `lv`.
//! 시간은 초, 거리는 m, 확률은 0~1. [`Pair`]가 `[기본, 폭]`이면 기본 + 난수 × 폭([`roll`]). 뜻은 파일의 `_doc` 칸에 적혀 있다.

use super::{check_expr, DataError, Formula};
use crate::expr::Value;
use crate::rand::Rand;
use serde::Deserialize;

/// 파일 이름(`data/rules.json`).
pub const FILE: &str = "rules";

/// 수 둘 — `[기본, 폭]` 또는 `[x, z]`.
pub type Pair = [f64; 2];

/// `[기본, 폭]` → 기본 + 난수(0~1) × 폭(JS `roll`).
pub fn roll(r: &mut Rand, p: Pair) -> f64 {
    p[0] + r.next() * p[1]
}

/// 판 밖 강화 단계 → 강화 식이 읽는 값(강화 이름 → 단계, 사지 않은 강화는 0 — JS `levelsEnv`).
pub fn levels_env<'a>(ids: impl Iterator<Item = &'a str>, lv: impl Fn(&str) -> f64) -> Vec<(&'a str, Value)> {
    ids.map(|id| (id, Value::from(lv(id)))).collect()
}

/// 규칙 수치 전체.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Rules {
    /// 마법사.
    pub wizard: WizardRule,
    /// 개체 세우기.
    pub units: UnitsRule,
    /// 몸.
    pub actors: ActorRule,
    /// 피해 한 번.
    pub hit: HitRule,
    /// 상태.
    pub status: StatusRule,
    /// 날아가는 것.
    pub missiles: MissileRule,
    /// 마법 종류마다의 시전 수치.
    pub spells: SpellRule,
    /// 시간 배율.
    pub control: ControlRule,
    /// 판단.
    pub ai: AiRule,
    /// 세계 짓기.
    pub world: WorldRule,
    /// 밤.
    pub night: NightTimes,
    /// 오펜스.
    pub offense: OffenseRule,
    /// 낮.
    pub day: DayRule,
    /// 장착 창.
    pub load: LoadRule,
    /// 몸 회로.
    pub board: BoardRule,
    /// 파는 값.
    pub shop: ShopRule,
}

/// 마법사 — 강화 식과 몸 · 회복.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct WizardRule {
    /// 최대 체력(강화 식).
    pub max_hp: Formula,
    /// 최대 마나(강화 식).
    pub max_mana: Formula,
    /// 마나 회복 배율(강화 식).
    pub regen: Formula,
    /// 마법 피해 배율(강화 식).
    pub power: Formula,
    /// 빠르기.
    pub speed: f64,
    /// 몸 반지름.
    pub r: f64,
    /// 겹친 개체를 밀어낼 때 마법사가 밀리는 몫.
    pub push_give: f64,
    /// 초당 마나 회복(회복 배율을 곱함).
    pub mana_per_s: f64,
    /// 이만큼 안 맞으면 체력이 찬다.
    pub heal_after: f64,
    /// 초당 체력 회복.
    pub heal_per_s: f64,
    /// 쓰러진 뒤 의뢰가 끝나기까지(현실 초).
    pub down_t: f64,
}

/// 개체 세우기.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct UnitsRule {
    /// 개체 데이터에 칸이 없을 때 쓰는 값.
    pub missing: MissingRule,
    /// 적 빠르기에 곱하는 `[기본, 폭]`.
    pub enemy_speed: Pair,
    /// 처음 판단까지 = 난수 × 이 값.
    pub think0: f64,
    /// 마을 사람 체력 배율(강화 식).
    pub town_hp: Formula,
    /// 마을 사람마다.
    pub townsfolk: TownsfolkRule,
    /// 동료 단계 하나마다 체력 · 공격력 +%.
    pub ally_step_pct: f64,
    /// 동료를 부를 때 마법사 둘레로 흩는 폭.
    pub summon_spread: f64,
}

/// 개체 데이터에 칸이 없을 때 쓰는 값(0이 적혀 있으면 0).
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct MissingRule {
    /// 빠르기.
    pub speed: f64,
    /// 공격력.
    pub atk: f64,
    /// 몸 반지름.
    pub r: f64,
    /// 사거리.
    pub range: f64,
    /// 금화.
    pub gold: f64,
}

/// 마을 사람마다 `[기본, 폭]`.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct TownsfolkRule {
    /// 용기.
    pub courage: Pair,
    /// 공격력.
    pub atk: Pair,
    /// 걷는 빠르기.
    pub walk: Pair,
}

/// 몸.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct ActorRule {
    /// 밀림이 줄어드는 빠르기(exp(-값 × 초)).
    pub knock_decay: f64,
    /// 나타나는 개체가 자라는 빠르기(초당).
    pub grow_rate: f64,
    /// 쓰러진 뒤 사라지기까지.
    pub vanish_after: f64,
}

/// 피해 한 번.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct HitRule {
    /// 이만큼 자라기 전에는 안 맞음.
    pub min_grow: f64,
    /// 보스가 밀리는 몫.
    pub boss_knock: f64,
    /// 틱 피해가 이보다 작으면 숫자를 띄우지 않음.
    pub quiet_below: f64,
    /// 맞은 적이 때린 쪽을 노릴 거리.
    pub retarget_d: f64,
    /// 그 확률.
    pub retarget_p: f64,
    /// 폭발 반응이 미는 힘.
    pub blast_knock: f64,
}

/// 상태.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct StatusRule {
    /// 불탐 틱 간격(한 틱 피해 = 초당 피해 × 간격).
    pub burn_every: f64,
    /// 느림에 걸린 개체의 빠르기 배율(공격 간격은 나눔).
    pub slow_k: f64,
    /// 냉기(룬 · ★칸)가 붙이는 느림 시간.
    pub chill_t: f64,
}

/// 날아가는 것.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct MissileRule {
    /// 화염구.
    pub ball: BallRule,
    /// 화살.
    pub arrow: ArrowRule,
}

/// 화염구 — 높이 = `y0 - drop × min(1, 날아간 거리 / 길이)`.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct BallRule {
    /// 빠르기(m/초).
    pub speed: f64,
    /// 처음 높이.
    pub y0: f64,
    /// 다 날 때까지 내려가는 높이.
    pub drop: f64,
    /// 개체에 맞는 거리(몸 반지름에 더함).
    pub r: f64,
    /// 블록 위로 지나갈 여유.
    pub clear: f64,
    /// 벽에 맞으면 물러나 터지는 거리.
    pub back: f64,
}

/// 화살.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct ArrowRule {
    /// 빠르기(m/초).
    pub speed: f64,
    /// 개체에 맞는 거리(몸 반지름에 더함).
    pub r: f64,
    /// 높이.
    pub y: f64,
    /// 사거리에 더해 날아가는 거리.
    pub extra: f64,
}

/// 마법 종류마다의 시전 수치.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct SpellRule {
    /// 마나 값의 바닥.
    pub min_cost: f64,
    /// 번개 · 서리가 닿는 거리.
    pub reach: f64,
    /// 시전 뒤 세계가 흐르는 시간.
    pub action: f64,
    /// 시전 몸짓 시간.
    pub cast_t: f64,
    /// 화염구.
    pub fire: FireRule,
    /// 번개.
    pub zap: ZapRule,
    /// 대지.
    pub earth: EarthRule,
}

/// 화염구.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct FireRule {
    /// 날아가는 길이의 바닥.
    pub min_d: f64,
    /// 날아가는 길이의 천장.
    pub max_d: f64,
    /// 손에서 떨어져 나오는 거리.
    pub out: f64,
    /// 가장자리의 피해 감소.
    pub falloff: f64,
    /// 마법사가 받는 몫(파일의 칸 이름 `self`).
    #[serde(rename = "self")]
    pub self_k: f64,
    /// 미는 힘.
    pub push: f64,
    /// 이 비율 안쪽 나무는 `tree_dmg[0]`, 바깥은 `[1]`.
    pub tree_core: f64,
    /// 나무 피해(안 · 바깥).
    pub tree_dmg: Pair,
    /// 가운데에서 블록 피해.
    pub block_dmg: f64,
    /// 메아리 폭발의 늦음.
    pub echo_t: f64,
    /// 메아리 폭발의 피해 배율.
    pub echo_k: f64,
    /// 나뉜 화염구 사이 각(라디안).
    pub split_a: f64,
    /// 나뉠 때 겨누는 거리의 바닥.
    pub split_min: f64,
    /// 나뉜 화염구 하나의 피해 배율.
    pub split_k: f64,
}

/// 번개.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct ZapRule {
    /// 가리킨 곳에서 첫 대상을 찾는 거리.
    pub pick: f64,
    /// 옮겨 가는 거리.
    pub hop: f64,
    /// 옮겨 갈 때마다 피해 배율.
    pub fall: f64,
    /// 미는 힘.
    pub push: f64,
    /// 아무도 없을 때 맞는 거리.
    pub miss_r: f64,
    /// 아무도 없을 때 피해.
    pub miss_dmg: f64,
    /// 아무도 없을 때 마법사가 받는 피해.
    pub miss_self: f64,
}

/// 대지.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct EarthRule {
    /// 돌 하나 세우기의 마나.
    pub raise_cost: f64,
    /// 블록 하나 부수기의 마나.
    pub break_cost: f64,
    /// 부수는 범위의 여유.
    pub pad: f64,
    /// 나무에 주는 피해.
    pub tree: f64,
    /// 기둥에 주는 피해.
    pub smash: f64,
    /// 닿는 거리.
    pub reach: f64,
    /// 한 번 쓸 때 세계가 흐르는 시간.
    pub action: f64,
    /// 몸짓 시간.
    pub cast_t: f64,
}

/// 시간 배율(가만히 있으면 세계가 멈춘다).
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct ControlRule {
    /// 흐를 때 다가가는 빠르기.
    pub ts_up: f64,
    /// 멈출 때 다가가는 빠르기.
    pub ts_down: f64,
    /// 멈추는 쪽에서 이보다 작으면 0.
    pub ts_stop: f64,
}

/// 판단.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct AiRule {
    /// 어슬렁.
    pub wander: WanderRule,
    /// 도망 지도.
    pub flee: FleeRule,
    /// 늑대 · 멧돼지가 대상을 고름.
    pub hunt: HuntRule,
    /// 마을 사람.
    pub villager: VillagerRule,
    /// 늑대.
    pub melee: MeleeRule,
    /// 멧돼지.
    pub charge: ChargeRule,
    /// 궁수.
    pub archer: ArcherRule,
    /// 기사.
    pub knight: KnightRule,
    /// 굴.
    pub den: DenRule,
}

/// 어슬렁.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct WanderRule {
    /// 쉬는 시간 `[기본, 폭]`.
    pub idle: Pair,
    /// 걸을 곳을 고를 확률.
    pub p: f64,
    /// 걷는 시간 `[기본, 폭]`.
    pub walk: Pair,
}

/// 도망 지도.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct FleeRule {
    /// 다시 만드는 간격.
    pub every: f64,
    /// 위협에서 먼 값의 배율.
    pub k: f64,
    /// 위협에서 먼 값의 천장.
    pub cap: f64,
}

/// 늑대 · 멧돼지가 대상을 고름.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct HuntRule {
    /// 물러날 체력 비율.
    pub retreat_hp: f64,
    /// 물러나는 시간.
    pub retreat_t: f64,
    /// 보는 거리.
    pub sight: f64,
    /// 이보다 멀면 벽 너머를 못 봄.
    pub blind: f64,
    /// 점수: 다친 정도 가중치.
    pub w_hurt: f64,
    /// 점수: 지금 대상 가중치.
    pub w_keep: f64,
    /// 점수: 기사 가중치.
    pub w_knight: f64,
    /// 기사 가중치가 붙는 거리.
    pub knight_d: f64,
}

/// 마을 사람.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct VillagerRule {
    /// 판단 간격 `[기본, 폭]`.
    pub think: Pair,
    /// 위협을 보는 거리.
    pub sight: f64,
    /// 이 안의 적은 보지 않아도 위협.
    pub near: f64,
    /// 편을 세는 거리.
    pub ally_r: f64,
    /// 마을 사람 한 명의 편 값.
    pub ally_w: f64,
    /// 그 밖 동료의 편 값.
    pub fighter_w: f64,
    /// 마법사를 편으로 세는 거리.
    pub wiz_r: f64,
    /// 마법사의 편 값.
    pub wiz_w: f64,
    /// 점수의 가중치.
    pub score: ScoreRule,
    /// 싸울 점수의 역치.
    pub bar: BarRule,
    /// 위협이 사라진 뒤 경계하는 시간.
    pub calm: f64,
    /// 대상과 몸 사이에 더하는 닿는 거리.
    pub reach: f64,
    /// 다가갈 때 덜 가는 몫.
    pub reach_in: f64,
    /// 싸우러 가는 빠르기.
    pub fight_speed: f64,
    /// 공격 간격 `[기본, 폭]`.
    pub atk_cd: Pair,
    /// 공격력 배율 `[기본, 폭]`.
    pub dmg: Pair,
    /// 미는 힘.
    pub knock: f64,
    /// 도망 빠르기.
    pub flee_speed: f64,
    /// 도망 지도를 내다보는 걸음.
    pub flee_look: f64,
    /// 갈 곳이 없을 때 궁지에 몰리는 거리.
    pub corner_d: f64,
    /// 궁지 시간.
    pub cornered: f64,
    /// 궁지에서 다음 판단까지.
    pub corner_think: f64,
    /// 경계할 때 걷는 빠르기 배율.
    pub wary_walk: f64,
    /// 경계할 때 어슬렁 거리.
    pub wary_r: f64,
    /// 쉴 때 어슬렁 거리.
    pub idle_r: f64,
}

/// 마을 사람 점수의 가중치.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct ScoreRule {
    /// 편.
    pub ally: f64,
    /// 위협(하나 넘는 만큼).
    pub threat: f64,
    /// 체력 비율.
    pub hp: f64,
    /// 체력 비율의 기준.
    pub hp0: f64,
}

/// 마을 사람이 싸울 점수의 역치(지금 상태마다).
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct BarRule {
    /// 싸우는 중.
    pub fight: f64,
    /// 도망치는 중.
    pub flee: f64,
    /// 그 밖.
    pub idle: f64,
}

/// 늑대.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct MeleeRule {
    /// 판단 간격 `[기본, 폭]`.
    pub think: Pair,
    /// 물러날 때 상대를 보는 거리.
    pub retreat_r: f64,
    /// 물러나는 걸음.
    pub retreat_step: f64,
    /// 물러나는 빠르기.
    pub retreat_speed: f64,
    /// 닿는 거리.
    pub reach: f64,
    /// 다가갈 때 덜 가는 몫.
    pub reach_in: f64,
    /// 공격 간격 `[기본, 폭]`.
    pub atk_cd: Pair,
    /// 공격력 배율 `[기본, 폭]`.
    pub dmg: Pair,
    /// 미는 힘.
    pub knock: f64,
    /// 어슬렁 빠르기.
    pub wander_speed: f64,
    /// 어슬렁 거리.
    pub wander_r: f64,
}

/// 멧돼지.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct ChargeRule {
    /// 판단 간격.
    pub think: f64,
    /// 돌진하는 거리 `[가까운 끝, 먼 끝]`.
    pub charge_d: Pair,
    /// 보임 검사의 몸 배율.
    pub los: f64,
    /// 돌진 전 버티는 시간.
    pub windup: f64,
    /// 돌진 시간.
    pub charge_t: f64,
    /// 돌진 빠르기.
    pub charge_speed: f64,
    /// 돌진 쿨타임.
    pub cool: f64,
    /// 앞을 보는 거리(몸에 더함).
    pub probe: f64,
    /// 부딪힐 때 피해.
    pub ram: RamRule,
    /// 부딪힌 뒤 기절.
    pub stun: f64,
    /// 돌진에 닿는 거리(몸에 더함).
    pub gore_r: f64,
    /// 돌진 피해 배율.
    pub gore_k: f64,
    /// 돌진이 미는 힘.
    pub gore_knock: f64,
    /// 닿는 거리.
    pub reach: f64,
    /// 공격 간격.
    pub atk_cd: f64,
    /// 미는 힘.
    pub knock: f64,
    /// 어슬렁 빠르기.
    pub wander_speed: f64,
    /// 어슬렁 거리.
    pub wander_r: f64,
}

/// 멧돼지가 부딪힐 때 피해.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct RamRule {
    /// 나무.
    pub tree: f64,
    /// 앞 기둥.
    pub col: f64,
    /// 옆 기둥.
    pub side: f64,
}

/// 궁수.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct ArcherRule {
    /// 판단 간격.
    pub think: f64,
    /// 사거리에 더해 적을 찾는 거리.
    pub sight_add: f64,
    /// 대상이 없으면 마법사를 따라가는 거리.
    pub follow: f64,
    /// 이보다 가까우면 물러남.
    pub kite: f64,
    /// 공격 간격 `[기본, 폭]`.
    pub atk_cd: Pair,
    /// 화살 피해 배율 `[기본, 폭]`.
    pub dmg: Pair,
    /// 화살이 미는 힘.
    pub knock: f64,
    /// 어슬렁 빠르기.
    pub wander_speed: f64,
    /// 어슬렁 거리.
    pub wander_r: f64,
}

/// 기사.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct KnightRule {
    /// 판단 간격.
    pub think: f64,
    /// 적을 찾는 거리.
    pub sight: f64,
    /// 대상이 없으면 마법사를 따라가는 거리.
    pub follow: f64,
    /// 닿는 거리.
    pub reach: f64,
    /// 다가갈 때 덜 가는 몫.
    pub reach_in: f64,
    /// 공격 간격.
    pub atk_cd: f64,
    /// 공격력 배율 `[기본, 폭]`.
    pub dmg: Pair,
    /// 미는 힘.
    pub knock: f64,
    /// 어슬렁 빠르기.
    pub wander_speed: f64,
    /// 어슬렁 거리.
    pub wander_r: f64,
}

/// 굴.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct DenRule {
    /// 새끼를 내보내는 거리.
    pub spawn_r: f64,
}

/// 세계 짓기.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct WorldRule {
    /// 마을 모양의 씨앗.
    pub seed: f64,
    /// 집 둘레에 나무를 두지 않는 폭(0.5 m 칸).
    pub house_clear: f64,
    /// 이 너비(m) 이상인 집은 맞은편에도 문.
    pub back_door_w: f64,
    /// 폐허.
    pub ruin: RuinRule,
    /// 나무.
    pub trees: TreeRule,
}

/// 폐허.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct RuinRule {
    /// 칸이 빌 확률(난수가 이 값 이하이면 빈다).
    pub gap: f64,
    /// 기둥 높이 `[기본, 폭(정수로 버림)]`.
    pub h: Pair,
}

/// 나무.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct TreeRule {
    /// 심어 보는 횟수.
    pub tries: f64,
    /// 최대 수.
    pub max: f64,
    /// 세계 가장자리 폭(m).
    pub edge: f64,
    /// 가운데 십자 길의 폭(m).
    pub road: f64,
    /// 가운데에서 이 비율 안쪽은 없음.
    pub inner: f64,
    /// 설 확률 `p[0] + e² × p[1]`.
    pub p: Pair,
    /// 체력.
    pub hp: f64,
    /// 화염구가 걸리는 높이(m).
    pub height: f64,
}

/// 밤.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct NightTimes {
    /// 밤이 시작하고 첫 웨이브까지(현실 초).
    pub first_wave: f64,
    /// 웨이브의 첫 출현까지.
    pub spawn_first: f64,
    /// 출현 간격 `[기본, 폭]`.
    pub spawn_every: Pair,
    /// 나오는 자리.
    pub edge: EdgeRule,
    /// 마법사 자리 `[x, z]`.
    pub player: Pair,
    /// 마을 사람 자리 x · z `[기본, 폭]`.
    pub villagers: Pair,
}

/// 나오는 자리 — 가장자리를 따라 양 끝 `along`만큼 빼고, 안쪽으로 `in`.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct EdgeRule {
    /// 가장자리 양 끝에서 빼는 폭.
    pub along: f64,
    /// 안쪽으로 `[기본, 폭]`.
    #[serde(rename = "in")]
    pub inward: Pair,
}

/// 오펜스(늑대 굴).
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct OffenseRule {
    /// 마법사 자리 `[x, z]`.
    pub player: Pair,
    /// 굴 자리 `[x, z]`.
    pub lair: Pair,
    /// 굴이 처음 새끼를 내보내기까지.
    pub lair_first: f64,
    /// 지키는 적 자리.
    pub guards: GuardRule,
    /// 이기면 다음 유물 후보에 더하는 수.
    pub relic_bonus: f64,
    /// 장비가 떨어질 확률.
    pub equip_p: f64,
}

/// 지키는 적 자리 — x = `at[0]` + 난수 × `span[0]`, z = `at[1]` + 난수 × `span[1]`.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct GuardRule {
    /// 기준 `[x, z]`.
    pub at: Pair,
    /// 폭 `[x, z]`.
    pub span: Pair,
}

/// 낮.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct DayRule {
    /// 유물 후보 수.
    pub relic_choices: f64,
    /// 연구.
    pub research: ResearchRule,
    /// 훈련할 것이 없을 때 최대 마나 더함.
    pub train_mana: f64,
    /// 떨어질 장비가 없을 때 받는 금화.
    pub equip_gold: f64,
}

/// 연구.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct ResearchRule {
    /// 룬 후보 수.
    pub offers: f64,
    /// 무료로 받는 수.
    pub free: f64,
}

/// 장착 창.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct LoadRule {
    /// 한 번에 장착하는 마법의 최대.
    pub max_spells: f64,
}

/// 몸 회로.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct BoardRule {
    /// 심장 둘레로 처음부터 열린 칸의 폭.
    pub core: f64,
    /// 강화로 더 열리는 칸 수(강화 식).
    pub open: Formula,
}

/// 파는 값.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct ShopRule {
    /// 룬 · 젬(`price`, `lv`).
    pub piece_sell: Formula,
    /// 유물(`price`).
    pub relic_sell: Formula,
}

/// 파는 값 식이 읽는 값.
const PIECE_SELL_VARS: [&str; 2] = ["price", "lv"];
/// 유물 파는 값 식이 읽는 값.
const RELIC_SELL_VARS: [&str; 1] = ["price"];

/// 식들을 검사한다. `ups`: 판 밖 강화 이름들(강화 식이 읽는 값).
pub(super) fn check(r: &Rules, ups: &[&str]) -> Result<(), DataError> {
    let w = &r.wizard;
    for (at, f) in [
        ("rules.wizard.max_hp", &w.max_hp),
        ("rules.wizard.max_mana", &w.max_mana),
        ("rules.wizard.regen", &w.regen),
        ("rules.wizard.power", &w.power),
        ("rules.units.town_hp", &r.units.town_hp),
        ("rules.board.open", &r.board.open),
    ] {
        check_expr(at, f, ups)?;
    }
    check_expr("rules.shop.piece_sell", &r.shop.piece_sell, &PIECE_SELL_VARS)?;
    check_expr("rules.shop.relic_sell", &r.shop.relic_sell, &RELIC_SELL_VARS)
}
