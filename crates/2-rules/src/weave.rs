//! 한 박에 한 번 내보내는 서로 독립인 경로. shared/weave.js의 전파식을
//! 직렬 경로별로 합성한다. 같은 시각에 발현에 도착한 성분만 합친다.
use crate::Content;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use wiz_base::math::{cos, pow, sin};

/// 분해능 아래의 삼각함수 차이를 지운다.
fn q(x: f64) -> f64 {
    (x * 1e8).round() / 1e8
}

/// 발현 직후의 공기 덩이. 비행 도중 저장해도 접촉 시 계산을 재현한다.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Pulse {
    /// 한 박에 가는 거리.
    pub v: f64,
    /// 초기 열.
    h: f64,
    /// 최초 구속 강도.
    k: f64,
    /// 매질의 연료.
    fuel: f64,
    /// 마지막 경로의 도달 시각.
    pub time: u32,
    /// 두 샘에서 실제로 꺼낸 양으로 정한 비용.
    pub cost: f64,
}

/// 접촉 때의 출력.
pub struct Output {
    /// 연소 중인지.
    pub hot: bool,
    /// 운동 에너지와 연소 시 전달하는 열.
    pub dmg: f64,
    /// 연소 영역.
    pub r: f64,
}

impl Pulse {
    /// 실제 충돌 거리까지 열·팽창·연소를 적분한다. 한 박 안에서는 이동이 먼저다.
    pub fn at(&self, d: f64) -> Output {
        let (mut h, mut k, mut fuel, mut r, mut lit, mut burn) = (self.h, self.k, self.fuel, 1.0, false, 0.0);
        for t in 1..=64 {
            if f64::from(t) * self.v >= d {
                break;
            }
            let inv = h * r * r;
            let eq = pow(inv / k.max(1e-12), 0.25).clamp(0.2, 6.0);
            let step = 0.04 + 0.014 * (h + k * r * r).sqrt();
            r += (eq - r).clamp(-step, step);
            h = inv / (r * r);
            if h >= 24.0 {
                lit = true;
            }
            if h < 5.0 {
                lit = false;
            }
            burn = if lit { fuel.min(1.05) } else { 0.0 };
            h += burn;
            fuel -= burn;
            h -= h * 0.021;
            k *= 0.976;
        }
        let hot = burn > 0.0;
        Output { hot, dmg: (100.0 * self.v * self.v + if hot { h } else { 0.0 }).round(), r: if hot { q(r) } else { 0.0 } }
    }
}

/// 칸 하나를 3열 판의 번호로 바꾼다.
fn cell(s: &str) -> Option<usize> {
    if s.len() != 1 || !(b'a'..=b'l').contains(&s.as_bytes()[0]) {
        return None;
    }
    Some(usize::from(s.as_bytes()[0] - b'a'))
}

/// 하나의 물리 판에 여러 주문의 시작점과 연결만 따로 저장한다.
pub fn solve(c: &Content, board: &str, path: &Value) -> Option<Pulse> {
    let links = path["links"].as_object()?;
    let mut sources = path["sources"].as_str()?.chars().collect::<Vec<_>>();
    if board.len() != 12 || sources.is_empty() || sources.len() > 12 || !board.bytes().all(|v| v == b'.' || (b'a'..=b'l').contains(&v)) {
        return None;
    }
    sources.sort_unstable();
    let mut used = [false; 12];
    let (mut energy, mut a, mut b, mut total, mut time) = (0.0, 0.0, 0.0, 0.0, 0);
    for start in sources {
        let mut u = cell(&start.to_string())?;
        let (mut amount, mut phase, mut delay, mut transfer) = (f64::INFINITY, 0.0, 0u32, 1.0);
        loop {
            if used[u] {
                return None;
            }
            used[u] = true;
            let key = char::from(b'a' + u as u8).to_string();
            let part = board.as_bytes()[u].checked_sub(b'a')?;
            let node = c.base().spells().nodes.get(usize::from(part))?;
            if delay == 0 {
                amount = node["charge"].as_f64()?;
            }
            amount = amount.min(node["rate"].as_f64()?);
            if amount <= 0.0 {
                return None;
            }
            delay += u32::try_from(node["delay"].as_u64()?).ok()?;
            phase += node["phase"].as_f64()?;
            transfer *= 0.98;
            let next = links.get(&key)?.as_str()?;
            if next == "*" {
                if u < 9 {
                    return None;
                }
                break;
            }
            let v = cell(next)?;
            if (v / 3).abs_diff(u / 3) + (v % 3).abs_diff(u % 3) != 1 {
                return None;
            }
            u = v;
        }
        time = time.max(delay);
        total += amount;
        let e = amount * transfer;
        let theta = phase * std::f64::consts::PI / 180.;
        energy += e;
        a += e * cos(theta);
        b += e * sin(theta);
    }
    if used.iter().filter(|x| **x).count() != links.len() || time >= 64 || energy < 1.0 {
        return None;
    }
    let (x, y) = (a / energy, b / energy);
    let v = x * (0.96 * energy / 100.0).sqrt();
    if v <= 0.1 || v * f64::from(65 - time) < 10.0 {
        return None;
    }
    Some(Pulse {
        v: q(v),
        k: q(0.96 * y * y * energy),
        h: q(energy * (1.0 - 0.96 * (x * x + y * y))),
        fuel: q(0.30 * energy),
        cost: (total / 8.0).ceil(),
        time,
    })
}
