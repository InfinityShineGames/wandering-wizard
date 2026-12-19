//! 길찾기 — A*(8방향), 도망 지도(위협에게서 먼 쪽으로 흐르는 값), 개체를 목표로 움직이는 걸음 · 어슬렁. JS `engine/1-world/path.js`.
//!
//! 칸 데이터는 grid의 막힘을 읽기만 한다. 거리 배열은 JS처럼 `f32`에 담는다(`Float32Array`) — 담을 때 반올림되는 것까지 같게 해야
//! 같은 길이 나온다. 힙의 열쇠는 `f64`(JS 수)다.

use crate::actors::{los, Actor};
use crate::grid::{k_of, Grid, C, G};
use wiz_base::data::rules::{FleeRule, WanderRule};
use wiz_base::math::{atan2, hypot, min};
use wiz_base::rand::Rand;

/// 칸 수.
const N: usize = G * G;

// 틀(길찾기 · 길 따라가기 장치의 값 — JS `engine/1-world/path.js`와 같은 값). 도망 지도의 배율 · 천장과 어슬렁의 시간 · 확률은
// 내용물이라 data/rules.json(`ai.flee` · `ai.wander`)에서 부르는 쪽이 넘긴다.
/// 대각선 한 걸음의 비용(≈ √2).
const DIAG: f64 = 1.414;
/// A* 어림(옥타일 거리)의 대각선 몫.
const H_DIAG: f64 = 0.414;
/// A*가 꺼내 보는 칸 수의 최대.
const ASTAR_MAX: u32 = 3500;
/// 막힌 칸 · 아직 닿지 않은 칸의 거리(JS `1e9`, `relax`는 `1e8` 미만만 씨앗으로 쓴다).
const FAR: f32 = 1e9;
/// `relax`가 씨앗으로 쓰는 거리의 위 끝.
const SEED_MAX: f64 = 1e8;
/// 찾은 길을 다시 찾기까지의 시간(초).
const REPATH_T: f64 = 0.7;
/// 경로 점에 이만큼 가까우면 다음 점으로(m).
const WAYPOINT_NEAR: f64 = 0.18;
/// 시야 검사에 쓰는 몸 폭의 비율.
const LOS_BODY: f64 = 0.9;
/// 목표가 이만큼(m, x · z 차이의 합) 넘게 옮겨 가면 길을 다시 찾는다.
const REPATH_MOVE: f64 = 1.0;
/// 이보다 가까우면 다 왔다(m).
const ARRIVE: f64 = 0.03;

/// 8방향(di, dj, 비용) — JS `DIRS`와 같은 차례(차례가 같은 값끼리의 길을 정한다).
const DIRS: [(i64, i64, f64); 8] = [(1, 0, 1.0), (-1, 0, 1.0), (0, 1, 1.0), (0, -1, 1.0), (1, 1, DIAG), (1, -1, DIAG), (-1, 1, DIAG), (-1, -1, DIAG)];

/// 최소 힙(열쇠 `f64`, 값 칸 번호) — JS `Heap`과 같은 올리기 · 내리기(같은 열쇠끼리의 차례까지 같다).
#[derive(Debug, Clone, PartialEq, Default)]
struct Heap {
    /// 열쇠들.
    k: Vec<f64>,
    /// 값들.
    v: Vec<usize>,
    /// 마지막으로 꺼낸 열쇠(JS `lk`).
    lk: f64,
}

impl Heap {
    /// 비운다.
    fn clear(&mut self) {
        self.k.clear();
        self.v.clear();
    }

    /// 든 수.
    fn size(&self) -> usize {
        self.k.len()
    }

    /// 넣는다.
    fn push(&mut self, key: f64, val: usize) {
        let mut i = self.k.len();
        self.k.push(key);
        self.v.push(val);
        while i > 0 {
            let p = (i - 1) >> 1;
            if self.k[p] <= key {
                break;
            }
            self.k[i] = self.k[p];
            self.v[i] = self.v[p];
            i = p;
        }
        self.k[i] = key;
        self.v[i] = val;
    }

