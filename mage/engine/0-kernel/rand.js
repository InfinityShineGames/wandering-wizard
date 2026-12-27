// 우연. 차례 수를 세지 않는다: 누가(무엇이, 어디가) · 언제 · 무엇 때문에 · 몇째인지를 섞으면 늘 같은 수가 나온다
// 그래서 한 사람의 우연이 다른 사람의 우연을 밀지 않고, 저장할 것도 없다
const mix = (h, k) => {
  k = Math.imul(k, 0xcc9e2d51);
  k = (k << 15) | (k >>> 17);
  h ^= Math.imul(k, 0x1b873593);
  h = (h << 13) | (h >>> 19);
  return (Math.imul(h, 5) + 0xe6546b64) | 0;
};
const end = (h) => {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};
// 번호는 32비트보다 클 수 있다. 위와 아래를 나눠 섞는다
const put = (h, v) => mix(mix(h, v | 0), Math.floor(v / 4294967296) | 0);
export const hash = (...v) => {
  let h = 0x2f6e2b1;
  for (const k of v) {
    if (typeof k === 'string') for (let i = 0; i < k.length; i++) h = mix(h, k.charCodeAt(i));
    else h = put(h, k);
  }
  return end(h);
};
// 0 이상 1 미만
export const chance = (...v) => hash(...v) / 4294967296;
// 새 번호: 언제 · 누가 만들었나 · 그때의 몇째. 온 세계가 함께 세는 수가 없다
export const number = (t, maker, nth) => (hash('위', t, maker, nth) & 0xfffff) * 4294967296 + hash('아래', t, maker, nth);
