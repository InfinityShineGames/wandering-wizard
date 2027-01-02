import {useCallback,useEffect,useState} from 'react'
import {Pressable,ScrollView,Text,View} from 'react-native'
import {projectNames,useCycle} from './Cycle'
import {Showcase} from './Showcase'
import {showcase} from '../shared/showcase.mjs'
import type {Project} from '../shared/cycle'

type Log=ReturnType<typeof useCycle>
type Logs=Partial<Record<Project,Log>>
type Open=(project:Project,file:string,target:'work'|'history'|'lab')=>void
const projects=Object.keys(projectNames) as Project[]
const ink='#192b3c',link='#405f97',muted='#52606d'
const heading={color:ink,fontFamily:'serif',fontSize:23,lineHeight:32,fontWeight:'800' as const}
const label={color:link,fontSize:14,lineHeight:22,fontWeight:'800' as const}
const body={color:muted,fontSize:14,lineHeight:22,fontWeight:'600' as const}
const page={padding:16,gap:14,paddingBottom:36,width:'100%' as const,maxWidth:640,alignSelf:'center' as const}
const action={minHeight:44,justifyContent:'center' as const}
const row={gap:6,paddingVertical:14,borderBottomWidth:1,borderColor:'#d8d3c6'}

function Reader({project,report}:{project:Project,report:(log:Log)=>void}){
  const log=useCycle(project,true,0)
  // 복귀 직후에는 지난 조회를 유지하고 새 응답이나 오류가 왔을 때 교체한다.
  useEffect(()=>{
    if(log.data||log.error)report(log)
  },[project,log.data,log.error,report])
  return null
}

function Discovery({log,open}:{log?:Log,open:Open}){
  const [read,mark]=useState('')
  if(!log?.data||log.error||!/^\d{3}\.md$/.test(log.data.file))return null
  const {file,entries}=log.data
  const story=showcase(entries)
  if(!story)return null
  const id=JSON.stringify([file,story])
  return read===id?
    <Pressable accessibilityRole="button" style={{...action,flexDirection:'row',alignItems:'center',gap:8}} onPress={()=>mark('')}>
      <Text style={{...label,flex:1,color:'#006654'}}>핵심 발견</Text>
      <Text style={label}>다시 보기</Text>
    </Pressable>:
    <View style={{gap:6,paddingBottom:6,borderBottomWidth:1,borderColor:'#798497'}}>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
        <Text style={{...label,color:'#006654'}}>핵심 발견 · WW 엔진</Text>
        <Pressable accessibilityRole="button" style={action} onPress={()=>mark(id)}><Text style={label}>확인 완료</Text></Pressable>
      </View>
      <Showcase log={log} tryIt={()=>open('engine',file,'lab')} evidence={()=>open('engine',file,'history')}/>
    </View>
}

function RecordRow({project,log,previous,activity,open,retry}:{
  project:Project,log?:Log,previous?:Log,activity:boolean,open:Open,retry:()=>void
}){
  const name=projectNames[project],data=log?.data
  if(!data||log.error)return <View style={row}>
    <Text style={label}>{name}</Text>
    <Text style={body}>{log?.error||'과제 기록 확인 중…'}</Text>
    {!!log?.error&&<Pressable accessibilityRole="button" testID={'retry-'+project} style={action} onPress={retry}>
      <Text style={label}>다시 조회</Text></Pressable>}
  </View>
  const last=data.entries[data.entries.length-1]
  const old=previous?.data
  const change=!old?'첫 조회':old.file!==data.file?'과제 변경':old.modified!==data.modified?'기록 변경':'변경 없음'
  const summary=(last.lines.find(line=>line.startsWith('변화 — '))||last.lines[0]||'')
    .replace(/^변화 — /,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1')
  return <Pressable accessibilityRole="button" testID={(activity?'activity-':'brief-')+project}
    style={row} onPress={()=>open(project,data.file,activity?'history':'work')}>
    <Text style={label}>{name}   ·   {activity?new Date(data.modified).toLocaleString():change}</Text>
    <Text style={{...heading,fontSize:18,lineHeight:26}}>{last.title}  ›</Text>
    {!activity&&!!summary&&<Text numberOfLines={3} style={body}>{summary}</Text>}
    <Text style={{...body,fontSize:13}}>{data.title}  ·  {last.state}</Text>
  </Pressable>
}

export function Briefing({active=true,activity,open}:{active?:boolean,activity:boolean,open:Open}){
  const [filter,select]=useState<Project|null>(null)
  const [logs,setLogs]=useState<Logs>({})
  const report=useCallback((log:Log)=>setLogs(old=>({...old,[log.project]:log})),[])
  const [previous,remember]=useState<Logs>({})
  const [refresh,reload]=useState(0)
  const retry=()=>reload(value=>value+1)
  const home=active&&!activity
  useEffect(()=>{
    if(!home)remember(old=>{
      const seen={...old}
      for(const p of projects)if(logs[p]?.data&&!logs[p]?.error)seen[p]=logs[p]
      return seen
    })
  },[home])
  const ordered=projects.filter(p=>!filter||filter===p).sort((a,b)=>
    (logs[b]?.data?.modified??0)-(logs[a]?.data?.modified??0))
  return <>
    {active&&projects.map(p=><Reader key={p+':'+activity+':'+refresh} project={p} report={report}/>)}
    <ScrollView style={{display:activity?'none':'flex'}} contentContainerStyle={page}>
      <Discovery log={logs.engine} open={open}/>
      <Text accessibilityRole="header" style={heading}>{Object.keys(previous).length?'지난 방문 이후':'첫 방문 · 브리핑'}</Text>
      <Text style={body}>이 창의 방문 기준 · 프로젝트별 최신 과제</Text>
      <View>{projects.map(p=><RecordRow key={p} project={p} log={logs[p]} previous={previous[p]} activity={false} open={open} retry={retry}/>)}</View>
    </ScrollView>
    <ScrollView style={{display:activity?'flex':'none'}} contentContainerStyle={page}>
      <Text accessibilityRole="header" style={heading}>최근 활동</Text>
      <Text style={body}>프로젝트별 최신 과제 · 파일 수정 시각순</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
        {[null,...projects].map(p=><Pressable accessibilityRole="button" key={p??'all'} accessibilityState={{selected:filter===p}}
          onPress={()=>select(p)} style={{...action,paddingHorizontal:12,borderRadius:10,backgroundColor:filter===p?'#c9e2ff':'#edeae0'}}>
          <Text style={label}>{p?projectNames[p]:'전체'}</Text>
        </Pressable>)}
      </View>
      <View>{ordered.map(p=><RecordRow key={p} project={p} log={logs[p]} activity open={open} retry={retry}/>)}</View>
    </ScrollView>
  </>
}
