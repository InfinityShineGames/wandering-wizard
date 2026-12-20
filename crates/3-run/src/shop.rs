//! 상점 — 웨이브 사이 상점(룬 · 젬을 이번 판 금화로 사서 판에 끼움) · 연구(무료 룬 하나) · 준비(판만 고침) · 새로고침 · 합치기 · 가방.
//! JS `engine/3-run/shop.js`.

use crate::game::Game;
use crate::mission::{Phase, ShopKind};
use crate::night::{set_phase, start_night, start_wave};
use crate::RunOnly;
use serde::Deserialize;
use wiz_rules::board::{piece_def_price, PieceType};
use wiz_rules::content::RelicEnv;
use wiz_rules::spells::sync_board;
use wiz_rules::{Ev, Notice};

/// 상점 품목 하나(JS `{ type, key, price, sold }`).
#[derive(Debug, Clone, PartialEq, Deserialize, serde::Serialize)]
pub struct Offer {
    /// 종류.
    #[serde(rename = "type")]
    pub ty: PieceType,
    /// 이름.
    pub key: String,
    /// 값.
    pub price: f64,
    /// 팔렸나.
    #[serde(default)]
    pub sold: bool,
}

/// 품목 목록의 한 줄(JS `offerList`): 품목 또는 가방에 든 조각.
#[derive(Debug, Clone, PartialEq)]
pub enum OfferItem {
    /// 품목(품목 목록의 번호).
    Offer(usize),
    /// 가방의 조각(번호).
    Bagged(u32),
}

/// 상점에 나오는 조각 `n`개(JS `pieceOffers` — 가진 것은 최대 단계가 아니면 합치기로 나옴). `only_runes`면 룬만, 값 0.
pub fn piece_offers(g: &mut Game, n: usize, only_runes: bool) -> Vec<Offer> {
    let c = g.st.g.c.clone();
    let p = c.base().pieces();
    let mut pool: Vec<(PieceType, String)> = Vec::new();
    for (ty, list) in [(PieceType::Rune, &p.runes), (PieceType::Gem, &p.gems)] {
        if only_runes && ty == PieceType::Gem {
            continue;
        }
        for (k, d) in list.iter() {
            if crate::weave::owned(g, k, true) {
                continue;
            }
            let have = g.st.g.board.as_ref().and_then(|b| b.have_of(ty, k)).map(|q| q.lv());
            if have.is_none_or(|lv| lv < d.max) {
                pool.push((ty, k.to_string()));
            }
        }
    }
    for k in (1..pool.len()).rev() {
        let j = (g.st.g.rand.next() * (k as f64 + 1.0)) as usize;
        pool.swap(k, j);
    }
    pool.into_iter()
        .take(n)
        .map(|(ty, key)| {
            let price = if only_runes { 0.0 } else { piece_def_price(&c, ty, &key).unwrap_or(f64::NAN) };
            Offer { ty, key, price, sold: false }
        })
        .collect()
}

/// 웨이브를 막음 → 웨이브 상점(JS `offerPick`).
pub fn offer_pick(g: &mut Game) {
    let c = g.st.g.c.clone();
    set_phase(g, Phase::Shop);
    let shop = c.base().shop();
    let mut bonus = f64::from(shop.wave_bonus);
    let s = &g.st.g.score;
    let ctx = RelicEnv { purse: s.purse(), wave_kills: f64::from(s.wave_kills()), mason: f64::from(s.mason()), ..RelicEnv::default() };
    for v in g.st.g.relics.wave_end_gold(&c, &ctx) {
        bonus += v;
        g.emit(RunOnly::Interest { v });
    }
    g.st.g.score.add_purse(bonus);
    let offers = piece_offers(g, shop.offers as usize, false);
    if let Some(run) = g.run.as_mut() {
        run.reroll_cost = f64::from(shop.reroll_base);
        run.shop_kind = ShopKind::Wave;
        run.free_left = -1;
        run.offers = Some(offers);
    }
    open_board(g);
}

/// 판을 여는 화면(JS `openBoard`).
pub fn open_board(g: &mut Game) {
    g.dirty.screen = true;
    g.dirty.board = true;
    g.emit(RunOnly::OpenBoard);
}

/// 지금 상점의 품목 목록(품목 + 가방에 든 조각 — 뷰의 offer 번호는 이 목록의 번호, JS `offerList`).
pub fn offer_list(g: &Game) -> Vec<OfferItem> {
    let n = g.run.as_ref().and_then(|r| r.offers.as_ref()).map_or(0, Vec::len);
    let bag = g.st.g.board.as_ref().filter(|b| b.weave.is_none()).map_or(Vec::new(), |b| b.bag().iter().map(|q| OfferItem::Bagged(q.uid())).collect());
    (0..n).map(OfferItem::Offer).chain(bag).collect()
}

