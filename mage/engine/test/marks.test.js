// 물성은 두고 표시만 지운 세계가 본디 세계와 같은 여섯 시간을 사는가. 다르면 그 표시를 읽는 줄이 하는 일을 바꾼 것이다
import test from 'node:test';
import ok from 'node:assert/strict';
import { apart, lived, place, strip } from './namesake.js';
import { yet } from './yet.js';
for (const f of ['use', 'pit', 'see'])
  // 지키는 시험: 이 셋은 벌써 이 하루를 안 바꾼다. 도로 바꾸게 되면 떨어진다
  test(`물성은 두고 「${f}」 표시만 지워도 같은 여섯 시간을 산다`, () => ok.equal(apart(lived(strip(place(), f))), '같다'));
for (const f of ['opens', 'soft'])
  yet(`물성은 두고 「${f}」 표시만 지워도 같은 여섯 시간을 산다`, () => ok.equal(apart(lived(strip(place(), f))), '같다'));
