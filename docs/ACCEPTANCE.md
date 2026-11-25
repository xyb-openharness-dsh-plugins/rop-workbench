# 验收记录 · 小眼宝 RopPal（ROP 家长工作台）

> 版本 **0.1.0**（`VERSION` / `package.json` / `prototypes/v0.1/demo-data.js` 的 `meta.version` 三处一致）
> 验收日期：2026-11-25 ｜ 环境：Windows 10（i5-10200H / 64 GB）/ Node v24.22.1 / Chrome（本机安装，headless=new）
> **本文件只记录实际跑过的。** 没跑的写"未验证"并给原因，不用"应当可用"顶替。

## 0. 环境与版本

| 项 | 值 |
|---|---|
| 代码版本 | **本目录不是 git 仓库**（`git status` → `fatal: not a git repository`），因此没有 commit/hash；本轮也**未获授权**做 commit / push |
| 包名称 / 版本 | `@xyb-community/rop-workbench` / `0.1.0` |
| tgz / SHA-256 | **未打包、未安装**（本轮只做原型，不走装机） |
| Desktop 版本 / 实际 profile | **未接入**：未在 DSH Desktop 里加载过 |
| Agent 是否运行在目标 Desktop 内 | 否（本会话跑在子代理侧） |
| 原型指纹 | `index.html` sha256 前 24 位 `1669a27c2e25113251ad2dc7`（126,621 B / 2,281 行） |
| 病种定位 | 卫健委《86 个罕见病病种诊疗指南（2025 年版）》**第 71 章**，正文 **P417–P422**（PDF 页序 421–426） |

## 1. 分层验收（一层绿不等于下一层绿）

| 层 | 结论 | 证据 |
|---|---|---|
| **L1 静态 / 语法 / 包合同** | **通过** | `npm run check` → **EXIT=0**（随包文件占位符 0；患者可见文案 4 文件 8 条规则 **0 命中**；底本残留 41 文件 0 命中；链接断言 28 项结构 25 通过 0 失败） |
| **L2 家族审计三态** | **通过（含 6 项 skip）** | `npm run audit:loop` → **EXIT=0**，**15 pass / 6 skip / 0 fail**；skip 逐条写原因（见 §3） |
| **L3 原型浏览器行为** | **通过** | `node scripts/probe-cdp-universal.mjs` → **EXIT=0**，**11/11 PASS**（含 **B9 390/1440 零整页横向溢出**） |
| **L4 疾病概要链接语义** | **通过（静态）** | `node scripts/check-primer-links.mjs` → **EXIT=0**，28 项结构 / 25 PASS / 0 FAIL；**L13 固定出口 ✓** |
| **L5 家族 conformance（`npm run audit`）** | **失败：28/38 通过 · 8 失败 · 2 待人工** | 8 条失败**全部**是 M2/M3/M5 里程碑项；同族样板 `alagille-workbench` 跑同一脚本也是 **28/38** 且失败项同名（见 §3） |
| **L6 打包 / 装机 / Desktop 加载** | **未验证** | 未打包、未安装；本轮未获授权做装机 |
| **L7 业务闭环（真实数据、真实用户）** | **未验证** | 零访谈（`USER-RESEARCH.md` §0）；无真实病历数据（且不该有） |
| **L8 医学内容与措辞边界** | **通过（静态 + 人工逐字）** | ① 全站无"解释分期含义/需要治疗/会自愈/预后"字样（`check-wording` 0 命中 + 逐字复核表 8 条）；② 治疗全景只写**类别**、无药名；③ 固定出口原话双写且 L13 断言；④ 不拿分区分期推复查间隔（页面明写） |

## 2. 交付物验收（本轮 13 件）

