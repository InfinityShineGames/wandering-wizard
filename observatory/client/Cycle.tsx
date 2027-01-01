import {useEffect,useState,useRef,type ReactNode} from 'react'
import {View,Text,Pressable,ScrollView,TextInput} from 'react-native'
import {useRpc} from '@getpaseo/plugin/client'
import {cycle,type Project} from '../shared/cycle'
import {requirements} from '../shared/requirements.mjs'
import {iteration} from '../shared/iteration.mjs'

type Item=ReturnType<typeof requirements>['items'][number]
type Entry={step:number,state:string,title:string,lines:string[]}
type Log={file:string,title:string,modified:number,entries:Entry[]}
type Response={project:Project,cycles:{file:string,title:string}[],log:Log|null,error?:string}
export const projectNames={engine:'WW 엔진',observatory:'관측소',method:'개발 방법론'} satisfies Record<Project,string>
const gameSteps=['장면과 일반화','변경 전 비교','설계 · 구현 · 중간 검증','직접 플레이','동결','독립 평가','관측과 다음 결정']
const workSteps=['요청과 기획','변경 전 비교','설계 · 구현 · 중간 검증','직접 확인','동결','독립 평가','관측과 다음 결정']
const mint='#7de4c6',muted='#b1c4d4',white='#f4f7fa',amber='#ffd197'
function Label({children,c=white,n=14,b=false}:any){
  return <Text selectable style={{color:c,fontSize:n,lineHeight:n+7,fontWeight:b?'700':'400'}}>{children}</Text>
}
const row={flexDirection:'row' as const,alignItems:'center' as const,gap:8}

export function useCycle(project:Project,active:boolean,refresh:number){
  const call=useRpc(cycle),fn=useRef(call)
  fn.current=call
  const [files,choose]=useState<Partial<Record<Project,string>>>({})
  const file=files[project]
  const selection=(list:Response['cycles'])=>file??list.find(item=>/^\d{3}\.md$/.test(item.file))?.file
  const [result,save]=useState<(Response & {requested?:string})|null>(null)
  useEffect(()=>{
    if(!active)return
    let live=true,busy=false
    async function read(){
      if(busy)return
      busy=true
      try{
        const next:Response=JSON.parse(await fn.current({project,file}))
        if(next.project!==project || (next.log&&next.log.file!==selection(next.cycles)))throw Error()
        if(live)save({...next,requested:file})
      }catch{
        if(live)save(old=>{
          const same=old?.project===project
          return {project,requested:file,cycles:same?old.cycles:[],
            log:same&&old.requested===file?old.log:null,error:'과제 조회 실패 · 표시된 기록은 최신이 아닐 수 있어요.'}
        })
      }
      finally{busy=false}
    }
    void read()
    const timer=setInterval(read,12000)
    return ()=>{live=false;clearInterval(timer)}
  },[project,file,active,refresh])
  const list=result?.project===project?result.cycles:[]
  const current=result?.project===project&&result.requested===file?result:null
  const data=current?.log
  const selected=selection(list)
  const error=current?.error||(current&&!data?
    (list.length&&!selected?'보관한 기록을 선택해 주세요.':'아직 과제 기록이 없습니다.'):'')
  function select(next:string){choose(prev=>({...prev,[project]:next}))}
  return {project,list,selected,select,data,error}
}

export function CyclePicker({log}:{log:ReturnType<typeof useCycle>}){
  const {list,selected,select}=log
  if(!list.length||(list.length===1&&list[0].file===selected))return null
  return <View style={{gap:6}}>
    <Label c={muted} n={13} b>과제 선택</Label>
    {list.map(({file,title})=>{
      const on=file===selected
      return <Pressable key={file} accessibilityRole="button" accessibilityState={{selected:on}} onPress={()=>select(file)}
        style={{...row,minHeight:44,borderRadius:10,paddingHorizontal:12,paddingVertical:9,backgroundColor:on?'#18483f':'#23364a'}}>
        <View style={{flex:1}}><Label b c={on?mint:white}>{title}</Label></View>
        {on&&<Label c={mint} b>✓</Label>}
      </Pressable>
    })}
  </View>
}

export function Cycle({log,open}:{log:ReturnType<typeof useCycle>,open:()=>void}){
  const {project,data,error}=log
  if(!data)return <Label c={muted}>{error||'과제 기록 확인 중…'}</Label>
  const engine=project==='engine',steps=engine?gameSteps:workSteps
  const last=data.entries[data.entries.length-1]
  return <View style={{padding:15,gap:10,borderRadius:16,backgroundColor:'#143437'}}>
    <View style={row}><View style={{flex:1}}><Label c={mint} b n={12}>{projectNames[project]}   /   개발 기록</Label></View>
      <Label n={12} c={muted}>{new Date(data.modified).toLocaleTimeString()}</Label></View>
    <Label b n={21}>{data.title}</Label>
    {!!error&&<Label c={amber}>{error}</Label>}
    <Label c={mint} b>{steps[last.step-1]} · {last.state}</Label>
    <Label b n={16}>{last.title}</Label>
    <Label>{last.lines[0]}</Label>
    <Pressable accessibilityRole="button" onPress={open} style={{paddingVertical:10}}>
      <Label b c={mint}>개발 7단계와 근거 보기   →</Label></Pressable>
  </View>
}

