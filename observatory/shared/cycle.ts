import {defineRpc} from '@getpaseo/plugin'
import {z} from 'zod'
export const cycle=defineRpc({name:'observatory.cycle',input:z.object({}),output:z.string()})
