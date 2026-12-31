import {defineRpc} from '@getpaseo/plugin'
import {z} from 'zod'
export const world=defineRpc({name:'observatory.read',input:z.object({}),output:z.string()})
export const drop=defineRpc({name:'observatory.drop',input:z.object({
  kind:z.enum(['솥','그릇','요강','재 단지']),cm:z.number().int().min(5).max(300),stone:z.boolean()
}),output:z.string()})
