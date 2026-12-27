// 판단의 갈래들. 갈래 하나를 더하는 것은 여기 한 줄이다
// 갈래 하나는 (C 누구나 겉으로 아는 땅, M 기억, W 길, X 함께 쓰는 자) => {
//   born(m, o)      처음 기억의 칸을 놓는다
//   near(m, v)      닿은 것(들은 말, 눈앞의 일, 느낌, 결과)에서 제 기억을 고친다. 돌려준 참이면 다시 따져 본다
//   round(m, v)     둘러본 것에서 제 기억을 고친다. 돌려준 참이면 다시 따져 본다
//   mend(m, why)    하던 일을 두고 걸음만 고칠 때 새 차례. 없으면 null
//   cand(m, x)      할 만한 일을 x.add(까닭, 값, () => 차례나 { acts, say, aim }, 무엇에 대한 것, 가야 할 데, 뜻)로 낸다
//   next(m, aim, ok) 이 갈래가 품은 뜻의 다음 차례. ok 는 앞 차례가 뜻대로 됐나. 다 했거나 그만두면 null }
import { make as body } from './parts/body.js';
import { make as yields } from './parts/yield.js';
export const PARTS = { yields, body };
