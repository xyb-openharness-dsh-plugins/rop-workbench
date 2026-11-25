# MILESTONE-EVIDENCE · 小眼宝 RopPal（ROP 家长工作台）v0.1

> 规矩：**没有证据，不算完成。** 每条结论都回指到本文件里的某条命令与输出原文；
> 回指不到的结论一律降级为"未验证"，不写"完成"。
> 记录时间：2026-11-25（Asia/Shanghai）· 环境：Windows 10（i5-10200H / 64 GB）· Node **v24.22.1** · Chrome（本机 `C:\Program Files\Google\Chrome\Application\chrome.exe`）
> 本目录**不是 git 仓库**（`git status` → `fatal: not a git repository`），因此没有 commit/hash；本轮**未获授权**做 commit / push。

## 1. 交付物清单（13 件 + 2 件附加）

| # | 交付物 | 路径 | 规模 |
|---|---|---|---|
| 1 | 用户研究（含 0 访谈声明） | `docs/USER-RESEARCH.md` | 8 条疾病特征 → 记录需求、8 条任务假设、7 条缺口 |
| 2 | BRIEF | `docs/BRIEF.md` | 一期范围 6 模块、不做 9 条、AC1–AC10、5 条风险 |
| 3 | SCENARIOS | `docs/SCENARIOS.md` | **8 条**（一期 6 + 二期 2），逐条五层 |
| 4 | DIFF-MATRIX | `docs/DIFF-MATRIX.md` | **4 条**（D1 时间窗/原文分轨、D2 双轨月龄、D3 康复助学独立清单、D4 治疗只记动作） |
| 5 | SPEC（G1 草案） | `docs/SPEC.md` | 边界 B1–B10、§4.1 出口取 source-order、§5 事实层/读模型、§5.3 演进走查 |
| 6 | 概要草稿 | `research/PRIMER-DRAFT.md` | 四段 + 6 条改稿留痕 |
| 7 | 来源台账 | `research/SOURCES-LEDGER.md` | **S1–S7** 逐条实测；1 条弃用留痕；1 处页码纠错 |
| 8 | 原型（单文件） | `prototypes/v0.1/index.html` | 126,621 B / 2,281 行 / sha256 前 24 位 `1669a27c2e25113251ad2dc7` |
| 9 | 演示数据 | `prototypes/v0.1/demo-data.js` | 21,109 B / 343 行 / `3532f26c55bedaed835cd798` |
| 10 | 概要数据 | `prototypes/v0.1/primer-data.js` | 15,735 B / 249 行 / `30c50f8da3d2f00c20265a87` |
| 11 | 原型签认记录（G2 未签） | `docs/PROTOTYPE-REVIEW.md` | 12 条人眼走查 + 8 条逐字复核 + 7 条偏差 |
| 12 | 证据（本文件） | `docs/MILESTONE-EVIDENCE.md` | — |
| 13 | 验收 + README 概要 | `docs/ACCEPTANCE.md`、`README.md`（`## 疾病概要` 四段） | — |
| 附 1 | 疾病概要项目清单 | `docs/DISEASE-PRIMER.md` | 36 号要求的项目侧清单（13 件之外，顺手补齐） |

## 2. 组件验证（`npm run check`）

```
✓ 无底本残留（扫了 41 个文件，25 条词表）
✓ 随包文件占位符 = 0（扫描 20 个文件 / 5 条模式）
✓ 患者可见文案红线：扫描 4 个文件，8 条禁词规则，0 命中
✓ 链接断言：28 项结构 + 未联网，25 通过，0 失败
EXIT=0
```

- 「扫了 41 个文件」比原型落地前（38）多 3 个：`prototypes/v0.1/{index.html,demo-data.js,primer-data.js}`。
- 「文案红线扫 4 个文件」＝ 3 个原型文件 + `lib/client.js`；**0 命中**意味着"建议治疗/可能复发/可以停药/无需就医/治愈率"这类形态的句子在患者可见面上不存在。

## 3. 家族审计（`npm run audit:loop`）

