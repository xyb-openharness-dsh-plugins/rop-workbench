/* 小早瞳宝 RopPal · 早产儿视网膜病（Retinopathy of Prematurity，ROP · 罕见病 R3 #71）患儿家庭工作台前端核心
 * 严格遵守：
 *  1. 仅使用 style.css / primer.css / page-view.css 已定义类（未定义 CSS 类 = 0）；
 *  2. 9 大随访指标分组（24 项指标）+ 3D 翻转卡 + 5 刻度一图秀（padR=168 右侧非重叠末端标签 + 3 泳道 + 3 项离散散点 chartMode:'dots' 不连线）；
 *  3. 表达面（家长视觉行为观察与助学自述）与指标面（ICROP 分区分期原文/生长/散瞳验光/眼轴）两列并置，零因果推断、零综合总评、不解释分期含义、不推算复查间隔；
 *  4. 顶部与底部 add-treatment 按钮 + <dialog> 落库 SQLite；
 *  5. 临床研究粗筛走 window.TRIAL_MATCH；私密记录走三出口隔离。
 */
;(function () {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }
  var THEMES = ['healing-paper', 'clinical-sage', 'dawn-clarity', 'night-paper']

  var NAV_ITEMS = [
    { key: 'dashboard', label: '看板', sub: '筛查窗与并置总览', subs: [{ key: 'overview', label: '全景并置总览' }, { key: 'alerts', label: '双口径筛查窗与复诊提醒' }] },
    { key: 'metrics', label: '指标', sub: '9大分组与3D翻转卡', subs: [{ key: 'cards', label: '9组指标卡（点击翻转）' }, { key: 'table', label: '全部测量明细' }] },
    { key: 'timeline', label: '一图秀', sub: '多指标趋势与离散散点', subs: [{ key: 'chart', label: '多指标一图秀' }, { key: 'discrete', label: '离散节点轨（ICROP/附加病变/血管化）' }] },
    { key: 'treatment', label: '筛查原文与干预', sub: '分区分期与术式记录', subs: [{ key: 'regimen_plan', label: '干预术式与配镜康复历程' }, { key: 'birth_profile', label: '出生胎龄/吸氧史与首筛窗' }, { key: 'fundus_screenings', label: '眼底分区分期原文台账' }] },
    { key: 'care', label: '生长验光与助学', sub: '矫正月龄与低视力支持', subs: [{ key: 'growth_logs', label: '矫正月龄生长（卧位/站位拆组）' }, { key: 'refraction_exams', label: '散瞳验光、视力与眼轴轨道' }, { key: 'parent_observations', label: '家长视觉行为观察（并置表达面）' }, { key: 'school_aids', label: '低视力辅具与校园助学清单' }] },
    { key: 'trials', label: '临床研究', sub: 'ROP 精准粗筛', subs: [{ key: 'match', label: '临床研究粗筛对照' }, { key: 'saved', label: '已收藏待问' }] },
    { key: 'records', label: '资料与报告', sub: '出院小结/RetCam/解析', subs: [{ key: 'docs', label: '报告与原件' }, { key: 'meds', label: '照处方抄录滴眼液' }, { key: 'hospitals', label: '就诊医院与 ROP 门诊' }, { key: 'import', label: '本机文本抽取' }] },
    { key: 'visits', label: '复诊与私密', sub: '问题清单与家长私密区', subs: [{ key: 'prep', label: '复诊必带与待问清单' }, { key: 'feelings', label: '家长私密感受（三出口隔离）' }] }
  ]

  var state = {
    profileId: 'profile-a',
    page: 'dashboard',
    sub: {
      dashboard: 'overview',
      metrics: 'cards',
      timeline: 'chart',
      treatment: 'regimen_plan',
      care: 'growth_logs',
      trials: 'match',
      records: 'docs',
      visits: 'prep'
    },
    sel: ['ICROP_STAGE_ZONE_GRADE', 'PLUS_DISEASE_VASCULAR_GRADE', 'PERIPHERAL_VASCULARIZATION_GRADE', 'WEIGHT_KG'],
    range: 'all',
    showEpisodes: true,
    pinnedPoint: null,
    flipped: {},
    themeIdx: 0,
    largeFont: false,
    trialPrefs: { type: 'all', region: 'all', subtype: 'all', keyword: '' },
    trialRecords: null,
    trialSnapshotTotal: 6,
    lastImportCandidates: []
  }

  function $(sel, root) { return (root || document).querySelector(sel) }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)) }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }

  function data() { return window.DEMO_DATA || { TODAY: '2026-11-28', METRIC_DEFS: [], METRIC_GROUPS: [], TRIAL_SAMPLES: [], profiles: [] } }

  function currentProfile() {
    var ps = data().profiles || []
    for (var i = 0; i < ps.length; i++) if (ps[i].id === state.profileId) return ps[i]
    return ps[0] || { id: 'empty', name: '未建档', labs: [], treatments: [] }
  }

  function metricDefs() { return data().METRIC_DEFS || [] }
  function metricGroups() { return data().METRIC_GROUPS || [] }
  function defOf(key) {
    var ds = metricDefs()
    for (var i = 0; i < ds.length; i++) if (ds[i].key === key) return ds[i]
    return null
  }

  function filterPublicRecords(rows) {
    return (Array.isArray(rows) ? rows : []).filter(function (r) { return r && !r.private && !r.is_private })
  }

  function countPrivateRecords(prof) {
    if (!prof) return 0
    var buckets = [prof.feelings, prof.labs, prof.fundusScreenings, prof.parentObservations, prof.growthLogs, prof.refractionExams, prof.schoolAids, prof.visitPrep, prof.reports, prof.docs, prof.meds]
    var n = 0
    for (var i = 0; i < buckets.length; i++) {
      var arr = buckets[i] || []
      for (var j = 0; j < arr.length; j++) if (arr[j] && (arr[j].private || arr[j].is_private)) n++
    }
    return n
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null
    var a = Date.parse(fromIso + 'T00:00:00'), b = Date.parse(toIso + 'T00:00:00')
    if (!isFinite(a) || !isFinite(b)) return null
    return Math.round((b - a) / 86400000)
  }

  function fmtNum(v, dec) {
    if (v == null || !isFinite(Number(v))) return '—'
    var n = Number(v)
    return dec != null ? n.toFixed(dec) : String(n)
  }

  function isDiscrete(def) {
    return Boolean(def && (def.discrete || def.chartMode === 'dots' || def.chartMode === 'discrete_node'))
  }

  function shortTitleOf(def) {
    if (!def) return ''
    return def.shortTitle || def.title
  }

  function rangeCutoff(rangeKey) {
    var today = data().TODAY || '2026-11-28'
    var ms = Date.parse(today + 'T00:00:00')
    if (rangeKey === '3m') return ms - 92 * 86400000
    if (rangeKey === '6m') return ms - 183 * 86400000
    if (rangeKey === '1y') return ms - 366 * 86400000
    return 0
  }

  function labsFor(prof, key, rangeKey) {
    var cut = rangeCutoff(rangeKey || 'all')
    return filterPublicRecords(prof.labs).filter(function (l) {
      if (l.metricKey !== key || l.value == null || !isFinite(Number(l.value))) return false
      if (!cut || !l.date) return true
      return Date.parse(l.date + 'T00:00:00') >= cut
    }).sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')) })
  }

  function smoothPath(pts) {
    if (!pts.length) return ''
    if (pts.length === 1) return 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    var d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    for (var i = 1; i < pts.length; i++) {
      var prev = pts[i - 1], cur = pts[i]
      var mx = ((prev.x + cur.x) / 2).toFixed(1)
      d += ' C' + mx + ',' + prev.y.toFixed(1) + ' ' + mx + ',' + cur.y.toFixed(1) + ' ' + cur.x.toFixed(1) + ',' + cur.y.toFixed(1)
    }
    return d
  }

  function swimColor(kind) {
    var map = {
      anti_vegf_injection: '#c05621',
      laser_photocoagulation: '#b83280',
      vitreoretinal_surgery: '#6b4c9a',
      optical_correction: '#1e6091',
      amblyopia_patching: '#b7791f',
      low_vision_rehab: '#0f766e'
    }
    return map[kind] || '#4a6078'
  }

  function courseKindLabel(kind) {
    var map = {
      anti_vegf_injection: '玻璃体腔抗 VEGF 注射（术式类别）',
      laser_photocoagulation: '周边视网膜激光光凝（术式类别）',
      vitreoretinal_surgery: '玻璃体视网膜手术（术式类别）',
      optical_correction: '框架眼镜/屈光矫正配戴',
      amblyopia_patching: '遮盖与弱视随访训练',
      low_vision_rehab: '低视力助视器与校园助学适配',
      other: '其他眼科/发育随访事件'
    }
    return map[kind] || kind || '随访记录'
  }

  function sceneKindLabel(kind) {
    var map = {
      visual_tracking: '追视与注视观察',
      outdoor_light: '户外光照与眯眼观察',
      classroom_reading: '教室看黑板与读写观察'
    }
    return map[kind] || kind || '家长日常观察'
  }

  function aidCategoryLabel(cat) {
    var map = {
      optical_aid: '光学助视器',
      electronic_aid: '电子助视/读屏',
      classroom_env: '教材与照明环境',
      exam_accom: '考试便利支持'
    }
    return map[cat] || cat || '助学支持'
  }

  function showToast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('show')
    clearTimeout(showToast._t)
    showToast._t = setTimeout(function () { el.classList.remove('show') }, 2600)
  }

  function postDraftToAgent(prompt) {
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'rop:agent-draft', prompt: prompt }, window.location.origin)
      showToast('已将脱敏复诊草稿发送到右侧 AI 会话（只填不自动发送）')
      return
    }
    var pane = $('#agent-pane'), inp = $('#agent-input')
    if (pane) pane.classList.remove('collapsed')
    if (inp) { inp.value = prompt; inp.focus() }
    showToast('脱敏草稿已填入 AI 演示坞输入框（不含家长私密感受）')
  }

  function buildVisitDraft(prof) {
    var bp = prof.ropBirth || {}
    var latestFundus = filterPublicRecords(prof.fundusScreenings).slice(-1)[0]
    var lines = [
      '【小早瞳宝 RopPal · 早产儿视网膜病（ROP）家长复诊客观摘要（已排除全部私密记录）】',
      '患儿档案：' + prof.name + '（' + (prof.tag || '—') + '）',
      '出生孕周与体重：' + (bp.gestationalWeeksText || '未登记') + (bp.birthWeightG != null ? ' · ' + bp.birthWeightG + ' g' : ''),
      'NICU 吸氧史原文：' + (bp.oxygenHistoryText || '未登记'),
      '最近一次眼底筛查报告原文：' + (latestFundus ? (latestFundus.screenedOn + ' · ' + (latestFundus.pmaWeeksText || '') + ' · ' + (latestFundus.fullReportVerbatim || (latestFundus.zoneVerbatimText + ' / ' + latestFundus.stageVerbatimText))) : '尚未登记'),
      '最新核心随访指标（表达面与检查面并列）：'
    ]
    var keys = ['ICROP_STAGE_ZONE_GRADE', 'PLUS_DISEASE_VASCULAR_GRADE', 'PERIPHERAL_VASCULARIZATION_GRADE', 'WEIGHT_KG', 'LENGTH_HEIGHT_CM', 'SE_OD_D', 'SE_OS_D', 'BCVA_LOGMAR_OD', 'AXIAL_LENGTH_OD_MM', 'REHAB_AID_ACTIVE_COUNT']
    for (var i = 0; i < keys.length; i++) {
      var d = defOf(keys[i])
      var rows = labsFor(prof, keys[i], 'all')
      var last = rows[rows.length - 1]
      if (d && last) lines.push('- ' + shortTitleOf(d) + '：' + fmtNum(last.value, d.decimals) + ' ' + d.unit + '（' + last.date + (last.method ? ' · ' + last.method : '') + '）')
    }
    var openQ = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
    if (openQ.length) {
      lines.push('待问小儿眼科 / 低视力门诊问题：')
      openQ.forEach(function (q, idx) { lines.push((idx + 1) + '. ' + q.content) })
    }
    lines.push('请帮我把以上公开事实整理成复诊时方便照着念的沟通用语（不解释分期含义、不推算复查间隔、不推荐治疗方案、不复述私密感受）。')
    return lines.join('\n')
  }

  function badgeForMetric(def, latest) {
    if (!latest) return '<span class="tag">暂无记录</span>'
    var v = Number(latest.value)
    if (def.key === 'ICROP_STAGE_ZONE_GRADE') return v === 0 ? '<span class="tag ok">0 级 · 退行/无ROP原文</span>' : '<span class="tag">' + v + ' 级 · 分期原文节点</span>'
    if (def.key === 'PLUS_DISEASE_VASCULAR_GRADE') return v === 0 ? '<span class="tag ok">0 级 · 无附加病变</span>' : '<span class="tag">' + v + ' 级 · 血管迂曲/附加原文</span>'
    if (def.key === 'PERIPHERAL_VASCULARIZATION_GRADE') return v >= 3 ? '<span class="tag ok">3 级 · 血管化完成/退行</span>' : '<span class="tag">' + v + ' 级 · 周边推进中</span>'
    if (def.key === 'SE_OD_D' || def.key === 'SE_OS_D') return '<span class="tag">' + fmtNum(v, 2) + ' D</span>'
    if (def.key === 'BCVA_LOGMAR_OD' || def.key === 'BCVA_LOGMAR_OS') return '<span class="tag">' + fmtNum(v, 2) + ' logMAR</span>'
    if (def.key === 'AXIAL_LENGTH_OD_MM' || def.key === 'AXIAL_LENGTH_OS_MM') return '<span class="tag">' + fmtNum(v, 2) + ' mm</span>'
    if (def.key === 'IOP_OD_MMHG' || def.key === 'IOP_OS_MMHG') return '<span class="tag ok">' + fmtNum(v, 1) + ' mmHg</span>'
    if (def.key === 'WEIGHT_KG') return '<span class="tag ok">' + fmtNum(v, 2) + ' kg</span>'
    return '<span class="tag">已记录</span>'
  }

  function metricCardHtml(prof, def) {
    var rows = labsFor(prof, def.key, 'all')
    var latest = rows[rows.length - 1]
    var prev = rows.length > 1 ? rows[rows.length - 2] : null
    var flipped = Boolean(state.flipped[def.key])
    var valText = latest ? fmtNum(latest.value, def.decimals) : '—'
    var deltaText = '仅 1 条记录'
    if (latest && prev && isFinite(latest.value) && isFinite(prev.value)) {
      var diff = Number(latest.value) - Number(prev.value)
      if (def.changeMode === 'pct' && Number(prev.value) !== 0) {
        var pct = (diff / Math.abs(Number(prev.value))) * 100
        deltaText = (diff >= 0 ? '+' : '') + pct.toFixed(1) + '% 较前次'
      } else {
        deltaText = (diff >= 0 ? '+' : '') + fmtNum(diff, def.decimals) + ' ' + def.unit + ' 较前次'
      }
    } else if (!latest) {
      deltaText = '暂无记录'
    }

    var spark = ''
    if (rows.length >= 2 && !isDiscrete(def)) {
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = Math.min.apply(null, vals), maxV = Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r, i) {
        return { x: 8 + (i / (rows.length - 1)) * 164, y: 34 - ((Number(r.value) - minV) / span) * 26 }
      })
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true"><path d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.2" pathLength="1"/></svg>'
    } else if (rows.length >= 1) {
      var dots = rows.map(function (r, i) {
        var x = rows.length === 1 ? 90 : 14 + (i / (rows.length - 1)) * 152
        return '<circle cx="' + x.toFixed(1) + '" cy="20" r="4.5" fill="' + esc(def.color) + '"/>'
      }).join('')
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true">' + dots + '</svg>'
    }

    var histHtml = rows.slice(-4).reverse().map(function (r) {
      return '<li><span>' + esc(r.date) + '</span><b>' + fmtNum(r.value, def.decimals) + ' ' + esc(def.unit) + '</b></li>'
    }).join('') || '<li class="muted">暂无历史测量</li>'

    return '<div class="flip-card' + (flipped ? ' flipped' : '') + '" data-flip="' + esc(def.key) + '">' +
      '<div class="flip-inner">' +
        '<div class="flip-face flip-front">' +
          '<div class="fc-head"><span class="fc-title">' + esc(shortTitleOf(def)) + '</span>' + badgeForMetric(def, latest) + '</div>' +
          '<div class="fc-val"><strong style="color:' + esc(def.color) + '">' + esc(valText) + '</strong><span>' + esc(def.unit) + '</span></div>' +
          spark +
          '<div class="fc-foot"><span>' + esc(deltaText) + '</span><span class="fc-hint">点击翻转看明细 ↻</span></div>' +
        '</div>' +
        '<div class="flip-face flip-back">' +
          '<div class="fc-head"><strong>' + esc(def.title) + '</strong><span class="fc-hint">↻ 返回</span></div>' +
          '<p class="fc-ref">' + esc(def.refText || def.note || '') + '</p>' +
          '<ul class="fc-hist">' + histHtml + '</ul>' +
        '</div>' +
      '</div>' +
    '</div>'
  }

  function renderDashboard(prof, sub) {
    var today = data().TODAY || '2026-11-28'
    var days = dayDiff(prof.anchorDate, today)
    var privCount = countPrivateRecords(prof)
    var bp = prof.ropBirth || {}
    var latestFundus = filterPublicRecords(prof.fundusScreenings).slice(-1)[0]
    var latestObs = filterPublicRecords(prof.parentObservations).slice(-1)[0]
    var latestRef = filterPublicRecords(prof.refractionExams).slice(-1)[0]
    var nextDays = latestFundus && latestFundus.nextScreenDate ? dayDiff(today, latestFundus.nextScreenDate) : null
    var nextBadge = latestFundus && latestFundus.nextScreenDate
      ? (latestFundus.nextScreenDate + (nextDays != null ? (nextDays > 0 ? '（还有 ' + nextDays + ' 天）' : (nextDays === 0 ? '（就是今天）' : '（已过 ' + Math.abs(nextDays) + ' 天）')) : ''))
      : '尚未抄录预约日期'

    if (sub === 'alerts') {
      var openPrep = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>双口径筛查时间窗与复诊提醒（本台不推算复查间隔、不解释分期含义）</h2><p>严格并列展示家长日常观察表达面与眼底筛查/验光检查面，下次复查日期仅来自家长抄录的门诊预约单</p></div>' +
        '<button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div>' +
        '<div class="grid-3">' +
          '<div class="stat-box"><span>首筛双口径换算（指南原话）</span><strong>' + esc(bp.gestationalWeeksText || '待登记孕周') + '</strong><small>' + esc(bp.firstScreenWindowText || '生后 4–6 周或矫正胎龄 31–32 周开始') + '</small></div>' +
          '<div class="stat-box"><span>下次门诊预约（家长抄录）</span><strong>' + esc(nextBadge) + '</strong><small>' + esc((latestFundus && latestFundus.org) || bp.reportOrg || '以预约单为准') + '</small></div>' +
          '<div class="stat-box"><span>最近一次眼底原文 / 验光</span><strong>' + esc(latestFundus ? (latestFundus.zoneVerbatimText + ' · ' + latestFundus.stageVerbatimText) : '—') + '</strong><small>' + esc(latestRef ? ('SE OD ' + fmtNum(latestRef.seOdD, 2) + 'D / OS ' + fmtNum(latestRef.seOsD, 2) + 'D') : (latestFundus ? (latestFundus.plusVerbatimText || '') : '暂无')) + '</small></div>' +
        '</div>' +
        '<h3 class="sub-h3">复诊必带材料与待问眼科/低视力门诊清单（' + openPrep.length + ' 条）</h3>' +
        '<ul class="list">' + (openPrep.map(function (q) {
          return '<li><div><strong>' + esc(q.content) + '</strong><small>来源：' + esc(q.sourceRef || '复诊整理') + ' · ' + esc(q.addedOn || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无待问条目</li>') + '</ul>' +
      '</section>'
    }

    var dashKeys = (Array.isArray(prof.dashKeys) && prof.dashKeys.length) ? prof.dashKeys : ['ICROP_STAGE_ZONE_GRADE', 'PLUS_DISEASE_VASCULAR_GRADE', 'PERIPHERAL_VASCULARIZATION_GRADE', 'WEIGHT_KG']
    var quickCards = dashKeys.map(function (k) {
      var d = defOf(k)
      return d ? metricCardHtml(prof, d) : ''
    }).join('')

    return '<section class="card hero-card">' +
      '<div class="hero-top">' +
        '<div>' +
          '<div class="hero-kicker">罕见病 R3 #71 早产儿视网膜病（ROP）· 家长代记本机优先工作台</div>' +
          '<h2 class="hero-title">' + esc(prof.name) + '</h2>' +
          '<p class="hero-sub">' + esc(prof.headline || prof.tag || '') + '</p>' +
        '</div>' +
        '<div class="hero-badges">' +
          '<span class="pill-info">' + esc(prof.anchorLabel || '出生日') + '：' + (days != null ? '生后第 ' + days + ' 天' : '—') + '</span>' +
          '<span class="pill-info">已隔离私密记录：' + privCount + ' 条</span>' +
        '</div>' +
      '</div>' +
      '<div class="grid-3">' +
        '<div class="stat-box"><span>表达面（家长日常视觉行为观察）</span><strong>' + esc(latestObs ? latestObs.observedOn : '暂无观察') + '</strong><small>' + esc(latestObs ? latestObs.behaviorSummary : '尚未登记家长观察，可随时补充追视、揉眼或眯眼行为') + '</small></div>' +
        '<div class="stat-box"><span>检查面（最近眼底原文 / 屈光）</span><strong>' + esc(latestFundus ? (latestFundus.zoneVerbatimText + ' · ' + latestFundus.stageVerbatimText) : '暂无检查') + '</strong><small>' + esc(latestFundus ? ((latestFundus.pmaWeeksText || latestFundus.screenedOn) + ' · ' + (latestFundus.plusVerbatimText || '')) : '报告原文照抄，不解释含义') + '</small></div>' +
        '<div class="stat-box"><span>下次复查预约（预约单抄录）</span><strong>' + esc(nextBadge) + '</strong><small>代记主体：' + esc(bp.recorderRoleText || '家长代记') + (bp.birthWeightG != null ? ' · 出生体重 ' + bp.birthWeightG + ' g' : '') + '</small></div>' +
      '</div>' +
      (prof.actionPlan ? '<div class="callout-plan"><strong>门诊随访与安全提示（医生口头与预约单原话照录 · 出现白瞳/明显斜视/突发视力下降请立即急诊）</strong><p>' + esc(prof.actionPlan) + '</p></div>' : '') +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>核心随访状态卡（点击 3D 翻转看历史与说明）</h2><p>共覆盖 9 大早产儿视网膜病随访分组（24 项指标）；进入「指标」页可查看全部 9 组</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="go-page" data-to="metrics">查看全部 9 组指标</button><button type="button" class="btn-primary" data-action="add-lab">＋ 登记筛查/生长/验光值</button></div></div>' +
      '<div class="flip-grid">' + quickCards + '</div>' +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>常用家长代记入口</h2><p>抄录眼底分区分期原文、查看多指标一图秀、记录矫正月龄生长或整理复诊待问清单</p></div></div>' +
      '<div class="action-grid">' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="timeline"><strong>打开多指标一图秀</strong><span>5 刻度趋势曲线 + 干预/配镜泳道 + ICROP/附加病变/血管化 3 项离散散点</span></button>' +
        '<button type="button" class="action-tile" data-action="add-treatment"><strong>＋ 记录干预术式/配镜与助学里程碑</strong><span>抗 VEGF 注射、激光光凝、配镜矫正与低视力康复节点</span></button>' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="care"><strong>进入生长、散瞳验光与低视力助学</strong><span>卧位身长/站位身高拆组、双眼等效球镜与眼轴、校园助学清单</span></button>' +
        '<button type="button" class="action-tile" data-action="draft-visit"><strong>生成复诊前一页整理草稿</strong><span>脱敏客观记录一键填入 AI 面板，家长私密感受严格不进入上下文</span></button>' +
      '</div>' +
    '</section>'
  }

  function renderMetrics(prof, sub) {
    var defs = metricDefs()
    var groups = metricGroups()
    if (sub === 'table') {
      var rows = filterPublicRecords(prof.labs).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>全部公开筛查、生长与验光测量明细（' + rows.length + ' 条）</h2><p>按日期倒序展示，可核对检查方式（床旁RetCam/间接检眼镜/卧位身长/站位身高/散瞳验光/IOLMaster）</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 登记新测量</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>随访阶段</th><th>方式/来源</th><th>备注</th></tr></thead><tbody>' +
        (rows.map(function (r) {
          var d = defOf(r.metricKey)
          return '<tr><td>' + esc(r.date || '—') + '</td><td><strong>' + esc(d ? shortTitleOf(d) : r.metricKey) + '</strong></td><td>' + fmtNum(r.value, d ? d.decimals : 1) + ' ' + esc(r.unit || (d ? d.unit : '')) + '</td><td>' + esc(r.carePhase || '—') + '</td><td>' + esc((r.method || '') + (r.org ? ' · ' + r.org : '')) + '</td><td>' + esc(r.note || '—') + '</td></tr>'
        }).join('') || '<tr><td colspan="6" class="muted">暂无测量记录</td></tr>') +
        '</tbody></table></div>' +
      '</section>'
    }

    var groupBlocks = groups.map(function (g) {
      var gDefs = defs.filter(function (d) { return d.category === g.key })
      if (!gDefs.length) return ''
      return '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(g.title) + '</h2><p>点击卡片任意位置 3D 翻转查看指标说明与近 4 次历史记录</p></div>' +
        '<button type="button" class="btn-ghost" data-action="add-lab" data-cat="' + esc(g.key) + '">＋ 登记本组指标</button></div>' +
        '<div class="flip-grid">' + gDefs.map(function (d) { return metricCardHtml(prof, d) }).join('') + '</div>' +
      '</section>'
    }).join('')

    return groupBlocks || '<section class="card"><p class="muted">未加载指标分组定义</p></section>'
  }

  function renderTimeline(prof, sub) {
    var defs = metricDefs()
    if (sub === 'discrete') {
      var discDefs = defs.filter(isDiscrete)
      return discDefs.map(function (d) {
        var rows = labsFor(prof, d.key, 'all')
        return '<section class="card">' +
          '<div class="card-head"><div><h2>' + esc(d.title) + '（离散散点轨 · 不连续插值）</h2><p>' + esc(d.refText || d.note || '') + '</p></div></div>' +
          '<ul class="list">' + (rows.map(function (r) {
            return '<li><div><strong>' + esc(r.date) + ' · ' + fmtNum(r.value, 0) + ' ' + esc(d.unit) + '</strong> ' + badgeForMetric(d, r) + '<small>' + esc(r.carePhase || '') + (r.note ? ' · ' + r.note : '') + (r.org ? ' · ' + r.org : '') + '</small></div></li>'
          }).join('') || '<li class="muted">暂无该离散节点记录</li>') + '</ul>' +
        '</section>'
      }).join('')
    }

    var series = state.sel.map(function (k) {
      var d = defOf(k)
      return d ? { def: d, rows: labsFor(prof, k, state.range) } : null
    }).filter(Boolean)

    var allDates = []
    series.forEach(function (s) { s.rows.forEach(function (r) { if (r.date && allDates.indexOf(r.date) < 0) allDates.push(r.date) }) })
    if (state.showEpisodes) {
      ;(prof.treatments || []).forEach(function (t) {
        if (t.startDate && allDates.indexOf(t.startDate) < 0) allDates.push(t.startDate)
        if (t.endDate && allDates.indexOf(t.endDate) < 0) allDates.push(t.endDate)
      })
    }
    allDates.sort()
    if (!allDates.length) allDates = [data().TODAY || '2026-11-28']

    var tMin = Date.parse(allDates[0] + 'T00:00:00')
    var tMax = Date.parse(allDates[allDates.length - 1] + 'T00:00:00')
    var tSpan = Math.max(86400000, tMax - tMin)
    var W = 840, H = 336
    var padL = 46, padR = 168, padT = 74, padB = 34
    var plotW = W - padL - padR
    var plotH = H - padT - padB

    function xOf(iso) {
      var t = Date.parse(iso + 'T00:00:00')
      if (!isFinite(t)) return padL
      return padL + ((t - tMin) / tSpan) * plotW
    }

    var swimHtml = ''
    if (state.showEpisodes) {
      var trs = prof.treatments || []
      swimHtml = '<g class="swimlanes">' + trs.map(function (t, idx) {
        var x1 = xOf(t.startDate)
        var x2 = t.endDate ? xOf(t.endDate) : (padL + plotW)
        var y = 14 + (idx % 3) * 18
        var color = swimColor(t.courseKind)
        if (Math.abs(x2 - x1) < 6) {
          return '<polygon points="' + x1.toFixed(1) + ',' + (y - 5) + ' ' + (x1 + 5).toFixed(1) + ',' + y + ' ' + x1.toFixed(1) + ',' + (y + 5) + ' ' + (x1 - 5).toFixed(1) + ',' + y + '" fill="' + color + '"/>' +
            '<line x1="' + x1.toFixed(1) + '" y1="' + padT + '" x2="' + x1.toFixed(1) + '" y2="' + (H - padB) + '" stroke="' + color + '" stroke-dasharray="3,3" opacity="0.35"/>' +
            '<text x="' + (x1 + 8).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
        }
        return '<rect x="' + x1.toFixed(1) + '" y="' + (y - 6) + '" width="' + Math.max(10, x2 - x1).toFixed(1) + '" height="12" rx="6" fill="' + color + '" opacity="0.20" stroke="' + color + '"/>' +
          '<text x="' + (x1 + 6).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
      }).join('') + '</g>'
    }

    var gridHtml = [0, 0.25, 0.5, 0.75, 1].map(function (frac) {
      var y = padT + (1 - frac) * plotH
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#d2e2ee" stroke-dasharray="2,3"/>'
    }).join('')

    var endCandidates = []
    var curvesBody = series.map(function (s) {
      var def = s.def, rows = s.rows
      if (!rows.length) return ''
      var disc = isDiscrete(def)
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = disc ? 0 : Math.min.apply(null, vals)
      var maxV = disc ? 3 : Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r) {
        var norm = (Number(r.value) - minV) / span
        return { x: xOf(r.date), y: padT + (1 - norm) * plotH, row: r }
      })
      var pathEl = ''
      if (!disc && pts.length >= 2) {
        pathEl = '<path class="curve-path" data-metric="' + esc(def.key) + '" d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.5" pathLength="1"/>'
      }
      var dotsEl = pts.map(function (pt, idx) {
        var r = disc ? 6 : 4.5
        return '<circle class="chart-dot" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + r + '" fill="' + esc(def.color) + '" stroke="#fff" stroke-width="1.5" data-pin-metric="' + esc(def.key) + '" data-pin-idx="' + idx + '"><title>' + esc(shortTitleOf(def) + ' ' + pt.row.date + ': ' + fmtNum(pt.row.value, def.decimals) + ' ' + def.unit) + '</title></circle>'
      }).join('')
      var lastPt = pts[pts.length - 1]
      if (lastPt) {
        endCandidates.push({
          x: W - padR + 8,
          y: Math.max(padT + 10, Math.min(H - padB - 6, lastPt.y)),
          color: def.color,
          text: shortTitleOf(def) + ' ' + fmtNum(lastPt.row.value, def.decimals) + def.unit
        })
      }
      return '<g data-series="' + esc(def.key) + '">' + pathEl + dotsEl + '</g>'
    }).join('')

    /* 右侧末端标签防重叠算法（最小间距 16px，padR=168 完整不裁切） */
    endCandidates.sort(function (a, b) { return a.y - b.y })
    for (var ei = 1; ei < endCandidates.length; ei++) {
      if (endCandidates[ei].y - endCandidates[ei - 1].y < 16) endCandidates[ei].y = endCandidates[ei - 1].y + 16
    }
    var maxEndY = H - padB - 4
    if (endCandidates.length && endCandidates[endCandidates.length - 1].y > maxEndY) {
      endCandidates[endCandidates.length - 1].y = maxEndY
      for (var ej = endCandidates.length - 2; ej >= 0; ej--) {
        if (endCandidates[ej + 1].y - endCandidates[ej].y < 16) endCandidates[ej].y = endCandidates[ej + 1].y - 16
      }
    }
    var endLabelsHtml = endCandidates.map(function (c) {
      return '<text x="' + c.x.toFixed(1) + '" y="' + c.y.toFixed(1) + '" font-size="10.5" font-weight="600" fill="' + esc(c.color) + '">' + esc(c.text) + '</text>'
    }).join('')

    /* 5 刻度 X 轴 */
    var tickFracs = [0, 0.25, 0.5, 0.75, 1]
    var axisHtml = tickFracs.map(function (f, i) {
      var ts = new Date(tMin + f * tSpan)
      var lbl = ts.getFullYear() + '.' + String(ts.getMonth() + 1).padStart(2, '0')
      var x = padL + f * plotW
      var anchor = i === 0 ? 'start' : (i === tickFracs.length - 1 ? 'end' : 'middle')
      return '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" font-size="10.5" fill="#58708a" text-anchor="' + anchor + '">' + esc(lbl) + '</text>'
    }).join('')

    var legendHtml = '<div class="chart-legend">' + series.map(function (s) {
      var d = s.def, rs = s.rows
      if (!rs.length) return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + '</b><em>暂无记录</em></span>'
      var vs = rs.map(function (r) { return Number(r.value) })
      var last = rs[rs.length - 1]
      var lo = fmtNum(Math.min.apply(null, vs), d.decimals), hi = fmtNum(Math.max.apply(null, vs), d.decimals)
      return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + ' ' + esc(fmtNum(last.value, d.decimals)) + ' ' + esc(d.unit) + '</b><em>全期 ' + esc(lo) + '–' + esc(hi) + '（' + rs.length + '点' + (isDiscrete(d) ? ' · 离散散点' : '') + '）</em></span>'
    }).join('') + '</div>'

    var swimLegendHtml = (state.showEpisodes && (prof.treatments || []).length)
      ? '<div class="swim-legend">' + (prof.treatments || []).map(function (t) {
          return '<span><i style="background:' + swimColor(t.courseKind) + '"></i>' + esc(t.title) + '（' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + '）</span>'
        }).join('') + '</div>' : ''

    var checks = defs.map(function (d) {
      var checked = state.sel.indexOf(d.key) >= 0
      return '<label class="chk-pill' + (checked ? ' on' : '') + '">' +
        '<input type="checkbox" data-pick-metric="' + esc(d.key) + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="dot" style="background:' + esc(d.color) + '"></span>' +
        '<span>' + esc(shortTitleOf(d)) + (isDiscrete(d) ? '（离散）' : '') + '</span>' +
      '</label>'
    }).join('')

    var pinBox = state.pinnedPoint
      ? '<div class="pin-box"><strong>已固定点位：' + esc(state.pinnedPoint.title) + '</strong> · ' + esc(state.pinnedPoint.date) + ' · <b>' + esc(state.pinnedPoint.value) + ' ' + esc(state.pinnedPoint.unit) + '</b>（' + esc(state.pinnedPoint.org || '眼科门诊/家长代记') + '）<button type="button" class="btn-mini" data-action="go-page" data-to="records">查看原件</button></div>'
      : ''

    return '<section class="card">' +
      '<div class="card-head"><div><h2>早产儿视网膜病（ROP）筛查、生长与视觉随访一图秀</h2><p>5 刻度时间轴 + 顶部 3 泳道干预与助学历程；ICROP 分区分期、附加病变与周边血管化 3 项严格以离散散点（dots）渲染不连折线</p></div>' +
      '<div class="toolbar">' +
        '<select id="chart-range" aria-label="时间窗">' +
          '<option value="all"' + (state.range === 'all' ? ' selected' : '') + '>全部时间</option>' +
          '<option value="1y"' + (state.range === '1y' ? ' selected' : '') + '>近 1 年</option>' +
          '<option value="6m"' + (state.range === '6m' ? ' selected' : '') + '>近 6 个月</option>' +
          '<option value="3m"' + (state.range === '3m' ? ' selected' : '') + '>近 3 个月</option>' +
        '</select>' +
        '<label class="chk-pill' + (state.showEpisodes ? ' on' : '') + '"><input type="checkbox" id="toggle-episodes"' + (state.showEpisodes ? ' checked' : '') + '><span>显示干预/助学泳道</span></label>' +
      '</div></div>' +
      '<div class="metric-picker">' + checks + '</div>' +
      legendHtml +
      '<div class="chart-wrap"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="早产儿视网膜病多指标一图秀">' +
        swimHtml + gridHtml + curvesBody + endLabelsHtml + axisHtml +
      '</svg></div>' +
      '<p class="chart-note">↑ 连续曲线按该指标全期范围独立归一化（0–100%），只呈现同一时间轴上同时发生了什么，不代表因果关系；卧位身长与站位身高分方式记录；离散分级仅绘制圆点</p>' +
      pinBox +
      swimLegendHtml +
    '</section>'
  }

  function renderTreatment(prof, sub) {
    var bp = prof.ropBirth || {}
    if (sub === 'birth_profile') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>出生胎龄、出生体重、吸氧史与首筛时间窗（双口径并列）</h2><p>按 2014 筛查指南与 2025 版指南表 71-1 并列换算两条首筛口径，本台不做取舍、不推算复查间隔</p></div></div>' +
        '<div class="kv-grid">' +
          '<div class="kv-item"><span>出生日期与孕周</span><strong>' + esc((bp.birthDate || prof.anchorDate || '—') + ' · ' + (bp.gestationalWeeksText || '未登记')) + '</strong></div>' +
          '<div class="kv-item"><span>出生体重</span><strong>' + (bp.birthWeightG != null ? esc(bp.birthWeightG + ' g') : '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>代记者角色</span><strong>' + esc(bp.recorderRoleText || '家长代记') + '</strong></div>' +
          '<div class="kv-item"><span>建档医院与编号</span><strong>' + esc((bp.reportOrg || '—') + ' · ' + (bp.reportRef || '已隐去')) + '</strong></div>' +
        '</div>' +
        '<h3 class="sub-h3">NICU 呼吸支持 / 吸氧史原文</h3><p class="para">' + esc(bp.oxygenHistoryText || '暂无记录') + '</p>' +
        '<h3 class="sub-h3">纳入眼底筛查口径与双口径首筛日历窗</h3><p class="para">' + esc((bp.screeningCriteriaText || '') + (bp.firstScreenWindowText ? ' ｜ ' + bp.firstScreenWindowText : '')) + '</p>' +
        '<h3 class="sub-h3">终止急性期眼底筛查的书面报告原话</h3><p class="para">' + esc(bp.stopCriteriaText || '尚未登记终止随诊的书面口径') + '</p>' +
      '</section>'
    }

    if (sub === 'fundus_screenings') {
      var list = filterPublicRecords(prof.fundusScreenings)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>眼底筛查分区与分期原文照抄台账（本台不解释这些词的含义）</h2><p>逐字抄录眼底筛查报告中的分区（Ⅰ/Ⅱ/Ⅲ区）、分期（1–5期）与附加病变原文，同步记录 3 项离散散点节点与下次预约日期</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-fundus-screening">＋ 抄录一次眼底筛查报告</button></div>' +
        '<ul class="list">' + (list.map(function (m) {
          return '<li><div><strong>' + esc(m.screenedOn) + ' · ' + esc(m.pmaWeeksText || '') + ' · 【' + esc(m.zoneVerbatimText) + ' ｜ ' + esc(m.stageVerbatimText) + '】' + (m.plusVerbatimText ? ' · ' + esc(m.plusVerbatimText) : '') + '</strong> ' +
            '<span class="tag">ICROP ' + esc(m.icropStageZoneGrade != null ? m.icropStageZoneGrade + '级' : '—') + '</span> ' +
            '<span class="tag">血管化 ' + esc(m.peripheralVascularizationGrade != null ? m.peripheralVascularizationGrade + '级' : '—') + '</span>' +
            '<p class="item-body">报告原文：' + esc(m.fullReportVerbatim || '—') + '</p>' +
            '<small>方式：' + esc(m.examMethod || '—') + (m.nextScreenDate ? ' · 预约下次复查：' + esc(m.nextScreenDate) : '') + (m.org ? ' · ' + esc(m.org) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无眼底筛查报告记录</li>') + '</ul>' +
      '</section>'
    }

    var trs = prof.treatments || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>ROP 干预术式、屈光配镜与低视力康复历程（同步展示于一图秀泳道）</h2><p>照手术记录与门诊处方抄录日期与术式类别，不记录药名剂量、不写效果优劣或手术指征</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-treatment">＋ 记录干预术式/配镜与康复事件</button></div>' +
      '<ul class="list">' + (trs.map(function (t) {
        return '<li><div><strong><span class="dot" style="background:' + swimColor(t.courseKind) + ';display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;"></span>' + esc(t.title) + '</strong> <span class="tag">' + esc(t.statusText || '定期复查中') + '</span>' +
          '<p class="item-body">' + esc(t.regimenText || '') + '</p>' +
          '<small>' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + ' · ' + esc(courseKindLabel(t.courseKind)) + (t.eyeLaterality ? ' · ' + esc(t.eyeLaterality) : '') + (t.followUpIntervalNote ? ' · ' + esc(t.followUpIntervalNote) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无干预术式或配镜康复记录</li>') + '</ul>' +
      '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="add-treatment">＋ 记录干预术式/配镜与康复事件</button></div>' +
    '</section>'
  }

  function renderCare(prof, sub) {
    if (sub === 'refraction_exams') {
      var refs = filterPublicRecords(prof.refractionExams)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>散瞳验光、最佳矫正视力与眼轴长度独立轨道（双眼分列）</h2><p>按实足年龄追踪右眼/左眼等效球镜（D）、logMAR 视力、眼轴长度（mm）与眼压，婴幼儿尚未验光时留空不用 0 冒充</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-refraction">＋ 登记验光与眼轴检查</button></div>' +
        '<ul class="list">' + (refs.map(function (c) {
          return '<li><div><strong>' + esc(c.examinedOn) + ' · SE OD ' + fmtNum(c.seOdD, 2) + ' / OS ' + fmtNum(c.seOsD, 2) + ' D · BCVA OD ' + fmtNum(c.bcvaOdLogmar, 2) + ' / OS ' + fmtNum(c.bcvaOsLogmar, 2) + ' logMAR · 眼轴 OD ' + fmtNum(c.axialLengthOdMm, 2) + ' / OS ' + fmtNum(c.axialLengthOsMm, 2) + ' mm</strong>' +
            '<p class="item-body">检查方法与散瞳备注：' + esc(c.examMethod || '—') + (c.cycloplegiaNote ? ' ｜ ' + esc(c.cycloplegiaNote) : '') + '</p>' +
            '<small>眼压 OD ' + fmtNum(c.iopOdMmhg, 1) + ' / OS ' + fmtNum(c.iopOsMmhg, 1) + ' mmHg · 下次安排：' + esc(c.nextDueNote || '—') + (c.org ? ' · ' + esc(c.org) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">当前患儿尚未进入验光/眼轴随访阶段（空态，不以 0 冒充）</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'parent_observations') {
      var obs = filterPublicRecords(prof.parentObservations)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>家长日常视觉行为观察台账（表达面与检查面两列并置 · 零因果推断）</h2><p>只记家长亲眼看见的追视、揉眼、歪头、眯眼或写作业距离，与同期眼底/验光并列展示，绝不写因果结论</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-parent-obs">＋ 记录家长视觉行为观察</button></div>' +
        '<ul class="list">' + (obs.map(function (o) {
          return '<li><div><strong>' + esc(o.observedOn) + ' · 【' + esc(sceneKindLabel(o.sceneKind)) + '】</strong>' +
            '<p class="item-body">' + esc(o.behaviorSummary || '') + '</p>' +
            '<p class="item-body">同期并置检查面：' + esc(o.pairedExamNote || '—') + '</p>' +
            '<small>追视：' + esc(o.trackingNote || '—') + ' · 眼位：' + esc(o.strabismusNote || '—') + ' · 揉眼：' + esc(o.eyeRubbingNote || '—') + ' · 光敏：' + esc(o.photophobiaNote || '—') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无家长日常观察记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'school_aids') {
      var aids = filterPublicRecords(prof.schoolAids)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>低视力助视器、照明环境与校园助学便利清单</h2><p>记录助视器、大字课本、前排座位、台灯阅读架与放大试卷沟通进展，孩子与家长自述感受（不打分、不作疗效评价）</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-school-aid">＋ 登记低视力/助学条目</button></div>' +
        '<ul class="list">' + (aids.map(function (e) {
          return '<li><div><strong>' + esc(e.aidName) + '</strong> <span class="tag ok">' + esc(aidCategoryLabel(e.aidCategory)) + '</span> <span class="tag">' + (e.active ? '在用中' : '申请/试用中') + '</span>' +
            '<p class="item-body">使用场景：' + esc(e.useScene || '—') + ' ｜ 校园/家庭落实：' + esc(e.schoolSupportNote || '—') + '</p>' +
            '<small>使用感受自述：' + esc(e.selfReportNote || '—') + ' · ' + esc(e.loggedOn || '') + '</small></div></li>'
        }).join('') || '<li class="muted">当前患儿尚未进入低视力助学阶段（空态）</li>') + '</ul>' +
      '</section>'
    }

    var grs = filterPublicRecords(prof.growthLogs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>矫正月龄与生长发育测量轨道（区分卧位身长 / 站位身高可比组）</h2><p>同时保留矫正月龄与实足月龄，不画百分位、不判达标；2 岁前后卧位身长转站位身高显式标注测量方式</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-growth">＋ 登记生长测量</button></div>' +
      '<ul class="list">' + (grs.map(function (g) {
        return '<li><div><strong>' + esc(g.measuredOn) + ' · 【' + esc(g.lengthMode || '卧位身长') + '】体重 ' + fmtNum(g.weightKg, 2) + ' kg · 身长/身高 ' + fmtNum(g.lengthCm, 1) + ' cm · 头围 ' + fmtNum(g.headCircCm, 1) + ' cm</strong>' +
          '<p class="item-body">矫正口径：' + esc(g.correctedAgeText || '—') + ' ｜ 实足口径：' + esc(g.chronoAgeText || '—') + '</p>' +
          '<small>测量工具：' + esc(g.scaleDevice || '—') + (g.org ? ' · ' + esc(g.org) : '') + (g.note ? ' · ' + esc(g.note) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无生长测量记录</li>') + '</ul>' +
    '</section>'
  }

  function renderTrials(prof, sub) {
    if (sub === 'saved') {
      var saved = prof.savedTrials || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>已收藏待问临床研究（' + saved.length + ' 项）</h2><p>登记状态一律未核实，仅供家长在眼科复诊时与主诊医生讨论</p></div></div>' +
        '<ul class="list">' + (saved.map(function (s) {
          return '<li><div><strong>' + esc(s.nctId) + '</strong> <span class="tag ok">' + esc(s.tierLabel) + '</span><small>' + esc(s.statusNote || '登记状态，未核实') + ' · 命中 ' + esc(s.matchedCount) + '/' + esc(s.checkedCount) + '（待确认 ' + esc(s.unknownCount) + '）</small></div></li>'
        }).join('') || '<li class="muted">暂无已收藏研究</li>') + '</ul>' +
      '</section>'
    }

    var TM = window.TRIAL_MATCH || window.RopTrialMatch
    var records = state.trialRecords || data().TRIAL_SAMPLES || []
    var kw = (state.trialPrefs.keyword || '').trim().toLowerCase()
    var filtered = records.filter(function (r) {
      if (!kw) return true
      return JSON.stringify(r).toLowerCase().includes(kw)
    })

    var cardsHtml = filtered.map(function (r) {
      var sc = TM ? TM.score(r, state.trialPrefs) : { pct: null, tier: '需补充信息', items: [], reason: '' }
      var scoreText = sc.pct == null ? '待补' : (sc.pct + '%')
      var tierCls = sc.pct >= 75 ? 'ok' : (sc.pct === 0 ? 'warn' : '')
      var evHtml = (sc.items || []).map(function (it) {
        return '<li><b>' + esc(it.state) + '</b> <span>' + esc(it.label) + '</span><small>' + esc(it.got) + '</small></li>'
      }).join('')
      return '<div class="trial-card">' +
        '<div class="tc-main">' +
          '<div class="tc-head"><h3>' + esc(r.title || r.fullTitle) + '</h3><span class="tag">' + esc(r.nctId) + '</span>' + (r.hasChinaSite ? '<span class="tag ok">含中国/港澳台中心</span>' : '') + '</div>' +
          '<p class="tc-meta">' + esc((r.phases || (r.phase ? [r.phase] : [])).join('/') || '未注明分期') + ' · ' + esc(r.studyType || r.rawStudyType || '') + ' · ' + esc(r.overallStatus || r.statusNote || '登记状态，未核实') + '</p>' +
          '<p class="tc-sub">干预/观察方案：' + esc((r.interventions || []).join(' / ') || '—') + '</p>' +
          '<ul class="tc-ev">' + evHtml + '</ul>' +
          '<div class="tc-foot"><span>' + esc(sc.reason) + '</span><a class="btn-mini" href="' + esc(r.sourceUrl || r.url || '#') + '" target="_blank" rel="noopener noreferrer">官方登记页 ↗</a></div>' +
        '</div>' +
        '<div class="tc-score ' + tierCls + '"><small>登记字段符合度</small><strong>' + esc(scoreText) + '</strong><span>' + esc(sc.tier) + '</span><em>' + esc(sc.ok) + ' / ' + esc(sc.m) + ' 项对得上</em></div>' +
      '</div>'
    }).join('')

    return '<section class="card">' +
      '<div class="card-head"><div><h2>早产儿视网膜病（ROP）临床研究粗筛对照（快照共 ' + (state.trialSnapshotTotal || records.length) + ' 项）</h2><p>仅对照已建档的档案字段与客观快照；健康志愿者/预防性疫苗试验一律硬排除（0%）；所有登记状态标注「未核实」</p></div></div>' +
      '<div class="toolbar wrap">' +
        '<select id="trial-type" aria-label="研究类型">' +
          '<option value="all"' + (state.trialPrefs.type === 'all' ? ' selected' : '') + '>全部类型</option>' +
          '<option value="interventional"' + (state.trialPrefs.type === 'interventional' ? ' selected' : '') + '>干预性研究</option>' +
          '<option value="observational"' + (state.trialPrefs.type === 'observational' ? ' selected' : '') + '>观察性/长期随访队列</option>' +
        '</select>' +
        '<select id="trial-region" aria-label="地区偏好">' +
          '<option value="all"' + (state.trialPrefs.region === 'all' ? ' selected' : '') + '>全球多中心</option>' +
          '<option value="china"' + (state.trialPrefs.region === 'china' ? ' selected' : '') + '>优先含中国/港澳台中心</option>' +
        '</select>' +
        '<select id="trial-subtype" aria-label="研究方向偏好">' +
          '<option value="all"' + (state.trialPrefs.subtype === 'all' ? ' selected' : '') + '>全部 ROP 研究方向</option>' +
          '<option value="rop_antivegf_laser"' + (state.trialPrefs.subtype === 'rop_antivegf_laser' ? ' selected' : '') + '>急性期抗 VEGF / 激光对照（RAINBOW / FIREFLEYE）</option>' +
          '<option value="rop_screening_icrop"' + (state.trialPrefs.subtype === 'rop_screening_icrop' ? ' selected' : '') + '>RetCam 筛查与 ICROP3 多中心队列</option>' +
          '<option value="rop_longterm_rehab"' + (state.trialPrefs.subtype === 'rop_longterm_rehab' ? ' selected' : '') + '>学龄期屈光、眼轴与低视力康复长期登记</option>' +
        '</select>' +
        '<input type="search" id="trial-kw" value="' + esc(state.trialPrefs.keyword) + '" placeholder="筛选关键词 NCT / RAINBOW / FIREFLEYE / RetCam / 屈光…">' +
      '</div>' +
      '<div class="trial-list">' + (cardsHtml || '<p class="muted">没有匹配的研究快照</p>') + '</div>' +
    '</section>'
  }

  function renderRecords(prof, sub) {
    if (sub === 'meds') {
      var meds = filterPublicRecords(prof.meds)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>照处方抄录的滴眼液与眼周护理清单</h2><p>固定标注「以处方为准」；本台不计算、不换算、不提示加量或减量</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-med">＋ 照处方抄录滴眼液</button></div>' +
        '<ul class="list">' + (meds.map(function (m) {
          return '<li><div><strong>' + esc(m.name) + '</strong><p class="item-body">' + esc(m.schedule || '') + '</p><small>起始日期：' + esc(m.since || '—') + (m.note ? ' · ' + esc(m.note) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无在用滴眼液记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'hospitals') {
      var hs = prof.hospitals || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>就诊医院与 ROP 专病/低视力门诊备忘</h2><p>记录新生儿科随访点、眼科 ROP 专病门诊与低视力视光中心固定联络信息</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-hospital">＋ 登记就诊医院</button></div>' +
        '<ul class="list">' + (hs.map(function (h) {
          return '<li><div><strong>' + esc(h.name) + '</strong><small>' + esc(h.dept || '') + (h.contact ? ' · ' + esc(h.contact) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无医院记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'import') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>本机眼底筛查与验光报告文本解析（候选核对入库）</h2><p>粘贴体重、身长、散瞳等效球镜、眼轴长度或眼压文本，在本机抽取 ROP 核心指标候选（in_use=0），核对后再写入事实层</p></div></div>' +
        '<textarea id="local-import-text" rows="5" placeholder="示例：\n2026-11-28\n体重: 2.85 kg\n身长: 47.4 cm\n右眼等效球镜: -6.50 D\n右眼眼轴长度: 24.95 mm"></textarea>' +
        '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="run-local-extract">本机抽取候选</button></div>' +
        (state.lastImportCandidates.length
          ? '<ul class="list">' + state.lastImportCandidates.map(function (c) {
              return '<li><div><strong>' + esc(c.metricCode) + ' = ' + esc(c.valueNum) + ' ' + esc(c.unitRaw || '') + '</strong><small>日期：' + esc(c.occurredAt || '未识别') + ' · 原文：' + esc(c.sourceText || '') + '</small></div></li>'
            }).join('') + '</ul>'
          : '') +
      '</section>'
    }

    var reps = filterPublicRecords(prof.reports)
    var docs = filterPublicRecords(prof.docs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>核心检查报告原文摘录（' + reps.length + ' 份）</h2><p>NICU 出院记录、眼底筛查报告、手术记录与散瞳验光单原文摘录，与指标趋势同源互证</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-doc">＋ 登记资料原件</button></div>' +
      '<ul class="list">' + (reps.map(function (r) {
        return '<li><div><strong>' + esc(r.title) + '</strong> <span class="tag ok">' + esc(r.sourceState || '原件已登记') + '</span><p class="item-body">' + esc(r.keyFinding || '') + '</p><small>' + esc(r.reportedOn || '') + ' · ' + esc(r.kind || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无报告摘要</li>') + '</ul>' +
      '<h3 class="sub-h3">已登记纸质/电子原件清单（' + docs.length + ' 件）</h3>' +
      '<ul class="list">' + (docs.map(function (d) {
        return '<li><div><strong>' + esc(d.name) + '</strong> <span class="tag">' + esc(d.state || '已登记') + '</span><small>' + esc(d.docType || '') + ' · ' + esc(d.docDate || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无原件登记</li>') + '</ul>' +
    '</section>'
  }

  function renderVisits(prof, sub) {
    if (sub === 'feelings') {
      var feels = prof.feelings || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>家长私密感受区（严格三出口隔离）</h2><p>本区记录缺省标记 is_private=1，绝对不会出现在看板摘要、复诊整理导出或 AI 对话上下文中</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-feeling">＋ 写一条私密感受</button></div>' +
        '<ul class="list">' + (feels.map(function (f) {
          return '<li><div><strong>' + esc(f.topic || '家长随记') + '</strong> <span class="tag warn">🔒 私密隔离</span><p class="item-body">' + esc(f.body || '') + '</p><small>' + esc(f.notedOn || '') + ' · ' + esc(f.author || '家长（代记）') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无私密记录</li>') + '</ul>' +
      '</section>'
    }

    var prep = filterPublicRecords(prof.visitPrep)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>眼科与低视力复诊必带清单与待问问题（' + prep.length + ' 条）</h2><p>把要带去的出院小结、历次筛查/验光报告和想问医生的话提前理好，一键生成脱敏复诊草稿</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="add-visit-prep">＋ 新增待问问题</button><button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div></div>' +
      '<ul class="list">' + (prep.map(function (v) {
        return '<li><div><strong>' + esc(v.content) + '</strong> <span class="tag ' + (v.answeredOn ? 'ok' : '') + '">' + (v.answeredOn ? '已答复' : '待问') + '</span><small>来源：' + esc(v.sourceRef || '复诊整理') + ' · ' + esc(v.addedOn || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无复诊问题</li>') + '</ul>' +
    '</section>'
  }

  function openDialog(title, bodyHtml, onSubmit) {
    var dlg = $('#dialog'), t = $('#dialog-title'), b = $('#dialog-body'), form = $('#dialog-form')
    if (!dlg || !form) return
    t.textContent = title
    b.innerHTML = bodyHtml
    form.onsubmit = function (ev) {
      ev.preventDefault()
      var fd = new FormData(form)
      var obj = {}
      fd.forEach(function (v, k) { obj[k] = v })
      onSubmit(obj)
      dlg.close()
    }
    dlg.showModal()
  }

  function persistRecord(kind, payload, localApply) {
    var prof = currentProfile()
    localApply(prof)
    render()
    if (window.ROP_LIVE_API) {
      fetch((window.ROP_API_BASE || '') + '/api/records', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: kind, profileKey: prof.id, payload: payload })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        showToast('已写入本机 SQLite 数据库')
      }).catch(function () {
        showToast('已在当前页面更新（离线演示态）')
      })
    } else {
      showToast('已保存至当前演示档案')
    }
  }

  function handleAction(act, el) {
    var prof = currentProfile()
    var today = data().TODAY || '2026-11-28'

    if (act === 'go-page') {
      var to = el.getAttribute('data-to')
      if (to) { state.page = to; render() }
      return
    }
    if (act === 'draft-visit') { postDraftToAgent(buildVisitDraft(prof)); return }

    if (act === 'create-subject') {
      openDialog('新建早产儿视网膜病（ROP）患儿档案',
        '<label class="fld"><span>患儿称呼/化名 *</span><input name="name" required placeholder="如：林小禾"></label>' +
        '<label class="fld"><span>出生孕周原文</span><input name="gestationalWeeksText" placeholder="如：29 周 + 4 天"></label>' +
        '<label class="fld"><span>出生体重（g）</span><input name="birthWeightG" type="number" min="300" max="5000" placeholder="如：1180"></label>' +
        '<label class="fld"><span>出生日期 *</span><input name="anchorDate" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>代记者标签</span><input name="tag" placeholder="如：出生 1 个月 · 男 · 孕29+4周/1180g · 母亲代记"></label>',
        function (v) {
          var newId = 'rop-' + Date.now().toString(36)
          var newProf = {
            id: newId, name: v.name.trim(), ageYears: 0, isDemo: false,
            tag: v.tag || ('新建 ROP 家长代记档案 · ' + (v.gestationalWeeksText || '')),
            headline: v.name.trim() + ' 的本机随访档案（家长代记），可陆续录入双口径首筛时间窗、眼底分区分期原文、矫正月龄生长及助学记录。',
            anchorDate: v.anchorDate || today, anchorLabel: '患儿出生日',
            dashKeys: ['ICROP_STAGE_ZONE_GRADE', 'PLUS_DISEASE_VASCULAR_GRADE', 'PERIPHERAL_VASCULARIZATION_GRADE', 'WEIGHT_KG'],
            ropBirth: { birthDate: v.anchorDate || today, gestationalWeeksText: v.gestationalWeeksText || '待补充孕周', birthWeightG: v.birthWeightG ? Number(v.birthWeightG) : null, recorderRoleText: '家长代记' },
            fundusScreenings: [], parentObservations: [], treatments: [], labs: [], growthLogs: [], refractionExams: [], schoolAids: [], meds: [], visitPrep: [], feelings: [], reports: [], docs: [], hospitals: [], savedTrials: []
          }
          data().profiles.push(newProf)
          state.profileId = newId
          render()
          if (window.ROP_LIVE_API) {
            fetch((window.ROP_API_BASE || '') + '/api/subjects', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: newId, name: newProf.name, tag: newProf.tag, anchorDate: newProf.anchorDate, gestationalWeeksText: v.gestationalWeeksText, birthWeightG: v.birthWeightG })
            }).then(function () { showToast('新患儿档案已持久化至本机 SQLite') }).catch(function () {})
          } else { showToast('已新建患儿随访档案：' + newProf.name) }
        })
      return
    }

    if (act === 'add-lab') {
      var cat = el.getAttribute('data-cat') || ''
      var opts = metricDefs().filter(function (d) { return !cat || d.category === cat }).map(function (d) {
        return '<option value="' + esc(d.key) + '">' + esc(shortTitleOf(d)) + '（' + esc(d.unit) + '）</option>'
      }).join('')
      openDialog('登记筛查、生长、验光或观察数值',
        '<label class="fld"><span>选择指标 *</span><select name="metricKey">' + opts + '</select></label>' +
        '<label class="fld"><span>日期 *</span><input name="date" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>客观数值 *</span><input name="value" type="number" step="any" required placeholder="输入报告或实测数值"></label>' +
        '<label class="fld"><span>测量方式/设备可比组</span><input name="method" placeholder="如：床旁RetCam / 卧位身长 / 散瞳检影验光 / IOLMaster"></label>' +
        '<label class="fld"><span>检查机构/备注</span><input name="note" placeholder="选填"></label>',
        function (v) {
          var d = defOf(v.metricKey)
          var rec = { metricKey: v.metricKey, date: v.date || today, value: Number(v.value), unit: d ? d.unit : '', carePhase: '眼科随访复查', method: v.method || '家长手工登记', org: '家长代记', note: v.note || '' }
          persistRecord('lab', rec, function (p) { p.labs = (p.labs || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-treatment') {
      openDialog('记录干预术式、配镜或低视力康复事件（同步显示于一图秀泳道）',
        '<label class="fld"><span>事件类别 *</span><select name="courseKind">' +
          '<option value="anti_vegf_injection">玻璃体腔抗 VEGF 注射（术式类别）</option>' +
          '<option value="laser_photocoagulation">周边视网膜激光光凝（术式类别）</option>' +
          '<option value="vitreoretinal_surgery">玻璃体视网膜手术（术式类别）</option>' +
          '<option value="optical_correction">框架眼镜/屈光矫正配戴</option>' +
          '<option value="amblyopia_patching">遮盖与弱视随访训练</option>' +
          '<option value="low_vision_rehab">低视力助视器与校园助学适配</option>' +
          '<option value="other">其他随访事件</option>' +
        '</select></label>' +
        '<label class="fld"><span>简短标题（用于泳道展示）*</span><input name="title" required placeholder="如：右眼玻璃体腔注射 / 首次框架配镜"></label>' +
        '<label class="fld"><span>手术/门诊记录原文抄录</span><textarea name="regimenText" rows="2" placeholder="照手术记录或门诊处方抄录，不写药名剂量"></textarea></label>' +
        '<label class="fld"><span>眼别</span><select name="eyeLaterality"><option value="双眼">双眼</option><option value="右眼">右眼</option><option value="左眼">左眼</option></select></label>' +
        '<label class="fld"><span>开始日期 *</span><input name="startDate" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>结束日期（持续执行可留空）</span><input name="endDate" type="date"></label>',
        function (v) {
          var rec = { courseKind: v.courseKind, title: v.title.trim(), regimenText: v.regimenText || '', eyeLaterality: v.eyeLaterality || '双眼', startDate: v.startDate || today, endDate: v.endDate || null, statusText: v.endDate ? '已完成' : '在用中', org: '家长代记' }
          persistRecord('treatment', rec, function (p) { p.treatments = (p.treatments || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-fundus-screening') {
      openDialog('抄录眼底筛查分区与分期原文（不解释含义）',
        '<label class="fld"><span>筛查日期 *</span><input name="screenedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>矫正胎龄原文</span><input name="pmaWeeksText" placeholder="如：矫正胎龄 38 周 + 3 天"></label>' +
        '<label class="fld"><span>检查方式 *</span><input name="examMethod" value="散瞳后间接检眼镜 + RetCam" required></label>' +
        '<label class="fld"><span>分区原文 *</span><input name="zoneVerbatimText" required placeholder="如：右眼 Ⅱ区 / 左眼 Ⅱ区"></label>' +
        '<label class="fld"><span>分期原文 *</span><input name="stageVerbatimText" required placeholder="如：右眼 2期 / 左眼 1期"></label>' +
        '<label class="fld"><span>附加病变原文</span><input name="plusVerbatimText" value="无附加病变"></label>' +
        '<label class="fld"><span>ICROP 离散节点（0–3 级）</span><input name="icropStageZoneGrade" type="number" min="0" max="3" value="1"></label>' +
        '<label class="fld"><span>附加病变离散节点（0–3 级）</span><input name="plusDiseaseVascularGrade" type="number" min="0" max="3" value="0"></label>' +
        '<label class="fld"><span>周边血管化离散节点（0–3 级）</span><input name="peripheralVascularizationGrade" type="number" min="0" max="3" value="2"></label>' +
        '<label class="fld"><span>报告完整原文</span><textarea name="fullReportVerbatim" rows="2"></textarea></label>' +
        '<label class="fld"><span>下次预约复查日期（抄自预约单）</span><input name="nextScreenDate" type="date"></label>',
        function (v) {
          var rec = {
            screenedOn: v.screenedOn || today, pmaWeeksText: v.pmaWeeksText || '', examMethod: v.examMethod || '散瞳间接检眼镜',
            zoneVerbatimText: v.zoneVerbatimText.trim(), stageVerbatimText: v.stageVerbatimText.trim(), plusVerbatimText: v.plusVerbatimText || '无附加病变',
            icropStageZoneGrade: v.icropStageZoneGrade !== '' ? Number(v.icropStageZoneGrade) : null,
            plusDiseaseVascularGrade: v.plusDiseaseVascularGrade !== '' ? Number(v.plusDiseaseVascularGrade) : null,
            peripheralVascularizationGrade: v.peripheralVascularizationGrade !== '' ? Number(v.peripheralVascularizationGrade) : null,
            fullReportVerbatim: v.fullReportVerbatim || '', nextScreenDate: v.nextScreenDate || null, org: '家长照报告抄录'
          }
          persistRecord('fundus_screening', rec, function (p) { p.fundusScreenings = (p.fundusScreenings || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-growth') {
      openDialog('登记矫正月龄与生长测量（注明卧位/站位方式）',
        '<label class="fld"><span>测量日期 *</span><input name="measuredOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>矫正月龄/胎龄</span><input name="correctedAgeText" placeholder="如：矫正胎龄 38周+3"></label>' +
        '<label class="fld"><span>实足月龄/年龄</span><input name="chronoAgeText" placeholder="如：生后 70 天"></label>' +
        '<label class="fld"><span>体重 (kg)</span><input name="weightKg" type="number" step="0.01"></label>' +
        '<label class="fld"><span>身长/身高 (cm)</span><input name="lengthCm" type="number" step="0.1"></label>' +
        '<label class="fld"><span>测量方式 *</span><select name="lengthMode"><option value="卧位身长">卧位身长</option><option value="站位身高">站位身高</option></select></label>' +
        '<label class="fld"><span>头围 (cm)</span><input name="headCircCm" type="number" step="0.1"></label>',
        function (v) {
          var rec = { measuredOn: v.measuredOn || today, correctedAgeText: v.correctedAgeText || '', chronoAgeText: v.chronoAgeText || '', weightKg: v.weightKg !== '' ? Number(v.weightKg) : null, lengthCm: v.lengthCm !== '' ? Number(v.lengthCm) : null, lengthMode: v.lengthMode || '卧位身长', headCircCm: v.headCircCm !== '' ? Number(v.headCircCm) : null, scaleDevice: '门诊测量', org: '家长代记' }
          persistRecord('growth_log', rec, function (p) { p.growthLogs = (p.growthLogs || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-refraction') {
      openDialog('登记散瞳验光、视力与眼轴长度',
        '<label class="fld"><span>检查日期 *</span><input name="examinedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>检查方式 *</span><input name="examMethod" value="散瞳检影验光 + 儿童视力表" required></label>' +
        '<label class="fld"><span>右眼等效球镜 SE (D)</span><input name="seOdD" type="number" step="0.25"></label>' +
        '<label class="fld"><span>左眼等效球镜 SE (D)</span><input name="seOsD" type="number" step="0.25"></label>' +
        '<label class="fld"><span>右眼最佳矫正视力 (logMAR)</span><input name="bcvaOdLogmar" type="number" step="0.02"></label>' +
        '<label class="fld"><span>右眼眼轴长度 (mm)</span><input name="axialLengthOdMm" type="number" step="0.01"></label>' +
        '<label class="fld"><span>左眼眼轴长度 (mm)</span><input name="axialLengthOsMm" type="number" step="0.01"></label>',
        function (v) {
          var rec = { examinedOn: v.examinedOn || today, examMethod: v.examMethod || '散瞳检影验光', seOdD: v.seOdD !== '' ? Number(v.seOdD) : null, seOsD: v.seOsD !== '' ? Number(v.seOsD) : null, bcvaOdLogmar: v.bcvaOdLogmar !== '' ? Number(v.bcvaOdLogmar) : null, axialLengthOdMm: v.axialLengthOdMm !== '' ? Number(v.axialLengthOdMm) : null, axialLengthOsMm: v.axialLengthOsMm !== '' ? Number(v.axialLengthOsMm) : null, org: '家长代记' }
          persistRecord('refraction_exam', rec, function (p) { p.refractionExams = (p.refractionExams || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-parent-obs') {
      openDialog('记录家长视觉行为观察（只记行为，不写结论）',
        '<label class="fld"><span>观察日期 *</span><input name="observedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>场景类别 *</span><select name="sceneKind"><option value="visual_tracking">追视与注视观察</option><option value="outdoor_light">户外光照与眯眼</option><option value="classroom_reading">教室看黑板与读写</option></select></label>' +
        '<label class="fld"><span>观察到的行为 *</span><textarea name="behaviorSummary" rows="2" required placeholder="如：能追视红球左右各90° / 写作业20分钟后揉眼"></textarea></label>' +
        '<label class="fld"><span>同期并置检查面原文（选填）</span><input name="pairedExamNote"></label>',
        function (v) {
          var rec = { observedOn: v.observedOn || today, sceneKind: v.sceneKind || 'visual_tracking', behaviorSummary: v.behaviorSummary.trim(), pairedExamNote: v.pairedExamNote || '', recorderRole: '家长代记', org: '家长日常观察' }
          persistRecord('parent_observation', rec, function (p) { p.parentObservations = [rec].concat(p.parentObservations || []) })
        })
      return
    }

    if (act === 'add-school-aid') {
      openDialog('登记低视力助视器或校园助学便利',
        '<label class="fld"><span>条目类别 *</span><select name="aidCategory"><option value="optical_aid">光学助视器</option><option value="electronic_aid">电子助视/读屏</option><option value="classroom_env">教材与照明环境</option><option value="exam_accom">考试便利支持</option></select></label>' +
        '<label class="fld"><span>条目名称 *</span><input name="aidName" required placeholder="如：远用望远镜助视器 / 大字课本 / A3放大试卷"></label>' +
        '<label class="fld"><span>使用场景</span><input name="useScene" placeholder="如：看黑板 / 写作业 / 单元测验"></label>' +
        '<label class="fld"><span>孩子与家长使用体验自述</span><input name="selfReportNote"></label>',
        function (v) {
          var rec = { loggedOn: today, aidCategory: v.aidCategory, aidName: v.aidName.trim(), useScene: v.useScene || '', selfReportNote: v.selfReportNote || '', active: true, org: '家长代记' }
          persistRecord('school_aid', rec, function (p) { p.schoolAids = [rec].concat(p.schoolAids || []) })
        })
      return
    }

    if (act === 'add-visit-prep') {
      openDialog('新增复诊待问问题或必带材料',
        '<label class="fld"><span>内容 *</span><textarea name="content" rows="3" required placeholder="输入下次复诊想问小儿眼科或低视力门诊医生的问题"></textarea></label>' +
        '<label class="fld"><span>关联记录</span><input name="sourceRef" placeholder="如：筛查报告原文 / 散瞳护理 / 验光变化 / 学校证明"></label>',
        function (v) {
          var rec = { kind: 'question', content: v.content.trim(), sourceRef: v.sourceRef || '复诊整理', addedOn: today, answeredOn: null, selectedForExport: true }
          persistRecord('visit_prep', rec, function (p) { p.visitPrep = (p.visitPrep || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-feeling') {
      openDialog('写一条家长私密感受（严格三出口隔离）',
        '<label class="fld"><span>主题</span><input name="topic" placeholder="如：散瞳筛查陪护心情或家校沟通压力"></label>' +
        '<label class="fld"><span>内容 *</span><textarea name="body" rows="3" required></textarea></label>',
        function (v) {
          var rec = { kind: 'feel', notedOn: today, topic: v.topic || '家长随记', body: v.body.trim(), author: '家长（代记）', private: true }
          persistRecord('feeling', rec, function (p) { p.feelings = [rec].concat(p.feelings || []) })
        })
      return
    }

    if (act === 'add-med') {
      openDialog('照处方抄录滴眼液或护理医嘱',
        '<label class="fld"><span>名称 *</span><input name="name" required placeholder="如：术后滴眼液（以处方为准）"></label>' +
        '<label class="fld"><span>处方医嘱原文（以处方为准）</span><input name="schedule" placeholder="如：按眼科术后医嘱滴眼（以处方为准）"></label>' +
        '<label class="fld"><span>备注</span><input name="note"></label>',
        function (v) {
          var rec = { name: v.name.trim(), schedule: v.schedule || '以处方为准', since: today, note: v.note || '' }
          persistRecord('med', rec, function (p) { p.meds = (p.meds || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-doc') {
      openDialog('登记检查原件或出院记录',
        '<label class="fld"><span>文件名称 *</span><input name="name" required placeholder="如：2026-11-28_眼底筛查与验光报告.pdf"></label>' +
        '<label class="fld"><span>资料类型</span><input name="docType" value="检查报告原件"></label>',
        function (v) {
          var rec = { name: v.name.trim(), docType: v.docType || '检查报告原件', docDate: today, state: '已登记' }
          persistRecord('doc', rec, function (p) { p.docs = [rec].concat(p.docs || []) })
        })
      return
    }

    if (act === 'add-hospital') {
      openDialog('登记就诊医院与眼科 ROP 专病门诊',
        '<label class="fld"><span>医院名称 *</span><input name="name" required></label>' +
        '<label class="fld"><span>科室</span><input name="dept" placeholder="如：眼科 ROP 专病门诊 / 低视力门诊"></label>' +
        '<label class="fld"><span>门诊时间/散瞳提醒</span><input name="contact"></label>',
        function (v) {
          var rec = { name: v.name.trim(), dept: v.dept || '', contact: v.contact || '' }
          prof.hospitals = (prof.hospitals || []).concat([rec])
          render()
          if (window.ROP_LIVE_API) {
            fetch((window.ROP_API_BASE || '') + '/api/hospitals', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: prof.id, name: rec.name, dept: rec.dept, contact: rec.contact })
            }).catch(function () {})
          }
          showToast('已登记就诊医院')
        })
      return
    }

    if (act === 'run-local-extract') {
      var txt = ($('#local-import-text') && $('#local-import-text').value) || ''
      if (!txt.trim()) { showToast('请先粘贴报告文本'); return }
      var found = []
      var lines = txt.split(/\r?\n/)
      var curDate = today
      lines.forEach(function (line) {
        var dm = line.match(/(\d{4}-\d{2}-\d{2})/)
        if (dm) curDate = dm[1]
        metricDefs().forEach(function (d) {
          var m = line.match(new RegExp('(?:' + d.key + '|' + shortTitleOf(d).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\s*[:：\\s]\\s*([+-]?\\d+(?:\\.\\d+)?)', 'i'))
          if (m) found.push({ metricCode: d.key, valueNum: Number(m[1]), unitRaw: d.unit, occurredAt: curDate, sourceText: line.trim() })
        })
      })
      state.lastImportCandidates = found
      render()
      showToast(found.length ? '本机抽取 ' + found.length + ' 条候选' : '未识别出早产儿视网膜病核心指标')
    }
  }

  function render() {
    var prof = currentProfile()
    var sel = $('#profile-select')
    if (sel) {
      sel.innerHTML = (data().profiles || []).map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (p.id === prof.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'
      }).join('')
    }
    var meta = $('#profile-meta')
    if (meta) meta.textContent = prof.tag || ''

    var nav = $('#nav')
    if (nav) {
      nav.innerHTML = NAV_ITEMS.map(function (item) {
        return '<button type="button" class="nav-btn' + (state.page === item.key ? ' active' : '') + '" data-nav="' + item.key + '"><span>' + esc(item.label) + '</span><small>' + esc(item.sub) + '</small></button>'
      }).join('')
    }

    var curNav = NAV_ITEMS[0]
    for (var i = 0; i < NAV_ITEMS.length; i++) if (NAV_ITEMS[i].key === state.page) curNav = NAV_ITEMS[i]
    if ($('#page-title')) $('#page-title').textContent = curNav.label
    if ($('#page-sub')) $('#page-sub').textContent = curNav.sub

    var curSub = state.sub[curNav.key] || curNav.subs[0].key
    var subtabs = $('#subtabs')
    if (subtabs) {
      subtabs.innerHTML = curNav.subs.map(function (s) {
        return '<button type="button" role="tab" class="subtab' + (curSub === s.key ? ' active' : '') + '" aria-selected="' + (curSub === s.key ? 'true' : 'false') + '" data-sub="' + s.key + '">' + esc(s.label) + '</button>'
      }).join('')
    }

    var main = $('#main')
    if (main) {
      if (state.page === 'dashboard') main.innerHTML = renderDashboard(prof, curSub)
      else if (state.page === 'metrics') main.innerHTML = renderMetrics(prof, curSub)
      else if (state.page === 'timeline') main.innerHTML = renderTimeline(prof, curSub)
      else if (state.page === 'treatment') main.innerHTML = renderTreatment(prof, curSub)
      else if (state.page === 'care') main.innerHTML = renderCare(prof, curSub)
      else if (state.page === 'trials') main.innerHTML = renderTrials(prof, curSub)
      else if (state.page === 'records') main.innerHTML = renderRecords(prof, curSub)
      else if (state.page === 'visits') main.innerHTML = renderVisits(prof, curSub)
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('[data-nav]')
      if (navBtn) { state.page = navBtn.getAttribute('data-nav'); render(); return }

      var subBtn = ev.target.closest('[data-sub]')
      if (subBtn) { state.sub[state.page] = subBtn.getAttribute('data-sub'); render(); return }

      var flipCard = ev.target.closest('[data-flip]')
      if (flipCard) {
        var k = flipCard.getAttribute('data-flip')
        state.flipped[k] = !state.flipped[k]
        flipCard.classList.toggle('flipped', state.flipped[k])
        return
      }

      var dot = ev.target.closest('[data-pin-metric]')
      if (dot) {
        var mk = dot.getAttribute('data-pin-metric'), idx = Number(dot.getAttribute('data-pin-idx'))
        var def = defOf(mk), rows = labsFor(currentProfile(), mk, state.range)
        if (def && rows[idx]) {
          state.pinnedPoint = { title: shortTitleOf(def), date: rows[idx].date, value: fmtNum(rows[idx].value, def.decimals), unit: def.unit, org: rows[idx].org }
          render()
        }
        return
      }

      var actBtn = ev.target.closest('[data-action]')
      if (actBtn) { handleAction(actBtn.getAttribute('data-action'), actBtn); return }
    })

    document.addEventListener('change', function (ev) {
      var t = ev.target
      if (t.id === 'profile-select') {
        state.profileId = t.value
        var prof = currentProfile()
        state.sel = (prof.dashKeys && prof.dashKeys.length) ? prof.dashKeys.slice() : ['ICROP_STAGE_ZONE_GRADE', 'PLUS_DISEASE_VASCULAR_GRADE', 'PERIPHERAL_VASCULARIZATION_GRADE', 'WEIGHT_KG']
        state.pinnedPoint = null
        render()
      } else if (t.id === 'chart-range') {
        state.range = t.value; render()
      } else if (t.id === 'toggle-episodes') {
        state.showEpisodes = t.checked; render()
      } else if (t.hasAttribute('data-pick-metric')) {
        var k = t.getAttribute('data-pick-metric')
        var idx = state.sel.indexOf(k)
        if (t.checked && idx < 0) state.sel.push(k)
        if (!t.checked && idx >= 0) state.sel.splice(idx, 1)
        render()
      } else if (t.id === 'trial-type') { state.trialPrefs.type = t.value; render()
      } else if (t.id === 'trial-region') { state.trialPrefs.region = t.value; render()
      } else if (t.id === 'trial-subtype') { state.trialPrefs.subtype = t.value; render() }
    })

    document.addEventListener('input', function (ev) {
      if (ev.target.id === 'trial-kw') { state.trialPrefs.keyword = ev.target.value; render() }
    })

    if ($('#btn-theme')) $('#btn-theme').onclick = function () {
      state.themeIdx = (state.themeIdx + 1) % THEMES.length
      document.documentElement.setAttribute('data-theme', THEMES[state.themeIdx])
    }
    if ($('#btn-font')) $('#btn-font').onclick = function () {
      state.largeFont = !state.largeFont
      document.body.classList.toggle('large', state.largeFont)
    }
    if ($('#btn-menu')) $('#btn-menu').onclick = function () {
      var sb = $('#sidebar'); if (sb) sb.classList.toggle('open')
    }
    if ($('#agent-toggle')) $('#agent-toggle').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.toggle('collapsed')
    }
    if ($('#btn-agent-close')) $('#btn-agent-close').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.add('collapsed')
    }
    if ($('#btn-agent-send')) $('#btn-agent-send').onclick = function () {
      var inp = $('#agent-input'), body = $('#agent-body')
      if (!inp || !body || !inp.value.trim()) return
      var txt = inp.value.trim()
      body.innerHTML += '<div class="agent-msg user">' + esc(txt) + '</div>' +
        '<div class="agent-msg bot">（演示模式）已收到脱敏复诊草稿；在 DSH Desktop 宿主态中，右侧将直接承接原生 AI 对话引擎。</div>'
      inp.value = ''
      body.scrollTop = body.scrollHeight
    }
    if ($('#dialog-close')) $('#dialog-close').onclick = function () { $('#dialog').close() }
    if ($('#dialog-cancel')) $('#dialog-cancel').onclick = function () { $('#dialog').close() }
  }

  window.ROP_APP = {
    info: APP_INFO,
    state: state,
    render: render
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents()
    render()
  })
})()


/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.ROP_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.ROP_LIVE_API = true
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    if (Array.isArray(b.METRIC_GROUPS) && b.METRIC_GROUPS.length) window.DEMO_DATA.METRIC_GROUPS = b.METRIC_GROUPS
    var app = window.ROP_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[roppal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.ROP_APP) {
      window.ROP_APP.state.trialRecords = t.records
      if (t.total) window.ROP_APP.state.trialSnapshotTotal = t.total
      if (window.ROP_APP.state.page === 'trials') window.ROP_APP.render()
    }
  }).catch(function () {})
})()
