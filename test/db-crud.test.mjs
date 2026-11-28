import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, readBootstrap, createSubject, deleteSubject, addRecord, saveHospital } from '../lib/db.mjs'

test('SQLite 演示播种（陈小安/苏小萌）、建档、新增 ROP 记录与删档闭环', () => {
  const db = openStore(':memory:')
  try {
    const seeded = seedDemoData(db)
    assert.equal(seeded.skipped, false)
    assert.equal(seeded.profiles, 2)

    const boot = readBootstrap(db)
    assert.equal(boot.METRIC_GROUPS.length, 9)
    assert.ok(boot.METRIC_DEFS.length >= 22)
    const dotKeys = boot.METRIC_DEFS.filter((m) => m.chartMode === 'dots').map((m) => m.key).sort()
    assert.deepEqual(dotKeys, ['ICROP_STAGE_ZONE_GRADE', 'PERIPHERAL_VASCULARIZATION_GRADE', 'PLUS_DISEASE_VASCULAR_GRADE'])
    assert.equal(boot.profiles[0].id, 'profile-a')
    assert.equal(boot.profiles[0].name, '陈小安')
    assert.equal(boot.profiles[1].name, '苏小萌')
    assert.ok(boot.profiles[0].ropBirth.gestationalWeeksText.includes('28'))
    assert.ok(boot.profiles[1].ropBirth.gestationalWeeksText.includes('27'))

    const created = createSubject(db, { name: '林小禾', gestationalWeeksText: '29 周 + 4 天', birthWeightG: 1180, tag: '出生 1 个月 · 男 · 孕29+4周/1180g · 母亲代记' })
    assert.equal(created.ok, true)

    const r1 = addRecord(db, { kind: 'lab', profileKey: created.profileKey, payload: { metricKey: 'WEIGHT_KG', value: 1.95, unit: 'kg' } })
    assert.equal(r1.ok, true)
    const r2 = addRecord(db, { kind: 'treatment', profileKey: created.profileKey, payload: { courseKind: 'optical_correction', title: '首次框架配镜', startDate: '2026-11-20' } })
    assert.equal(r2.ok, true)
    const r3 = addRecord(db, { kind: 'fundus_screening', profileKey: created.profileKey, payload: { zoneVerbatimText: '双眼 Ⅱ区', stageVerbatimText: '双眼 1 期', icropStageZoneGrade: 1, plusDiseaseVascularGrade: 0, peripheralVascularizationGrade: 1 } })
    assert.equal(r3.ok, true)
    const r4 = saveHospital(db, { profileKey: created.profileKey, name: '示例儿童医学中心', dept: '眼科 ROP 专病门诊' })
    assert.equal(r4.ok, true)

    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.ok, true)
  } finally {
    closeStore(db)
  }
})
