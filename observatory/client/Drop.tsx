import {useState,useRef,useEffect} from 'react'
import {Pressable,View,Text} from 'react-native'
import {useRpc} from '@getpaseo/plugin/client'
import {drop} from '../shared/world'
type Conditions={kind:'솥'|'그릇'|'요강'|'재 단지',cm:number,stone:boolean}
type Frame={t:number,broken:boolean,pieces:number,points:number[][]}
type Run=Conditions & {frames:Frame[]}
const initial:Conditions={kind:'솥',cm:10,stone:false}
const green='#77e5c4',orange='#ffba83',pale='#bad0e1'
const row={flexDirection:'row' as const,flexWrap:'wrap' as const,gap:6}
const height=(cm:number)=>cm>=100?cm/100+'m':cm+'cm'
const summary=(a:Conditions)=>[a.kind,height(a.cm),a.stone?'판돌':'기본 땅'].join(' · ')
const outcome=(f:Frame)=>f.broken?'파손 · '+f.pieces+'개 기록':f.pieces?'파손 표시 없음':'물체 미확인'
function Label({children,color=pale,big=false}:{children:any,color?:string,big?:boolean}){
 return <Text style={{color,fontWeight:big?'700':'500',fontSize:big?18:14,lineHeight:big?25:20}}>{children}</Text>
}
function Key({title,on,press}:{title:string,on?:boolean,press:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected:!!on}} onPress={press}
 style={{minHeight:42,justifyContent:'center',alignItems:'center',paddingHorizontal:10,borderRadius:10,backgroundColor:on?'#275c50':'#223448'}}>
 <Label color={on?green:'#eef4ff'}>{title}</Label></Pressable>
}
export function useDropLab(){
 const call=useRpc(drop)
 const [a,set]=useState<Conditions>(initial)
 const [runs,save]=useState<Run[]>([])
 const [busy,wait]=useState(false)
 const [err,error]=useState('')
 const [pos,seek]=useState(0)
 const [playing,play]=useState(false)
 const lock=useRef(false)
 const [last,prior]=runs
 const shown=last&&summary(last)===summary(a)?last:null
 const frames=shown?.frames
 useEffect(()=>{
   if(!playing||!frames)return
   if(pos>=frames.length-1){play(false);return}
   const id=setTimeout(()=>seek(pos+1),650)
   return ()=>clearTimeout(id)
 },[playing,pos,frames])
 function edit(p:Partial<Conditions>){
   if(lock.current)return
   play(false);seek(0);set({...a,...p});error('')
 }
 async function run(){
   if(lock.current)return
   lock.current=true;wait(true);error('');play(false)
   try{
     const result:Run=JSON.parse(await call(a))
     save(last?[result,last]:[result]);seek(0);play(true)
   }catch{error('실행하지 못했어요. PC 연결과 엔진 상태를 확인하고 다시 시도해 주세요.')}
   finally{lock.current=false;wait(false)}
 }
 const f=frames?.[pos]
 const guide=last?last.cm!==a.cm||last.kind!==a.kind||last.stone!==a.stone?'떨어뜨리면 직전 결과와 비교할 수 있어요.':last.cm===10?'높이를 2m로 바꾸고 다시 떨어뜨려 보세요.':'바닥만 바꿔서 결과를 비교해 보세요.':'먼저 솥을 10cm에서 떨어뜨려 보세요.'
 return <View style={{gap:10}}>
  <Label>{guide}</Label>
  <View style={{backgroundColor:'#142839',borderRadius:15,padding:12,gap:7}}>
    <Label big color={f?.broken?orange:green}>{f?(f.t===0?'낙하 시작':outcome(f)):summary(a)}</Label>
    <View style={{height:150,overflow:'hidden'}}>
      {[0,1,2,3].map(m=><View key={m} style={{position:'absolute',bottom:15+m*35,left:0,right:0,borderTopWidth:1,borderColor:'#31495a'}}>
        <Text style={{color:'#9eb6ca',fontSize:11}}>{m}m</Text>
      </View>)}
      <View style={{position:'absolute',bottom:0,left:0,right:0,height:16,backgroundColor:a.stone?'#8298ac':'#947256',borderRadius:3}}/>
      {(f?.points??[[0,a.cm/100]]).map(([x,y],i)=>
       <View key={i} style={{position:'absolute',left:'50%',marginLeft:x*35-(f?.broken?5:17),bottom:16+y*35,
        width:f?.broken?10:34,height:f?.broken?6:21,backgroundColor:f?.broken?orange:green,
        borderBottomLeftRadius:12,borderBottomRightRadius:12,borderTopWidth:3,borderColor:'#e2f4ea'}}/>)}
    </View>
    <Label>{f?summary(a)+'  ·  '+f.t+'초':'시작 위치 미리보기'} </Label>
    <Label>측면 도식 · 물체 크기는 기호로 표시</Label>
    {frames&&<View style={row}>
      <Key title={playing?'정지':'재생'} press={()=>{if(pos===frames.length-1)seek(0);play(!playing)}}/>
      {frames.map((fr,j)=><Key key={j} title={fr.t+'초'} on={pos===j} press={()=>{play(false);seek(j)}}/>)}
    </View>}
  </View>
  <View style={row}>{(['솥','그릇','요강','재 단지'] as const).map(kind=><Key key={kind} title={kind==='그릇'?'나무 그릇':kind} on={a.kind===kind} press={()=>edit({kind})}/>)}</View>
  <View style={row}>{[10,30,50,100,200,300].map(cm=><Key key={cm} title={height(cm)} on={cm===a.cm} press={()=>edit({cm})}/>)}</View>
  <View style={row}>
   <Key title="기본 땅" on={!a.stone} press={()=>edit({stone:false})}/>
   <Key title="판돌" on={a.stone} press={()=>edit({stone:true})}/>
   <Key title="초기화" press={()=>{if(!lock.current){edit(initial);save([])}}}/>
  </View>
  <Pressable accessibilityRole="button" disabled={busy} onPress={run} style={{padding:14,borderRadius:12,backgroundColor:green,alignItems:'center'}}>
   <Label big color="#102b2a">{busy?'PC에서 계산 중…':'떨어뜨리기'}</Label>
  </Pressable>
  {!!err&&<Label color={orange}>{err}</Label>}
  {last&&<View style={{gap:6,padding:12,borderRadius:12,backgroundColor:'#1c2b3b'}}>
    <Label big color="#edf4fd">4초 뒤 결과</Label>
    {runs.map((r,j)=><View key={j}><Label>{j?'이전':'최근'} · {summary(r)}</Label>
      <Label color={r.frames[r.frames.length-1].broken?orange:green}>{outcome(r.frames[r.frames.length-1])}</Label></View>)}
    {prior&&<Label>바꾼 조건 · {[prior.kind!==last.kind?'물체':'',prior.cm!==last.cm?'높이':'',prior.stone!==last.stone?'바닥':''].filter(Boolean).join(', ')||'같은 조건'}</Label>}
  </View>}
  <Label>WW 엔진 · break.test.js 낙하 조건 사용. 시작과 종료 사이에 기록된 시점만 보여줘요. 파편 위치는 겹칠 수 있어요.</Label>
 </View>
}
