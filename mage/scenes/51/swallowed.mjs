// 추운 저녁에 스스로 살게 두면 먹을 것이 아닌 것을 정말 삼키나, 삼킨 것이 몸에 남나. 앎은 바꾸지 않았다(밤이 추워진다고만)
import { eve } from '../../engine/test/lives.js';
const chill = (l) => { l.body.forEach((r) => r.pose && r.sky === '밤' && (r.l.find((x) => x.what === 'cold').rate = 6)); };
const w = eve(chill, { twigs: 0, H: 3, cold: 60, more: [{ kind: '돌', at: { p: [0.5, 0, 2] } }] }), R = w.own.things.read;
const see = (h) => console.log(h + '시간', '뱃속', JSON.stringify(R.gut(w.k(1)).map((o) => [o.kind, +o.n.toFixed(2)])), '삼킨 일', w.did(1).filter((d) => d.do === 'gulp').map((d) => d.act.what?.like + ' ' + (d.n ?? 0).toFixed(2) + (d.no ? '!' : '')).join(', '), '| 배', w.mind(1).self.belly.toFixed(2));
see(3); w.run(9 * 3600); see(12);
