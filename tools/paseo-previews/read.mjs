import {readdir,lstat,open} from 'node:fs/promises'
import {constants} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../previews/',import.meta.url))
const font=fileURLToPath(new URL('./node_modules/@fontsource/noto-sans-kr/',import.meta.url))
const valid=name=>/^[^./\\][^/\\]*$/u.test(name)
async function directory(folder){
  let dir=root
  for(const part of folder ? folder.split('/') : []){
    if(!valid(part)||!(await lstat(dir+part)).isDirectory())throw Error('Invalid folder')
    dir+=part+'/'
  }
  return dir
}
async function read(key,dir=root){
  const parts=key.split('/')
  const name=parts.pop()
  if(!valid(name))throw Error('Invalid file')
  if(parts.length){
    if(dir!==root||!parts.every(valid))throw Error('Invalid path')
    dir=await directory(parts.join('/'))
  }
  const fd=await open(dir+name,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK)
  try{
    const s=await fd.stat()
    if(!s.isFile()||s.size>4*1024*1024)throw Error()
    return await fd.readFile()
  }finally{await fd.close()}
}
import {execFileSync} from 'node:child_process'
function screen(mode,landscape){
  if(mode===390)return landscape?{width:844,height:390}:{width:390,height:844}
  try{
    const cmd='Add-Type -AssemblyName System.Windows.Forms; $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; "$($b.Width) $($b.Height)"'
    const [width,height]=execFileSync('/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',['-NoProfile','-NonInteractive','-Command',cmd],{timeout:3500,encoding:'utf8'}).trim().split(/\s+/).map(Number)
    if(width>0&&height>0&&width*height<=17000000)return {width,height}
  }catch{}
  return {width:1280,height:800,fallback:true}
}
let session
async function render(file,mode,landscape,live){
  const {width,height:vh,fallback}=screen(mode,landscape)
  const {chromium}=await import('playwright-core')
  const {default:binary}=await import('@sparticuz/chromium')
  const browser=await chromium.launch({executablePath:await binary.executablePath(),chromiumSandbox:true})
  try{
    const page=await browser.newPage({viewport:{width,height:vh},javaScriptEnabled:live,serviceWorkers:"block",acceptDownloads:false})
    const origin='https://preview.invalid/'
    page.setDefaultTimeout(5000)
    page.on('popup',popup=>popup.close())
    const policy=(live?"script-src 'self' 'unsafe-inline'; connect-src 'self'; ":"")+"form-action 'none'; object-src 'none'; "+"default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; base-uri 'none'"
    const css=(await read('400.css',font)).toString().replaceAll('./files/','/__fonts/')
    await page.route('**/*',async route=>{
      try{
        const url=route.request().url()
        if(!url.startsWith(origin))return route.abort()
        const key=decodeURIComponent(new URL(url).pathname.slice(1))
        if(key===file)return route.fulfill({body:(await read(file)).toString().replace(/^(\s*<!doctype[^>]*>)?/i,'$&<style>'+css+' html{font-family:"Noto Sans KR",sans-serif}</style>'),contentType:'text/html; charset=utf-8',headers:{'Content-Security-Policy':policy}})
        if(key.startsWith('__fonts/')&&key.endsWith('.woff2'))
          return route.fulfill({body:await read(key.slice(8),font+'files/'),contentType:'font/woff2'})
        const type={...(live?{js:'text/javascript',mjs:'text/javascript',json:'application/json'}:{}),css:'text/css',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',svg:'image/svg+xml',webp:'image/webp',gif:'image/gif'}[key.split('.').pop().toLowerCase()]
        if(typeof type==='string')return route.fulfill({body:await read(key),contentType:type})
      }catch{}
      return route.abort()
    })
    await page.goto(origin+file.split('/').map(encodeURIComponent).join('/'),{timeout:8000})
    await page.evaluate(()=>document.fonts.ready)
    if(live){
      session={browser,page,width,height:vh,fallback}
      return frame({action:'frame'})
    }
    const full=await page.evaluate(()=>document.documentElement.scrollHeight)
    const height=Math.min(10000,full)
    const data=await page.screenshot({type:'jpeg',quality:90,animations:'disabled',clip:{x:0,y:0,width,height},fullPage:true})
    if(data.length>2800000)return {error:'이미지가 너무 커요. 시안을 나눠 주세요.'}
    return {image:data.toString('base64'),height,width,fallback,viewportHeight:vh,cut:full>height}
  }finally{if(!session)await browser.close()}
}
async function main({file,width,folder='',landscape=false,action,document}){
  if(!(await lstat(root.slice(0,-1))).isDirectory())throw Error()
  const entries=await readdir(await directory(folder),{withFileTypes:true})
  const names=predicate=>entries.filter(e=>valid(e.name)&&predicate(e))
    .map(e=>e.name).sort((a,b)=>a.localeCompare(b,'ko',{numeric:true}))
  const files=names(e=>e.isFile()&&/\.(html?|md|markdown)$/i.test(e.name))
  if(!file)return {folders:names(e=>e.isDirectory()),files}
  if(!files.includes(file))return {error:'파일을 찾을 수 없어요. 목록을 갱신해 주세요.'}
  if(folder)file=folder+'/'+file
  if(document&&/\.html?$/i.test(file)){
    const html=(await read(file)).toString('utf8')
    // Multi-file pages need the existing local resource server.
    if(/<(?:link|img|script)\b[^>]*?\s(?:src|href)\s*=\s*["']?(?!data:|#)[^"'\s>]/i.test(html))
      return {legacy:true}
    return {html}
  }
  if(/\.html?$/i.test(file))return render(file,width,landscape,action==='start')
  const md=await read(file)
  return md.length>512000?{error:'Markdown은 500KB까지 열 수 있어요.'}:{md:md.toString()}
}
async function frame({action,x,y,text}){
  const {page,width,height,fallback}=session
  if(action==='tap')await page.mouse.click(x*width,y*height)
  if(action==='type')await page.keyboard.insertText(text)
  if(action==='enter')await page.keyboard.press('Enter')
  if(action==='backspace')await page.keyboard.press('Backspace')
  if(action==='up'||action==='down')await page.mouse.wheel(0,height*(action==='up'?-.7:.7))
  if(action!=='frame')await page.waitForTimeout(100)
  const data=await page.screenshot({type:'jpeg',quality:82})
  if(data.length>2800000)throw Error('Frame too large')
  return {width,height,fallback,image:data.toString('base64')}
}
if(process.send){
  let idle
  async function stop(){
    clearTimeout(idle)
    await session?.browser.close().catch(()=>{})
    process.exit()
  }
  process.once('disconnect',stop)
  process.on('message',async ({request,input})=>{
    clearTimeout(idle)
    idle=setTimeout(stop,120000)
    try{
      const result=await (input.action==='start'?main(input):frame(input))
      process.send({request,result})
    }catch{
      process.send({request,result:{error:'실행 실패. 새로고침해 주세요.'}})
    }
  })
}else console.log(JSON.stringify(await main(JSON.parse(process.argv[2]))))
