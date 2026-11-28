import test from 'node:test'
import assert from 'node:assert/strict'
import '../prototypes/v0.1/trial-match.js'

const TM = globalThis.TRIAL_MATCH

test('临床研究粗筛纯函数（globalThis.TRIAL_MATCH）：早产儿视网膜病正常匹配 + 健康人群/预防性疫苗硬性排除（pct: 0）', () => {
  assert.ok(TM && typeof TM.score === 'function' && typeof TM.items === 'function')

  const ropTrial = {
    title: 'China Multicenter Registry of School-Age Refractive Error, Axial Length, Strabismus and Low Vision Rehabilitation Support in Children With History of Retinopathy of Prematurity (ROP)',
    conditions: ['Retinopathy of Prematurity (ROP)', 'School-Age Refractive Error'],
    rawStudyType: 'OBSERVATIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: true,
    healthyVolunteers: false,
    isRopSpecific: true,
  }
  const sc1 = TM.score(ropTrial, { type: 'observational', region: 'china', subtype: 'rop_longterm_rehab' })
  assert.ok(sc1.pct >= 75)
  assert.equal(sc1.tier, '字段都对得上')

  const sc1b = TM.score(TM.items(ropTrial, { type: 'observational', region: 'china', subtype: 'rop_longterm_rehab' }))
  assert.equal(sc1b.pct, sc1.pct)
  assert.equal(sc1b.tier, '字段都对得上')

  const healthyTrial = {
    title: 'Phase 1 Safety and Immunogenicity Study of Preventive Vaccine in Healthy Volunteers',
    conditions: ['Healthy Volunteers', 'Retinopathy of Prematurity'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: true,
    healthyVolunteers: true,
  }
  const sc2 = TM.score(healthyTrial, { type: 'interventional', region: 'china', subtype: 'all' })
  assert.equal(sc2.pct, 0)
  assert.equal(sc2.tier, '硬性条件不满足')

  const nonRop = {
    title: 'Study of Drug X in Unrelated Skin Dermatitis Patients',
    conditions: ['Dermatitis'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
  }
  const sc3 = TM.score(nonRop, { type: 'all', region: 'all', subtype: 'all' })
  assert.equal(sc3.pct, 0)
  assert.equal(sc3.tier, '硬性条件不满足')
})
