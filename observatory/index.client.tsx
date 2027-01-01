import {SidebarRow} from '@getpaseo/plugin/client/ui'
import {Cycle,CyclePicker,Development,projectNames,useCycle} from './client/Cycle'
import {Paper,Mark} from './client/Paper'
import {Showcase} from './client/Showcase'
import type {Project} from './shared/cycle'
import {useReadRiver} from './client/river/ReadRiver'
import {useState} from 'react'
import {Pressable,ScrollView,Text,View} from 'react-native'
import type {PluginClientContext} from '@getpaseo/plugin/client'

const accent='#405f97',ink='#192b3c',muted='#52606d',amber='#894405'
const page='#fcfbf7',surface='#edeae0',rule='#d8d3c6',blue='#c9e2ff'
const tabs=['홈','개발','세계','실험','평가'] as const
const titles=['진행 중인 과제','개발 이력','세계 저작','실험','검증 현황']
const card={backgroundColor:surface,padding:15,borderRadius:15,gap:9}
const field={backgroundColor:surface,padding:12,borderRadius:10,borderWidth:1,borderColor:'#798497'}
function T({children,c=ink,n=15,b=false}:{children:any,c?:string,n?:number,b?:boolean}){
  return <Text style={{color:c,fontSize:n,lineHeight:n+7,fontWeight:b?'800':'600',fontFamily:n>=18?'serif':undefined}}>{children}</Text>
}
function Button({label,press,active=false}:{label:string,press:()=>void,active?:boolean}){
  return <Pressable accessibilityRole="button" onPress={press} style={{...field,backgroundColor:active?blue:surface}}>
    <T c={active?accent:ink} n={14} b>{label}</T>
  </Pressable>
}
function Observatory(){
  const [project,switchProject]=useState<Project>('engine')
  const [choosing,setChoosing]=useState(false)
  const engine=project==='engine'
  const [engineTab,go]=useState(0)
  const tab=engine?engineTab:1
  const river=useReadRiver()
  function openAuthor(){river.openAuthor();go(3)}
  const [revision,bump]=useState(0)
  const showCycle=tab===0||tab===1||tab===4
  const log=useCycle(project,showCycle,revision)
  const waiting=showCycle&&!log.data&&!log.error
  const storyLast=tab===0&&log.data?.entries.at(-1)?.state==='직접 해보기'
  function refresh(){bump(v=>v+1)}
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
      {showCycle&&tab!==1&&!choosing&&<Pressable accessibilityRole="button" onPress={refresh}
        style={{flexDirection:'row',gap:5,alignItems:'center',minHeight:44}}>
        <Mark name="refresh" color={muted} size={18}/>
        <T b c={muted} n={13}>새로고침</T>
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
    {waiting?<View style={{flex:1,padding:16}}>
      <T c={muted}>과제 기록 확인 중…</T>
    </View>:tab===3?river.screen:tab!==1&&
    <ScrollView key={project+tab} style={{flex:1}} contentContainerStyle={{padding:16,gap:13,paddingBottom:36}}>
      {tab===0&&<Showcase log={log} tryIt={openAuthor} evidence={()=>go(1)}/>}
      <T n={23} b>{titles[tab]}</T>
      {showCycle&&<CyclePicker log={log}/>}
      {showCycle&&(storyLast?<View style={card}>
        <T b>{log.data?.title}</T>
        {!!log.error&&<T c={amber}>{log.error}</T>}
        <Button label="개발 7단계와 근거 보기  →" press={()=>go(1)}/>
      </View>:<Cycle key={log.data?.file} log={log} open={()=>go(1)}/>)}
      {tab===2&&<View style={card}>
        <T b>빈 강에 사람과 물체 배치</T>
        <T c={muted}>강둑과 물 위에 인물과 통나무를 놓고 하나씩 옮겨 보세요. 배치는 앱을 닫으면 사라집니다.</T>
        <Button active label="강 배치 열기" press={openAuthor}/>
      </View>}
    </ScrollView>}
    {/* Keep the reader mounted during experiments, including its scroll position. */}
    {!waiting&&(tab===1||tab===3)&&<View style={{flex:1,display:tab===1?'flex':'none'}}>
      <Development key={project+log.data?.file} log={log} refresh={refresh}/>
    </View>}
    {engine&&<View style={{flexDirection:'row',backgroundColor:page}}>
      {tabs.map((s,j)=><Pressable accessibilityRole="tab" aria-selected={j===tab} accessibilityState={{selected:j===tab}} key={s} onPress={()=>go(j)} style={{alignItems:'center',flex:1,paddingVertical:6,gap:3,borderTopWidth:2,borderColor:j===tab?accent:rule}}>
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
