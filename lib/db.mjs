/**
 * 小早瞳宝 RopPal · 真实 SQLite 持久化层（对应 schema/schema.sql & 0001_initial.sql）
 *
 * 硬约束：
 *  1. 迁移只增不改（schema/00*.sql 按编号执行并记录 sha256 账本）；
 *  2. 裸 SELECT 一律 ORDER BY rowid 保证读序确定；
 *  3. 演示种子直接同源读取 public/demo-data.js（开发态回退 prototypes/v0.1/demo-data.js），杜绝两套数据漂移；
 *  4. 三出口私密隔离走 lib/privacy.mjs 的 filterPublicRecords / stripPrivateFromBootstrap；
 *  5. 全部事实写入支持版本字段 ver，新建真实档案写 is_demo = 0 与陈小安/苏小萌演示档案并存。
 */
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { filterPublicRecords, stripPrivateFromBootstrap, countPrivateRecords } from './privacy.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
export const ROOT_DIR = join(HERE, '..')
export const SCHEMA_DIR = join(ROOT_DIR, 'schema')

export function migrationFiles(dir = SCHEMA_DIR) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort()
}

export function sha256(text) {
  return createHash('sha256').update(text).digest('hex')
}

export function openStore(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys = ON;')
  db.exec('PRAGMA journal_mode = WAL;')
  migrate(db)
  return db
}