function History({project,data}:{project:Project,data:Log}){
  const [expanded,toggle]=useState<number|null>(null)
  const engine=project==='engine',steps=engine?gameSteps:workSteps
  const last=data.entries[data.entries.length-1]
  return <>
    <Label b n={16}>{data.title}</Label>
    <Label n={12} c={muted}>PC 과제 기록 · 12초마다 갱신 · 눌러서 이력 열기</Label>
    {steps.map((name,i)=>{
      const group=data.entries.filter(e=>e.step===i+1).reverse(),current=group[0]
      const show=(expanded??last.step)===i+1
      return <View key={name} style={{backgroundColor:'#112732',borderRadius:10,paddingHorizontal:10}}>
        <Pressable accessibilityRole="button" accessibilityState={{expanded:show}} onPress={()=>toggle(show?0:i+1)}
          style={{...row,minHeight:48}}>
          <Label c={mint} b>0{i+1}</Label><View style={{flex:1}}><Label b>{name}</Label></View>
          <Label c={current?amber:muted} n={12}>{current?.state??'기록 없음'} {show?'−':'＋'}</Label>
        </Pressable>
        {show&&!current&&<Label c={muted}>아직 관측 기록이 없습니다.</Label>}
        {show&&group.map((e,j)=><View key={j} style={{gap:7,paddingBottom:14}}>
          <Label c={muted} n={12}>{e.state}</Label>
          <Label c={mint} b>{e.title}</Label>
          {e.lines.map((s,k)=><Label key={k}>{s}</Label>)}
        </View>)}
      </View>
    })}
    <Label n={12} c={muted}>mage/docs/ww-cycles/{engine?'':project+'/'}{data.file} · 최신 기록부터 표시</Label>
  </>
}

function Requirement({item}:{item:Item}){
  const {id,title,status,plan,report,audit,errors}=item
  const [show,toggle]=useState(false)
  const color=status==='통과'?mint:['오류','위반','불일치'].includes(status)?'#ffaba6':amber
  return <View style={{backgroundColor:show?'#15353a':'#192c3c',borderRadius:11,paddingHorizontal:12}}>
    <Pressable accessibilityRole="button" accessibilityState={{expanded:show}}
      accessibilityLabel={`${id} ${title} · ${status} · 근거 ${show?'닫기':'열기'}`}
      style={{gap:2,paddingVertical:9}} onPress={()=>toggle(!show)}>
      <View style={row}>
        <View style={{flex:1}}><Label b c={mint}>{id}</Label></View>
        {report&&<Label c={muted} n={13}>{report.version}</Label>}
        <Label b c={color}>{status}</Label>
        <Label c={muted}>{show?'−':'＋'}</Label>
      </View>
      <Label b>{title}</Label>
    </Pressable>
    {show&&<View style={{gap:7,paddingBottom:14}}>
      {errors.map((msg,i)=><Label key={i} c={color}>{msg}</Label>)}
      <Label c={mint} b>기획 원문</Label>
      {plan.lines.map((line,i)=><Label key={i}>{line}</Label>)}
      {[report,audit].map((entry,i)=>
        <View key={i} style={{borderTopWidth:1,borderTopColor:'#36515b',paddingTop:8,gap:6}}>
          <View style={{...row,flexWrap:'wrap',justifyContent:'space-between'}}>
            <Label c={mint} b>{i?'기획 감사':'자기보고'}{entry&&` · ${entry.version} · ${entry.verdict}`}</Label>
            <Label c={muted} n={13}>{id} 근거</Label>
          </View>
          {entry?entry.lines.map((line,j)=><Label key={j}>{line}</Label>):
            <Label c={muted}>{i&&report?`${report.version} 감사 대기`:'아직 유효한 기록이 없습니다.'}</Label>}
        </View>)}
    </View>}
  </View>
}

