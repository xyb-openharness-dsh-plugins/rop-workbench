/* 小早瞳宝 RopPal · 早产儿视网膜病（Retinopathy of Prematurity，ROP · 罕见病 R3 #71）演示数据（prototypes/v0.1 & SQLite 唯一同源种子）
 * 诚实声明：0 患者访谈 · 0 临床审核；以下双患儿家长代记档案（陈小安 / 苏小萌）均为贴合《86个罕见病病种诊疗指南（2025年版）》第71章（P417–P422）、
 * ICROP3（2021）及《中国早产儿视网膜病变筛查指南（2014）》的虚构合成示例。
 */
;(function (global) {
  'use strict'

  var TODAY = '2026-11-28'

  var METRIC_GROUPS = [
    { key: 'rop_screening_icrop', title: '1. 眼底筛查与 ICROP 分区分期原文（离散节点）' },
    { key: 'corrected_age_window', title: '2. 矫正胎龄与筛查随访节点' },
    { key: 'infant_growth', title: '3. 矫正月龄生长发育（卧位身长/站位身高拆组）' },
    { key: 'refraction_se', title: '4. 散瞳验光与等效球镜（双眼分列）' },
    { key: 'visual_acuity', title: '5. 最佳矫正视力（logMAR / 儿童视力表）' },
    { key: 'ocular_biometry', title: '6. 眼轴长度与眼底结构生物测量' },
    { key: 'anterior_iop_strabismus', title: '7. 眼压与斜视/屈光参差随访' },
    { key: 'parent_behavior_obs', title: '8. 家长日常视觉行为观察（表达面）' },
    { key: 'low_vision_school_rehab', title: '9. 低视力助视器与助学阅读适应' }
  ]

  var METRIC_DEFS = [
    /* 组 1：眼底筛查与 ICROP 分区分期原文（3 项 chartMode: 'dots' 离散节点） */
    {
      key: 'ICROP_STAGE_ZONE_GRADE',
      title: 'ICROP 眼底分区分期原文节点（0–3 级 · 离散散点）',
      shortTitle: 'ICROP分区分期',
      category: 'rop_screening_icrop',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#c05621',
      ctcaeTerm: 'ICROP3 Stage & Zone',
      note: '离散散点（0–3 级，仅对应报告原文节点，不连折线、不解释分期含义）：0=无ROP/已退行 · 1=1期分界线原文 · 2=2期嵴原文 · 3=3期伴视网膜外增殖或更高期原文。'
    },
    {
      key: 'PLUS_DISEASE_VASCULAR_GRADE',
      title: '后极部血管与附加病变原文节点（0–3 级 · 离散散点）',
      shortTitle: '附加病变节点',
      category: 'rop_screening_icrop',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#b83280',
      ctcaeTerm: 'Plus Disease Vascular Status',
      note: '离散散点（0–3 级，照眼底报告原文登记，不推算是否干预）：0=无附加病变 · 1=前附加病变（Pre-plus）原文 · 2=附加病变（Plus）原文 · 3=显著扩张迂曲/急进性原文登记。'
    },
    {
      key: 'PERIPHERAL_VASCULARIZATION_GRADE',
      title: '周边视网膜血管化推进节点（0–3 级 · 离散散点）',
      shortTitle: '周边血管化节点',
      category: 'rop_screening_icrop',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#0f766e',
      ctcaeTerm: 'Peripheral Retinal Vascularization',
      note: '离散散点（0–3 级，照眼底报告原文登记，不推算终止随访）：0=Ⅰ区未血管化 · 1=Ⅱ区血管化推进中 · 2=Ⅲ区周边血管化推进中 · 3=报告写明周边完全血管化/病变退行。'
    },

    /* 组 2：矫正胎龄与筛查随访节点 */
    {
      key: 'PMA_WEEKS',
      title: '检查当日矫正胎龄（PMA · 出生孕周 + 生后周数）',
      shortTitle: '矫正胎龄PMA',
      category: 'corrected_age_window',
      unit: '周',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#1e6091',
      ctcaeTerm: 'Postmenstrual Age',
      note: '按出生孕周 + 出生后天数做纯日期算术；国内 2014 筛查口径写明「生后 4–6 周或矫正胎龄 31–32 周开始」，两口径并列展示。'
    },
    {
      key: 'SCREENING_INTERVAL_DAYS',
      title: '历次眼底筛查实际复查间隔天数',
      shortTitle: '筛查间隔天数',
      category: 'corrected_age_window',
      unit: '天',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2b6cb0',
      ctcaeTerm: null,
      note: '根据家长抄录的两次门诊预约/筛查日期计算实际相隔天数；本台不拿分区分期去推算复查间隔。'
    },
    {
      key: 'OXYGEN_SUPPORT_DAYS',
      title: 'NICU 住院期间呼吸支持/吸氧累计天数',
      shortTitle: 'NICU吸氧天数',
      category: 'corrected_age_window',
      unit: '天',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#3182ce',
      ctcaeTerm: null,
      note: '抄自新生儿科出院小结的吸氧/无创或有创呼吸支持累计天数，用于复诊核对病史。'
    },

    /* 组 3：矫正月龄生长发育 */
    {
      key: 'WEIGHT_KG',
      title: '体重（矫正月龄口径记录）',
      shortTitle: '体重',
      category: 'infant_growth',
      unit: 'kg',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2f855a',
      ctcaeTerm: 'Body weight',
      note: '注明称重工具（NICU床旁秤 / 门诊婴儿秤 / 站秤）；本台不画百分位线、不判达标与否。'
    },
    {
      key: 'LENGTH_HEIGHT_CM',
      title: '身长／身高（卧位身长与站位身高拆组记录）',
      shortTitle: '身长/身高',
      category: 'infant_growth',
      unit: 'cm',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#38a169',
      ctcaeTerm: 'Length / Height',
      note: '2 岁前多为卧位身长、2 岁后转为站位身高；测量方式变化时在明细中注明，不跨方式硬算增速。'
    },
    {
      key: 'HEAD_CIRC_CM',
      title: '头围（矫正月龄口径记录）',
      shortTitle: '头围',
      category: 'infant_growth',
      unit: 'cm',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2c7a7b',
      ctcaeTerm: 'Head circumference',
      note: '早产儿出院后儿保与眼科随访常同步抄录头围，仅记录实测数值与日期。'
    },

    /* 组 4：散瞳验光与等效球镜 */
    {
      key: 'SE_OD_D',
      title: '右眼散瞳验光等效球镜（SE · OD）',
      shortTitle: '右眼等效球镜',
      category: 'refraction_se',
      unit: 'D',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#6b4c9a',
      ctcaeTerm: 'Spherical equivalent (OD)',
      note: '右眼与左眼分开记录，不合并为一个数；注明检影验光或电脑验光及是否散瞳。'
    },
    {
      key: 'SE_OS_D',
      title: '左眼散瞳验光等效球镜（SE · OS）',
      shortTitle: '左眼等效球镜',
      category: 'refraction_se',
      unit: 'D',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#805ad5',
      ctcaeTerm: 'Spherical equivalent (OS)',
      note: '左眼等效球镜度数（负值代表近视屈光度），纵向追踪屈光变化与屈光参差。'
    },
    {
      key: 'CYLINDER_OD_D',
      title: '右眼散光柱镜度数（CYL · OD）',
      shortTitle: '右眼散光柱镜',
      category: 'refraction_se',
      unit: 'D',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#553c9a',
      ctcaeTerm: null,
      note: '照验光单原样抄录柱镜度数（D），复诊时核对是否需调整镜片处方。'
    },

    /* 组 5：最佳矫正视力 */
    {
      key: 'BCVA_LOGMAR_OD',
      title: '右眼最佳矫正视力（BCVA · OD · logMAR）',
      shortTitle: '右眼视力OD',
      category: 'visual_acuity',
      unit: 'logMAR',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#1e5a8a',
      ctcaeTerm: 'Visual acuity (OD)',
      note: 'logMAR 口径（0.00≈小数 1.0，数值越小视力越好）；按同视力表（图形/儿童E字/ETDRS）记录，不跨表换算。'
    },
    {
      key: 'BCVA_LOGMAR_OS',
      title: '左眼最佳矫正视力（BCVA · OS · logMAR）',
      shortTitle: '左眼视力OS',
      category: 'visual_acuity',
      unit: 'logMAR',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2b6cb0',
      ctcaeTerm: 'Visual acuity (OS)',
      note: '左眼最佳矫正视力（logMAR）；婴幼儿尚无法查视力表时留空（NULL），不用 0 冒充。'
    },
    {
      key: 'DECIMAL_VA_OD',
      title: '右眼儿童视力表小数视力（OD · 原单抄录）',
      shortTitle: '右眼小数视力',
      category: 'visual_acuity',
      unit: '小数',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#3182ce',
      ctcaeTerm: null,
      note: '国内眼科门诊常见小数记录（如 0.25 / 0.40）；与 logMAR 分指标存放，不做自动换算。'
    },

    /* 组 6：眼轴长度与眼底结构生物测量 */
    {
      key: 'AXIAL_LENGTH_OD_MM',
      title: '右眼眼轴长度（Optical Biometry · OD）',
      shortTitle: '右眼眼轴长度',
      category: 'ocular_biometry',
      unit: 'mm',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#0d9488',
      ctcaeTerm: 'Axial length (OD)',
      note: '光学生物测量仪（IOLMaster / Lenstar）测得右眼眼轴长度（mm），学龄期近视随访常用客观指标。'
    },
    {
      key: 'AXIAL_LENGTH_OS_MM',
      title: '左眼眼轴长度（Optical Biometry · OS）',
      shortTitle: '左眼眼轴长度',
      category: 'ocular_biometry',
      unit: 'mm',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#14b8a6',
      ctcaeTerm: 'Axial length (OS)',
      note: '左眼眼轴长度（mm），与右眼并列记录以便复诊观察双眼对称性。'
    },
    {
      key: 'OCT_CMT_OD_UM',
      title: '右眼黄斑中心凹厚度（SD-OCT CMT · OD）',
      shortTitle: '右眼OCT-CMT',
      category: 'ocular_biometry',
      unit: 'μm',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#7c3aed',
      ctcaeTerm: null,
      note: '学龄期配合 SD-OCT 检查时抄录黄斑中心凹视网膜厚度（μm）及中心凹发育形态原话。'
    },

    /* 组 7：眼压与斜视/屈光参差随访 */
    {
      key: 'IOP_OD_MMHG',
      title: '右眼眼压（IOP · OD）',
      shortTitle: '右眼眼压',
      category: 'anterior_iop_strabismus',
      unit: 'mmHg',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#b7791f',
      ctcaeTerm: 'Intraocular pressure (OD)',
      note: '注明回弹式眼压计（iCare）或非接触眼压计（NCT）及患儿测量时配合状态。'
    },
    {
      key: 'IOP_OS_MMHG',
      title: '左眼眼压（IOP · OS）',
      shortTitle: '左眼眼压',
      category: 'anterior_iop_strabismus',
      unit: 'mmHg',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#d69e2e',
      ctcaeTerm: 'Intraocular pressure (OS)',
      note: '左眼眼压实测值（mmHg），同测量方式下纵向记录。'
    },

    /* 组 8：家长日常视觉行为观察（表达面） */
    {
      key: 'EYE_RUB_DAYS_30D',
      title: '近 30 天明显揉眼或户外眯眼观察天数',
      shortTitle: '30天揉眼眯眼',
      category: 'parent_behavior_obs',
      unit: '天/30天',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#dd6b20',
      ctcaeTerm: null,
      note: '家长表达面客观计数：记录近 30 天出现明显揉眼、歪头看物或晴天眯眼的天数，与检查面并置不写因果。'
    },
    {
      key: 'TRACKING_ANGLE_DEG',
      title: '婴幼儿红球追视范围家长观察估读',
      shortTitle: '红球追视范围',
      category: 'parent_behavior_obs',
      unit: '°',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#c05621',
      ctcaeTerm: null,
      note: '仅作家长日常陪伴互动中的行为记录（如左右各 90° ≈ 180°），非眼科定量检查。'
    },

    /* 组 9：低视力助视器与助学阅读适应 */
    {
      key: 'READING_DIST_CM',
      title: '学龄期读写/看书习惯距离观察',
      shortTitle: '读写习惯距离',
      category: 'low_vision_school_rehab',
      unit: 'cm',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2d7d6b',
      ctcaeTerm: null,
      note: '家长观察孩子在桌面阅读架与台灯下写作业、读课本时的眼书距离（cm）。'
    },
    {
      key: 'REHAB_AID_ACTIVE_COUNT',
      title: '当前在用低视力辅具与助学便利项数',
      shortTitle: '在用助学辅具',
      category: 'low_vision_school_rehab',
      unit: '项',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#1e6091',
      ctcaeTerm: null,
      note: '统计当前实际在用的助视器、大字教材、教室前排座位、阅读架台灯等支持条目数，不打分不排序。'
    }
  ]

  var TRIAL_SAMPLES = [
    {
      nctId: 'NCT02375971',
      recordId: 'CTGOV:NCT02375971',
      title: '雷珠单抗玻璃体腔注射对比激光光凝用于早产儿视网膜病（ROP）的国际多中心 III 期随机对照研究（RAINBOW）',
      fullTitle: 'Randomized, Controlled Study Evaluating the Efficacy and Safety of Ranibizumab Compared With Laser Therapy for the Treatment of Infants Born Prematurely With Retinopathy of Prematurity (RAINBOW)',
      conditions: ['Retinopathy of Prematurity (ROP)', 'Zone I or Posterior Zone II ROP'],
      interventions: ['Anti-VEGF Intravitreal Injection vs Laser Photocoagulation'],
      studyType: 'INTERVENTIONAL',
      rawStudyType: 'INTERVENTIONAL',
      phase: 'PHASE3',
      overallStatus: 'COMPLETED（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isRopSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT02375971'
    },
    {
      nctId: 'NCT04004208',
      recordId: 'CTGOV:NCT04004208',
      title: '阿柏西普玻璃体腔注射对比激光光凝治疗早产儿视网膜病（ROP）的 III 期研究及 5 年长期扩展随访（FIREFLEYE）',
      fullTitle: 'A Phase 3 Randomized, Open-Label, Multi-Center Study to Assess the Efficacy, Safety, and Tolerability of Intravitreal Aflibercept Compared to Laser Photocoagulation in Patients With Retinopathy of Prematurity (FIREFLEYE)',
      conditions: ['Retinopathy of Prematurity (ROP)', 'Aggressive ROP (AROP)', 'Plus Disease'],
      interventions: ['Anti-VEGF Intravitreal Injection vs Laser Photocoagulation'],
      studyType: 'INTERVENTIONAL',
      rawStudyType: 'INTERVENTIONAL',
      phase: 'PHASE3',
      overallStatus: 'COMPLETED（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isRopSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT04004208'
    },
    {
      nctId: 'NCT04917185',
      recordId: 'CTGOV:NCT04917185',
      title: '广角眼底照相（RetCam）远程会诊与 ICROP3 标准筛查在早产儿视网膜病（ROP）多中心队列中的观察研究',
      fullTitle: 'Multicenter Observational Study of Wide-Field Digital Fundus Imaging (RetCam) Telemedicine Screening and ICROP3 Classification in Premature Infants With Retinopathy of Prematurity',
      conditions: ['Retinopathy of Prematurity (ROP)', 'ICROP3 Screening'],
      interventions: ['Observational Wide-Field Fundus Screening & ICROP3 Staging Registry'],
      studyType: 'OBSERVATIONAL',
      rawStudyType: 'OBSERVATIONAL',
      phase: 'PROSPECTIVE',
      overallStatus: 'RECRUITING（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isRopSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT04917185'
    },
    {
      nctId: 'NCT05841290',
      recordId: 'CTGOV:NCT05841290',
      title: '中国早产儿视网膜病（ROP）学龄期屈光参差、斜弱视与低视力助学康复多中心长期登记队列',
      fullTitle: 'China Multicenter Registry of School-Age Refractive Error, Axial Length, Strabismus and Low Vision Rehabilitation Support in Children With History of Retinopathy of Prematurity (ROP)',
      conditions: ['Retinopathy of Prematurity (ROP)', 'School-Age Refractive Error', 'Pediatric Low Vision Rehabilitation'],
      interventions: ['Observational Cycloplegic Refraction, Axial Biometry & Low Vision Aid Registry'],
      studyType: 'OBSERVATIONAL',
      rawStudyType: 'OBSERVATIONAL',
      phase: 'REGISTRY',
      overallStatus: 'RECRUITING（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isRopSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT05841290'
    }
  ]

  var profiles = [
    {
      id: 'profile-a',
      name: '陈小安',
      ageYears: 0,
      isDemo: true,
      tag: '出生 2 个月 · 男 · 孕 28+3 周 / 1050g · 母亲陈静代记',
      headline: '急性期筛查与抗 VEGF 术后长程随访期：已按双口径登记首次眼底筛查窗口，完整照抄 4 次眼底分区分期原文（右眼Ⅱ区 3 期伴前附加病变术后周边血管化推进中），同步按矫正月龄记录体重、卧位身长与头围。',
      anchorDate: '2026-09-19',
      anchorLabel: '患儿出生日',
      actionPlan: '医生口头与预约单原话照录：按期复查广角眼底照相（下次 2026-12-05，关注 PMA 45–55 周长程随访窗）；散瞳后 4 小时内遵医嘱暂停喂奶；如出现白瞳、明显斜视或眼睑明显红肿分泌物增多，请立即眼科急诊。（家长当场抄录，非系统生成）',
      dashKeys: ['ICROP_STAGE_ZONE_GRADE', 'PLUS_DISEASE_VASCULAR_GRADE', 'PERIPHERAL_VASCULARIZATION_GRADE', 'WEIGHT_KG'],
      ropBirth: {
        birthDate: '2026-09-19',
        gestationalWeeksText: '28 周 + 3 天（极早产儿）',
        birthWeightG: 1050,
        oxygenHistoryText: 'NICU 住院期间累计呼吸支持/吸氧 35 天（无创 CPAP 21 天 + 低流量鼻导管 14 天），住院期间目标 SpO2 90%–94% 区间达标率记录 91.2%。',
        screeningCriteriaText: '出生体重 < 2000 g，或出生孕周 < 32 周 → 纳入眼底筛查随访（抄自出院小结）。',
        firstScreenWindowText: '口径①生后 4–6 周：2026-10-17 至 2026-10-31 ｜ 口径②矫正胎龄 31–32 周：2026-10-07 至 2026-10-14（双口径并列换算，实际首筛按医生安排于 2026-10-18 完成）。',
        stopCriteriaText: '尚未达到终止急性期眼底筛查的书面口径（报告尚未写明周边完全血管化）。',
        recorderRoleText: '母亲陈静（代记）',
        reportOrg: '示例儿童医学中心 新生儿科 NICU / 眼科 ROP 专病门诊',
        reportRef: 'NICU-2026-0919-DEMO',
        stageTrackLabel: '急性期筛查 · 抗 VEGF 术后长程随访'
      },
      fundusScreenings: [
        {
          screenedOn: '2026-10-18',
          pmaWeeksText: '矫正胎龄 32 周 + 4 天',
          examMethod: 'NICU 床旁广角眼底照相（RetCam）',
          zoneVerbatimText: '双眼 Ⅱ区（后部）',
          stageVerbatimText: '双眼 1 期（可见分界线）',
          plusVerbatimText: '双眼无附加病变',
          icropStageZoneGrade: 1,
          plusDiseaseVascularGrade: 0,
          peripheralVascularizationGrade: 1,
          fullReportVerbatim: '双眼：Ⅱ区，1 期，无附加病变，颞侧周边视网膜血管尚未到达锯齿缘。',
          nextScreenDate: '2026-11-01',
          org: '示例儿童医学中心 眼科 ROP 专病门诊',
          note: '首筛于生后 4 周完成，家长照报告逐字抄录'
        },
        {
          screenedOn: '2026-11-01',
          pmaWeeksText: '矫正胎龄 34 周 + 4 天',
          examMethod: '散瞳后间接检眼镜 + RetCam 广角眼底照相',
          zoneVerbatimText: '右眼 Ⅱ区 / 左眼 Ⅱ区',
          stageVerbatimText: '右眼 2 期 / 左眼 1 期',
          plusVerbatimText: '双眼无附加病变',
          icropStageZoneGrade: 2,
          plusDiseaseVascularGrade: 0,
          peripheralVascularizationGrade: 1,
          fullReportVerbatim: '右眼：Ⅱ区，2 期（可见嵴），无附加病变；左眼：Ⅱ区，1 期，无附加病变。',
          nextScreenDate: '2026-11-14',
          org: '示例儿童医学中心 眼科 ROP 专病门诊',
          note: '医生预约 2 周后复查眼底'
        },
        {
          screenedOn: '2026-11-14',
          pmaWeeksText: '矫正胎龄 36 周 + 3 天',
          examMethod: '散瞳后间接检眼镜 + RetCam 广角眼底照相',
          zoneVerbatimText: '右眼 Ⅱ区 / 左眼 Ⅱ区',
          stageVerbatimText: '右眼 3 期 / 左眼 2 期',
          plusVerbatimText: '右眼伴前附加病变（Pre-plus） / 左眼无附加病变',
          icropStageZoneGrade: 3,
          plusDiseaseVascularGrade: 1,
          peripheralVascularizationGrade: 1,
          fullReportVerbatim: '右眼：Ⅱ区，3 期（嵴伴视网膜外纤维血管增殖），伴后极部血管轻度迂曲（Pre-plus）；左眼：Ⅱ区，2 期，无附加病变。',
          nextScreenDate: '2026-11-26',
          org: '示例儿童医学中心 眼科 ROP 专病门诊',
          note: '家长照门诊报告原文抄录，随后于 2026-11-16 办理右眼手术登记'
        },
        {
          screenedOn: '2026-11-26',
          pmaWeeksText: '矫正胎龄 38 周 + 1 天',
          examMethod: '散瞳后间接检眼镜 + RetCam 广角眼底照相',
          zoneVerbatimText: '右眼 Ⅱ区向Ⅲ区过渡 / 左眼 Ⅱ区',
          stageVerbatimText: '右眼 3 期嵴较前平伏 / 左眼 1 期',
          plusVerbatimText: '双眼无附加病变（后极部血管迂曲较前减轻）',
          icropStageZoneGrade: 2,
          plusDiseaseVascularGrade: 0,
          peripheralVascularizationGrade: 2,
          fullReportVerbatim: '右眼：术后复查，Ⅱ区嵴较前平伏，血管向前推进，周边无血管区约 3.5 PD，无附加病变；左眼：Ⅱ区，1 期，无附加病变。',
          nextScreenDate: '2026-12-05',
          org: '示例儿童医学中心 眼科 ROP 专病门诊',
          note: '医生口头交代抗 VEGF 术后需坚持长程复查至周边完全血管化'
        }
      ],
      treatments: [
        {
          courseKind: 'anti_vegf_injection',
          title: '右眼玻璃体腔抗 VEGF 注射',
          regimenText: '照手术记录原文抄录：于 2026-11-16 在表面麻醉下行右眼玻璃体腔抗血管内皮生长因子注射术（本台不记录药名与剂量，以手术记录原件为准）。',
          startDate: '2026-11-16',
          endDate: '2026-11-16',
          eyeLaterality: '右眼',
          followUpIntervalNote: '术后第 1 周、第 2 周按预约单复查眼底，并持续追踪至 PMA 45–55 周以上',
          schoolEnvNote: '居家照护注意眼周清洁，按出院医嘱滴用术后抗感染滴眼液',
          statusText: '术后长程随访中',
          org: '示例儿童医学中心 眼科手术室',
          note: '仅记录术式类别与日期'
        }
      ],
      parentObservations: [
        {
          observedOn: '2026-11-01',
          sceneKind: 'visual_tracking',
          behaviorSummary: '醒着时能短时注视妈妈人脸及黑白卡约 60°，未见明显斜视，偶有轻揉眼。',
          trackingNote: '红球缓慢移动追视约 60°',
          strabismusNote: '未见明显眼位偏斜',
          eyeRubbingNote: '困倦时偶有揉眼',
          photophobiaNote: '室内柔和灯光下不怕光',
          pairedExamNote: '同期 2026-11-01 报告原文：右眼 Ⅱ区 2 期、左眼 Ⅱ区 1 期，无附加病变（并列展示，不作因果推断）',
          recorderRole: '母亲陈静（代记）',
          org: '家长日常观察',
          note: ''
        },
        {
          observedOn: '2026-11-26',
          sceneKind: 'visual_tracking',
          behaviorSummary: '能追视红球左右各 70°（合计约 140°），听声音会转头找人；术后散瞳当天略烦躁，次日吃奶恢复如常。',
          trackingNote: '红球追视范围约 140°',
          strabismusNote: '未见',
          eyeRubbingNote: '近 30 天偶有揉眼记录 3 天',
          photophobiaNote: '外出遮阳棚下无明显眯眼',
          pairedExamNote: '同期 2026-11-26 报告原文：右眼嵴较前平伏、周边血管向前推进、无附加病变（并列展示，不作因果推断）',
          recorderRole: '母亲陈静（代记）',
          org: '家长日常观察',
          note: ''
        }
      ],
      growthLogs: [
        { measuredOn: '2026-09-19', correctedAgeText: '胎龄 28周+3', chronoAgeText: '出生当天', weightKg: 1.05, lengthCm: 36.5, lengthMode: '卧位身长', headCircCm: 25.5, scaleDevice: 'NICU 床旁秤', org: '示例儿童医学中心 新生儿科', note: '出生基线' },
        { measuredOn: '2026-10-18', correctedAgeText: '矫正胎龄 32周+4', chronoAgeText: '生后 29 天', weightKg: 1.58, lengthCm: 40.2, lengthMode: '卧位身长', headCircCm: 28.4, scaleDevice: 'NICU 暖箱秤', org: '示例儿童医学中心 新生儿科', note: '首次眼底筛查当天' },
        { measuredOn: '2026-11-01', correctedAgeText: '矫正胎龄 34周+4', chronoAgeText: '生后 43 天', weightKg: 2.02, lengthCm: 43.0, lengthMode: '卧位身长', headCircCm: 30.2, scaleDevice: '门诊婴儿秤', org: '示例儿童医学中心 儿保科', note: '出院后首次复秤' },
        { measuredOn: '2026-11-14', correctedAgeText: '矫正胎龄 36周+3', chronoAgeText: '生后 56 天', weightKg: 2.48, lengthCm: 45.2, lengthMode: '卧位身长', headCircCm: 31.8, scaleDevice: '门诊婴儿秤', org: '示例儿童医学中心 儿保科', note: '' },
        { measuredOn: '2026-11-26', correctedAgeText: '矫正胎龄 38周+1', chronoAgeText: '生后 68 天', weightKg: 2.85, lengthCm: 47.4, lengthMode: '卧位身长', headCircCm: 33.1, scaleDevice: '门诊婴儿秤', org: '示例儿童医学中心 儿保科', note: '同台门诊婴儿秤测量' }
      ],
      refractionExams: [],
      schoolAids: [],
      labs: [
        /* ICROP 离散散点（3 项 dots） */
        { metricKey: 'ICROP_STAGE_ZONE_GRADE', date: '2026-10-18', carePhase: '急性期眼底筛查', value: 1, unit: '级', method: '床旁RetCam', org: '示例儿童医学中心', note: '双眼 Ⅱ区 1 期' },
        { metricKey: 'ICROP_STAGE_ZONE_GRADE', date: '2026-11-01', carePhase: '急性期眼底筛查', value: 2, unit: '级', method: '间接检眼镜+RetCam', org: '示例儿童医学中心', note: '右眼 Ⅱ区 2 期 / 左眼 1 期' },
        { metricKey: 'ICROP_STAGE_ZONE_GRADE', date: '2026-11-14', carePhase: '急性期眼底筛查', value: 3, unit: '级', method: '间接检眼镜+RetCam', org: '示例儿童医学中心', note: '右眼 Ⅱ区 3 期' },
        { metricKey: 'ICROP_STAGE_ZONE_GRADE', date: '2026-11-26', carePhase: '术后眼底复查', value: 2, unit: '级', method: '间接检眼镜+RetCam', org: '示例儿童医学中心', note: '右眼术后嵴较前平伏' },

        { metricKey: 'PLUS_DISEASE_VASCULAR_GRADE', date: '2026-10-18', carePhase: '急性期眼底筛查', value: 0, unit: '级', method: '床旁RetCam', org: '示例儿童医学中心', note: '无附加病变' },
        { metricKey: 'PLUS_DISEASE_VASCULAR_GRADE', date: '2026-11-01', carePhase: '急性期眼底筛查', value: 0, unit: '级', method: '间接检眼镜+RetCam', org: '示例儿童医学中心', note: '无附加病变' },
        { metricKey: 'PLUS_DISEASE_VASCULAR_GRADE', date: '2026-11-14', carePhase: '急性期眼底筛查', value: 1, unit: '级', method: '间接检眼镜+RetCam', org: '示例儿童医学中心', note: '右眼伴前附加病变 Pre-plus' },
        { metricKey: 'PLUS_DISEASE_VASCULAR_GRADE', date: '2026-11-26', carePhase: '术后眼底复查', value: 0, unit: '级', method: '间接检眼镜+RetCam', org: '示例儿童医学中心', note: '后极部血管迂曲减轻' },

        { metricKey: 'PERIPHERAL_VASCULARIZATION_GRADE', date: '2026-10-18', carePhase: '急性期眼底筛查', value: 1, unit: '级', method: '床旁RetCam', org: '示例儿童医学中心', note: 'Ⅱ区血管化推进中' },
        { metricKey: 'PERIPHERAL_VASCULARIZATION_GRADE', date: '2026-11-01', carePhase: '急性期眼底筛查', value: 1, unit: '级', method: '间接检眼镜+RetCam', org: '示例儿童医学中心', note: 'Ⅱ区周边未完全血管化' },
        { metricKey: 'PERIPHERAL_VASCULARIZATION_GRADE', date: '2026-11-14', carePhase: '急性期眼底筛查', value: 1, unit: '级', method: '间接检眼镜+RetCam', org: '示例儿童医学中心', note: 'Ⅱ区 3 期' },
        { metricKey: 'PERIPHERAL_VASCULARIZATION_GRADE', date: '2026-11-26', carePhase: '术后眼底复查', value: 2, unit: '级', method: '间接检眼镜+RetCam', org: '示例儿童医学中心', note: '血管向Ⅲ区推进，无血管区约 3.5 PD' },

        /* 矫正胎龄与筛查节点 */
        { metricKey: 'PMA_WEEKS', date: '2026-10-18', carePhase: '急性期眼底筛查', value: 32.6, unit: '周', method: '日期算术', org: '母亲陈静代记', note: '32周+4天' },
        { metricKey: 'PMA_WEEKS', date: '2026-11-01', carePhase: '急性期眼底筛查', value: 34.6, unit: '周', method: '日期算术', org: '母亲陈静代记', note: '34周+4天' },
        { metricKey: 'PMA_WEEKS', date: '2026-11-14', carePhase: '急性期眼底筛查', value: 36.4, unit: '周', method: '日期算术', org: '母亲陈静代记', note: '36周+3天' },
        { metricKey: 'PMA_WEEKS', date: '2026-11-26', carePhase: '术后眼底复查', value: 38.1, unit: '周', method: '日期算术', org: '母亲陈静代记', note: '38周+1天' },

        { metricKey: 'SCREENING_INTERVAL_DAYS', date: '2026-11-01', carePhase: '急性期眼底筛查', value: 14, unit: '天', method: '门诊预约间隔', org: '母亲陈静代记', note: '较 10-18 隔 14 天' },
        { metricKey: 'SCREENING_INTERVAL_DAYS', date: '2026-11-14', carePhase: '急性期眼底筛查', value: 13, unit: '天', method: '门诊预约间隔', org: '母亲陈静代记', note: '较 11-01 隔 13 天' },
        { metricKey: 'SCREENING_INTERVAL_DAYS', date: '2026-11-26', carePhase: '术后眼底复查', value: 10, unit: '天', method: '术后复查间隔', org: '母亲陈静代记', note: '术后第 10 天复查' },

        { metricKey: 'OXYGEN_SUPPORT_DAYS', date: '2026-10-24', carePhase: 'NICU出院小结', value: 35, unit: '天', method: '出院记录抄录', org: '示例儿童医学中心', note: 'CPAP 21天 + 鼻导管 14天' },

        /* 生长发育 */
        { metricKey: 'WEIGHT_KG', date: '2026-09-19', carePhase: '出生基线', value: 1.05, unit: 'kg', method: 'NICU床旁秤', org: '示例儿童医学中心', note: '出生体重' },
        { metricKey: 'WEIGHT_KG', date: '2026-10-18', carePhase: 'NICU住院期', value: 1.58, unit: 'kg', method: 'NICU暖箱秤', org: '示例儿童医学中心', note: '' },
        { metricKey: 'WEIGHT_KG', date: '2026-11-01', carePhase: '出院随访', value: 2.02, unit: 'kg', method: '门诊婴儿秤', org: '示例儿童医学中心', note: '' },
        { metricKey: 'WEIGHT_KG', date: '2026-11-14', carePhase: '门诊复查', value: 2.48, unit: 'kg', method: '门诊婴儿秤', org: '示例儿童医学中心', note: '' },
        { metricKey: 'WEIGHT_KG', date: '2026-11-26', carePhase: '术后随访', value: 2.85, unit: 'kg', method: '门诊婴儿秤', org: '示例儿童医学中心', note: '' },

        { metricKey: 'LENGTH_HEIGHT_CM', date: '2026-09-19', carePhase: '出生基线', value: 36.5, unit: 'cm', method: '卧位身长', org: '示例儿童医学中心', note: '' },
        { metricKey: 'LENGTH_HEIGHT_CM', date: '2026-10-18', carePhase: 'NICU住院期', value: 40.2, unit: 'cm', method: '卧位身长', org: '示例儿童医学中心', note: '' },
        { metricKey: 'LENGTH_HEIGHT_CM', date: '2026-11-01', carePhase: '出院随访', value: 43.0, unit: 'cm', method: '卧位身长', org: '示例儿童医学中心', note: '' },
        { metricKey: 'LENGTH_HEIGHT_CM', date: '2026-11-26', carePhase: '术后随访', value: 47.4, unit: 'cm', method: '卧位身长', org: '示例儿童医学中心', note: '' },

        { metricKey: 'HEAD_CIRC_CM', date: '2026-09-19', carePhase: '出生基线', value: 25.5, unit: 'cm', method: '软尺测量', org: '示例儿童医学中心', note: '' },
        { metricKey: 'HEAD_CIRC_CM', date: '2026-11-01', carePhase: '出院随访', value: 30.2, unit: 'cm', method: '软尺测量', org: '示例儿童医学中心', note: '' },
        { metricKey: 'HEAD_CIRC_CM', date: '2026-11-26', carePhase: '术后随访', value: 33.1, unit: 'cm', method: '软尺测量', org: '示例儿童医学中心', note: '' },

        /* 家长行为观察 */
        { metricKey: 'EYE_RUB_DAYS_30D', date: '2026-11-01', carePhase: '家长日常观察', value: 2, unit: '天/30天', method: '家长观察', org: '母亲陈静代记', note: '' },
        { metricKey: 'EYE_RUB_DAYS_30D', date: '2026-11-26', carePhase: '家长日常观察', value: 3, unit: '天/30天', method: '家长观察', org: '母亲陈静代记', note: '' },
        { metricKey: 'TRACKING_ANGLE_DEG', date: '2026-11-01', carePhase: '家长日常观察', value: 60, unit: '°', method: '红球追视', org: '母亲陈静代记', note: '' },
        { metricKey: 'TRACKING_ANGLE_DEG', date: '2026-11-26', carePhase: '家长日常观察', value: 140, unit: '°', method: '红球追视', org: '母亲陈静代记', note: '' }
      ],
      meds: [
        { name: '术后滴眼液（照出院处方抄录）', schedule: '每日按眼科术后医嘱滴右眼（以处方为准，不在此写药名剂量）', since: '2026-11-16', note: '复诊时带瓶核对停用日期' }
      ],
      visitPrep: [
        { kind: 'question', content: '报告上写右眼「Ⅱ区向Ⅲ区过渡、周边无血管区约 3.5 PD」，能指着眼底照片帮我讲一遍血管长到哪了吗？', sourceRef: '2026-11-26 眼底筛查报告原文', addedOn: '2026-11-26', answeredOn: null },
        { kind: 'question', content: '抗 VEGF 术后听说要随访到矫正胎龄 45–55 周以上，接下来复查的日期是我按预约单 12-05 来吗？', sourceRef: '抗 VEGF 术后长程随访窗', addedOn: '2026-11-26', answeredOn: null },
        { kind: 'bring_item', content: '携带材料：NICU 出院记录（含孕周 28+3 周/出生体重 1050g/吸氧 35 天）、历次 4 份眼底筛查报告、手术记录复印件、预约单与喂奶保温具', sourceRef: '复诊必带清单', addedOn: '2026-11-27', answeredOn: null }
      ],
      feelings: [
        { kind: 'screening_stress', notedOn: '2026-11-16', topic: '眼底散瞳检查与注药当天很心疼', body: '宝宝才两斤多就要撑开眼睑检查和进手术室，在候诊区忍不住一直掉眼泪。记在这里给自己留个出口，不放进给医生看的整理页。', author: '母亲陈静（代记）', private: true }
      ],
      reports: [
        { reportKey: 'RPT-A-01', title: 'NICU 新生儿出院小结（出生孕周/体重/吸氧史）', kind: 'NICU出院记录', reportedOn: '2026-10-24', sourceState: '原件已登记', keyFinding: '胎龄 28+3 周，出生体重 1050g，累计吸氧 35 天，嘱眼科 ROP 专病门诊定期随访。' },
        { reportKey: 'RPT-A-02', title: '第 3 次眼底筛查报告（2026-11-14）', kind: '眼底筛查报告', reportedOn: '2026-11-14', sourceState: '原件已登记', keyFinding: '右眼：Ⅱ区，3 期，伴前附加病变（Pre-plus）；左眼：Ⅱ区，2 期，无附加病变。' },
        { reportKey: 'RPT-A-03', title: '术后第 10 天眼底复查报告（2026-11-26）', kind: '眼底筛查报告', reportedOn: '2026-11-26', sourceState: '原件已登记', keyFinding: '右眼嵴较前平伏，血管向前推进，周边无血管区约 3.5 PD，双眼无附加病变。' }
      ],
      docs: [
        { name: '2026-10-24_NICU出院记录.pdf', docType: '出院小结原件', docDate: '2026-10-24', state: '已核对' },
        { name: '2026-11-14_RetCam眼底照相报告.pdf', docType: '眼底筛查报告', docDate: '2026-11-14', state: '已核对' },
        { name: '2026-11-16_眼科手术记录复印件.pdf', docType: '手术记录原件', docDate: '2026-11-16', state: '已登记' },
        { name: '2026-11-26_术后眼底复查报告.pdf', docType: '眼底筛查报告', docDate: '2026-11-26', state: '已核对' }
      ],
      hospitals: [
        { name: '示例儿童医学中心', dept: '眼科 ROP 专病门诊 / 新生儿随访门诊', contact: '每周二、周四上午散瞳眼底筛查（提前 1 小时报到散瞳）' }
      ],
      savedTrials: [
        { nctId: 'NCT04917185', recordId: 'CTGOV:NCT04917185', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' }
      ]
    },
    {
      id: 'profile-b',
      name: '苏小萌',
      ageYears: 7,
      isDemo: true,
      tag: '7 岁 3 个月 · 女 · 孕 27+2 周 / 950g · 父亲苏健代记',
      headline: '学龄期长期视觉与低视力助学随访：婴儿期曾因双眼Ⅱ区 3 期伴附加病变行双眼周边激光光凝并完成病变退行；目前每半年复查散瞳验光（高度近视与屈光参差）、眼轴长度与 SD-OCT，并维护 4 项在用低视力助学与教室适配清单。',
      anchorDate: '2019-08-14',
      anchorLabel: '患儿出生日',
      actionPlan: '医生口头与预约单原话照录：坚持全天戴镜；每半年复查散瞳验光、眼轴与眼底周边陈旧灶（下次 2026-12-09）；支持向学校沟通大字教材与第一排座位；如出现突发视力下降、眼前黑影飘动增多、闪光感或眼痛，立即眼科急诊。（家长抄录，非系统生成）',
      dashKeys: ['SE_OD_D', 'BCVA_LOGMAR_OD', 'AXIAL_LENGTH_OD_MM', 'ICROP_STAGE_ZONE_GRADE'],
      ropBirth: {
        birthDate: '2019-08-14',
        gestationalWeeksText: '27 周 + 2 天（超早产儿）',
        birthWeightG: 950,
        oxygenHistoryText: '2019 年 NICU 住院 58 天，曾行有创/无创呼吸支持及吸氧 46 天（抄自 2019 年出院记录）。',
        screeningCriteriaText: '出生体重 < 2000 g，或出生孕周 < 32 周 → 纳入眼底筛查随访（2019 年出院记录）。',
        firstScreenWindowText: '2019-09-03 床旁首次眼底筛查（矫正胎龄 30 周+2 天），2019-12 急性期干预后持续随访。',
        stopCriteriaText: '报告原文：「双眼病变退行，无活动性病变，转入长期屈光、眼轴与低视力门诊随访」（2021-03 复查报告）。',
        recorderRoleText: '父亲苏健（代记）',
        reportOrg: '示例儿童医学中心 眼科低视力门诊 + 视光中心',
        reportRef: 'ROP-2019-0814-DEMO',
        stageTrackLabel: '学龄期长期随访 · 高度近视与低视力助学'
      },
      fundusScreenings: [
        {
          screenedOn: '2019-09-03',
          pmaWeeksText: '矫正胎龄 30 周 + 2 天',
          examMethod: 'NICU 床旁广角眼底照相',
          zoneVerbatimText: '双眼 Ⅰ区',
          stageVerbatimText: '双眼 1 期',
          plusVerbatimText: '无附加病变',
          icropStageZoneGrade: 1,
          plusDiseaseVascularGrade: 0,
          peripheralVascularizationGrade: 0,
          fullReportVerbatim: '双眼：Ⅰ区，1 期，无附加病变。（2019 年纸质报告家长补录）',
          nextScreenDate: '2019-09-10',
          org: '示例儿童医学中心 新生儿科（床旁）',
          note: '早产期基线'
        },
        {
          screenedOn: '2019-12-24',
          pmaWeeksText: '矫正胎龄 46 周 + 3 天',
          examMethod: '散瞳后间接检眼镜',
          zoneVerbatimText: '右眼 Ⅱ区 / 左眼 Ⅱ区',
          stageVerbatimText: '右眼 3 期 / 左眼 3 期',
          plusVerbatimText: '双眼伴附加病变（Plus）',
          icropStageZoneGrade: 3,
          plusDiseaseVascularGrade: 2,
          peripheralVascularizationGrade: 1,
          fullReportVerbatim: '双眼：Ⅱ区，3 期，伴附加病变（Plus），建议尽快安排双眼激光光凝术。',
          nextScreenDate: '2020-01-07',
          org: '示例儿童医学中心 眼科',
          note: '随后行双眼周边视网膜激光光凝'
        },
        {
          screenedOn: '2021-03-16',
          pmaWeeksText: '实足 1 岁 7 个月',
          examMethod: '散瞳后间接检眼镜 + 验光',
          zoneVerbatimText: '颞侧周边（原文表述）',
          stageVerbatimText: '病变退行（原文表述）',
          plusVerbatimText: '无活动性附加病变',
          icropStageZoneGrade: 0,
          plusDiseaseVascularGrade: 0,
          peripheralVascularizationGrade: 3,
          fullReportVerbatim: '双眼：病变退行，周边可见激光斑及陈旧性纤维增殖残留，视网膜平伏在位，无活动性病变。',
          nextScreenDate: '2022-03-15',
          org: '示例儿童医学中心 眼科',
          note: '转入长期屈光与弱视随访'
        },
        {
          screenedOn: '2026-06-10',
          pmaWeeksText: '实足 6 岁 9 个月',
          examMethod: '广角眼底复查 + 散瞳验光 + SD-OCT',
          zoneVerbatimText: '周边激光斑区稳定',
          stageVerbatimText: '陈旧性病变稳定（未写急性分期）',
          plusVerbatimText: '无附加病变',
          icropStageZoneGrade: 0,
          plusDiseaseVascularGrade: 0,
          peripheralVascularizationGrade: 3,
          fullReportVerbatim: '双眼：视网膜在位，周边激光光凝斑色素沉着稳定，颞侧见陈旧性增殖灶，黄斑中心凹轮廓尚可。',
          nextScreenDate: '2026-12-09',
          org: '示例儿童医学中心 眼科低视力门诊',
          note: '下次低视力与屈光复查 2026-12-09'
        }
      ],
      treatments: [
        {
          courseKind: 'laser_photocoagulation',
          title: '双眼周边视网膜激光光凝',
          regimenText: '照 2019-12-26 手术记录原文抄录：全麻下行双眼周边无血管区视网膜激光光凝术（术式原文照抄）。',
          startDate: '2019-12-26',
          endDate: '2019-12-26',
          eyeLaterality: '双眼',
          followUpIntervalNote: '术后按眼科随访至病变完全退行',
          schoolEnvNote: '—',
          statusText: '已完成',
          org: '示例儿童医学中心 眼科手术室',
          note: ''
        },
        {
          courseKind: 'optical_correction',
          title: '框架眼镜全天配戴（屈光矫正）',
          regimenText: '照视光中心配镜单抄录：2023-08 首次配镜，2025-08 与 2026-06 按散瞳验光更新镜片处方（具体度数见验光轨道）。',
          startDate: '2023-08-22',
          endDate: null,
          eyeLaterality: '双眼',
          followUpIntervalNote: '每 6 个月散瞳验光并核对镜架瞳距',
          schoolEnvNote: '体育课加配硅胶防滑耳勾',
          statusText: '在用中',
          org: '示例儿童医学中心 视光中心',
          note: ''
        },
        {
          courseKind: 'low_vision_rehab',
          title: '小学低视力助视器与教室适配',
          regimenText: '配合学校资源教室与低视力门诊启用远用望远镜助视器、大字课本、第一排中央座位及 1000 lx 可调台灯阅读架。',
          startDate: '2024-09-01',
          endDate: null,
          eyeLaterality: '双眼',
          followUpIntervalNote: '每学期开学前与班主任及资源教室沟通座位与试卷字号',
          schoolEnvNote: '教室第一排中央 + 桌面阅读架 + 防眩光台灯',
          statusText: '在用中',
          org: '示例小学资源教室 + 低视力门诊',
          note: ''
        }
      ],
      parentObservations: [
        {
          observedOn: '2024-08-20',
          sceneKind: 'classroom_reading',
          behaviorSummary: '看电视会自觉往前凑到 1 米内，疲劳时偶有轻度内斜视（检查单写 +8 PD），每天数次揉眼。',
          trackingNote: '看黑板需坐第一排',
          strabismusNote: '疲劳时偶见轻度内斜',
          eyeRubbingNote: '每天数次揉眼',
          photophobiaNote: '晴天户外眯眼',
          pairedExamNote: '同期 2024-08-20 验光：OD SE -5.75 D / OS SE -4.75 D，矫正视力 OD 0.40 / OS 0.50（并列展示，不作因果推断）',
          recorderRole: '父亲苏健（代记）',
          org: '家长日常观察',
          note: ''
        },
        {
          observedOn: '2026-06-10',
          sceneKind: 'classroom_reading',
          behaviorSummary: '写作业 20 分钟后习惯揉眼并低头凑近到约 20 cm；用远用助视器可看清黑板中段，但黑板边缘小字仍容易漏抄。',
          trackingNote: '看远处偶尔轻微歪头',
          strabismusNote: '疲劳时轻度内斜（门诊记录 +8 PD）',
          eyeRubbingNote: '近 30 天有 14 天写作业后揉眼',
          photophobiaNote: '晴天户外需戴遮阳帽减少眯眼',
          pairedExamNote: '同期 2026-06-10 验光：OD SE -6.50 D / OS SE -5.25 D，logMAR OD 0.52 / OS 0.40（并列展示，不作因果推断）',
          recorderRole: '父亲苏健（代记）',
          org: '家长日常观察',
          note: ''
        }
      ],
      growthLogs: [
        { measuredOn: '2019-08-14', correctedAgeText: '胎龄 27周+2', chronoAgeText: '出生当天', weightKg: 0.95, lengthCm: 34.0, lengthMode: '卧位身长', headCircCm: 24.0, scaleDevice: 'NICU 床旁秤', org: '示例儿童医学中心', note: '出生基线' },
        { measuredOn: '2021-08-17', correctedAgeText: '矫正 1岁9月', chronoAgeText: '实足 2岁0月', weightKg: 9.80, lengthCm: 78.0, lengthMode: '卧位身长', headCircCm: 45.0, scaleDevice: '门诊量床', org: '示例儿童医学中心', note: '2 岁前最后一次卧位身长' },
        { measuredOn: '2023-08-22', correctedAgeText: '—（2岁后按实足）', chronoAgeText: '实足 4岁0月', weightKg: 16.40, lengthCm: 101.5, lengthMode: '站位身高', headCircCm: 47.6, scaleDevice: '站立身高计', org: '示例儿童医学中心', note: '站位身高独立可比组' },
        { measuredOn: '2025-08-19', correctedAgeText: '—', chronoAgeText: '实足 6岁0月', weightKg: 22.10, lengthCm: 116.0, lengthMode: '站位身高', headCircCm: 48.6, scaleDevice: '站立身高计', org: '示例儿童医学中心', note: '小学入学前体检' },
        { measuredOn: '2026-06-10', correctedAgeText: '—', chronoAgeText: '实足 6岁9月', weightKg: 24.80, lengthCm: 121.5, lengthMode: '站位身高', headCircCm: 48.9, scaleDevice: '站立身高计', org: '示例儿童医学中心', note: '低视力门诊同日测量' }
      ],
      refractionExams: [
        { examinedOn: '2021-03-16', examMethod: '散瞳检影验光 + 图形视力表', seOdD: -3.25, seOsD: -2.75, bcvaOdLogmar: 0.40, bcvaOsLogmar: 0.30, axialLengthOdMm: 22.10, axialLengthOsMm: 21.85, iopOdMmhg: 14.0, iopOsMmhg: 13.5, cycloplegiaNote: '复方托吡卡胺散瞳配合尚可', nextDueNote: '每 6–12 个月复查验光', org: '示例儿童医学中心 眼科', note: '' },
        { examinedOn: '2023-08-22', examMethod: '散瞳检影验光 + 儿童E字视力表', seOdD: -5.00, seOsD: -4.25, bcvaOdLogmar: 0.46, bcvaOsLogmar: 0.36, axialLengthOdMm: 23.65, axialLengthOsMm: 23.20, iopOdMmhg: 14.5, iopOsMmhg: 14.2, cycloplegiaNote: '阿托品/环喷托酯散瞳后首次配镜', nextDueNote: '半年复查', org: '示例儿童医学中心 视光中心', note: '' },
        { examinedOn: '2024-08-20', examMethod: '散瞳验光 + 儿童E字视力表', seOdD: -5.75, seOsD: -4.75, bcvaOdLogmar: 0.48, bcvaOsLogmar: 0.38, axialLengthOdMm: 24.20, axialLengthOsMm: 23.72, iopOdMmhg: 15.0, iopOsMmhg: 14.8, cycloplegiaNote: '伴双眼散光（OD -1.75D）及轻度内斜视 +8 PD', nextDueNote: '半年复查', org: '示例儿童医学中心 视光中心', note: '' },
        { examinedOn: '2025-08-19', examMethod: '散瞳验光 + 儿童E字视力表', seOdD: -6.25, seOsD: -5.00, bcvaOdLogmar: 0.50, bcvaOsLogmar: 0.40, axialLengthOdMm: 24.68, axialLengthOsMm: 24.15, iopOdMmhg: 14.8, iopOsMmhg: 14.5, cycloplegiaNote: '换配新镜片并复核光学助视器倍率', nextDueNote: '半年复查', org: '示例儿童医学中心 眼科低视力门诊', note: '' },
        { examinedOn: '2026-06-10', examMethod: '散瞳验光 + 儿童E字视力表 + IOLMaster', seOdD: -6.50, seOsD: -5.25, bcvaOdLogmar: 0.52, bcvaOsLogmar: 0.40, axialLengthOdMm: 24.95, axialLengthOsMm: 24.38, iopOdMmhg: 15.2, iopOsMmhg: 14.9, cycloplegiaNote: '右眼散光 -2.00D，左眼散光 -1.50D；右眼 SD-OCT CMT 248 μm', nextDueNote: '2026-12-09 复查验光与眼轴', org: '示例儿童医学中心 眼科低视力门诊', note: '' }
      ],
      schoolAids: [
        { loggedOn: '2024-09-05', aidCategory: 'optical_aid', aidName: '远用望远镜式助视器（4×）', useScene: '教室看黑板 / 户外看路牌', schoolSupportNote: '资源教室老师协助指导手持定位', selfReportNote: '孩子自述能看清黑板中段板书，边角细字仍吃力', active: true, org: '低视力门诊适配' },
        { loggedOn: '2024-09-05', aidCategory: 'classroom_env', aidName: '大字版课本（≥18 pt）', useScene: '语文 / 英语课文阅读', schoolSupportNote: '学校资源教室每学期协调提供', selfReportNote: '读课文速度明显快一些，不易跳行', active: true, org: '学校资源教室' },
        { loggedOn: '2024-09-05', aidCategory: 'classroom_env', aidName: '教室第一排中央采光座位', useScene: '日常上课与投影板书', schoolSupportNote: '班主任已固定安排', selfReportNote: '看投影比后排清楚不少', active: true, org: '班主任协调' },
        { loggedOn: '2025-03-12', aidCategory: 'classroom_env', aidName: '桌面倾斜阅读架 + 可调高照度台灯（1000 lx）', useScene: '居家写作业与画画', schoolSupportNote: '家庭学习区固定配置', selfReportNote: '低头趴桌少了，连续写 20 分钟后仍需远眺休息', active: true, org: '家长配置' },
        { loggedOn: '2025-09-10', aidCategory: 'exam_accom', aidName: 'A3 放大字号试卷（申请中）', useScene: '期中/期末与单元测验', schoolSupportNote: '已向学校提交申请，老师反馈需要医院出具视力与低视力证明原件', selfReportNote: '目前普通 A4 试卷字偏小，做题速度受影响', active: false, org: '家校沟通记录' }
      ],
      labs: [
        /* 离散节点 */
        { metricKey: 'ICROP_STAGE_ZONE_GRADE', date: '2019-09-03', carePhase: 'NICU床旁筛查', value: 1, unit: '级', method: '床旁RetCam', org: '示例儿童医学中心', note: '双眼 Ⅰ区 1 期' },
        { metricKey: 'ICROP_STAGE_ZONE_GRADE', date: '2019-12-24', carePhase: '急性期筛查', value: 3, unit: '级', method: '间接检眼镜', org: '示例儿童医学中心', note: '双眼 Ⅱ区 3 期' },
        { metricKey: 'ICROP_STAGE_ZONE_GRADE', date: '2021-03-16', carePhase: '退行期复查', value: 0, unit: '级', method: '间接检眼镜', org: '示例儿童医学中心', note: '病变退行，无活动性病变' },
        { metricKey: 'ICROP_STAGE_ZONE_GRADE', date: '2026-06-10', carePhase: '学龄低视力随访', value: 0, unit: '级', method: '广角眼底复查', org: '示例儿童医学中心', note: '周边激光斑稳定' },

        { metricKey: 'PLUS_DISEASE_VASCULAR_GRADE', date: '2019-09-03', carePhase: 'NICU床旁筛查', value: 0, unit: '级', method: '床旁RetCam', org: '示例儿童医学中心', note: '无附加病变' },
        { metricKey: 'PLUS_DISEASE_VASCULAR_GRADE', date: '2019-12-24', carePhase: '急性期筛查', value: 2, unit: '级', method: '间接检眼镜', org: '示例儿童医学中心', note: '双眼伴附加病变 Plus' },
        { metricKey: 'PLUS_DISEASE_VASCULAR_GRADE', date: '2021-03-16', carePhase: '退行期复查', value: 0, unit: '级', method: '间接检眼镜', org: '示例儿童医学中心', note: '无附加病变' },
        { metricKey: 'PLUS_DISEASE_VASCULAR_GRADE', date: '2026-06-10', carePhase: '学龄低视力随访', value: 0, unit: '级', method: '广角眼底复查', org: '示例儿童医学中心', note: '无附加病变' },

        { metricKey: 'PERIPHERAL_VASCULARIZATION_GRADE', date: '2019-09-03', carePhase: 'NICU床旁筛查', value: 0, unit: '级', method: '床旁RetCam', org: '示例儿童医学中心', note: 'Ⅰ区未血管化' },
        { metricKey: 'PERIPHERAL_VASCULARIZATION_GRADE', date: '2019-12-24', carePhase: '急性期筛查', value: 1, unit: '级', method: '间接检眼镜', org: '示例儿童医学中心', note: 'Ⅱ区激光光凝前' },
        { metricKey: 'PERIPHERAL_VASCULARIZATION_GRADE', date: '2021-03-16', carePhase: '退行期复查', value: 3, unit: '级', method: '间接检眼镜', org: '示例儿童医学中心', note: '病变退行稳定' },
        { metricKey: 'PERIPHERAL_VASCULARIZATION_GRADE', date: '2026-06-10', carePhase: '学龄低视力随访', value: 3, unit: '级', method: '广角眼底复查', org: '示例儿童医学中心', note: '视网膜平伏在位' },

        /* 屈光等效球镜与散光 */
        { metricKey: 'SE_OD_D', date: '2021-03-16', carePhase: '屈光随访', value: -3.25, unit: 'D', method: '散瞳检影验光', org: '示例儿童医学中心', note: '' },
        { metricKey: 'SE_OD_D', date: '2023-08-22', carePhase: '屈光随访', value: -5.00, unit: 'D', method: '散瞳检影验光', org: '示例儿童医学中心', note: '' },
        { metricKey: 'SE_OD_D', date: '2024-08-20', carePhase: '屈光随访', value: -5.75, unit: 'D', method: '散瞳检影验光', org: '示例儿童医学中心', note: '' },
        { metricKey: 'SE_OD_D', date: '2025-08-19', carePhase: '学龄低视力随访', value: -6.25, unit: 'D', method: '散瞳检影验光', org: '示例儿童医学中心', note: '' },
        { metricKey: 'SE_OD_D', date: '2026-06-10', carePhase: '学龄低视力随访', value: -6.50, unit: 'D', method: '散瞳检影验光', org: '示例儿童医学中心', note: '' },

        { metricKey: 'SE_OS_D', date: '2021-03-16', carePhase: '屈光随访', value: -2.75, unit: 'D', method: '散瞳检影验光', org: '示例儿童医学中心', note: '' },
        { metricKey: 'SE_OS_D', date: '2023-08-22', carePhase: '屈光随访', value: -4.25, unit: 'D', method: '散瞳检影验光', org: '示例儿童医学中心', note: '' },
        { metricKey: 'SE_OS_D', date: '2024-08-20', carePhase: '屈光随访', value: -4.75, unit: 'D', method: '散瞳检影验光', org: '示例儿童医学中心', note: '' },
        { metricKey: 'SE_OS_D', date: '2025-08-19', carePhase: '学龄低视力随访', value: -5.00, unit: 'D', method: '散瞳检影验光', org: '示例儿童医学中心', note: '' },
        { metricKey: 'SE_OS_D', date: '2026-06-10', carePhase: '学龄低视力随访', value: -5.25, unit: 'D', method: '散瞳检影验光', org: '示例儿童医学中心', note: '' },

        { metricKey: 'CYLINDER_OD_D', date: '2024-08-20', carePhase: '屈光随访', value: -1.75, unit: 'D', method: '散瞳检影验光', org: '示例儿童医学中心', note: '' },
        { metricKey: 'CYLINDER_OD_D', date: '2026-06-10', carePhase: '学龄低视力随访', value: -2.00, unit: 'D', method: '散瞳检影验光', org: '示例儿童医学中心', note: '' },

        /* 视力 */
        { metricKey: 'BCVA_LOGMAR_OD', date: '2021-03-16', carePhase: '屈光随访', value: 0.40, unit: 'logMAR', method: '图形视力表', org: '示例儿童医学中心', note: '' },
        { metricKey: 'BCVA_LOGMAR_OD', date: '2023-08-22', carePhase: '屈光随访', value: 0.46, unit: 'logMAR', method: '儿童E字视力表', org: '示例儿童医学中心', note: '' },
        { metricKey: 'BCVA_LOGMAR_OD', date: '2024-08-20', carePhase: '屈光随访', value: 0.48, unit: 'logMAR', method: '儿童E字视力表', org: '示例儿童医学中心', note: '' },
        { metricKey: 'BCVA_LOGMAR_OD', date: '2025-08-19', carePhase: '学龄低视力随访', value: 0.50, unit: 'logMAR', method: '儿童E字视力表', org: '示例儿童医学中心', note: '' },
        { metricKey: 'BCVA_LOGMAR_OD', date: '2026-06-10', carePhase: '学龄低视力随访', value: 0.52, unit: 'logMAR', method: '儿童E字视力表', org: '示例儿童医学中心', note: '' },

        { metricKey: 'BCVA_LOGMAR_OS', date: '2021-03-16', carePhase: '屈光随访', value: 0.30, unit: 'logMAR', method: '图形视力表', org: '示例儿童医学中心', note: '' },
        { metricKey: 'BCVA_LOGMAR_OS', date: '2023-08-22', carePhase: '屈光随访', value: 0.36, unit: 'logMAR', method: '儿童E字视力表', org: '示例儿童医学中心', note: '' },
        { metricKey: 'BCVA_LOGMAR_OS', date: '2025-08-19', carePhase: '学龄低视力随访', value: 0.40, unit: 'logMAR', method: '儿童E字视力表', org: '示例儿童医学中心', note: '' },
        { metricKey: 'BCVA_LOGMAR_OS', date: '2026-06-10', carePhase: '学龄低视力随访', value: 0.40, unit: 'logMAR', method: '儿童E字视力表', org: '示例儿童医学中心', note: '' },

        { metricKey: 'DECIMAL_VA_OD', date: '2023-08-22', carePhase: '屈光随访', value: 0.35, unit: '小数', method: '儿童E字视力表', org: '示例儿童医学中心', note: '' },
        { metricKey: 'DECIMAL_VA_OD', date: '2026-06-10', carePhase: '学龄低视力随访', value: 0.30, unit: '小数', method: '儿童E字视力表', org: '示例儿童医学中心', note: '' },

        /* 眼轴与 OCT */
        { metricKey: 'AXIAL_LENGTH_OD_MM', date: '2021-03-16', carePhase: '生物测量', value: 22.10, unit: 'mm', method: 'IOLMaster', org: '示例儿童医学中心', note: '' },
        { metricKey: 'AXIAL_LENGTH_OD_MM', date: '2023-08-22', carePhase: '生物测量', value: 23.65, unit: 'mm', method: 'IOLMaster', org: '示例儿童医学中心', note: '' },
        { metricKey: 'AXIAL_LENGTH_OD_MM', date: '2024-08-20', carePhase: '生物测量', value: 24.20, unit: 'mm', method: 'IOLMaster', org: '示例儿童医学中心', note: '' },
        { metricKey: 'AXIAL_LENGTH_OD_MM', date: '2025-08-19', carePhase: '生物测量', value: 24.68, unit: 'mm', method: 'IOLMaster', org: '示例儿童医学中心', note: '' },
        { metricKey: 'AXIAL_LENGTH_OD_MM', date: '2026-06-10', carePhase: '生物测量', value: 24.95, unit: 'mm', method: 'IOLMaster', org: '示例儿童医学中心', note: '' },

        { metricKey: 'AXIAL_LENGTH_OS_MM', date: '2021-03-16', carePhase: '生物测量', value: 21.85, unit: 'mm', method: 'IOLMaster', org: '示例儿童医学中心', note: '' },
        { metricKey: 'AXIAL_LENGTH_OS_MM', date: '2023-08-22', carePhase: '生物测量', value: 23.20, unit: 'mm', method: 'IOLMaster', org: '示例儿童医学中心', note: '' },
        { metricKey: 'AXIAL_LENGTH_OS_MM', date: '2025-08-19', carePhase: '生物测量', value: 24.15, unit: 'mm', method: 'IOLMaster', org: '示例儿童医学中心', note: '' },
        { metricKey: 'AXIAL_LENGTH_OS_MM', date: '2026-06-10', carePhase: '生物测量', value: 24.38, unit: 'mm', method: 'IOLMaster', org: '示例儿童医学中心', note: '' },

        { metricKey: 'OCT_CMT_OD_UM', date: '2024-08-20', carePhase: '黄斑OCT', value: 252, unit: 'μm', method: 'SD-OCT', org: '示例儿童医学中心', note: '' },
        { metricKey: 'OCT_CMT_OD_UM', date: '2026-06-10', carePhase: '黄斑OCT', value: 248, unit: 'μm', method: 'SD-OCT', org: '示例儿童医学中心', note: '' },

        /* 眼压与生长、行为、助学 */
        { metricKey: 'IOP_OD_MMHG', date: '2024-08-20', carePhase: '门诊复查', value: 15.0, unit: 'mmHg', method: 'iCare回弹式', org: '示例儿童医学中心', note: '' },
        { metricKey: 'IOP_OD_MMHG', date: '2026-06-10', carePhase: '门诊复查', value: 15.2, unit: 'mmHg', method: 'iCare回弹式', org: '示例儿童医学中心', note: '' },
        { metricKey: 'IOP_OS_MMHG', date: '2024-08-20', carePhase: '门诊复查', value: 14.8, unit: 'mmHg', method: 'iCare回弹式', org: '示例儿童医学中心', note: '' },
        { metricKey: 'IOP_OS_MMHG', date: '2026-06-10', carePhase: '门诊复查', value: 14.9, unit: 'mmHg', method: 'iCare回弹式', org: '示例儿童医学中心', note: '' },

        { metricKey: 'WEIGHT_KG', date: '2023-08-22', carePhase: '学龄前体检', value: 16.4, unit: 'kg', method: '站秤', org: '示例儿童医学中心', note: '' },
        { metricKey: 'WEIGHT_KG', date: '2025-08-19', carePhase: '入学体检', value: 22.1, unit: 'kg', method: '站秤', org: '示例儿童医学中心', note: '' },
        { metricKey: 'WEIGHT_KG', date: '2026-06-10', carePhase: '低视力随访', value: 24.8, unit: 'kg', method: '站秤', org: '示例儿童医学中心', note: '' },

        { metricKey: 'LENGTH_HEIGHT_CM', date: '2023-08-22', carePhase: '学龄前体检', value: 101.5, unit: 'cm', method: '站位身高', org: '示例儿童医学中心', note: '' },
        { metricKey: 'LENGTH_HEIGHT_CM', date: '2025-08-19', carePhase: '入学体检', value: 116.0, unit: 'cm', method: '站位身高', org: '示例儿童医学中心', note: '' },
        { metricKey: 'LENGTH_HEIGHT_CM', date: '2026-06-10', carePhase: '低视力随访', value: 121.5, unit: 'cm', method: '站位身高', org: '示例儿童医学中心', note: '' },

        { metricKey: 'EYE_RUB_DAYS_30D', date: '2024-08-20', carePhase: '家长日常观察', value: 18, unit: '天/30天', method: '家长观察', org: '父亲苏健代记', note: '' },
        { metricKey: 'EYE_RUB_DAYS_30D', date: '2026-06-10', carePhase: '家长日常观察', value: 14, unit: '天/30天', method: '家长观察', org: '父亲苏健代记', note: '' },

        { metricKey: 'READING_DIST_CM', date: '2024-08-20', carePhase: '家长日常观察', value: 16, unit: 'cm', method: '家庭观察', org: '父亲苏健代记', note: '使用阅读架前' },
        { metricKey: 'READING_DIST_CM', date: '2026-06-10', carePhase: '家长日常观察', value: 22, unit: 'cm', method: '家庭观察', org: '父亲苏健代记', note: '使用阅读架与台灯后' },

        { metricKey: 'REHAB_AID_ACTIVE_COUNT', date: '2024-09-05', carePhase: '低视力助学', value: 3, unit: '项', method: '家长清单', org: '父亲苏健代记', note: '' },
        { metricKey: 'REHAB_AID_ACTIVE_COUNT', date: '2026-06-10', carePhase: '低视力助学', value: 4, unit: '项', method: '家长清单', org: '父亲苏健代记', note: '含助视器/大字课本/前排座位/阅读架台灯' }
      ],
      meds: [
        { name: '无防腐剂人工泪液（照门诊处方抄录）', schedule: '写作业视疲劳眼干时按医嘱使用（以处方为准）', since: '2025-09-01', note: '' }
      ],
      visitPrep: [
        { kind: 'question', content: '今年右眼眼轴 24.95 mm、等效球镜 -6.50 D，较去年变动幅度在复查里怎么看？需要换镜片处方吗？', sourceRef: '2026-06-10 验光与眼轴记录', addedOn: '2026-11-20', answeredOn: null },
        { kind: 'school_cert', content: '学校申请 A3 放大试卷需要医院出具视力与低视力评估证明，本次 12-09 复诊能否请低视力门诊开具？', sourceRef: '助学便利申请', addedOn: '2026-11-22', answeredOn: null },
        { kind: 'bring_item', content: '携带材料：当前配戴框架眼镜、最近 3 次散瞳验光单、眼轴与 OCT 报告、资源教室助学清单打印件', sourceRef: '复诊必带清单', addedOn: '2026-11-25', answeredOn: null }
      ],
      feelings: [
        { kind: 'school_worry', notedOn: '2026-11-18', topic: '担心孩子在学校拿望远镜助视器被同学围观', body: '小萌很懂事，但有时怕同学问为什么拿小望远镜看黑板就不太想掏出来。先记在私密区，想好怎么温和跟孩子和班主任聊。', author: '父亲苏健（代记）', private: true }
      ],
      reports: [
        { reportKey: 'RPT-B-01', title: '2019 年双眼激光光凝手术记录', kind: '手术记录', reportedOn: '2019-12-26', sourceState: '原件已登记', keyFinding: '双眼 Ⅱ区 3 期伴附加病变行周边无血管区激光光凝术。' },
        { reportKey: 'RPT-B-02', title: '2026-06 散瞳验光、IOLMaster 眼轴与低视力评估报告', kind: '散瞳验光单', reportedOn: '2026-06-10', sourceState: '原件已登记', keyFinding: 'SE OD -6.50 D / OS -5.25 D；眼轴 OD 24.95 mm / OS 24.38 mm；周边激光斑稳定，视网膜平伏在位。' }
      ],
      docs: [
        { name: '2019-12-26_双眼激光光凝手术记录.pdf', docType: '手术记录原件', docDate: '2019-12-26', state: '已核对' },
        { name: '2026-06-10_散瞳验光与眼轴报告.pdf', docType: '验光与生物测量', docDate: '2026-06-10', state: '已核对' },
        { name: '2026-06-10_广角眼底与SD-OCT报告.pdf', docType: '影像报告原件', docDate: '2026-06-10', state: '已登记' }
      ],
      hospitals: [
        { name: '示例儿童医学中心', dept: '眼科低视力门诊 / 视光中心', contact: '每 6 个月预约散瞳验光与广角眼底复查' }
      ],
      savedTrials: [
        { nctId: 'NCT05841290', recordId: 'CTGOV:NCT05841290', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' }
      ]
    }
  ]

  global.DEMO_DATA = {
    TODAY: TODAY,
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    TRIAL_SAMPLES: TRIAL_SAMPLES,
    profiles: profiles
  }
})(typeof window !== 'undefined' ? window : globalThis)
