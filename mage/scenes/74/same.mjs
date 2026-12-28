// 검토 74: 저장해 이은 세계가 줄곧 산 세계와 글자까지 같은가. 같지 않으면 처음 갈라진 때와 그 값
export const copy = (x) => JSON.parse(JSON.stringify(x));
export const diff = (a, b, p = '', out = []) => {
  if (out.length > 5 || a === b) return out;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return out.push(`${p}: ${JSON.stringify(a)?.slice(0, 90)} | ${JSON.stringify(b)?.slice(0, 90)}`), out;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], `${p}.${k}`, out);
  return out;
};
// make(saved) 세계, at 저장하는 때들(초), len 잇고 나서 살리는 초, step 견주는 간격. poke(w, t) 그때 세계에 손대는 것(둘에 똑같이)
export const same = (name, make, { at, len, step = 60, poke } = {}) => {
  const a = make(), t0 = Date.now(), rows = [], L = [...at].sort((x, y) => x - y), end = L.at(-1) + len, open = [];
  for (let t = 0; t < end; t += step) {
    if (L.includes(t)) open.push({ t, w: make(copy(a.save())) });
    poke?.(a, t); for (const o of open) if (!o.bad) poke?.(o.w, t);
    a.run(step);
    const S = JSON.stringify(a.save());
    for (const o of open) {
      if (o.bad || t + step > o.t + len) continue;
      o.w.run(step);
      const B = JSON.stringify(o.w.save());
      if (B !== S) (o.bad = `${o.t}초에 저장 → ${t + step - o.t}초 뒤 갈라짐`), rows.push(o.bad + ' ' + diff(JSON.parse(S), JSON.parse(B)).slice(0, 3).join(' ; '));
      else if (t + step === o.t + len) rows.push(`${o.t}초에 저장 → ${len}초 같음`);
    }
  }
  console.log(`[${name}] ${((Date.now() - t0) / 1000).toFixed(0)}초 걸림\n  ` + rows.join('\n  '));
  return rows;
};