type Mode='current'|'all'|'history'
export function Development({log,refresh,busy,children}:{
  log:ReturnType<typeof useCycle>,refresh:()=>void,busy:boolean,children:ReactNode
}){
  const {project,data,error,list,selected}=log
  const [picking,pick]=useState(false)
  const [choice,change]=useState<Mode>()
  const [query,search]=useState('')
  const entries=data?.entries??[]
  const {items,warnings}=requirements(entries)
  const scope=iteration(entries,items)
  const last=entries[entries.length-1]
  const modes:Partial<Record<Mode,string>>={
    current:scope?'이번 작업':undefined,all:`전체 ${items.length}`,history:'7단계 이력',
  }
  const mode=choice&&modes[choice]?choice:scope?'current':items.length?'all':'history'
  // Keep open evidence across reports, but start at the top for a different work scope.
  const viewKey=mode==='current'&&scope
    ?JSON.stringify([scope.title,scope.current.map(item=>item.id),scope.related.map(item=>item.id)])
    :mode
  const q=query.trim().toLowerCase()
  const results=items.filter(item=>item.id.toLowerCase().includes(q)||item.title.toLowerCase().includes(q))
  const canPick=list.length>1||list.some(item=>item.file!==selected)
  const title=data?.title??list.find(item=>item.file===selected)?.title??'과제 선택'
  const showPicker=picking&&canPick
  return <View style={{flex:1,paddingHorizontal:12,paddingTop:5,gap:6}}>
    <View style={row}>
      <Pressable accessibilityRole="button" accessibilityLabel={`과제 선택 · ${title}`}
        accessibilityState={{expanded:showPicker,disabled:!canPick}} disabled={!canPick}
        onPress={()=>pick(!picking)}
        style={{...row,flex:1,minHeight:44,paddingHorizontal:10,borderRadius:10,backgroundColor:'#192c3c'}}>
        <Text numberOfLines={1} style={{flex:1,fontSize:14,fontWeight:'700',color:white}}>{title}</Text>
        {canPick&&<Label c={mint}>{showPicker?'▴':'▾'}</Label>}
      </Pressable>
      <Pressable accessibilityRole="button" onPress={refresh} style={{minHeight:44,justifyContent:'center',paddingHorizontal:5}}>
        <Label b c={mint} n={13}>{busy?'조회 중':'새로고침'}</Label>
      </Pressable>
    </View>
    {!!error&&<Label c={amber}>{error}</Label>}
    {!!error&&!!data&&<Label c={muted} n={12}>{data.file} · 기록 수정 {new Date(data.modified).toLocaleString()}</Label>}
    {showPicker&&<ScrollView contentContainerStyle={{paddingBottom:24}}>
      <CyclePicker log={{...log,select:file=>{pick(false);if(file!==selected)log.select(file)}}}/>
    </ScrollView>}
    {!showPicker&&!data&&!error&&<Label c={muted}>과제 기록 확인 중…</Label>}
    {!!data&&<View style={{flex:1,display:showPicker?'none':'flex',gap:6}}>
      <View style={row}>
        {(Object.keys(modes) as Mode[]).map(id=>modes[id]&&
          <Pressable key={id} accessibilityRole="tab" accessibilityState={{selected:mode===id}}
            style={{flex:1,alignItems:'center',justifyContent:'center',minHeight:44,
              borderBottomWidth:2,borderBottomColor:mode===id?mint:'#263849'}}
            onPress={()=>change(id)}>
            <Label b c={mode===id?mint:muted}>{modes[id]}</Label>
          </Pressable>)}
      </View>
      <ScrollView key={viewKey} contentContainerStyle={{paddingTop:4,gap:8,paddingBottom:36}} keyboardShouldPersistTaps="handled">
        {[...warnings,...(scope?.warnings??[])].map((msg,i)=><Label key={i} c={amber}>기록 오류 · {msg}</Label>)}
        {mode==='current'&&scope&&<>
          <Label n={17} b>{scope.title}</Label>
          <View style={row}>
            <View style={{flex:1}}><Label c={mint} b>이번 요구 {scope.current.length}</Label></View>
            <Label c={muted} n={13}>눌러서 근거 보기</Label>
          </View>
          {scope.current.map(item=><Requirement key={item.id} item={item}/>)}
          {!!scope.related.length&&<>
            <View style={{...row,paddingTop:6}}>
              <View style={{flex:1}}><Label b>관련 목표 {scope.related.length}</Label></View>
              <Label c={muted} n={13}>별도 판정</Label>
            </View>
            {scope.related.map(item=><Requirement key={item.id} item={item}/>)}
          </>}
        </>}
        {mode==='all'&&!!items.length&&<View style={row}>
          <TextInput value={query} onChangeText={search} placeholder="요구 번호 또는 제목"
            accessibilityLabel="요구 번호 또는 제목 검색" placeholderTextColor={muted}
            style={{flex:1,backgroundColor:'#23364a',borderRadius:10,paddingHorizontal:12,minHeight:44,color:white,fontSize:16}}/>
          {!!query&&<Pressable accessibilityRole="button" style={{minHeight:44,minWidth:44,justifyContent:'center'}}
            onPress={()=>search('')}><Label c={mint} b>지우기</Label></Pressable>}
        </View>}
        {(mode==='history'||(!scope&&!q))&&<>
          <Label c={mint} b>최근 기록 · {last.state}</Label>
          <Label b n={16}>{last.title}</Label>
          <Text selectable numberOfLines={mode==='history'?undefined:2}
            style={{fontSize:14,lineHeight:21,color:muted}}>{last.lines[0]}</Text>
        </>}
        {mode==='all'&&<>
          {!items.length&&<Label c={muted}>등록된 요구가 없습니다.</Label>}
          {!!q&&<Label c={muted}>{results.length?`검색 결과 ${results.length}개`:'검색 결과가 없어요.'}</Label>}
          {results.map(item=><Requirement key={item.id} item={item}/>)}
        </>}
        {mode==='history'&&<History data={data} project={project}/>}
        <Label n={12} c={muted}>기록 수정 · {new Date(data.modified).toLocaleString()}</Label>
        {(mode!=='all'||!q)&&children}
      </ScrollView>
    </View>}
  </View>
}
