// 수첩은 엔진의 사실 및 발견 시각을 투영한다. 별도의 진행 번호나 강제 목적지는 없다.
export function journal(story, lobby) {
  const facts = lobby.roam?.facts || {}, times = lobby.roam?.storyAt || {};
  const seen = (story?.rules || []).filter(r => facts['story:'+r.id]).map(r=>({...r,at:times[r.id]}));
  const byTime = (a,b)=>(b.at?.day||0)-(a.at?.day||0)||(b.at?.slot||0)-(a.at?.slot||0);
  const timeline = [...seen].reverse().sort(byTime);
  const groups = Object.entries(story?.clusters || {}).map(([id,c])=>{
    const signals = timeline.filter(s=>s.clusters.includes(id));
    return {id,...c,signals};
  }).filter(c=>c.signals.length);
  return {groups, count:groups.length, signals:seen, timeline};
}

export function aftermath(story, id, result) {
  return story.quests[id]?.[result] ?? story[result] ?? '';
}
