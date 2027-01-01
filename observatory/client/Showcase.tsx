import {Image,Pressable,Text,View} from 'react-native'
import type {useCycle} from './Cycle'
import {landscape,observer} from './river/stageArt'
import {requirements} from '../shared/requirements.mjs'

// Temporary home copy for the UI review. No pieces are added to the user's draft.
const example={
  title:'베른이 둘이면, 누구를 옮길까?',
  change:'전에는 강둑에 사람을 놓을 수 없었어요. 이제 물과 땅에 같은 인물을 한 명씩 놓고 따로 옮길 수 있어요.',
  evidence:'같은 이름도 배치 번호로 구별해요. 36가지 배치에서 한 명을 옮기고 지워도 나머지 둘은 그대로였어요.',
  hint:'베른을 두 번 골라 놓고 한 명만 옮겨 보세요.',
  limit:'배치 시안 · 엔진 미연결 · 저장 안 됨',
}

const mint='#8bebd0',white='#f3faf8'
const body={fontSize:14,lineHeight:21,color:white}
const bold={fontWeight:'700' as const}
const button={flex:1,minHeight:46,borderRadius:10,alignItems:'center' as const,justifyContent:'center' as const}

export function Showcase({log,tryIt,evidence}:{log:ReturnType<typeof useCycle>,tryIt:()=>void,evidence:()=>void}){
  if(log.project!=='engine'||log.error||log.data?.file!=='001.md')return null
  const {entries}=log.data
  const scope=entries.filter(e=>e.state==='작업 범위').pop()
  if(scope?.lines[0]!=='이번 요구 — UI3 UI4')return null
  const {items}=requirements(entries)
  if(!['UI3','UI4'].every(id=>items.some(item=>item.id===id&&item.status==='통과'&&item.audit?.version==='v1')))return null
  return <View style={{padding:13,gap:8,borderRadius:15,backgroundColor:'#162c3a'}}>
    <Text style={{...bold,color:'#ffd38c',fontSize:13}}>001-A1   /   목표 UI · 예시 데이터</Text>
    <Text accessibilityRole="header" style={{...bold,color:white,fontSize:19,lineHeight:27}}>{example.title}</Text>
    <View style={{height:68,borderRadius:10,overflow:'hidden',backgroundColor:'#145461'}}>
      <Image source={landscape} resizeMode="cover" style={{width:'100%',height:'100%'}}/>
      {(['12%','53%'] as const).map((left,i)=><View key={left} style={{position:'absolute',top:5,left,marginLeft:-27,alignItems:'center'}}>
        <Text style={{...bold,color:white,fontSize:11,lineHeight:18,width:54,textAlign:'center',backgroundColor:'#0a222d',borderRadius:5}}>베른 #{i+1}</Text>
        <Image source={observer} style={{width:34,height:36}}/>
      </View>)}
    </View>
    <Text style={body}>{example.change}</Text>
    <Text style={{...body,color:'#bdd0d7'}}>{example.evidence}</Text>
    <Text style={{...body,...bold}}>{example.hint}</Text>
    <Text style={{...bold,color:'#ffd38c',fontSize:13}}>{example.limit}</Text>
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
