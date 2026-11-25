/* ---------------------------------------------------------------------------
   小眼宝 RopPal · 早产儿视网膜病（ROP）家长工作台 · 演示数据 v0.1
   ---------------------------------------------------------------------------
   ⚠ 全部为虚构合成档案（A / B），用于确认界面与信息结构，不含任何真实病历。
     姓名一律「（化名）」，医院一律「演示医院」，报告原文摘录一律为演示文本。

   本文件只提供**事实层**数据：
     · 家长能直接观察到的行为（观察表）
     · 报告上抄下来的原文（筛查报告、验光单、手术记录）
     · 指南/机构文件在 primer-data.js 里，不在这里
   刻意**不提供**：诊断、分期含义解释、严重程度评分、是否需要治疗、
   预后、因果推断、用药与剂量建议。理由见 docs/SPEC.md §4。

   两套档案的分工（项目 AGENTS 硬要求）：
     A ＝ 筛查期（出生 2 个月，矫正胎龄小，记录少，多个区块是空态）
     B ＝ 学龄长期随访（7 岁，治疗与低视力康复记录多）
   --------------------------------------------------------------------------- */
window.ROP_DEMO = {
  meta: {
    brand: '小眼宝 RopPal',
    disease: '早产儿视网膜病（ROP）',
    version: '0.1.0',
    updated: '2026-11-25',
    demoBanner: '演示数据 · 虚构合成档案 · 不含真实病历'
  },

  /* 设置：主题 ≥2 套（本页 3 套）+ 三档字号 + 减少动效 */
  settings: {
    defaultTheme: 'paper',
    defaultFont: 'std',
    defaultReduceMotion: false,
    themes: [
      { id: 'paper', label: '暖纸古蓝' },
      { id: 'night', label: '夜间' },
      { id: 'mint', label: '青瓷' }
    ],
    fontSteps: [
      { id: 'std', label: '标准', tz: 1 },
      { id: 'big', label: '大字', tz: 1.15 },
      { id: 'huge', label: '特大', tz: 1.3 }
    ]
  },

  /* 指标目录：唯一源。指标卡与一图秀都从这里读，保证组名/顺序/项数一致 */
  metricGroups: [
    { id: 'growth', label: '生长（矫正月龄口径）', note: '同一指标换测量方式即断开，不连成一条线' },
    { id: 'vision', label: '视力与屈光（检查记录）', note: '右眼/左眼分开记录，不合并成一个数' }
  ],
  metrics: [
    { code: 'weight', name: '体重', unit: 'kg', digits: 2, group: 'growth', changeMode: 'abs', axis: 'corrected' },
    { code: 'length', name: '身长／身高', unit: 'cm', digits: 1, group: 'growth', changeMode: 'abs', axis: 'corrected' },
    { code: 'head', name: '头围', unit: 'cm', digits: 1, group: 'growth', changeMode: 'abs', axis: 'corrected' },
    { code: 'seR', name: '等效球镜 · 右眼', unit: 'D', digits: 2, group: 'vision', changeMode: 'abs', axis: 'chrono' },
    { code: 'seL', name: '等效球镜 · 左眼', unit: 'D', digits: 2, group: 'vision', changeMode: 'abs', axis: 'chrono' },
    { code: 'vaR', name: '视力 · 右眼', unit: '', digits: 2, group: 'vision', changeMode: 'abs', axis: 'chrono' },
    { code: 'vaL', name: '视力 · 左眼', unit: '', digits: 2, group: 'vision', changeMode: 'abs', axis: 'chrono' }
  ],

  /* -------------------------------------------------------------------------
     档案
     gaAtBirth：出生孕周（周 + 天）。矫正胎龄 = 出生孕周 + 生后周数（纯日期算术）
     ------------------------------------------------------------------------- */
  profiles: [
    {
      id: 'A',
      label: '档案 A',
      shortLabel: '筛查期 · 2 个月',
      name: '（化名）小舟',
      ageLabel: '出生 2 个月',
      sex: '男',
      anchorDate: '2026-09-20',
      anchorLabel: '出生日',
      gaAtBirth: { weeks: 30, days: 5 },
      birthWeight: '1.32 kg',
      birthLength: '40.0 cm',
      recorder: '母亲（代记）',
      hospitalNote: '出生医院：演示医院 新生儿科；随访：演示医院 眼科 ROP 专病门诊',
      /* 筛查计划：从医生那里记下来的日期，不是本台算出来的 */
      screeningPlan: {
        criteriaRaw: '出生体重 < 2000 g，或出生孕周 < 32 周 → 纳入眼底筛查随访',
        enteredBy: '家长抄自出院记录与门诊预约单',
        stopCriteriaRaw: '（本档案尚未记录终止随诊的书面口径）',
        nextDate: '2026-11-24',
        nextPlace: '演示医院 眼科 ROP 专病门诊',
        nextWhat: '眼底筛查（散瞳后间接检眼镜 / 广角眼底照相）',
        nextSource: '2026-11-17 门诊预约单（家长抄录）'
      },
      /* 每次筛查：只抄报告原文，不改写、不换算、不判断 */
      visits: [
        {
          date: '2026-10-20',
          gaRaw: '矫正胎龄 35 周+1',
          place: '演示医院 眼科',
          exam: '散瞳后间接检眼镜 + 广角眼底照相',
          stageRaw: '双眼：Ⅱ区，1 期，无附加病变。',
          zoneRaw: 'Ⅱ区',
          stageCodeRaw: '1 期',
          plusRaw: '无附加病变',
          nextDate: '2026-11-03',
          source: '2026-10-20 眼底筛查报告（家长抄录）'
        },
        {
          date: '2026-11-03',
          gaRaw: '矫正胎龄 37 周+1',
          place: '演示医院 眼科',
          exam: '散瞳后间接检眼镜 + 广角眼底照相',
          stageRaw: '右眼：Ⅱ区，2 期，无附加病变；左眼：Ⅱ区，1 期，无附加病变。',
          zoneRaw: '右眼 Ⅱ区 / 左眼 Ⅱ区',
          stageCodeRaw: '右眼 2 期 / 左眼 1 期',
          plusRaw: '双眼无附加病变',
          nextDate: '2026-11-17',
          source: '2026-11-03 眼底筛查报告（家长抄录）'
        },
        {
          date: '2026-11-17',
          gaRaw: '矫正胎龄 39 周+1',
          place: '演示医院 眼科',
          exam: '散瞳后间接检眼镜 + 广角眼底照相',
          stageRaw: '右眼：Ⅱ区，2 期，无附加病变；左眼：Ⅱ区，1 期，无附加病变。',
          zoneRaw: '右眼 Ⅱ区 / 左眼 Ⅱ区',
          stageCodeRaw: '右眼 2 期 / 左眼 1 期',
          plusRaw: '双眼无附加病变',
          nextDate: '2026-11-24',
          source: '2026-11-17 眼底筛查报告（家长抄录）'
        }
      ],
      /* 治疗记录：只记「何时做了什么」，不写效果好坏（DIFF-MATRIX D4） */
      treatments: [],
      /* 生长测量：数值 + 测量方式（换方式必须拆组） */
      measures: [
        { date: '2026-09-20', weight: 1.32, length: 40.0, head: 28.0, lengthMode: '卧位身长', scale: '新生儿秤（产房）', note: '出生当时' },
        { date: '2026-10-05', weight: 1.85, length: 42.0, head: 30.0, lengthMode: '卧位身长', scale: '新生儿秤（病房）', note: '出院当天' },
        { date: '2026-10-20', weight: 2.05, length: 44.0, head: 31.5, lengthMode: '卧位身长', scale: '门诊婴儿秤', note: '筛查当天同一台秤' },
        { date: '2026-11-17', weight: 2.62, length: 47.0, head: 33.0, lengthMode: '卧位身长', scale: '门诊婴儿秤', note: '' }
      ],
      /* 视力与屈光：本档案还没有验光记录 → 空态（不是 0） */
      vision: [],
      /* 家长观察（表达面）：只记能看见的行为，不写结论 */
      observations: [
        { date: '2026-10-20', follows: '能追视红球约 90°', squint: '未见', rub: '偶有揉眼', light: '不怕光', note: '筛查当天在诊室观察到' },
        { date: '2026-11-17', follows: '能追视红球左右各 90°', squint: '未见', rub: '偶有揉眼', light: '不怕光', note: '' }
      ],
      /* 低视力康复与助学：A 还没到这一步 → 空清单 + 说明 */
      rehab: [],
      visitPrep: {
        nextDate: '2026-11-24',
        dept: '眼科 ROP 专病门诊',
        bring: [
          '出院记录（含出生孕周、出生体重）',
          '既往 3 次眼底筛查报告（2026-10-20 / 11-03 / 11-17）',
          '门诊预约单',
          '正在用的眼药水清单（家长手写）'
        ],
        questions: [
          '报告上写的「Ⅱ区、2 期」是什么意思？能用我能听懂的话讲一遍吗？',
          '这次筛查和上次相比，报告上哪些字变了？',
          '下次复查时间是怎么定的？我记的日期对吗？',
          '散瞳后多久能喂奶？回家要注意什么？'
        ],
        lastVisit: {
          date: '2026-11-17',
          summaryRaw: '医生口头说明：继续按期复查；散瞳后 4 小时内不喂奶；如出现白瞳、明显斜视、频繁揉眼加重，提前就诊。（家长当场记录，非逐字）'
        }
      }
    },
    {
      id: 'B',
      label: '档案 B',
      shortLabel: '学龄长期随访 · 7 岁',
      name: '（化名）小满',
      ageLabel: '7 岁 3 个月',
      sex: '女',
      anchorDate: '2019-08-14',
      anchorLabel: '出生日',
      gaAtBirth: { weeks: 27, days: 2 },
      birthWeight: '0.95 kg',
      birthLength: '34.0 cm',
      recorder: '父亲（代记）',
      hospitalNote: '出生医院：演示医院 新生儿科 NICU；随访：演示医院 眼科低视力门诊 + 学校资源教室',
      screeningPlan: {
        criteriaRaw: '出生体重 < 2000 g，或出生孕周 < 32 周 → 纳入眼底筛查随访',
        enteredBy: '家长抄自出院记录（2019 年）',
        stopCriteriaRaw: '报告原文：「视网膜血管化，终止随诊」——2019-12 起按医生安排转入屈光与弱视随访',
        nextDate: '2026-12-09',
        nextPlace: '演示医院 眼科低视力门诊',
        nextWhat: '验光 + 视力 + 眼底检查',
        nextSource: '2026-06-10 门诊预约单（家长抄录）'
      },
      visits: [
        {
          date: '2019-09-03',
          gaRaw: '矫正胎龄 30 周+2',
          place: '演示医院 新生儿科（床旁）',
          exam: '床旁广角眼底照相',
          stageRaw: '双眼：Ⅰ区，1 期，无附加病变。（家长抄录，字迹辨认存疑处已标注）',
          zoneRaw: 'Ⅰ区',
          stageCodeRaw: '1 期',
          plusRaw: '无附加病变',
          nextDate: '2019-09-10',
          source: '2019-09-03 床旁筛查记录（家长抄录）'
        },
        {
          date: '2019-12-24',
          gaRaw: '矫正胎龄 46 周+3',
          place: '演示医院 眼科',
          exam: '散瞳后间接检眼镜',
          stageRaw: '右眼：Ⅱ区，3 期，伴附加病变；左眼：Ⅱ区，2 期，无附加病变。（报告原文）',
          zoneRaw: '右眼 Ⅱ区 / 左眼 Ⅱ区',
          stageCodeRaw: '右眼 3 期 / 左眼 2 期',
          plusRaw: '右眼伴附加病变',
          nextDate: '2020-01-07',
          source: '2019-12-24 眼底筛查报告（家长抄录）'
        },
        {
          date: '2020-01-08',
          gaRaw: '矫正胎龄 48 周+4',
          place: '演示医院 眼科',
          exam: '散瞳后间接检眼镜',
          stageRaw: '右眼：Ⅱ区，3 期，伴附加病变；左眼：Ⅱ区，2 期，无附加病变。（报告原文）',
          zoneRaw: '右眼 Ⅱ区 / 左眼 Ⅱ区',
          stageCodeRaw: '右眼 3 期 / 左眼 2 期',
          plusRaw: '右眼伴附加病变',
          nextDate: '2020-01-22',
          source: '2020-01-08 眼底筛查报告（家长抄录）'
        },
        {
          date: '2021-03-16',
          gaRaw: '矫正胎龄 1 岁 1 个月',
          place: '演示医院 眼科',
          exam: '散瞳后间接检眼镜 + 验光',
          stageRaw: '双眼：病变退行，颞侧周边可见纤维增殖残留；无活动性病变。（报告原文）',
          zoneRaw: '颞侧周边（原文表述）',
          stageCodeRaw: '病变退行（原文表述）',
          plusRaw: '未提及',
          nextDate: '2022-03-15',
          source: '2021-03-16 复查报告（家长抄录）'
        },
        {
          date: '2026-06-10',
          gaRaw: '实足 6 岁 9 个月',
          place: '演示医院 眼科低视力门诊',
          exam: '验光 + 矫正视力 + 眼底检查',
          stageRaw: '双眼：视网膜在位，颞侧周边见陈旧性增殖灶。（报告原文）',
          zoneRaw: '颞侧周边（原文表述）',
          stageCodeRaw: '（该次报告未写分期）',
          plusRaw: '未提及',
          nextDate: '2026-12-09',
          source: '2026-06-10 复查报告（家长抄录）'
        }
      ],
      treatments: [
        { date: '2019-12-26', what: '玻璃体腔注射（右眼）', place: '演示医院 眼科手术室', recordedAs: '家长照手术记录抄录，未记录药名与剂量', note: '' },
        { date: '2020-01-16', what: '双眼激光光凝', place: '演示医院 眼科手术室', recordedAs: '家长照手术记录抄录，术式原文照抄', note: '' },
        { date: '2023-08-22', what: '首次配镜（双眼）', place: '演示医院 视光中心', recordedAs: '配镜单抄录', note: '镜片度数见验光记录' }
      ],
      measures: [
        { date: '2019-08-14', weight: 0.95, length: 34.0, head: 24.0, lengthMode: '卧位身长', scale: 'NICU 床旁秤', note: '出生当时' },
        { date: '2020-02-12', weight: 3.60, length: 50.0, head: 35.0, lengthMode: '卧位身长', scale: '门诊婴儿秤', note: '出院后第一次' },
        { date: '2020-08-19', weight: 6.90, length: 63.0, head: 40.5, lengthMode: '卧位身长', scale: '门诊婴儿秤', note: '' },
        { date: '2021-08-17', weight: 9.80, length: 78.0, head: 45.0, lengthMode: '卧位身长', scale: '门诊量床', note: '2 岁前最后一次卧位' },
        { date: '2021-11-09', weight: 10.40, length: 82.5, head: 45.6, lengthMode: '站位身高', scale: '身高计', note: '开始站量：与上次方式不同' },
        { date: '2022-08-16', weight: 13.20, length: 92.0, head: 46.8, lengthMode: '站位身高', scale: '身高计', note: '' },
        { date: '2023-08-22', weight: 16.40, length: 101.5, head: 47.6, lengthMode: '站位身高', scale: '身高计', note: '配镜当天' },
        { date: '2024-08-20', weight: 19.30, length: 109.0, head: 48.2, lengthMode: '站位身高', scale: '身高计', note: '' },
        { date: '2025-08-19', weight: 22.10, length: 116.0, head: 48.6, lengthMode: '站位身高', scale: '身高计', note: '' },
        { date: '2026-06-10', weight: 24.80, length: 121.5, head: 48.9, lengthMode: '站位身高', scale: '身高计', note: '低视力门诊当天' }
      ],
      vision: [
        { date: '2021-03-16', seR: -3.25, seL: -2.75, vaR: 0.40, vaL: 0.50, method: '检影验光 + 图形视力表', place: '演示医院 眼科' },
        { date: '2023-08-22', seR: -6.50, seL: -5.75, vaR: 0.30, vaL: 0.40, method: '散瞳验光 + 儿童视力表', place: '演示医院 视光中心' },
        { date: '2024-08-20', seR: -7.75, seL: -6.50, vaR: 0.25, vaL: 0.40, method: '散瞳验光 + 儿童视力表', place: '演示医院 视光中心' },
        { date: '2025-08-19', seR: -8.25, seL: -7.00, vaR: 0.25, vaL: 0.32, method: '散瞳验光 + 儿童视力表', place: '演示医院 视光中心' },
        { date: '2026-06-10', seR: -8.50, seL: -7.25, vaR: 0.25, vaL: 0.32, method: '散瞳验光 + 儿童视力表', place: '演示医院 眼科低视力门诊' }
      ],
      observations: [
        { date: '2024-08-20', follows: '看电视距离约 1 米', squint: '疲劳时偶有右眼外斜', rub: '每天数次揉眼', light: '晴天户外眯眼', note: '家长观察，非检查结果' },
        { date: '2025-08-19', follows: '看黑板要坐第一排', squint: '疲劳时偶有右眼外斜', rub: '每天数次揉眼', light: '晴天户外眯眼', note: '' },
        { date: '2026-06-10', follows: '看远处会歪头', squint: '疲劳时偶有右眼外斜', rub: '写作业 20 分钟后揉眼', light: '晴天户外眯眼', note: '' }
      ],
      /* 低视力康复与助学：辅具 / 使用场景 / 效果自述（自述，不是疗效评价） */
      rehab: [
        { id: 'r1', item: '远用望远镜式助视器', kind: '辅具', scenes: ['看黑板', '看路牌'], since: '2024-09', inUse: true, selfReport: '教室里能看清黑板中段，边上的字仍然看不清', source: '家长记录 + 学校资源教室老师反馈' },
        { id: 'r2', item: '大字课本（字号 ≥ 18 pt）', kind: '教材', scenes: ['语文', '英语阅读'], since: '2024-09', inUse: true, selfReport: '读课文速度比以前快一些，生字还是会漏', source: '学校资源教室' },
        { id: 'r3', item: '课桌调至第一排中央', kind: '环境', scenes: ['上课'], since: '2024-09', inUse: true, selfReport: '看投影比原来清楚', source: '班主任安排' },
        { id: 'r4', item: '桌面阅读架 + 可调台灯（照度 1000 lx）', kind: '环境', scenes: ['写作业', '画画'], since: '2025-03', inUse: true, selfReport: '写作业时低头少了，但 20 分钟后仍会累', source: '家长记录' },
        { id: 'r5', item: '拼音标注版试卷（A3 放大）', kind: '考试便利', scenes: ['单元测验'], since: '2025-09', inUse: false, selfReport: '申请过两次，老师说这次没排到；孩子说字还是小', source: '家长与学校沟通记录' },
        { id: 'r6', item: '语音读屏（平板）', kind: '辅具', scenes: ['课外阅读'], since: '2026-03', inUse: false, selfReport: '试过两次，孩子嫌慢，暂时不用；家长想再试', source: '家长记录' }
      ],
      visitPrep: {
        nextDate: '2026-12-09',
        dept: '眼科低视力门诊',
        bring: [
          '眼镜（当前这副）',
          '最近 3 次验光单（2024-08 / 2025-08 / 2026-06）',
          '学校资源教室的辅具使用记录（打印）',
          '家长观察表（眯眼/凑近/揉眼 各记了几天）',
          '想问的问题清单（本页可打印）'
        ],
        questions: [
          '孩子现在这副眼镜的度数，和去年比变了吗？',
          '黑板看不清，是度数不够，还是别的原因？',
          '学校能申请哪些考试便利？需要医院开证明吗？',
          '助视器孩子不爱用，有没有别的办法？',
          '多久复查一次验光比较合适？'
        ],
        lastVisit: {
          date: '2026-06-10',
          summaryRaw: '医生口头说明：继续戴镜；半年复查验光；建议学校提供大字材料；如突然视力下降、眼痛、黑影增多，尽快就诊。（家长当场记录，非逐字）'
        }
      }
    }
  ],

  /* 一图秀的治疗与检查条（独立泳道，只作时间参照，不表示因果） */
  events: {
    A: [
      { date: '2026-09-20', kind: 'exam', label: '出生（纳入眼底筛查随访）' },
      { date: '2026-10-20', kind: 'exam', label: '眼底筛查（1 次）' },
      { date: '2026-11-03', kind: 'exam', label: '眼底筛查（2 次）' },
      { date: '2026-11-17', kind: 'exam', label: '眼底筛查（3 次）' }
    ],
    B: [
      { date: '2019-08-14', kind: 'exam', label: '出生（27 周+2，0.95 kg）' },
      { date: '2019-09-03', kind: 'exam', label: '床旁眼底筛查' },
      { date: '2019-12-24', kind: 'exam', label: '眼底筛查（报告写 3 期）' },
      { date: '2019-12-26', kind: 'drug', label: '玻璃体腔注射（右眼）' },
      { date: '2020-01-16', kind: 'drug', label: '双眼激光光凝' },
      { date: '2021-03-16', kind: 'exam', label: '复查：病变退行（原文）' },
      { date: '2023-08-22', kind: 'drug', label: '首次配镜' }
    ]
  },

  /* 看板提醒：两列并置（表达面 / 检查面），不写因果、不写处置。
     只有两侧都有记录时才出现（读模型判断，不是手填） */
  alerts: {
    A: [
      { side: 'express', title: '家长观察（最近一次）', text: '能追视红球左右各 90°；偶有揉眼；不怕光。', since: '2026-11-17' },
      { side: 'metric', title: '筛查报告原文（最近一次）', text: '右眼：Ⅱ区，2 期，无附加病变；左眼：Ⅱ区，1 期，无附加病变。', since: '2026-11-17' }
    ],
    B: [
      { side: 'express', title: '家长观察（最近一次）', text: '看远处会歪头；写作业 20 分钟后揉眼；晴天户外眯眼。', since: '2026-06-10' },
      { side: 'metric', title: '检查记录（最近一次）', text: '等效球镜 右 −8.50 D / 左 −7.25 D；矫正视力 右 0.25 / 左 0.32。', since: '2026-06-10' }
    ]
  },

  /* 筛查时间窗的两条指南口径（原文照抄，不做取舍判断） */
  screeningWindows: [
    { id: 'w4_6', label: '口径①：生后 4–6 周', raw: '首次检查应在生后 4～6 周，或矫正胎龄 31～32 周开始', sourceId: 'S1', offsetDays: [28, 42] },
    { id: 'w31_32', label: '口径②：矫正胎龄 31–32 周', raw: '首次检查应在生后 4～6 周，或矫正胎龄 31～32 周开始', sourceId: 'S1', correctedWeeks: [31, 32] }
  ]
};
