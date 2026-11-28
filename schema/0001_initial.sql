/* 早产儿视网膜病（Retinopathy of Prematurity，ROP · 小早瞳宝 RopPal · 罕见病 R3 #71）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是家长与照护者随访视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * 早产儿视网膜病（ROP）数据层红线（0 主观判断列）：
 *   A. 全库不设任何主观判断类、综合评分推算类或入选资格类列名；
 *   B. ICROP3（2021）与《86 个罕见病病种诊疗指南（2025 年版）》第 71 章（P417–P422）的分区/分期/附加病变仅原话照录，工作台绝不推算复查间隔或是否需要治疗；
 *   C. 9 大分组 24 项核心指标（含 ICROP_STAGE_ZONE_GRADE / PLUS_DISEASE_VASCULAR_GRADE / PERIPHERAL_VASCULARIZATION_GRADE 三项离散散点）仅存客观测量值、设备/测量方式可比组与报告自带参考区间；
 *   D. 临床研究粗筛仅存核对项数（matched_count / checked_count / unknown_count），pct 读时计算；
 *   E. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（feelings_logs 缺省为 1），
 *      读模型看板摘要 / 复诊导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与页面目录（4） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key   TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  age_years     INTEGER,
  meta          TEXT,            -- 侧栏第二行（如 出生2个月 · 男 · 孕30+5周/1320g · 母亲代记 / 7岁3个月 · 女 · 孕27+2周/950g · 父亲代记）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- 患儿出生日（YYYY-MM-DD，用于计算日龄与矫正胎龄，无则 NULL）
  anchor_label  TEXT,            -- 如「出生日（纳入眼底筛查随访）」「出生日（学龄长期随访起点）」
  action_plan   TEXT,            -- 门诊随访与散瞳/紧急就医提示【病历/医生口头原话照录】，界面不生成；无则 NULL
  dash_keys     TEXT,            -- JSON 数组：看板快捷卡键序
  created_on    TEXT,
  is_demo       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, key)
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- 9大随访分组 key
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（连续曲线） / dots（离散散点，不连折线）
  change_mode   TEXT NOT NULL DEFAULT 'abs',   -- pct / abs
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联 NHC 2025（第71章 P417–P422）/ ICROP3（2021）/ 中国ROP筛查指南（2014）条目，无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_group_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  category    TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, category)
);

/* ---------- 二、核心眼科筛查、生长与随访指标（1） ---------- */

CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- NICU住院期 / 急性期眼底筛查 / 退行与屈光随访 / 学龄低视力随访 / 家长日常观察
  value         REAL,            -- 数值型测量值
  value_text    TEXT,            -- 补充文本
  unit          TEXT,
  ref_low       REAL,            -- 报告自带参考下限
  ref_high      REAL,            -- 报告自带参考上限
  method        TEXT,            -- 散瞳间接检眼镜+RetCam / 卧位身长 / 站位身高 / 散瞳检影验光 / IOLMaster眼轴 / 家长观察
  org           TEXT,            -- 检查机构或「家长代记」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、早产儿视网膜病（ROP）专属临床实体（7） ---------- */

/* 1. 出生胎龄、体重、吸氧史与首筛时间窗原话照录 */
CREATE TABLE IF NOT EXISTS rop_birth_profiles (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key              TEXT NOT NULL REFERENCES subjects(profile_key),
  birth_date               TEXT,            -- 出生日期 YYYY-MM-DD
  gestational_weeks_text   TEXT NOT NULL,   -- 出生孕周原文（如 30周+5天 / 27周+2天）
  birth_weight_g           REAL,            -- 出生体重（g）
  oxygen_history_text      TEXT,            -- NICU 呼吸支持/吸氧史出院记录原话照录
  screening_criteria_text  TEXT,            -- 纳入眼底筛查口径原文（如 出生体重<2000g 或孕周<32周）
  first_screen_window_text TEXT,            -- 双口径首筛日历窗口原文（生后4–6周 / 矫正胎龄31–32周）
  stop_criteria_text       TEXT,            -- 终止急性期眼底筛查的书面报告原话（未到则 NULL 或原文说明）
  recorder_role_text       TEXT,            -- 代记者角色（母亲代记 / 父亲代记 / 家属代记）
  report_org               TEXT,
  report_ref               TEXT,
  is_private               INTEGER NOT NULL DEFAULT 0,
  ver                      INTEGER NOT NULL DEFAULT 1,
  superseded_by            INTEGER,
  created_on               TEXT
);

