import {Image,Pressable,Text,View,useWindowDimensions} from 'react-native'
import type {useCycle} from './Cycle'
import {landscape,observer} from './river/stageArt'
import {showcase} from '../shared/showcase.mjs'

const ink='#192b3c',blue='#214abe'
const body={fontSize:15,lineHeight:23,color:'#52606d',fontWeight:'600' as const}
const bold={fontWeight:'800' as const}
const label={...bold,fontSize:12,lineHeight:20,color:'white',backgroundColor:'#10161b',textAlign:'center' as const,
  width:62,borderRadius:4,overflow:'hidden' as const,position:'absolute' as const,bottom:46}
const button={minHeight:48,borderRadius:10,borderWidth:1,alignItems:'center' as const,justifyContent:'center' as const}

// 관측소 004의 편집 예시 좌표. 이동 경로나 실행 중인 세계의 위치는 표시하지 않는다.
function Placement(){
  return <View accessible accessibilityRole="image" accessibilityLabel="베른 1번은 강둑에 두고, 2번만 점선 자리에서 오른쪽 아래 물 위로 옮긴 배치 예시"
    style={{width:'100%',aspectRatio:1.55,borderRadius:12,overflow:'hidden',backgroundColor:'#145461'}}>
    <Image source={landscape} resizeMode="cover" style={{width:'100%',height:'100%'}}/>
    <View style={{position:'absolute',left:'54%',top:'49%',marginLeft:-15,marginTop:-15,width:30,height:30,alignItems:'center',
      borderWidth:2,borderStyle:'dashed',borderColor:'white',borderRadius:15,backgroundColor:'#10161b55'}}>
      <Text allowFontScaling={false} style={{...label,bottom:32,fontWeight:'600'}}>#2 이전</Text>
    </View>
    {([{left:'13%',top:'38%'},{left:'68%',top:'78%'}] as const).map((place,i)=>
      <View key={place.left} style={{position:'absolute',...place,marginLeft:-22,marginTop:-22,width:44,height:44,
        alignItems:'center',justifyContent:'center',borderRadius:11,...(i?{borderColor:'white',borderWidth:2}:{})}}>
        <Text allowFontScaling={false} style={{...label,...(i?{left:-2,backgroundColor:blue,borderWidth:1,borderColor:'white'}:{})}}>베른 #{i+1}</Text>
        <Image source={observer} style={{width:40,height:40,...(i?{borderWidth:2,borderColor:blue,borderRadius:9}:{})}}/>
      </View>)}
  </View>
}

export function Showcase({log,tryIt,evidence}:{log:ReturnType<typeof useCycle>,tryIt:()=>void,evidence:()=>void}){
  const compact=useWindowDimensions().width<360
  if(log.project!=='engine'||log.error||!log.data||!/^\d{3}\.md$/.test(log.data.file))return null
  const story=showcase(log.data.entries)
  if(!story)return null
  return <View style={{gap:compact?7:12,width:'100%',maxWidth:520,alignSelf:'center'}}>
    <Text style={{...bold,color:'#405f97',fontSize:13,lineHeight:20}}>{story.target}   /   조작 예시</Text>
    <Text accessibilityRole="header" style={{...bold,fontFamily:'serif',color:ink,fontSize:compact?22:25,lineHeight:compact?30:34,letterSpacing:-1}}>{story.title}</Text>
    <Text style={body}>{story.change}</Text>
    {story.picture&&<Placement/>}
    <Text style={{...bold,color:'#894405',fontSize:13,lineHeight:20}}>{story.limit}</Text>
    <View style={{flexDirection:'row',gap:10}}>
      <Pressable accessibilityRole="button" onPress={tryIt} style={{...button,flex:1.35,borderColor:'#6382aa',backgroundColor:'#c9e2ff'}}>
        <Text style={{...body,...bold,color:'#203f67'}}>직접 해보기</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={evidence} style={{...button,flex:1,borderColor:'#798497',backgroundColor:'#edeae0'}}>
        <Text style={{...body,...bold,color:ink}}>근거 보기</Text>
      </Pressable>
    </View>
    <Text style={{...body,...bold,color:ink}}>{story.hint}</Text>
    <Text accessibilityRole="header" style={{...bold,color:ink,fontFamily:'serif',fontSize:17,lineHeight:26,marginTop:8}}>어디까지 확인했나요?</Text>
    <Text style={body}>{story.evidence}</Text>
  </View>
}
