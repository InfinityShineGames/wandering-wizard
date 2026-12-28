// 물려받기. 타고난 수 하나마다 값 둘을 지니고, 드러나는 것은 둘의 가운데다. 아이는 부모마다 둘 가운데 하나씩 받고 드물게 조금 달라진다
// 무엇의 수인지는 모른다. 살며 달라진 것은 여기에 없으므로 물려줄 수도 없다. 수치는 veiled-realms 의 PERSONALITY-HEREDITY.md 에서
import { chance } from './rand.js';
const /* 물려받다가 달라지는 몫과 그 폭 */ RARE = 0.02,
  WIDE = 0.03,
  /* 부모를 모르는 사람이 드러난 값 양옆에 숨겨 지닌 폭. 0에서 이만큼까지. 잠정 */ HID = 0.15,
  /* 한쪽 부모를 모르면 그 자리는 사람들의 가운데다 */ EVEN = 0.5,
  fine = (x) => Math.round(Math.max(0, Math.min(1, x)) * 1e4) / 1e4;
// 부모를 모르는 사람: 드러난 값 v 를 가운데에 둔 둘
export const first = (v, key, name) => ((d) => [fine(v - d), fine(v + d)])(Math.min(v, 1 - v, HID * chance(key, '숨은 것', name)));
// 두 부모의 둘에서 하나씩. 모르는 부모는 null
export const pass = (one, two, key, name) =>
  [one, two].map((g, i) => {
    const v = g ? g[chance(key, '물려받음', name, i) < 0.5 ? 0 : 1] : EVEN;
    return chance(key, '달라짐', name, i) < RARE ? fine(v + WIDE * (2 * chance(key, '달라진 만큼', name, i) - 1)) : v;
  });
export const show = ([a, b]) => fine((a + b) / 2);
