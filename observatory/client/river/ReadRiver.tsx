import {useAuthorRiver} from './AuthorRiver'
import {useReducer,useState} from 'react'
import {Pressable,ScrollView,Text,View} from 'react-native'
import {Stage,type Point} from './Stage'
import {initial,update} from './controls'
import {examples,arrivalExample,comparison,origin} from './examples'

const mint='#8bebd0',white='#edf7f6',grey='#b2cbd4',gold='#ffd38c'
const row={flexDirection:'row' as const,alignItems:'center' as const,gap:7}
const card={backgroundColor:'#162c3a',padding:13,borderRadius:14,gap:6}
function Line({children,c=white,size=14,b=false}:{children:any,c?:string,size?:number,b?:boolean}){
  return <Text style={{color:c,fontWeight:b?'700':'400',fontSize:size,lineHeight:size+7}}>{children}</Text>
}
function Key({label,press,on,primary=false,flat=false}:{
  label:string,press:()=>void,on?:boolean,primary?:boolean,flat?:boolean
}){
  return <Pressable accessibilityRole="button" accessibilityState={{selected:on}} onPress={press}
    style={{minHeight:44,justifyContent:'center',alignItems:'center',borderRadius:11,
      flex:flat?undefined:1,paddingHorizontal:5,paddingVertical:6,
      backgroundColor:primary?mint:flat?'transparent':on?'#205448':'#223948'}}>
    <Text style={{textAlign:'center',fontWeight:'700',fontSize:14,lineHeight:20,
      color:primary?'#0c302c':flat||on?mint:white}}>{label}</Text>
  </Pressable>
}
function position(p:Point){
  return (p.x<.5?'왼쪽 ':'오른쪽 ')+Math.round(p.y*100)+'%'
}

