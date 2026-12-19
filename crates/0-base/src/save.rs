//! 판 안 저장의 도구(docs/SAVE.md) — JS `engine/0-base/save.js`의 짝.
//!
//! 저장은 serde로 JSON에 쓴다. JSON에는 NaN · 무한이 없으므로, 그런 값을 가질 수 있는 수는 [`fnum`]으로 글자(`"NaN"` · `"Inf"` · `"-Inf"`)로 쓴다.
//! `&'static str` 칸은 읽을 때 [`intern`]으로 그 칸이 가질 수 있는 글자 가운데 같은 것을 찾는다.

use serde::{Deserialize, Deserializer, Serializer};

/// NaN · 무한을 가질 수 있는 `f64` 칸 — `#[serde(with = "wiz_base::save::fnum")]`.
pub mod fnum {
    use super::{Deserialize, Deserializer, Serializer};

    /// 유한한 수는 수로, 아니면 글자로 쓴다.
    pub fn serialize<S: Serializer>(v: &f64, s: S) -> Result<S::Ok, S::Error> {
        if v.is_finite() {
            s.serialize_f64(*v)
        } else if v.is_nan() {
            s.serialize_str("NaN")
        } else if *v > 0.0 {
            s.serialize_str("Inf")
        } else {
            s.serialize_str("-Inf")
        }
    }

    /// 수 또는 [`serialize`]가 쓴 글자.
    pub fn deserialize<'de, D: Deserializer<'de>>(d: D) -> Result<f64, D::Error> {
        /// 수 또는 글자.
        #[derive(Deserialize)]
        #[serde(untagged)]
        enum NumOrText {
            /// 유한한 수.
            Num(f64),
            /// NaN · 무한.
            Text(String),
        }
        match NumOrText::deserialize(d)? {
            NumOrText::Num(v) => Ok(v),
            NumOrText::Text(t) => match t.as_str() {
                "NaN" => Ok(f64::NAN),
                "Inf" => Ok(f64::INFINITY),
                "-Inf" => Ok(f64::NEG_INFINITY),
                _ => Err(serde::de::Error::custom(format!("수가 아님: {t}"))),
            },
        }
    }
}

/// 정해진 글자 칸의 타입 — `&'static str`과 같다. serde는 `&str` 칸을 입력에서 빌리는 칸으로 보아 `'de: 'static`을 요구하므로, 저장하는 구조체의 칸은 이 이름으로 적는다.
pub type Text = &'static str;

/// `known` 가운데 `s`와 같은 글자(없으면 오류).
pub fn intern<'de, D: Deserializer<'de>>(d: D, known: &[&'static str]) -> Result<&'static str, D::Error> {
    let s = String::deserialize(d)?;
    known.iter().copied().find(|k| *k == s).ok_or_else(|| serde::de::Error::custom(format!("모르는 글자: {s}")))
}

/// `&'static str` 칸을 글자로 쓴다(`serialize_with`).
pub fn text<S: Serializer>(v: &&'static str, s: S) -> Result<S::Ok, S::Error> {
    s.serialize_str(v)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 시험용 칸.
    #[derive(serde::Serialize, Deserialize, Debug)]
    struct T {
        /// 수.
        #[serde(with = "fnum")]
        v: f64,
    }

    #[test]
    fn non_finite_roundtrip() {
        for v in [1.5, f64::INFINITY, f64::NEG_INFINITY] {
            let s = serde_json::to_string(&T { v }).unwrap();
            assert_eq!(serde_json::from_str::<T>(&s).unwrap().v, v);
        }
        let s = serde_json::to_string(&T { v: f64::NAN }).unwrap();
        assert_eq!(s, r#"{"v":"NaN"}"#);
        assert!(serde_json::from_str::<T>(&s).unwrap().v.is_nan());
    }
}
