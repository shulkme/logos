import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { createRoot } from 'react-dom/client'
import { ScrollArea } from '@base-ui/react/scroll-area'
import {
  ChevronDownIcon,
  ExternalIcon,
  GridIcon,
  HeartIcon,
  SparklesIcon,
  CodeIcon,
  PaletteIcon,
  MessageIcon,
  MusicIcon,
  LayersIcon,
  CloudIcon,
  PlugIcon,
  BotIcon,
  BuildingIcon,
  StoreIcon,
  BarChartIcon,
  MailIcon,
  ShieldCheckIcon,
  DatabaseIcon,
  MonitorIcon,
  KeyRoundIcon,
  CreditCardIcon,
  CurrencyBitcoinIcon,
  ShoppingBagIcon,
  GlobeIcon,
  SunIcon,
  MoonIcon,
  SearchIcon,
  CloseIcon,
  ContrastIcon,
  SlidersIcon,
  CheckIcon,
  SidebarLeftIcon,
} from '@shulk/icons'
import { Inspector } from './Inspector'
import { base, load } from './export'
import { version } from '../../package.json'
import mark from '../mark.svg'
import './style.css'
export type T = (zh: string, en: string) => string
export type Product = {
  slug: string
  name: string
  category: string
  categories: string[]
  component: string
  aliases: string[]
  palette?: string[]
  darkInvert?: boolean
  mono?: string
  color: string
  status: string
  variants: Record<
    string,
    {
      source: string
      origin: string
      fromBrand?: boolean
    }
  >
  reference?: string
}
const categories: Record<string, [string, string, typeof GridIcon]> = {
  integrations: ['插件集成', 'Integrations', PlugIcon],
  providers: ['AI 供应商', 'AI providers', BotIcon],
  ai: ['人工智能', 'AI', SparklesIcon],
  oauth: ['OAuth 登录', 'OAuth sign-in', KeyRoundIcon],
  social: ['社交媒体', 'Social media', MessageIcon],
  brands: ['企业品牌', 'Companies', BuildingIcon],
  business: ['商业服务', 'Business', StoreIcon],
  payment: ['支付方式', 'Payments', CreditCardIcon],
  ecommerce: ['电商平台', 'E-commerce', ShoppingBagIcon],
  marketing: ['营销分析', 'Marketing', BarChartIcon],
  communication: ['消息与邮件', 'Messaging', MailIcon],
  office: ['办公协作', 'Productivity', LayersIcon],
  design: ['设计工具', 'Design', PaletteIcon],
  dev: ['开发工具', 'Development', CodeIcon],
  cloud: ['云服务', 'Cloud', CloudIcon],
  data: ['数据与存储', 'Data & storage', DatabaseIcon],
  security: ['身份与安全', 'Security', ShieldCheckIcon],
  ops: ['监控运维', 'DevOps', MonitorIcon],
  media: ['影音娱乐', 'Media', MusicIcon],
  platform: ['系统与平台', 'Platforms', GlobeIcon],
  crypto: ['数字货币', 'Crypto', CurrencyBitcoinIcon],
}
const categoryKeywords: Record<string, string> = {
  integrations: '插件市场 集成服务 应用集成 plugin SaaS',
  providers: 'AI供应商 模型供应商 模型服务商',
  oauth: '第三方登录 第三方账号 social login sign in',
  brands: '客户案例 合作伙伴 客户合作 partners customers',
  social: '页脚 社交通讯 footer',
  marketing: '数据分析 analytics',
  communication: '通讯 email',
  ops: 'monitoring',
}
function searchText(item: Product) {
  return [
    item.name,
    item.slug,
    item.component,
    ...item.aliases,
    ...item.categories.flatMap((key) => [
      key,
      ...categories[key].slice(0, 2),
      categoryKeywords[key],
    ]),
  ]
    .join(' ')
    .toLowerCase()
}
function useStored<T>(key: string, initial: T) {
  const k = 'shulk:logos:' + key
  const [value, set] = useState<T>(() => {
    try {
      return JSON.parse(localStorage.getItem(k) || 'null') ?? initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(k, JSON.stringify(value))
    } catch {}
  }, [value])
  return [value, set] as const
}
function params() {
  const p = new URLSearchParams(location.search)
  return {
    q: p.get('q') || '',
    category: p.get('category') || 'all',
    slug: p.get('logo') || '',
    mono: p.get('mono') === '1',
  }
}
function appLink(s: ReturnType<typeof params>) {
  const p = new URLSearchParams()
  if (s.slug) p.set('logo', s.slug)
  if (s.mono) p.set('mono', '1')
  if (s.category !== 'all') p.set('category', s.category)
  if (s.q) p.set('q', s.q)
  return location.pathname + (p.size ? '?' + p : '')
}

