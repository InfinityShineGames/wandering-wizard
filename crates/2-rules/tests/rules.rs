//! 2-rules 단위 시험 — JS `tests/rules.test.mjs`(ww-js 42f3540)와 같은 장면: 반응 · 유물 · 판 흐름 · 시전.
//!
//! 빈 세계에 마법사와 판을 둔 상태(JS `tests/rig.mjs`의 `rig()`)에서 규칙 함수를 부르고, JS 시험과 같은 값을 본다.

use std::rc::Rc;
use wiz_rules::board::{Board, Keyed, Load, PieceType};
use wiz_rules::control::Ctl;
use wiz_rules::hit::{hurt, HitInfo};
use wiz_rules::spells::{sync_board, use_slot, Aim};
use wiz_rules::units::spawn_unit;
use wiz_rules::{Content, Ev, State};
use wiz_world::actors::ActorId;

/// 레포의 data/*.json(파일을 열지 않고 include_str!로 넣음).
const DATA: [(&str, &str); 19] = [
    ("spells", include_str!("../../../data/spells.json")),
    ("enemies", include_str!("../../../data/enemies.json")),
    ("allies", include_str!("../../../data/allies.json")),
    ("meta", include_str!("../../../data/meta.json")),
    ("missions", include_str!("../../../data/missions.json")),
    ("reactions", include_str!("../../../data/reactions.json")),
    ("relics", include_str!("../../../data/relics.json")),
    ("board", include_str!("../../../data/board.json")),
    ("pieces", include_str!("../../../data/pieces.json")),
    ("shop", include_str!("../../../data/shop.json")),
    ("activities", include_str!("../../../data/activities.json")),
    ("world", include_str!("../../../data/world.json")),
    ("rules", include_str!("../../../data/rules.json")),
    ("places", include_str!("../../../data/places.json")),
    ("requests", include_str!("../../../data/requests.json")),
    ("actions", include_str!("../../../data/actions.json")),
    ("offers", include_str!("../../../data/offers.json")),
    ("knowledge", include_str!("../../../data/knowledge.json")),
    ("progress", include_str!("../../../data/progress.json")),
];

/// 내용 데이터.
fn content() -> Rc<Content> {
    Rc::new(Content::build(|n| DATA.iter().find(|(k, _)| *k == n).map(|(_, s)| *s)).expect("데이터"))
}

/// JS `rig()`: 씨앗 1, 왼쪽 화염 · 오른쪽 번개 · 위 서리, 왼쪽 참나무 지팡이, 마법사는 (22, 22).
fn rig() -> State<Ev> {
    let mut st = State::new(content(), 1);
    let slots = [("w", "fire"), ("e", "zap"), ("n", "frost")];
    let load = Load {
        equip: Keyed(vec![("w".into(), Some("oakstaff".into()))]),
        slots: Keyed(slots.iter().map(|(s, id)| (s.to_string(), Some(id.to_string()))).collect()),
        levels: Keyed(slots.iter().map(|(_, id)| (id.to_string(), 1)).collect()),
        order: slots.iter().map(|(_, id)| id.to_string()).collect(),
    };
    st.g.in_run = true;
    let mut b = Board::new(load);
    b.build(&st.g.c.clone(), 0.0);
    st.g.board = Some(b);
    sync_board(&mut st.g);
    let p = spawn_unit(&mut st.cx(), "wizard", 22.0, 22.0, None, true);
    st.g.player = Some(p);
    st
}

/// 늑대 하나를 (x, z)에 체력 `hp`로.
fn wolf(st: &mut State<Ev>, x: f64, z: f64, hp: f64) -> ActorId {
    spawn_unit(&mut st.cx(), "wolf", x, z, Some(hp), true)
}

/// 개체의 체력.
fn hp(st: &State<Ev>, id: ActorId) -> f64 {
    st.actors.get(id).expect("개체").hp()
}

/// 불타는 적에게 번개: 과부하(폭발 반응)가 둘레 적을 다치게 한다.
#[test]
fn overload() {
    let mut st = rig();
    let a = wolf(&mut st, 25.0, 22.0, 500.0);
    let b = wolf(&mut st, 25.8, 22.0, 500.0);
    // 불을 붙인다(JS `a.st = { burn: 2, dps: 5 }` — 불탐 3초 화염의 피해 0 대신, 반응이 없는 틱 피해로 붙인다).
    let pl = st.g.player;
    hurt(&mut st.cx(), a, 0.0, pl, 0.0, 0.0, Some(&HitInfo { kind: "fire".into(), status: Some("fire"), no_react: true, ..HitInfo::default() }));
    st.g.ev.take();
    hurt(&mut st.cx(), a, 48.0, pl, 0.0, 0.0, Some(&HitInfo::of("zap")));
    let ev: Vec<Ev> = st.g.ev.take().into_iter().map(|e| e.what).collect();
    assert!(ev.iter().any(|e| matches!(e, Ev::Reaction { id, .. } if id == "overload")));
    assert!(ev.iter().any(|e| matches!(e, Ev::Blast { id, .. } if id == "overload")));
    assert!(!st.g.units.status(a).expect("상태").burning(), "재료(불탐)는 지워진다");
    assert!(((500.0 - hp(&st, b)) - 48.0 * 0.8).abs() < 1e-9, "폭발 피해 {}", 500.0 - hp(&st, b));
}