    /// 가장 작은 것을 꺼낸다(비었으면 부르지 않는다). 그 열쇠는 `lk`에 남는다.
    fn pop(&mut self) -> usize {
        let top = self.v[0];
        self.lk = self.k[0];
        let (key, val) = match (self.k.pop(), self.v.pop()) {
            (Some(k), Some(v)) => (k, v),
            _ => return top,
        };
        let n = self.k.len();
        if n > 0 {
            let mut i = 0;
            loop {
                let mut l = 2 * i + 1;
                if l >= n {
                    break;
                }
                let r = l + 1;
                if r < n && self.k[r] < self.k[l] {
                    l = r;
                }
                if self.k[l] >= key {
                    break;
                }
                self.k[i] = self.k[l];
                self.v[i] = self.v[l];
                i = l;
            }
            self.k[i] = key;
            self.v[i] = val;
        }
        top
    }
}

/// 칸 `c`의 갈 수 있는 이웃(칸, 비용) — 대각선은 옆 두 칸이 모두 열려야 한다(JS `nb`).
fn neighbors(g: &Grid, c: usize) -> impl Iterator<Item = (usize, f64)> + '_ {
    let (i, j) = ((c % G) as i64, (c / G) as i64);
    let gi = G as i64;
    DIRS.iter().filter_map(move |&(di, dj, w)| {
        let (ni, nj) = (i + di, j + dj);
        if ni < 0 || nj < 0 || ni >= gi || nj >= gi {
            return None;
        }
        let n = (ni + nj * gi) as usize;
        if g.blocked(n) {
            return None;
        }
        if di != 0 && dj != 0 && (g.blocked((ni + j * gi) as usize) || g.blocked((i + nj * gi) as usize)) {
            return None;
        }
        Some((n, w))
    })
}

/// 길찾기의 작업 공간 — A*와 도망 지도(JS `createPath`의 `P`).
#[derive(Debug, Clone, PartialEq)]
pub struct Path {
    /// A*의 힙.
    ha: Heap,
    /// 도망 지도의 힙.
    hd: Heap,
    /// A*의 지금까지 비용.
    gs: Vec<f32>,
    /// A*의 온 칸(-1: 시작).
    came: Vec<i32>,
    /// A*에서 이번 찾기에 본 칸(찾기 번호).
    seen: Vec<u32>,
    /// 찾기 번호.
    stamp: u32,
    /// 가장 가까운 위협까지 거리.
    dw: Vec<f32>,
    /// 도망 값(낮을수록 위협에게서 멀다).
    flee: Vec<f32>,
    /// 도망 지도를 다시 만들기까지의 시간(2-rules가 쓴다 — JS `fleeT`).
    flee_t: f64,
}

impl Default for Path {
    fn default() -> Self {
        Self::new()
    }
}

/// 저장할 길찾기 값 — 도망 지도와 다음 계산까지 남은 시간(A* 작업 공간은 부를 때마다 처음부터 쓰므로 뺀다. JS `savePath`).
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct PathSave {
    /// 도망 값.
    flee: Vec<f32>,
    /// 도망 지도를 다시 만들기까지의 시간.
    flee_t: f64,
}

impl Path {
    /// 저장할 값(JS `savePath`).
    pub fn save(&self) -> PathSave {
        PathSave { flee: self.flee.clone(), flee_t: self.flee_t }
    }

    /// 저장한 값으로 되살린다(JS `loadPath`). 칸 수가 다르면 거짓.
    pub fn load(&mut self, s: &PathSave) -> bool {
        if s.flee.len() != N {
            return false;
        }
        self.flee.copy_from_slice(&s.flee);
        self.flee_t = s.flee_t;
        true
    }

    /// 빈 작업 공간.
    pub fn new() -> Path {
        Path {
            ha: Heap::default(),
            hd: Heap::default(),
            gs: vec![0.0; N],
            came: vec![0; N],
            seen: vec![0; N],
            stamp: 0,
            dw: vec![0.0; N],
            flee: vec![0.0; N],
            flee_t: 0.0,
        }
    }

