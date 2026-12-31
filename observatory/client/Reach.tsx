import {useEffect,useRef,useState} from 'react'
import {Modal,Pressable,SafeAreaView,ScrollView,Text,View} from 'react-native'
import {useRpc} from '@getpaseo/plugin/client'
import {reach,type Action} from '../shared/reach'
import {River,type Frame} from './River'

const defaults={distance:2.9,length:1.8,grip:220,friction:.72,offset:0,respond:true}
type Input={config:typeof defaults,actions:Action[]}
type Run={samples:Frame[],frames:Frame[],events:Frame[],final:Frame,hz:number,duration:number,
  ms:number,input:Input,items:{name:string,length:number,kg:number}[]}
const mint='#81e8c3',gold='#ffcb93',pale='#acbfce',white='#eff5fb'
const row={flexDirection:'row' as const,alignItems:'center' as const,flexWrap:'wrap' as const,gap:6}
const card={padding:11,borderRadius:13,backgroundColor:'#152938',gap:8}
const options=['간단','세부','비교','기록']
const labels={aim:'내밀기',lift:'잡기',pull:'당기기',slide:'쥔 곳',walk:'이동',push:'밀기',throw:'던지기',release:'놓기',other:'상대 손',wait:'대기'}
const newInput=():Input=>({config:{...defaults},actions:[]})
const nearest=(r:Run,t:number)=>r.events.find(e=>e.tick===t)??r.samples.find(e=>e.tick===t)??r.frames[t/6]??r.final
const cm=(x:number)=>Math.round(x*100)
const num=(x:number)=>Number(x.toFixed(2))
function T({children,c=white,n=14,b=false}:any){
  return <Text style={{fontSize:n,lineHeight:n+6,fontWeight:b?'700':'400',color:c}}>{children}</Text>
}
function Key({text,press,on=false,disabled=false,fill=false}:{
  text:string,press:()=>void,on?:boolean,disabled?:boolean,fill?:boolean
}){
  return <Pressable accessibilityRole="button" accessibilityLabel={text} disabled={disabled}
    onPress={press} style={({pressed})=>({minHeight:42,paddingHorizontal:10,justifyContent:'center',alignItems:'center',
      borderRadius:10,flexGrow:fill?1:0,opacity:disabled?.4:pressed?.7:1,backgroundColor:on?mint:'#22394a'})}>
    <T n={14} c={on?'#0d2c29':white} b>{text}</T>
  </Pressable>
}
function gap(f:Frame){
  if(f.other!==null)return '상대가 잡음'
  return f.gap>0?cm(f.gap)+'cm 부족':'닿는 범위'
}
function status(f:Frame){
  if(f.reason==='상대가 놓침'||f.reason==='들 힘 부족'||f.reason==='팔이 닿지 않음')return f.reason
  if(f.other!==null&&f.held===null&&f.other!==-1)return '상대만 잡음'
  return gap(f)
}
function measure(r:Run,f:Frame){
  return status(f)+' · '+Math.round(f.force)+'N · 상대 '+cm(r.frames[0].b[0]-f.b[0])+'cm 이동'
}