/// 느린 적에게 화염: 증기 ×1.6, 느림이 풀린다, 불이 붙는다.
#[test]
fn steam() {
    let mut st = rig();
    let a = wolf(&mut st, 25.0, 22.0, 500.0);
    st.actors.get_mut(a).expect("늑대").set_slow(2.0);
    let pl = st.g.player;
    hurt(&mut st.cx(), a, 38.0, pl, 0.0, 0.0, Some(&HitInfo { kind: "fire".into(), status: Some("fire"), ..HitInfo::default() }));
    assert!(((500.0 - hp(&st, a)) - 38.0 * 1.6).abs() < 1e-9);
    assert_eq!(st.actors.get(a).expect("늑대").slow(), 0.0);
    assert_eq!(st.g.units.status(a).expect("상태").burn(), 3.0, "화염은 불을 붙인다");
}

/// 유물 줄: 조건이 맞는 것만 걸린다 — 불씨 반지(+12)는 걸리고 거인 사냥꾼(보스 ×2)은 안 걸림.
#[test]
fn relic_row() {
    let mut st = rig();
    let a = wolf(&mut st, 25.0, 22.0, 500.0);
    let pl = st.g.player;
    hurt(&mut st.cx(), a, 0.0, pl, 0.0, 0.0, Some(&HitInfo { kind: "fire".into(), status: Some("fire"), no_react: true, ..HitInfo::default() }));
    let base = hp(&st, a);
    let c = st.g.c.clone();
    st.g.relics.give(&c, "ember", None);
    st.g.relics.give(&c, "giant", None);
    st.g.ev.take();
    hurt(&mut st.cx(), a, 10.0, pl, 0.0, 0.0, Some(&HitInfo::of("frost")));
    assert!(((base - hp(&st, a)) - 22.0).abs() < 1e-9, "{}", base - hp(&st, a));
    let ids: Vec<String> = st.g.ev.take().into_iter().filter_map(|e| if let Ev::Relic { id, .. } = e.what { Some(id) } else { None }).collect();
    assert_eq!(ids, ["ember"]);
}

/// 흐름: 왼쪽 자리 → 위력 젬(◀) → 연발 룬(★위력 칸).
#[test]
fn flow() {
    let mut st = rig();
    let c = st.g.c.clone();
    let b = st.g.board.as_mut().expect("판");
    b.hold_new(PieceType::Gem, "power");
    b.set_hand(1, 2);
    assert!(b.place(&c, 0, 2).is_some());
    b.hold_new(PieceType::Rune, "split");
    b.set_hand(1, 2);
    assert!(b.place(&c, -2, 2).is_some());
    sync_board(&mut st.g);
    let b = st.g.board.as_ref().expect("판");
    let v = serde_json::to_value(b.view(&c)).expect("JSON");
    let keys: Vec<&str> = v["paths"]["w"]["pieces"]
        .as_array()
        .expect("조각")
        .iter()
        .map(|u| u.as_u64().expect("번호"))
        .map(|u| b.pieces().iter().find(|q| u64::from(q.uid()) == u).expect("조각").key())
        .collect();
    assert_eq!(keys, ["power", "split"]);
    assert_eq!(v["paths"]["w"]["sps"][0][1], "pow");
    assert!((v["mods"]["fire"]["mul"].as_f64().expect("mul") - 1.1 * 1.2).abs() < 1e-12);
    assert_eq!(v["mods"]["fire"]["split"], 3.0);
    assert!((b.spell_p(&c, "fire").dmg - b.pulse(&c, "fire").unwrap().at(10.).dmg * 1.32).abs() < 1e-9);
    assert_eq!(b.spell_cost(&c, "fire"), 16.0);
}

/// 화염구 시전: 마나 16을 쓰고 공을 날린다, 쿨타임 동안 다시 누르면 기다림.
#[test]
fn fire_cast() {
    let mut st = rig();
    let i = st.g.board.as_ref().expect("판").order().iter().position(|x| x == "fire").expect("화염") as i64;
    // 화염을 고른 조작 상태(고른 마법이 바뀌면 기다리던 시전을 버리므로 먼저 고른다).
    let ctl = Ctl { armed: i, ..Ctl::default() };
    wiz_rules::control::control(&mut st, Some(&ctl), 0.0);
    use_slot(&mut st, Some(&Aim { x: 26.0, z: 22.0, k: Some(0), wall: false }), true, i);
    assert_eq!(st.g.wiz.mana(), 84.0);
    assert_eq!(st.missiles.balls().len(), 1);
    use_slot(&mut st, Some(&Aim { x: 26.0, z: 23.0, k: Some(0), wall: false }), true, i);
    assert_eq!(st.missiles.balls().len(), 1);
    // 쿨타임이 끝나면 기다리던 시전이 나간다.
    for _ in 0..30 {
        wiz_rules::control::control(&mut st, Some(&ctl), 1.0 / 60.0);
    }
    assert_eq!(st.missiles.balls().len(), 2, "쿨타임 중 첫 누름은 기다렸다 나간다");
}
