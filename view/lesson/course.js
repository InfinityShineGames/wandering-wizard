import { blank, slot, machine, compile } from './substrate.js';
import { run } from './physics.js';

// 수업은 놓는 순서만 안내한다. 궤적과 명중 여부는 완성한 회로에서 계산한다.
export function trace(moves) {
  const board = [...blank], links = {};
  const [source, lens, wire, exit] = moves;
  if (source) board[slot(source)] = 'k';
  if (lens) board[slot(lens)] = 'g';
  if (wire) links[source] = lens;
  if (exit) links[lens] = '*';
  return { board: board.join(''), links, sources: source || '' };
}

export function exercise(moves, selected, hit) {
  const [u, v] = moves;
  const below = u === 'g' ? 'j' : 'k';
  if (!u) return ['gh', '위쪽 두 칸 중 한 곳에 달샘을 놓아 보렴.', '달샘에서 마력이 솟아나지. 어느 쪽에 놓아도 좋아.'];
  if (!v) return [below, '달샘 바로 아래에 노을눈을 놓아 보렴.', '노을눈은 마력을 받아 공기를 앞으로 밀어 낸단다.'];
  if (!moves[2]) return selected
    ? [v, '이제 노을눈을 누르렴.', '달샘에서 노을눈으로 마력이 흐를 거야.']
    : [u, '먼저 달샘을 누르렴.', '지금은 두 룬이 떨어져 있어. 달샘에서 노을눈까지 끌어서 이어도 돼.'];
  if (!moves[3]) return selected
    ? ['*', '아래의 발현을 누르렴.', '이제 마력이 밖으로 나갈 길이 생기겠구나.']
    : [v, '이번엔 노을눈을 누르렴.', '발현은 마력이 밖으로 나가는 문이야. 노을눈과 이어 보자.'];
  if (!hit) return ['', '저 과녁을 향해 한 발 쏴 보렴.', '달샘의 마력이 노을눈을 지나면 공기가 한 덩이로 날아갈 거야.'];
  return ['', '명중이구나! 첫 주문이 완성됐어.', '마법서에 적어 두렴. 마탑 밖에서도 이 주문을 바로 쓸 수 있을 거야.'];
}

export function trial(circuit) {
  const result = run(compile(machine(circuit.board), circuit), { incoming: false });
  const hits = result.landings.filter(p => p.v > .1);
  const hit = hits.length === 1 && result.frames.filter(f => f.p.e >= 1).length === 1 &&
    !result.frames.some(f => f.clouds.some(p => p.burn > 0));
  return { result, hit, end: hit ? hits[0].t + 2 : result.frames.length - 1 };
}
