import {SidebarRow} from '@getpaseo/plugin/client/ui'
import {Showcase} from './client/Showcase'
import {useReadRiver} from './client/river/ReadRiver'
import {Cycle,CyclePicker,Development,useCycle,projectNames} from './client/Cycle'
import {Paper,Mark} from './client/Paper'
import {Briefing} from './client/Briefing'
import type {Project} from './shared/cycle'
import {useEffect,useState,type ComponentType} from 'react'
import {Pressable,ScrollView,Text,TextInput,View} from 'react-native'
import type {PluginClientContext} from '@getpaseo/plugin/client'

const accent='#405f97',ink='#192b3c',muted='#52606d'
const page='#fcfbf7',surface='#edeae0',rule='#d8d3c6',blue='#c9e2ff'
const tabs=['홈','프로젝트','활동'] as const
const marks=['홈','project','개발'] as const
const sections={work:'작업',tools:'도구',history:'기록'}
type Section=keyof typeof sections
type Tab=typeof tabs[number]
const projects=Object.keys(projectNames) as Project[]
const row={flexDirection:'row' as const,alignItems:'center' as const,gap:8}
const sheet={padding:16,gap:12,paddingBottom:36}
const pane=(show:boolean)=>({flex:1,display:show?'flex' as const:'none' as const})

function T({children,c=ink,n=15,b=false}:{children:any,c?:string,n?:number,b?:boolean}){
  return <Text style={{color:c,fontSize:n,lineHeight:n+7,fontWeight:b?'800':'600',fontFamily:n>=18?'serif':undefined}}>{children}</Text>
}
function Entry({title,detail,press}:{title:string,detail:string,press:()=>void}){
  return <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={press}
    style={{...row,minHeight:66,borderBottomWidth:1,borderBottomColor:rule,paddingVertical:10}}>
    <View style={{backgroundColor:blue,padding:10,borderRadius:12}}><Mark name="project" color={accent}/></View>
    <View style={{flex:1}}><T n={17} b>{title}</T><T n={13} c={muted}>{detail}</T></View>
    <T n={22} c={accent}>›</T>
  </Pressable>
}
function Link({title,press}:{title:string,press:()=>void}){
  return <Pressable accessibilityRole="button" onPress={press} style={{minHeight:44,justifyContent:'center',paddingHorizontal:5}}>
    <T n={14} c={accent} b>{title}</T>
  </Pressable>
}
function Catalog({enter}:{enter:(id:Project)=>void}){
  const [query,search]=useState('')
  const matches=projects.filter(id=>projectNames[id].toLowerCase().includes(query.trim().toLowerCase()))
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={sheet}>
    <T n={25} b>프로젝트</T>
    <View style={row}>
      <TextInput value={query} onChangeText={search} placeholder="프로젝트 검색" accessibilityLabel="프로젝트 검색"
        placeholderTextColor={muted} style={{flex:1,minHeight:46,paddingHorizontal:12,borderRadius:10,backgroundColor:surface,color:ink,fontSize:16}}/>
      {!!query&&<Link title="지우기" press={()=>search('')}/>}
    </View>
    {!matches.length&&<T c={muted}>{projects.length?'일치하는 프로젝트가 없어요.':'등록된 프로젝트가 없어요.'}</T>}
    <View>{matches.map(id=><Entry key={id} title={projectNames[id]} detail={`도구 ${toolsFor(id).length}개`} press={()=>enter(id)}/>)}</View>
  </ScrollView>
}

type Item={id:string,title:string}
type Tool=Item & {items:Item[],screen:ComponentType<{active:boolean,author:boolean}>,add?:string}
const tools:Partial<Record<Project,Tool[]>>={
  engine:[{id:'placement',title:'배치 실험실',items:[{id:'river',title:'강 배치'}],screen:River,add:'강 배치'}],
}
const toolsFor=(project:Project)=>tools[project]??[]
type Route={section:Section,file?:string,tool?:string,item?:string,from?:Tab,author?:boolean}
type Panel={project:Project,active:boolean,route:Route,change:(next:Route)=>void}

