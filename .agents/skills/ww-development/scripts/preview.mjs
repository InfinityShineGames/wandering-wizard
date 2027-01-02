import {mkdtempSync,copyFileSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {checkRoutes} from './check.mjs'

const require=createRequire(new URL('../../../../tools/paseo-previews/package.json',import.meta.url))
const {chromium}=require('playwright-core')
const {default:binary}=await import(pathToFileURL(require.resolve('@sparticuz/chromium')))
const [html,scenario]=process.argv.slice(2)
const {screens,exercise}=await import(pathToFileURL(resolve(scenario)))
const dir=mkdtempSync(join(tmpdir(),'ww-offline-'))
let browser
try{
  const file=join(dir,'index.html')
  copyFileSync(html,file)
  const url=pathToFileURL(file).href
  browser=await chromium.launch({executablePath:process.env.CHROMIUM||await binary.executablePath()})
  for(const width of [320,390,850]){
    const page=await browser.newPage({offline:true,hasTouch:true,viewport:{width,height:width===320?640:844}})
    page.setDefaultTimeout(2500)
    const errors=[],edges=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(r.url()!==url&&!/^(data|blob):/.test(r.url()))errors.push(r.url())})
    await page.goto(url)
    let previous
    async function visit(id){
      assert(Object.hasOwn(screens,id),'미등록 '+id)
      if(!previous)assert.equal(id,Object.keys(screens)[0],'진입 화면')
      await page.locator(screens[id]).first().waitFor({state:'visible'})
      const faults=await page.evaluate(async()=>{
        await document.fonts.ready
        const issues=[]
        if(!/[가-힣]/.test(document.body.innerText))issues.push('한글 없음')
        if(![...document.fonts].some(f=>f.status==='loaded')||[...document.fonts].some(f=>f.status==='error'))issues.push('글꼴 오류')
        if(document.documentElement.scrollWidth>innerWidth+1)issues.push('가로 넘침')
        for(const image of document.images)try{await image.decode()}catch{issues.push('그림 오류')}
        return issues
      })
      assert.deepEqual(faults,[],id+' '+faults)
      if(previous)edges.push([previous,id])
      previous=id
    }
    await exercise(page,visit)
    assert.deepEqual(errors,[])
    assert.deepEqual(checkRoutes(Object.keys(screens),edges),[])
    console.log(width+'px',Object.keys(screens).length+'개 화면',edges.length+'회 이동')
    await page.close()
  }
}finally{
  await browser?.close()
  rmSync(dir,{recursive:true,force:true})
}
