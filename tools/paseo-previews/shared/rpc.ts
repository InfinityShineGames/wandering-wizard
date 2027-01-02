import {defineRpc,defineSubscription} from '@getpaseo/plugin'
import {z} from 'zod'
export const preview=defineRpc({name:'design.preview',input:z.object({
  document:z.boolean().optional(),landscape:z.boolean().optional(),folder:z.string().max(4096).optional(),file:z.string().max(255),width:z.union([z.literal(390),z.literal(1280)])
}),output:z.string()})
export const live=defineRpc({name:'design.live',input:z.discriminatedUnion('action',[
  z.object({action:z.literal('start'),file:z.string().max(255),folder:z.string().max(4096),width:z.union([z.literal(390),z.literal(1280)]),landscape:z.boolean()}),
  z.object({action:z.literal('tap'),id:z.string(),x:z.number().min(0).max(1),y:z.number().min(0).max(1)}),
  z.object({action:z.literal('type'),id:z.string(),text:z.string().max(4096)}),
  z.object({action:z.enum(['frame','up','down','enter','backspace','close']),id:z.string()})
]),output:z.string()})
export const catalog=defineSubscription({
  name:'design.catalog',input:z.object({}),event:z.array(z.string())
})
export const linkStatus=defineRpc({
  name:'design.link-status',input:z.object({count:z.number(),groups:z.number(),stage:z.string().max(30).optional()}),output:z.boolean()
})
export const mentions=defineSubscription({
  name:'design.mentions',input:z.object({}),event:z.object({workspace:z.string(),files:z.array(z.string())})
})