export function migrate(db, dir = SCHEMA_DIR) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    migration TEXT PRIMARY KEY,
    sha256 TEXT NOT NULL,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`)
  const applied = new Set(
    db.prepare('SELECT migration FROM schema_migrations ORDER BY rowid').all().map((r) => r.migration),
  )
  const files = migrationFiles(dir)
  let ran = 0
  for (const f of files) {
    if (applied.has(f)) continue
    const sql = readFileSync(join(dir, f), 'utf8')
    db.exec('BEGIN')
    try {
      db.exec(sql)
      db.prepare('INSERT INTO schema_migrations (migration, sha256) VALUES (?,?)').run(f, sha256(sql))
      db.exec('COMMIT')
      ran += 1
    } catch (error) {
      db.exec('ROLLBACK')
      throw new Error(`迁移 ${f} 失败：${error.message}`)
    }
  }
  return { ran, total: files.length }
}

export function closeStore(db) {
  try { db?.close?.() } catch { /* 已关闭 */ }
}

export function tableNames(db) {
  return db.prepare(`SELECT name FROM sqlite_master WHERE type='table'
    AND name NOT LIKE 'sqlite_%' AND name <> 'schema_migrations' ORDER BY name`).all().map((r) => r.name)
}

let _cachedSeed = null
export function loadDemoSeed() {
  if (_cachedSeed) return _cachedSeed
  const cands = [
    join(ROOT_DIR, 'public', 'demo-data.js'),
    join(ROOT_DIR, 'prototypes', 'v0.1', 'demo-data.js'),
  ]
  const file = cands.find((p) => existsSync(p))
  if (!file) throw new Error('找不到 demo-data.js（既无 public/ 也无 prototypes/v0.1/）')
  const code = readFileSync(file, 'utf8')
  const sandbox = { window: {} }
  sandbox.globalThis = sandbox.window
  runInNewContext(code, sandbox, { filename: file })
  if (!sandbox.window.DEMO_DATA) throw new Error('demo-data.js 未导出 DEMO_DATA')
  _cachedSeed = sandbox.window.DEMO_DATA
  return _cachedSeed
}

export function hasDemoData(db) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM subjects WHERE is_demo = 1').get()
  return Number(row?.n || 0) > 0
}

const CHILD_TABLES = [
  'lab_results', 'rop_birth_profiles', 'rop_intervention_logs', 'rop_fundus_screenings',
  'parent_vision_observations', 'corrected_growth_logs', 'refraction_vision_exams',
  'low_vision_school_aids', 'feelings_logs', 'visit_prep_items', 'trials_matches',
  'viewpoints', 'reports', 'hospitals', 'documents', 'meds', 'profile_facts',
  'section_titles', 'metric_group_titles',
]

export const DEFAULT_METRIC_GROUPS = [
  { key: 'rop_screening_icrop', title: '1. 眼底筛查与 ICROP 分区分期原文（离散节点）' },
  { key: 'corrected_age_window', title: '2. 矫正胎龄与筛查随访节点' },
  { key: 'infant_growth', title: '3. 矫正月龄生长发育（卧位身长/站位身高拆组）' },
  { key: 'refraction_se', title: '4. 散瞳验光与等效球镜（双眼分列）' },
  { key: 'visual_acuity', title: '5. 最佳矫正视力（logMAR / 儿童视力表）' },
  { key: 'ocular_biometry', title: '6. 眼轴长度与眼底结构生物测量' },
  { key: 'anterior_iop_strabismus', title: '7. 眼压与斜视/屈光参差随访' },
  { key: 'parent_behavior_obs', title: '8. 家长日常视觉行为观察（表达面）' },
  { key: 'low_vision_school_rehab', title: '9. 低视力助视器与助学阅读适应' },
]

const DEFAULT_DASH_KEYS = [
  'ICROP_STAGE_ZONE_GRADE',
  'PLUS_DISEASE_VASCULAR_GRADE',
  'PERIPHERAL_VASCULARIZATION_GRADE',
  'WEIGHT_KG',
]

export function seedDemoData(db, { force = false } = {}) {
  if (!force && hasDemoData(db)) {
    const n = db.prepare('SELECT COUNT(*) AS n FROM subjects').get().n
    return { skipped: true, profiles: Number(n) }
  }
  const seed = loadDemoSeed()
  db.exec('BEGIN')
  try {
    if (force) {
      const demoKeys = db.prepare('SELECT profile_key FROM subjects WHERE is_demo = 1 ORDER BY rowid').all().map((r) => r.profile_key)
      for (const k of demoKeys) {
        for (const t of CHILD_TABLES) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(k)
        db.prepare('DELETE FROM subjects WHERE profile_key = ?').run(k)
      }
    }

    const insMetric = db.prepare(`INSERT OR REPLACE INTO metric_defs
      (key, title, category, unit, decimals, chart_mode, change_mode, color, ctcae_term, note, ord)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    ;(seed.METRIC_DEFS || []).forEach((m, idx) => {
      insMetric.run(
        m.key, m.title, m.category, m.unit, m.decimals ?? 1,
        m.chartMode || 'curve', m.changeMode || 'abs',
        m.color || '#1f5c8f', m.ctcaeTerm ?? null, m.note ?? null, idx,
      )
    })

    const insSubject = db.prepare(`INSERT OR REPLACE INTO subjects
      (profile_key, name, age_years, meta, headline, anchor_date, anchor_label, action_plan, dash_keys, created_on, is_demo)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    const insGroupTitle = db.prepare(`INSERT OR REPLACE INTO metric_group_titles
      (profile_key, category, title, ord) VALUES (?,?,?,?)`)
    const insBirth = db.prepare(`INSERT INTO rop_birth_profiles
      (profile_key, birth_date, gestational_weeks_text, birth_weight_g, oxygen_history_text,
       screening_criteria_text, first_screen_window_text, stop_criteria_text, recorder_role_text,
       report_org, report_ref, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insInterv = db.prepare(`INSERT INTO rop_intervention_logs
      (profile_key, course_kind, title, regimen_text, start_date, end_date, eye_laterality,
       follow_up_interval_note, school_env_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insFundus = db.prepare(`INSERT INTO rop_fundus_screenings
      (profile_key, screened_on, pma_weeks_text, exam_method, zone_verbatim_text, stage_verbatim_text,
       plus_verbatim_text, icrop_stage_zone_grade, plus_disease_vascular_grade, peripheral_vascularization_grade,
       full_report_verbatim, next_screen_date, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insObs = db.prepare(`INSERT INTO parent_vision_observations
      (profile_key, observed_on, scene_kind, behavior_summary, tracking_note, strabismus_note,
       eye_rubbing_note, photophobia_note, paired_exam_note, recorder_role, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insLab = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insGrowth = db.prepare(`INSERT INTO corrected_growth_logs
      (profile_key, measured_on, corrected_age_text, chrono_age_text, weight_kg, length_cm, length_mode,
       head_circ_cm, scale_device, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insRefraction = db.prepare(`INSERT INTO refraction_vision_exams
      (profile_key, examined_on, exam_method, se_od_d, se_os_d, bcva_od_logmar, bcva_os_logmar,
       axial_length_od_mm, axial_length_os_mm, iop_od_mmhg, iop_os_mmhg, cycloplegia_note,
       next_due_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insAid = db.prepare(`INSERT INTO low_vision_school_aids
      (profile_key, logged_on, aid_category, aid_name, use_scene, school_support_note,
       self_report_note, active_flag, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insMed = db.prepare(`INSERT INTO meds
      (profile_key, name, schedule_text, since_on, note, is_private, ver)
      VALUES (?,?,?,?,?,?,1)`)
    const insVisit = db.prepare(`INSERT INTO visit_prep_items
      (profile_key, item_kind, content, source_ref, selected_for_export, added_on, answered_on, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,1)`)
    const insFeel = db.prepare(`INSERT INTO feelings_logs
      (profile_key, kind, noted_on, topic, body, author, is_private, ver)
      VALUES (?,?,?,?,?,?,?,1)`)
    const insReport = db.prepare(`INSERT INTO reports
      (profile_key, report_key, title, kind, reported_on, source_state, key_finding, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,1,?)`)
    const insDoc = db.prepare(`INSERT INTO documents
      (profile_key, name, doc_type, doc_date, state, file_path, is_private, created_on)
      VALUES (?,?,?,?,?,?,?,?)`)
    const insHosp = db.prepare(`INSERT INTO hospitals
      (profile_key, name, dept, contact, ver, created_on)
      VALUES (?,?,?,?,?,?)`)
    const insTrial = db.prepare(`INSERT OR REPLACE INTO trials_matches
      (profile_key, nct_id, record_id, snapshot_date, tier_label, matched_count, checked_count, unknown_count,
       evidence_json, status_note, is_saved, user_track_state, saved_on, note)
      VALUES (?,?,?,?,?,?,?,?,?,?,1,'准备问',?,NULL)`)
    const insFact = db.prepare(`INSERT OR REPLACE INTO profile_facts
      (profile_key, fact_key, fact_value, fact_date, is_private, ver)
      VALUES (?,?,?,?,0,1)`)

    const groups = Array.isArray(seed.METRIC_GROUPS) && seed.METRIC_GROUPS.length ? seed.METRIC_GROUPS : DEFAULT_METRIC_GROUPS

    for (const p of seed.profiles || []) {
      const dashKeys = Array.isArray(p.dashKeys) && p.dashKeys.length ? p.dashKeys : DEFAULT_DASH_KEYS
      insSubject.run(
        p.id, p.name, p.ageYears ?? null, p.tag ?? null, p.headline ?? null,
        p.anchorDate ?? null, p.anchorLabel ?? null, p.actionPlan ?? null,
        JSON.stringify(dashKeys), seed.TODAY, p.isDemo ? 1 : 0,
      )
      groups.forEach((g, idx) => insGroupTitle.run(p.id, g.key, g.title, idx))

      if (p.ropBirth && p.ropBirth.gestationalWeeksText) {
        const bp = p.ropBirth
        insBirth.run(
          p.id, bp.birthDate ?? p.anchorDate ?? null, bp.gestationalWeeksText, bp.birthWeightG ?? null,
          bp.oxygenHistoryText ?? null, bp.screeningCriteriaText ?? null, bp.firstScreenWindowText ?? null,
          bp.stopCriteriaText ?? null, bp.recorderRoleText ?? '家长代记', bp.reportOrg ?? null, bp.reportRef ?? null, seed.TODAY,
        )
        if (bp.stageTrackLabel) insFact.run(p.id, 'rop_stage_track_label', bp.stageTrackLabel, seed.TODAY)
      }
      for (const sc of p.fundusScreenings || []) {
        insFundus.run(
          p.id, sc.screenedOn, sc.pmaWeeksText ?? null, sc.examMethod || '散瞳间接检眼镜',
          sc.zoneVerbatimText || '', sc.stageVerbatimText || '', sc.plusVerbatimText ?? null,
          sc.icropStageZoneGrade ?? null, sc.plusDiseaseVascularGrade ?? null, sc.peripheralVascularizationGrade ?? null,
          sc.fullReportVerbatim ?? null, sc.nextScreenDate ?? null, sc.org ?? null, sc.note ?? null, seed.TODAY,
        )
      }
      for (const ob of p.parentObservations || []) {
        insObs.run(
          p.id, ob.observedOn, ob.sceneKind || 'visual_tracking', ob.behaviorSummary || '',
          ob.trackingNote ?? null, ob.strabismusNote ?? null, ob.eyeRubbingNote ?? null,
          ob.photophobiaNote ?? null, ob.pairedExamNote ?? null, ob.recorderRole ?? '家长代记',
          ob.org ?? null, ob.note ?? null, seed.TODAY,
        )
      }
      for (const t of p.treatments || []) {
        insInterv.run(
          p.id, t.courseKind || 'other', t.title, t.regimenText ?? null, t.startDate, t.endDate ?? null,
          t.eyeLaterality ?? null, t.followUpIntervalNote ?? null, t.schoolEnvNote ?? null,
          t.statusText ?? null, t.org ?? null, t.note ?? null, seed.TODAY,
        )
      }
      for (const l of p.labs || []) {
        insLab.run(
          p.id, l.metricKey, l.date ?? null, l.carePhase ?? null, l.value ?? null, l.valueText ?? null,
          l.unit ?? null, l.refLow ?? null, l.refHigh ?? null, l.method ?? null,
          l.org ?? null, l.reportId ?? null, l.private ? 1 : 0, l.note ?? null,
        )
      }
      for (const gr of p.growthLogs || []) {
        insGrowth.run(
          p.id, gr.measuredOn, gr.correctedAgeText ?? null, gr.chronoAgeText ?? null,
          gr.weightKg ?? null, gr.lengthCm ?? null, gr.lengthMode || '卧位身长',
          gr.headCircCm ?? null, gr.scaleDevice ?? null, gr.org ?? null, gr.note ?? null, gr.private ? 1 : 0,
        )
      }
      for (const rf of p.refractionExams || []) {
        insRefraction.run(
          p.id, rf.examinedOn, rf.examMethod || '散瞳检影验光', rf.seOdD ?? null, rf.seOsD ?? null,
          rf.bcvaOdLogmar ?? null, rf.bcvaOsLogmar ?? null, rf.axialLengthOdMm ?? null, rf.axialLengthOsMm ?? null,
          rf.iopOdMmhg ?? null, rf.iopOsMmhg ?? null, rf.cycloplegiaNote ?? null, rf.nextDueNote ?? null,
          rf.org ?? null, rf.note ?? null, rf.private ? 1 : 0,
        )
      }
      for (const aid of p.schoolAids || []) {
        insAid.run(
          p.id, aid.loggedOn, aid.aidCategory || 'optical_aid', aid.aidName,
          aid.useScene ?? null, aid.schoolSupportNote ?? null, aid.selfReportNote ?? null,
          aid.active === false ? 0 : 1, aid.org ?? null, aid.note ?? null, aid.private ? 1 : 0,
        )
      }
      for (const m of p.meds || []) {
        insMed.run(p.id, m.name, m.schedule ?? null, m.since ?? null, m.note ?? null, m.private ? 1 : 0)
      }
      for (const v of p.visitPrep || []) {
        insVisit.run(
          p.id, v.kind || 'question', v.content, v.sourceRef ?? null,
          v.selectedForExport === false ? 0 : 1, v.addedOn ?? seed.TODAY, v.answeredOn ?? null, v.private ? 1 : 0,
        )
      }
      for (const f of p.feelings || []) {
        insFeel.run(p.id, f.kind || 'feel', f.notedOn, f.topic ?? null, f.body, f.author ?? '家长（代记）', f.private === false ? 0 : 1)
      }
      for (const r of p.reports || []) {
        insReport.run(p.id, r.reportKey ?? null, r.title, r.kind ?? null, r.reportedOn ?? null, r.sourceState ?? '原件已登记', r.keyFinding ?? null, r.private ? 1 : 0, seed.TODAY)
      }
      for (const d of p.docs || []) {
        insDoc.run(p.id, d.name, d.docType ?? null, d.docDate ?? null, d.state ?? '已登记', d.filePath ?? null, d.private ? 1 : 0, seed.TODAY)
      }
      for (const h of p.hospitals || []) {
        insHosp.run(p.id, h.name, h.dept ?? null, h.contact ?? null, 1, seed.TODAY)
      }
      for (const tr of p.savedTrials || []) {
        insTrial.run(
          p.id, tr.nctId, tr.recordId || `CTGOV:${tr.nctId}`, seed.TODAY,
          tr.tierLabel || '字段都对得上', tr.matchedCount ?? 3, tr.checkedCount ?? 3, tr.unknownCount ?? 1,
          JSON.stringify(tr.evidence || []), tr.statusNote || '登记状态，未核实', seed.TODAY,
        )
      }
    }

    db.exec('COMMIT')
    return { skipped: false, profiles: (seed.profiles || []).length }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function readMetricDefs(db) {
  return db.prepare('SELECT * FROM metric_defs ORDER BY ord, rowid').all().map((r) => ({
    key: r.key,
    title: r.title,
    category: r.category,
    unit: r.unit,
    decimals: r.decimals,
    chartMode: r.chart_mode,
    discrete: r.chart_mode === 'dots' || r.chart_mode === 'discrete_node',
    changeMode: r.change_mode,
    color: r.color,
    ctcaeTerm: r.ctcae_term,
    note: r.note,
  }))
}

export function readMetricGroups(db) {
  const rows = db.prepare('SELECT DISTINCT category, title, ord FROM metric_group_titles ORDER BY ord, rowid').all()
  if (!rows.length) return DEFAULT_METRIC_GROUPS
  const seen = new Set()
  const out = []
  for (const r of rows) {
    if (seen.has(r.category)) continue
    seen.add(r.category)
    out.push({ key: r.category, title: r.title })
  }
  return out
}

export function readSubject(db, profileKey) {
  const s = db.prepare('SELECT * FROM subjects WHERE profile_key = ?').get(profileKey)
  if (!s) return null
  const parseJson = (str, fallback) => { try { return str ? JSON.parse(str) : fallback } catch { return fallback } }
  const bpRow = db.prepare('SELECT * FROM rop_birth_profiles WHERE profile_key = ? ORDER BY rowid DESC LIMIT 1').get(profileKey)
  const trackFact = db.prepare("SELECT fact_value FROM profile_facts WHERE profile_key = ? AND fact_key = 'rop_stage_track_label' ORDER BY ver DESC LIMIT 1").get(profileKey)
  const ropBirth = bpRow ? {
    birthDate: bpRow.birth_date,
    gestationalWeeksText: bpRow.gestational_weeks_text,
    birthWeightG: bpRow.birth_weight_g,
    oxygenHistoryText: bpRow.oxygen_history_text,
    screeningCriteriaText: bpRow.screening_criteria_text,
    firstScreenWindowText: bpRow.first_screen_window_text,
    stopCriteriaText: bpRow.stop_criteria_text,
    recorderRoleText: bpRow.recorder_role_text,
    reportOrg: bpRow.report_org,
    reportRef: bpRow.report_ref,
    stageTrackLabel: trackFact?.fact_value || bpRow.gestational_weeks_text || '',
  } : null

  const fundusScreenings = db.prepare('SELECT * FROM rop_fundus_screenings WHERE profile_key = ? ORDER BY screened_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    screenedOn: r.screened_on,
    pmaWeeksText: r.pma_weeks_text,
    examMethod: r.exam_method,
    zoneVerbatimText: r.zone_verbatim_text,
    stageVerbatimText: r.stage_verbatim_text,
    plusVerbatimText: r.plus_verbatim_text,
    icropStageZoneGrade: r.icrop_stage_zone_grade,
    plusDiseaseVascularGrade: r.plus_disease_vascular_grade,
    peripheralVascularizationGrade: r.peripheral_vascularization_grade,
    fullReportVerbatim: r.full_report_verbatim,
    nextScreenDate: r.next_screen_date,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const parentObservations = db.prepare('SELECT * FROM parent_vision_observations WHERE profile_key = ? ORDER BY observed_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    observedOn: r.observed_on,
    sceneKind: r.scene_kind,
    behaviorSummary: r.behavior_summary,
    trackingNote: r.tracking_note,
    strabismusNote: r.strabismus_note,
    eyeRubbingNote: r.eye_rubbing_note,
    photophobiaNote: r.photophobia_note,
    pairedExamNote: r.paired_exam_note,
    recorderRole: r.recorder_role,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const treatments = db.prepare('SELECT * FROM rop_intervention_logs WHERE profile_key = ? ORDER BY start_date, rowid').all(profileKey).map((r) => ({
    id: r.id,
    courseKind: r.course_kind,
    title: r.title,
    regimenText: r.regimen_text,
    startDate: r.start_date,
    endDate: r.end_date,
    eyeLaterality: r.eye_laterality,
    followUpIntervalNote: r.follow_up_interval_note,
    schoolEnvNote: r.school_env_note,
    statusText: r.status_text,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const labs = db.prepare('SELECT * FROM lab_results WHERE profile_key = ? ORDER BY measured_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    metricKey: r.metric_key,
    date: r.measured_on,
    carePhase: r.care_phase,
    value: r.value,
    valueText: r.value_text,
    unit: r.unit,
    refLow: r.ref_low,
    refHigh: r.ref_high,
    method: r.method,
    org: r.org,
    reportId: r.report_id,
    private: Boolean(r.is_private),
    note: r.note,
  }))

  const growthLogs = db.prepare('SELECT * FROM corrected_growth_logs WHERE profile_key = ? ORDER BY measured_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    measuredOn: r.measured_on,
    correctedAgeText: r.corrected_age_text,
    chronoAgeText: r.chrono_age_text,
    weightKg: r.weight_kg,
    lengthCm: r.length_cm,
    lengthMode: r.length_mode,
    headCircCm: r.head_circ_cm,
    scaleDevice: r.scale_device,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const refractionExams = db.prepare('SELECT * FROM refraction_vision_exams WHERE profile_key = ? ORDER BY examined_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    examinedOn: r.examined_on,
    examMethod: r.exam_method,
    seOdD: r.se_od_d,
    seOsD: r.se_os_d,
    bcvaOdLogmar: r.bcva_od_logmar,
    bcvaOsLogmar: r.bcva_os_logmar,
    axialLengthOdMm: r.axial_length_od_mm,
    axialLengthOsMm: r.axial_length_os_mm,
    iopOdMmhg: r.iop_od_mmhg,
    iopOsMmhg: r.iop_os_mmhg,
    cycloplegiaNote: r.cycloplegia_note,
    nextDueNote: r.next_due_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const schoolAids = db.prepare('SELECT * FROM low_vision_school_aids WHERE profile_key = ? ORDER BY logged_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    loggedOn: r.logged_on,
    aidCategory: r.aid_category,
    aidName: r.aid_name,
    useScene: r.use_scene,
    schoolSupportNote: r.school_support_note,
    selfReportNote: r.self_report_note,
    active: Boolean(r.active_flag),
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const meds = db.prepare('SELECT * FROM meds WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    schedule: r.schedule_text,
    since: r.since_on,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const visitPrep = db.prepare('SELECT * FROM visit_prep_items WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    kind: r.item_kind,
    content: r.content,
    sourceRef: r.source_ref,
    selectedForExport: Boolean(r.selected_for_export),
    addedOn: r.added_on,
    answeredOn: r.answered_on,
    private: Boolean(r.is_private),
  }))

  const feelings = db.prepare('SELECT * FROM feelings_logs WHERE profile_key = ? ORDER BY noted_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    kind: r.kind,
    notedOn: r.noted_on,
    topic: r.topic,
    body: r.body,
    author: r.author,
    private: Boolean(r.is_private),
  }))

  const reports = db.prepare('SELECT * FROM reports WHERE profile_key = ? ORDER BY reported_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    reportKey: r.report_key,
    title: r.title,
    kind: r.kind,
    reportedOn: r.reported_on,
    sourceState: r.source_state,
    keyFinding: r.key_finding,
    private: Boolean(r.is_private),
  }))

  const docs = db.prepare('SELECT * FROM documents WHERE profile_key = ? ORDER BY doc_date DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    docType: r.doc_type,
    docDate: r.doc_date,
    state: r.state,
    filePath: r.file_path,
    private: Boolean(r.is_private),
  }))

  const hospitals = db.prepare('SELECT * FROM hospitals WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    dept: r.dept,
    contact: r.contact,
  }))

  const savedTrials = db.prepare('SELECT * FROM trials_matches WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    nctId: r.nct_id,
    recordId: r.record_id,
    snapshotDate: r.snapshot_date,
    tierLabel: r.tier_label,
    matchedCount: r.matched_count,
    checkedCount: r.checked_count,
    unknownCount: r.unknown_count,
    evidence: parseJson(r.evidence_json, []),
    statusNote: r.status_note,
    userTrackState: r.user_track_state,
    savedOn: r.saved_on,
  }))

  const profile = {
    id: s.profile_key,
    name: s.name,
    ageYears: s.age_years,
    tag: s.meta || '',
    headline: s.headline || '',
    anchorDate: s.anchor_date,
    anchorLabel: s.anchor_label || '',
    actionPlan: s.action_plan,
    dashKeys: parseJson(s.dash_keys, DEFAULT_DASH_KEYS),
    isDemo: Boolean(s.is_demo),
    ropBirth,
    fundusScreenings,
    parentObservations,
    treatments,
    labs,
    growthLogs,
    refractionExams,
    schoolAids,
    meds,
    visitPrep,
    feelings,
    reports,
    docs,
    hospitals,
    savedTrials,
  }
  profile.privateCount = countPrivateRecords(profile)
  return profile
}

export function readBootstrap(db) {
  const keys = db.prepare('SELECT profile_key FROM subjects ORDER BY is_demo DESC, rowid ASC').all().map((r) => r.profile_key)
  const profiles = keys.map((k) => readSubject(db, k)).filter(Boolean)
  const seed = (() => { try { return loadDemoSeed() } catch { return { TODAY: '2026-11-28' } } })()
  return {
    TODAY: seed.TODAY || '2026-11-28',
    METRIC_DEFS: readMetricDefs(db),
    METRIC_GROUPS: readMetricGroups(db),
    profiles,
  }
}

export function bootstrapForExit(db, exit = 'export') {
  const raw = readBootstrap(db)
  if (exit === 'raw') return raw
  return stripPrivateFromBootstrap(raw)
}

export function readDerivedStatus(db, profileKey, today = '2026-11-28') {
  const p = readSubject(db, profileKey)
  if (!p) return null
  const publicLabs = filterPublicRecords(p.labs)
  const latestByKey = {}
  for (const l of publicLabs) latestByKey[l.metricKey] = l
  const anchorDays = p.anchorDate ? Math.round((Date.parse(today + 'T00:00:00') - Date.parse(p.anchorDate + 'T00:00:00')) / 86400000) : null
  return {
    profileKey: p.id,
    name: p.name,
    anchorDate: p.anchorDate,
    anchorDays,
    privateCount: countPrivateRecords(p),
    latest: latestByKey,
  }
}

export function listSubjects(db) {
  return db.prepare('SELECT profile_key, name, age_years, meta, is_demo, created_on FROM subjects ORDER BY is_demo DESC, rowid ASC').all()
}

export function createSubject(db, input = {}) {
  const name = String(input.name || '').trim()
  if (!name) throw new Error('患儿随访档案称呼不能为空')
  const key = String(input.profileKey || ('rop-' + Date.now().toString(36))).replace(/[^a-zA-Z0-9_-]/g, '')
  const today = new Date().toISOString().slice(0, 10)
  const ageYears = input.ageYears != null && input.ageYears !== '' ? Number(input.ageYears) : null
  const meta = String(input.meta || input.tag || '新建早产儿视网膜病（ROP）家长代记随访档案').trim()
  const headline = String(input.headline || `${name} 的本机随访档案（家长代记），可陆续录入出生孕周与体重、双口径首筛时间窗、眼底分区分期原文、矫正月龄生长及低视力助学记录。`).trim()
  const anchorDate = input.anchorDate ? String(input.anchorDate).trim() : today
  const anchorLabel = String(input.anchorLabel || '出生日（随访起点）').trim()

  db.prepare(`INSERT INTO subjects
    (profile_key, name, age_years, meta, headline, anchor_date, anchor_label, action_plan, dash_keys, created_on, is_demo)
    VALUES (?,?,?,?,?,?,?,NULL,?,?,0)`)
    .run(key, name, Number.isFinite(ageYears) ? ageYears : null, meta, headline, anchorDate, anchorLabel, JSON.stringify(DEFAULT_DASH_KEYS), today)

  const insGroupTitle = db.prepare('INSERT OR REPLACE INTO metric_group_titles (profile_key, category, title, ord) VALUES (?,?,?,?)')
  DEFAULT_METRIC_GROUPS.forEach((g, idx) => insGroupTitle.run(key, g.key, g.title, idx))

  if (input.gestationalWeeksText || input.birthWeightG != null || input.recorderRoleText) {
    db.prepare(`INSERT INTO rop_birth_profiles
      (profile_key, birth_date, gestational_weeks_text, birth_weight_g, oxygen_history_text, recorder_role_text, created_on)
      VALUES (?,?,?,?,?,?,?)`)
      .run(
        key, anchorDate, String(input.gestationalWeeksText || '待补充出生孕周'),
        input.birthWeightG != null && input.birthWeightG !== '' ? Number(input.birthWeightG) : null,
        input.oxygenHistoryText ?? null, String(input.recorderRoleText || '家长代记'), today,
      )
  }
  return { ok: true, profileKey: key, profile: readSubject(db, key) }
}

export function deleteSubject(db, profileKey) {
  const key = String(profileKey || '').trim()
  if (!key) throw new Error('缺少 profileKey')
  const row = db.prepare('SELECT is_demo FROM subjects WHERE profile_key = ?').get(key)
  if (!row) throw new Error('档案不存在：' + key)
  db.exec('BEGIN')
  try {
    for (const t of CHILD_TABLES) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(key)
    const batches = db.prepare('SELECT id FROM import_batches WHERE profile_key = ?').all(key).map((b) => b.id)
    for (const bid of batches) {
      db.prepare('DELETE FROM import_conflicts WHERE batch_id = ?').run(bid)
      db.prepare('DELETE FROM import_candidates WHERE batch_id = ?').run(bid)
    }
    db.prepare('DELETE FROM import_batches WHERE profile_key = ?').run(key)
    db.prepare('DELETE FROM subjects WHERE profile_key = ?').run(key)
    db.exec('COMMIT')
    return { ok: true, deleted: key }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function saveHospital(db, input = {}) {
  const key = String(input.profileKey || '').trim()
  const name = String(input.name || '').trim()
  if (!key || !name) throw new Error('缺少 profileKey 或医院名称')
  const today = new Date().toISOString().slice(0, 10)
  const info = db.prepare('INSERT INTO hospitals (profile_key, name, dept, contact, ver, created_on) VALUES (?,?,?,?,1,?)')
    .run(key, name, input.dept ? String(input.dept).trim() : null, input.contact ? String(input.contact).trim() : null, today)
  return { ok: true, id: Number(info.lastInsertRowid) }
}

export function addRecord(db, input = {}) {
  const kind = String(input.kind || '').trim()
  const key = String(input.profileKey || '').trim()
  const p = input.payload || {}
  if (!key) throw new Error('缺少 profileKey')
  if (!db.prepare('SELECT 1 FROM subjects WHERE profile_key = ?').get(key)) throw new Error('档案不存在：' + key)
  const today = new Date().toISOString().slice(0, 10)

  if (kind === 'lab') {
    const metricKey = String(p.metricKey || '').trim()
    if (!metricKey) throw new Error('缺少指标代码 metricKey')
    const val = p.value !== undefined && p.value !== null && p.value !== '' ? Number(p.value) : null
    const info = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, metricKey, p.date || today, p.carePhase || '眼科随访复查',
        Number.isFinite(val) ? val : null, p.valueText ?? null, p.unit ?? null,
        p.refLow != null ? Number(p.refLow) : null, p.refHigh != null ? Number(p.refHigh) : null,
        p.method || '家长手工登记', p.org || '家长代记', p.reportId ?? null, p.private ? 1 : 0, p.note ?? null,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'treatment' || kind === 'rop_intervention') {
    const title = String(p.title || '').trim()
    if (!title) throw new Error('干预/配镜或康复事件名称不能为空')
    const info = db.prepare(`INSERT INTO rop_intervention_logs
      (profile_key, course_kind, title, regimen_text, start_date, end_date, eye_laterality, follow_up_interval_note, school_env_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(
        key, p.courseKind || 'other', title, p.regimenText ?? null, p.startDate || today,
        p.endDate || null, p.eyeLaterality ?? null, p.followUpIntervalNote ?? null,
        p.schoolEnvNote ?? null, p.statusText || '定期复查中', p.org ?? null, p.note ?? null, p.private ? 1 : 0, today,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'fundus_screening') {
    const info = db.prepare(`INSERT INTO rop_fundus_screenings
      (profile_key, screened_on, pma_weeks_text, exam_method, zone_verbatim_text, stage_verbatim_text, plus_verbatim_text,
       icrop_stage_zone_grade, plus_disease_vascular_grade, peripheral_vascularization_grade,
       full_report_verbatim, next_screen_date, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(
        key, p.screenedOn || today, p.pmaWeeksText ?? null, p.examMethod || '散瞳间接检眼镜',
        p.zoneVerbatimText || '待补充分区原文', p.stageVerbatimText || '待补充分期原文', p.plusVerbatimText ?? '无附加病变',
        p.icropStageZoneGrade != null && p.icropStageZoneGrade !== '' ? Number(p.icropStageZoneGrade) : null,
        p.plusDiseaseVascularGrade != null && p.plusDiseaseVascularGrade !== '' ? Number(p.plusDiseaseVascularGrade) : null,
        p.peripheralVascularizationGrade != null && p.peripheralVascularizationGrade !== '' ? Number(p.peripheralVascularizationGrade) : null,
        p.fullReportVerbatim ?? null, p.nextScreenDate ?? null, p.org || '家长照报告抄录', p.note ?? null, p.private ? 1 : 0, today,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'parent_observation') {
    const info = db.prepare(`INSERT INTO parent_vision_observations
      (profile_key, observed_on, scene_kind, behavior_summary, tracking_note, strabismus_note, eye_rubbing_note, photophobia_note, paired_exam_note, recorder_role, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(
        key, p.observedOn || today, p.sceneKind || 'visual_tracking', p.behaviorSummary || '日常视觉行为观察',
        p.trackingNote ?? null, p.strabismusNote ?? null, p.eyeRubbingNote ?? null, p.photophobiaNote ?? null,
        p.pairedExamNote ?? null, p.recorderRole || '家长代记', p.org || '家长代记', p.note ?? null, p.private ? 1 : 0, today,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'growth_log') {
    const info = db.prepare(`INSERT INTO corrected_growth_logs
      (profile_key, measured_on, corrected_age_text, chrono_age_text, weight_kg, length_cm, length_mode, head_circ_cm, scale_device, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.measuredOn || today, p.correctedAgeText ?? null, p.chronoAgeText ?? null,
        p.weightKg != null && p.weightKg !== '' ? Number(p.weightKg) : null,
        p.lengthCm != null && p.lengthCm !== '' ? Number(p.lengthCm) : null,
        p.lengthMode || '卧位身长',
        p.headCircCm != null && p.headCircCm !== '' ? Number(p.headCircCm) : null,
        p.scaleDevice ?? null, p.org || '家长代记', p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'refraction_exam') {
    const info = db.prepare(`INSERT INTO refraction_vision_exams
      (profile_key, examined_on, exam_method, se_od_d, se_os_d, bcva_od_logmar, bcva_os_logmar, axial_length_od_mm, axial_length_os_mm, iop_od_mmhg, iop_os_mmhg, cycloplegia_note, next_due_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.examinedOn || today, p.examMethod || '散瞳检影验光',
        p.seOdD != null && p.seOdD !== '' ? Number(p.seOdD) : null,
        p.seOsD != null && p.seOsD !== '' ? Number(p.seOsD) : null,
        p.bcvaOdLogmar != null && p.bcvaOdLogmar !== '' ? Number(p.bcvaOdLogmar) : null,
        p.bcvaOsLogmar != null && p.bcvaOsLogmar !== '' ? Number(p.bcvaOsLogmar) : null,
        p.axialLengthOdMm != null && p.axialLengthOdMm !== '' ? Number(p.axialLengthOdMm) : null,
        p.axialLengthOsMm != null && p.axialLengthOsMm !== '' ? Number(p.axialLengthOsMm) : null,
        p.iopOdMmhg != null && p.iopOdMmhg !== '' ? Number(p.iopOdMmhg) : null,
        p.iopOsMmhg != null && p.iopOsMmhg !== '' ? Number(p.iopOsMmhg) : null,
        p.cycloplegiaNote ?? null, p.nextDueNote ?? null, p.org || '家长代记', p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'school_aid') {
    const aidName = String(p.aidName || '').trim()
    if (!aidName) throw new Error('低视力辅具或助学条目名称不能为空')
    const info = db.prepare(`INSERT INTO low_vision_school_aids
      (profile_key, logged_on, aid_category, aid_name, use_scene, school_support_note, self_report_note, active_flag, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.loggedOn || today, p.aidCategory || 'optical_aid', aidName, p.useScene ?? null,
        p.schoolSupportNote ?? null, p.selfReportNote ?? null, p.active === false ? 0 : 1,
        p.org || '家长代记', p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'visit_prep') {
    const content = String(p.content || '').trim()
    if (!content) throw new Error('复诊待问内容不能为空')
    const info = db.prepare(`INSERT INTO visit_prep_items
      (profile_key, item_kind, content, source_ref, selected_for_export, added_on, answered_on, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,1)`)
      .run(key, p.kind || 'question', content, p.sourceRef ?? null, p.selectedForExport === false ? 0 : 1, p.addedOn || today, p.answeredOn ?? null, p.private ? 1 : 0)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'feeling') {
    const body = String(p.body || '').trim()
    if (!body) throw new Error('私密感受内容不能为空')
    const info = db.prepare(`INSERT INTO feelings_logs
      (profile_key, kind, noted_on, topic, body, author, is_private, ver)
      VALUES (?,?,?,?,?,?,?,1)`)
      .run(key, p.kind || 'feel', p.notedOn || today, p.topic ?? null, body, p.author || '家长（代记）', p.private === false ? 0 : 1)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'med') {
    const name = String(p.name || '').trim()
    if (!name) throw new Error('滴眼液/药物名称不能为空')
    const info = db.prepare(`INSERT INTO meds
      (profile_key, name, schedule_text, since_on, note, is_private, ver)
      VALUES (?,?,?,?,?,?,1)`)
      .run(key, name, p.schedule || '以处方为准', p.since || today, p.note ?? null, p.private ? 1 : 0)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'doc') {
    const name = String(p.name || '').trim()
    if (!name) throw new Error('资料原件名称不能为空')
    const info = db.prepare(`INSERT INTO documents
      (profile_key, name, doc_type, doc_date, state, file_path, is_private, created_on)
      VALUES (?,?,?,?,?,?,?,?)`)
      .run(key, name, p.docType || '检查报告原件', p.docDate || today, p.state || '已登记', p.filePath ?? null, p.private ? 1 : 0, today)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  throw new Error('不支持的记录类型：' + kind)
}
