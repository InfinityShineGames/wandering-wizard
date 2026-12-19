//! 밤의 웨이브 계산 — `missions.night` 규칙과 의뢰 · 날짜로 웨이브 목록 · 적 체력 배율 · 보스를 낸다(JS `content.js`의 `night`와 같은 값).
//!
//! 순수 함수다. 식이 쓸 수 없는 값을 내면(수가 아님 · 웨이브 수가 무한 · 나오는 쪽 번호가 정수 칸이 아님) [`DataError`]를 돌려준다
//! (JS는 `undefined` · 끝없는 되풀이가 된다).

use super::{fail, DataError, DataErrorKind, Mission, NightRule};
use crate::expr::{EvalError, Value};

/// 웨이브 하나.
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Wave {
    /// (적 이름, 마릿수) — 마릿수가 0보다 큰 것만, 규칙의 차례대로.
    pub list: Vec<(String, f64)>,
    /// 나오는 쪽.
    pub from: String,
}

/// 하룻밤의 계획.
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct NightPlan {
    /// 웨이브들.
    pub waves: Vec<Wave>,
    /// 적 체력 배율.
    pub hp_mul: f64,
    /// 보스가 나오는 밤(마지막 날)인가.
    pub boss: bool,
}

/// 계산 오류를 위치가 붙은 데이터 오류로.
fn at(w: &str) -> impl Fn(EvalError) -> DataError + '_ {
    move |e| DataError { at: w.to_string(), kind: DataErrorKind::Eval, why: e.to_string() }
}

/// 의뢰 `m`의 `day`일째 밤(`weak`: 약해진 밤 — 마릿수 식의 `k`가 `weak_k`).
pub fn plan(rule: &NightRule, m: &Mission, day: u32, weak: bool) -> Result<NightPlan, DataError> {
    let base = [("lv", Value::from(f64::from(m.lv))), ("day", Value::from(f64::from(day)))];
    let n_waves = rule.waves.eval_num(&base).map_err(at("missions.night.waves"))?;
    if !n_waves.is_finite() {
        return fail("missions.night.waves", DataErrorKind::Eval, format!("웨이브 수가 유한한 수가 아님: {n_waves}"));
    }
    let last = day == m.days;
    let k = if weak { rule.weak_k } else { 1.0 };
    let mut waves = Vec::new();
    let mut w: u32 = 0;
    while f64::from(w) < n_waves {
        let env = [
            ("lv", Value::from(f64::from(m.lv))),
            ("day", Value::from(f64::from(day))),
            ("w", Value::from(f64::from(w))),
            ("k", Value::from(k)),
            ("boar", Value::from(m.boar)),
            ("last", Value::from(last)),
            ("waves", Value::from(n_waves)),
        ];
        let mut list = Vec::new();
        for (i, s) in rule.spawns.iter().enumerate() {
            let here = format!("missions.night.spawns[{i}]");
            if let Some(when) = &s.when {
                if !when.eval(&env).map_err(at(&here))?.truth() {
                    continue;
                }
            }
            let count = s.count.eval_num(&env).map_err(at(&here))?;
            if count > 0.0 {
                list.push((s.enemy.clone(), count));
            }
        }
        let idx = rule.from_index.eval_num(&env).map_err(at("missions.night.from_index"))? % rule.from.len() as f64;
        let from = if idx >= 0.0 && idx.fract() == 0.0 { rule.from.get(idx as usize) } else { None };
        let Some(from) = from else {
            return fail("missions.night.from_index", DataErrorKind::Eval, format!("나오는 쪽 번호가 from의 칸이 아님: {idx}"));
        };
        waves.push(Wave { list, from: from.clone() });
        w += 1;
    }
    let hp_mul = rule.hp_mul.eval_num(&base).map_err(at("missions.night.hp_mul"))?;
    Ok(NightPlan { waves, hp_mul, boss: last })
}
