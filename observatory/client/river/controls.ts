import type {Piece,Point} from './Stage'
import type {examples,arrivals} from './examples'

type Scene='watch'|'edit'|keyof typeof arrivals
type Kind=Piece['kind']
type State={
  scene:Scene,key:keyof typeof examples,selected:string|null,first:Point|null,flag:Point|null,
  evidence:boolean,forecast:boolean,notice:string,tool:Kind|null,pieces:Piece[],next:number,
  inspecting:string|null
}
type Input=
  | {type:'tap',point:Point,id:string|null,area:'bank'|'water'}
  | {type:'tool',kind:Kind}
  | {type:'example',key:State['key']}
  | {type:'scene',scene:Scene}
  | {type:'remove'|'evidence'|'forecast'|'advance'|'clear'}

export const initial:State={
  scene:'watch',key:'both',selected:null,first:null,flag:null,evidence:false,forecast:false,
  notice:'',tool:null,pieces:[],next:1,inspecting:null
}
const names={leaf:'나뭇잎',log:'통나무'}
export function update(state:State,input:Input):State{
  const s={...state,notice:''}
  switch(input.type){
    case 'scene':
      if(input.scene==='edit')return {...s,scene:'edit',inspecting:s.selected,selected:null}
      if(s.scene==='edit')return {...s,scene:input.scene,selected:s.inspecting,inspecting:null,tool:null}
      return {...s,scene:input.scene}
    case 'example':return {...s,key:input.key,forecast:false,selected:s.selected==='log'?'log':'water'}
    case 'evidence':return {...s,evidence:!s.evidence}
    case 'forecast':return {...s,forecast:!s.forecast}
    case 'advance':return {...s,notice:'4초 진행 요청 · 엔진 미연결'}
    case 'clear':return {...s,flag:null,first:null}
    case 'tool':return {...s,tool:s.tool===input.kind?null:input.kind,selected:null}
    case 'remove':{
      const piece=s.pieces.find(p=>p.id===s.selected)
      return !piece?s:{...s,selected:null,pieces:s.pieces.filter(p=>p!==piece),
        notice:names[piece.kind]+' 지우기 · 엔진 미연결'}
    }
    case 'tap':{
      const {point,area,id}=input
      if(s.scene==='watch'){
        if(area==='water')return {...s,selected:id??'water'}
        return {...s,first:s.first??point,flag:point}
      }
      if(s.scene!=='edit')return s
      if(area==='bank')return {...s,notice:'강둑에는 놓을 수 없어요. 물을 눌러 주세요.'}
      if(id||!s.tool)return {...s,selected:id,tool:null}
      const piece={...point,id:'piece-'+s.next,kind:s.tool}
      return {...s,pieces:[...s.pieces,piece],selected:piece.id,tool:null,next:s.next+1,
        notice:names[piece.kind]+' 놓기 · 엔진 미연결'}
    }
  }
}
