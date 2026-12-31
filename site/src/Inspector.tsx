import { useEffect, useState, useLayoutEffect, useRef } from 'react'
import {
  ArrowUpRightIcon,
  ChevronDownIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  HeartIcon,
  LinkIcon,
  PlusIcon,
} from '@shulk/icons'
import { load, download, svgMarkup } from './export'
import type { Product, T } from './main'

const palette = [
  'currentColor',
  '#b3e34b',
  '#ff9851',
  '#ff6378',
  '#b697ff',
  '#629aff',
  '#40d7b1',
]

function Checker({ light, cell = 10 }: { light: boolean; cell?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    // Keep the tile edges on physical pixels, even at fractional zoom.
    function draw(entry?: ResizeObserverEntry) {
      const box = entry?.devicePixelContentBoxSize?.[0]
      const rect = entry?.contentRect ?? canvas.getBoundingClientRect()
      function pixels(css: number, physical?: number) {
        const expected = css * devicePixelRatio
        return physical && Math.abs(physical - expected) <= 1
          ? physical
          : Math.round(expected)
      }
      canvas.width = pixels(rect.width, box?.inlineSize)
      canvas.height = pixels(rect.height, box?.blockSize)
      const step = Math.max(1, Math.round(cell * devicePixelRatio))
      ctx.fillStyle = light ? '#ffffff' : '#222222'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = cell === 10 ? (light ? '#d8d8d8' : '#353535') : '#858585'
      for (let y = 0; y < canvas.height; y += step) {
        for (let x = ((y / step) % 2) * step; x < canvas.width; x += 2 * step)
          ctx.fillRect(x, y, step, step)
      }
    }
    const observer = new ResizeObserver(([entry]) => draw(entry))
    observer.observe(canvas, {
      box:
        'devicePixelContentBoxSize' in ResizeObserverEntry.prototype
          ? 'device-pixel-content-box'
          : 'content-box',
    })
    let density: MediaQueryList
    function watchDensity() {
      draw()
      density = matchMedia('(resolution: ' + devicePixelRatio + 'dppx)')
      density.addEventListener('change', watchDensity, { once: true })
    }
    watchDensity()
    return () => {
      observer.disconnect()
      density.removeEventListener('change', watchDensity)
    }
  }, [cell, light])
  return <canvas className="checker" ref={ref} aria-hidden="true" />
}
type Props = {
  item: Product
  light: boolean
  shareUrl: string
  t: T
  mono: boolean
  favorite: boolean
  toggle: () => void
  copy: (s: string) => void
  notify: (s: string) => void
  close: () => void
  category: string
}
export function Inspector({
  item,
  light,
  shareUrl,
  t,
  mono,
  favorite,
  toggle,
  copy,
  notify,
  close,
  category,
}: Props) {
  const file = (mono && item.mono) || item.color
  const [asset, setAsset] = useState({ file: '', raw: '' })
  const [retry, setRetry] = useState(0)
  const [px, setSize] = useState(256)
  const [background, setBackground] = useState('grid')
  const [color, setColor] = useState('currentColor')
  const [tab, setTab] = useState('React')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  // Limited palettes use the brand's dark and light equivalents.
  const darkInk = item.palette?.[0] ?? '#000000'
  const lightInk =
    !item.palette || item.palette.includes('#ffffff') ? '#ffffff' : darkInk
  const darkPreview = background === 'dark' || (background === 'grid' && !light)
  const autoInk = darkPreview ? lightInk : darkInk
  const swatches = item.palette
    ? [
        'currentColor',
        ...item.palette.filter((c) => c !== darkInk && c !== lightInk),
      ]
    : palette
  const selected =
    item.palette && !swatches.includes(color) ? 'currentColor' : color
  const previewInk = selected === 'currentColor' ? autoInk : selected
  const ink = item.palette ? previewInk : selected
  useEffect(() => {
    let active = true
    setError(false)
    load(file)
      .then((raw) => {
        if (active) setAsset({ file, raw })
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => {
      active = false
    }
  }, [file, retry])
  const ready = asset.file === file
  const svg = ready ? svgMarkup(asset.raw, px, ink) : ''
  const name = item.component
  const code = useRef<HTMLPreElement>(null)
  const [columns, setColumns] = useState(0)
  useLayoutEffect(() => {
    const pre = code.current!
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.font = getComputedStyle(pre).font
    const charWidth = ctx.measureText('0').width
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0)
        setColumns(Math.floor(entry.contentRect.width / charWidth))
    })
    observer.observe(pre)
    return () => observer.disconnect()
  }, [])
  const props = ['size={32}']
  if (mono) props.push('mono', 'color="' + ink + '"')
  const wrapImport =
    ('import { ' + name + " } from '@shulk/logos'").length > columns
  const wrapTag = ('<' + name + ' ' + props.join(' ') + ' />').length > columns
  const source = item.variants[mono ? 'mono' : 'color']
  async function save(png: boolean) {
    setBusy(true)
    try {
      const output = png ? svgMarkup(asset.raw, px, previewInk) : svg
      await download(output, item.slug + (mono ? '-mono' : ''), png, px)
    } catch {
      notify(t('导出失败，请重试', 'Export failed. Try again'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="inspector">
      <div className="bar heading">
        <span>{t('图标详情', 'Logo details')}</span>
        <button
          className="icon ml-auto"
          title={t('复制链接', 'Copy link')}
          onClick={() => copy(shareUrl)}
        >
          <LinkIcon size={17} />
        </button>
        <button
          className="icon"
          title={t('收藏', 'Favorite')}
          aria-pressed={favorite}
          onClick={toggle}
        >
          <HeartIcon variant={favorite ? 'filled' : 'outline'} size={19} />
        </button>
        <button
          className="icon mobile"
          title={t('关闭', 'Close')}
          onClick={close}
        >
          <CloseIcon size={20} />
        </button>
      </div>
      <div className="inspector-body">
        <div className="detail">
          <div className={'stage ' + background}>
            {background === 'grid' && <Checker light={light} />}
            {ready && (
              <img
                className={
                  !mono && item.darkInvert && darkPreview
                    ? 'large on-dark'
                    : 'large'
                }
                alt={item.name}
                src={
                  'data:image/svg+xml;charset=utf-8,' +
                  encodeURIComponent(svgMarkup(asset.raw, 256, previewInk))
                }
              />
            )}
            <div className="swatches">
              {['grid', 'light', 'dark'].map((bg, i) => (
                <button
                  key={bg}
                  className={bg}
                  onClick={() => setBackground(bg)}
                  aria-pressed={background === bg}
                  title={
                    [
                      t('透明背景', 'Transparent'),
                      t('浅色背景', 'Light'),
                      t('深色背景', 'Dark'),
                    ][i]
                  }
                >
                  {bg === 'grid' && <Checker light={light} cell={4} />}
                </button>
              ))}
            </div>
          </div>
          <div className="identity">
            <h2>
              <button
                type="button"
                title={t('复制名称', 'Copy name')}
                aria-label={t('复制名称 ', 'Copy name ') + item.name}
                onClick={() => copy(item.name)}
              >
                {item.name}
              </button>
            </h2>
            <span>{category}</span>
          </div>
          <div className="source">
            <a href={source.source} target="_blank" rel="noreferrer">
              {source.origin === 'adapted'
                ? source.fromBrand
                  ? t('官方稿适配', 'Adapted from brand')
                  : t('社区稿适配', 'Community adaptation')
                : source.origin === 'official'
                  ? t('官方素材', 'Official asset')
                  : t('社区素材', 'Community asset')}
              <ArrowUpRightIcon size={13} />
            </a>
            {item.reference && (
              <a href={item.reference} target="_blank" rel="noreferrer">
                {t('品牌参考', 'Reference')}
                <ArrowUpRightIcon size={13} />
              </a>
            )}
          </div>
        </div>
        <div className="detail">
          {mono && (
            <div className="colors">
              <div className="row">
                {t('颜色', 'Color')}
                <code>{selected}</code>
              </div>
              <div
                className="palette"
                role="group"
                aria-label={t('颜色', 'Color')}
              >
                {swatches.map((c) => (
                  <button
                    key={c}
                    title={c}
                    aria-pressed={c === selected}
                    className={
                      c === 'currentColor' ? 'inherit-color' : undefined
                    }
                    style={{ background: c === 'currentColor' ? autoInk : c }}
                    onClick={() => setColor(c)}
                  />
                ))}
                {!item.palette && (
                  <label
                    aria-label={t('自定义颜色', 'Custom color')}
                    data-selected={!palette.includes(ink)}
                    style={{
                      background: palette.includes(ink) ? undefined : ink,
                    }}
                  >
                    {palette.includes(ink) && (
                      <PlusIcon
                        size={15}
                        strokeMode="absolute"
                        strokeWidth={1}
                      />
                    )}
                    <input
                      type="color"
                      aria-label={t('自定义颜色', 'Custom color')}
                      value={previewInk}
                      onChange={(e) => setColor(e.target.value)}
                    />
                  </label>
                )}
              </div>
            </div>
          )}
          <div className="row">
            <span>{t('导出尺寸', 'Export size')} (px)</span>
          </div>
          <div
            className="sizes"
            role="group"
            aria-label={t('导出尺寸', 'Export size')}
          >
            {[32, 64, 128, 256, 512, 1024].map((n) => (
              <button
                key={n}
                onClick={() => setSize(n)}
                aria-pressed={px === n}
              >
                {n}
              </button>
            ))}
          </div>

          {error && (
            <button onClick={() => setRetry(retry + 1)}>
              {t('加载失败，重试', 'Load failed, retry')}
            </button>
          )}
        </div>
        <details className="code">
          <summary>
            {t('查看代码', 'View code')}
            <small>{tab}</small>
            <ChevronDownIcon size={15} />
          </summary>
          <div className="tabs">
            {['React', 'SVG'].map((v) => (
              <button
                key={v}
                aria-pressed={tab === v}
                onClick={() => setTab(v)}
              >
                {v}
              </button>
            ))}
            <button
              className="ml-auto"
              title={t('复制代码', 'Copy code')}
              disabled={tab === 'SVG' && !ready}
              onClick={() => copy(code.current!.textContent!)}
            >
              <CopyIcon size={15} />
              {t('复制', 'Copy')}
            </button>
          </div>
          <pre
            ref={code}
            className={tab === 'React' ? 'react-code' : undefined}
          >
            {tab === 'React' ? (
              <>
                <b>import</b>
                {wrapImport ? ' {\n  ' : ' { '}
                <i>{name}</i>
                {wrapImport ? '\n} ' : ' } '}
                <b>from</b> <em>'@shulk/logos'</em>
                {'\n\n<'}
                <i>{name}</i>
                {wrapTag
                  ? '\n  ' + props.join('\n  ') + '\n/>'
                  : ' ' + props.join(' ') + ' />'}
              </>
            ) : (
              svg
            )}
          </pre>
        </details>
        {item.status === 'reviewed' && (
          <p className="brand-notice">
            {t('请遵守品牌使用条款', 'Respect the brand guidelines')}
          </p>
        )}
      </div>
      <div className="actions">
        {['SVG', 'PNG'].map((type) => (
          <button
            disabled={!ready || busy}
            key={type}
            onClick={() => save(type === 'PNG')}
          >
            <DownloadIcon size={16} />
            {t('下载 ', 'Download ')}
            {type}
          </button>
        ))}
      </div>
    </section>
  )
}