function SiteMenu({ t }: { t: T }) {
  const menu = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    function dismiss(e: Event) {
      if (menu.current && !menu.current.contains(e.target as Node))
        menu.current.open = false
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [])
  return (
    <div className="brand">
      <img src={mark} alt="" />
      <span className="brand-name">
        shulk<span>/</span>
      </span>
      <details
        className="sites"
        ref={menu}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && menu.current) {
            menu.current.open = false
            menu.current.querySelector('summary')?.focus()
          }
        }}
      >
        <summary aria-label={t('logos，切换示例站', 'logos, switch library')}>
          logos
          <ChevronDownIcon size={16} />
        </summary>
        <div className="site-links">
          <a href="https://shulkme.github.io/icons/">icons</a>
          <a href="./" aria-current="page">
            logos
          </a>
        </div>
      </details>
    </div>
  )
}
function App() {
  const [english, setEnglish] = useStored('en', false)
  const [light, setLight] = useStored('light', false)
  const [favorites, setFavorites] = useStored<string[]>('favorites', [])
  const [labels, setLabels] = useStored('labels', true)
  const [scale, setScale] = useStored('scale', 40)
  const [catalog, setCatalog] = useState<Product[]>([])
  const [status, setStatus] = useState('loading')
  const [panel, setPanel] = useState(() =>
    params().slug && matchMedia('(max-width:959px)').matches ? 'detail' : '',
  )
  const [message, setMessage] = useState('')
  const [route, setRoute] = useState(params)
  const { slug, category, q, mono } = route
  const t: T = (zh, en) => (english ? en : zh)
  const label = (key: string) => {
    const a = categories[key]
    return a ? t(a[0], a[1]) : key
  }
  const timer = useRef(0)
  const search = useRef<HTMLInputElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  const [viewport, setViewport] = useState({ width: 800, height: 700, top: 0 })
  const getCatalog = () => {
    setStatus('loading')
    load('catalog.json')
      .then((data) => {
        setCatalog(JSON.parse(data))
        setStatus('ok')
      })
      .catch(() => setStatus('error'))
  }
  useEffect(() => {
    getCatalog()
    const media = matchMedia('(max-width: 959px)')
    const close = () => setPanel('')
    const pop = () => {
      setRoute(params())
      close()
    }
    const key = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !dialog.current?.open &&
        !(e.target instanceof HTMLInputElement)
      ) {
        e.preventDefault()
        search.current?.focus()
      }
    }
    window.addEventListener('popstate', pop)
    window.addEventListener('keydown', key)
    media.addEventListener('change', close)
    return () => {
      window.removeEventListener('popstate', pop)
      window.removeEventListener('keydown', key)
      media.removeEventListener('change', close)
    }
  }, [])
  useEffect(() => {
    document.documentElement.lang = english ? 'en' : 'zh-CN'
    document.title = 'shulk/logos · ' + t('产品图标库', 'Product logos')
  }, [english])
  useLayoutEffect(() => {
    const el = grid.current!
    const resize = new ResizeObserver(() =>
      setViewport({
        width: el.clientWidth,
        height: el.clientHeight,
        top: el.scrollTop,
      }),
    )
    resize.observe(el)
    return () => resize.disconnect()
  }, [])
  useLayoutEffect(() => {
    grid.current?.scrollTo(0, 0)
  }, [category, q, mono])
  const notify = (text: string) => {
    setMessage(text)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMessage(''), 1800)
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      notify(t('已复制', 'Copied'))
    } catch {
      window.prompt(t('请手动复制', 'Copy manually'), text)
    }
  }
  function update(change: Partial<typeof route>, push = false) {
    const next = { ...route, ...change }
    const href = appLink(next)
    if (href !== location.pathname + location.search)
      history[push ? 'pushState' : 'replaceState'](null, '', href)
    setRoute(next)
  }
  const library = useMemo(
    () => catalog.filter((i) => !mono || i.mono),
    [catalog, mono],
  )
  const groups: typeof categories = {
    all: ['全部图标', 'All logos', GridIcon],
    favorites: ['我的收藏', 'Favorites', HeartIcon],
    ...categories,
  }
  const searchIndex = useMemo(
    () => new Map(catalog.map((item) => [item.slug, searchText(item)])),
    [catalog],
  )
  const { saved, counts, list } = useMemo(() => {
    const counts: Record<string, number> = { all: library.length, favorites: 0 }
    const saved = new Set(favorites)
    for (const i of library) {
      for (const key of i.categories) counts[key] = (counts[key] || 0) + 1
      if (saved.has(i.slug)) counts.favorites++
    }
    const query = q.trim().toLowerCase()
    const terms = query.split(/\s+/)
    function match(i: Product) {
      if (!query) return true
      const fields = searchIndex.get(i.slug)!
      return terms.every((term) => fields.includes(term))
    }
    function inCategory(i: Product) {
      if (category === 'all') return true
      if (category === 'favorites') return saved.has(i.slug)
      // Links shared before payments and crypto had separate filters.
      if (category === 'finance')
        return i.category === 'payment' || i.category === 'crypto'
      return i.categories.includes(category)
    }
    const list = library.filter((i) => inCategory(i) && match(i))
    // Keep related products in A–Z order after an exact brand match.
    if (query) {
      const exact = list.findIndex(
        (i) => i.slug === query || i.name.toLowerCase() === query,
      )
      if (exact > 0) list.unshift(...list.splice(exact, 1))
    }
    return { saved, counts, list }
  }, [library, category, favorites, q, searchIndex])
  const current = list.find((i) => i.slug === slug) ?? list[0]
  useEffect(() => {
    if (panel === 'menu' || (panel === 'detail' && current))
      dialog.current?.showModal()
    else dialog.current?.close()
  }, [panel, current])
  function group(c: string) {
    const [zh, en, Icon] = groups[c]
    return (
      <button
        key={c}
        className="group"
        aria-pressed={category === c}
        onClick={() => {
          update({ category: c, slug: '', q: '' }, true)
          setPanel('')
        }}
      >
        <Icon size={17} />
        {t(zh, en)}
        <span>{counts[c] || 0}</span>
      </button>
    )
  }
  function toggle(item: Product) {
    const remove = saved.has(item.slug)
    setFavorites(
      remove
        ? favorites.filter((f) => f !== item.slug)
        : [...favorites, item.slug],
    )
    notify(
      remove
        ? t('已取消收藏', 'Removed from favorites')
        : t('已加入收藏', 'Added to favorites'),
    )
    if (remove && category === 'favorites' && list.length === 1) setPanel('')
  }
  const filters = (
    <div className="filters">
      <div className="primary">
        {group('all')}
        {group('favorites')}
      </div>
      <h3>{t('图标分类', 'Categories')}</h3>
      <ScrollArea.Root className="category-scroll">
        <ScrollArea.Viewport
          className="category-viewport"
          role="group"
          aria-label={t('图标分类', 'Categories')}
        >
          <ScrollArea.Content style={{ minWidth: 0 }}>
            {Object.keys(categories).map(group)}
          </ScrollArea.Content>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar className="category-track">
          <ScrollArea.Thumb className="category-thumb" />
        </ScrollArea.Scrollbar>
      </ScrollArea.Root>
      <div className="display">
        <h3>
          {t('显示设置', 'Display')}
          <button
            onClick={() => {
              setLabels(true)
              setScale(40)
            }}
          >
            {t('重置', 'Reset')}
          </button>
        </h3>
        <label>
          {t('图标大小', 'Logo size')}
          <code>{scale} px</code>
          <input
            aria-label={t('图标大小', 'Logo size')}
            type="range"
            min="20"
            max="64"
            step="2"
            value={scale}
            style={
              { '--percent': ((scale - 20) / 44) * 100 + '%' } as CSSProperties
            }
            onChange={(e) => setScale(+e.target.value)}
          />
        </label>
        <button
          role="switch"
          aria-checked={labels}
          onClick={() => setLabels(!labels)}
        >
          {t('显示名称', 'Show names')}
          <span />
        </button>
      </div>
    </div>
  )
  const inspector = current ? (
    <Inspector
      item={current}
      light={light}
      category={label(
        current.categories.includes(category) ? category : current.category,
      )}
      t={t}
      mono={mono}
      favorite={saved.has(current.slug)}
      toggle={() => toggle(current)}
      copy={copy}
      shareUrl={location.origin + appLink({ ...route, slug: current.slug })}
      notify={notify}
      close={() => setPanel('')}
    />
  ) : null
  const cols = Math.max(
    1,
    Math.floor(viewport.width / (viewport.width < 540 ? 96 : 120)),
  )
  const row = Math.min(
    156,
    Math.max(112, Math.round((viewport.width / cols) * 0.96)),
  )
  const start = Math.max(0, Math.floor(viewport.top / row) - 2)
  const end = Math.ceil((viewport.top + viewport.height) / row) + 2
  const reset = () => update({ q: '', category: 'all', slug: '' })
  const toast = message && (
    <div role="status" className="toast">
      <CheckIcon size={16} />
      {message}
    </div>
  )
  return (
    <div className={'app ' + (light ? 'day' : '')}>
      <header>
        <SiteMenu t={t} />
        <code>v{version}</code>
        <nav>
          <a
            href="https://www.npmjs.com/package/@shulk/logos"
            target="_blank"
            rel="noreferrer"
          >
            NPM <ExternalIcon size={13} />
          </a>
          <a
            href="https://github.com/shulkme/logos"
            target="_blank"
            rel="noreferrer"
          >
            GitHub <ExternalIcon size={13} />
          </a>
          <div className="lang" role="group" aria-label={t('语言', 'Language')}>
            <button aria-pressed={english} onClick={() => setEnglish(true)}>
              EN
            </button>
            <span>/</span>
            <button aria-pressed={!english} onClick={() => setEnglish(false)}>
              中文
            </button>
          </div>
          <button
            className="icon"
            onClick={() => setLight(!light)}
            title={t('切换主题', 'Toggle theme')}
          >
            {light ? <MoonIcon size={18} /> : <SunIcon size={18} />}
          </button>
        </nav>
      </header>
      <main>
        <aside className="left">{filters}</aside>
        <section className="middle">
          <div className="bar tools">
            <button
              className="icon mobile"
              title={t('分类', 'Categories')}
              onClick={() => setPanel('menu')}
            >
              <SidebarLeftIcon size={19} />
            </button>
            <div className="search">
              <SearchIcon size={19} />
              <input
                ref={search}
                value={q}
                placeholder={t(
                  '搜索图标、品牌或关键词',
                  'Search logos, brands, keywords',
                )}
                onChange={(e) => update({ q: e.target.value, slug: '' })}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') update({ q: '' })
                }}
              />
              {q ? (
                <button
                  title={t('清空', 'Clear')}
                  onClick={() => update({ q: '' })}
                >
                  <CloseIcon size={16} />
                </button>
              ) : (
                <kbd>/</kbd>
              )}
            </div>
            <div className="variants">
              <button
                aria-pressed={!mono}
                onClick={() => update({ mono: false }, true)}
              >
                <i />
                {t('原色', 'Color')}
              </button>
              <button
                aria-pressed={mono}
                onClick={() => update({ mono: true }, true)}
              >
                <ContrastIcon size={15} />
                {t('单色', 'Mono')}
              </button>
            </div>
          </div>
          <div
            className="viewport"
            ref={grid}
            onScroll={(e) =>
              setViewport({ ...viewport, top: e.currentTarget.scrollTop })
            }
          >
            {list.length ? (
              <div style={{ height: Math.ceil(list.length / cols) * row }}>
                <div
                  className="tiles"
                  style={{
                    gridTemplateColumns: 'repeat(' + cols + ',minmax(0,1fr))',
                    gridAutoRows: row,
                    transform: 'translateY(' + start * row + 'px)',
                  }}
                >
                  {list.slice(start * cols, end * cols).map((item, index) => (
                    <div
                      key={item.slug}
                      className="tile"
                      data-row-end={(index + 1) % cols === 0 || undefined}
                      data-selected={item === current}
                    >
                      <button
                        className="product"
                        title={item.name}
                        aria-label={item.name}
                        aria-pressed={item === current}
                        onClick={() => {
                          update({ slug: item.slug }, true)
                          if (matchMedia('(max-width:959px)').matches)
                            setPanel('detail')
                        }}
                      >
                        <img
                          loading="lazy"
                          alt=""
                          src={base + (mono ? item.mono : item.color)}
                          style={{ width: scale, height: scale }}
                          className={
                            mono || item.darkInvert ? 'invertible' : ''
                          }
                        />
                        {labels && <span>{item.name}</span>}
                      </button>
                      <button
                        className="pin"
                        aria-pressed={saved.has(item.slug)}
                        title={t('收藏 ', 'Favorite ') + item.name}
                        onClick={() => toggle(item)}
                      >
                        <HeartIcon
                          size={14}
                          variant={saved.has(item.slug) ? 'filled' : 'outline'}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="empty">
                {status === 'loading' ? (
                  t('加载中…', 'Loading…')
                ) : status === 'error' ? (
                  <button onClick={getCatalog}>
                    {t('加载失败，重试', 'Load failed, retry')}
                  </button>
                ) : (
                  <>
                    <SearchIcon size={26} />
                    {!q && category === 'favorites'
                      ? t('还没有收藏', 'No favorites yet')
                      : t('没有匹配的图标', 'No matching logos')}
                    <button onClick={reset}>
                      {t('查看全部图标', 'Show all logos')}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </section>
        <aside className="right">{inspector}</aside>
      </main>
      <dialog
        ref={dialog}
        onCancel={() => setPanel('')}
        onClick={(e) => {
          if (e.target === dialog.current) setPanel('')
        }}
        className={panel}
      >
        {panel === 'menu' ? (
          <div className="menu-content">
            <div className="bar heading">
              <SlidersIcon size={17} />
              {t('筛选与显示', 'Display')}
              <button
                className="icon ml-auto"
                title={t('关闭', 'Close')}
                onClick={() => setPanel('')}
              >
                <CloseIcon size={20} />
              </button>
            </div>
            {filters}
          </div>
        ) : panel ? (
          inspector
        ) : null}
        {panel && toast}
      </dialog>
      {!panel && toast}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
