import {useState} from 'react'
import {Pressable,Text,View} from 'react-native'
export type Frame={
  tick:number,a:number[],b:number[],hand:number[],end:number[]|null,
  held:number|null,other:number|null,bars:number[][],gripAt:number|null,
  gap:number,load:number,force:number,slip:boolean,reason:string,brace:number,angle:number
}
const abs={position:'absolute' as const}
const colors=['#edb371','#f0ce87','#a1b6cf']
const mint='#80f8c9',gold='#ffc291'
function segment([x,y]:number[],[xx,yy]:number[],color:string,w:number){
  const dx=xx-x,dy=yy-y,len=Math.hypot(dx,dy)
  return <View style={{...abs,left:x+(dx-len)/2,top:y+(dy-w)/2,width:len,height:w,borderRadius:w/2,backgroundColor:color,
    transform:[{rotate:Math.atan2(dy,dx)+'rad'}]}}/>
}
function dot([x,y]:number[],d:number,c:string,edge='transparent',line=0){
  return <View style={{...abs,left:x-d/2,top:y-d/2,width:d,height:d,borderRadius:d/2,backgroundColor:c,borderWidth:line,borderColor:edge}}/>
}
function label(p:number[],s:string,c:string,wide=64){
  return <Text style={{...abs,left:p[0]-wide/2,top:p[1],textAlign:'center',width:wide,fontSize:11,fontWeight:'700',color:c,
    backgroundColor:'#071b25c9',borderRadius:4,paddingVertical:1}}>{s}</Text>
}
function actor(p:number[],hand:number[]|null,c:string,who:string){
  const [x,y]=p
  return <>
    {dot([x,y+3],26,'#07171d66')}
    {dot(p,24,c,'#0b2330',2)}
    {hand&&segment(p,hand,c,6)}
    {hand&&dot(hand,9,'#ffe2c7','#13283a',1)}
    {dot(p,15,'#ffdfba')}
    {dot([x,y-3],13,who==='나'?'#433437':'#793d32')}
    {label([x,y+16],who,c,36)}
  </>
}

export function River({frame:f,ghost,height,aim,detail}:{
  frame:Frame,ghost?:Frame,height:number,aim:(x:number,y:number)=>void,detail:boolean
}){
  const [w,set]=useState(350)
  // Include both runs in one projection. Preserve a steady view near the bank.
  const points=[f,...(ghost?[ghost]:[])].flatMap(v=>[v.a,v.b,v.hand,...v.bars.flatMap(q=>[q.slice(0,2),q.slice(2)])])
  const left=Math.min(-3.25,...points.map(p=>p[0])),right=Math.max(3.25,...points.map(p=>p[0]))
  const up=Math.min(-1.35,...points.map(p=>p[1])),down=Math.max(1.35,...points.map(p=>p[1]))
  const k=Math.min((w-38)/(right-left),(height-66)/(down-up))
  const bank=(w-(left+right)*k)/2,mid=(height-(up+down)*k)/2-3
  const screen=([x,y]:number[])=>[bank+x*k,mid+y*k]
  const a=screen(f.a),b=screen(f.b)
  return <Pressable testID="river" accessibilityRole="button" accessibilityLabel="장면을 눌러 손 뻗기"
    onLayout={e=>set(e.nativeEvent.layout.width)}
    onPress={e=>aim((e.nativeEvent.locationX-a[0])/k,(e.nativeEvent.locationY-a[1])/k)}
    style={{height,borderRadius:16,overflow:'hidden',backgroundColor:'#334b39'}}>
    <View pointerEvents="none" style={{...abs,width:w,height}}>
      <View style={{...abs,left:bank-10,width:10,height,backgroundColor:'#847154'}}/>
      <View style={{...abs,left:bank,width:w-bank,height,backgroundColor:'#14455a',borderLeftColor:'#9adcd6',borderLeftWidth:2}}/>
      <View style={{...abs,left:bank+2,width:20,height,backgroundColor:'#236575'}}/>
      {Array.from({length:22},(_,i)=>{
        const y=12+(i*43)%(height-18),x=bank+6+(i*79)%Math.max(1,w-bank-25)
        return <View key={i} style={abs}>
          {segment([x,y],[x+6+i%5*3,y-1],'#78c6cd51',2)}
          {dot([8+(i*67)%Math.max(1,bank-20),y],3+i%3,'#97a67260')}
        </View>
      })}
      {detail&&dot(a,1.6*k,'#80f8c913','#80f8c965',1)}
      {detail&&dot(b,1.5*k,'#ffc29110','#ffc29170',1)}
      {ghost&&<>
        {dot(screen(ghost.b),32,'#ecedff24','#e4dcff',2)}
        {dot(screen(ghost.a),32,'#ecedff24','#e4dcff',2)}
        {ghost.bars.map((r,i)=><View key={i} style={abs}>{segment(screen(r),screen(r.slice(2)),'#e4dcff99',3)}</View>)}
      </>}
      {f.bars.map((r,i)=>{
        const p=screen(r),q=screen(r.slice(2)),held=i===f.held||i===f.other
        return <View key={i} style={abs}>
          {segment(p,q,held?'#aeffe1':'#142632',i===1?13:8)}
          {segment(p,q,colors[i],i===1?9:5)}
          {dot(p,6,colors[i])}
          {label([q[0]-11,q[1]-10],String(i+1),colors[i],16)}
        </View>
      })}
      {actor(a,screen(f.hand),mint,'나')}
      {actor(b,f.end?screen(f.end):null,gold,'상대')}
      {f.end&&dot(screen(f.end),14,'transparent',gold,2)}
      {label([37,9],'강둑','#e3eecb',46)}
      {label([w-37,9],'수면','#9be2f5',46)}
      {segment([14,height-13],[14+k,height-13],'#e9f5da',2)}
      {label([32,height-33],'1 m','#e9f5da',36)}
      {ghost&&label([w-65,height-26],'흰 윤곽 · 대조','#e4dcff',104)}
    </View>
  </Pressable>
}
