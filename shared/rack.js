// 같은 중립 룬을 두 번 사지 않는다. 장비를 벗어도 남는 소유분만 센다.
export function ownsRune(kit,key,m,board) {
  const part=kit.parts[key];
  return !!part && [...m.pieces,...(board?.bag||[]),...(board?.pieces||[])].some(p=>kit.parts[p.key]===part);
}
export function rack(kit,gear,m,board) {
  const body=kit.body+kit.growth.slice(0,2*(m.lv.body||0));
  let open=body,parts=kit.base;
  for(const id of Object.values(gear)) if(kit.gear[id]) {
    const [cells,extra]=kit.gear[id];open+=cells;parts+=extra;
  }
  for (const p of [...m.pieces,...(board?.bag||[]),...(board?.pieces||[])]) parts+=kit.parts[p.key]||'';
  return {body,open:[...new Set(open)].join(''),parts:[...new Set(parts)].join('')};
}
