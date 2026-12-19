//! 판 안 셈 — 쓰러뜨린 수 · 얻은 금화(판 밖으로 가져감) · 이번 판 금화(상점에서 씀) · 이번 웨이브 쓰러뜨린 수 · 쌓은 돌 수.
//! 유물 식이 읽는 값(waveKills · purse · mason)이 여기 있다. 이 모듈의 함수로만 바꾼다. JS `engine/2-rules/score.js`.

/// 판 안 셈(JS `createScore()`).
#[derive(Debug, Clone, PartialEq, Default, serde::Serialize, serde::Deserialize)]
pub struct Score {
    /// 쓰러뜨린 수.
    kills: u32,
    /// 얻은 금화(판 밖으로).
    #[serde(with = "wiz_base::save::fnum")]
    gold: f64,
    /// 이번 판 금화.
    #[serde(with = "wiz_base::save::fnum")]
    purse: f64,
    /// 이번 웨이브 쓰러뜨린 수.
    wave_kills: u32,
    /// 쌓은 돌 수.
    mason: u32,
}

impl Score {
    /// 유물로 얻은 금화는 이번 의뢰 정산에만 더한다.
    pub fn add_gold(&mut self, v: f64) {
        self.gold += v;
    }
    /// 쓰러뜨린 수.
    pub fn kills(&self) -> u32 {
        self.kills
    }
    /// 얻은 금화.
    pub fn gold(&self) -> f64 {
        self.gold
    }
    /// 이번 판 금화.
    pub fn purse(&self) -> f64 {
        self.purse
    }
    /// 이번 웨이브 쓰러뜨린 수.
    pub fn wave_kills(&self) -> u32 {
        self.wave_kills
    }
    /// 쌓은 돌 수.
    pub fn mason(&self) -> u32 {
        self.mason
    }
    /// 적 하나를 쓰러뜨림(JS `countKill`).
    pub fn count_kill(&mut self, gold: f64) {
        self.kills += 1;
        self.gold += gold;
        self.purse += gold;
        self.wave_kills += 1;
    }
    /// 이번 판 금화를 더한다.
    pub fn add_purse(&mut self, n: f64) {
        self.purse += n;
    }
    /// 이번 판 금화를 `n`만큼 쓴다. 모자라면 거짓.
    pub fn spend_purse(&mut self, n: f64) -> bool {
        if self.purse < n {
            return false;
        }
        self.purse -= n;
        true
    }
    /// 이번 판 금화를 정한다(시험 명령).
    pub fn set_purse(&mut self, n: f64) {
        self.purse = n;
    }
    /// 웨이브를 시작한다.
    pub fn start_wave_count(&mut self) {
        self.wave_kills = 0;
    }
    /// 돌 하나를 쌓음.
    pub fn add_stone(&mut self) {
        self.mason += 1;
    }
    /// 쌓은 돌을 처음으로(화염구를 쏨).
    pub fn reset_stones(&mut self) {
        self.mason = 0;
    }
}
