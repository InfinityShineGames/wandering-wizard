// Isolated PC runner. The Observatory passes validated plain data only.
import {play} from './shared/reach.mjs'
const input=JSON.parse(process.argv[2])
const start=performance.now()
const result=play(input)
const ms=performance.now()-start
process.stdout.write(JSON.stringify({...result,ms,input}))
