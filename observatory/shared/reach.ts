import {defineRpc} from '@getpaseo/plugin'
import {z} from 'zod'
const axis=z.number().min(-1).max(1)
const action=z.object({
  op:z.enum(['lift','slide','walk','aim','pull','push','other','throw','release','wait']),
  id:z.number().int().min(0).max(2).optional(),
  u:z.number().min(0).max(1).optional(),
  x:axis.optional(),y:axis.optional(),power:z.number().min(20).max(240).optional()
}).strict()
export const reach=defineRpc({
  name:'observatory.reach',
  input:z.object({
    config:z.object({
      length:z.number().min(.5).max(3),distance:z.number().min(.7).max(4),
      grip:z.number().min(10).max(300),friction:z.number().min(.01).max(1),
      offset:z.number().min(-1.5).max(1.5),respond:z.boolean()
    }).strict(),
    actions:z.array(action).max(32),
    sampleTicks:z.array(z.number().int().min(1).max(2304)).max(2304).optional()
  }).strict(),
  output:z.string()
})
export type Action=z.infer<typeof action>
