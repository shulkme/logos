import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as logos from '../dist/index.js'
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const address = server.resolvedUrls.local[0]
let browser
try {
  browser = await chromium.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: 'chrome' },
  )
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push([r.status(), r.url()])
  })
  await page.goto(address, { waitUntil: 'networkidle' })
  const btn = (name) => page.getByRole('button', { name, exact: true })
  const title = () => page.locator('.right h2').innerText()
  async function checkInspector(selector) {
    const panel = page.locator(selector)
    const summary = panel.locator('.code summary')
    const code = panel.locator('.code pre')
    const actions = panel.locator('.actions')
    assert.equal(await code.isVisible(), false)
    const footer = await actions.boundingBox()
    assert.equal(footer.y + footer.height, page.viewportSize().height)
    await summary.click()
    await code.waitFor()
    await panel
      .locator('.tabs')
      .getByRole('button', { name: 'SVG', exact: true })
      .click()
    await panel.evaluate((el) => (el.scrollTop = 0))
    const heading = panel.locator('.heading')
    const top = await heading.boundingBox()
    const expanded = await actions.boundingBox()
    assert(expanded.y > footer.y)
    const distance = await panel.evaluate((el) => {
      el.scrollTop = el.scrollHeight
      return el.scrollTop
    })
    assert(distance > 0)
    assert.equal((await heading.boundingBox()).y, top.y - distance)
    assert.equal((await actions.boundingBox()).y, expanded.y - distance)
    assert(Math.abs(expanded.y - distance - footer.y) < 1)
    assert.equal(await panel.locator('.actions button:visible').count(), 2)
    await summary.click()
    assert.equal(await code.isVisible(), false)
    assert.match(await summary.innerText(), /SVG/)
    assert.deepEqual(await actions.boundingBox(), footer)
  }
  const products = JSON.parse(
    fs.readFileSync('preview/generated/catalog.json', 'utf8'),
  )
  assert.equal(await title(), products[0].name)
  assert((await page.locator('.tile').count()) > 10)
  const checkBox = async () =>
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
  await checkBox()

  const theme = () =>
    page
      .locator('.app')
      .evaluate((el) =>
        getComputedStyle(el).getPropertyValue('--accent').trim(),
      )
  const darkAccent = await theme()
  async function checkActiveMenu() {
    const groups = page.locator('.left .group')
    for (const index of [1, 2, 0]) {
      const group = groups.nth(index)
      await group.click()
      assert.equal(await group.getAttribute('aria-pressed'), 'true')
      const colors = await group.evaluate(async (el) => {
        await Promise.all(
          el.getAnimations().map((animation) => animation.finished),
        )
        const accent = getComputedStyle(
          document.querySelector('.brand-name span'),
        ).color
        const icon = getComputedStyle(el.querySelector('svg'))
        const light = el.closest('.day')
        const text = light ? 'rgb(0, 0, 0)' : accent
        const count = getComputedStyle(el.querySelector('span'))
        return [
          getComputedStyle(el).color === text,
          count.color === text,
          !light || getComputedStyle(el).fontWeight === '400',
          !light || count.fontWeight === '400',
          icon.color === text,
          icon.opacity,
        ]
      })
      assert.deepEqual(colors, [true, true, true, true, true, '1'])
    }
  }
  await checkActiveMenu()
  for (const [key, label, query, expected] of [
    ['integrations', '插件集成', '谷歌表格', 'Google Sheets'],
    ['providers', 'AI 供应商', 'Anthropic', 'Anthropic'],
    ['brands', '企业品牌', '英伟达', 'NVIDIA'],
    ['business', '商业服务', 'Salesforce', 'Salesforce'],
    ['marketing', '营销分析', 'PostHog', 'PostHog'],
    ['communication', '消息与邮件', 'Resend', 'Resend'],
    ['security', '身份与安全', 'Auth0', 'Auth0'],
    ['data', '数据与存储', 'PostgreSQL', 'PostgreSQL'],
    ['ops', '监控运维', 'Sentry', 'Sentry'],
    ['oauth', 'OAuth 登录', 'GitHub', 'GitHub'],
    ['social', '社交媒体', '小红书', 'Xiaohongshu'],
    ['ai', '人工智能', '豆包', 'Doubao'],
    ['payment', '支付方式', '微信支付', 'WeChat Pay'],
    ['crypto', '数字货币', 'ETH', 'Ethereum'],
    ['ecommerce', '电商平台', '淘宝', 'Taobao'],
  ]) {
    const group = page.locator('.left .group').filter({ hasText: label })
    const count = products.filter((i) => i.categories.includes(key)).length
    assert.equal(await group.locator('span').innerText(), String(count))
    await group.click()
    assert.equal(new URL(page.url()).searchParams.get('category'), key)
    if (key === 'oauth') {
      for (const name of ['Google', 'Apple', 'GitHub', 'WeChat', 'QQ'])
        assert.equal(await btn(name).count(), 1, name)
      for (const name of ['Auth0', 'Clerk', 'FusionAuth', 'Okta'])
        assert.equal(await btn(name).count(), 0, name)
    }
    await page.locator('.search input').fill(query)
    assert.equal(await title(), expected)
    assert.equal(await page.locator('.identity span').innerText(), label)
  }
  await page.locator('.left .group').first().click()
  await page.locator('.search input').fill('OAuth GitHub')
  assert.equal(await title(), 'GitHub')
  await page.locator('.search input').fill('第三方登录 谷歌')
  assert.equal(await title(), 'Google')
  await page.locator('.search input').fill('插件市场 Slack')
  assert.equal(await title(), 'Slack')
  for (const [query, product] of [
    ['Google Analytics 4', 'Google Analytics'],
    ['Meta Pixel', 'Meta'],
    ['WhatsApp Business', 'WhatsApp'],
    ['D&B 邓白氏', 'Dun & Bradstreet'],
    ['Weidian', '微店'],
  ]) {
    await page.locator('.search input').fill('插件市场 ' + query)
    assert.equal(await title(), product)
  }
  await page.locator('.search input').fill('AI供应商 OpenRouter')
  assert.equal(await title(), 'OpenRouter')
  await page.locator('.search input').fill('OpenAI')
  assert.equal(await title(), 'OpenAI')
  assert.equal(await btn('ChatGPT').count(), 1)
  await page.locator('.search input').fill('X')
  assert.equal(await title(), 'X')
  await btn('清空').click()
  async function checkCategoryScroll(panel) {
    const viewport = panel.locator('.category-viewport')
    const thumb = panel.locator('.category-thumb')
    await thumb.waitFor()
    const top = await panel.locator('.primary').boundingBox()
    const settings = await panel.locator('.display').boundingBox()
    const before = await thumb.boundingBox()
    assert.equal(before.width, 6)
    assert.equal(
      await viewport.evaluate((el) => getComputedStyle(el).scrollbarWidth),
      'none',
    )
    await viewport.hover()
    await page.mouse.wheel(0, await viewport.evaluate((el) => el.scrollHeight))
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll('.category-viewport')).some(
        (el) =>
          el.clientHeight &&
          el.scrollTop > 0 &&
          el.scrollTop + el.clientHeight >= el.scrollHeight - 1,
      ),
    )
    assert((await thumb.boundingBox()).y > before.y)
    assert.deepEqual(await panel.locator('.primary').boundingBox(), top)
    assert.deepEqual(await panel.locator('.display').boundingBox(), settings)
    assert.equal(await panel.evaluate((el) => el.scrollTop), 0)
    await viewport.evaluate((el) => (el.scrollTop = 0))
  }
  await page.setViewportSize({ width: 1440, height: 1400 })
  await page.locator('.left .category-track').waitFor({ state: 'detached' })
  await page.setViewportSize({ width: 1200, height: 560 })
  await checkCategoryScroll(page.locator('.left'))
  await page.setViewportSize({ width: 1440, height: 900 })
  await btn('切换主题').click()
  assert.equal(await theme(), darkAccent)
  await checkActiveMenu()
  for (const selector of [
    '.app',
    'header',
    'aside.left',
    'aside.right',
    '.tools',
  ]) {
    assert.equal(
      await page
        .locator(selector)
        .evaluate((el) => getComputedStyle(el).backgroundColor),
      'rgb(255, 255, 255)',
    )
  }
  await btn('切换主题').click()
  assert.equal(
    await page.locator('.sort,.pixels,input[type=number]').count(),
    0,
  )
  assert.deepEqual(
    await page.locator('.right .sizes button').allTextContents(),
    ['32', '64', '128', '256', '512', '1024'],
  )
  const checkMenu = async () => {
    const rightGap = await page.locator('header').evaluate((header) => {
      const nav = header.querySelector('nav')
      return (
        header.getBoundingClientRect().right -
        nav.getBoundingClientRect().right -
        parseFloat(getComputedStyle(header).paddingRight)
      )
    })
    assert(Math.abs(rightGap) < 1, 'Header navigation should align right')
    assert.deepEqual(
      await page
        .locator('header nav > *:visible')
        .evaluateAll((items) =>
          items.map(
            (el) =>
              el.title ||
              el.getAttribute('aria-label') ||
              el.textContent.trim(),
          ),
        ),
      ['NPM', 'GitHub', '语言', '切换主题'],
    )
    assert.deepEqual(
      await page
        .locator('header nav a')
        .evaluateAll((links) => links.map((link) => link.href)),
      [
        'https://www.npmjs.com/package/@shulk/logos',
        'https://github.com/shulkme/logos',
      ],
    )
    const selector = page.locator('.sites summary')
    assert.equal(await selector.innerText(), 'logos')
    assert.equal(
      await selector.evaluate((el) => getComputedStyle(el).borderTopWidth),
      '1px',
    )
    await selector.click()
    const links = page.locator('.site-links a')
    await links.first().waitFor()
    const menu = await page.locator('.site-links').boundingBox()
    const trigger = await selector.boundingBox()
    assert.equal(menu.x, trigger.x)
    assert.equal(menu.width, trigger.width)
    assert.deepEqual(await links.allInnerTexts(), ['icons', 'logos'])
    assert.deepEqual(
      await links.evaluateAll((links) => links.map((l) => l.href)),
      ['https://shulkme.github.io/icons/', address],
    )
    await page.keyboard.press('Escape')
    assert.equal(await links.first().isVisible(), false)
  }
  await checkMenu()
  await btn('深色背景').click()
  assert.equal(await page.locator('.right .stage > .checker').count(), 0)
  await btn('透明背景').click()
  const checkGrid = async (view, ratio, light = false) => {
    const canvas = view.locator('.right .stage > canvas')
    await canvas.waitFor()
    await view.waitForFunction(
      () =>
        document.querySelector('.right .stage > canvas')?.width > 0 &&
        document
          .querySelector('.right .stage > canvas')
          .getContext('2d')
          .getImageData(0, 0, 1, 1).data[3] === 255,
    )
    const stats = await canvas.evaluate((el) => {
      const ctx = el.getContext('2d')
      const scan = ctx.getImageData(0, 0, el.width, 1).data
      const values = Array.from(scan).filter((_, i) => i % 4 === 0)
      return [
        Array.from(new Set(values)),
        values.findIndex((value) => value !== values[0]),
        Math.abs(
          el.getBoundingClientRect().width * devicePixelRatio - el.width,
        ),
      ]
    })
    assert.deepEqual(stats[0], light ? [216, 255] : [53, 34])
    assert.equal(stats[1], Math.round(ratio * 10))
    assert(stats[2] <= 1)
  }
  await checkGrid(page, 1)
  for (const ratio of [1.25, 1.5, 2]) {
    const v = await browser.newPage({
      viewport: { width: 1199, height: 780 },
      deviceScaleFactor: ratio,
    })
    await v.goto(address, { waitUntil: 'networkidle' })
    await checkGrid(v, ratio)
    await v.getByRole('button', { name: '切换主题' }).click()
    await checkGrid(v, ratio, true)
    await v.close()
  }
  await page.locator('.search input').fill('深度求索')
  assert.equal(await title(), 'DeepSeek')
  const nameButton = btn('复制名称 DeepSeek')
  assert.equal(await nameButton.locator('svg').count(), 0)
  const decoration = () =>
    nameButton.evaluate((el) => getComputedStyle(el).textDecorationLine)
  assert.equal(await decoration(), 'none')
  await nameButton.hover()
  assert.equal(await decoration(), 'underline')
  await nameButton.click()
  await page.locator('.toast').filter({ hasText: '已复制' }).waitFor()
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    'DeepSeek',
  )
  await btn('清空').click()
  await page.locator('.search input').fill('Figma')
  await btn('Figma').click()
  await btn('收藏').click()
  await page.reload({ waitUntil: 'networkidle' })
  assert.equal(await btn('收藏').getAttribute('aria-pressed'), 'true')
  const checkSelectedLogo = async () => {
    const accent = await page
      .locator('.brand-name span')
      .evaluate((el) => getComputedStyle(el).color)
    const colors = await page
      .locator(
        '.tile[data-selected="true"] .product span, .pin[aria-pressed="true"] svg, .right .heading [aria-pressed="true"] svg',
      )
      .evaluateAll(async (els) => {
        await Promise.all(
          els.flatMap((el) =>
            el
              .closest('button')
              .getAnimations()
              .map((animation) => animation.finished),
          ),
        )
        return els.map((el) => getComputedStyle(el).color)
      })
    assert.deepEqual(colors, [accent, accent, accent])
  }
  await checkSelectedLogo()
  await btn('切换主题').click()
  await checkSelectedLogo()
  await btn('切换主题').click()
  await btn('单色').click()
  const checkPreviewColor = async (hex) => {
    await page.waitForFunction((color) => {
      const img = document.querySelector('.right img.large')
      return img && decodeURIComponent(img.src).includes(color)
    }, hex)
    assert.equal(await page.locator('.colors input').inputValue(), hex)
  }
  await checkPreviewColor('#ffffff')
  await btn('切换主题').click()
  await checkGrid(page, 1, true)
  await checkPreviewColor('#000000')
  await btn('切换主题').click()
  await checkGrid(page, 1)
  await checkPreviewColor('#ffffff')
  await btn('深色背景').click()
  await checkPreviewColor('#ffffff')
  await btn('切换主题').click()
  await checkPreviewColor('#ffffff')
  await btn('浅色背景').click()
  await checkPreviewColor('#000000')
  await btn('切换主题').click()
  await checkPreviewColor('#000000')
  await btn('深色背景').click()
  await checkPreviewColor('#ffffff')
  await btn('透明背景').click()
  await checkPreviewColor('#ffffff')
  assert.equal(
    await page
      .locator('.palette [title="#000000"], .palette [title="#ffffff"]')
      .count(),
    0,
  )
  assert(
    await page.locator('.palette button').evaluateAll((buttons) =>
      buttons.every((button) => {
        const style = getComputedStyle(button)
        return button.getAttribute('aria-pressed') === 'true'
          ? style.outlineStyle === 'solid'
          : style.borderWidth === '0px' && style.outlineStyle === 'none'
      }),
    ),
  )
  assert.equal(await page.locator('.colors code').innerText(), 'currentColor')
  assert.equal(
    await page.locator('.palette .inherit-color').getAttribute('aria-pressed'),
    'true',
  )
  assert(
    await page
      .locator('.right .row, .right .code summary')
      .evaluateAll(
        (els) =>
          els.length === 3 &&
          new Set(els.map((el) => getComputedStyle(el).font)).size === 1,
      ),
  )
  assert(
    await page.locator('.palette label').evaluate((el) => {
      const style = getComputedStyle(el)
      const plus = getComputedStyle(el.querySelector('svg'))
      return (
        plus.strokeWidth === style.borderTopWidth &&
        plus.stroke === style.borderTopColor
      )
    }),
  )
  assert(
    await page.locator('.variants i, .right .swatches button').evaluateAll(
      (els) =>
        els.length === 4 &&
        els.every((el) => {
          const style = getComputedStyle(el)
          return style.width === style.height && style.borderRadius === '50%'
        }),
    ),
  )
  assert.equal(await page.locator('.variants svg').count(), 1)
  assert(
    await page
      .locator(
        '.palette button, .variants button, .sizes button, [role="switch"] span',
      )
      .evaluateAll(
        (els) =>
          els.length > 0 &&
          els.every((el) => getComputedStyle(el).borderRadius === '0px'),
      ),
  )
  assert(
    await page
      .locator('.product img, .large')
      .evaluateAll((els) =>
        els.every((el) => getComputedStyle(el).transform === 'none'),
      ),
  )
  await page.locator('.colors input').fill('#2468ac')
  await btn('深色背景').click()
  await checkPreviewColor('#2468ac')
  await btn('浅色背景').click()
  await checkPreviewColor('#2468ac')
  await btn('透明背景').click()
  await btn('切换主题').click()
  await checkPreviewColor('#2468ac')
  await btn('切换主题').click()
  await checkPreviewColor('#2468ac')
  await btn('128').click()
  await checkInspector('.right')
  await page.locator('.right .code summary').click()
  await page
    .locator('.right .tabs')
    .getByRole('button', { name: 'React', exact: true })
    .click()
  await btn('复制').click()
  const copied = (
    await page.evaluate(() => navigator.clipboard.readText())
  ).replaceAll('\r\n', '\n')
  assert.equal(copied, await page.locator('.right .react-code').textContent())
  assert.match(copied, /FigmaLogo\s+size=\{32\}\s+mono\s+color="#2468ac"/)
  assert.match(copied, /from '@shulk\/logos'/)
  assert(
    await page
      .locator('.right .react-code')
      .evaluate((el) => el.scrollWidth === el.clientWidth),
  )
  for (const format of ['SVG', 'PNG']) {
    const pending = page.waitForEvent('download')
    await btn('下载 ' + format).click()
    const download = await pending
    const bytes = fs.readFileSync(await download.path())
    if (format === 'SVG') {
      assert.equal(download.suggestedFilename(), 'figma-mono.svg')
      assert.match(bytes.toString(), /fill="#2468ac"/)
      assert.match(bytes.toString(), /width="128" height="128"/)
    } else {
      assert.equal(download.suggestedFilename(), 'figma-mono-128.png')
      assert.equal(bytes.readUInt32BE(16), 128)
      assert.equal(bytes.readUInt32BE(20), 128)
      const result = await page.evaluate(async (data) => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + data
        await img.decode()
        const ctx = document.createElement('canvas').getContext('2d')
        ctx.drawImage(img, 0, 0)
        const pixels = ctx.getImageData(0, 0, 128, 128).data
        return [
          pixels[3],
          pixels.subarray(0, 128 * 4).some((v, i) => i % 4 === 3 && v > 0),
          pixels.subarray(-128 * 4).some((v, i) => i % 4 === 3 && v > 0),
          pixels.some(
            (v, i) =>
              i % 4 === 0 &&
              v === 36 &&
              pixels[i + 1] === 104 &&
              pixels[i + 2] === 172 &&
              pixels[i + 3] === 255,
          ),
        ]
      }, bytes.toString('base64'))
      assert.deepEqual(result, [0, true, true, true])
    }
  }
  await btn('原色').click()
  await page.setViewportSize({ width: 375, height: 812 })
  await checkBox()
  await checkMenu()
  await page.locator('.search input').fill('github')
  await btn('GitHub').click()
  await page.locator('dialog h2').waitFor()
  assert.equal(await page.locator('dialog h2').innerText(), 'GitHub')
  await btn('复制名称 GitHub').click()
  await page.locator('dialog .toast').filter({ hasText: '已复制' }).waitFor()
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    'GitHub',
  )
  await page.setViewportSize({ width: 375, height: 600 })
  await checkInspector('dialog')
  await page.setViewportSize({ width: 375, height: 812 })
  await btn('关闭').click()
  await btn('分类').click()
  await page.setViewportSize({ width: 375, height: 560 })
  await checkCategoryScroll(page.locator('dialog.menu'))
  await page.setViewportSize({ width: 375, height: 812 })
  await page.locator('dialog .group').filter({ hasText: '人工智能' }).click()
  const ai = products.filter((i) => i.categories.includes('ai'))
  const tiles = page.locator('.product')
  assert.equal(await tiles.first().getAttribute('title'), ai[0].name)
  assert((await tiles.count()) < ai.length)
  await page
    .locator('.viewport')
    .evaluate((el) => (el.scrollTop = el.scrollHeight))
  await btn(ai.at(-1).name).waitFor()
  assert.equal(await tiles.last().getAttribute('title'), ai.at(-1).name)
  await btn('EN').click()
  await btn('Toggle theme').click()
  await checkBox()
  assert.deepEqual(
    products.map((x) => x.name),
    products
      .map((x) => x.name)
      .sort((a, b) =>
        a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' }),
      ),
  )
  for (const item of products)
    for (const mono of [false, true]) {
      const file = (mono && item.mono) || item.color
      const ink = item.palette?.[0] || '#334455'
      const raw = fs
        .readFileSync('preview/generated/' + file, 'utf8')
        .replaceAll('currentColor', ink)
        .replace('<svg ', '<svg width="96" height="96" ')
      const markup = renderToStaticMarkup(
        h(logos[item.component], { size: 96, mono, color: ink }),
      )
      const result = await page.evaluate(
        async ([raw, markup]) => {
          const pixels = async (svg) => {
            const img = new Image()
            img.src =
              'data:image/svg+xml;charset=utf8,' + encodeURIComponent(svg)
            await img.decode()
            const ctx = document.createElement('canvas').getContext('2d')
            ctx.drawImage(img, 0, 0)
            return ctx.getImageData(0, 0, 96, 96).data
          }
          const a = await pixels(raw),
            b = await pixels(markup)
          let left = 96,
            top = 96,
            right = -1,
            bottom = -1
          for (let i = 3; i < a.length; i += 4) {
            if (!a[i]) continue
            const x = (i >> 2) % 96,
              y = Math.floor(i / 384)
            left = Math.min(left, x)
            right = Math.max(right, x)
            top = Math.min(top, y)
            bottom = Math.max(bottom, y)
          }
          const margins = [left, top, 95 - right, 95 - bottom]
          const gap = Math.min(left + margins[2], top + margins[3])
          let tight = gap === 0
          // A sharp tip may not paint the outermost pixel at 96 px.
          // In that case require the vector bounds to fill the viewBox.
          if (gap > 0 && gap <= 2) {
            const root = new DOMParser().parseFromString(
              raw,
              'image/svg+xml',
            ).documentElement
            document.body.append(root)
            const box = root.viewBox.baseVal
            const bounds = root.getBBox()
            root.remove()
            tight = ['x', 'y', 'width', 'height'].every(
              (key) =>
                Math.abs(box[key] - bounds[key]) <
                0.00001 * Math.max(box.width, box.height),
            )
          }
          return [
            margins,
            a.filter((v, i) => Math.abs(v - b[i]) > 1).length,
            tight,
          ]
        },
        [raw, markup],
      )
      const [[left, top, right, bottom], mismatch, tight] = result
      assert.equal(mismatch, 0, file + ' raster mismatch')
      assert(
        tight && Math.abs(left - right) <= 1 && Math.abs(top - bottom) <= 1,
        file + ' unexpected margins ' + result[0],
      )
    }
  assert.deepEqual(errors, [])
  console.log(
    'Desktop, mobile, copy, search, favorites, SVG, transparent PNG and ' +
      products.length * 2 +
      ' SVG/SSR render comparisons passed',
  )
} finally {
  await browser?.close()
  await server.close()
}
