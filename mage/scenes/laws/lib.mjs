// 법칙 감사 1 ~ 9 가 함께 쓰는 줄이기. 마당은 scenes/45/kit.mjs 의 것을 그대로 쓴다
export { yard, g, line, RAW, L, name, tale } from '../45/kit.mjs';
export { day, eve, scat, spots, gulp } from '../../engine/test/lives.js';
import { name } from '../45/kit.mjs';
// 끝낸 몸짓을 [시각(시간), 무엇, 얼마] 로
export const acts = (w, k = 1) => ((t) => w.did(k).map((d) => ((t += d.sec ?? 0), [Math.round((t / 3600) * 100) / 100, d.do === 'join' ? d.how : d.do, d.act.what?.like ?? d.act.pose ?? d.act.what?.hand ?? '', d.n !== undefined ? Math.round(d.n * 100) / 100 : d.no ? '!' : '', d.sec])))(0);
export const ate = (w, k = 1, like) => acts(w, k).filter((a) => a[1] === 'gulp' && a[3] > 0 && (!like || a[2] === like));
export const sum = (A) => Math.round(A.reduce((s, a) => s + (+a[3] || 0), 0) * 100) / 100;
export const body = (w, k = 1) => ((b) => ({ ...Object.fromEntries(Object.entries(b.g).map(([n, v]) => [n, Math.round(v)])), sick: Math.round(b.sick ?? 0), wounds: Object.fromEntries(Object.entries(b.wounds ?? {}).map(([n, v]) => [n, Math.round(v)])), alive: b.alive }))(w.own.bodies.read.of(w.k(k)));
export const know = (w, k = 1, re = /./) => Object.fromEntries(Object.entries(w.mind(k).know).map(([q, e]) => [q[0] === 'l' ? '두고두고 ' + name('e ' + q.slice(2)) : q[0] === 'x' ? '끝까지 간 ' + q.slice(2) : name(q), e]).filter(([q]) => re.test(q)));
export const show = (...x) => console.log(...x.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))));
