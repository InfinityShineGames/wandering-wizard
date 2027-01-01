import {cycle} from './shared/cycle'
import {readCycle,readProject} from './server/cycle.mjs'
import type {PluginServerContext} from '@getpaseo/plugin/server'
export default function contribute(server:PluginServerContext){
  // 갱신 전 화면은 빈 요청을 보내고 과제 기록을 직접 읽는다.
  server.handle(cycle,async input=>JSON.stringify(
    Object.keys(input).length===0 ? readCycle() : readProject(input.project,input.file)
  ))
  return ()=>{}
}
