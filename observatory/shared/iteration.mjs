// Use the plan references kept by requirements(entries) to restrict links
// to requirements already registered in this log when the scope was written.
export function iteration(entries, items) {
  let index = -1
  entries.forEach(({step,state}, i) => {
    if (step === 1 && state === '작업 범위') index = i
  })
  if (index < 0) return null

  const {title,lines} = entries[index]
  const registered = new Set(entries.slice(0,index))
  const byId = new Map(items.filter(item=>registered.has(item.plan)).map(item=>[item.id,item]))
  const warnings = []
  const groups = new Map()
  for (const line of lines) {
    const match = line.trim().match(/^(이번 요구|관련 목표)\s+—(?:\s+(.+))?$/)
    if (!match) {
      warnings.push(`작업 범위 형식 오류 · ${line}`)
      continue
    }
    const [,label,body] = match
    if (groups.has(label)) {
      warnings.push(`${label} 줄 중복 · 첫 줄 유지`)
      continue
    }
    if (!body) warnings.push(`${label} 번호 누락`)
    groups.set(label, body ? body.split(/\s+/) : [])
  }
  if (!groups.has('이번 요구')) warnings.push('이번 요구 줄 누락')

  const used = new Map()
  function resolve(label) {
    const result = []
    for (const id of groups.get(label) ?? []) {
      const item = byId.get(id)
      if (!item) warnings.push(`${id} · 작업 범위 작성 시 미등록 번호`)
      else if (used.get(id) === label) warnings.push(`${id} · ${label} 중복`)
      else if (used.has(id)) warnings.push(`${id} · 이번 요구와 관련 목표 겹침`)
      else {
        used.set(id, label)
        result.push(item)
      }
    }
    return result
  }
  const current = resolve('이번 요구')
  const related = resolve('관련 목표')
  return {title, current, related, warnings}
}