| # | 交付物 | 状态 | 证据 |
|---|---|---|---|
| 1 | `docs/USER-RESEARCH.md` | 完成 | **§0 零访谈声明**、三层证据分级、8 条疾病特征映射、7 条缺口 |
| 2 | `docs/BRIEF.md` | 完成 | 一期 6 模块、不做 9 条、C1–C9 硬约束、AC1–AC10、5 风险 |
| 3 | `docs/SCENARIOS.md` | 完成 | **8 条**（一期 6 + 二期 2），逐条五层落地 + 反向检查 |
| 4 | `docs/DIFF-MATRIX.md` | 完成 | **4 条**（D1/D2/D3 骨架 + D4），每条六项 |
| 5 | `docs/SPEC.md` | 完成（G1 草案，未签） | 边界 B1–B10；**§4.1 出口取 source-order 并写明理由**；§4.2 引用边界 |
| 6 | `research/PRIMER-DRAFT.md` | 完成 | 四段草稿 + **6 条改稿留痕**（含删药名、删"自行消退"） |
| 7 | `research/SOURCES-LEDGER.md` | 完成 | **S1–S7** 逐条实测；1 条弃用；1 处页码纠错（#417 是页码） |
| 8 | `prototypes/v0.1/index.html` | 完成 | 单文件 126,621 B；`file://` 直开；CDP B2/B3（零外链、无 import/fetch） |
| 9 | `prototypes/v0.1/demo-data.js` | 完成 | 两套合成档案 A/B；2 组 7 指标；换测量方式的拆组数据 |
| 10 | `prototypes/v0.1/primer-data.js` | 完成 | 四段 id 齐全；**landscape 同时有 `points` 与 `exit`**（L13 绿） |
| 11 | `docs/PROTOTYPE-REVIEW.md` | 完成（**G2 未签**） | §1 摘要哈希；§3 12 条人眼走查；§4 8 条逐字复核；§5 7 条偏差 |
| 12 | `docs/MILESTONE-EVIDENCE.md` | 完成 | 四条命令输出原文 + 9 条未验证项 |
| 13 | `docs/ACCEPTANCE.md`（本文件）+ `README.md` `## 疾病概要` | 完成 | README 四段小标题与 `primer-data.js` 同源（`check-conformance` 的 `primer/README` 已不在失败列表） |

## 3. 两种"家族一致性"的明细

### 3.1 `npm run audit:loop`（EXIT=0，15 pass / 6 skip / 0 fail）

| skip 项 | 原因（脚本原文摘要） | 本轮是否需要处理 |
|---|---|---|
| `data-dir` | 尚无「资料目录」能力（pickDirectory / setDataRoot / `/root` 写入端点皆无） | 否，M0 骨架阶段 |
| `patient-create` | 尚无患者/档案功能面（无创建入口、无 `/profiles` 路由、无建表） | 否，M3 |
| `schema-words` | 无 `schema/` 目录（M3 未开始） | 否，M3 |
| `trial-chain` | 本仓无临床试验后端且 `research/` 无试验快照 | 否，本项目不做试验匹配 |
| `trial-snapshot` | `no clinical snapshot found` | 否，同上 |
| `ui-parity` | 还没有 `prototypes/v0.2` 或 `public/` | 否，M5（G2 之后） |

### 3.2 `npm run audit`（EXIT=1，28/38 通过 · 8 失败 · 2 待人工）

| 失败项 | 归属 | 交叉证据 |
|---|---|---|
| `version/lib` 缺 `lib/version.js` | 脚手架结构（M2） | `alagille-workbench` 同项失败 |
| `panel/单一来源` 缺 `lib/layout.js` | 同上 | 同上 |
| `panel/customFrame` 无 `customFrame: true` | 同上 | 同上 |
| `check/单测` 检查链缺 `node --test` | 脚手架 `package.json`（本轮**不许改门禁链**） | 同上 |
| `docs/DEV-PLAN` | 文档（本轮 13 件之外） | 同上 |
| `docs/强约束` 缺 `DEV-REQUIREMENTS-<日期>.md` | 文档（同上） | 同上 |
| `ui/外壳入口` 界面只在 `prototypes/v0.1` | M5（G2 签认后才提升 `public/`） | 同上 |
| `ui/外壳自绘` `lib/client.js` 自绘卡片且无 `UI_ENTRY` | M5 | 同上 |

> **没有为了让 `npm run audit` 变绿去动 `scripts/`、`lib/`、`package.json` 检查链**——那是脚手架与后续里程碑的活，且任务明确禁止改门禁。
> 结论按实写：**conformance 未通过，8 条失败全部为里程碑项且与同族样板一致**。

## 4. 通用验收矩阵（模板 ID 逐条结论）

