// 지형은 장식이다. 위치는 장소의 pos, 이동 시간과 열림 여부는 엔진의 lobby가 결정한다.
export function projectPlaces(places) {
  const all = Object.values(places);
  const axis = (k, size) => {
    const values = all.map(p => p.pos[k]), min = Math.min(...values), max = Math.max(...values);
    return pos => max === min ? size / 2 : 52 + (pos[k] - min) * (size - 104) / (max - min);
  };
  const x = axis(0, 380), y = axis(1, 520);
  return Object.fromEntries(all.map(p => [p.id, [x(p.pos), y(p.pos)]]));
}

export function itinerary(lobby, to, requests, slots, extra = 0) {
  const cost = lobby.travel[to] + extra;
  if (!lobby.open.includes(to) || to === lobby.at || !Number.isInteger(cost) || cost <= 0) return null;
  const arrival = (lobby.clock.day - 1) * slots + lobby.clock.slot + cost;
  const start = Math.ceil(arrival / slots) * slots;
  const offers = lobby.req.incoming.filter(o => requests[o.id].place === to);
  return { to, cost, arrival, start, offers: offers.filter(o => arrival < o.until * slots), expired: offers.some(o => arrival >= o.until * slots) };
}

// 같은 곡선을 왕복한다. 도착 판정은 경과 비율로, 점의 위치는 곡선의 실제 길이로 정한다.
function route([x, y], [u, v]) {
  const bend = Math.sign(v - y || u - x) * .17;
  return `M${x} ${y} Q${(x + u) / 2 + (v - y) * bend} ${(y + v) / 2 - (u - x) * bend} ${u} ${v}`;
}

const mountains = [[-4,91,1.2],[32,111,.86],[76,94,1.36],[113,114,.95],[144,88,1.12],[244,126,.86],[270,109,1.5],[318,124,1.12],[361,91,1.24],[18,298,1.08],[48,310,.76],[345,300,.85],[369,280,1.15]];
const forests = [[16,140],[87,165],[145,199],[194,149],[303,154],[340,225],[85,249],[124,268],[205,235],[287,330],[338,350],[159,324],[48,405],[103,451],[259,441],[300,486],[160,499],[32,485]];
const river = 'M110 70Q87 112 139 141T151 219C118 265 201 265 148 309S64 348 85 380S92 419 31 457L-16 466';
const ground = `
<rect width="380" height="520" fill="#e8d9aa"/>
<path fill="#d4dbad" d="M0 102Q82 174 164 127T380 107V520H0Z"/>
<path fill="#b9cc9e" d="M0 134Q63 110 116 182T262 173T380 145V305Q288 259 213 305T0 276Z"/>
<path fill="#e1d7a3" d="M0 240Q60 200 150 286T314 250L380 210V410L304 468Q240 411 164 423T0 367Z"/>
<path fill="#c5cf99" d="M0 288Q48 265 90 290T157 300T209 355T310 336T380 311V356Q305 389 223 380T106 410T0 350Z"/>
<path fill="#eeead5" d="M0 0H380V75Q319 58 279 78T186 64T77 72T0 55Z"/>
<path fill="#7ab3ae" stroke="#f9edc4" stroke-width="5" d="M390 281Q308 333 355 390T306 442Q237 462 274 485T208 512L172 528H390Z M-8 410Q55 427 47 460T132 531H-8Z"/>
<path fill="none" d="${river}" stroke="#f5eecb" stroke-width="12"/><path fill="none" d="${river}" stroke="#76ada8" stroke-width="8"/>
<path d="M146 303Q183 282 223 337T312 359L369 377" fill="none" stroke="#78b1ad" stroke-width="5"/>
${mountains.map(([x,y,s]) => `<g transform="translate(${x} ${y}) scale(${s})">
<path d="M-32 0L0 -45L31 0L8 -4L-5 1Z" fill="#879486" stroke="#687d74" stroke-width="1.4"/>
<path d="M-30 -1L0 -44L-6 -16L-14 -11L-13 -6Z" fill="#bbc2a7"/>
<path d="M-17 -21L0 -44L15 -22L6 -26L1 -20L-4 -28Z" fill="#fff8db"/></g>`).join('')}
${forests.map(([x,y]) => `<g transform="translate(${x} ${y})">${[[0,0],[15,-6],[30,2],[7,11],[22,14]].map(([a,b],i) =>
  `<path transform="translate(${a} ${b})" d="M0 3V-4M-8 0L-4 -8H-6L0 -19L6 -8H4L8 0Z" stroke="#466f5f" stroke-linejoin="round" fill="${i%2 ? '#5d8a71':'#81a574'}"/>`).join('')}</g>`).join('')}
<g transform="translate(340 44)" stroke="#566b58" fill="none"><circle r="18"/><circle r="15"/><path d="M0 -25L5 -5L22 0L5 5L0 22L-5 5L-22 0L-5 -5Z" fill="#fff1c3"/><path d="M0 -25V0L5 -5ZM-22 0H0L-5 5ZM0 22V0L5 5Z" fill="#48695b"/></g>`;

