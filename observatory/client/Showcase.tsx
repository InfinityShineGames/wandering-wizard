import {Image,Pressable,Text,View} from 'react-native'
import type {useCycle} from './Cycle'
import {landscape,observer} from './river/stageArt'
import {showcase} from '../shared/showcase.mjs'

const mint='#8bebd0',white='#f3faf8'
const body={fontSize:14,lineHeight:21,color:white}
const bold={fontWeight:'700' as const}
const button={flex:1,minHeight:46,borderRadius:10,alignItems:'center' as const,justifyContent:'center' as const}

export function Showcase({log,tryIt,evidence}:{log:ReturnType<typeof useCycle>,tryIt:()=>void,evidence:()=>void}){
  if(log.project!=='engine'||log.error||!log.data||!/^\d{3}\.md$/.test(log.data.file))return null
  const story=showcase(log.data.entries)
  if(!story)return null
  return <View style={{padding:13,gap:8,borderRadius:15,backgroundColor:'#162c3a'}}>
    <Text style={{...bold,color:'#ffd38c',fontSize:13}}>{story.target}   /   조작 예시</Text>
    <Text accessibilityRole="header" style={{...bold,color:white,fontSize:19,lineHeight:27}}>{story.title}</Text>
    {story.picture&&<View style={{height:68,borderRadius:10,overflow:'hidden',backgroundColor:'#145461'}}>
      <Image source={landscape} resizeMode="cover" style={{width:'100%',height:'100%'}}/>
      {(['12%','53%'] as const).map((left,i)=><View key={left} style={{position:'absolute',top:5,left,marginLeft:-27,alignItems:'center'}}>
        <Text style={{...bold,color:white,fontSize:11,lineHeight:18,width:54,textAlign:'center',backgroundColor:'#0a222d',borderRadius:5}}>베른 #{i+1}</Text>
        <Image source={observer} style={{width:34,height:36}}/>
      </View>)}
    </View>}
    <Text style={body}>{story.change}</Text>
    <Text style={{...body,color:'#bdd0d7'}}>{story.evidence}</Text>
    <Text style={{...body,...bold}}>{story.hint}</Text>
    <Text style={{...bold,color:'#ffd38c',fontSize:13}}>{story.limit}</Text>
    <View style={{flexDirection:'row',gap:8}}>
      <Pressable accessibilityRole="button" onPress={tryIt} style={{...button,backgroundColor:mint}}>
        <Text style={{...body,...bold,color:'#0b2b2a'}}>직접 해보기</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={evidence} style={{...button,backgroundColor:'#254554'}}>
        <Text style={{...body,...bold}}>근거 보기</Text>
      </Pressable>
    </View>
  </View>
}
