# SPEC · 小眼宝 RopPal（早产儿视网膜病家长工作台）

> 状态：**G1 草案（未签认）** ｜ 版本 v0.1 ｜ 2026-11-25
> 上游：`docs/BRIEF.md`、`docs/USER-RESEARCH.md`、`docs/SCENARIOS.md`、`docs/DIFF-MATRIX.md`
> 下游：`prototypes/v0.1/`（已交付）、`docs/PROTOTYPE-REVIEW.md`（G2 待签）
> 本 SPEC 不替代用户确认；原型与本文冲突时以原型为准并回改本文。

## 1. 目标与非目标

**目标（一期）**：让 ROP 患儿家长在同一处完成四件事——
① 把指南的"生后 4–6 周 / 矫正胎龄 31–32 周"换算成**日历日期**，并看见"下次复查到了没有"；
② 把报告上的**分区与分期原文**照抄下来、按时间排好，并转成要问医生的话；
③ 按**矫正月龄**看生长，同时保留实足月龄；视力与屈光按实足年龄单独记；
④ 维护**低视力康复与助学清单**，并与复诊准备清单联动。

**非目标（一期不做，且界面不占位）**：诊断与分期解释、严重程度判断、是否需要治疗、预后与概率、复查间隔推算、
用药与剂量、合成分/百分位/评分、账号与云同步、导出与共享、学校政策结论、真实病历数据。

## 2. 用户与主体模型

| 概念 | 定义 | 一期实现 |
|---|---|---|
| 主体 `subject` | 患儿（本台由家长代记） | 两套合成档案 A / B，`demo-data.js` → `profiles[]` |
| 代记者 `recorder` | 家长本人（母亲或父亲） | 一期只有单一代记者，不做多用户 |
| 告知对象 | 接诊医生（只读屏幕或打印） | 一期只做"复诊准备清单"这种能照着念的产物 |
| 派生量 | 矫正胎龄、矫正月龄、窗口日期、距今天数 | **读取时算，不落库**（见 §5.2） |

## 3. 信息架构

```
看板（home）
├── 状态卡（D+N 天数 / 今天矫正胎龄 / 下次复查 + 两个出口按钮）
│   └── 出口：①「看筛查时间窗（按矫正胎龄排）」②「疾病概要：早产儿视网膜病是什么？」（primer 第二入口）
├── 看板提醒（表达面 = 家长观察 / 检查面 = 报告原文或检查值，两列并置）
├── 常用入口（分期原文整页 / 康复助学整页 / 一图秀整页）
├── 一图秀（横轴＝矫正月龄，≤3 条线，含治疗与检查独立泳道）
└── 指标卡（2 组：生长 / 视力与屈光；与一图秀同一目录）
页签
├── ① 筛查时间窗：两条口径→日期 + 下次复查卡 + 历次报告 + 指南原文折叠
├── ② 分期与分区原文：原文照抄表 + 字面计数 + 问句生成 + 整页（含治疗记录）
├── ③ 矫正月龄与生长：两套月龄 + 测量表 + 生长指标卡 → 整页（含视力与屈光）
├── ④ 康复助学与就诊准备：康复清单（可勾选联动）+ 就诊准备
└── ⑤ 疾病概要：四段摘要 + 整页（primer 模块，第三入口）
```

## 4. 边界清单（信息三层，逐条可测）

本台整体只做**第 ① 层（记录）与第 ② 层（解释）**，**第 ③ 层（判断）一句都不生成**。

| # | 不做 | 具体到界面 |
|---|---|---|
| B1 | **不解释分区与分期的含义** | 「②」页首固定红条"本台不解释这些词的含义"；全站无"Ⅰ区表示…""3 期意味着…"句式；只在整页里给指南的分区**几何定义**原文（属于"什么是 Ⅰ 区"的客观定义，不是"你的孩子意味着什么"），且明确标注来自 S1 |
| B2 | **不判断严重程度 / 是否需要治疗 / 会不会自愈** | 全站无"严重/需要处理/需要治疗/会自愈/可以观察"字样；`check-wording` 8 条规则 0 命中 |
| B3 | 不诊断、不写"确诊/患有" | 报告原文照抄（`stageRaw` 等），不生成结论 |
| B4 | 不做预后与概率 | 无"以后视力会…""概率"表述；指南里"一次治愈率较高"等句子**不抄入** |
| B5 | **不用分区分期推算复查间隔** | 时间窗页把表 71-1 的 5 档间隔原文放进折叠区，并写明"本台不拿报告去算间隔"；下次日期只来自家长抄录 |
| B6 | 不做因果推断 | 家长观察与检查记录两列并置，无"因为/导致/提示"；一图秀泳道写"只作时间参照，不表示因果" |
| B7 | 不做用药建议、剂量、换算 | 治疗记录只有四列（日期/做了什么/地点/记录方式），无药名与剂量 |
| B8 | 不做百分位/评分/合成分 | 生长页明写"不画百分位、不判达标"；康复清单不打分、不排序 |
| B9 | 不做单位换算与"正常/异常"判定 | 记录数值 + 单位 + 方法；参考区间不落库 |
| B10 | 不做账号、云同步、导出 | 原型零网络请求（CDP B2）；导出列为二期 |

