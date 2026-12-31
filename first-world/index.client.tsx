import type {PluginClientContext} from '@getpaseo/plugin/client'
import {Lab} from './client/Lab'

export default function contribute(client:PluginClientContext) {
  client.addWorkspacePanel({id:'first-world',title:'WW 첫 세계',icon:'Boxes',context:'workspace',Component:Lab})
  client.addCommandCenterItem({id:'open-first-world',title:'WW 첫 세계 열기',icon:'Boxes',context:'workspace',
    onSelect({openPanel}) { openPanel('first-world') }})
  return ()=>{}
}
