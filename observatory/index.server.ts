import {reach} from './shared/reach'
import {cycle} from './shared/cycle'
import {readCycle,readProject} from './server/cycle.mjs'
import {execFile} from "node:child_process"
import {homedir} from "node:os"
import {join} from "node:path"
import type {PluginServerContext} from '@getpaseo/plugin/server'
import {world,drop} from './shared/world'
import {readWorld} from './server/data'
export default function contribute(server:PluginServerContext){
  // 갱신 전 화면은 빈 요청을 보내고 과제 기록을 직접 읽는다.
  server.handle(cycle,async input=>JSON.stringify(
    Object.keys(input).length===0 ? readCycle() : readProject(input.project,input.file)
  ))
  server.handle(world,async()=>JSON.stringify(readWorld()))
  let requests=0
  server.handle(reach,async input=>{
    if(requests>=3)throw Error('장면 실행 중')
    requests++
    try{
      const file=join(homedir(),'wandering-wizard','first-world','run-reach.mjs')
      return await new Promise<string>((resolve,reject)=>{
        execFile(process.execPath,[file,JSON.stringify(input)],{timeout:5000,maxBuffer:2*1024*1024,encoding:'utf8'},
          (err,out)=>err?reject(err):resolve(out))
      })
    }finally{requests--}
  })
  let running=false
  server.handle(drop,async input=>{
    if(running)throw Error('실험 진행 중')
    running=true
    try{
      const file=join(homedir(),'paseo-ww-observatory','server','drop.mjs')
      return await new Promise<string>((resolve,reject)=>{
        execFile(process.execPath,[file,JSON.stringify(input)],{timeout:15000,maxBuffer:262144,encoding:'utf8'},
          (err,out)=>err?reject(err):resolve(out))
      })
    }finally{running=false}
  })
  return ()=>{}
}
