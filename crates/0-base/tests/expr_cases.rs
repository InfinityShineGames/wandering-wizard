//! JS `engine/0-base/expr.js`와의 동등성 — `tools/gen-expr-cases.mjs`가 뽑은 `expr_cases.json`의 모든 경우를 Rust `expr`로 계산해 비교한다.
//! 기대값 파일은 시험 중에 고치지 않는다.

mod common;

use common::{f64_of, same};
use serde_json::Value as J;
use wiz_base::data::{build, Formula, PieceEffect};
use wiz_base::expr::{EvalError, Expr, Value};

/// 기대값 파일.
fn cases() -> J {
    serde_json::from_str(include_str!("expr_cases.json")).expect("expr_cases.json")
}

/// 기대값의 env(JSON 객체) → Rust 값 목록. 참거짓은 1/0.
fn env_of(j: &J) -> Vec<(String, Value)> {
    j.as_object()
        .expect("env는 객체")
        .iter()
        .map(|(k, v)| {
            let v = match v {
                J::Bool(b) => Value::from(*b),
                J::Number(n) => Value::Num(n.as_f64().expect("수")),
                J::String(s) => Value::Str(s.clone()),
                _ => panic!("env 값의 꼴: {v}"),
            };
            (k.clone(), v)
        })
        .collect()
}

/// 경우 하나를 비교한다. 다르면 까닭.
fn check(c: &J) -> Result<(), String> {
    let src = c["src"].as_str().expect("src");
    let env = env_of(&c["env"]);
    let parsed = Expr::parse(src);
    match c.get("rust").and_then(J::as_str) {
        Some("parse_error") => return if parsed.is_err() { Ok(()) } else { Err("Rust는 파싱 오류여야 함".into()) },
        Some("type_error") => {
            let e = parsed.map_err(|e| format!("파싱 오류 {e}"))?;
            return match e.eval(&env) {
                Err(EvalError::Type(_)) => Ok(()),
                r => Err(format!("Rust는 타입 오류여야 함, 얻은 것 {r:?}")),
            };
        }
        Some("missing") => {
            let e = parsed.map_err(|e| format!("파싱 오류 {e}"))?;
            return match e.eval(&env) {
                Err(EvalError::Missing(_)) => Ok(()),
                r => Err(format!("Rust는 없는 이름 오류여야 함, 얻은 것 {r:?}")),
            };
        }
        Some(x) => return Err(format!("모르는 rust 표시: {x}")),
        None => {}
    }
    if c.get("parse_error").is_some() {
        return match parsed {
            Err(_) => Ok(()),
            Ok(e) => Err(format!("JS는 파싱 오류, Rust는 {:?}", e.tree())),
        };
    }
    let e = parsed.map_err(|e| format!("JS는 파싱됨, Rust는 파싱 오류: {e}"))?;
    let names: Vec<&str> = c["names"].as_array().expect("names").iter().map(|n| n.as_str().expect("이름")).collect();
    if e.names() != names.as_slice() {
        return Err(format!("이름 목록: JS {names:?}, Rust {:?}", e.names()));
    }
    let got = e.eval(&env);
    if c.get("eval_error").is_some() {
        return match got {
            Err(EvalError::Missing(_)) => Ok(()),
            r => Err(format!("JS는 계산 오류, Rust는 {r:?}")),
        };
    }
    if let Some(s) = c.get("str") {
        return match got {
            Ok(Value::Str(g)) if g == s.as_str().expect("str") => Ok(()),
            r => Err(format!("JS {s}, Rust {r:?}")),
        };
    }
    if c.get("bits").is_some() {
        let want = f64_of(c);
        return match got {
            Ok(Value::Num(g)) if same(g, want) => Ok(()),
            r => Err(format!("JS {want:?}({}), Rust {r:?}", c["bits"])),
        };
    }
    Err(format!("비교할 수 없는 JS 결과: {c}"))
}

/// 모든 경우가 JS와 같다(다르게 내기로 한 경우는 `rust` 표시대로).
#[test]
fn all_cases_match_js() {
    let file = cases();
    assert!(file["_why"].as_str().is_some_and(|s| !s.is_empty()), "_why가 없음");
    let list = file["cases"].as_array().expect("cases");
    assert!(list.len() > 1000, "경우가 너무 적음: {}", list.len());
    let bad: Vec<String> = list.iter().filter_map(|c| check(c).err().map(|why| format!("{} {}: {why}", c["src"], c["env"]))).collect();
    assert!(bad.is_empty(), "{} / {} 경우가 JS와 다름:\n{}", bad.len(), list.len(), bad.join("\n"));
}

/// 효과 목록의 식들.
fn piece_formulas<'a>(out: &mut Vec<&'a Formula>, effects: &'a [PieceEffect]) {
    for e in effects {
        out.extend(e.value.iter());
        out.extend(e.when.iter());
    }
}

/// 레포의 data/*.json에 있는 모든 식이 기대값 파일에 들어 있다(데이터를 고치고 기대값을 다시 뽑지 않았으면 멈춘다).
#[test]
fn every_data_formula_is_covered() {
    let c = build(|n| common::DATA.iter().find(|(f, _)| *f == n).map(|(_, s)| *s)).expect("레포 데이터");
    let mut fs: Vec<&Formula> = Vec::new();
    for (_, s) in c.spells().spells.iter() {
        fs.extend(s.stats.iter().map(|(_, f)| f));
    }
    fs.extend(c.meta().upgrades.iter().map(|u| &u.cost));
    let n = &c.missions().night;
    fs.extend([&n.waves, &n.from_index, &n.hp_mul]);
    for s in &n.spawns {
        fs.push(&s.count);
        fs.extend(s.when.iter());
    }
    for (_, r) in c.relics().relics.iter() {
        for e in &r.effects {
            fs.push(&e.value);
            fs.extend(e.when.iter());
        }
    }
    for (_, s) in c.board().special.iter() {
        piece_formulas(&mut fs, &s.effects);
    }
    for (_, p) in c.pieces().runes.iter().chain(c.pieces().gems.iter()) {
        piece_formulas(&mut fs, &p.effects);
    }
    let file = cases();
    let srcs: Vec<&str> = file["cases"].as_array().expect("cases").iter().map(|c| c["src"].as_str().expect("src")).collect();
    let missing: Vec<&str> = fs.iter().map(|f| f.src()).filter(|s| !srcs.contains(s)).collect();
    assert!(fs.len() > 30, "식이 너무 적음: {}", fs.len());
    assert!(missing.is_empty(), "기대값에 없는 데이터 식(node tools/gen-expr-cases.mjs로 다시 뽑는다): {missing:?}");
}