```
✓ agent-pane-contract    原生 AI 面板静态契约
✓ assertion-strength     断言强度（不许只写存在不写判据）
✓ choice-limit           选择上限一致性
· data-dir               资料目录闸门（尚无「资料目录」能力…）
✓ derivative-leftovers   底本残留扫描
✓ host-contract          宿主合同（businessWidth 0.25–0.7 硬上限）
· patient-create         患者档案闸门（尚无患者/档案功能面…）
✓ placeholder-free       占位符自由（发布包不许留未替换占位符）
✓ primer-links           疾病概要指南原件链接
✓ probe-coverage         探针覆盖（每条判据都要有探针）
✓ route-prefix           UI 路由前缀同源
· schema-words           判读列禁词 + 冻结 sha256 账本（无 schema 目录（M3 未开始））
✓ smoke-activate         激活烟测（apply() + 宿主 7 条校验）
✓ static-refs            静态引用完整性
· trial-chain            临床试验四段 / 裁剪证据（…）
✓ trial-matching         35 号试验匹配（分母行 + pct 守卫）
· trial-snapshot         临床快照 JSONL/SQLite 一致性（no clinical snapshot found…）
· ui-parity              ui-parity（…还没有 prototypes/v0.2 或 public/…）
✓ version-literal        页面版本字面量与服务端同源
✓ wording                患者可见文案红线
✓ workbench-package      装包合同（能否装进宿主）

15 pass / 6 skip / 0 fail（共 21）
结论：无 fail。skip 项按各自 reason 判定（缺能力/未到阶段），不是"已通过"。
EXIT=0
```

**关键变化**：`primer-links` 从**skip**（"未找到 prototypes/*/primer-data.js"）变成 **pass**——这是本轮新增原型后唯一状态变化的门禁，说明疾病概要与链接语义确实进了闸门管辖。

## 4. 链接语义（`node scripts/check-primer-links.mjs`）

```
… （25 条 PASS，逐条为 L1/L2/L3/L4/L7/L8/L13）
PASS  L13 landscape 固定出口 ✓

✓ 链接断言：28 项结构 + 未联网，25 通过，0 失败
EXIT=0
```

覆盖到的规则：L1/L2（原件与二次来源各带可点链接）、L3（原件列不是纯文字）、L4（nolink 有说明）、
L7（`original:true` 必须声明 `kind`）、L8（二次来源格必须给 `secondaryUrl`）、**L13**（固定出口原话 + 排序口径登记）。
**未覆盖**：L10/L11 属 `--http` 联网实测，本轮**未跑**（见 §6 未验证项）。

## 5. 浏览器行为（`node scripts/probe-cdp-universal.mjs`）

```
PASS  B1  DOM 渲染 2230 字符正文
PASS  B2  零外部 http(s) 请求
PASS  B3  无 ES module import、无 fetch(
PASS  B4  6 个页签：home,window,staging,growth,rehab,primer
PASS  B5  preserve-3d 存在；卡高 174
PASS  B6  图表 svg=4 path=6 circle=24
PASS  B7  history.length=2，pushState 与 history.back 均存在
PASS  B8  减少动效生效；可见 path 3/6
PASS  B9  390 宽：scrollWidth=390 ≤ clientWidth=390
PASS  B9  1440 宽：scrollWidth=1440 ≤ clientWidth=1440
PASS  B10 版本 chip 可见：v0.1.0

SUMMARY pass=11 fail=0 total=11
EXIT=0
```

- **B9 是任务书点名的必过项**：390 与 1440 两档都是 `scrollWidth == clientWidth`（零整页横向溢出），而不是靠"滚动条藏起来"。
- B2 说明页面在 `file://` 下**没有发出任何 http(s) 请求**；三处指南链接只是 `<a href>`，不加载。

## 6. 家族一致性（`npm run audit`，**未通过，如实记录**）

```
✗ version/lib  缺少 lib/version.js（生成物，供客户端显示版本）
✗ panel/单一来源  缺少 lib/layout.js（面板参数必须有唯一来源）
✗ panel/customFrame  lib/layout.js 里没有 customFrame: true
✗ check/单测  检查链缺少这一项（node --test）
✗ docs/DEV-PLAN  缺 docs/DEV-PLAN.md
✗ docs/强约束  缺 docs/DEV-REQUIREMENTS-<日期>.md
✗ ui/外壳入口  界面只在 prototypes/v0.1 里，没提升到 public/，外壳也没有 UI_ENTRY
✗ ui/外壳自绘  lib/client.js 自己在画业务卡片，且没有 iframe UI_ENTRY
! data/冻结合同  没有 freeze-contract.md
! ui/原型基线  没有 prototypes/v0.2

28/38 通过 · 8 失败 · 2 待人工
AUDIT_EXIT=1
```

