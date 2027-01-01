// 목표 UI 전용 스냅샷. 실제 관찰·실행을 연결할 때 선택기와 함께 제거한다.
import type {Piece} from './Stage'

export const origin:Piece={kind:'log',id:'log',x:.535,y:.25}
const edge:Piece={kind:'leaf',id:'edge',x:.74,y:.54}
const center:Piece={kind:'leaf',id:'center',x:.44,y:.43}
const pieces=[origin,edge,center]
const observed='2초 동안 가운데 잎이 물가의 잎보다 멀리 갔어.'
const water='가운데 물살이 더 세겠어.'
const unsure='방금 나타난 통나무야. 얼마나 빨리 밀릴지는 모르겠어.'
const experience='다른 강에서도 잎과 부유물이 나란히 흘렀어.'
const both={
  label:'물길과 통나무',pieces,observed,water,
  log:'비슷한 통나무는 처음에 잎보다 뒤처졌어.',
  evidence:experience+' 비슷한 통나무를 함께 본 세 번은 잎과 초당 0.1m 안팎으로 차이가 났어.',
  forecast:{x:origin.x,from:.55,to:.65},range:'출발점에서 하류로 2.4~3.2m'
}
export const examples={
  both,
  stream:{label:'물길만',pieces,observed,water,log:unsure,
    evidence:experience+' 통나무가 밀리는 모습은 처음이야.',forecast:null,range:null},
  newcomer:{label:'경험 없음',pieces,observed,water:'잎만 보고 물살까지는 알기 어려워.',log:unsure,
    evidence:'잎과 다른 물체가 함께 떠내려가는 걸 본 적이 없어.',forecast:null,range:null},
  edgeOnly:{label:'물가 잎만',pieces:[origin,edge],observed:'물가에서 잎 하나가 흘러가는 걸 봤어.',
    water:'가운데 물살은 얼마나 셀지 모르겠어.',log:unsure,
    evidence:'비슷한 통나무를 본 적은 있지만 이번엔 가운데 잎을 못 봤어.',forecast:null,range:null},
  after:{...both,label:'본 뒤 제거',pieces:[origin,edge],
    evidence:'가운데 잎이 사라지기 전에 움직임을 봤어. '+both.evidence}
}
export const arrivals={
  arrival:{label:'원본',distance:'3.2m',pieces:[{...origin,y:.65},{...edge,y:.69},{...center,y:.83}]},
  weaker:{label:'1초 뒤 물살 변경',distance:'2.0m',pieces:[{...origin,y:.50},{...edge,y:.69},{...center,y:.68}]}
}
export const comparison='처음 1초는 두 예시 모두 초당 0.8m로 같아요. 이후 중앙 물살만 초당 0.4m로 약해진 쪽은 2.0m, 원본은 3.2m를 갔어요.'

export function arrivalExample(scene:keyof typeof arrivals,key:keyof typeof examples) {
  const frame=arrivals[scene]
  const visible=examples[key].pieces
  return {...frame,pieces:frame.pieces.filter(p=>visible.some(other=>other.id===p.id))}
}
