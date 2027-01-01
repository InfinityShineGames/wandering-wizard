export type Point = {x:number, y:number}
export type Piece = Point & {id:string, kind:'leaf'|'log'}
export type Tap = [point:Point, id:string|null, area:'bank'|'water']
type Target = Point & {id:string, kind:string}
type Mode = 'observe'|'author'

// The water spans columns 36..163 of the 200-pixel backdrop.
export function stageHit(px:number,py:number,w:number,h:number,pieces:Target[],mode:Mode='observe'): Tap {
  const point = {x:px/w,y:py/h}
  const bank = px < w*.18 || px > w*.82
  if (bank && mode==='observe') return [point,null,'bank']

  // Prefer the closest centre when finger targets overlap. Exact ties go to the top sprite.
  let id = null, best = Infinity
  for (const piece of pieces) {
    const dx = px-piece.x*w, dy = py-piece.y*h
    const distance = Math.hypot(dx,dy)
    if (Math.abs(dx) <= (piece.kind==='log' ? 29 : 22) && Math.abs(dy) <= 22 && distance <= best) {
      id = piece.id
      best = distance
    }
  }
  return [point,id,bank?'bank':'water']
}

type PressCoordinates = {locationX?:number, locationY?:number, offsetX?:number, offsetY?:number}

// React Native Web sends a DOM click. The only pointer target is the full stage.
export function stagePress(event:PressCoordinates,w:number,h:number,pieces:Target[],mode:Mode='observe'):Tap|null {
  const x = event.locationX ?? event.offsetX
  const y = event.locationY ?? event.offsetY
  if (x===undefined || y===undefined || !(w>0 && h>0 && x>=0 && y>=0 && x<=w && y<=h)) return null
  return stageHit(x,y,w,h,pieces,mode)
}
