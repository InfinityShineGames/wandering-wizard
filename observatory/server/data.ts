import type {Data} from "../shared/types.ts"
import {readFileSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {homedir} from 'node:os'
import {join} from 'node:path'

const root=join(homedir(),'wandering-wizard')
const git=(...args:string[])=>execFileSync('git',args,{cwd:root,encoding:'utf8',timeout:4000}).trim()
const read=(path:string)=>readFileSync(join(root,'mage',path),'utf8')
type Yard={picks?:number,strange?:number,lived?:number,say?:string[]}
type Day={at:string,when:string,yards?:Record<string,Yard>}
type Law={id:number,law?:string,at:string,where?:string[]}
export function readWorld():Data{
  const head=git('rev-parse','--short','HEAD')
  const dirty=!!git('status','--porcelain','--','mage/engine')
  const changes=git('log','-6','--format=%h · %as  %s','--','mage/engine').split('\n')
  const days=(JSON.parse(read('docs/life.json')) as Day[]).filter(d=>d.yards).reverse().map(d=>({
    at:d.at,when:d.when,yards:Object.entries(d.yards!).map(([name,y])=>({
      name,picks:y.picks??null,strange:y.strange??null,lived:y.lived??null,notes:y.say??[]
    }))
  }))
  const laws=(JSON.parse(read('docs/laws.json')) as Law[]).filter(l=>l.law).slice(-6).reverse()
    .map(l=>({id:l.id,at:l.at,law:l.law,where:Array.isArray(l.where)?l.where.join(', '):''}))
  const tests=readdirSync(join(root,'mage/engine/test'),{withFileTypes:true})
    .filter(f=>f.isFile()&&f.name.endsWith('.test.js')).map(({name:file})=>{
      const src=read('engine/test/'+file)
      const names=Array.from(src.matchAll(/^\s*test\(\s*(['"])(.*?)\1/gm),m=>m[2])
      return {file,names}
    }).sort((a,b)=>a.file.localeCompare(b.file))
  return {head,dirty,changes,days,laws,tests}
}
