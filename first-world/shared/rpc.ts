import {defineRpc} from '@getpaseo/plugin'
import {z} from 'zod'
import {limit} from './world.mjs'

const vector=z.array(z.number().finite()).length(3)
const body=z.object({
  p:vector, v:vector, size:vector,
  density:z.number(),bounce:z.number(),friction:z.number()
})
export const compute=defineRpc({
  name:'ww-first-world.simulate',
  input:z.object({gravity:z.number(),bodies:z.array(body).min(1).max(limit)}),
  output:z.string()
})
