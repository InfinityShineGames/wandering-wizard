import {defineRpc} from '@getpaseo/plugin'
import {z} from 'zod'
import {projectNames} from './projects.mjs'
const project=z.enum(Object.keys(projectNames) as (keyof typeof projectNames)[])
export type Project=z.infer<typeof project>
export const cycle=defineRpc({
  name:'observatory.cycle',
  input:z.object({project:project.optional(),file:z.string().regex(/^\d{3}(?:-v[1-9]\d*)?\.md$/).optional()}).strict(),
  output:z.string()
})