    /// 칸 `k`의 도망 값.
    pub fn flee(&self, k: usize) -> f64 {
        f64::from(self.flee[k])
    }

    /// 도망 지도를 다시 만들기까지의 시간.
    pub fn flee_t(&self) -> f64 {
        self.flee_t
    }

    /// 도망 지도를 다시 만들기까지의 시간을 바꾼다.
    pub fn set_flee_t(&mut self, t: f64) {
        self.flee_t = t;
    }

    /// A*: (sx, sz) → (tx, tz). 칸 가운데 점 목록(시작 칸은 빼고 끝 칸까지), 같은 칸이면 빈 목록, 못 가면 `None`(JS `astar`).
    pub fn astar(&mut self, g: &Grid, sx: f64, sz: f64, tx: f64, tz: f64) -> Option<Vec<[f64; 2]>> {
        let (s, t) = (k_of(sx, sz), k_of(tx, tz));
        if s == t {
            return Some(Vec::new());
        }
        if g.blocked(t) {
            return None;
        }
        self.stamp = self.stamp.wrapping_add(1);
        let stamp = self.stamp;
        self.ha.clear();
        self.gs[s] = 0.0;
        self.seen[s] = stamp;
        self.came[s] = -1;
        let (ti, tj) = ((t % G) as i64, (t / G) as i64);
        let h = |c: usize| {
            let (dx, dy) = (((c % G) as i64 - ti).abs(), ((c / G) as i64 - tj).abs());
            dx.max(dy) as f64 + H_DIAG * dx.min(dy) as f64
        };
        self.ha.push(h(s), s);
        let mut it = 0;
        while self.ha.size() > 0 && it < ASTAR_MAX {
            it += 1;
            let c = self.ha.pop();
            if c == t {
                break;
            }
            if self.ha.lk > f64::from(self.gs[c]) + h(c) + 1e-4 {
                continue;
            }
            for (n, w) in neighbors(g, c) {
                let ng = f64::from(self.gs[c]) + w;
                if self.seen[n] != stamp || ng < f64::from(self.gs[n]) {
                    self.seen[n] = stamp;
                    self.gs[n] = ng as f32;
                    self.came[n] = c as i32;
                    self.ha.push(ng + h(n), n);
                }
            }
        }
        if self.seen[t] != stamp {
            return None;
        }
        let mut out = Vec::new();
        let mut c = t as i64;
        while c != s as i64 && c >= 0 {
            let u = c as usize;
            out.push([((u % G) as f64 + 0.5) * C, ((u / G) as f64 + 0.5) * C]);
            c = i64::from(self.came[u]);
        }
        out.reverse();
        Some(out)
    }

    /// 거리 배열 `a`를 이웃으로 퍼뜨린다(다익스트라 — JS `relax`). `a`는 `dw`(참) 또는 `flee`(거짓).
    fn relax(&mut self, g: &Grid, dw: bool) {
        let Path { hd, dw: d, flee, .. } = self;
        let a = if dw { d } else { flee };
        hd.clear();
        for (k, &v) in a.iter().enumerate() {
            if f64::from(v) < SEED_MAX && !g.blocked(k) {
                hd.push(f64::from(v), k);
            }
        }
        // f32 올림으로 같은 열쇠가 여러 번 들어와도 처음 유효한 최단 거리만 퍼뜨린다.
        let mut done = [false; N];
        while hd.size() > 0 {
            let c = hd.pop();
            let kc = hd.lk;
            // JS와 같게: 담긴 값(f32로 반올림됨)이 꺼낸 열쇠(f64)보다 작으면 건너뛴다. 낡은 열쇠를 거르려는 검사인데, 값이 f32로
            // 아래로 반올림된 칸도 건너뛰어 그 칸에서 더 퍼지지 않는다 — JS의 이상(빈 세계에서 위협 하나면 열린 칸의 절반쯤이 1e9로 남는다).
            // JS를 고칠 때 여기도 함께 고친다.
            if kc > f64::from(a[c]) || done[c] {
                continue;
            }
            done[c] = true;
            for (n, w) in neighbors(g, c) {
                let v = kc + w;
                if v < f64::from(a[n]) {
                    a[n] = v as f32;
                    hd.push(v, n);
                }
            }
        }
    }

