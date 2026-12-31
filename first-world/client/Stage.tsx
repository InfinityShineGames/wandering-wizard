import {useRef,useState} from 'react'
import {View,Text} from 'react-native'
import {camera,snap,transformFace} from '../shared/lab.mjs'

type Vec=number[]
const abs={position:'absolute' as const}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(n,max))
function line(from:Vec,to:Vec,color:string,weight=1) {
  const [x,y]=from, dx=to[0]-x,dy=to[1]-y,w=Math.hypot(dx,dy)
  return <View style={{...abs,width:w,height:weight,backgroundColor:color,
    left:x+(dx-w)/2,top:y+(dy-weight)/2,transform:[{rotate:Math.atan2(dy,dx)+'rad'}]}}/>
}

// Map a square to the two projected edge vectors of a visible box face.
function face(o:Vec,a:Vec,b:Vec,color:string,edge:string){
  const x=a[0]-o[0],y=a[1]-o[1],u=b[0]-o[0],v=b[1]-o[1]
  if(Math.abs(x*v-y*u)<0.5)return null
  const size=64
  const t=transformFace(x,y,u,v)
  return <View style={{...abs,width:size,height:size,left:o[0]+(x+u-size)/2,top:o[1]+(y+v-size)/2,
    transform:[{rotate:t.a+'rad'}]}}>
    <View style={{width:size,height:size,transform:[{scaleX:t.sx/size},{scaleY:t.sy/size}]}}>
      <View style={{width:size,height:size,backgroundColor:color,borderColor:edge,borderWidth:1.3,
        transform:[{rotate:t.b+'rad'}]}}/>
    </View>
  </View>
}
const shade=(hex:string,m:number)=>'rgb('+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*m)).join(',')+')'

export function Stage({bodies,state,index,select,move,angle,zoom,orbit,scale,editing,height,placing,onTouch}:any){
  const [width,layout]=useState(350)
  const drag=useRef<any>(null)
  const cam=camera(width,height,angle,zoom)
  const {point,s,c,unit}=cam
  const order=state.map((p:Vec,i:number)=>({p,i})).sort((a:any,b:any)=>cam.depth(a.p)-cam.depth(b.p))
  const cells=Array.from({length:13},(_,i)=>i-6)
  const focus=state[index]
  const touch=(e:any)=>{
    const [a,b]=e.nativeEvent.touches??[]
    if(!a)return
    const x=a.pageX,y=a.pageY,d=b?Math.hypot(x-b.pageX,y-b.pageY):0
    const g=drag.current
    if(!g || !!g.d!==!!d) {
      let hit=-1
      if(!placing && !b && !g) for(const {p,i} of order) {
        const center=point(p)
        const r=Math.max(20,bodies[i].size[0]*unit*.63)
        if(Math.hypot(center[0]-e.nativeEvent.locationX,center[1]-e.nativeEvent.locationY)<r)hit=i
      }
      if(hit>=0) select(hit)
      const target=placing && !g && !b ? cam.place(e.nativeEvent.locationX,e.nativeEvent.locationY,focus[1]) : null
      drag.current={x,y,d,angle,zoom,hit,cam,p:state[hit],target}
      return
    }
    if(d){scale(clamp(g.zoom*d/g.d,.35,2.4));return}
    const dx=x-g.x,dy=y-g.y
    if(placing){
      if(Math.hypot(dx,dy)>9)g.target=null
      return
    }
    if(Math.abs(dx)+Math.abs(dy)<5)return
    if(g.hit>=0 && editing){
      const [mx,mz]=g.cam.move(dx,dy)
      move(g.hit,[snap(g.p[0]+mx),g.p[1],snap(g.p[2]+mz)])
    }else orbit(g.angle+dx*.013)
  }
  function finish(commit:boolean){
    const target=drag.current?.target
    drag.current=null
    onTouch(false)
    if(commit && editing && placing && target)move(index,target)
  }
  return <View testID="ww-stage" style={{height,backgroundColor:'#101f2d',overflow:'hidden',borderRadius:16}}
    onLayout={e=>layout(e.nativeEvent.layout.width)}
    onStartShouldSetResponder={()=>true} onResponderGrant={e=>{onTouch(true);touch(e)}} onResponderMove={touch}
    onResponderRelease={()=>finish(true)} onResponderTerminate={()=>finish(false)}
    onResponderTerminationRequest={()=>false}>
    <View pointerEvents="none" style={{...abs,left:0,top:0,width,height}}>
      {cells.map(n=><View key={n} style={abs}>
        {line(point([n,0,-6]),point([n,0,6]),n===0?'#467d87':'#213b4b')}
        {line(point([-6,0,n]),point([6,0,n]),n===0?'#93785c':'#213b4b')}
      </View>)}
      {order.map(({p,i}:any)=>{
        const [x,,z]=p,[w,,l]=bodies[i].size
        return <View key={i} style={abs}>{face(point([x-w/2,0,z-l/2]),point([x+w/2,0,z-l/2]),point([x-w/2,0,z+l/2]),'#050e18ba',i===index?'#6e969d':'#192a39')}</View>
      })}
      {line(point(focus),point([focus[0],0,focus[2]]),'#9fd3d3',1)}
      {order.map(({p,i}:any)=>{
        const [x,y,z]=p, {size,color}=bodies[i]
        const dx=(s>=0?1:-1)*size[0]/2,dy=size[1]/2,dz=(c>=0?1:-1)*size[2]/2
        const top=point([x+dx,y+dy,z+dz]), bot=point([x+dx,y-dy,z+dz])
        const a=point([x-dx,y+dy,z+dz]), b=point([x+dx,y+dy,z-dz])
        const center=point(p), edge=i===index?'#d4fff4':'#182a35'
        return <View key={i} style={abs}>
          {face(top,a,bot,shade(color,.84),edge)}
          {face(top,b,bot,shade(color,.58),edge)}
          {face(top,a,b,color,edge)}
          <Text style={{...abs,left:center[0]-14,top:center[1]-9,width:28,textAlign:'center',
            color:'#0a1823',fontWeight:'800',fontSize:13}}>{i+1}</Text>
        </View>
      })}
      <Text style={{...abs,left:12,top:10,fontSize:12,color:'#a2bac6'}}>격자 1 m</Text>
      <Text style={{...abs,right:12,top:10,fontSize:12,color:'#a2bac6'}}>{Math.round(zoom*100)}%</Text>
      <Text style={{...abs,left:12,bottom:9,fontSize:12,color:'#d2e4e9',backgroundColor:'#101f2de0',padding:3}}>
        {placing?'#'+(index+1)+' 옮길 바닥을 톡 누르세요 · 높이 유지':editing?'상자 끌기 · 빈 곳 회전 · 두 손가락 확대':'상자 선택 · 빈 곳 회전 · 두 손가락 확대'}</Text>
    </View>
  </View>
}
