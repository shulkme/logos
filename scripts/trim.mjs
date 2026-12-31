import fs from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { parseSvg } from './svg.mjs'

// Use the painted pixels for masks, strokes, clipping and filters. For plain
// paths getBBox gives subpixel precision when it agrees with the raster.
async function measure(svg) {
  const root = new DOMParser().parseFromString(
    svg,
    'image/svg+xml',
  ).documentElement
  const { x, y, width, height } = root.viewBox.baseVal
  const scale = 2048 / Math.max(width, height)
  const w = Math.max(1, Math.round(width * scale))
  const h = Math.max(1, Math.round(height * scale))
  root.setAttribute('width', w)
  root.setAttribute('height', h)
  root.setAttribute('preserveAspectRatio', 'none')
  const img = new Image()
  img.src =
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(root.outerHTML)
  await img.decode()
  const ctx = new OffscreenCanvas(w, h).getContext('2d')
  ctx.drawImage(img, 0, 0)
  const pixels = ctx.getImageData(0, 0, w, h).data
  let left = w,
    top = h,
    right = 0,
    bottom = 0
  for (let row = 0; row < h; row++) {
    for (let col = 0, i = row * w * 4 + 3; col < w; col++, i += 4) {
      if (!pixels[i]) continue
      left = Math.min(left, col)
      top = Math.min(top, row)
      right = Math.max(right, col + 1)
      bottom = Math.max(bottom, row + 1)
    }
  }
  if (!right) throw new Error('No visible artwork')
  if (Math.max(left, top, w - right, h - bottom) <= 1) return null
  const margins = [left, top, w - right, h - bottom]
  const units = [width / w, height / h, width / w, height / h]
  document.body.replaceChildren(root)
  const b = root.getBBox()
  root.remove()
  const exact = [
    b.x - x,
    b.y - y,
    x + width - b.x - b.width,
    y + height - b.y - b.height,
  ]
  const inset = margins.map((px, i) => {
    if (px <= 1) return 0
    const diff = exact[i] / units[i] - px
    return diff >= 0 &&
      diff < 1 &&
      !root.querySelector('[stroke], [filter], [mask], [clip-path]')
      ? exact[i]
      : px * units[i]
  })
  return [
    x + inset[0],
    y + inset[1],
    width - inset[0] - inset[2],
    height - inset[1] - inset[3],
  ]
}

const check = process.argv.includes('--check')
const changes = new Map()
let count = 0
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: 'chrome' },
)
try {
  const page = await browser.newPage()
  for (const slug of fs.readdirSync('assets')) {
    for (const type of ['color', 'mono']) {
      const path = 'assets/' + slug + '/' + type + '.svg'
      if (!fs.existsSync(path)) continue
      const svg = fs.readFileSync(path, 'utf8')
      const [, { viewBox }] = parseSvg(svg)
      count++
      const box = await page.evaluate(measure, svg)
      if (!box) continue
      const next = box.map((n) => Number(n.toPrecision(8))).join(' ')
      const updated = svg.replace(
        /(<svg\b[^>]*?\bviewBox=)["'][^"']*["']/,
        '$1"' + next + '"',
      )
      assert.equal(parseSvg(updated)[1].viewBox, next, path)
      console.log(path, viewBox, '->', next)
      changes.set(path, updated)
    }
  }
} finally {
  await browser.close()
}
console.log(
  count + ' SVGs checked, ' + changes.size + ' with transparent margins',
)
if (check && changes.size) process.exitCode = 1
if (!check) for (const [path, svg] of changes) fs.writeFileSync(path, svg)