function River({active,author}:{active:boolean,author:boolean}){
  const river=useReadRiver()
  // A direct "try" link always returns to editing, even after viewing the earlier preview.
  useEffect(()=>{if(author&&active)river.openAuthor()},[author,active])
  return active?river.screen:null
}

function Tools({project,route,change,active}:Panel){
  // Consume the direct link once. Returning from another tab must keep the chosen preview.
  useEffect(()=>{
    if(active&&route.author)change({...route,author:false})
  },[active,route.author])
  const [extra,append]=useState<Record<string,Item[]>>({})
  const [opened,remember]=useState<string[]>([])
  const list=toolsFor(project).map(t=>({...t,items:[...t.items,...(extra[t.id]??[])]}))
  const tool=list.find(t=>t.id===route.tool)
  const item=tool?.items.find(i=>i.id===route.item)
  const key=(t:Tool,i:Item)=>JSON.stringify([t.id,i.id])
  const selected=tool&&item?key(tool,item):undefined
  useEffect(()=>{
    if(selected)remember(prev=>prev.includes(selected)?prev:[...prev,selected])
  },[selected])
  function add(t:Tool){
    append(prev=>{
      const entries=prev[t.id]??[]
      let number=entries.length+1
      while(t.items.some(item=>item.id==='draft-'+number))number++
      const id='draft-'+number
      return {...prev,[t.id]:[...entries,{id,title:t.add+' '+(t.items.length+1)}]}
    })
  }
  return <View style={pane(active)}>
    {!tool?<ScrollView contentContainerStyle={sheet}>
      {!list.length&&<T c={muted}>등록된 도구가 없어요.</T>}
      {list.map(t=><Entry key={t.id} title={t.title} detail={`항목 ${t.items.length}개`} press={()=>change({...route,tool:t.id,item:undefined})}/>)}
    </ScrollView>:!item?<ScrollView contentContainerStyle={sheet}>
      <View style={{...row,justifyContent:'space-between',flexWrap:'wrap'}}>
        <Link title="‹ 도구 목록" press={()=>change({...route,tool:undefined})}/>
        {tool.add&&<Link title={tool.add+' 추가'} press={()=>add(tool)}/>}
      </View>
      <T n={21} b>{tool.title}</T>
      {!tool.items.length&&<T c={muted}>등록된 항목이 없어요.</T>}
      {tool.items.map(i=><Entry key={i.id} title={i.title} detail={opened.includes(key(tool,i))?'열어 봄':'열기'}
        press={()=>change({...route,item:i.id,author:false})}/>)}
    </ScrollView>:<View style={{...row,paddingHorizontal:10,justifyContent:'space-between'}}>
      <Link title={`‹ ${tool.title}`} press={()=>change({...route,item:undefined})}/>
      <T b>{item.title}</T>
    </View>}
    {list.flatMap(t=>t.items.map(i=>{
      const id=key(t,i)
      const Screen=t.screen
      return (selected===id||opened.includes(id))&&<Screen key={id} active={active&&selected===id} author={!!route.author}/>
    }))}
  </View>
}

// Keep each visited reader's search, scroll and evidence local to its project and file.
// Only the active project makes requests. Hidden readers retain the last successful data.
function Readers({log,refresh}:{log:ReturnType<typeof useCycle>,refresh:()=>void}){
  const [saved,save]=useState<Record<string,NonNullable<typeof log.data>>>({})
  const data=log.data
  useEffect(()=>{
    if(data)save(prev=>({...prev,[data.file]:data}))
  },[data])
  const records=data?{...saved,[data.file]:data}:saved
  return <>
    {!data&&<Development log={log} refresh={refresh}/>}
    {Object.values(records).map(record=><View key={record.file} style={pane(record.file===data?.file)}>
      <Development log={{...log,data:record}} refresh={refresh}/>
    </View>)}
  </>
}

