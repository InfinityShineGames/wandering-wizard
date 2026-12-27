// 하늘섬 저수조의 크기(m). 그림도, 드는 물의 양도 여기서 나온다
export const RIM = 1.6,
  WALL = 0.34,
  DEEP = 0.6;
// 가득 찬 물(되, 1kg)
export const FULL = Math.round(3.1416 * (RIM - WALL) * (RIM - WALL) * DEEP * 1000);