/// 품목 `i`를 산다(JS `takeOffer`).
pub fn take_offer(g: &mut Game, i: Option<i64>) {
    let list = offer_list(g);
    let Some(item) = i.filter(|i| *i >= 0).and_then(|i| list.get(i as usize)).cloned() else { return };
    let oi = match item {
        OfferItem::Bagged(uid) => {
            if let Some(b) = g.st.g.board.as_mut() {
                if b.weave.is_some() {
                    return;
                }
                b.hold_from_bag(uid);
            }
            g.dirty.board = true;
            return;
        }
        OfferItem::Offer(oi) => oi,
    };
    let Some(run) = g.run.as_ref() else { return };
    let Some(o) = run.offers.as_ref().and_then(|v| v.get(oi)).cloned() else { return };
    if o.sold || crate::weave::owned(g, &o.key, true) {
        return;
    }
    if g.st.g.score.purse() < o.price || (o.price == 0.0 && run.free_left == 0) {
        return;
    }
    let Some(b) = g.st.g.board.as_mut() else { return };
    if b.have_of(o.ty, &o.key).is_some() {
        if let Some(lv) = b.merge_up(o.ty, &o.key) {
            g.emit(RunOnly::Merged { ty: o.ty, key: o.key.clone(), lv });
        }
        sync_board(&mut g.st.g);
    } else {
        if b.hand().is_some() {
            return;
        }
        b.hold_new(o.ty, &o.key);
        if b.weave.is_some() {
            b.hand_to_bag();
        }
    }
    g.st.g.score.spend_purse(o.price);
    if let Some(run) = g.run.as_mut() {
        if o.price == 0.0 && run.free_left > 0 {
            run.free_left -= 1;
        }
        if let Some(x) = run.offers.as_mut().and_then(|v| v.get_mut(oi)) {
            x.sold = true;
        }
    }
    g.emit(RunOnly::Bought { ty: o.ty, key: o.key });
    g.dirty.board = true;
    g.dirty.screen = true;
}

/// 새로고침(JS `reroll`).
pub fn reroll(g: &mut Game) {
    let c = g.st.g.c.clone();
    let Some(run) = g.run.as_ref() else { return };
    if run.shop_kind != ShopKind::Wave || g.st.g.board.as_ref().is_some_and(|b| b.hand().is_some()) || !g.st.g.score.spend_purse(run.reroll_cost) {
        return;
    }
    let shop = c.base().shop();
    let offers = piece_offers(g, shop.offers as usize, false);
    if let Some(run) = g.run.as_mut() {
        run.reroll_cost += f64::from(shop.reroll_step);
        run.offers = Some(offers);
    }
    g.dirty.screen = true;
}

/// 손의 조각을 (x, y)에 놓는다(JS `boardPlace`).
pub fn board_place(g: &mut Game, x: i32, y: i32) {
    let c = g.st.g.c.clone();
    let Some(b) = g.st.g.board.as_mut() else { return };
    if let Some(uid) = b.place(&c, x, y) {
        sync_board(&mut g.st.g);
        g.emit(RunOnly::Placed { uid });
    } else if b.hand().is_some() {
        g.emit(Ev::Notice(Notice::of("no_fit")));
    }
    g.dirty.board = true;
}

/// 조각을 돌린다(JS `boardRotate`).
pub fn board_rotate(g: &mut Game, uid: u32) {
    let c = g.st.g.c.clone();
    let Some(b) = g.st.g.board.as_mut() else { return };
    let hand = b.hand().is_some();
    match b.rotate(&c, uid) {
        Some(false) => g.emit(Ev::Notice(Notice::of("no_room"))),
        Some(true) if !hand => sync_board(&mut g.st.g),
        _ => {}
    }
    g.dirty.board = true;
}

/// 판 위 조각을 든다(JS `boardLift`).
pub fn board_lift(g: &mut Game, uid: u32) {
    if g.st.g.board.as_mut().is_some_and(|b| b.lift(uid)) {
        sync_board(&mut g.st.g);
        g.dirty.board = true;
    }
}

/// 조각을 판다(JS `boardSell`).
pub fn board_sell(g: &mut Game, uid: u32) {
    if g.run.as_ref().is_some_and(|r| r.shop_kind == ShopKind::Prep) {
        return; // 조각은 영구 — 판 고치기에서는 팔지 않는다
    }
    let c = g.st.g.c.clone();
    let Some(b) = g.st.g.board.as_mut() else { return };
    let hand = b.hand().is_some();
    let Some(v) = b.sell(&c, uid) else { return };
    g.st.g.score.add_purse(v);
    if !hand {
        sync_board(&mut g.st.g);
    }
    g.dirty.board = true;
    g.dirty.screen = true;
}

/// 상점의 「다음」(JS `shopNext`): 웨이브 상점이면 다음 웨이브, 낮이면 다음 날 밤.
pub fn shop_next(g: &mut Game) {
    if g.st.g.board.as_ref().is_some_and(|b| b.hand().is_some()) {
        return;
    }
    let Some(run) = g.run.as_mut() else { return };
    if run.shop_kind == ShopKind::Prep {
        set_phase(g, Phase::Plan); // 판 고치기 → 의뢰 계획으로
        return;
    }
    if run.shop_kind == ShopKind::Wave {
        let next = run.wave + 1;
        set_phase(g, Phase::Fight);
        start_wave(g, next);
    } else {
        run.day += 1;
        start_night(g, false);
    }
}
