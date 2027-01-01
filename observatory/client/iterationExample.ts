// Only the grouping is an example. Verdicts and evidence come from the open log.
import type {Entry,Item} from './Cycle'

export function iteration(entries:Entry[],items:Item[]){
  if(!entries.some(e=>e.title==='001-A1 · 빈 강에 같은 인물을 두 번 놓아 보세요'))return null
  const byId=new Map(items.map(item=>[item.id,item]))
  const group=(ids:string[])=>ids.flatMap(id=>byId.get(id)??[])
  return {
    title:'001-A1 · 빈 강에 사람과 물체 배치',
    current:group(['UI3','UI4']),
    related:group(['U32','U20','U21']),
    warnings:[] as string[],
  }
}
