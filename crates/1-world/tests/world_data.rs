//! 세계 배치(`data/world.json`)를 세울 때 검사 — 레포의 파일은 지나가고, 일부러 망가뜨린 사본은 알맞은 「데이터 오류 — 위치: 까닭」으로 멈춘다.

use wiz_base::data::DataErrorKind;
use wiz_world::load_world;

/// 레포의 `data/world.json`.
const SRC: &str = include_str!("../../../data/world.json");

/// 사본에서 처음 나오는 `from`을 `to`로 바꿔 세우고 오류를 얻는다(`from`이 없으면 시험이 멈춘다).
fn err_of(from: &str, to: &str) -> wiz_base::data::DataError {
    assert!(SRC.contains(from), "world.json에 '{from}'이 없음");
    match load_world(&SRC.replacen(from, to, 1)) {
        Ok(_) => panic!("멈춰야 하는데 지나감"),
        Err(e) => e,
    }
}

/// 레포의 파일이 지나가고, 읽은 내용이 파일과 같다(파일 차례).
#[test]
fn repo_world_passes() {
    let w = load_world(SRC).unwrap_or_else(|e| panic!("{e}"));
    assert_eq!(w.materials().iter().map(|(k, m)| (*k, m.hp)).collect::<Vec<_>>(), [(1, 1), (2, 2)]);
    assert_eq!(w.houses().len(), 7);
    assert_eq!((w.houses()[0].x, w.houses()[0].w, w.houses()[0].height), (5, 7, 3));
    assert_eq!(w.ruins().len(), 5);
    assert_eq!(w.size(), 44);
}

/// 망가뜨린 사본마다 위치 · 갈래가 맞다.
#[test]
fn broken_world_stops() {
    let cases: [(&str, &str, &str, DataErrorKind); 9] = [
        (r#""mat": 1"#, r#""mat": 3"#, "world.houses[0]", DataErrorKind::NoRef),
        (r#""door": "e""#, r#""door": "x""#, "world.houses[0]", DataErrorKind::Format),
        (r#""height": 3"#, r#""height": 300"#, "world.houses[0]", DataErrorKind::Format),
        (r#""x": 5"#, r#""x": 40"#, "world.houses[0]", DataErrorKind::Range),
        (r#""a1": 18"#, r#""a1": 44"#, "world.ruins[0]", DataErrorKind::Range),
        (r#""mat": 2"#, r#""mat": 9"#, "world.ruins[0]", DataErrorKind::NoRef),
        (r#""hp": 1"#, r#""hp": 1.5"#, "world", DataErrorKind::Format), // 재질 표는 다른 파일의 이름 표처럼 파일 위치 + 「1: …」
        (r#""1": {"#, r#""01": {"#, "world.materials.01", DataErrorKind::Format),
        (r#""ruins""#, r#""ruinz""#, "world", DataErrorKind::Format),
    ];
    for (from, to, at, kind) in cases {
        let e = err_of(from, to);
        assert_eq!((e.at.as_str(), e.kind), (at, kind), "{from} → {to}: {e}");
        assert!(e.to_string().starts_with(&format!("데이터 오류 — {at}: ")), "{e}");
    }
}

/// 세계 끝에 딱 맞는 집은 지나간다(한 칸 넘으면 위의 Range).
#[test]
fn house_at_edge_passes() {
    let src = SRC.replacen(r#""x": 5"#, r#""x": 37"#, 1);
    assert!(load_world(&src).is_ok(), "x 37 + w 7 = 44 m는 안");
    let e = load_world(&SRC.replacen(r#""x": 5"#, r#""x": 38"#, 1)).expect_err("44 m 밖");
    assert_eq!(e.kind, DataErrorKind::Range);
}