### 4.1 疾病概要的固定出口（36 号 §2.2 第三档，**本项目取 source-order**）

ROP 属**非肿瘤慢性眼病**：既无病期与线序，也不是"按受累器官分组"那类病种（手段是按干预方式类别列的）。
因此本项目**不使用** 36 号 §2.2 登记的两句排序口径，而使用 36 号与 `check-primer-links.mjs` 的**第三档**：

```js
ordering: {
  mode: 'source-order',
  rationale: '指南按手段类别顺序列举（冷冻/激光/抗 VEGF/手术），来源未给统一排序依据；本病无病期与线序、亦不按受累器官分组，故按来源原文顺序呈现，不作任何临床排序。',
  sourceUrl: 'https://…/86个罕见病病种诊疗指南（2025年版）…pdf'
}
```

固定出口原话（写入 `primer-data.js` → `landscape.exit` **与** `landscape.points` 双写，因为 L13 只扫 `intro / points / groups`）：

> 以上是文献与指南里列出的手段**类别**，按指南原文列出的顺序呈现，不代表任何一项适合你。选哪一个，这一句需要问你的医生。

配套约束（非肿瘤病种）：治疗全景段**只写手段类别**，不写药名、剂量、疗程、疗效排序、手术指征。
治疗记录里出现的"玻璃体腔注射""激光光凝"是家长照手术记录抄的**原文术式名**，不含药名与剂量。

### 4.2 指南原文的引用边界（本项目最容易被误读的一条）

- **可以抄**：分区定义（"以视盘为中心…两倍为半径所画圆圈"）、分期定义（"交界线""嵴""部分视网膜脱离"）、
  筛查标准、起始时间、间隔档位、终止随诊指征——这些是**文件里写了什么**（第 ② 层）。
- **不可以写**：这些定义对**这个孩子**意味着什么、属于轻还是重、要不要处理（第 ③ 层）。
- 界面上的执行方式：「②」页只放**报告原文**（不给术语字典）；指南的几何定义只出现在**折叠区**并标注来源与页码。
  这样家长不会在"看自己报告"的路径上撞到"解释"。

## 5. 数据模型（候选，待 G2 后细化）

**分层原则**：事实层不跟页签走；页面只读"读模型"；派生值（矫正月龄、窗口日期、归一化坐标、差值文本）只算不存。

### 5.1 事实层（entities）

| 实体 | 关键字段 | 一期载体 |
|---|---|---|
| `subject` | `id`, `displayName`(化名), `anchorDate`, `gaAtBirth{weeks,days}`, `birthWeight`, `birthLength` | `profiles[]` |
| `screeningVisit` | `date`, `gaRaw`, `place`, `exam`, `stageRaw`, `zoneRaw`, `stageCodeRaw`, `plusRaw`, `nextDate`, `source` | `profiles[].visits[]` |
| `treatmentRecord` | `date`, `what`, `place`, `recordedAs`, `note` | `profiles[].treatments[]` |
| `growthMeasure` | `date`, `weight`, `length`, `lengthMode`, `head`, `scale` | `profiles[].measures[]` |
| `visionExam` | `date`, `seR`, `seL`, `vaR`, `vaL`, `method`, `place` | `profiles[].vision[]` |
| `parentObservation` | `date`, `follows`, `squint`, `rub`, `light`, `note` | `profiles[].observations[]` |
| `rehabItem` | `id`, `item`, `kind`, `scenes[]`, `since`, `inUse`, `selfReport`, `source` | `profiles[].rehab[]` |
| `visitPrep` | `nextDate`, `dept`, `bring[]`, `questions[]`, `lastVisit{date,summaryRaw}` | `profiles[].visitPrep` |
| `screeningPlan` | `nextDate`, `nextWhat`, `nextPlace`, `nextSource`, `criteriaRaw`, `enteredBy` | `profiles[].screeningPlan` |
| `careEvent` | `date`, `kind`(drug/exam), `label` | `events[profileId][]` |

**刻意缺失的字段**（有意的，不是漏）：`stageMeaning` / `severity` / `score` / `grade` / `diagnosis` /
`prognosis` / `needsTreatment` / `dose` / `recommendation` / `effect` / `outcome`。
这十一类一旦进数据结构，就等于把第 ③ 层判断偷偷存进事实层；`check-wording.mjs` 的「判定列」规则会拦其中的键名写法。

### 5.2 读模型（派生，不落库）

