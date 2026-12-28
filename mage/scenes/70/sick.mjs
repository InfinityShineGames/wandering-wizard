// 검토 70: 크게 데인 것을 배우나. 정말 마음(trust.learn)을 거쳐서. 불붙은 장작 곁 0.3m에 3초 · 30초 서게 하고, 그 뒤 불 곁의 앎이 얼마나 달라졌나
const R = process.argv[2] ?? new URL('../..', import.meta.url).pathname;
const { credit } = await import(R + '/engine/2-mind/credit.js');
// 다친 데는 저절로 생기지 않는다(idle 0). 불 곁에 있은 시간만 바꾼다
for (const sec of [1, 3, 10, 30, 120, 600]) {
  const h = sec / 3600, L = [{ key: '불 곁', x: h, b: {}, one: 1, n: {} }, { key: '서 있기', x: h, b: {}, one: 1, n: {}, held: 100 }],
    r = credit(L, { hurt: 0 }, { hurt: 30 }, { h, idle: { hurt: [0, 0] }, doubt: 0.6 }), b = r.know.find(([k]) => k === '불 곁')?.[2] ?? 0;
  console.log(`${sec}초에 다침 30: 「불 곁」의 앎 한 시간에 ${b.toFixed(1)} -> 다음에 ${sec}초 있으면 ${(b * h).toFixed(2)} 다치리라 여김`);
}