function Workspace({project,route,change,active,back}:{back:(tab?:Tab)=>void}&Panel){
  const [revision,bump]=useState(0)
  const refresh=()=>bump(n=>n+1)
  const log=useCycle(project,active&&route.section!=='tools',revision,route.file,file=>change({...route,file}))
  // Lock the record being read, including when “기록” opened before the first reply.
  useEffect(()=>{
    if(active&&route.section==='history'&&!route.file&&log.data)log.select(log.data.file)
  },[active,route.section,route.file,log.data?.file])
  const evidence=()=>change({...route,section:'history'})
  const tryIt=()=>change({...route,section:'tools',tool:'placement',item:'river',author:true})
  return <View style={{flex:1}}>
    <View style={{...row,paddingHorizontal:10}}>
      <Link title="‹ 프로젝트 목록" press={()=>back()}/>
      <View style={{flex:1}}><T n={16} b>{projectNames[project]}</T></View>
      {route.from&&<Link title={`‹ ${route.from}`} press={()=>back(route.from)}/>}
    </View>
    <View style={{flexDirection:'row',marginHorizontal:12}}>
      {(Object.keys(sections) as Section[]).map(id=>{
        const on=route.section===id
        return <Pressable key={id} accessibilityRole="tab" accessibilityState={{selected:on}} onPress={()=>change({...route,section:id,author:false})}
          style={{flex:1,alignItems:'center',justifyContent:'center',minHeight:44,borderBottomWidth:2,borderBottomColor:on?accent:rule}}>
          <T b c={on?accent:muted}>{sections[id]}</T>
        </Pressable>
      })}
    </View>
    <View style={pane(route.section==='work')}>
      <ScrollView key={log.selected} contentContainerStyle={sheet}>
        <View style={{...row,justifyContent:'space-between'}}>
          <T n={20} b>과제</T><Link title="새로고침" press={refresh}/>
        </View>
        <Cycle log={log} open={evidence}/>
        <Showcase log={log} tryIt={tryIt} evidence={evidence}/>
        <CyclePicker log={log}/>
      </ScrollView>
    </View>
    <Tools project={project} route={route} change={change} active={active&&route.section==='tools'}/>
    <View style={pane(route.section==='history')}>
      <Readers log={log} refresh={refresh}/>
    </View>
  </View>
}

function Observatory(){
  const [tab,go]=useState<Tab>('홈')
  const [project,choose]=useState<Project>()
  const [routes,setRoutes]=useState<Partial<Record<Project,Route>>>({})
  function update(id:Project,route:Route){
    setRoutes(prev=>({...prev,[id]:route}))
  }
  function enter(id:Project,route:Route={section:'work',file:routes[id]?.file}){
    update(id,route)
    choose(id)
    go('프로젝트')
  }
  function open(id:Project,file:string,target:'work'|'history'|'lab'){
    enter(id,target==='lab'?{section:'tools',tool:'placement',item:'river',author:true,file,from:tab}:{section:target,file,from:tab})
  }
  const browsing=tab==='프로젝트'
  return <View style={{flex:1,backgroundColor:page}}>
    <Paper/>
    <View style={pane(!browsing)}><Briefing activity={tab==='활동'} active={!browsing} open={open}/></View>
    <View style={pane(browsing&&!project)}><Catalog enter={id=>enter(id)}/></View>
    {projects.map(id=>{
      const route=routes[id]
      return route&&<View key={id} style={pane(browsing&&project===id)}>
        <Workspace active={browsing&&project===id} project={id} route={route} change={next=>update(id,next)} back={to=>to?go(to):choose(undefined)}/>
      </View>
    })}
    <View style={{flexDirection:'row',backgroundColor:page}}>
      {tabs.map((s,j)=><Pressable accessibilityRole="tab" aria-selected={s===tab} accessibilityState={{selected:s===tab}} key={s}
        onPress={()=>{if(browsing&&s===tab)choose(undefined);go(s)}}
        style={{alignItems:'center',flex:1,paddingVertical:6,gap:3,borderTopWidth:2,borderColor:s===tab?accent:rule}}>
        <Mark name={marks[j]} color={s===tab?accent:muted}/>
        <T c={s===tab?accent:muted} b n={12}>{s}</T>
      </Pressable>)}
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
