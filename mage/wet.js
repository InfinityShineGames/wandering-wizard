// 같은 개울의 비 잦은 해. 자료 몇 줄만 바꿔 끼우고, 엔진과 화면은 그대로 쓴다
const { YEARS } = await import('./sky/lands/brook_years.js'); globalThis.LAND_MASK = YEARS.wet; await import('./brook.js');
