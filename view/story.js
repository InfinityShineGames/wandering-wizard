// 진행은 엔진의 의뢰 완료 횟수만 읽는다. 수첩에 별도의 세이브를 만들지 않는다.
export function journal(story, done) {
  const chapters = story.chapters;
  const next = chapters.find(c => !done[c.request]);
  return { next, count: chapters.filter(c => done[c.request]).length, total: chapters.length };
}

export function aftermath(story, id, result, done) {
  const entry = story.quests[id];
  const line = entry?.[result] ?? story[result] ?? '';
  const { next } = journal(story, done);
  if (!entry?.[result]) return line;
  if (!next && story.chapters.some(c => c.request === id) && done[id] === 1) {
    return line + '\n\n' + story.ending;
  }
  return next ? line + '\n\n' + next.hint : line;
}
