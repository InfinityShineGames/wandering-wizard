import {useEffect,useState,useRef} from 'react'
import {Modal,Pressable,SafeAreaView,ScrollView,Text,View} from 'react-native'
import {useRpc} from '@getpaseo/plugin/client'
import {compute} from '../shared/rpc'
import {HZ,limit,mass,validate} from '../shared/world.mjs'
import {box,materials,scenes,stackAbove,withDensity} from '../shared/lab.mjs'
import {Stage} from './Stage'

const mint='#73e1c7', white='#eaf0f4', muted='#a1b6c3'
const row={flexDirection:'row' as const,alignItems:'center' as const,flexWrap:'wrap' as const,gap:6}
const panel={backgroundColor:'#132331',padding:12,gap:9,borderRadius:15}
type Scene=typeof scenes[number]
type Body=Scene['bodies'][number]
type Hit={tick:number,a:number,b:number,axis:number,impulse:number}
type Run={frames:{tick:number,state:number[][]}[],events:Hit[],ms:number,heapDelta:number}
function T({children,c=white,size=14,bold=false}:any){
  return <Text style={{color:c,fontSize:size,fontWeight:bold?'700':'400',lineHeight:size+6}}>{children}</Text>
}
function Key({label,press,on=false,fill=false,disabled=false,accent=mint}:any){
  return <Pressable disabled={disabled} accessibilityLabel={label} accessibilityRole="button"
    onPress={press} style={({pressed})=>({flexGrow:fill?1:0,minHeight:40,paddingHorizontal:10,borderRadius:10,
      alignItems:'center',justifyContent:'center',opacity:disabled?.42:pressed?.7:1,backgroundColor:on?accent:'#223646'})}>
    <T bold c={on?'#0c2224':white}>{label}</T>
  </Pressable>
}
function Adjust({title,value,change}:any){
  return <View style={row}>
    <View style={{flex:1}}><T c={muted}>{title}</T></View>
    <Key label="−" press={()=>change(-1)}/>
    <View style={{width:80,alignItems:'center'}}><T bold>{value}</T></View>
    <Key label="＋" press={()=>change(1)}/>
  </View>
}
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n))
const fixed=(n:number,d=2)=>Number(n.toFixed(d))
const initialAngle=.57

