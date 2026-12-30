// 달리고 걸린 것을 붙드는 힘(N). 재질의 세기와 굵기와 길이뿐이다. 무엇이 달렸는지는 모른다
// 꼭지: 가로로 떨어지는 데의 넓이만큼. r 반지름(m), hold 버티는 세기(Pa)
export const neck = ({ r, hold }) => 3.1416 * r * r * hold;
// 땅에 선 줄기들이 위에서 눌릴 때. 짧으면 뭉개질 때까지, 길면 휘어 꺾일 때까지(오일러: 밑이 박히고 끝이 자유로운 기둥)
// A 줄기의 살을 모두 더한 넓이(㎡), r 줄기 하나의 반지름, h 눌리는 데의 높이, stiff 뻣뻣함, hard 뭉개지는 세기
export const stand = ({ A, r, h, stiff, hard }) => (h <= 0 ? Infinity : Math.min(A * hard, (A * 3.1416 * 3.1416 * stiff * r * r) / (16 * h * h)));
// 한 끝이 붙들린 둥근 것이 거기서 out 만큼 나간 데를 눌려 부러질 때: 벽에서 나온 못도 줄기에서 뻗은 가지도 같다
export const arm = ({ r, out, hold }) => (out > 0 ? (3.1416 * r * r * r * hold) / (4 * out) : Infinity);
