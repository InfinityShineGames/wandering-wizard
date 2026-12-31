import type {PluginServerContext} from '@getpaseo/plugin/server'
import {compute} from './shared/rpc'
import {simulate} from './shared/world.mjs'

export default function contribute(server:PluginServerContext) {
  server.handle(compute,async input=>{
    const heap=process.memoryUsage().heapUsed
    const start=performance.now()
    const result=simulate(input)
    const ms=performance.now()-start
    const heapDelta=process.memoryUsage().heapUsed-heap
    return JSON.stringify({...result,ms,heapDelta})
  })
  return ()=>{}
}
