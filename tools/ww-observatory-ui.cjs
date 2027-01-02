// Render the plugin panel on RN Web, replacing only the Paseo host and the RPC transport.
// Run with NODE_PATH pointing at the test dependencies described in the 007 plan.
const {resolve,join,dirname}=require('node:path')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const esbuild=require('esbuild')
const root=resolve(process.argv[2]||'observatory')
const source=`
  import React from 'react'
  import {createRoot} from 'react-dom/client'
  import setup from './index.client.tsx'
  let panel
  setup({addScreen(){},addSidebarHeaderItem(){},addWorkspacePanel(p){panel=p},addCommandCenterItem(){}})
  createRoot(document.getElementById('root')).render(React.createElement(panel.Component))
`
const host={
  name:'test-host',
  setup(build){
    build.onResolve({filter:/^@getpaseo\/plugin(\/client(\/ui)?)?$/},()=>({path:'paseo',namespace:'test'}))
    build.onLoad({filter:/.*/,namespace:'test'},()=>({contents:`
      export const defineRpc=spec=>spec
      export const useRpc=spec=>input=>window.request(spec.name,spec.input.parse(input))
      export const SidebarRow=()=>null
    `}))
  }
}
async function run(){
  const {readProject}=await import(pathToFileURL(join(root,'server/cycle.mjs')))
  const build=await esbuild.build({
    stdin:{contents:source,resolveDir:root},nodePaths:require('node:module').globalPaths,
    alias:{'react-native':'react-native-web'},plugins:[host],jsx:'automatic',
    bundle:true,write:false,define:{'process.env.NODE_ENV':'"production"','__DEV__':'false'}
  })
  const fontDir=dirname(require.resolve('@fontsource/noto-sans-kr/600.css'))
  const fonts=[400,600,700,800].map(n=>readFileSync(join(fontDir,n+'.css'),'utf8')
    .replace(/url\(([^)]+)\)/g,(_,file)=>'url(data:font/woff2;base64,'+readFileSync(join(fontDir,file)).toString('base64')+')')).join('\n')
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try{
    await Promise.all([320,390].map(async width=>{
      const height=width===320?640:844
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,offline:true})
      page.setDefaultTimeout(3500)
      const errors=[],calls=[]
      let first=true,added=false
      await page.exposeFunction('addCycle',()=>{added=true})
      page.on('pageerror',e=>errors.push(e.message))
      page.on('request',req=>{if(!req.url().startsWith('data:'))errors.push(req.url())})
      await page.exposeFunction('request',async(name,input)=>{
        calls.push(name)
        assert.equal(name,'observatory.cycle')
        if(width===320)await new Promise(done=>setTimeout(done,250))
        if(width===390&&first&&input.project==='method'){
          first=false
          throw Error('의도한 첫 조회 실패')
        }
        const result=readProject(input.project,input.file,process.env.CYCLES)
        // A new current task must not replace a reader already open on the previous file.
        if(added&&input.project==='observatory'){
          const entry={title:'새 과제',state:'요청',step:1,lines:['새 기록']}
          const next={file:'999.md',title:'999 · 새 과제'}
          result.cycles.unshift(next)
          if(!input.file||input.file===next.file)result.log={...next,entries:[entry],modified:Date.now()}
        }
        return JSON.stringify(result)
      })
      await page.setContent('<style>'+fonts+'html,body,#root{margin:0;height:100%;display:flex;flex-direction:column}div,span,input,[role=heading]{font-family:"Noto Sans KR",sans-serif!important}</style><div id="root"></div>')
      await page.addScriptTag({content:build.outputFiles[0].text})
      try{
        await exercise(page,width,height)
        assert(calls.length>0&&calls.every(name=>name==='observatory.cycle'))
        assert.deepEqual(errors,[])
        console.log(width,'OK',calls.length,'과제 요청')
      }catch(e){
        console.error(width,errors,(await page.locator('body').innerText()).slice(0,500))
        throw e
      }
    }))
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
async function exercise(page,width,height){
  const text=label=>page.getByText(label,{exact:true}).filter({visible:true}).first()
  const tap=async label=>text(label).tap()
  const nav=label=>page.getByRole('tab',{name:label,exact:true})
  const capture=async name=>{
    await page.evaluate(()=>document.fonts.ready)
    for(const label of ['홈','프로젝트','활동']){
      const bounds=await nav(label).boundingBox()
      assert(bounds&&bounds.y>=height-90&&bounds.y+bounds.height<=height+1,label+' 하단 이탈')
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+width+'.png')})
  }
  await nav('프로젝트').waitFor()
  await capture('loading')
  const byId=id=>page.getByTestId(id).filter({visible:true})
  if(width===390)await byId('retry-method').tap()
  await byId('brief-method').waitFor()
  await text('첫 방문 · 브리핑').waitFor()
  await capture('home')
  await tap('확인 완료')
  await capture('brief')
  await page.getByText(/다시 보기/).filter({visible:true}).first().tap()
  await nav('프로젝트').tap()
  await tap('관측소')
  await text('007 · 관측소 전체 구조').waitFor()
  if(width===320)await nav('기록').tap()
  else await tap('개발 7단계와 근거 보기   →')
  await tap('공통 이동과 프로젝트별 도구')
  await text('기획 원문').waitFor()
  await page.evaluate(()=>window.addCycle())
  await nav('활동').tap()
  await byId('activity-observatory').getByText(/999 · 새 과제/).waitFor()
  await nav('프로젝트').tap()
  await page.waitForTimeout(450)
  await text('007 · 관측소 전체 구조').waitFor()
  await text('기획 원문').waitFor()
  await tap('공통 이동과 프로젝트별 도구')
  await nav('홈').tap()
  await byId('brief-observatory').getByText(/999 · 새 과제/).waitFor()
  await tap('직접 해보기')
  await text('세계를 저작한다').waitFor()
  await capture('river')
  await tap('베른')
  const stage=byId('river-stage')
  await stage.scrollIntoViewIfNeeded()
  const box=await stage.boundingBox()
  await page.touchscreen.tap(box.x+box.width*.3,box.y+box.height*.5)
  await text('베른 #1').waitFor()
  await tap('‹ 배치 실험실')
  await tap('강 배치 추가')
  await tap('강 배치 2')
  await stage.waitFor()
  assert.equal(await text('베른 #1').count(),0)
  await tap('‹ 배치 실험실')
  await tap('강 배치')
  await text('베른 #1').waitFor()
  await tap('이전 시안')
  await nav('활동').tap()
  await nav('프로젝트').tap()
  await text('← 세계 저작').waitFor()
  await tap('‹ 홈')
  await tap('직접 해보기')
  await text('이전 시안').waitFor()
  await tap('‹ 홈')
  await text('지난 방문 이후').waitFor()
  await tap('근거 보기')
  await text('UI3').waitFor()
  await tap('UI3')
  await text('기획 원문').waitFor()
  await nav('활동').tap()
  await byId('activity-method').waitFor()
  if(width===320){
    await page.waitForTimeout(90)
    assert(await byId('activity-method').isVisible(),'재조회 중 활동 사라짐')
  }
  await capture('activity')
  await tap('개발 방법론')
  await byId('activity-method').tap()
  await text('7단계 이력').waitFor()
  await capture('method')
  await tap('‹ 활동')
  await byId('activity-method').waitFor()
  assert.equal(await byId('activity-observatory').count(),0)
  await nav('홈').tap()
  await nav('프로젝트').tap()
  await nav('프로젝트').tap()
  await tap('관측소')
  await text('개발 7단계와 근거 보기   →').waitFor()
  await nav('기록').tap()
  await tap('공통 이동과 프로젝트별 도구')
  await text('기획 원문').waitFor()
  const search=page.getByLabel('요구 번호 또는 제목 검색').filter({visible:true})
  await search.fill('P1')
  await capture('record')
  await tap('‹ 프로젝트 목록')
  await capture('projects')
  await page.getByLabel('프로젝트 검색').fill('방법론')
  await tap('개발 방법론')
  await nav('도구').tap()
  await text('등록된 도구가 없어요.').waitFor()
  await tap('‹ 프로젝트 목록')
  assert.equal(await page.getByLabel('프로젝트 검색').inputValue(),'방법론')
  await tap('지우기')
  await tap('관측소')
  await nav('기록').tap()
  await text('기획 원문').waitFor()
  assert.equal(await search.inputValue(),'P1')
  await nav('홈').tap()
  await tap('근거 보기')
  await text('기획 원문').waitFor()
  await nav('작업').tap()
  await page.getByText(/001 .*첫 판 보관/).filter({visible:true}).first().tap()
  await text('직접 해보기').waitFor({state:'hidden'})
  await nav('기록').tap()
  await page.getByRole('button',{name:/과제 선택 · .*첫 판 보관/}).waitFor()
  await nav('작업').tap()
  assert.equal(await text('직접 해보기').count(),0)
  await nav('홈').tap()
  await text('지난 방문 이후').waitFor()
}
