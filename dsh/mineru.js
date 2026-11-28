/**
 * MinerU 六部件（早产儿视网膜病 · 小早瞳宝 RopPal 版）：
 * 导入 → 队列 → 解析 → 候选（in_use=0）→ 家长核对入库 → 重复冲突分流。
 * Token 解析严格遵守「密钥文件先于环境变量」优先级；不落数据库、不进日志。
 */
import { readFileSync as readFileSyncFn, writeFileSync as writeFileSyncFn, mkdirSync, chmodSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { readZip } from '../lib/zip.js'

export const MINERU_TOKEN_URL = 'https://mineru.net/apiManage/token'
export const SECRETS_FILE = '.secrets/mineru-token'

export function defaultTokenFile() {
  return join(homedir(), '.rop-workbench', 'mineru-token')
}

export function resolveToken({ readFileFn, env, tokenFile } = {}) {
  return resolveMineruToken({ readFileFn, env, tokenFile })
}

export function resolveMineruToken({ readFileFn, env, tokenFile } = {}) {
  const read = readFileFn || ((p) => { try { return readFileSyncFn(p, 'utf8') } catch { return null } })
  const secretFile = tokenFile || defaultTokenFile()
  const fromFile = read(secretFile)
  if (fromFile && typeof fromFile === 'string' && fromFile.trim()) return { source: 'file', token: fromFile.trim() }
  const fromEnv = env?.MINERU_TOKEN ?? process.env.MINERU_TOKEN
  if (fromEnv && String(fromEnv).trim()) return { source: 'env', token: String(fromEnv).trim() }
  return null
}

export function saveMineruToken(token, { writeFileFn, tokenFile } = {}) {
  const t = String(token || '').trim()
  if (!t) return { saved: false, reason: 'empty-token' }
  if (t.length > 4096) return { saved: false, reason: 'token-too-long' }
  const file = tokenFile || defaultTokenFile()
  const write = writeFileFn || ((p, s) => {
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSyncFn(p, s, 'utf8')
    try { chmodSync(p, 0o600) } catch { /* 权限收紧失败不阻塞 */ }
    return true
  })
  write(file, t)
  return { saved: true, path: file }
}

export function importFiles(files, { maxBytes = 50 * 1024 * 1024 } = {}) {
  const supported = ['.txt', '.md', '.csv', '.pdf', '.png', '.jpg', '.jpeg', '.webp', '.docx', '.xlsx']
  const accepted = []
  const rejected = []
  for (const f of files || []) {
    const name = String(f?.name || '')
    const ext = name.slice(name.lastIndexOf('.')).toLowerCase()
    if (!supported.includes(ext)) rejected.push({ name, reason: 'unsupported-type' })
    else if ((f?.size ?? 0) > maxBytes) rejected.push({ name, reason: 'too-large' })
    else accepted.push({ name, ext, size: f?.size ?? null, localOnly: ['.txt', '.md', '.csv'].includes(ext) })
  }
  return { batchId: 'batch-' + Date.now().toString(36), accepted, rejected }
}

export function enqueue(batch) {
  const jobs = (batch?.accepted || []).map((f, i) => ({
    jobId: `${batch.batchId}-${i}`,
    file: f.name,
    channel: f.localOnly ? 'local' : 'mineru-cloud',
    status: f.localOnly ? 'ready' : 'queued',
  }))
  return { batchId: batch?.batchId ?? null, jobs }
}

export function parseJob(job, { token } = {}) {
  if (job.channel === 'mineru-cloud' && !token) {
    return { ...job, status: 'needsSetup', reason: 'MINERU_TOKEN 未配置（设置页填 Token 后启用云解析）', tokenUrl: MINERU_TOKEN_URL }
  }
  return { ...job, status: job.status === 'ready' || token ? 'parsing' : job.status }
}

const NUM = /^[<>≥≤+-]?\s*\d+(?:\.\d+)?$/

export const METRIC_DICT = [
  { code: 'ICROP_STAGE_ZONE_GRADE', names: ['ICROP分区分期节点', 'ROP分区分期分级', 'ICROP_STAGE_ZONE_GRADE'] },
  { code: 'PLUS_DISEASE_VASCULAR_GRADE', names: ['附加病变血管节点', '附加病变分级', 'PLUS_DISEASE_VASCULAR_GRADE'] },
  { code: 'PERIPHERAL_VASCULARIZATION_GRADE', names: ['周边血管化进度节点', '血管化进度分级', 'PERIPHERAL_VASCULARIZATION_GRADE'] },
  { code: 'PMA_WEEKS', names: ['矫正胎龄', 'PMA', 'PMA_WEEKS'] },
  { code: 'SCREENING_INTERVAL_DAYS', names: ['筛查间隔', '复查间隔天数', 'SCREENING_INTERVAL_DAYS'] },
  { code: 'OXYGEN_SUPPORT_DAYS', names: ['吸氧天数', '呼吸支持天数', 'OXYGEN_SUPPORT_DAYS'] },
  { code: 'WEIGHT_KG', names: ['体重', '当前体重', 'WEIGHT_KG'] },
  { code: 'LENGTH_HEIGHT_CM', names: ['身长', '身高', '卧位身长', '站位身高', 'LENGTH_HEIGHT_CM'] },
  { code: 'HEAD_CIRC_CM', names: ['头围', 'HEAD_CIRC_CM'] },
  { code: 'SE_OD_D', names: ['右眼等效球镜', '等效球镜OD', 'SE-OD', 'SE_OD_D'] },
  { code: 'SE_OS_D', names: ['左眼等效球镜', '等效球镜OS', 'SE-OS', 'SE_OS_D'] },
  { code: 'CYLINDER_OD_D', names: ['右眼散光柱镜', '右眼柱镜', 'CYL-OD', 'CYLINDER_OD_D'] },
  { code: 'BCVA_LOGMAR_OD', names: ['右眼最佳矫正视力', '右眼BCVA', 'BCVA-OD', 'BCVA_LOGMAR_OD'] },
  { code: 'BCVA_LOGMAR_OS', names: ['左眼最佳矫正视力', '左眼BCVA', 'BCVA-OS', 'BCVA_LOGMAR_OS'] },
  { code: 'DECIMAL_VA_OD', names: ['右眼小数视力', '右眼矫正视力', 'DECIMAL_VA_OD'] },
  { code: 'AXIAL_LENGTH_OD_MM', names: ['右眼眼轴长度', '右眼眼轴', 'AL-OD', 'AXIAL_LENGTH_OD_MM'] },
  { code: 'AXIAL_LENGTH_OS_MM', names: ['左眼眼轴长度', '左眼眼轴', 'AL-OS', 'AXIAL_LENGTH_OS_MM'] },
  { code: 'OCT_CMT_OD_UM', names: ['右眼黄斑中心凹厚度', '右眼OCT-CMT', 'CMT-OD', 'OCT_CMT_OD_UM'] },
  { code: 'IOP_OD_MMHG', names: ['右眼眼压', 'IOP-OD', 'IOP_OD_MMHG'] },
  { code: 'IOP_OS_MMHG', names: ['左眼眼压', 'IOP-OS', 'IOP_OS_MMHG'] },
  { code: 'EYE_RUB_DAYS_30D', names: ['近30天揉眼天数', '揉眼眯眼天数', 'EYE_RUB_DAYS_30D'] },
  { code: 'TRACKING_ANGLE_DEG', names: ['红球追视范围', '追视角度', 'TRACKING_ANGLE_DEG'] },
  { code: 'READING_DIST_CM', names: ['读写习惯距离', '阅读距离', 'READING_DIST_CM'] },
  { code: 'REHAB_AID_ACTIVE_COUNT', names: ['在用低视力辅具数', '助学辅具项数', 'REHAB_AID_ACTIVE_COUNT'] },
]

export function parseLocalText(text, { dateHint } = {}) {
  const out = []
  let currentDate = dateHint ?? null
  const lines = String(text || '').split(/\r?\n/)
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    const dm = line.match(/(\d{4}[-/年]\d{1,2}[-/月]\d{1,2})/)
    if (dm) {
      const parts = dm[1].replace(/年|月|\//g, '-').replace(/日/g, '').split('-')
      currentDate = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`
    }
    for (const entry of METRIC_DICT) {
      let matchedLine = false
      for (const name of entry.names) {
        const re = new RegExp('(?:^|\\s|｜|\\|)' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*[:：\\s]\\s*([<>≥≤+-]?\\s*\\d+(?:\\.\\d+)?)\\s*([a-zA-Z/\\u4e00-\\u9fa5%·°⁹²μ]+)?', 'i')
        const m = line.match(re)
        if (m && NUM.test(m[1])) {
          out.push({
            code: entry.code,
            matchedName: name,
            date: currentDate,
            valueText: m[1].trim(),
            unit: (m[2] || '').trim() || null,
            kind: 'metric',
          })
          matchedLine = true
          break
        }
      }
      if (matchedLine) break
    }
  }
  return out
}

export function extractObservationCandidates(text, dateHint = null) {
  return parseLocalText(text, { dateHint }).map((c) => {
    const num = Number(c.valueText.replace(/[<>≥≤\s]/g, ''))
    return {
      sourceLocator: `line:${c.matchedName}`,
      confidence: 0.9,
      payload: {
        metricCode: c.code,
        valueNum: num,
        valueRaw: c.valueText,
        comparator: /[<>≥≤]/.test(c.valueText) ? (c.valueText.includes('<') ? '<' : '>') : '=',
        unitRaw: c.unit,
        occurredAt: c.date ?? dateHint ?? null,
        sourceText: `${c.matchedName} ${c.valueText}${c.unit ? ' ' + c.unit : ''}`,
      },
    }
  }).filter((c) => Number.isFinite(c.payload.valueNum))
}

export function toCandidates(parsed) {
  return (parsed || []).map((c) => ({ ...c, inUse: 0 }))
}

export function describeMineruFailure(error) {
  const status = error?.status ?? error?.httpStatus ?? null
  if (status === 401 || status === 403) return { kind: 'AUTH', message: `Token 无效或已过期，请前往 ${MINERU_TOKEN_URL} 重新获取` }
  if (status === 429) return { kind: 'QUOTA', message: 'MinerU 配额受限，请稍后重试或更换 Token' }
  return { kind: 'NETWORK', message: String(error?.message || error || '云解析失败') }
}

export async function extractWithMineru(bytes, ext, { token, fetchImpl = globalThis.fetch } = {}) {
  if (!token) {
    const err = new Error(`缺少 MinerU Token，请先前往 ${MINERU_TOKEN_URL} 申请并在设置页保存`)
    err.kind = 'NO_TOKEN'
    throw err
  }
  if (typeof fetchImpl !== 'function') throw new Error('当前运行时缺少 fetch 实现')
  if (ext === '.zip') {
    const zip = readZip(bytes)
    const mdName = zip.names.find((n) => n.endsWith('.md'))
    if (mdName) return { markdown: zip.text(mdName) }
  }
  const err = new Error('当前为离线/本机环境，未发起外部云上传；请确认网络与 Token 后在客户端触发解析')
  err.kind = 'OFFLINE'
  throw err
}