| ID | 层级 | 操作和预期 | 真实结果 | 证据 | 结论 |
|---|---|---|---|---|---|
| ACC-00 | 静态 | `dsh-wb-cli audit` 无 fail | 未跑该 CLI（本机未装）；等价脚本 `check-conformance.mjs` 跑出 8 fail（均为里程碑项，见 §3.2） | `npm run audit` | **失败（已知，见 §3.2）** |
| ACC-01 | 静态 | 语法/包合同/清单 | `node --check dsh/index.js`、`node --check lib/client.js`、`check-workbench-package.mjs` 全过 | `npm run check` EXIT=0 | **通过** |
| ACC-02 | 集成 | 代表业务链与主体隔离 | 原型层：两套档案切换整页联动、翻面状态清空（人工 M8）；**无业务后端** | `PROTOTYPE-REVIEW.md` M8 | **部分（仅原型层）** |
| ACC-03 | 包 | 从 tgz 安装，版本/hash 一致 | 未打包未安装 | — | **未验证** |
| ACC-04 | UI | 已安装列表→入口→业务页 | 未接入 Desktop | — | **未验证** |
| ACC-05 | UI | 无会话可用、所选布局、原生会话 | 未接入 | — | **未验证** |
| ACC-06 | UI | 一级/二级页与配置弹窗逐项对照 | 原型层：6 页签 + 6 个整页路由（chart-full / window-full / staging-full / growth-full / rehab-full / visit-prep）可开 | CDP B4 + 人工 | **部分（原型层通过）** |
| ACC-07 | UI | 窄容器/大字/翻面/趋势/键盘 | 390 与 1440 零横向溢出；3 档字号；翻面卡高不变（174）；单点不连线；Tab 可达（原生 button） | CDP B5/B6/B9 + 人工 M7 | **通过（Chromium 下）** |
| ACC-08 | 跨页 | 单一事实新增后各页一致 | 指标目录单一源（`metricGroups`+`metrics`），指标卡与一图秀同源；切档案后各页同步 | 人工 M8 + `__ROP_PROBE__` | **通过（原型层）** |
| ACC-09 | 文件 | 预览/解析/确认/导出真实格式 | **一期不做导入导出**（复诊清单未提供导出） | — | **不适用** |
| ACC-10 | 外部 | API/MCP/cron 链路 | **零外部请求**（CDP B2：无任何 http(s) 请求） | CDP B2 | **不适用（有意零外链内容加载）** |
| ACC-11 | UI | UI 确认版本与实际实现对应 | 版本 chip = `v0.1.0`；三处版本一致；指纹见 §0 | CDP B10 | **通过** |
| ACC-12 | — | 重启恢复记录 | 原型无持久化（设置只在内存） | — | **未验证** |
| ACC-13 | — | 纠正/删除后缓存失效、主体隔离 | 原型无缓存层；档案切换隔离已验证 | 人工 M8 | **部分** |
| ACC-14 | — | 可选记忆服务离线 | 未接记忆服务 | — | **不适用** |
| ACC-15 | — | 资料目录/会话双状态 | 未实现 | — | **未验证** |
| ACC-16 | — | 快速切换丢弃旧状态 | 切档案清空翻面 + 勾选状态 | 人工 M8 / `setProfile()` | **通过（原型层）** |
| ACC-17 | — | 渐进披露、错误不隐藏 | 指南原文用 `<details>` 折叠；空态文案区分"尚无记录"，不填 0 | 人工 | **部分（未做用户测试）** |
| ACC-18 | — | 外部字段来源/时效可追溯 | 每条筛查/验光/治疗带 `source`；疾病概要每条来源带 `kind` 与页码状态 | `SOURCES-LEDGER.md` + L1–L13 | **通过（原型层）** |
| ACC-19 | — | 长列表滚到中段标题仍可见 | 整页视图顶栏 `sticky`；表格 `th` sticky | 人工 | **通过（原型层）** |
| ACC-20–ACC-31 | — | 设置/凭据/发布/原生 Agent 面板 | 未接入 Desktop；无凭据；未发布；未接原生面板 | — | **未验证 / 不适用** |

## 5. 限制与需要用户完成的事

1. **G2 签认**：`docs/PROTOTYPE-REVIEW.md` §6 空着，需要开发者（或家长代表）当场点一遍再签。
2. **医学措辞审校**：疾病概要四段与"分期只抄不解释"的文案由我负责，**没有医生过目**。
3. **装机验收**（ACC-03–ACC-05）：需要 DSH Desktop 环境，且要到 M5 把界面提升到 `public/` 之后才有意义。
4. **`--http` 未跑**：L10/L11 内容类型实测未做，链接可达性是我自己 HEAD/GET 核的（见 `SOURCES-LEDGER.md` §1）。
5. **真实设备未测**：只测 Chromium 桌面 + CDP 模拟 390/1440；Safari / iOS / 安卓 / 读屏软件未测。
6. **档案 A 的空态分支**：只被代码覆盖，没有真实数据走过（`PROTOTYPE-REVIEW.md` D6）。