| 读模型 | 从哪来 | 给谁用 |
|---|---|---|
| `correctedDaysAt(p,date)` / `correctedMonths()` / `chronoMonths()` | 出生日 + 出生孕周（纯日期算术） | 时间窗、生长表、指标卡、一图秀 |
| `windowDates(p, w)` | `screeningWindows[]`（两条口径原文）+ 出生数据 | 「①」页的日期区间 |
| `dateStatus(date)` | 与 `meta.updated` 比较 | 下次复查卡、状态卡（只输出"还有 N 天/就是今天/已过 N 天"） |
| `metricSeries(code)` | 事实层按指标代码取数；`length` 按 `lengthMode` 再分组 | 指标卡、一图秀 |
| `metricGroups[]` | 静态目录（`demo-data.js` → `metricGroups`） | 指标卡与一图秀**共用**（保证组名/顺序/项数一致） |
| `dashboardAlerts` | 表达面与检查面各自最新一条 | 看板两列并置（只有一侧时不弹提醒） |
| 归一化坐标 / 差值文本 | 读取时算（全期 min–max；`changeMode` 决定绝对量或百分比） | 图表与卡面，**不存** |

### 5.3 演进走查（`docs/14-HTML-AND-DATA-CONTRACT.md` 要求）

| 变化 | 结果 |
|---|---|
| 把「②」页拆成"分区"和"分期"两页 | 事实不变，只换读模型呈现 → 不需要迁移 |
| 新增一条家长观察字段（如"歪头"） | `observations[]` 加字段 + 界面一列 → 不建新表 |
| 换医院导致报告格式变化 | 新增 `visits[]` 一条，`stageRaw` 存新原文 → 旧点不改写 |
| 治疗记录要加"手术记录照片" | 事实层加 `attachmentId`，不改现有列 |
| 视力改记 logMAR | 新起可比组（`method` 变），旧点不换算 |
| 两套档案切换 | 清空 UI 状态（翻面/勾选/筛选），事实各自独立 |
| 二期接导出/同步 | 事实层已带 `id`/`date`/`source`，可加 `revision` 而不改结构 |

## 6. 验收（G1 层，逐条可执行）

| ID | 判据 | 手段 | 现状 |
|---|---|---|---|
| AC1–AC10 | 见 `docs/BRIEF.md` §6 | `node scripts/probe-cdp-universal.mjs` | **11/11 通过**（见 `MILESTONE-EVIDENCE.md` §3） |
| AC11 | 疾病概要四段 + L1–L13 链接语义 | `node scripts/check-primer-links.mjs` | 28 项结构 / 25 PASS / 0 FAIL（含 L13） |
| AC12 | 患者可见文案红线（8 条禁词） | `check-wording.mjs .`（经 `npm run check`） | 扫 4 文件 0 命中 |
| AC13 | 家族合同与审计三态 | `npm run check`、`npm run audit:loop` | 均 EXIT=0（15 pass / 6 skip / 0 fail） |
| AC14 | README `## 疾病概要` 四段与数据同源 | `check-conformance.mjs` 的 `primer/README` | 见 `MILESTONE-EVIDENCE.md` §5 |
| AC15 | 主题 ≥2 套 + 大字 + 减少动效 | 人工（3 套 / 3 档 / 有效） | 通过（人工） |

## 7. 文档与唯一源约定

- **疾病概要唯一源** = `prototypes/v0.1/primer-data.js`（`window.DISEASE_PRIMER`，四段 id 固定 `definition/evidence/landscape/trend`）。
  README 的 `## 疾病概要` 是同一份内容的正文版，人工同步；标题必须与数据一致。
- **演示数据唯一源** = `prototypes/v0.1/demo-data.js`（`window.ROP_DEMO`）。指标目录只在那里定义一次。
- 疾病概要**不**从 `demo-data.js` 复制内容（避免两份真相）。

## 8. 风险与未决（G2 需拍板）

| # | 风险/未决 | 需要谁拍板 |
|---|---|---|
| R1 | 零访谈，模块优先级可能整体错位 | 开发者 + 家长代表 |
| R2 | 两条筛查口径并列是否会让家长更困惑（`SCENARIOS` S1） | 开发者 + 家长 |
| R3 | 「②」页是否要提供**术语字典**（只放指南原文定义）——现在只放在折叠区 | 开发者（怕被读成解释） |
| R4 | 生长页是否需要"家长手动切换矫正/实足月龄"的开关（现在固定双列） | 产品 |
| R5 | 康复清单是否允许家长自定义条目（现在结构支持，界面未做新增） | 产品 |
| R6 | README 四段是否需要脚本从 primer-data 生成（现在人工同步） | 维护者 |

## 9. 二期候选（不排期）

导出/打印（复诊清单、康复清单）、换人交接（多代记者）、学校材料草稿（需先调研政策口径）、
跨年关键字检索、logMAR 视力可比组、随访间隔地方差异调研。