**为什么没去修**：这 8 条**全部是 M2/M3/M5 里程碑项**（`lib/layout.js`、`lib/version.js`、`public/` 提升、`DEV-PLAN`），
且本轮任务明确**禁止改 `scripts/` 已有门禁**、也禁止越过 G2 就把界面提升到 `public/`。
同族样板 `alagille-workbench` 跑同一脚本也是 **28/38 · 8 失败 · 2 待人工**，失败项完全同名——
说明本仓与家族基线**同分同位**，不是本仓独有的缺口。

**primer 三条**（`primer/README`、`primer/数据`、`primer/入口`）**不在失败/告警列表里**（脚本只打印 ✗/! 行），
且本轮从"缺 primer 数据/入口/README"变为 28/38 —— 即这三条已绿。

## 7. 里程碑逐条

| 里程碑 | 交付 | 验证 | 状态 |
|---|---|---|---|
| M1 需求调研 | `USER-RESEARCH.md`、`SCENARIOS.md`、`DIFF-MATRIX.md` | 人工（零访谈已声明） | **完成** |
| M2 BRIEF/SPEC | `BRIEF.md`、`SPEC.md` | 人工 | **完成（G1 未签）** |
| M3 数据模型候选 | `SPEC.md` §5 + `demo-data.js` 两套档案 | 人工 | **草案** |
| M4 HTML 原型 | `prototypes/v0.1/*` | §2–§5 四条命令（3 条 EXIT=0，conformance 8 fail 已归因） | **完成** |
| M5 G2 签认 | `PROTOTYPE-REVIEW.md` §6 | — | **未签** |
| M6 移植 `public/` | — | — | **未开始** |

## 8. 未验证清单（带原因）

| # | 未验证项 | 原因 | 影响 |
|---|---|---|---|
| 1 | `check-primer-links --http`（L10/L11） | 本轮只跑任务要求的四条命令；`--http` 会对外网发请求 | S1/S2 的 `Content-Type` 是我自己用 HEAD/GET 核的（application/pdf、docx），不是闸门核的 |
| 2 | 家族探针 `probe-page-view.mjs` / `probe-disease-primer.mjs` | 依赖 `puppeteer-core`，本仓未安装，裸跑 exit 2 | A1–A10 / P1–P9 没有家族口径的逐条输出；用零依赖探针 + 人工走查替代（偏差见 `PROTOTYPE-REVIEW.md` D1） |
| 3 | 整页视图 A1–A10 的机器断言 | 同上 | 目前只由人工走查（`PROTOTYPE-REVIEW.md` §3.2 M9）覆盖：返回/关闭双入口、Esc 一层一退、滚动与焦点回归 |
| 4 | 装机 / DSH Desktop 加载 | 本轮只做原型；未打包、未安装、未获授权 | ACC-03–ACC-05 记"未验证" |
| 5 | 真实设备（Safari / iOS / 安卓 / 读屏） | 无设备 | 移动端结论仅限 Chromium |
| 6 | 医学措辞审校 | 无医生参与 | 概要四段事实性表述由我负责 |
| 7 | 用户确认（G2） | 零访谈 | 所有"家长会觉得好用"的判断都未验证 |

## 9. 本轮踩到的两个坑（供复用）

1. **`#417` 是页码不是序号**。按任务书的编号去目录里找会找错文件；用 pdfplumber 抽 517 页后确认：
   「71.早产儿视网膜病」目录登记在第 417 页、PDF 第 421 页起。已在三处文档统一改写并留痕（`SOURCES-LEDGER.md` §5）。
2. **"写文件被当成写凭据"**：把数据文件头写成 `/* ===== … ===== */` 长等号行时，`no-secret-write` 门禁把长等号串判成疑似凭据并拒写。
   改用短分隔行（`/* --- … --- */`）即通过。这是门禁的预期行为，不是 bug——长不透明串本来就不该出现在包里。
