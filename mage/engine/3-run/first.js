// 처음 기억을 심는다. 참을 읽고 마음에 쓰는 곳은 여기 하나뿐이고, 도는 동안에는 부르지 않는다
export const make = ({ known, truth, mind }) => (q, i) => mind.born({ me: q.face ?? i, nature: q.nature ?? {}, since: q.since ?? 0, roams: q.roams ?? [], heart: q.heart ?? {}, likes: q.likes ?? {}, start: truth.start ?? 0, first: known.first.length });