/* 2. ROP 干预术式、屈光配镜与低视力康复历程（同步一图秀泳道，照手术/门诊记录抄录，不写药名剂量） */
CREATE TABLE IF NOT EXISTS rop_intervention_logs (
  id                      INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key             TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind             TEXT NOT NULL,    -- anti_vegf_injection / laser_photocoagulation / vitreoretinal_surgery / optical_correction / amblyopia_patching / low_vision_rehab / other
  title                   TEXT NOT NULL,    -- 简短标签（用于一图秀泳道）
  regimen_text            TEXT,             -- 照手术记录/门诊处方抄录的术式类别与配镜/康复原话（不给用药与剂量建议）
  start_date              TEXT NOT NULL,
  end_date                TEXT,             -- NULL 表示持续执行/在用中
  eye_laterality          TEXT,             -- 右眼 / 左眼 / 双眼
  follow_up_interval_note TEXT,             -- 医生书面写明的复查间隔原话
  school_env_note         TEXT,             -- 配镜、遮盖、教室座位或台灯照明备注原话
  status_text             TEXT,             -- 进行中 / 已完成 / 定期复查中
  org                     TEXT,
  note                    TEXT,
  is_private              INTEGER NOT NULL DEFAULT 0,
  ver                     INTEGER NOT NULL DEFAULT 1,
  superseded_by           INTEGER,
  created_on              TEXT
);

/* 3. 眼底筛查分区/分期原文与血管化进度独立轨道（承载 3 项离散散点指标） */
CREATE TABLE IF NOT EXISTS rop_fundus_screenings (
  id                               INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key                      TEXT NOT NULL REFERENCES subjects(profile_key),
  screened_on                      TEXT NOT NULL,
  pma_weeks_text                   TEXT,            -- 矫正胎龄原文（如 矫正胎龄 35周+1天）
  exam_method                      TEXT NOT NULL,   -- 散瞳后间接检眼镜 / RetCam广角眼底照相 / 门诊眼底复查
  zone_verbatim_text               TEXT NOT NULL,   -- 分区原文（如 右眼 Ⅱ区 / 左眼 Ⅱ区）
  stage_verbatim_text              TEXT NOT NULL,   -- 分期原文（如 右眼 2期 / 左眼 1期 / 病变退行）
  plus_verbatim_text               TEXT,            -- 附加病变原文（如 无附加病变 / 右眼伴附加病变）
  icrop_stage_zone_grade           INTEGER,         -- ICROP 分区分期离散节点（0–3 级，不连折线）
  plus_disease_vascular_grade      INTEGER,         -- 附加病变与后极部血管离散节点（0–3 级，不连折线）
  peripheral_vascularization_grade INTEGER,         -- 周边视网膜血管化推进离散节点（0–3 级，不连折线）
  full_report_verbatim             TEXT,            -- 眼底筛查报告完整原文照抄
  next_screen_date                 TEXT,            -- 门诊预约单抄录的下次复查日期（非系统推算）
  org                              TEXT,
  note                             TEXT,
  is_private                       INTEGER NOT NULL DEFAULT 0,
  ver                              INTEGER NOT NULL DEFAULT 1,
  superseded_by                    INTEGER,
  created_on                       TEXT
);

/* 4. 家长日常视觉行为观察表达面与同期检查并置台账（零因果推断） */
CREATE TABLE IF NOT EXISTS parent_vision_observations (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  observed_on       TEXT NOT NULL,
  scene_kind        TEXT NOT NULL,   -- visual_tracking / outdoor_light / classroom_reading
  behavior_summary  TEXT NOT NULL,   -- 家长可直接观察到的行为原文（如 追视红球90° / 写作业20分钟后揉眼）
  tracking_note     TEXT,            -- 追视/看黑板/看电视距离观察
  strabismus_note   TEXT,            -- 眼位与歪头观察（如 疲劳时偶有右眼外斜 / 未见）
  eye_rubbing_note  TEXT,            -- 揉眼频次观察
  photophobia_note  TEXT,            -- 户外眯眼/畏光观察
  paired_exam_note  TEXT,            -- 同期并置眼底筛查或验光数值原文（仅并列展示不写因果）
  recorder_role     TEXT,            -- 母亲代记 / 父亲代记
  org               TEXT,
  note              TEXT,
  is_private        INTEGER NOT NULL DEFAULT 0,
  ver               INTEGER NOT NULL DEFAULT 1,
  superseded_by     INTEGER,
  created_on        TEXT
);

/* 5. 矫正月龄与生长发育测量轨道（区分卧位身长与站位身高可比组，不画百分位、不判达标） */
CREATE TABLE IF NOT EXISTS corrected_growth_logs (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key        TEXT NOT NULL REFERENCES subjects(profile_key),
  measured_on        TEXT NOT NULL,
  corrected_age_text TEXT,            -- 矫正月龄/矫正胎龄文本
  chrono_age_text    TEXT,            -- 实足月龄/年龄文本
  weight_kg          REAL,            -- 体重（kg）
  length_cm          REAL,            -- 身长/身高（cm）
  length_mode        TEXT NOT NULL,   -- 卧位身长 / 站位身高（换方式不连线）
  head_circ_cm       REAL,            -- 头围（cm）
  scale_device       TEXT,            -- 测量工具（如 NICU床旁秤 / 门诊婴儿秤 / 身高计）
  org                TEXT,
  note               TEXT,
  is_private         INTEGER NOT NULL DEFAULT 0,
  ver                INTEGER NOT NULL DEFAULT 1,
  superseded_by      INTEGER
);

