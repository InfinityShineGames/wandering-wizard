// 일의 이름을 말의 줄기로 바꾼다. 「빠짐」이면 「빠졌」, 「옮음」이면 「옮았」. 새 일이 생겨도 이름만 있으면 말이 된다
const S = 0xac00,
  V = (c) => Math.floor(((c - S) % 588) / 28),
  F = (c) => (c - S) % 28,
  mk = (c, v, f) => String.fromCharCode(S + Math.floor((c - S) / 588) * 588 + v * 28 + f),
  M = 16,
  SS = 20;
// 모음 번호: ㅏ0 ㅐ1 ㅑ2 ㅓ4 ㅔ5 ㅕ6 ㅗ8 ㅘ9 ㅚ11 ㅜ13 ㅝ14 ㅟ16 ㅡ18 ㅢ19 ㅣ20
const bright = (w) => {
  const c = w.charCodeAt(w.length - 1);
  return [0, 2, 8].includes(V(c));
};
export function past(name) {
  const w = String(name),
    c = w.charCodeAt(w.length - 1),
    head = w.slice(0, -1);
  if (c >= S && c < S + 11172 && F(c) === 10) return head + mk(c, V(c), 8) + ([0, 2, 8].includes(V(c)) ? '았' : '었');
  if (!(c >= S && c < S + 11172) || F(c) !== M) return w + '했';
  const v = V(c);
  if (w.endsWith('름') && head) {
    const h = head.charCodeAt(head.length - 1);
    return head.slice(0, -1) + mk(h, V(h), 8) + (bright(head) ? '랐' : '렀');
  }
  if (w.endsWith('음') && head) return head + (bright(head) ? '았' : '었');
  if (w.endsWith('함')) return head + '했';
  if (w.endsWith('됨')) return head + '됐';
  if (v === 20) return head + mk(c, 6, SS);
  if (v === 8) return head + mk(c, 9, SS);
  if (v === 13) return head + mk(c, 14, SS);
  if (v === 18) return head + mk(c, head && bright(head) ? 0 : 4, SS);
  if (v === 11) return head + mk(c, 10, SS);
  if ([0, 1, 4, 5, 6].includes(v)) return head + mk(c, v, SS);
  return head + mk(c, v, 0) + '었';
}
// 해 줘서: 「꺼냄」 → 「꺼내」, 「지음」 → 「지어」
export function linking(name) {
  const p = past(name),
    c = p.charCodeAt(p.length - 1);
  return p.slice(0, -1) + mk(c, V(c), 0);
}
// 겪거나 배운 것을 가르칠 때: 무엇을 어떻게 해야 하나. 앎의 칸 이름에서 말로
export const LORE = {
  deep: ['기둥은 더 깊이 ', '박'],
  turns: ['묶을 때는 끈을 더 여러 번 ', '감'],
  tilt: ['덮을 때는 더 기울여', '야'],
  cut: ['물길은 더 깊이 ', '파'],
  wide: ['건널 것은 더 넓게 ', '놓'],
  nolash: ['이어 묶기만 하면 내려앉으니 가운데를 ', '받치'],
  vent: ['메운 데는 가운데를 ', '트'],
  dry: ['바닥은 물 위까지 ', '돋우'],
};
export const must = (st) => {
  const c = st.charCodeAt(st.length - 1),
    f = F(c),
    v = V(c);
  if (st === '야') return '야';
  if (f) return st + (bright(st) ? '아야' : '어야');
  return (
    { 0: st + '야', 13: st.slice(0, -1) + mk(c, 14, 0) + '야', 18: st.slice(0, -1) + mk(c, 4, 0) + '야', 20: st.slice(0, -1) + mk(c, 6, 0) + '야' }[
      v
    ] ?? st + '어야'
  );
};
