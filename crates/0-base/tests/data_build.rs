//! 세울 때 검사 — 레포의 data/*.json은 지나가고, 일부러 망가뜨린 사본은 알맞은 「데이터 오류 — 위치: 까닭」으로 멈춘다.

mod common;

use common::{data_copy, lookup};
use wiz_base::data::{build, DataError, DataErrorKind, FILES};

/// 사본의 파일 `file`에서 처음 나오는 `from`을 `to`로 바꾼다(없으면 시험이 멈춘다 — 데이터가 바뀌어 시험이 헛도는 것을 막는다).
fn broken(file: &str, from: &str, to: &str) -> Vec<(&'static str, String)> {
    let mut d = data_copy();
    let f = d.iter_mut().find(|(n, _)| *n == file).expect("파일 이름");
    assert!(f.1.contains(from), "{file}에 '{from}'이 없음");
    f.1 = f.1.replacen(from, to, 1);
    d
}

/// 망가뜨린 사본을 세워 오류를 얻는다.
fn err_of(d: &[(&'static str, String)]) -> DataError {
    match build(lookup(d)) {
        Ok(_) => panic!("멈춰야 하는데 지나감"),
        Err(e) => e,
    }
}

/// 레포의 데이터가 지나가고, 읽은 내용이 파일과 같다.
#[test]
fn repo_data_passes() {
    let d = data_copy();
    let c = build(lookup(&d)).unwrap_or_else(|e| panic!("{e}"));
    assert_eq!(c.spells().spells.keys().collect::<Vec<_>>(), ["fire", "zap", "earth", "frost", "pulse"], "파일 차례를 지킨다");
    assert_eq!(c.spells().max_level, 5);
    assert_eq!(c.relics().relics.len(), 12);
    assert_eq!(c.board().equips.get("frostorb").map(|e| e.cells.len()), Some(4));
    assert_eq!(c.meta().start_equip, ["oakstaff"]);
    let fire = c.spells().spells.get("fire").expect("fire");
    let dmg = fire.stats.get("dmg").expect("dmg");
    assert_eq!(dmg.eval_num(&[("lv", 3.0.into())]), Ok(57.0));
}

/// 모르는 효과 종류 → 그 효과의 위치에서 멈춘다.
#[test]
fn unknown_effect_kind() {
    let e = err_of(&broken("pieces", r#""kind": "burn""#, r#""kind": "blaze""#));
    assert_eq!((e.at.as_str(), e.kind), ("pieces.runes.ember.effects[0]", DataErrorKind::UnknownKind));
    assert!(e.to_string().starts_with("데이터 오류 — pieces.runes.ember.effects[0]: 모르는 효과 종류: blaze (있는 것: mul, burn"), "{e}");
}

/// 식이 모르는 이름을 읽음 → 그 식의 위치에서 멈춘다.
#[test]
fn unknown_name() {
    let e = err_of(&broken("spells", "38*(1+0.25*(lv-1))", "38*(1+0.25*(level-1))"));
    assert_eq!((e.at.as_str(), e.kind), ("spells.fire.stats.dmg", DataErrorKind::UnknownName));
    assert!(e.why.contains("모르는 값 level") && e.why.contains("읽을 수 있는 값: lv"), "{e}");
}

/// 없는 적을 부름 → 그 출현 규칙에서 멈춘다.
#[test]
fn missing_enemy() {
    let e = err_of(&broken("missions", r#""enemy": "boar""#, r#""enemy": "bear""#));
    assert_eq!((e.at.as_str(), e.kind, e.why.as_str()), ("missions.night.spawns[1]", DataErrorKind::NoRef, "없는 적: bear"));
}

/// 그 밖의 검사들 — 각 경우가 알맞은 위치 · 갈래로 멈춘다.
#[test]
fn other_checks() {
    let table: [(&str, &str, &str, &str, DataErrorKind); 14] = [
        ("spells", "2.2+0.25*(lv-1)", "2.2+*0.25", "spells.fire.stats.r", DataErrorKind::BadExpr),
        ("meta", "40+30*lv", "40+30*day", "meta.hp.cost", DataErrorKind::UnknownName),
        ("missions", r#""hp_mul": "1+0.06*(lv-1)+0.04*(day-1)""#, r#""hp_mul": "1+w""#, "missions.night.hp_mul", DataErrorKind::UnknownName),
        ("missions", "boar && day>=2", "boar && day>=2 && foo(1)", "missions.night.spawns[1]", DataErrorKind::BadExpr),
        ("relics", r#""kind": "add""#, r#""kind": "plus""#, "relics.ember.effects[0]", DataErrorKind::UnknownKind),
        ("relics", r#""flag": "noFalloff""#, r#""flag": "noFallof""#, "relics.chain", DataErrorKind::UnknownKind),
        ("relics", r#""value": "0.7""#, r#""value": "0.7*villagers""#, "relics.glass.effects[1]", DataErrorKind::UnknownName),
        ("board", r#""side": "e""#, r#""side": "x""#, "board.equips.stormglove", DataErrorKind::NoRef),
        (
            "board",
            r#""chain"
    ]"#,
            r#""zap"
    ]"#,
            "board.equips.stormglove",
            DataErrorKind::NoRef,
        ),
        ("pieces", r#""kind": "max_mana""#, r#""kind": "max_hp""#, "pieces.gems.well.effects[0]", DataErrorKind::UnknownKind),
        ("pieces", r#""value": "1+0.1*lv""#, r#""when": "lv>1""#, "pieces.gems.power.effects[0]", DataErrorKind::NoValue),
        ("meta", r#""oakstaff""#, r#""ashstaff""#, "meta.start_equip", DataErrorKind::NoRef),
        ("reactions", r#""kind": "vuln""#, r#""kind": "weak""#, "reactions.super", DataErrorKind::UnknownKind),
        ("enemies", r#""hp": 42,"#, "", "enemies", DataErrorKind::Format),
    ];
    for (file, from, to, at, kind) in table {
        let e = err_of(&broken(file, from, to));
        assert_eq!((e.at.as_str(), e.kind), (at, kind), "{file}: '{from}' → '{to}' — {e}");
        assert!(e.to_string().starts_with(&format!("데이터 오류 — {at}: ")), "{e}");
    }
}

/// 빠진 필드는 형식 오류로, 어느 항목인지 까닭에 적힌다. 빠진 파일 · 깨진 JSON도 멈춘다.
#[test]
fn format_and_files() {
    let e = err_of(&broken("enemies", r#""hp": 42,"#, ""));
    assert!(e.why.contains("wolf") && e.why.contains("hp"), "{e}");
    let mut d = data_copy();
    d.retain(|(n, _)| *n != "shop");
    let e = err_of(&d);
    assert_eq!((e.at.as_str(), e.kind), ("shop", DataErrorKind::NoFile));
    let e = err_of(&broken("activities", "[", "{"));
    assert_eq!((e.at.as_str(), e.kind), ("activities", DataErrorKind::Format));
    // 시험 데이터 = FILES + 엔진만 읽는 규칙 수치(rules)
    assert_eq!(FILES.len() + 1, common::DATA.len());
}

/// 규칙 수치(data/rules.json): 칸이 빠지면 형식 오류로 멈추고(기본값 없음), 강화 식은 강화 이름만, 파는 값 식은 price · lv만 읽는다.
#[test]
fn rules_checked() {
    let e = err_of(&broken("rules", r#""speed": 15,"#, ""));
    assert_eq!((e.at.as_str(), e.kind), ("rules", DataErrorKind::Format));
    assert!(e.why.contains("speed"), "{e}");
    let e = err_of(&broken("rules", r#""100+15*hp""#, r#""100+15*level""#));
    assert_eq!((e.at.as_str(), e.kind), ("rules.wizard.max_hp", DataErrorKind::UnknownName));
    assert!(e.why.contains("읽을 수 있는 값: hp, mana, regen, power, town, body"), "{e}");
    let e = err_of(&broken("rules", r#""floor(price/2)*lv""#, r#""floor(price/2)*day""#));
    assert_eq!((e.at.as_str(), e.kind), ("rules.shop.piece_sell", DataErrorKind::UnknownName));
    let mut d = data_copy();
    d.retain(|(n, _)| *n != "rules");
    assert_eq!(err_of(&d).kind, DataErrorKind::NoFile);
}