// Keep the selection when returning from the other Observatory tabs.
export function useReadRiver(openTests:()=>void){
  const [s,send]=useReducer(update,initial)
  const [settings,expand]=useState(false)
  const [preview,setPreview]=useState(false)
  const author=useAuthorRiver(openTests,()=>setPreview(true))
  const openAuthor=()=>setPreview(false)
  if(!preview)return {screen:author,openAuthor}
  const example=examples[s.key]
  const editing=s.scene==='edit'
  const result=s.scene==='arrival'||s.scene==='weaker'?arrivalExample(s.scene,s.key):null
  const forecast=example.forecast
  const log=s.selected==='log'
  const label=log?'통나무':s.selected==='edge'?'물가 잎':s.selected==='center'?'가운데 잎':'물살'
  const evidence=log?'통나무의 위치만 한 번 봤어. 아직 속도는 몰라.':example.observed
  const buttons=(keys:(keyof typeof examples)[])=>keys.map(key=>
    <Key key={key} label={examples[key].label} on={s.key===key}
      press={()=>send({type:'example',key})}/>)
  const back=<Key label="← 관찰로 돌아가기" press={()=>send({type:'scene',scene:'watch'})}/>
  const screen=<View style={{flex:1,backgroundColor:'#0d1a24'}}>
    <View style={{...row,justifyContent:'space-between',paddingHorizontal:9,flexWrap:'wrap'}}>
      <Line b c={gold} size={13}>목표 UI · 예시 데이터</Line>
      <Key flat label="← 세계 저작" press={openAuthor}/>
      <Key flat label="기존 시험 →" press={openTests}/>
    </View>
    <ScrollView key={editing?'edit':result?'result':'watch'} style={{flex:1}}
      contentContainerStyle={{alignItems:'center',paddingHorizontal:14,paddingBottom:28}}>
      <View style={{width:'100%',maxWidth:480,gap:10}}>
        <View style={{gap:3}}>
          <Line b size={13} c={mint}>001-A1   /   강을 읽는다</Line>
          <Line b size={21}>{editing?'빈 강에 물체 놓기':result?'4초 뒤, 통나무가 닿은 곳':'4초 뒤, 어디서 기다릴까?'}</Line>
          <Line c={grey} size={13}>{editing?'물체를 고른 뒤 물 위를 눌러 놓으세요.':result?
            result.label+'  ·  도착 예시  /  하류로 '+result.distance:
            '강둑을 눌러 표시하세요. 물과 통나무도 짚어 보세요.'}</Line>
        </View>
        <Stage pieces={editing?s.pieces:result?.pieces??example.pieces}
          flag={editing?null:s.flag} first={editing?null:s.first}
          selected={result?null:s.selected} forecast={!editing&&s.forecast?forecast:null}
          origin={result?origin:null} onTap={(point,id,area)=>send({type:'tap',point,id,area})}/>
        {!editing&&s.flag&&s.first&&<View style={{...row,justifyContent:'space-between',flexWrap:'wrap'}}>
          <Line c={grey} size={13}>처음 · {position(s.first)}</Line>
          <Line c={gold} b size={13}>내 표시 · {position(s.flag)}</Line>
          {!result&&<Key flat label="지우기" press={()=>send({type:'clear'})}/>}
        </View>}
        {editing?<><View style={row}>
          <Key label="나뭇잎 놓기" on={s.tool==='leaf'} press={()=>send({type:'tool',kind:'leaf'})}/>
          <Key label="통나무 놓기" on={s.tool==='log'} press={()=>send({type:'tool',kind:'log'})}/>
        </View>
        <View style={card}>
          <Line b>배치 미리보기 · {s.pieces.length}개</Line>
          <Line c={grey}>{s.tool?'물을 눌러 놓으세요.':'놓은 물체를 누르면 하나씩 지울 수 있어요.'}</Line>
          {s.selected&&<Key label="선택한 물체 지우기" press={()=>send({type:'remove'})}/>}
        </View>
        <View style={row}>{back}<Key label="4초 흘려보기" press={()=>send({type:'advance'})}/></View></>
        :result?<><View style={row}>
          <Key label="원본" on={s.scene==='arrival'} press={()=>send({type:'scene',scene:'arrival'})}/>
          <Key label="물살 변경 예시" on={s.scene==='weaker'} press={()=>send({type:'scene',scene:'weaker'})}/>
        </View>
        <View style={card}>
          <Line b c={mint}>예상 당시 · {example.label}</Line>
          <Line>{example.range??'예상할 단서가 부족해요.'}</Line>
          <Line c={grey}>{comparison}</Line>
          <Line c={gold} size={13}>고정된 예시예요. 내 표시와의 거리는 아직 계산하지 않아요.</Line>
        </View>
        <View style={row}>{back}</View></>
        :<>
          <View style={card}>
            <View style={{...row,justifyContent:'space-between',flexWrap:'wrap'}}>
              <Line b c={mint}>베른의 시점  /  {example.label}</Line>
              <Line c={grey} size={13}>{s.selected?label+' 선택':'관찰 끝 · 정지'}</Line>
            </View>
            {!s.selected?<Line>두 잎을 지켜본 지 2초. 통나무가 막 나타났어요.</Line>:<>
              <Line c={grey}>본 것  ·  {evidence}</Line>
              <Line b>짐작  ·  {log?example.log:example.water}</Line>
            </>}
            {s.evidence&&<Line c={grey}>근거  ·  {example.evidence}</Line>}
            {s.forecast&&<Line c={mint}>4초 뒤  ·  {example.range??'근거 부족으로 예상 보류'}</Line>}
          </View>
          <View style={row}>
            <Key label={s.evidence?'근거 닫기':'근거 보기'} on={s.evidence} press={()=>send({type:'evidence'})}/>
            <Key label={s.forecast?'예상 닫기':'예상 범위'} on={s.forecast} press={()=>send({type:'forecast'})}/>
            <Key label={settings?'설정 닫기':'경험·단서'} on={settings} press={()=>expand(!settings)}/>
          </View>
          {settings&&<View style={card}>
            <Line c={grey} size={13}>베른이 겪은 일 · 같은 강을 본 세 예시</Line>
            <View style={row}>{buttons(['newcomer','stream','both'])}</View>
            <Line c={grey} size={13}>중앙 잎의 단서 · 물길과 통나무 경험 유지</Line>
            <View style={row}>{buttons(['edgeOnly','after'])}</View>
            <Key flat label="원본으로 복귀" press={()=>{send({type:'example',key:'both'});expand(false)}}/>
          </View>}
          <View style={row}>
            <Key label="4초 흘려보기" press={()=>send({type:'advance'})}/>
            <Key primary label="도착 예시 보기" press={()=>send({type:'scene',scene:'arrival'})}/>
          </View>
          <Key flat label="빈 강 열기" press={()=>send({type:'scene',scene:'edit'})}/>
        </>}
      </View>
    </ScrollView>
    <View accessibilityLiveRegion="polite" style={{minHeight:34,alignItems:'center',justifyContent:'center',
      paddingHorizontal:8,backgroundColor:s.notice?'#342d27':'#12232f'}}>
      <Line c={s.notice?gold:grey} size={13} b={!!s.notice}>{s.notice||'엔진 미연결 · 저장 안 됨'}</Line>
    </View>
  </View>
  return {screen,openAuthor}
}
