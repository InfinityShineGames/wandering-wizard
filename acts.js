// 행위 — 말도 손도 같은 행위를 쓴다. 새 행위는 여기 한 줄이면 고르고, 말하고, 부탁할 수 있다.
// self: 내가 할 때의 단추. slots: 채울 자리와 그 조사. t: 알릴 때 · 부탁할 때의 단추. past · ask: 해요 · 반말 · 하오. stem: 「하지 마세요」의 앞부분
export const ACTS = {
  이동: { self: '가기', who: ['사람', '늑대'], slots: { to: '로' }, t: ['갔다', '가 달라'], past: ['갔어요', '갔어', '갔소'], ask: ['가 주세요', '가 줘', '가 주시오'], stem: '가' },
  옮김: { self: '옮기기', who: ['w', '사람'], slots: { what: '을', to: '에게' }, t: ['옮겼다', '옮겨 달라'], past: ['옮겼어요', '옮겼어', '옮겼소'], ask: ['가져다주세요', '가져다줘', '가져다주시오'], stem: '옮기' },
  때림: { self: '때리기', who: ['사람'], slots: { whom: '을' }, t: ['때렸다', '때려 달라'], past: ['때렸어요', '때렸어', '때렸소'], ask: ['때려 주세요', '때려 줘', '때려 주시오'], stem: '때리' },
  던짐: { self: '던지기', who: ['사람'], slots: { whom: '에게' }, only: '요청', t: ['던졌다', '던져 달라'], past: ['돌을 던졌어요', '돌을 던졌어', '돌을 던졌소'], ask: ['돌을 던져 주세요', '돌을 던져 줘', '돌을 던져 주시오'], stem: '돌을 던지' },
};
// 이름표: 조합과 조건이 맞으면 붙는 이름. 부르고 소리 내는 데만 쓰고, 판단에는 쓰지 않는다. 없으면 행위의 이름으로 부른다
export const LABELS = [
  { do: '이동', is: ['말한 이에게'], name: '오기', past: ['내게 왔어요', '내게 왔어', '내게 왔소'], ask: ['이리 와 주세요', '이리 와', '이리 오시오'], stem: '가까이 오', drop: ['to'] },
  { do: '이동', is: ['집 안으로'], name: '숨기', past: ['집으로 들어갔어요', '집으로 들어갔어', '집으로 들어갔소'], ask: ['집으로 들어가 주세요', '집으로 들어가', '집으로 들어가시오'], stem: '집으로 들어가', drop: ['to'] },
  { do: '이동', is: ['집 밖으로'], name: '나오기', past: ['밖으로 나갔어요', '밖으로 나갔어', '밖으로 나갔소'], ask: ['밖으로 나와 주세요', '밖으로 나와', '밖으로 나오시오'], stem: '밖으로 나오', drop: ['to'] },
  { do: '옮김', is: ['주인에게서', '제 손으로'], not: ['제 것'], name: '훔치기', past: ['훔쳤어요', '훔쳤어', '훔쳤소'], ask: ['훔쳐 주세요', '훔쳐 줘', '훔쳐 주시오'], stem: '훔치', drop: ['to'] },
  { do: '옮김', is: ['주인에게서'], not: ['제 것'], name: '훔쳐다 주기', past: ['훔쳐다 줬어요', '훔쳐다 줬어', '훔쳐다 줬소'], ask: ['훔쳐다 주세요', '훔쳐다 줘', '훔쳐다 주시오'], stem: '훔쳐다 주' },
  { do: '옮김', is: ['제 것', '제 손으로'], name: '되찾기', past: ['되찾았어요', '되찾았어', '되찾았소'], ask: ['되찾으세요', '되찾아', '되찾으시오'], stem: '되찾', drop: ['to'] },
  { do: '옮김', is: ['제 손으로'], name: '가져가기', past: ['가져갔어요', '가져갔어', '가져갔소'], ask: ['가져가세요', '가져가', '가져가시오'], stem: '가져가', drop: ['to'] },
  { do: '옮김', is: ['제 손에서'], name: '건네기', past: ['줬어요', '줬어', '줬소'], ask: ['주세요', '줘', '주시오'], stem: '주' },
  { do: '옮김', is: ['제 손에서', '주인에게'], name: '돌려주기', past: ['돌려줬어요', '돌려줬어', '돌려줬소'], ask: ['돌려주세요', '돌려줘', '돌려주시오'], stem: '돌려주' },
  { do: '옮김', is: ['제 손에서', '그릇에'], name: '몰래 넣기', past: ['넣었어요', '넣었어', '넣었소'], ask: ['넣어 주세요', '넣어 줘', '넣어 주시오'], stem: '넣' },
];
// 조합의 성질: 누가 누구에게서 누구에게로, 주인은 누구이고 말하는 사람은 누구인가
export function marksOf(a, x = {}) { const L = [], t = a.to ?? {}; if (a.do === '이동') { if (t.by && t.by === x.by) L.push('말한 이에게'); if (t.in === true) L.push('집 안으로'); if (t.in === false) L.push('집 밖으로'); } if (a.do === '옮김') { if (x.of && x.of === a.who) L.push('제 것'); if (x.of && a.from === x.of) L.push('주인에게서'); if (x.of && t.to === x.of && !t.box) L.push('주인에게'); if (t.to === a.who && !t.box) L.push('제 손으로'); if (a.from === a.who) L.push('제 손에서'); if (t.box) L.push('그릇에'); } return L; }
export function labelOf(a, x) { const L = marksOf(a, x); let best = null; for (const q of LABELS) if (q.do === a.do && q.is.every((k) => L.includes(k)) && !q.not?.some((k) => L.includes(k)) && (!best || q.is.length > best.is.length)) best = q; return best; }
export const nameOf = (a, x) => labelOf(a, x)?.name ?? a.do;
// 마을 사람의 말도 같은 행위로 읽는다
export function actOf(c, by) { if (c.act) return c.act; const go = (to) => ({ do: '이동', who: c.s, to }); return { 온다: () => go({ by }), 간다: () => go({ by: c.to }), 들어간다: () => go({ in: true }), 나온다: () => go({ in: false }), 내놓는다: () => ({ do: '옮김', who: c.s, what: c.key, from: c.s, to: { to: by } }), 가져갔다: () => ({ do: '옮김', who: c.s, what: c.key, from: c.of, to: { to: c.s } }) }[c.v]?.() ?? null; }
// 알림을 기억에 적을 사실로 바꾼다
export const factOf = (a) => (a.do === '이동' ? { v: a.who === '늑대' ? '있다' : '갔다', at: a.to.x != null ? { x: a.to.x, z: a.to.z } : null, home: a.to.in } : a.do === '옮김' ? { v: a.to.box ? '넣었다' : a.to.to === a.who ? '가져갔다' : '건넸다', on: a.to.to } : a.do === '때림' ? { v: '해쳤다', o: a.whom } : { v: a.do });
