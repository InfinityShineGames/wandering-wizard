// Local preview only. The selected tool and taps never write to a running world.
export type Kind='bern'|'rienne'|'log'
type Point={x:number,y:number}
export type Piece=Point & {id:string,kind:Kind}
export type State={
  pieces:Piece[],selected:string|null,tool:Kind|null,moving:boolean,notice:string,next:number
}
export type Input=
  | {type:'tap',point:Point,id:string|null}
  | {type:'tool',kind:Kind}
  | {type:'replace',kind:Exclude<Kind,'log'>}
  | {type:'remove'|'move'|'cancel'}

export const initial:State={pieces:[],selected:null,tool:null,moving:false,notice:'',next:1}

export function update(state:State,input:Input):State{
  const s={...state,notice:''}
  const selected=s.pieces.find(p=>p.id===s.selected)
  const id=String(s.next)
  switch(input.type){
    case 'tool':
      return {...s,selected:null,tool:s.tool===input.kind?null:input.kind,moving:false}
    case 'cancel':
      return {...s,tool:null,moving:false,selected:s.moving?s.selected:null,notice:'취소했어요.'}
    case 'move':
      return selected?{...s,moving:true}:s
    case 'remove':
      return !selected||s.moving?s:{...s,pieces:s.pieces.filter(p=>p!==selected),selected:null}
    case 'replace':{
      if(!selected||s.moving||selected.kind==='log')return s
      const piece={id,kind:input.kind,x:selected.x,y:selected.y}
      return {...s,pieces:s.pieces.map(p=>p===selected?piece:p),selected:id,next:s.next+1}
    }
    case 'tap':{
      const {x,y}=input.point
      if(!(x>=0&&x<=1&&y>=0&&y<=1))return s
      const hit=s.pieces.find(p=>p.id===input.id)??s.pieces.find(p=>p.x===x&&p.y===y)
      if(s.moving&&selected){
        if(hit&&hit!==selected)return {...s,notice:'이미 차 있는 자리예요. 빈 곳을 눌러 주세요.'}
        return {...s,moving:false,pieces:s.pieces.map(p=>p===selected?{...p,x,y}:p)}
      }
      if(hit||!s.tool)return {...s,selected:hit?.id??null,tool:null}
      const piece={id,kind:s.tool,x,y}
      return {...s,pieces:[...s.pieces,piece],selected:id,tool:null,next:s.next+1}
    }
  }
}
