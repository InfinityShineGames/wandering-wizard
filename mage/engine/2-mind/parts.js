// 판단의 갈래들. 갈래 하나를 더하는 것은 여기 한 줄이다
// 갈래 하나는 (C 누구나 겉으로 아는 땅, M 기억, W 길, X 함께 쓰는 자) => {
//   born(m, o)      처음 기억의 칸을 놓는다
//   near(m, v)      닿은 것(들은 말, 눈앞의 일, 느낌, 결과)에서 제 기억을 고친다. 돌려준 참이면 다시 따져 본다
//   round(m, v)     둘러본 것에서 제 기억을 고친다. 돌려준 참이면 다시 따져 본다
//   mend(m, why)    하던 일을 두고 걸음만 고칠 때 새 차례. 없으면 null
//   cand(m, x)      할 만한 일을 x.add(까닭, 값, () => 차례나 { acts, say, aim }, 무엇에 대한 것, 가야 할 데, 뜻)로 낸다
//   lips(m, x)      입으로 할 것만 x.say(까닭, 값, () => 말이나 { say, aim, mind }, 무엇에 대한 것)로 낸다. 손발이 하던 일은 그대로다. 말이 들린 초마다 불리므로 가볍게
//                   near 가 'lips' 를 돌려주거나 입으로만 하는 뜻의 때가 되면 이것만 불리고 하던 일은 따지지 않는다
//   next(m, aim, did) 이 갈래가 품은 뜻의 다음 차례. did 는 지난번에 물은 뒤로 이 뜻으로 끝낸 칸의 결과 전부(몸짓 act 가 함께 있다)
//                   돌려주는 것: { acts, say, aim(고친 뜻), mind(그 초에 near 를 부른다) } · 지금은 안 되면 { wait: 초 }(그때까지 후보에서 빠진다) · 다 했으면 {} · 할 길이 없으면 null(안 됐던 일로 남는다)
//   toll(m, p)      저 데로 가는 것이 이 갈래에게 얼마나 아까운가(비를 맞는다). 온 후보의 값에서 빠진다
//   worth(m, aim, x) 그 뜻의 지금의 값. 다른 일을 하다 돌아올지를 이것으로 견준다. 0 이하면 잊는다. 없으면 고른 때의 값
// }
// 여러 번에 걸친 뜻은 m.aims 에 [{ id, part, what, key, at, aim, v, since, did, when, wait, uses(쓰려고 든 것의 생김새) }] 로 남는다. 갈래가 따로 칸을 만들지 않는다
// 때가 되면 떠올릴 것이 있으면 차례와 함께 { mind: 초 }를 낸다. 그 초에 near 가 불린다
import { make as body } from './parts/body.js';
import { make as yields } from './parts/yield.js';
// 묶음마다 제 자리에 불러오는 줄을 더한다
// 말과 사이:
import { make as talk } from './parts/talk.js';
import { make as folk } from './parts/folk.js';
import { make as give } from './parts/give.js';
import { make as own } from './parts/own.js';
import { make as learn } from './parts/learn.js';
import { make as care } from './parts/care.js';
// 힘과 이어짐:
// 물과 불:
import { make as shelter } from './parts/shelter.js';
import { make as swim } from './parts/swim.js';
import { make as warm } from './parts/warm.js';
import { make as hearth } from './parts/hearth.js';
import { make as douse } from './parts/douse.js';
import { make as fetch } from './parts/fetch.js';
import { make as leak } from './parts/leak.js';
import { make as bail } from './parts/bail.js';
import { make as airing } from './parts/airing.js';
// 만들기와 자람:
import { make as making } from './parts/make.js';
import { make as farm } from './parts/farm.js';
import { make as store } from './parts/store.js';
import { make as clean } from './parts/clean.js';
// 병과 짐승:
export const PARTS = {
  yields,
  body,
  // 묶음마다 제 자리에 한 줄씩 더한다
  // 말과 사이: talk 가 앞이다. 들은 말과 눈앞의 일을 알아듣고 m.heard 와 m.saw 에 적어 두면 뒤의 다섯이 읽는다
  talk,
  folk,
  give,
  own,
  learn,
  care,
  // 힘과 이어짐 · 짓기:
  // 물과 불:
  swim,
  shelter,
  warm,
  hearth,
  douse,
  fetch,
  leak,
  bail,
  airing,
  // 만들기와 자람:
  make: making,
  farm,
  store,
  clean,
  // 병과 짐승:
};
