// 아직 안 되는 짝. 지금은 떨어져야 하고, 되기 시작하면 떨어져서 표시를 떼게 한다. 단언이 아닌 것(세계가 멈춤)은 그대로 터진다
import test from 'node:test';
import ok from 'node:assert/strict';
export const yet = (name, f) =>
  test('아직: ' + name, () => {
    let done = 0;
    try {
      f();
      done = 1;
    } catch (e) {
      if (e.code !== 'ERR_ASSERTION') throw e;
    }
    ok.ok(!done, '이제 된다. yet 을 test 로 바꾼다');
  });
