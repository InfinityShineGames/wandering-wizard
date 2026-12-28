// run.mjs 가 쓰는 시험 보고: 시험 하나가 끝날 때마다 한 줄씩 바로 적는다. 끊겨도 거기까지 남는다
export default async function* (from) {
  for await (const { type, data: d } of from) {
    if (type !== 'test:pass' && type !== 'test:fail') continue;
    const e = d.details?.error,
      c = e?.cause ?? e;
    yield JSON.stringify({ name: d.name, deep: d.nesting, ok: type === 'test:pass', ...(d.todo !== undefined ? { todo: d.todo || 1 } : {}), ...(d.skip !== undefined ? { skip: d.skip || 1 } : {}), ms: Math.round(d.details?.duration_ms ?? 0), ...(type === 'test:fail' ? { why: String(c?.message ?? c ?? '').slice(0, 600), code: c?.code } : {}), cpu: Math.round(process.cpuUsage().user / 1e3) }) + '\n';
  }
}