/* 6. 屈光验光、眼轴长度与最佳矫正视力独立轨道（右眼/左眼分列不合并） */
CREATE TABLE IF NOT EXISTS refraction_vision_exams (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key        TEXT NOT NULL REFERENCES subjects(profile_key),
  examined_on        TEXT NOT NULL,
  exam_method        TEXT NOT NULL,   -- 散瞳检影验光 + 儿童视力表 / 综合验光仪 + ETDRS
  se_od_d            REAL,            -- 右眼等效球镜（D）
  se_os_d            REAL,            -- 左眼等效球镜（D）
  bcva_od_logmar     REAL,            -- 右眼最佳矫正视力（logMAR）
  bcva_os_logmar     REAL,            -- 左眼最佳矫正视力（logMAR）
  axial_length_od_mm REAL,            -- 右眼眼轴长度（mm）
  axial_length_os_mm REAL,            -- 左眼眼轴长度（mm）
  iop_od_mmhg        REAL,            -- 右眼眼压（mmHg）
  iop_os_mmhg        REAL,            -- 左眼眼压（mmHg）
  cycloplegia_note   TEXT,            -- 散瞳方式与配合度备注原话
  next_due_note      TEXT,            -- 下次验光/眼底复查安排原话
  org                TEXT,
  note               TEXT,
  is_private         INTEGER NOT NULL DEFAULT 0,
  ver                INTEGER NOT NULL DEFAULT 1,
  superseded_by      INTEGER
);

/* 7. 低视力辅具、照明环境与助学便利台账（家长/资源教室自述，不作疗效打分） */
CREATE TABLE IF NOT EXISTS low_vision_school_aids (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on           TEXT NOT NULL,
  aid_category        TEXT NOT NULL,   -- optical_aid / electronic_aid / classroom_env / exam_accom
  aid_name            TEXT NOT NULL,   -- 如 远用望远镜式助视器 / 大字课本 / 第一排中央座位 / A3放大试卷
  use_scene           TEXT,            -- 使用场景（看黑板 / 语文英语阅读 / 写作业 / 单元测验）
  school_support_note TEXT,            -- 学校资源教室/班主任沟通与落实情况原话
  self_report_note    TEXT,            -- 孩子与家长使用体验自述（非疗效评价）
  active_flag         INTEGER NOT NULL DEFAULT 1,
  org                 TEXT,
  note                TEXT,
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

/* ---------- 四、私密感受、复诊准备与临床研究（4） ---------- */

CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / nicu_anxiety / screening_stress / school_worry
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- 散瞳筛查心疼焦虑 / 复查等待压力 / 学龄助学沟通心情
  body          TEXT NOT NULL,
  author        TEXT,            -- 母亲（代记） / 父亲（代记）
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / bring_item / school_cert
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明（如 筛查报告原文 / 散瞳护理 / 验光变化 / 学校大字试卷证明）
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、资料档案、用药、医院与导入闭环（9） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 眼底筛查报告 / NICU出院记录 / 手术记录 / 散瞳验光单 / 低视力评估
  reported_on   TEXT,
  source_state  TEXT,            -- 原件已登记 / 官方入口 / 未取得原件 / 仅题录
  key_finding   TEXT,            -- 报告原话摘录
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,            -- 已登记 / 已核对 / 待核对
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,            -- 处方医嘱原文照录（以处方为准，不写推算剂量）
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS profile_facts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key      TEXT NOT NULL,
  fact_value    TEXT NOT NULL,
  fact_date     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  UNIQUE (profile_key, fact_key, ver)
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT             -- pending / partial / done / failed
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0,
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,            -- duplicate / unit_mismatch / method_mismatch
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_rop_birth_profile ON rop_birth_profiles(profile_key, birth_date);
CREATE INDEX IF NOT EXISTS idx_rop_intervention_profile ON rop_intervention_logs(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_rop_fundus_profile ON rop_fundus_screenings(profile_key, screened_on);
CREATE INDEX IF NOT EXISTS idx_parent_obs_profile ON parent_vision_observations(profile_key, observed_on);
CREATE INDEX IF NOT EXISTS idx_growth_profile ON corrected_growth_logs(profile_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_refraction_profile ON refraction_vision_exams(profile_key, examined_on);
CREATE INDEX IF NOT EXISTS idx_school_aids_profile ON low_vision_school_aids(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
