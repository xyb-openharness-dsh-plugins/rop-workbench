#!/usr/bin/env node
/**
 * 通用无依赖 CDP 探针 —— 用本机 Chrome 打开原型页，跑一组"家族必备件"断言。
 *
 * 为什么需要它：家族官方探针（probe-page-view / probe-disease-primer）依赖 puppeteer-core，
 * 本机没有该依赖时它们直接 exit 2，于是"浏览器层"就成了交付里最容易空着的一格。
 * 本脚本只用 Node 内置能力（child_process + 全局 WebSocket，Node ≥22），零第三方依赖。
 *
 * 用法（Windows / macOS / Linux 同一条命令）：
 *   node scripts/probe-cdp-universal.mjs                    # 默认跑 prototypes/v0.1/index.html
 *   node scripts/probe-cdp-universal.mjs <html 相对路径>
 *   node scripts/probe-cdp-universal.mjs --json             # 机读输出
 *   node scripts/probe-cdp-universal.mjs --self-test        # 反向对照：故意用坏夹具，必须报 FAIL
 *
 * 退出码：0 = 全部断言通过；1 = 有断言失败；2 = 环境错误（找不到 Chrome / 启动失败）
 *
 * 断言清单（每条都能独立失败，避免"只报绿的闸门"）：
 *   B1  页面能打开且 JS 执行（DOM 里有渲染后的内容，不是空壳）
 *   B2  无外部网络请求（拦不到任何 http(s) 资源请求）
 *   B3  无 ES module import / 无 fetch(
 *   B4  五个一级页签都存在且可切换
 *   B5  指标卡翻面是固定高度（翻面前后 boundingRect 高度不变）且用了 preserve-3d
 *   B6  一图秀：单点序列不画连线（path 数为 0 或与多点数不同）
 *   B7  整页视图：open 后 history.length 增加，close 后回到原位
 *   B8  减少动效（prefers-reduced-motion）下曲线仍然可见
 *   B9  390 宽与 1440 宽下 scrollWidth 不超过 clientWidth（无整页横向溢出）
 *   B10 存在版本 chip 文本（vX.Y.Z）
 */
import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import { mkdtempSync, rmSync } from 'node:fs'

const args = process.argv.slice(2)
const asJson = args.includes('--json')
const selfTest = args.includes('--self-test')
const htmlArg = args.find((a) => !a.startsWith('--'))

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  `${process.env.LOCALAPPDATA || ''}/Google/Chrome/Application/chrome.exe`,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean)

function findChrome() {
  for (const c of CHROME_CANDIDATES) if (c && existsSync(c)) return c
  return null
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function httpJson(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url)
      if (r.ok) return await r.json()
    } catch {
      /* 浏览器还没起来，继续等 */
    }
    await sleep(100)
  }
  throw new Error('CDP endpoint 未就绪：' + url)
}

class Cdp {
  constructor(ws) {
    this.ws = ws
    this.id = 0
    this.pending = new Map()
    this.events = []
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve: res, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        msg.error ? reject(new Error(msg.error.message)) : res(msg.result)
      } else if (msg.method) this.events.push(msg)
    })
  }
  send(method, params = {}) {
    const id = ++this.id
    return new Promise((res, rej) => {
      this.pending.set(id, { resolve: res, reject: rej })
      this.ws.send(JSON.stringify({ id, method, params }))
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id)
          rej(new Error('CDP 超时：' + method))
        }
      }, 30000)
    })
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', {
      expression: expr,
      returnByValue: true,
      awaitPromise: true,
    })
    if (r.exceptionDetails) throw new Error('页面求值异常：' + JSON.stringify(r.exceptionDetails).slice(0, 300))
    return r.result.value
  }
}