export function Reach({close}:{close:()=>void}){
  const call=useRpc(reach)
  const [size,layout]=useState({width:390,height:820})
  const wide=size.width>620&&size.width>size.height
  const [run,set]=useState<Run>(),[alt,compare]=useState<Run>()
  const [tab,go]=useState(0),[power,strength]=useState(180),[item,choose]=useState(0)
  const [busy,wait]=useState(false),[error,warn]=useState('')
  const [tick,seek]=useState(0),[playing,play]=useState(false)
  const [deg,turn]=useState(0),[arm,stretch]=useState(1)
  const lock=useRef(false)
  const track=useRef(1)
  const end=run?.final.tick??0,hz=run?.hz??120
  useEffect(()=>{
    if(!playing)return
    const start=Date.now(),base=tick
    const id=setInterval(()=>{
      const t=Math.floor((base+(Date.now()-start)*hz/1000)/6)*6
      seek(Math.min(end,t))
      if(t>=end)play(false)
    },40)
    return ()=>clearInterval(id)
  },[playing,run])
  async function request(input:Input,mode:'new'|'add'|'compare'='new'){
    if(lock.current)return
    if(input.actions.length>32){warn('한 기록은 32동작까지예요. 초기화하거나 한 동작을 취소하세요.');return}
    play(false);lock.current=true;wait(true);warn('')
    try{
      const sampleTicks=mode==='compare'?run?.events.map(e=>e.tick):undefined
      const result:Run=JSON.parse(await call({...input,sampleTicks}))
      if(mode==='compare'){compare(result);seek(result.final.tick)}
      else{
        compare(undefined);set(result)
        seek(mode==='add'?end:result.final.tick)
        if(mode==='add')play(true)
      }
    }catch{warn('PC 계산에 실패했어요. 마지막 결과를 유지합니다. 연결을 확인하고 다시 시도하세요.')}
    finally{lock.current=false;wait(false)}
  }
  useEffect(()=>{void request(newInput())},[])
  function jump(t:number){play(false);seek(Math.max(0,Math.min(end,t)))}
  const actions=run?.input.actions??[],config=run?.input.config??defaults
  function act(cmd:Action){
    if(!run||tick!==end||playing||busy)return
    void request({config,actions:[...actions,{power,...cmd}]},'add')
  }
  function aim(x:number,y:number){
    const d=Math.hypot(x,y)
    if(!d)return
    act({op:'aim',x:x/d,y:y/d})
  }
  function vary(props:Partial<typeof defaults>){
    void request({actions,config:{...config,...props}},'compare')
  }
  const f=run&&nearest(run,tick),g=alt&&nearest(alt,tick)
  const edit=!!run&&!busy&&!playing&&tick===end
  const firstChange=alt&&run&&[...run.frames,...run.events].sort((a,b)=>a.tick-b.tick).find(a=>{
    const b=nearest(alt,a.tick)
    return a.other!==b.other||a.force!==b.force||a.slip!==b.slip||a.b[0]!==b.b[0]||a.b[1]!==b.b[1]
  })
  const path=run?.events.find(v=>v.force>0)
  const join=run?.events.find(v=>v.other!==null)
  const slipping=run?.events.find(v=>v.slip)
  const dropped=run?.events.find(v=>v.reason==='상대가 놓침')
  const moved=alt&&Object.entries(alt.input.config).find(([key,v])=>config[key as keyof typeof defaults]!==v)
  const action=(text:string,cmd:Action,on=false)=><Key key={text} fill text={text} disabled={!edit} press={()=>act(cmd)} on={on}/>
  function reset(){
    choose(0);strength(180);stretch(1);turn(0);go(0)
    void request(newInput())
  }
  const player=run&&f&&<>
    <River frame={f} ghost={g} detail={tab!==0} aim={aim}
      height={wide?Math.max(168,size.height-190):Math.max(160,Math.min(265,size.height*.28))}/>
    <View style={row}>
      <View style={{flex:1}}><T b c={gold}>{status(f)}{f.slip?' · 미끄러짐':''}</T>
        <T n={12} c={pale}>{f.b[0]<0?'상대 중심이 강둑에 들어옴':'상대 중심에서 뭍까지 '+cm(f.b[0])+'cm'}</T></View>
      <T n={13} c={mint} b>당김 {Math.round(f.force)} N</T>
    </View>
    <View style={row}>
      <Key text={playing?'멈춤':tick===end?'재생':'계속'} disabled={!end||busy}
        press={()=>{if(tick===end)seek(0);play(!playing)}}/>
      <View style={{flex:1,gap:4}}>
        <T n={12} c={pale}>{tick}틱 · {(tick/hz).toFixed(2)}초</T>
        <Pressable accessibilityRole="adjustable" accessibilityLabel="기록 탐색"
          onLayout={e=>{track.current=e.nativeEvent.layout.width}}
          onPress={e=>jump(Math.round(e.nativeEvent.locationX/track.current*end/6)*6)}
          style={{height:19,justifyContent:'center'}}>
          <View pointerEvents="none" style={{height:5,borderRadius:4,backgroundColor:'#2d4452'}}>
            <View style={{height:5,borderRadius:4,width:(end?100*tick/end:0)+'%' as any,backgroundColor:mint}}/>
          </View>
        </Pressable>
      </View>
      <Key text="끝" press={()=>jump(end)}/>
      <Key text="취소" disabled={!end||busy} press={()=>void request({config,actions:actions.slice(0,-1)})}/>
    </View>
    {tick<end&&!playing&&<T n={12} c={gold}>과거 기록을 보고 있어요. 끝을 누르면 조작할 수 있어요.</T>}
  </>
  const controls=run&&f&&<>
    <View style={row}>{options.map((s,i)=><Key key={s} fill text={s} on={tab===i} press={()=>go(i)}/>)}</View>
    {tab<=1&&<>
      <T n={13} c={pale}>{f.held===null?'물건을 골라 잡거나 화면을 탭해 손을 뻗어 봐.':run.items[f.held].name+' · 화면을 탭하면 그 방향으로 내밀어.'}</T>
      {f.held===null&&<View style={row}>{run.items.map((o,i)=><Key key={i} fill text={(i+1)+' '+o.name} on={item===i} press={()=>choose(i)}/>)}</View>}
      {tab===1&&<View style={card}>
        <T>{run.items[f.held??item].name} · {run.items[f.held??item].length}m · {run.items[f.held??item].kg}kg</T>
        <T c={pale} n={13}>{f.held===null?'잡을 곳 선택 · 누르면 잡기 시도':'쥔 위치 바꾸기 · 처음 잡은 쪽 기준'}</T>
        <View style={row}>{[0,.25,.5,.75,1].map(u=>action((u*100)+'%',{op:f.held===null?'lift':'slide',id:item,u},u===f.gripAt))}</View>
        <View style={row}><Key text="↶ 15°" press={()=>turn(deg-15)}/><T>{deg}°</T><Key text="↷ 15°" press={()=>turn(deg+15)}/>
          <Key text="정면" press={()=>turn(0)}/></View>
        <View style={row}>{[.25,.5,.75,1].map(v=><Key key={v} text={v*80+'cm'} fill on={v===arm} press={()=>stretch(v)}/>)}</View>
        <View style={row}>{action('설정대로 내밀기',{op:'aim',x:arm*Math.cos(deg*Math.PI/180),y:arm*Math.sin(deg*Math.PI/180)})}</View>
        <T c={pale} n={13}>힘 한도 · 이동과 던지기에도 적용</T>
        <View style={row}>{[50,100,180,240].map(v=><Key fill key={v} text={v+'N'} on={power===v} press={()=>strength(v)}/>)}</View>
      </View>}
      <View style={row}>
        {f.held===null?action('끝 잡기',{op:'lift',id:item,u:0},true):action('놓기',{op:'release'})}
        {action('상대에게 내밀기',{op:'aim',...toward(f)})}
        {action('당기기',{op:'pull'},f.other!==null)}
      </View>
      <View style={row}>{action('밀기',{op:'push'})}{action('던지기',{op:'throw'})}{action('상대 손 열고 닫기',{op:'other'})}</View>
      <View style={row}>
        {action('←',{op:'walk',x:-1})}{action('↑',{op:'walk',y:-1})}{action('↓',{op:'walk',y:1})}{action('→',{op:'walk',x:1})}{action('대기',{op:'wait'})}
      </View>
      <T n={13} c={mint}>{f.reason} · {f.held===null?'빈손':'쥔 위치 '+Math.round((f.gripAt??0)*100)+'%'} · {power}N 한도</T>
      <T n={12} c={pale}>한 번에 0.6초씩 진행 · 상대는 내밀기 끝에 닿으면 잡도록 설정했어. 수영과 자율 판단은 아직 없어.</T>
    </>}
    {tab===2&&<View style={card}>
      <T b>같은 조작으로 조건 하나 바꾸기</T>
      <T n={13} c={pale}>원본을 유지하고 PC에서 다시 계산해. 흰 윤곽이 대조 결과야.</T>
      <View style={row}>
        <Key text="자동 잡기 끄기" press={()=>vary({respond:false})}/>
        <Key text="악력 60N" press={()=>vary({grip:60})}/>
        <Key text="미끄러운 둑" press={()=>vary({friction:.06})}/>
      </View>
      {(['distance','length','offset'] as const).map((key,i)=>{
        const v=alt?.input.config[key]??config[key]
        return <View key={key} style={row}>
          <View style={{flex:1}}><T>{['두 사람 간격','가지 길이','상대 옆 이동'][i]} {v}m</T></View>
          {[-.1,.1].map(n=><Key key={n} text={n>0?'＋':'−'} disabled={busy||v+n<[.7,.5,-1.5][i]||v+n>[4,3,1.5][i]} press={()=>vary({[key]:num(v+n)})}/>)}
        </View>
      })}
      {alt&&g&&<>
        <T c={mint}>원본 · {measure(run,f)}</T>
        <T c={gold}>대조 · {measure(alt,g)}</T>
        <T n={13} c={pale}>{moved?changeText(moved):'동일 조건'} · {tick}틱</T>
        {firstChange?<Key text={'첫 반응 차이 표본 · '+firstChange.tick+'틱'} press={()=>jump(firstChange.tick)}/>:<T n={12} c={pale}>원본 표본에서 상대 위치·잡기·당김·미끄러짐 차이 없음</T>}
        <Key text="원본만 보기"  press={()=>compare(undefined)}/>
      </>}
      {!actions.length&&<T c={gold}>먼저 간단 탭에서 몇 동작을 해보거나 아래 공개 예시를 열어 봐.</T>}
    </View>}
    {tab===3&&<View style={card}>
      <T b>PC 계산 기록 · {run.ms.toFixed(1)}ms</T>
      <T n={13} c={pale}>초당 {hz}틱 · 화면은 6틱마다 표본을 받고 사건 시점은 별도로 보존해.</T>
      <View style={row}>
        {join&&<Key text={'첫 잡기 '+join.tick+'틱'} press={()=>jump(join.tick)}/>}
        {slipping&&<Key text={'첫 미끄러짐 '+slipping.tick+'틱'} press={()=>jump(slipping.tick)}/>}
        {dropped&&<Key text={'놓침 '+dropped.tick+'틱'} press={()=>jump(dropped.tick)}/>}
        {path&&<Key text={'첫 당김 '+path.tick+'틱'} press={()=>jump(path.tick)}/>}
      </View>
      <T c={mint}>{f.reason} · {status(f)}</T>
      <T>손의 요구 하중 {num(f.load)}N / 악력 {config.grip}N</T>
      <T>전달된 당김 {num(f.force)}N · 발 지지 한도 {num(f.brace)}N</T>
      <T>내 위치 {f.a.join(', ')}m · 상대 {f.b.join(', ')}m</T>
      <T n={13} c={pale}>입력 이력 · 동작 끝으로 이동</T>
      {actions.map((cmd,i)=><Key key={i} text={(i+1)+'  '+labels[cmd.op]+'   '+describe(cmd)+'   ›'} press={()=>jump((i+1)*run.duration)}/>)}
      <T n={12} c={pale}>first-world/shared/reach.mjs · play → advance → integrate → snapshot</T>
    </View>}
    {tab>=2&&<Key text="공개 예시 · 잡고 내밀고 당기기" disabled={busy} press={()=>void request({config:defaults,actions:[
      {op:'lift',id:0,u:0},{op:'aim',x:1,y:0},{op:'pull',power:180}]})}/>}
  </>
  return <Modal visible onRequestClose={close} animationType="none">
    <SafeAreaView style={{flex:1,backgroundColor:'#0c1924'}}>
      <View onLayout={e=>layout(e.nativeEvent.layout)} style={{flex:1,padding:12,gap:8}}>
        <View style={row}>
          <View style={{flex:1}}><T n={11} c={mint} b>001   /   FIRST WORLD · PC {busy?'계산 중':''}</T><T n={17} b>손이 닿지 않는다</T></View>
          <Key text="처음" press={reset} disabled={busy}/><Key text="닫기" press={close}/>
        </View>
        {!!error&&<T c={gold}>{error}</T>}
        {!run&&<Key text={busy?'계산 중':'다시 연결'} press={reset} disabled={busy}/>}
        {wide?<View style={{flex:1,flexDirection:'row',gap:12}}>
          <ScrollView style={{flex:1}} contentContainerStyle={{gap:7}}>{player}</ScrollView>
          <ScrollView style={{flex:1}} contentContainerStyle={{gap:8,paddingBottom:24}}>{controls}</ScrollView>
        </View>:<ScrollView contentContainerStyle={{gap:8,paddingBottom:28}}>{player}{controls}</ScrollView>}
      </View>
    </SafeAreaView>
  </Modal>
}
function toward(f:Frame){
  const x=f.b[0]-f.a[0],y=f.b[1]-f.a[1],d=Math.hypot(x,y)||1
  return {x:x/d,y:y/d}
}
function describe(a:Action){
  return [a.id!==undefined?'#'+(a.id+1):'',a.u!==undefined?a.u*100+'%':'',
    a.x!==undefined||a.y!==undefined?'('+num(a.x??0)+', '+num(a.y??0)+')':'',a.power?a.power+'N':''].filter(Boolean).join(' ')
}
function changeText([k,v]:[string,unknown]){
  const labels:Record<string,string>={grip:'악력 N',friction:'마찰계수',distance:'간격 m',length:'길이 m',offset:'옆 이동 m',respond:'상대 반응'}
  return labels[k]+' '+(v===false?'꺼짐':String(v))
}
