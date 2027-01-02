import {z} from 'zod'
import {useEffect,useRef,useState} from 'react'
import {Image,Pressable,ScrollView,Text,TextInput,View} from 'react-native'
import {useRpc,type PluginClientContext} from '@getpaseo/plugin/client'
import {previewLinks} from './client/links'
import {HtmlFrame,Markdown,SidebarRow} from '@getpaseo/plugin/client/ui'
import {preview,live,catalog,linkStatus,mentions} from './shared/rpc'
type Width=390|1280
type Result={html?:string,legacy?:boolean,id?:string,viewportHeight?:number,fallback?:boolean,folders?:string[],files?:string[],md?:string,image?:string,height:number,width:number,error?:string,cut?:boolean}
function Gallery({target}:{target:string}){
  const [reader,readDirect]=useState(true)
  const parts=target.split('/')
  const initialFile=parts.pop()||''
  const run=useRpc(live)
  const [play,toggle]=useState(false)
  const [wide,rotate]=useState(false)
  const [zoom,scale]=useState(0)
  const [panel,measure]=useState(0)
  const [auto,animate]=useState(false)
  const [text,edit]=useState('')
  const activeId=useRef('')
  const queue=useRef(Promise.resolve())
  const call=useRpc(preview)
  const [path,navigate]=useState<string[]>(parts)
  const folder=path.join("/")
  const [file,select]=useState(initialFile)
  const [width,size]=useState<Width>(390)
  const [revision,bump]=useState(0)
  const [result,set]=useState<Partial<Result>>({})
  const [busy,loading]=useState(true)
  const html=/\.html?$/i.test(file)
  const interactive=play&&html
  const shown=zoom===0?panel:zoom===1?Math.min(result.width||panel,panel*2):result.width||panel
  function send(event:any){
    const id=activeId.current
    queue.current=queue.current.then(async()=>{
      if(!id||activeId.current!==id)return
      try{
        const next=JSON.parse(await run({...event,id}))
        if(activeId.current===id){
          set(next)
          if(next.error)animate(false)
        }
      }catch{if(activeId.current===id){animate(false);set({error:'연결 실패. 새로고침해 주세요.'})}}
    })
    return queue.current
  }
  useEffect(()=>{
    if(!auto||!interactive||!result.id)return
    let stopped=false
    let timer:ReturnType<typeof setTimeout>
    async function tick(){
      await send({action:'frame'})
      if(!stopped)timer=setTimeout(tick,450)
    }
    void tick()
    return ()=>{stopped=true;clearTimeout(timer)}
  },[auto,interactive,result.id])
  useEffect(()=>{
    let active=true
    loading(true)
    set({})
    animate(false)
    edit('')
    scale(0)
    const input={folder,file,width,landscape:wide,document:reader&&html&&!interactive}
    function close(id:string){void run({action:'close',id}).catch(()=>{})}
    const request=interactive?run({...input,action:'start'}):call(input)
    request.then(raw=>{
      const next=JSON.parse(raw)
      if(!active){if(next.id)close(next.id);return}
      if(next.legacy){readDirect(false);return}
      activeId.current=next.id||''
      set(next)
    })
      .catch(()=>{if(active)set({error:'시안을 열지 못했어요. PC 연결과 파일 크기를 확인해 주세요.'})})
      .finally(()=>{if(active)loading(false)})
    return ()=>{
      active=false
      if(activeId.current)close(activeId.current)
      activeId.current=''
    }
  },[folder,file,width,revision,interactive,wide,reader])
  function button(label:string,press:()=>void,on=false){
    return <Pressable disabled={busy} onPress={press} style={{padding:10,borderRadius:9,backgroundColor:on?'#12685c':'#263448'}}>
      <Text style={{color:'#f2f6fa',fontSize:13}}>{label}</Text></Pressable>
  }
  if(reader&&html&&!interactive){
    if(result.html!==undefined)return <View style={{flex:1}}>
      {!initialFile&&button('‹ 목록',()=>select(''))}
      <HtmlFrame html={result.html} fill scrollEnabled/>
    </View>
    return <View style={{padding:12,gap:8}}>
      <Text style={{color:'#8595aa'}}>{result.error||'여는 중…'}</Text>
      {result.error&&button('다시 열기',()=>bump(n=>n+1))}
      {button('목록',()=>select(''))}
    </View>
  }
  return <View style={{flex:1}} onLayout={e=>measure(e.nativeEvent.layout.width)}>
    <View style={{padding:14,gap:10,backgroundColor:'#121d2b'}}>
      <Text numberOfLines={2} style={{fontSize:19,fontWeight:'700',color:'white'}}>{file||'시안 보관함'}</Text>
      {!file&&<Text selectable style={{color:'#a0b4c9'}}>~/wandering-wizard/previews{folder && "/"+folder}</Text>}
      <View style={{flexDirection:'row',gap:6,flexWrap:'wrap'}}>
        {!file&&path.length>0&&button('‹ 상위 폴더',()=>navigate(path.slice(0,-1)))}
        {!file&&path.length>1&&button('처음으로',()=>navigate([]))}
        {!!file&&button('‹ 목록',()=>{toggle(false);select('')})}
        {/\.html?$/i.test(file)&&<>{button('모바일',()=>size(390),width===390)}{button('PC',()=>size(1280),width===1280)}
          {width===390&&button(wide?'세로로':'가로로',()=>rotate(!wide))}
          {button(interactive?'실행 종료':'▶ 실행',()=>toggle(!play),interactive)}</>}
        {button(busy?'여는 중…':'새로고침',()=>bump(n=>n+1))}
      </View>
      {result.image&&<View style={{gap:6}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:6,flexWrap:'wrap'}}>
          <Text style={{color:'#bcd1de'}}>{result.width}×{result.viewportHeight||result.height}{result.fallback?' (기본값)':''}</Text>
          {button('맞춤',()=>scale(0),zoom===0)}
          {button('2배',()=>scale(1),zoom===1)}
          {button('원본',()=>scale(2),zoom===2)}
        </View>
        {interactive&&<>
          <View style={{flexDirection:'row',gap:5,flexWrap:'wrap'}}>
            {button('↑',()=>send({action:'up'}))}
            {button('↓',()=>send({action:'down'}))}
            {button(auto?'연속 끄기':'연속 보기',()=>animate(!auto),auto)}
            {button('한 컷',()=>send({action:'frame'}))}
          </View>
          <View style={{flexDirection:'row',gap:5}}>
            <TextInput value={text} onChangeText={edit} maxLength={4096} placeholder="입력칸 터치 후 작성" placeholderTextColor="#a0b4c9" style={{flex:1,color:'white',padding:6,backgroundColor:'#24354a'}}/>
            {button('입력',()=>{send({action:'type',text});edit('')})}
            {button('⌫',()=>send({action:'backspace'}))}
            {button('↵',()=>send({action:'enter'}))}
          </View>
        </>}
      </View>}
    </View>
    <ScrollView key={folder+'/'+file+width+revision} contentContainerStyle={{padding:result.image?0:14,gap:10}}>
      {result.folders?.map(name=><Pressable key={name} accessibilityRole="button" onPress={()=>navigate([...path,name])}
        style={{padding:16,borderRadius:12,backgroundColor:'#233449',flexDirection:'row',alignItems:'center',gap:10}}>
        <Text style={{color:'#ffcf83'}}>폴더</Text>
        <Text style={{flex:1,color:'white',fontSize:16}}>{name}</Text>
        <Text style={{color:'#a0b4c9',fontSize:20}}>›</Text>
      </Pressable>)}
      {result.files?.map(name=><View key={name} style={{flexDirection:'row',alignItems:'center',gap:6}}>
        <Pressable onPress={()=>{readDirect(true);select(name)}} style={{flex:1,padding:16,gap:5,borderRadius:12,backgroundColor:'#1b293b'}}>
        <Text style={{color:'#76dbc1',fontSize:12,fontWeight:'700'}}>{/\.html?$/i.test(name)?'HTML':'MARKDOWN'}</Text>
        <Text style={{color:'white',fontSize:16}}>{name}</Text>
        </Pressable>
        {/\.html?$/i.test(name)&&button('PC 보기',()=>{readDirect(false);size(1280);select(name)})}
      </View>)}
      {result.files?.length===0&&!result.folders?.length&&<Markdown>폴더에 HTML 또는 Markdown 파일을 저장해 주세요.</Markdown>}
      {result.error&&<Markdown>{result.error}</Markdown>}
      {result.md!==undefined&&<Markdown>{result.md||'빈 문서입니다.'}</Markdown>}
      {result.image&&shown>0&&<ScrollView horizontal nestedScrollEnabled>
        <Pressable disabled={!interactive} style={{width:shown,height:shown*result.height!/result.width!}}
          onPress={e=>{
            const {locationX,locationY}=e.nativeEvent
            send({action:'tap',x:locationX/shown,y:locationY*result.width!/(shown*result.height!)})
          }}>
          <Image pointerEvents="none" source={{uri:'data:image/jpeg;base64,'+result.image}} resizeMode="contain" style={{width:'100%',height:'100%'}}/>
        </Pressable>
      </ScrollView>}
      {result.cut&&<Markdown>위에서 10,000px까지만 표시합니다.</Markdown>}
    </ScrollView>
  </View>
}
function Destination({target,choices}:{target?:string,choices?:string}){
  const [chosen,choose]=useState(target||'')
  if(!chosen&&choices){
    const paths:string[]=JSON.parse(choices)
    return <ScrollView contentContainerStyle={{padding:16,gap:10}}>
      <Text style={{color:'#91acbd',fontSize:16}}>같은 이름의 시안이 있어요. 경로를 선택하세요.</Text>
      {paths.map(path=><Pressable key={path} onPress={()=>choose(path)} style={{padding:16,backgroundColor:'#1b293b',borderRadius:12}}>
        <Text style={{color:'#76dbc1'}}>{path}</Text>
      </Pressable>)}
    </ScrollView>
  }
  return <Gallery target={chosen}/>
}
export default function setup(client:PluginClientContext){
  client.addWorkspacePanel({id:'gallery',title:'시안 보관함',icon:'MonitorPlay',context:'workspace',
    params:z.object({target:z.string().max(4096).optional(),choices:z.string().optional()}),
    Component:({params,revision})=><Destination key={JSON.stringify([params,revision])} {...params}/>
  })
  client.addScreen({id:'preview',title:'시안 보관소',Component:({params})=><Destination key={JSON.stringify(params)} {...params}/>})
  client.addSidebarHeaderItem({id:'preview',title:'시안 보관소',Component:({currentScreen,openScreen})=>(
    <SidebarRow icon="FolderOpen" label="시안 보관소" active={currentScreen?.screenId==='preview'}
      onPress={()=>openScreen({screenId:'preview'})}/>
  )})
  client.addCommandCenterItem({id:'open-gallery',title:'시안 보관함 열기',icon:'MonitorPlay',context:'workspace',onSelect({openPanel}){openPanel('gallery')}})
  client.addTimelineTransformer({
    id:'preview-links',query:{itemType:'assistant_message'},
    transform({item,phase}){
      if(phase!=='complete'||!previewLinks(item.text).length)return
      return {items:[{type:'plugin',kind:'linked-preview',version:1,data:{text:item.text}}]}
    }
  })
  client.addTimelineRenderer({
    kind:'linked-preview',version:1,schema:z.object({text:z.string()}),
    Component:({item,workspaceId,openScreen,theme})=>{
      const text=item.data.text
      const parts=[]
      let offset=0
      for(const link of previewLinks(text)){
        const before=text.slice(offset,link.start)
        if(before.trim())parts.push(<Markdown key={offset+'m'} workspace={workspaceId}>{before}</Markdown>)
        parts.push(<Text key={link.start} accessibilityRole="link"
          style={{color:theme.colors.accent,textDecorationLine:'underline',fontSize:16,paddingVertical:4}}
          onPress={()=>{
            const params={target:link.target}
            if(openScreen)openScreen({screenId:'preview',params})
            else if(workspaceId)client.workspaceLayout(workspaceId).open({panelId:'gallery',params})
          }}>{link.label}</Text>)
        offset=link.end
      }
      if(text.slice(offset).trim())parts.push(<Markdown key="end" workspace={workspaceId}>{text.slice(offset)}</Markdown>)
      return <View>{parts}</View>
    }
  })
  const seen=new Set<string>()
  function trace(stage:string){
    if(seen.has(stage))return
    seen.add(stage)
    setTimeout(()=>void client.rpc(linkStatus,{count:0,groups:0,stage}).catch(()=>{}),0)
  }
  let header:ReturnType<PluginClientContext['addHeaderButton']>|undefined
  let recent:string[]=[]
  const recentListeners=new Set<()=>void>()
  client.addScreen({id:'recent',title:'이 대화의 시안',Component:({openScreen})=>{
    const [rows,show]=useState(recent)
    useEffect(()=>{
      trace('recent-screen')
      const refresh=()=>show(recent)
      recentListeners.add(refresh)
      refresh()
      return ()=>{recentListeners.delete(refresh)}
    },[])
    return <ScrollView contentContainerStyle={{padding:16,gap:10}}>
      <Text style={{color:'#80b2bb'}}>최근 답변에서 언급한 시안</Text>
      {rows.map(path=><Pressable key={path} accessibilityRole="button" style={{backgroundColor:'#1b293b',borderRadius:12,padding:14,gap:5}}
        onPress={()=>openScreen({screenId:'preview',params:{target:path}})}>
        <Text style={{color:'#90f2da',fontSize:16}}>{path.split('/').pop()}</Text>
        <Text style={{color:'#afbed1'}}>{path.split('/').slice(0,-1).join(' › ')}</Text>
      </Pressable>)}
      <Pressable onPress={()=>openScreen({screenId:'preview'})}><Text style={{padding:12,color:'#52bca4'}}>시안 보관함 전체 보기 ›</Text></Pressable>
    </ScrollView>
  }})
  client.addCommandCenterItem({id:'recent-previews',title:'이 대화의 시안',icon:'MonitorPlay',context:'workspace',onSelect:({openScreen})=>openScreen({screenId:'recent'})})
  const stopMentions=client.subscribe(mentions,{},({workspace,files})=>{
    recent=files
    for(const refresh of recentListeners)refresh()
    const items=files.map((path,index)=>{
      const name=path.split('/').pop()!
      const title=files.filter(p=>p.split('/').pop()===name).length>1?path.split('/').slice(-2).join(' / '):name
      return {kind:'item' as const,id:'file-'+index,title,behavior:{kind:'action' as const,onPress(){
        trace('opened')
        client.workspaceLayout(workspace).open({panelId:'gallery',params:{target:path}})
      }}}
    })
    const behavior={kind:'menu' as const,items:[...items,{kind:'item' as const,id:'all',title:'시안 보관함 전체 보기',behavior:{kind:'action' as const,onPress(){
      client.workspaceLayout(workspace).open({panelId:'gallery'})
    }}}]}
    if(header)header.update({behavior})
    else header=client.addHeaderButton({id:'conversation-previews',workspaceId:workspace,button:{
      title:'이 대화의 시안',icon:()=>{
        useEffect(()=>trace('header-visible'),[])
        return <Text style={{fontSize:12,fontWeight:'700',color:'#42bfa4'}}>시안</Text>
      },behavior
    }})
    trace('header-ready-'+files.length)
  })
  let cleanups:Array<()=>void>=[]
  const unsubscribe=client.subscribe(catalog,{},files=>{
    for(const remove of cleanups)remove()
    cleanups=[]
    const paths=new Map<string,string[]>()
    for(const file of files){
      const parts=file.split('/')
      for(let i=0;i<parts.length;i++){
        const alias=parts.slice(i).join('/')
        paths.set(alias,[...(paths.get(alias)||[]),file])
      }
    }
    // Prefer the longest literal when two filenames share a prefix.
    const names=[...paths.keys()].sort((a,b)=>b.length-a.length)
    for(let i=0;i<names.length;i+=24){
      const source=names.slice(i,i+24).map(name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')
      try{cleanups.push(client.addMarkdownMatcher({
        id:'preview-link-'+i,pattern:new RegExp(source),
        onPress(ctx){
          const matches=paths.get(ctx.match.text)
          if(!matches)return
          const params:Record<string,string>=matches.length===1?{target:matches[0]}:{choices:JSON.stringify(matches)}
          if(ctx.context==='global')ctx.openScreen({screenId:'preview',params})
          else ctx.workspaceLayout.open({panelId:'gallery',params})
        }
      }))}catch{ /* Skip unsupported patterns without dropping other groups. */ }
    }
    void client.rpc(linkStatus,{count:files.length,groups:cleanups.length}).catch(()=>{})
  })
  return ()=>{stopMentions();header?.remove();unsubscribe();for(const remove of cleanups)remove()}
}