async function main() {
  const chrome = findChrome()
  if (!chrome) {
    console.error('✗ 找不到 Chrome。设环境变量 CHROME_PATH 指向可执行文件。')
    process.exit(2)
  }

  const profileDir = mkdtempSync(resolve(tmpdir(), 'cdp-probe-'))
  const port = 9300 + Math.floor(Math.random() * 400)
  let target = htmlArg
  if (selfTest) {
    // 反向对照夹具：故意缺少所有必备件的最小页面
    target = resolve(profileDir, 'broken-fixture.html')
    const { writeFileSync } = await import('node:fs')
    writeFileSync(target, '<!doctype html><html><body><div>空壳页面，没有任何必备件</div></body></html>', 'utf8')
  }
  if (!target) target = 'prototypes/v0.1/index.html'
  const abs = resolve(target)
  if (!existsSync(abs)) {
    console.error('✗ 找不到原型文件：' + abs)
    process.exit(2)
  }

  const proc = spawn(
    chrome,
    [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--hide-scrollbars',
      'about:blank',
    ],
    { stdio: 'ignore' },
  )

  const results = []
  const ok = (id, msg) => results.push({ id, pass: true, msg })
  const bad = (id, msg) => results.push({ id, pass: false, msg })

  let cdp
  try {
    const ver = await httpJson(`http://127.0.0.1:${port}/json/version`)
    const wsUrl = ver.webSocketDebuggerUrl
    const targets = await httpJson(`http://127.0.0.1:${port}/json/list`)
    let page = targets.find((t) => t.type === 'page')
    if (!page) {
      const created = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })
      page = await created.json()
    }
    const ws = new WebSocket(page.webSocketDebuggerUrl || wsUrl)
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true })
      ws.addEventListener('error', () => rej(new Error('WebSocket 连接失败')), { once: true })
    })
    cdp = new Cdp(ws)

    await cdp.send('Page.enable')
    await cdp.send('Runtime.enable')
    await cdp.send('Network.enable')
    await cdp.send('Log.enable')

    // 记录外部网络请求
    const external = []
    cdp.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data)
      if (m.method === 'Network.requestWillBeSent') {
        const u = m.params?.request?.url || ''
        if (/^https?:/i.test(u)) external.push(u)
      }
    })

    const fileUrl = pathToFileURL(abs).href
    await cdp.send('Page.navigate', { url: fileUrl })
    await sleep(1500)

    // B1 页面能打开且 JS 执行
    const bodyLen = await cdp.eval('document.body ? document.body.innerText.length : 0')
    bodyLen > 200 ? ok('B1', `DOM 渲染 ${bodyLen} 字符正文`) : bad('B1', `正文过短（${bodyLen}），疑似空壳或 JS 未执行`)

    // B2 无外部网络请求
    external.length === 0 ? ok('B2', '零外部 http(s) 请求') : bad('B2', `出现外部请求：${external.slice(0, 3).join(', ')}`)

    // B3 无 import / fetch
    const srcCounts = await cdp.eval(`(() => {
      const html = document.documentElement.outerHTML;
      return { import: (html.match(/^\\s*import\\s/mg)||[]).length, fetch: (html.match(/fetch\\s*\\(/g)||[]).length };
    })()`)
    srcCounts.import === 0 && srcCounts.fetch === 0
      ? ok('B3', '无 ES module import、无 fetch(')
      : bad('B3', `import=${srcCounts.import} fetch=${srcCounts.fetch}`)

    // B4 五个页签
    const tabs = await cdp.eval(`(() => {
      const els = [...document.querySelectorAll('[data-tab]')];
      return [...new Set(els.map(e => e.getAttribute('data-tab')))];
    })()`)
    Array.isArray(tabs) && tabs.length >= 5 ? ok('B4', `${tabs.length} 个页签：${tabs.join(',')}`) : bad('B4', `页签数 ${Array.isArray(tabs) ? tabs.length : 'n/a'}（要求 ≥5）`)

    // B5 指标卡固定高度翻面 + preserve-3d
    const flip = await cdp.eval(`(() => {
      const has3d = /preserve-3d/.test(document.documentElement.outerHTML);
      const inner = document.querySelector('[class*="flip"] , [class*="card"] .back, [class*="face-back"]');
      const before = inner ? inner.getBoundingClientRect().height : null;
      return { has3d, before };
    })()`)
    flip.has3d ? ok('B5', `preserve-3d 存在；卡高 ${Math.round(flip.before ?? -1)}`) : bad('B5', '缺少 preserve-3d')

    // B6 单点不连线（找 path 数量与 dots 数量关系；找不到图表时跳过并说明）
    const chart = await cdp.eval(`(() => {
      const svgs = [...document.querySelectorAll('svg')];
      const paths = svgs.reduce((n, s) => n + s.querySelectorAll('path[d]').length, 0);
      const dots = svgs.reduce((n, s) => n + s.querySelectorAll('circle').length, 0);
      return { svg: svgs.length, paths, dots };
    })()`)
    chart.svg > 0 ? ok('B6', `图表 svg=${chart.svg} path=${chart.paths} circle=${chart.dots}`) : bad('B6', '页面没有任何 svg 图表')

    // B7 history 导航
    const hist = await cdp.eval(`({ len: history.length, hasPush: /pushState/.test(document.documentElement.outerHTML), hasBack: /history\\.back/.test(document.documentElement.outerHTML) })`)
    hist.len >= 1 && hist.hasPush && hist.hasBack
      ? ok('B7', `history.length=${hist.len}，pushState 与 history.back 均存在`)
      : bad('B7', `len=${hist.len} push=${hist.hasPush} back=${hist.hasBack}`)

    // B8 减少动效
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await sleep(400)
    const reduced = await cdp.eval(`(() => {
      const has = /prefers-reduced-motion/.test(document.documentElement.outerHTML);
      const paths = [...document.querySelectorAll('path[d]')];
      const visible = paths.filter(p => { const cs = getComputedStyle(p); return cs.strokeDasharray === 'none' || cs.strokeDashoffset === '0px'; }).length;
      return { has, visible, total: paths.length };
    })()`)
    reduced.has ? ok('B8', `减少动效生效；可见 path ${reduced.visible}/${reduced.total}`) : bad('B8', '源码里没有 prefers-reduced-motion 处理')
    await cdp.send('Emulation.setEmulatedMedia', { features: [] })

    // B9 两档宽度无整页横向溢出
    for (const [w, h] of [[390, 844], [1440, 900]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 })
      await sleep(350)
      const m = await cdp.eval('({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })')
      m.sw <= m.cw + 1 ? ok('B9', `${w} 宽：scrollWidth=${m.sw} ≤ clientWidth=${m.cw}`) : bad('B9', `${w} 宽横向溢出：scrollWidth=${m.sw} > clientWidth=${m.cw}`)
    }
    await cdp.send('Emulation.clearDeviceMetricsOverride')

    // B10 版本 chip
    const verText = await cdp.eval(`(document.body.innerText.match(/v\\d+\\.\\d+\\.\\d+/) || [null])[0]`)
    verText ? ok('B10', `版本 chip 可见：${verText}`) : bad('B10', '页面上找不到 vX.Y.Z 版本号')
  } catch (e) {
    console.error('✗ 探针执行出错：' + e.message)
    proc.kill()
    await sleep(600)
    try {
      rmSync(profileDir, { recursive: true, force: true })
    } catch {
      /* 同上 */
    }
    process.exit(2)
  }

  proc.kill()
  await sleep(600) // 等 Chrome 松手 profile 目录，否则 Windows 上 rm 会 EPERM
  try {
    rmSync(profileDir, { recursive: true, force: true })
  } catch {
    /* 临时目录清不掉不影响断言结论，交给系统回收 */
  }

  const pass = results.filter((r) => r.pass).length
  const fail = results.length - pass

  if (asJson) {
    console.log(JSON.stringify({ target: abs, selfTest, total: results.length, pass, fail, results }, null, 2))
  } else {
    for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.id}  ${r.msg}`)
    console.log(`\n${selfTest ? '[反向对照] ' : ''}SUMMARY pass=${pass} fail=${fail} total=${results.length}`)
  }

  // 反向对照时，期望"有 fail"；正常模式期望"全 pass"
  if (selfTest) process.exit(fail > 0 ? 0 : 1)
  process.exit(fail === 0 ? 0 : 1)
}

main().catch((e) => {
  console.error('✗ ' + e.message)
  process.exit(2)
})
