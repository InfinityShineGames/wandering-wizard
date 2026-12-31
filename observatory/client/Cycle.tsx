import {useEffect,useState,useRef} from 'react'
import {View,Text,Pressable} from 'react-native'
import {useRpc} from '@getpaseo/plugin/client'
import {cycle,type Project} from '../shared/cycle'
import {requirements} from '../shared/requirements.mjs'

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

function RequirementList({data}:{data:Log}){
  const [expanded,toggle]=useState('')
  const {items,warnings}=requirements(data.entries)
  if(!items.length&&!warnings.length)return null
  return <>
    <Label n={17} b>요구별 대조</Label>
    {warnings.map((msg,i)=><Label key={i} c={amber}>기록 오류 · {msg}</Label>)}
    {items.map(({id,title,status,plan,report,audit,errors})=>{
      const show=expanded===id
      const color=status==='통과'?mint:['오류','위반','불일치'].includes(status)?'#ffaba6':amber
      return <View key={id} style={{backgroundColor:'#112732',borderRadius:10,paddingHorizontal:12}}>
        <Pressable accessibilityRole="button" accessibilityState={{expanded:show}}
          style={{gap:4,paddingVertical:12}} onPress={()=>toggle(show?'':id)}>
          <View style={row}>
            <Label b c={mint}>{id}</Label>
            <View style={{flex:1}}><Label b c={color}>{status}</Label></View>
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
              <Label c={mint} b>{i?'기획 감사':'자기보고'}{entry&&` · ${entry.version} · ${entry.verdict}`}</Label>
              {entry?entry.lines.map((line,j)=><Label key={j}>{line}</Label>):
                <Label c={muted}>{i&&report?`${report.version} 감사 대기`:'아직 유효한 기록이 없습니다.'}</Label>}
            </View>)}
        </View>}
      </View>
    })}
    <Label n={17} b>7단계 이력</Label>
  </>
}

export function useCycle(project:Project,active:boolean,refresh:number){
  const call=useRpc(cycle),fn=useRef(call)
  fn.current=call
  const [files,choose]=useState<Partial<Record<Project,string>>>({})
  const file=files[project]
  const [result,save]=useState<(Response & {requested?:string})|null>(null)
  useEffect(()=>{
    if(!active)return
    let live=true,busy=false
    async function read(){
      if(busy)return
      busy=true
      try{
        const next:Response=JSON.parse(await fn.current({project,file}))
        if(next.project!==project || (next.log&&next.log.file!==(file??next.cycles[0]?.file)))throw Error()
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
  const error=current?.error||(current&&!data?'아직 과제 기록이 없습니다.':'')
  const selected=file??list[0]?.file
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

export function Cycle({log,detail,open,play}:{
  log:ReturnType<typeof useCycle>,detail:boolean,open:()=>void,play?:()=>void
}){
  const [expanded,toggle]=useState<number|null>(null)
  const {project,data,error}=log
  if(!data)return <Label c={muted}>{error||'과제 기록 확인 중…'}</Label>
  const engine=project==='engine',steps=engine?gameSteps:workSteps
  const last=data.entries[data.entries.length-1]
  return <View style={{padding:15,gap:10,borderRadius:16,backgroundColor:'#143437'}}>
    <View style={row}><View style={{flex:1}}><Label c={mint} b n={12}>{engine?'FIRST WORLD':projectNames[project]}   /   개발 기록</Label></View>
      <Label n={12} c={muted}>{new Date(data.modified).toLocaleTimeString()}</Label></View>
    <Label b n={21}>{data.title}</Label>
    {!!error&&<Label c={amber}>{error}</Label>}
    <Label c={mint} b>{steps[last.step-1]} · {last.state}</Label>
    <Label b n={16}>{last.title}</Label>
    <Label>{last.lines[0]}</Label>
    {play&&<Pressable accessibilityRole="button" onPress={play} style={{padding:13,borderRadius:10,backgroundColor:mint}}>
      <Label b c="#0b2b2a">직접 해보기   →</Label></Pressable>}
    {!detail?<Pressable accessibilityRole="button" onPress={open} style={{paddingVertical:10}}>
      <Label b c={mint}>개발 7단계와 근거 보기   →</Label></Pressable>:<>
      <Label n={12} c={muted}>PC 과제 기록 · 12초마다 갱신 · 눌러서 이력 열기</Label>
      <RequirementList data={data}/>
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
    </>}
  </View>
}
