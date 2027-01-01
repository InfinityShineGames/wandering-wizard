import {useState} from 'react'
import {Image, Pressable, Text, View} from 'react-native'
import {landscape, leaf, observer, timber} from './stageArt'
import {stagePress, type Point, type Piece, type Tap} from './stageGeometry'

export type {Point, Piece}
type Props = {
  pieces:Piece[], flag:Point|null, first:Point|null, selected:string|null,
  forecast:{x:number,from:number,to:number}|null, origin:Point|null,
  onTap:(...tap:Tap)=>void
}
const abs = {position:'absolute' as const}
const fill = {...abs,top:0,left:0,width:'100%' as const,height:'100%' as const}
const gold = '#ffdb82', mint = '#a2ffde', white = '#f2ffff'
const clamp = (n:number,min:number,max:number) => Math.min(max,Math.max(n,min))

export function Stage({pieces,flag,first,selected,forecast,origin,onTap}:Props) {
  const [{width:w,height:h},setSize] = useState({width:330,height:300})
  const log = pieces.find(p=>p.kind==='log' && p.id===selected) ?? pieces.find(p=>p.kind==='log')
  function label(x:number,y:number,text:string,color:string,bg:string,width=48) {
    return <Text numberOfLines={1} style={{...abs,left:clamp(x-width/2,2,w-width-2),top:clamp(y-10,2,h-22),
      width,fontSize:11,fontWeight:'700',lineHeight:20,textAlign:'center',color,backgroundColor:bg,
      borderRadius:5,overflow:'hidden'}}>{text}</Text>
  }
  function marker(p:Point,initial:boolean) {
    const right = p.x>.5
    const x = clamp(p.x*w,5,w-5), y = clamp(p.y*h,2,h-2)
    const color = initial ? white : gold
    const pole = initial ? 21 : 32
    const base = y < pole ? y : y-pole
    return <>
      <View style={{...abs,left:0,top:y-1,width:w,height:2,flexDirection:'row',justifyContent:'space-between'}}>
        {Array.from({length:Math.floor(w/10)},(_,i)=>
          <View key={i} style={{height:initial ? 1 : 2,width:initial ? 3 : 6,backgroundColor:color}}/>)}
      </View>
      <View style={{...abs,left:x-2,top:base-1,height:pole+2,width:5,
        borderWidth:1,borderColor:'#473528',backgroundColor:color}}/>
      <View style={{...abs,left:x,top:y<pole ? y+pole-15 : base,
        borderTopWidth:7,borderBottomWidth:7,borderLeftWidth:initial?15:21,
        borderColor:'transparent',borderLeftColor:color,transform:right?[{scaleX:-1},{translateX:initial?15:21}]:[]}}/>
      {label(right?w-28:28,y+(y<pole?-12:11),initial?'처음':'내 표시',color,initial?'#273b46':'#463320')}
    </>
  }
  return <Pressable testID="river-stage" disabled={!!origin} accessibilityRole={origin?'image':'button'}
    accessibilityLabel={origin?'통나무 도착 예시. 흐린 통나무는 출발 위치입니다.':'강 장면에서 원하는 지점 누르기'}
    style={{width:'100%',aspectRatio:1.1,overflow:'hidden',borderRadius:14,backgroundColor:'#1f7080'}}
    onLayout={({nativeEvent:{layout}})=>setSize({width:layout.width,height:layout.height})}
    onPress={({nativeEvent:e})=>{
      const tap = stagePress(e,w,h,pieces)
      if(tap) onTap(...tap)
    }}>
    <View pointerEvents="none" style={fill}>
      <Image source={landscape} resizeMode="stretch" style={fill}/>
      <Image source={observer} style={{...abs,left:w*.096-18,top:h*.46-20,width:36,height:38}}/>
      {label(w-36,18,'하류 ↓',white,'#082f3de8',54)}
      {forecast && <>
        <View style={{...abs,left:forecast.x*w-32,top:forecast.from*h,width:64,height:(forecast.to-forecast.from)*h,
          backgroundColor:'#94ffd94a',borderRadius:9,borderStyle:'dashed',borderWidth:2,borderColor:mint}}/>
        {label(forecast.x*w-59,(forecast.from+forecast.to)*h/2,'예상',mint,'#073b3c',42)}
      </>}
      {origin && <Image source={timber} style={{...abs,left:origin.x*w-30,top:origin.y*h-16,width:60,height:32,opacity:.44}}/>}
      {first && flag && (first.x!==flag.x || first.y!==flag.y) && marker(first,true)}
      {flag && marker(flag,false)}
      {pieces.map(p=>{
        const wood = p.kind==='log'
        const x = p.x*w,y = p.y*h
        const width = wood?60:20, height = wood?32:20
        return <View key={p.id} style={{...abs,left:x-width/2,top:y-height/2,width,height}}>
          {selected===p.id && <View style={{...abs,left:-4,top:-4,width:width+8,height:height+8,
            borderColor:white,borderWidth:2,borderRadius:14,backgroundColor:'#ffffff1c'}}/>}
          <Image source={wood?timber:leaf} style={fill}/>
        </View>
      })}
      {origin && log && label(log.x*w+58,log.y*h,'도착','#153135',white,42)}
    </View>
  </Pressable>
}
