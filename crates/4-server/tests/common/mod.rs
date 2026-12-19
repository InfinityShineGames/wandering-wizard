//! 시험들이 함께 쓰는 도구 — 레포의 data/*.json(파일을 열지 않고 include_str!로 넣음)과 그것으로 세운 내용 데이터.
#![allow(dead_code)] // 시험 파일마다 쓰는 도구가 다르다.

use wiz_server::engine::GameData;

/// 레포의 data/*.json — (파일 이름, 글자), JS `FILES` 차례.
pub const DATA: [(&str, &str); 19] = [
    ("spells", include_str!("../../../../data/spells.json")),
    ("enemies", include_str!("../../../../data/enemies.json")),
    ("allies", include_str!("../../../../data/allies.json")),
    ("meta", include_str!("../../../../data/meta.json")),
    ("missions", include_str!("../../../../data/missions.json")),
    ("reactions", include_str!("../../../../data/reactions.json")),
    ("relics", include_str!("../../../../data/relics.json")),
    ("board", include_str!("../../../../data/board.json")),
    ("pieces", include_str!("../../../../data/pieces.json")),
    ("shop", include_str!("../../../../data/shop.json")),
    ("activities", include_str!("../../../../data/activities.json")),
    ("world", include_str!("../../../../data/world.json")),
    ("rules", include_str!("../../../../data/rules.json")),
    ("places", include_str!("../../../../data/places.json")),
    ("requests", include_str!("../../../../data/requests.json")),
    ("actions", include_str!("../../../../data/actions.json")),
    ("offers", include_str!("../../../../data/offers.json")),
    ("knowledge", include_str!("../../../../data/knowledge.json")),
    ("progress", include_str!("../../../../data/progress.json")),
];

/// 레포의 view/look.json(겉모습 — 3D 뷰 조각의 겉면 밝기).
pub const LOOK: &str = include_str!("../../../../view/look.json");

/// 레포의 겉면 밝기.
pub fn surface() -> wiz_server::view3d::Surface {
    wiz_server::view3d::Surface::from_look(LOOK).unwrap_or_else(|e| panic!("{e}"))
}

/// 레포 데이터로 세운 내용 데이터.
pub fn data() -> GameData {
    GameData::from_texts(DATA.iter().map(|(n, s)| (n.to_string(), s.to_string())).collect()).unwrap_or_else(|e| panic!("{e}"))
}

/// 레포 뿌리 폴더(정적 파일 서빙 시험).
pub fn root() -> std::path::PathBuf {
    std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}
