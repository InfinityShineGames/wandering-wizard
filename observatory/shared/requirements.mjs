// Walk the append-only log in file order. A later plan cannot legitimize an earlier report.
const stages = new Map([['기획', 1], ['자기보고', 3], ['기획 감사', 3]])
const verdicts = new Map([['확인','통과'], ['부분','부분'], ['위반','위반'], ['미검증','보류']])

function hasBody(lines, label) {
  const marker = label + ' —'
  return lines.some(s => s.trim() && !s.trimStart().startsWith(marker)) &&
    lines.some(s => s.startsWith(marker + ' ') && s.slice(marker.length).trim())
}

function record(item, entry) {
  const {state, title, lines} = entry
  const [,version,verdict] = title.match(/^[A-Z]+[0-9]+ · (v[1-9][0-9]*) · (\S+)$/) || []
  const reporting = state === '자기보고'
  const valid = reporting ? verdicts.has(verdict) : [...verdicts.values()].includes(verdict)
  if (!valid || !Number.isSafeInteger(Number(version.slice(1)))) {
    item.errors.push(`${state} 판본 또는 판정 오류 · ${title}`)
  } else if (!hasBody(lines, '근거')) {
    item.errors.push(`${state} ${version} · 본문 또는 근거 누락`)
  } else if (reporting) {
    if (!item.report && version !== 'v1') {
      item.errors.push(`자기보고 ${version} · 첫 판본은 v1`)
      return
    }
    if (item.report && Number(version.slice(1)) <= Number(item.report.version.slice(1))) {
      item.errors.push(`자기보고 ${version} · 중복 또는 이전 판본`)
      return
    }
    item.report = {...entry, version, verdict}
    item.audit = null
    item.status = '감사 대기'
  } else if (version !== item.report?.version) {
    item.errors.push(`기획 감사 ${version} · 같은 판본의 최신 보고 없음`)
  } else if (item.audit) {
    item.errors.push(`기획 감사 ${version} · 중복`)
  } else {
    item.audit = {...entry, version, verdict}
    item.status = verdicts.get(item.report.verdict) === verdict ? verdict : '불일치'
  }
}

export function requirements(entries) {
  const byId = new Map()
  const premature = new Set()
  const warnings = []
  for (const entry of entries) {
    const {step, state, title, lines} = entry
    if (!stages.has(state)) continue
    const id = title.match(/^([A-Z]+[0-9]+)(?=\s|·|$)/)?.[1]
    if (!id) {
      warnings.push(`${state} · 번호 오류 · ${title}`)
      continue
    }
    const item = byId.get(id)
    if (state === '기획' && step === 1) {
      if (item) {
        item.errors.push('중복 기획 · 첫 원문 유지')
        continue
      }
      const errors = []
      const name = title.match(/^[A-Z]+[0-9]+ · (.+)$/)?.[1].trim()
      if (!name) errors.push('기획 제목 오류')
      if (!hasBody(lines, '판정 기준')) errors.push('기획 원문 또는 판정 기준 누락')
      if (premature.has(id)) errors.push('기획 전에 기록됨')
      byId.set(id, {id, title:name || title, plan:entry, report:null, audit:null, status:'미보고', errors})
    } else if (!item) {
      premature.add(id)
      warnings.push(`${id} · 미등록 번호 또는 단계 오류 · ${state}`)
    } else if (step !== stages.get(state)) {
      item.errors.push(`${state} 단계 오류`)
    } else {
      record(item, entry)
    }
  }
  const items = [...byId.values()]
  for (const item of items) {
    if (item.errors.length) item.status = '오류'
  }
  return {items, warnings}
}
