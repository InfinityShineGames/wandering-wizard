// 소리가 나고 퍼지고 막히는 셈. 무엇의 소리인지는 모른다. 세기는 말소리의 자(say.js 의 loud)다: 0.3이 여느 말소리(1e-5W)
import { FADE } from './say.js';
const
  /* 가로막은 것은 1㎡의 무게만큼 버틴다. 500Hz에서 πf/ρc (질량 법칙, 곧게 들 때) */ HEFT = 3.79,
  /* 돌아가느라 1m 길어질 때마다 여려지는 만큼: 2·20/파장 0.69m (Maekawa 1968, 10·log(3+20N)) */ BEND = 58,
  /* 500Hz 소리의 물결 길이(m) */ WAVE = 0.69,
  /* 흐르는 물이 바닥에 쓸려 잃는 힘: 1000kg/㎥ × 문질림 0.025 · 잃는 힘 1W가 내는 소리. 작은 개울이 4m 옆에서 0.13으로 들리던 옛 값에 맞춘 것. 잠정 */ DRAG = 25,
  HUM = 1.35e-4;
// 1㎡에 m kg인 것을 지나 나오는 몫
export const through = (m) => 1 / (1 + HEFT * m * HEFT * m);
// 막힌 데를 돌아 more m 더 가서 닿는 몫
export const around = (more) => 1 / (3 + BEND * Math.max(0, more));
// 물결보다 가는 것은 물결이 그냥 감싸고 지나간다. 너비 w m 인 것이 정말 막는 몫. 둘레가 물결만 하면 반이고 네제곱으로 준다(Rayleigh)
export const narrow = (w) => ((x) => (x * x * x * x) / (1 + x * x * x * x))((3.1416 * w) / WAVE);
// 토막들 [처음, 끝, 1㎥의 무게, 너비]을 차례로 지나는 몫. 맞닿은 것은 한 겹이고, 사이가 뜨면 저마다 막는다
export const layers = (L, gap = 0.03) => {
  let all = 1,
    end = -Infinity,
    m = 0,
    wide = 0;
  const one = () => 1 - narrow(wide) * (1 - through(m));
  for (const [a, b, dens, w = 1e3] of [...L].sort((x, y) => x[0] - y[0] || x[1] - y[1])) {
    if (a > end + gap) {
      all *= one();
      m = wide = 0;
    }
    wide = Math.max(wide, w);
    m += (b - a) * dens;
    end = Math.max(end, b);
  }
  return all * one();
};
// 소리는 거리의 제곱으로 퍼지므로, d m 떨어져 pass 만큼만 남은 소리는 이만큼 더 먼 데서 난 것처럼 들린다
export const farther = (d, pass) => Math.max(1, d) / Math.sqrt(Math.max(1e-9, pass));
// d m 떨어진 데서 난 세기 loud 의 소리가 floor 만큼 들리려면 적어도 이만큼은 남아야 한다
export const least = (loud, d, floor) => (loud <= floor ? 1 : ((n) => (n * n) / (FADE * (loud / floor - 1)))(Math.max(1, d)));
// 깊이와 상관없이 v m/s 로 흐르는 1㎡의 물이 잃는 힘(W)
export const drags = (v) => DRAG * v * v * v;
// 물이 W 만큼 잃으며 내는 소리의 세기
export const hums = (W) => HUM * W;