    /// 도망 지도를 다시 만든다(JS `buildFlee`). `threats`는 위협의 자리 (x, z). 위협이 없으면 지난 지도를 그대로 둔다.
    pub fn build_flee(&mut self, g: &Grid, threats: impl IntoIterator<Item = (f64, f64)>, f: &FleeRule) {
        self.dw.fill(FAR);
        let mut any = false;
        for (x, z) in threats {
            self.dw[k_of(x, z)] = 0.0;
            any = true;
        }
        if !any {
            return;
        }
        self.relax(g, true);
        for k in 0..N {
            self.flee[k] = if g.blocked(k) { FAR } else { (-f.k * min(f64::from(self.dw[k]), f.cap)) as f32 };
        }
        self.relax(g, false);
    }

    /// 칸 `k` 옆에서 도망 값이 가장 낮은 칸 — 없으면 `None`(JS `bestFlee`의 -1).
    pub fn best_flee(&self, g: &Grid, k: usize) -> Option<usize> {
        let mut b = f64::from(self.flee[k]);
        let mut bi = None;
        for (n, _) in neighbors(g, k) {
            let v = f64::from(self.flee[n]);
            if v < b - 0.001 {
                b = v;
                bi = Some(n);
            }
        }
        bi
    }
}

/// 개체가 길을 따라가는 데이터 — 찾은 길 · 다시 찾기까지의 시간 · 그 길의 목표 · 어슬렁 목표와 시간(JS 개체의 `path` · `pathT` · `pgx` · `pgz` · `wp` · `wT`).
/// 개체가 들고 있고, 이 모듈의 함수로만 바뀐다.
#[derive(Debug, Clone, PartialEq, Default, serde::Serialize, serde::Deserialize)]
pub struct Nav {
    /// 찾은 길(남은 점들). 처음엔 없음.
    path: Option<Vec<[f64; 2]>>,
    /// 다시 찾기까지의 시간.
    path_t: f64,
    /// 그 길의 목표 x.
    pgx: f64,
    /// 그 길의 목표 z.
    pgz: f64,
    /// 어슬렁 목표.
    wp: Option<[f64; 2]>,
    /// 어슬렁 시간.
    w_t: f64,
}

impl Nav {
    /// 찾은 길(남은 점들).
    pub fn path(&self) -> Option<&[[f64; 2]]> {
        self.path.as_deref()
    }
    /// 다시 찾기까지의 시간.
    pub fn path_t(&self) -> f64 {
        self.path_t
    }
    /// 어슬렁 목표.
    pub fn wander_point(&self) -> Option<[f64; 2]> {
        self.wp
    }
    /// 틱마다: 다시 찾기까지의 시간을 준다(JS `resetIntent`의 `pathT`).
    pub(crate) fn tick(&mut self, dt: f64) {
        if self.path_t > 0.0 {
            self.path_t -= dt;
        }
    }
}

/// 찾은 길을 버린다(JS `e.path = null; e.pathT = 0` — 마법사의 목적지가 바뀔 때).
pub fn reset_path(e: &mut Actor) {
    let nav = e.nav_mut();
    nav.path = None;
    nav.path_t = 0.0;
}

