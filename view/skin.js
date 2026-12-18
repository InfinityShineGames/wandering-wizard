// UI 재질(스킨): 픽셀 틀·버튼·아이콘을 코드로 그려 CSS 변수로 건넨다.
// 재질의 색과 장식은 view/look.json의 skins에 있고, 장마다 CHAPTERS[].skin으로 고른다. 새 장식 종류(deco)만 여기에 그림을 더한다.
// 틀은 12×12 픽셀 그림 하나를 border-image로 9칸 나눠 늘린다(모서리 4px는 그대로, 변은 반복).
// 화면에서는 --px배(정수)로 키우고 image-rendering:pixelated로 픽셀을 그대로 보인다.

const S = 12, B = 4;

/** 틀 하나. p: 외곽선 o, 밝은 면 hi, 가운데 mid, 그늘 lo, 안쪽 in, 모서리 장식 deco('iron'|'gem'|'stitch'), 장식 색 c1·c2·c3 */
function frame(p) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d');
  const put = (x, y, c) => { if (!c) return; g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const d = Math.min(x, y, S - 1 - x, S - 1 - y);
    const corner = (x === 0 || x === S - 1) && (y === 0 || y === S - 1);
    if (corner) continue;                       // 모서리 1px을 깎아 둥근 픽셀 틀
    const tl = (y === d || x === d) && !(y === S - 1 - d || x === S - 1 - d); // 위·왼쪽 면
    let c;
    if (d === 0) c = p.o;
    else if (d === 1) c = tl ? p.hi : p.lo;     // 바깥 모서리: 빛은 위·왼쪽에서
    else if (d === 2) c = p.mid;
    else if (d === 3) c = tl ? p.lo : p.mid;    // 안쪽 모서리: 안이 한 단 들어가 보이게
    else c = p.in;
    put(x, y, c);
  }
  const corners = [[1, 1], [S - 4, 1], [1, S - 4], [S - 4, S - 4]];
  if (p.deco === 'iron') for (const [x, y] of corners) {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) put(x + i, y + j, p.c1);
    put(x, y, p.c2); put(x + 1, y + 1, p.c3);  // 밝은 귀퉁이 + 가운데 못
  }
  if (p.deco === 'gem') for (const [x, y] of corners) {
    put(x + 1, y, p.o); put(x, y + 1, p.o); put(x + 2, y + 1, p.o); put(x + 1, y + 2, p.o);
    put(x + 1, y + 1, p.c1);
  }
  if (p.deco === 'stitch') for (let k = 4; k < S - 4; k += 2) {
    put(k, 2, p.c1); put(k, S - 3, p.c1); put(2, k, p.c1); put(S - 3, k, p.c1);
  }
  return cv.toDataURL();
}

/** 9×9 픽셀 아이콘. 문자열 그림('#'=칠함) 또는 함수(x,y)→bool */
export function icon(art, col, size = 9) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d');
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const v = typeof art === 'function' ? art(x, y) : (art[y] || '')[x];
    if (!v || v === '.') continue;
    g.fillStyle = typeof v === 'string' && v !== '#' ? col[v] || col['#'] : (col['#'] || col);
    g.fillRect(x, y, 1, 1);
  }
  return cv.toDataURL();
}
const GEAR = ['....#....', '.#.###.#.', '..#####..', '.##...##.', '###...###', '.##...##.', '..#####..', '.#.###.#.', '....#....'];
const ART = {
  up: ['....#....', '...###...', '..#####..', '.#######.', '...###...', '...###...', '...###...', '...###...', '.........'],
  book: ['.........', '.###.###.', '#...#...#', '#.#.#.#.#', '#...#...#', '#.#.#.#.#', '#...#...#', '.###.###.', '....#....'],
  lock: ['.........', '...###...', '..#...#..', '..#...#..', '.#######.', '.###.###.', '.###.###.', '.#######.', '.........'],
  coin: ['..ooooo..', '.ohhyyyo.', 'ohyyyyyyo', 'oyyydyyyo', 'oyyydyyyo', 'oyyydyyyo', 'oyyyyyyyo', '.oyyyyyo.', '..ooooo..'],
  bag: ['...###...', '..#...#..', '.#######.', '#.......#', '#..###..#', '#..#.#..#', '#..###..#', '#.......#', '.#######.'],
  check: ['.........', '.........', '.......#.', '......##.', '.#...##..', '.##.##...', '..###....', '...#.....', '.........'],
};

const ZAP = { o: '#08262e', hi: '#e2fdff', mid: '#7fe7ff', lo: '#2b8aa2' }; // 고른 것 표시는 모든 재질에서 번개색

/** 재질 하나(view/look.json의 skins 항목)를 CSS 변수로 건넨다. 틀·아이콘은 data URL. */
export function applySkin(s, id) {
  const r = document.documentElement.style;
  const url = (u) => `url("${u}")`;
  r.setProperty('--f-panel', url(frame(s.panel)));
  r.setProperty('--f-chip', url(frame(s.chip)));
  r.setProperty('--f-sel', url(frame({ ...ZAP, in: s.chip.in })));
  r.setProperty('--f-play', url(frame(s.play)));
  r.setProperty('--ui-ink', s.ink); r.setProperty('--ui-dim', s.dim); r.setProperty('--ui-back', s.back);
  const ic = { '#': s.ink };
  r.setProperty('--i-gear', url(icon(GEAR, ic)));
  r.setProperty('--i-up', url(icon(ART.up, ic)));
  r.setProperty('--i-book', url(icon(ART.book, ic)));
  r.setProperty('--i-bag', url(icon(ART.bag, ic)));
  r.setProperty('--i-lock', url(icon(ART.lock, { '#': s.dim })));
  r.setProperty('--i-check', url(icon(ART.check, { '#': '#8ee07a' })));
  r.setProperty('--i-coin', url(icon(ART.coin, { o: '#6b4a12', h: '#fff6c8', y: '#f2c94c', d: '#b8862a' })));
  document.documentElement.dataset.skin = id || '';
}
