// 흙이 배부르다고 잘못 아는 사람의 하루: 먹어 보고 고쳐 아나
import { day, show, gulp } from './p.mjs';
show('흙을 먹으면 배부르더라(거짓)', day((l) => { for (const i of [15, 16, 17]) gulp(l, i).push({ what: 'hunger', rate: -10, for: 14400 }); }, { more: [{ kind: '흙', n: 20, at: { p: [0, 0, 1] } }] }));