const buildings = {
  village: '<path d="M-10 9V-2L0 -10L10 -2V9Z" fill="#fff4cc"/><path d="M-13 -2L0 -13L13 -2L10 0L0 -8L-10 0Z" fill="#d37444"/><path d="M-2 9V2H2V9" fill="#91663d"/>',
  shop: '<path d="M-10 9V-2H10V9Z" fill="#fff3bb"/><path d="M-13 -1L-9 -10H9L13 -1Q10 5 6 -1Q3 5 0 -1Q-3 5 -6 -1Q-10 5 -13 -1Z" fill="#f3a250"/><path d="M-5 -9L-6 -1M5 -9L6 -1" stroke="white"/>',
  school: '<path d="M-7 10V-3H7V10Z" fill="#fff4cb"/><path d="M-11 -3L0 -16L11 -3Z" fill="#8a719d"/><path d="M0 0V6"/>',
};
function marker(p, xy, open, current, selected, above, compact) {
  const labelY = above ? -36 : 34, w = p.name.length * 13 + 15;
  const style = current ? 'here' : selected ? 'chosen' : open ? 'available' : 'closed';
  const interactive = !compact && open && !current;
  return `<g transform="translate(${xy})" class="pin ${style}" ${interactive ? `data-go="${p.id}" tabindex="0" role="button" aria-pressed="${selected}" aria-label="${p.name}"` : ''}>
  <rect x="-46" width="92" y="${above ? -52 : -22}" height="70" fill="transparent"/>
  <circle class="seal" r="19"/>
  <g stroke="#314740" stroke-width="1.6" stroke-linejoin="round">${open ? buildings[p.kind] || buildings.village : '<path d="M-6 0V-6A6 6 0 0 1 6 -6V0" fill="none" stroke="#fff3cf" stroke-width="3"/><rect x="-9" y="-2" width="18" height="13" rx="3" fill="#fff3cf"/>'}</g>
  <rect class="tag" x="${-w/2}" y="${labelY-13}" width="${w}" height="26" rx="12"/>
  <text y="${labelY+5}" text-anchor="middle">${p.name}</text></g>`;
}

export function atlas(places, points, lobby, to, compact = false) {
  const a = points[lobby.at], b = points[to];
  const pins = Object.values(places).filter(p => !compact || p.id === lobby.at || p.id === to);
  const path = b ? route(a, b) : '';
  const above = p => {
    if (compact) return points[p.id][1] < Math.max(a[1], b[1]);
    return pins.some(q => {
      const [x, y] = points[p.id], [u, v] = points[q.id];
      return v > y && v - y < 65 && Math.abs(x - u) < 94;
    });
  };
  const box = compact ? [Math.min(a[0], b[0])-60, Math.min(a[1], b[1])-56, Math.abs(a[0]-b[0])+120, Math.abs(a[1]-b[1])+118].join(' ') : '0 0 380 520';
  return `<svg viewBox="${box}" class="atlas" xmlns="http://www.w3.org/2000/svg" aria-label="세계지도">
  ${ground}
  ${b ? `<path d="${path}" fill="none" stroke="#fff6d3" stroke-width="8"/><path class="trail" d="${path}" fill="none" stroke="#b34a28" stroke-width="4" stroke-linecap="round" stroke-dasharray="3 8"/>` : ''}
  ${compact ? `<path class="passed" d="${path}" fill="none" stroke="#156760" stroke-width="5" stroke-linecap="round"/>` : ''}
  ${pins.map(p => marker(p, points[p.id], lobby.open.includes(p.id), p.id === lobby.at, p.id === to, above(p), compact)).join('')}
  ${compact ? `
  <g class="traveller"><circle r="14" fill="#b94224" opacity=".32"/><circle r="9" fill="#ec562b" stroke="#fffcec" stroke-width="3"/></g>` : ''}</svg>`;
}

export function trackRoute(svg) {
  const path = svg.querySelector('.passed'), dot = svg.querySelector('.traveller'), length = path.getTotalLength();
  path.style.strokeDasharray = String(length);
  return fraction => {
    const p = path.getPointAtLength(length * fraction);
    path.style.strokeDashoffset = String(length * (1 - fraction));
    dot.setAttribute('transform', `translate(${p.x} ${p.y})`);
  };
}
