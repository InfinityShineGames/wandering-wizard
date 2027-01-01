import {useReducer,useState} from 'react'
import {Image,Pressable,ScrollView,Text,View} from 'react-native'
import {initial,update,type Piece,type Kind,type Input} from './author'
import {names} from './authorExamples'
import {landscape,observer,rienne,timber} from './stageArt'
import {stagePress} from './stageGeometry'

const mint='#95f3d3',white='#f3faf8',grey='#bdd0d7',gold='#ffda91'
const row={flexDirection:'row' as const,alignItems:'center' as const,gap:6}
const bar={...row,justifyContent:'space-between' as const}
const fill={position:'absolute' as const,left:0,top:0,width:'100%' as const,height:'100%' as const}
const art={bern:observer,rienne,log:timber}
const title=(p:Piece)=>names[p.kind]+' #'+p.id

function Board({pieces,selected,send}:{pieces:Piece[],selected:string|null,send:(input:Input)=>void}){
  const [{width:w,height:h},measure]=useState({width:0,height:0})
  return <Pressable testID="river-stage" accessibilityRole="button" accessibilityLabel="강과 양쪽 땅에 놓거나 선택하기"
    style={{width:'100%',aspectRatio:1.15,overflow:'hidden',borderRadius:14,backgroundColor:'#1f7080'}}
    onLayout={({nativeEvent:{layout}})=>measure({width:layout.width,height:layout.height})}
    onPress={({nativeEvent})=>{
      const hit=stagePress(nativeEvent,w,h,pieces,'author')
      if(hit)send({type:'tap',point:hit[0],id:hit[1]})
    }}>
    <View pointerEvents="none" style={fill}>
      <Image source={landscape} resizeMode="stretch" style={fill}/>
      {pieces.map(p=>{
        const x=p.x*w,y=p.y*h,active=selected===p.id
        const wood=p.kind==='log',width=wood?52:34,height=wood?28:36
        return <View key={p.id} style={{...fill,zIndex:active?2:1}}>
          {active&&<View style={{position:'absolute',left:x-width/2-5,top:y-height/2-5,
            width:width+10,height:height+10,borderRadius:14,borderWidth:2,borderColor:gold,backgroundColor:'#ffdc8b35'}}/>}
          <Image source={art[p.kind]} style={{position:'absolute',left:x-width/2,top:y-height/2,width,height}}/>
          <Text numberOfLines={1} style={{position:'absolute',left:Math.max(2,Math.min(x-33,w-68)),top:y<46?y+24:y-44,
            width:66,lineHeight:18,fontSize:11,fontWeight:'700',textAlign:'center',borderRadius:5,overflow:'hidden',
            backgroundColor:active?gold:'#0a222ddd',color:active?'#472f18':white}}>{title(p)}</Text>
        </View>
      })}
    </View>
  </Pressable>
}

function Button({label,press,kind,on,flat,warn}:{label:string,press:()=>void,kind?:Kind,on?:boolean,flat?:boolean,warn?:boolean}){
  return <Pressable accessibilityRole="button" accessibilityState={{selected:on}} onPress={press}
    style={{...row,justifyContent:'center',minHeight:44,paddingHorizontal:4,flex:flat?undefined:1,
      borderRadius:10,backgroundColor:flat?'transparent':on?mint:warn?'#402d32':'#213b4b'}}>
    {kind&&<Image source={art[kind]} style={{width:kind==='log'?31:25,height:27}}/>}
    <Text style={{fontSize:13,fontWeight:'700',color:flat?mint:on?'#102c2c':warn?'#ffb9ad':white}}>{label}</Text>
  </Pressable>
}

// Keep the draft and selection when the lab is hidden or the previous experiment opens.
export function useAuthorRiver(openTests:()=>void,openPreview:()=>void){
  const [s,dispatch]=useReducer(update,initial)
  const [replacing,setReplacing]=useState(false)
  const selected=s.pieces.find(p=>p.id===s.selected)
  function send(input:Input){
    setReplacing(false)
    dispatch(input)
  }
  const hint=replacing?'이 자리에 놓을 인물을 고르세요.':
    s.moving?s.notice||'옮길 빈 곳을 누르세요.':
    selected?'':s.tool?names[s.tool]+' · 놓을 땅이나 물을 누르세요.':
    s.notice||(s.pieces.length?'놓은 대상을 눌러 수정하거나 새로 놓으세요.':'아래에서 대상을 고른 뒤 땅이나 물을 누르세요.')
  const palette=(['bern','rienne','log'] as const).map(kind=>
    replacing&&kind==='log'?null:
    <Button key={kind} label={names[kind]} kind={kind} on={!replacing&&s.tool===kind}
      press={()=>send(replacing&&kind!=='log'?{type:'replace',kind}:{type:'tool',kind})}/>)
  const cancel=<Button label="취소" press={()=>replacing?setReplacing(false):send({type:'cancel'})}/>
  return <View style={{flex:1,backgroundColor:'#0d1a24'}}>
    <View style={{...bar,paddingHorizontal:10}}>
      <Text style={{fontWeight:'700',color:gold,fontSize:12}}>목표 UI · 예시 데이터</Text>
      <View style={row}>
        <Button flat label="이전 시안" press={openPreview}/>
        <Button flat label="기존 시험 →" press={openTests}/>
      </View>
    </View>
    <ScrollView style={{flex:1}} contentContainerStyle={{paddingHorizontal:12,paddingBottom:12,alignItems:'center'}}>
      <View style={{width:'100%',maxWidth:460,gap:9}}>
        <View style={bar}>
          <Text style={{color:white,fontSize:18,fontWeight:'700'}}>세계를 저작한다</Text>
          <Text style={{color:mint,fontSize:12,fontWeight:'700'}}>001-A1   ·   정지   ·   {s.pieces.length}개</Text>
        </View>
        <Board pieces={s.pieces} selected={s.selected} send={send}/>
        <View accessibilityLiveRegion="polite">
          {hint?<Text style={{fontSize:13,lineHeight:21,color:s.notice&&!replacing?gold:grey}}>{hint}</Text>:
            selected&&<View style={bar}>
              <Text style={{color:gold,fontSize:14,fontWeight:'700'}}>원본 · {title(selected)}</Text>
              <Text style={{color:grey,fontSize:13}}>x {Math.round(selected.x*100)}% · y {Math.round(selected.y*100)}%</Text>
            </View>}
        </View>
        {!s.moving&&<View style={row}>{palette}{replacing&&cancel}</View>}
        {!replacing&&(s.moving||s.tool?<View style={row}>{cancel}</View>:selected&&<View style={row}>
          <Button label="옮기기" press={()=>send({type:'move'})}/>
          {selected.kind!=='log'&&<Button label="인물 교체" press={()=>setReplacing(true)}/>}
          <Button warn label="지우기" press={()=>send({type:'remove'})}/>
        </View>)}
      </View>
    </ScrollView>
    <Text style={{textAlign:'center',lineHeight:29,fontSize:12,color:grey,backgroundColor:'#12232f'}}>엔진 미연결 · 저장 안 됨</Text>
  </View>
}