/// 다음에 갈 점(JS `getWay`): 보이면 곧장, 아니면 A* 길의 다음 점(길이 없으면 목표).
pub fn get_way(p: &mut Path, g: &Grid, e: &mut Actor, tx: f64, tz: f64) -> [f64; 2] {
    let (x, z, r) = (e.x(), e.z(), e.r());
    if los(g, x, z, tx, tz, r * LOS_BODY) {
        return [tx, tz];
    }
    let nav = e.nav_mut();
    if nav.path.is_none() || nav.path_t <= 0.0 || (nav.pgx - tx).abs() + (nav.pgz - tz).abs() > REPATH_MOVE {
        nav.path = Some(p.astar(g, x, z, tx, tz).unwrap_or_default());
        nav.path_t = REPATH_T;
        nav.pgx = tx;
        nav.pgz = tz;
    }
    let path = nav.path.get_or_insert_with(Vec::new);
    // JS `shift`를 되풀이 — 앞에서 몇 개를 떼는지 센 뒤 한 번에 뗀다.
    let mut skip = 0;
    while skip < path.len() {
        let near = hypot(path[skip][0] - x, path[skip][1] - z) < WAYPOINT_NEAR;
        let next_seen = path.len() - skip > 1 && los(g, x, z, path[skip + 1][0], path[skip + 1][1], r * LOS_BODY);
        if !(near || next_seen) {
            break;
        }
        skip += 1;
    }
    path.drain(..skip);
    path.first().copied().unwrap_or([tx, tz])
}

/// 이번 틱에 (tx, tz)로 `spd`만큼 가려는 의도를 둔다(JS `moveTo`). 남은 거리를 돌려준다.
pub fn move_to(e: &mut Actor, tx: f64, tz: f64, spd: f64, dt: f64) -> f64 {
    let (dx, dz) = (tx - e.x(), tz - e.z());
    let d = hypot(dx, dz);
    if d < ARRIVE || dt <= 0.0 {
        return d;
    }
    let s = min(spd, d / dt);
    e.set_intent(dx / d * s, dz / d * s);
    e.set_face(atan2(dx, dz));
    e.set_mv(s);
    d
}

/// 목표로 간다 — [`get_way`]의 점으로 [`move_to`](JS `go`).
#[allow(clippy::too_many_arguments)] // JS `go(P, g, e, tx, tz, spd, dt)`와 같은 인자.
pub fn go(p: &mut Path, g: &Grid, e: &mut Actor, tx: f64, tz: f64, spd: f64, dt: f64) {
    let w = get_way(p, g, e, tx, tz);
    move_to(e, w[0], w[1], spd, dt);
}

// 어슬렁(JS `wander`)의 틀 — 쉬는 · 걷는 시간과 고를 확률은 data/rules.json `ai.wander`([`WanderRule`]).
/// 목표 후보를 뽑아 보는 횟수.
const WANDER_TRIES: u32 = 6;
/// 목표에 이만큼 가까우면 다 왔다(m).
const WANDER_NEAR: f64 = 0.15;

/// 어슬렁: 가끔 둘레(`rad` m)의 보이는 빈 점을 골라 `spd`로 걷는다(JS `wander`). `w`: 쉬는 시간 · 고를 확률 · 걷는 시간.
pub fn wander(g: &Grid, rnd: &mut Rand, e: &mut Actor, dt: f64, spd: f64, rad: f64, w: &WanderRule) {
    let (x, z, r) = (e.x(), e.z(), e.r());
    let nav = e.nav_mut();
    nav.w_t -= dt;
    if nav.wp.is_none() || nav.w_t <= 0.0 {
        nav.wp = None;
        nav.w_t = w.idle[0] + rnd.next() * w.idle[1];
        if rnd.next() < w.p {
            for _ in 0..WANDER_TRIES {
                let tx = x + (rnd.next() * 2.0 - 1.0) * rad;
                let tz = z + (rnd.next() * 2.0 - 1.0) * rad;
                if !g.solid_at(tx, tz) && los(g, x, z, tx, tz, r) {
                    nav.wp = Some([tx, tz]);
                    nav.w_t = w.walk[0] + rnd.next() * w.walk[1];
                    break;
                }
            }
        }
    }
    if let Some([wx, wz]) = e.nav().wp {
        if move_to(e, wx, wz, spd, dt) < WANDER_NEAR {
            e.nav_mut().wp = None;
        }
    }
}