export function Lab(){
  const rpc=useRpc(compute)
  const [size,layout]=useState({width:390,height:800})
  const wide=size.width>580 && size.width>size.height
  const [scene,set]=useState<Scene>(scenes[0])
  const [full,setFull]=useState(false)
  const [placing,place]=useState(false)
  const [touching,onTouch]=useState(false)
  function toggleScreen(open:boolean){
    onTouch(false);place(false);setFull(open)
  }
  const [index,select]=useState(0)
  const [result,save]=useState<Run|null>(null)
  const [prev,remember]=useState('')
  const [busy,wait]=useState(false), lock=useRef(false)
  const [err,error]=useState('')
  const [zoom,scale]=useState(1),[angle,orbit]=useState(initialAngle)
  const [pos,seek]=useState(0),[playing,play]=useState(false)
  const frames=result?.frames
  const frame=frames?.[pos]
  const tick=frame?.tick??0
  const state=frame?.state??scene.bodies.map(b=>[...b.p,...b.v])
  const body=scene.bodies[index],p=state[index]
  const hits=result?.events.filter(e=>e.a===index||e.b===index)??[]
  const first=hits[0]
  const travel=scene.bodies.map((b,i)=>{
    const end=frames?.[frames.length-1].state[i]??b.p
    return '#'+(i+1)+'  '+fixed(Math.hypot(end[0]-b.p[0],end[2]-b.p[2]),3)+' m'
  }).join('   ·   ')
  const summary=scene.bodies.length>1?('#1 밀도 '+scene.bodies[0].density+' kg/m³   ·   '+travel):first?'#'+(index+1)+' '+body.name+' '+body.density+' kg/m³ · '+fixed(first.tick/HZ,3)+'초 · '+fixed(first.impulse,1)+' N·s':''
  useEffect(()=>{
    if(!playing||!frames)return
    const start=Date.now()-frames[pos].tick*1000/HZ
    let i=pos
    const timer=setInterval(()=>{
      const elapsed=(Date.now()-start)*HZ/1000
      while(i+1<frames.length && frames[i+1].tick<=elapsed)i++
      seek(i)
      if(i===frames.length-1)play(false)
    },16)
    return ()=>clearInterval(timer)
  },[playing,frames])

  function edit(next:Scene,i=index){
    if(lock.current)return
    if(result)remember(summary)
    place(false);save(null);play(false);seek(0);select(i);set(next);error('')
  }
  function change(props:Partial<Body>,i=index) {
    edit({...scene,bodies:scene.bodies.map((b,n)=>n===i?{...b,...props}:b)},i)
  }
  function reset(s:Scene){
    if(lock.current)return
    edit(s,0);remember('');scale(1);orbit(initialAngle)
  }
  function add(stack:boolean) {
    if(scene.bodies.length>=limit)return
    const n=scene.bodies.length
    let b=stackAbove(scene.bodies,index)
    if(!stack) {
      for(const x of [0,1.5,-1.5,3,-3]){
        const other=box(0,x,.5,0)
        try{validate({...scene,bodies:[...scene.bodies,other]});b=other;break}catch{}
      }
    }
    edit({...scene,bodies:[...scene.bodies,b]},n)
  }
  async function run() {
    if(lock.current)return
    place(false)
    try{validate(scene)}catch(e:any){error(e.message);return}
    lock.current=true;wait(true);error('')
    try{
      const data=JSON.parse(await rpc(scene))
      save(data);seek(0);play(true)
    }catch{error('PC에서 계산하지 못했어요. 연결을 확인한 뒤 다시 실행하세요.')}
    finally{lock.current=false;wait(false)}
  }
  function jump(i:number){play(false);seek(i)}
  const track=useRef(1)
  const controls=<>
    <View style={{...row,justifyContent:'space-between'}}>
      <T c={mint} bold size={13}>WW   /   첫 세계</T>
      <T c={muted} size={12}>{busy?'계산 중':result?'PC 기록 재생':'초기 조건'}   ·   {fixed(tick/HZ,3)}초</T>
    </View>
    <View style={row}>
      {scenes.map(s=><Key key={s.name} fill label={s.name} on={s.name===scene.name} press={()=>reset(s)}/>)}
      <Key label="초기화" press={()=>reset(scenes.find(s=>s.name===scene.name)!)}/>
    </View>
    <View style={row}>
      <Key fill label={full?'전체화면 닫기':'전체화면'} press={()=>toggleScreen(!full)}/>
      {!result&&<Key fill label={placing?'이동 취소':'탭 이동'} disabled={busy} on={placing} press={()=>place(!placing)}/>}
      <Key fill label="회전" press={()=>orbit(angle+Math.PI/4)}/>
    </View>
    <Stage bodies={scene.bodies} index={index} select={select} state={state} placing={placing} onTouch={onTouch}
      angle={angle} orbit={orbit} zoom={zoom} scale={scale} editing={!result&&!busy}
      move={(i:number,p:number[])=>change({p},i)} height={clamp(size.height*(wide?.5:full?.42:.35),170,440)}/>
    <View style={row}>
      {!result?<Key fill on label={busy?'계산 중…':'실행'} disabled={busy} press={run}/>:
        <><Key fill on label={playing?'정지':pos===frames!.length-1?'다시 재생':'재생'}
          press={()=>{if(pos===frames!.length-1)seek(0);play(!playing)}}/>
        <Key label="첫 충돌" disabled={!first} press={()=>jump(frames!.findIndex(f=>f.tick===first.tick))}/>
        <Key label="조건 편집" press={()=>edit(scene)}/></>}
      {!result&&<>
        <Key label="＋ 추가" disabled={scene.bodies.length>=limit} press={()=>add(false)}/>
        <Key label="위에 추가" disabled={scene.bodies.length>=limit} press={()=>add(true)}/>
      </>}
    </View>
    {!!err&&<T c="#ffc283">{err}</T>}
    {result&&<View style={row}>
      <Key label="‹" press={()=>jump(Math.max(0,pos-1))}/>
      <Pressable style={{flex:1,paddingVertical:16}} onPress={e=>{
        const x=e.nativeEvent.locationX/track.current
        let i=0
        while(i+1<frames!.length && frames![i+1].tick<=480*x)i++
        jump(i)
      }} onLayout={e=>track.current=e.nativeEvent.layout.width}>
        <View pointerEvents="none" style={{height:5,borderRadius:3,backgroundColor:'#36495d'}}>
          <View style={{height:5,borderRadius:3,backgroundColor:mint,width:(tick/4.8+'%') as any}}/>
        </View>
      </Pressable>
      <Key label="›" press={()=>jump(Math.min(frames!.length-1,pos+1))}/>
    </View>}
  </>
  const speed=Math.hypot(...p.slice(3))
  const info=<>
    <View style={row}>
      {scene.bodies.map((b,i)=><Key key={i} label={'#'+(i+1)} on={index===i} accent={b.color} press={()=>select(i)}/>)}
      <T bold c={body.color}>{body.name}  {fixed(mass(body),1)} kg</T>
    </View>
    <View style={panel}>
      <View style={{...row,justifyContent:'space-between'}}>
        <T c={muted}>바닥과 간격</T><T bold>{fixed(Math.max(0,p[1]-body.size[1]/2),3)} m</T>
        <T c={muted}>속력</T><T bold>{fixed(speed)} m/s</T>
      </View>
      <T c={muted} size={13}>위치  {p.slice(0,3).map(n=>fixed(n)).join('   /   ')} m     ·     Y 높이</T>
      {result&&<>
        {scene.bodies.length>1&&<T size={13} c={mint}>4초 후 수평 변위   {travel}</T>}
        <T c={mint} bold>충돌 기록</T>
        {!first&&<T>4초 동안 충격 없음</T>}
        {hits.slice(0,4).map((h,i)=><Pressable key={i} onPress={()=>jump(frames!.findIndex(f=>f.tick===h.tick))}
          style={{paddingVertical:6}}>
          <T size={13} c={tick===h.tick?mint:white}>{fixed(h.tick/HZ,3)}초   #{h.a+1} ↔ {h.b<0?'지면':'#'+(h.b+1)}   {'XYZ'[h.axis]}축   {fixed(h.impulse,1)} N·s</T>
        </Pressable>)}
        <T size={12} c={muted}>접촉 시작 틱의 법선 충격량 · 최대 4건 표시</T>
        <T size={12} c={muted}>PC  {fixed(result.ms)} ms   /   480틱   ·   힙 변화 {fixed(result.heapDelta/1024,1)} KiB</T>
        <T size={12} c={muted}>힙 변화는 서버 전체의 순간 차이로 GC의 영향을 받아요.</T>
      </>}
      {!!prev&&<T c={muted} size={13}>직전 실행   {prev}</T>}
    </View>
    {!result&&<View style={panel}>
      <T bold>#{index+1}   물성 · 초기 조건</T>
      {scene.name==='밀기'&&<T c={mint} size={13}>#1의 밀도만 바꿔 #2가 얼마나 밀리는지 비교해 보세요.</T>}
      <View style={row}>
        {materials.map(m=><Key key={m.name} fill label={m.name} on={body.name===m.name} accent={m.color} press={()=>change(m)}/>)}
      </View>
      <T size={12} c={muted}>실험용 값   ·   밀도 {body.density} kg/m³   ·   반발 {body.bounce}   ·   마찰 {body.friction}</T>
      <View style={row}>
        <T c={muted} size={13}>밀도만 변경</T>
        {materials.map(m=><Key key={m.name} label={String(m.density)} on={body.density===m.density}
          press={()=>change(withDensity(body,m.density))}/>)}
      </View>
      <Adjust title="바닥과 간격" value={fixed(body.p[1]-body.size[1]/2)+' m'} change={(d:number)=>change({p:[body.p[0],clamp(body.p[1]+d*.25,body.size[1]/2,10),body.p[2]]})}/>
      <Adjust title="한 변" value={body.size[0]+' m'} change={(d:number)=>{
        const length=clamp(body.size[0]+d*.25,.25,2)
        change({size:[length,length,length],p:[body.p[0],body.p[1]+(length-body.size[0])/2,body.p[2]]})
      }}/>
      {[0,2].map(k=><Adjust key={k} title={'XYZ'[k]+'축 속도'} value={body.v[k]+' m/s'} change={(d:number)=>change({v:body.v.map((n,i)=>i===k?clamp(n+d,-8,8):n)})}/>)}
      <View style={row}>
        <T c={muted}>중력 m/s²</T>
        {[0,1.62,9.81].map(g=><Key key={g} label={String(g)} on={scene.gravity===g} press={()=>edit({...scene,gravity:g})}/>)}
      </View>
      {scene.bodies.length>1&&<Key label="선택한 상자 삭제" press={()=>edit({...scene,bodies:scene.bodies.filter((_,i)=>i!==index)},0)}/>}
    </View>}
    <View style={row}>
      <T c={muted}>시점</T>
      <Key label="축소" press={()=>scale(Math.max(.35,zoom/1.25))}/>
      <Key label="확대" press={()=>scale(Math.min(2.4,zoom*1.25))}/>
      <Key label="복귀" press={()=>{scale(1);orbit(initialAngle)}}/>
    </View>
    <T c={muted} size={12}>새 엔진 01   ·   120 Hz   ·   최대 {limit}개   ·   자세 고정{String.fromCharCode(10)}밀도 × 부피 → 질량 → 중력과 이동 → 접촉과 충격량 → 새 속도</T>
  </>
  const content=<View onLayout={e=>layout(e.nativeEvent.layout)} style={{flex:1,backgroundColor:'#0b1520'}}>
    {wide?<View style={{flex:1,flexDirection:'row'}}>
      <ScrollView scrollEnabled={!touching} style={{flex:1.3}} contentContainerStyle={{padding:12,gap:8}}>{controls}</ScrollView>
      <ScrollView style={{flex:1}} contentContainerStyle={{padding:12,gap:10,paddingBottom:32}}>{info}</ScrollView>
    </View>:<ScrollView scrollEnabled={!touching} contentContainerStyle={{padding:14,gap:10,paddingBottom:32}}>{controls}{info}</ScrollView>}
  </View>
  // Render outside Paseo's native left/right pan recognizers. Lab owns the
  // simulation and camera so entering or leaving the modal keeps both intact.
  if(!full)return content
  return <Modal visible presentationStyle="fullScreen" animationType="none"
    supportedOrientations={['portrait','landscape-left','landscape-right']}
    onRequestClose={()=>toggleScreen(false)}>
    <SafeAreaView style={{flex:1,backgroundColor:'#0b1520'}}>{content}</SafeAreaView>
  </Modal>
}
