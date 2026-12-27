// 굳혀 둔 판별식 가운데 헐거운 둘은 더 엄하게 거른다: 정말로 거짓말한 것, 정말로 훔친 일을 추궁한 것만 센다. 목록 파일(book.js)은 고치지 않는다
export const STRICT = { liar: (e) => !!e.lie, caught: (e) => !!e.c?.sly && e.c.w === e.to && e.true };
