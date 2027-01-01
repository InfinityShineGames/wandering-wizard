import {SidebarRow} from '@getpaseo/plugin/client/ui'
import {Cycle,CyclePicker,Development,projectNames,useCycle} from './client/Cycle'
import {Paper,Mark} from './client/Paper'
import {Showcase} from './client/Showcase'
import type {Project} from './shared/cycle'
import {useReadRiver} from './client/river/ReadRiver'
import {useDropLab} from './client/Drop'
import {useEffect,useRef,useState} from 'react'
import {Pressable,ScrollView,Text,TextInput,View} from 'react-native'
import {useRpc,type PluginClientContext} from '@getpaseo/plugin/client'
import {world} from './shared/world'

import type {Data} from "./shared/types"
const accent='#405f97',ink='#192b3c',muted='#52606d',amber='#894405'
const page='#fcfbf7',surface='#edeae0',rule='#d8d3c6',blue='#c9e2ff'
const tabs=['홈','개발','세계','실험','평가'] as const
const titles=['진행 중인 과제','개발 이력','주민의 하루','시험 찾아보기','검증 현황']
const card={backgroundColor:surface,padding:15,borderRadius:15,gap:9}
const field={backgroundColor:surface,padding:12,borderRadius:10,borderWidth:1,borderColor:'#798497'}
function T({children,c=ink,n=15,b=false,mono=false}:{children:any,c?:string,n?:number,b?:boolean,mono?:boolean}){
  return <Text style={{color:c,fontSize:n,lineHeight:n+7,fontWeight:b?'800':'600',fontFamily:mono?'monospace':n>=18?'serif':undefined}}>{children}</Text>
}
function Button({label,press,active=false}:{label:string,press:()=>void,active?:boolean}){
  return <Pressable accessibilityRole="button" onPress={press} style={{...field,backgroundColor:active?blue:surface}}>
    <T c={active?accent:ink} n={14} b>{label}</T>
  </Pressable>
}
function Observatory(){
  const lab=useDropLab()
  const call=useRpc(world)
  const [data,setData]=useState<Data|null>(null)
  const [busy,setBusy]=useState(false)
  const lock=useRef(false)
  const [error,setError]=useState('')
  const [project,switchProject]=useState<Project>('engine')
  const [choosing,setChoosing]=useState(false)
  const engine=project==='engine'
  const [engineTab,go]=useState(0)
  const tab=engine?engineTab:1
  const [tests,showTests]=useState(false)
  const river=useReadRiver(()=>showTests(true))
  function openTests(){showTests(true);go(3)}
  const [revision,bump]=useState(0)
  const showCycle=tab===0||tab===1||tab===4
  const log=useCycle(project,showCycle,revision)
  const storyLast=tab===0&&log.data?.entries.at(-1)?.state==='직접 해보기'
  const engineVersion=<T c={muted} n={12} mono>기존 mage/engine · {data?.head??'연결 중'}{data?.dirty?' + 작업 중':''}</T>
  const [at,select]=useState('')
  const [query,search]=useState('')
  const [opened,open]=useState('')
  const [limit,more]=useState(12)
  async function refresh(){
    bump(v=>v+1)
    if(!engine||lock.current)return
    lock.current=true
    setBusy(true)
    setError('')
    try {setData(JSON.parse(await call({})))}
    catch {setError('WW 기록을 읽지 못했어요. PC의 저장소와 Paseo 연결을 확인하고 새로고침해 주세요.')}
    finally {lock.current=false;setBusy(false)}
  }
  useEffect(()=>{void refresh()},[])
  const latest=data?.days[0]
  const i=Math.max(0,data?.days.findIndex(d=>d.at===at)??0)
  const day=data?.days[i]
  const noted=latest?.yards.find(y=>y.notes.length)
  const q=query.trim().toLowerCase()
  const items=data?.tests.filter(t=>t.file.includes(q)||t.names.some(s=>s.toLowerCase().includes(q)))??[]
  function find(s:string){search(s);open('');more(12)}
  const labOpen=tab===3&&!tests
  return <View style={{flex:1,backgroundColor:page}}>
    <Paper/>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,paddingVertical:4,borderBottomWidth:1,borderColor:rule}}>
      <Pressable accessibilityRole="button" accessibilityLabel={projectNames[project]+' 프로젝트 선택'}
        aria-expanded={choosing} accessibilityState={{expanded:choosing}} onPress={()=>setChoosing(!choosing)}
        style={{flexDirection:'row',gap:6,alignItems:'center',minHeight:44}}>
        <Mark name="project" color={accent} size={27}/>
        <T b n={17}>{projectNames[project]}</T>
        <Mark name="expand" color={ink} size={18}/>
      </Pressable>
      {tab!==1&&!labOpen&&!choosing&&<Pressable accessibilityRole="button" onPress={refresh}
        style={{flexDirection:'row',gap:5,alignItems:'center',minHeight:44}}>
        <Mark name="refresh" color={muted} size={18}/>
        <T b c={muted} n={13}>{busy?'조회 중':'새로고침'}</T>
      </Pressable>}
    </View>
    {choosing&&<ScrollView contentContainerStyle={{padding:14,gap:6}}>
      {(Object.keys(projectNames) as Project[]).map(id=>{
        const on=project===id
        return <Pressable key={id} accessibilityRole="button" accessibilityState={{selected:on}}
          onPress={()=>{setChoosing(false);if(!on){switchProject(id);go(0)}}}
          style={{flexDirection:'row',paddingHorizontal:14,minHeight:48,alignItems:'center',justifyContent:'space-between',borderRadius:10,backgroundColor:on?blue:surface}}>
          <T b>{projectNames[id]}</T>
          {on&&<T c={accent} b n={13}>선택됨</T>}
        </Pressable>
      })}
      <Button label="닫기" press={()=>setChoosing(false)}/>
    </ScrollView>}
    <View style={{flex:1,display:choosing?'none':'flex'}}>
    {labOpen?river.screen:tab!==1&&<>
    <ScrollView key={project+tab} style={{flex:1}} contentContainerStyle={{padding:16,gap:13,paddingBottom:36}} keyboardShouldPersistTaps="handled">
      {engine&&tab!==0&&engineVersion}
      {tab===3&&<Button label="← 실험실로 돌아가기" press={()=>showTests(false)}/>}
      {tab===0&&<Showcase log={log} tryIt={()=>{river.openAuthor();showTests(false);go(3)}} evidence={()=>go(1)}/>}
      <T n={23} b>{titles[tab]}</T>
      {showCycle&&<CyclePicker log={log}/>}
      {showCycle&&(storyLast?<View style={card}>
        <T b>{log.data?.title}</T>
        {!!log.error&&<T c={amber}>{log.error}</T>}
        <Button label="개발 7단계와 근거 보기  →" press={()=>go(1)}/>
      </View>:<Cycle key={log.data?.file} log={log} open={()=>go(1)}/>)}
      {tab===0&&<T n={19} b>기존 엔진 · 낙하 실험</T>}
      {tab===0&&engineVersion}
      {tab===0&&lab}
      {tab===0&&<T n={19} b>관측 기록</T>}
      {engine&&!!error&&<T c={amber}>{error}{data?' 마지막 조회 결과를 표시합니다.':''}</T>}
      {data&&tab===0&&<>
        <Pressable style={{...card,backgroundColor:surface}} onPress={()=>{select('');go(2)}}>
          <T c={accent} n={13} b>주민의 하루   /   {latest?.at??'기록 없음'}</T>
          {latest&&<T n={13} c={muted}>{latest.when} · 저장된 관측</T>}
          <T n={18} b>{noted?.name??'마당별 기록'}</T>
          {noted&&<T>{noted.notes[0]}</T>}
          <T n={13} c={muted}>도구가 남긴 요약이에요. 현재 판의 동작은 별도 확인이 필요해요.</T>
          <T c={accent} b>마당별 기록 보기  →</T>
        </Pressable>
        <View style={{flexDirection:'row',gap:10}}>
          {[[data.days.length,'하루 기록',2],[data.tests.length,'시험 파일',3]].map(([count,name,to])=>
            <Pressable key={name} style={{...card,flex:1}} onPress={()=>to===3?openTests():go(Number(to))}>
              <T n={25} b>{count}</T><T c={muted} n={13}>{name}  →</T>
            </Pressable>)}
        </View>
        <Pressable style={card} onPress={()=>go(1)}><T c={accent} n={13} b>최근 엔진 변경  →</T><T>{data.changes[0]}</T></Pressable>
        <Button label="솥 낙하 시험 찾기  →" press={()=>{find('질그릇');openTests()}}/>
      </>}
      {tab===2&&data&&(day?<>
        <View style={card}>
          <T c={accent} b>{day.when} · {day.at}</T>
          <T c={muted} n={13}>저장된 요약 · 최신순 {i+1} / {data.days.length}</T>
          <View style={{flexDirection:'row',gap:8}}>
            {i+1<data.days.length&&<Button label="← 이전 기록" press={()=>select(data.days[i+1].at)}/>}
            {i>0&&<Button label="다음 기록 →" press={()=>select(data.days[i-1].at)}/>}
          </View>
        </View>
        {day.yards.map(y=><View style={card} key={y.name}>
          <T n={18} b>{y.name}</T>
          <T c={muted}>{y.lived??'–'}시간 · 판단 {y.picks??'–'}건</T>
          <T c={y.strange?amber:accent}>검토 표시 {y.strange??'–'}건</T>
          {y.notes.map((s,j)=><T key={j}>{s}</T>)}
        </View>)}
        <T c={muted} n={13}>mage/docs/life.json · 검토 표시는 오류 확정이 아닙니다. 장면 재생은 아직 연결되지 않았어요.</T>
      </>:<T>마당별 기록이 없습니다.</T>)}
      {tab===3&&data&&<>
        <Button label="낙하 실험 열기  →" press={()=>go(0)}/>
        <TextInput value={query} onChangeText={find} placeholder="시험 이름 또는 파일명" placeholderTextColor={muted} style={{...field,color:ink,fontSize:16,fontWeight:'600'}}/>
        <View style={{flexDirection:'row',gap:7,flexWrap:'wrap'}}>
          {['전체','질그릇','들보','받침'].map(s=><Button key={s} active={(query||'전체')===s} label={s} press={()=>find(s==='전체'?'':s)}/>)}
        </View>
        <T c={muted} n={13}>{items.length}개 파일 · 고정된 시험 제목만 검색해요. 실행과 조건 변경은 준비 중이에요.</T>
        {items.slice(0,limit).map(t=><Pressable style={card} key={t.file} onPress={()=>open(opened===t.file?'':t.file)}>
          <T c={accent} b>{opened===t.file?'−':'+'}  {t.file}</T>
          {opened===t.file?<><T c={muted} n={12} mono>mage/engine/test/{t.file}</T>
          {t.names.map((s,j)=><T key={j} c={q&&s.toLowerCase().includes(q)?accent:ink}>{j+1}. {s}</T>)}
          {!t.names.length&&<T>정적으로 읽을 수 있는 제목이 없습니다.</T>}</>:<T>{t.names.find(s=>s.toLowerCase().includes(q))??t.names[0]??'파일 위치 보기'}</T>}
        </Pressable>)}
        {items.length>limit&&<Button label="더 보기" press={()=>more(limit+12)}/>}
      </>}
      {tab===4&&data&&<>
        <View style={card}><T c={amber} b>일반화 수행률 · 미측정</T>
          <T>기존 mage의 일반화 점수입니다. 새 판의 평가는 위 과제 기록에서 확인하세요.</T>
          <T c={muted}>시험 파일 수와 하루의 검토 표시는 일반화 점수에 포함하지 않아요.</T>
        </View>
        <T n={18} b>저장된 하루 비교</T>
        <T c={muted} n={13}>마당별 판단 수와 검토 표시 수입니다. 판본마다 측정 방식이 다를 수 있어요.</T>
        {data.days.map(d=><Pressable key={d.at} style={card} onPress={()=>{select(d.at);go(2)}}>
          <T c={accent} b>{d.at} · {d.when}  →</T>
          {d.yards.map(y=><T key={y.name} n={14}>{y.name} · 판단 {y.picks??'–'} / 검토 {y.strange??'–'}</T>)}
        </Pressable>)}
      </>}
    </ScrollView>
    </>}
    {/* Keep the reader mounted during experiments, including its scroll position. */}
    {(tab===1||tab===3)&&<View style={{flex:1,display:tab===1?'flex':'none'}}>
      <Development key={project+log.data?.file} log={log} refresh={refresh} busy={engine&&busy}>
        {engine&&!!error&&<T c={amber}>{error}{data?' 마지막 조회 결과를 표시합니다.':''}</T>}
        {engine&&data&&<>
          <T c={muted}>mage/engine · 최근 커밋</T>
          {data.changes.map(s=><View style={card} key={s}><T>{s}</T></View>)}
          <T n={18} b>최근 법칙 기록</T>
          {data.laws.map(l=><View key={l.id} style={card}><T c={accent} n={13}>#{l.id} · {l.at}</T><T>{l.law}</T>{!!l.where&&<T n={12} c={muted}>{l.where}</T>}</View>)}
        </>}
      </Development>
    </View>}
    {engine&&<View style={{flexDirection:'row',backgroundColor:page}}>
      {tabs.map((s,j)=><Pressable accessibilityRole="tab" aria-selected={j===tab} accessibilityState={{selected:j===tab}} key={s} onPress={()=>{if(j===3)showTests(false);go(j)}} style={{alignItems:'center',flex:1,paddingVertical:6,gap:3,borderTopWidth:2,borderColor:j===tab?accent:rule}}>
        <Mark name={s} color={j===tab?accent:muted}/>
        <T c={j===tab?accent:muted} b n={12}>{s}</T>
      </Pressable>)}
    </View>}
    </View>
  </View>
}
export default function contribute(client:PluginClientContext){
  client.addWorkspacePanel({id:'ww',title:'WW 관측소',icon:'MonitorPlay',context:'workspace',Component:Observatory})
  client.addScreen({id:'ww',title:'관측소',Component:Observatory})
  client.addSidebarHeaderItem({id:'ww',title:'관측소',Component:({currentScreen,openScreen})=>(
    <SidebarRow icon="Telescope" label="관측소" active={currentScreen?.screenId==='ww'}
      onPress={()=>openScreen({screenId:'ww'})}/>
  )})
  client.addCommandCenterItem({id:'open-ww',title:'WW 관측소 열기',icon:'MonitorPlay',context:'workspace',onSelect({openPanel}){openPanel('ww')}})
  return ()=>{}
}
