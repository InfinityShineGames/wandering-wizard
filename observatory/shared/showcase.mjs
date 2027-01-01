import {requirements} from './requirements.mjs'
import {iteration} from './iteration.mjs'

export function showcase(entries) {
  let story
  for (const entry of entries) {
    if (entry.step === 1 && entry.state === '작업 범위') story = undefined
    if (entry.step === 3 && entry.state === '직접 해보기') story = entry
  }
  if (!story?.title.trim()) return null

  const fields = new Map()
  for (const line of story.lines) {
    const match = line.trim().match(/^(대상|판본|변화|근거|조작|한계|그림)\s+—\s+(.+)$/)
    if (!match || fields.has(match[1])) return null
    fields.set(match[1], match[2])
  }
  if (fields.get('대상') !== '세계 저작') return null
  if (!['판본','변화','근거','조작','한계'].every(key=>fields.has(key))) return null

  const {items,warnings} = requirements(entries)
  const scope = iteration(entries, items)
  if (!scope?.current.length || warnings.length || scope.warnings.length) return null
  const tokens = fields.get('판본').split(/\s+/)
  if (tokens.length !== scope.current.length * 2) return null
  const versions = new Map()
  for (let i=0; i<tokens.length; i+=2) versions.set(tokens[i], tokens[i+1])
  for (const item of scope.current) {
    if (item.status !== '통과' || versions.get(item.id) !== item.audit.version) return null
  }
  return {
    title:story.title, target:fields.get('대상'), change:fields.get('변화'),
    picture:fields.get('그림') === '베른 두 명' ? '베른 두 명' : undefined,
    evidence:fields.get('근거'), hint:fields.get('조작'), limit:fields.get('한계'),
  }
}
