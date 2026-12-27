// 비탈마을에서 저절로 나와야 하는 장면. 엔진은 이 파일을 모른다. 판별은 일어난 일의 기록만 본다
import { SCENES as ALL, LAID } from '../book.js';
import { WORKS as NEW } from './works_book.js';
const KEEP = ['noonrest', 'repay', 'lend', 'thanks', 'quarrel', 'sorry', 'embrace', 'shelter', 'together', 'watchlearn', 'childhelps'];
export const SCENES = [
  ...NEW,
  ...LAID.filter((s) => ['slip', 'knock', 'tidy', 'shards'].includes(s.key)),
  ...ALL.filter((s) => KEEP.includes(s.key) && !LAID.includes(s)).map((s) => ({ ...s, group: '이웃' })),
];
