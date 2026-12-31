import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { parseSvg } from './svg.mjs'
const read = (f) => fs.readFileSync(f, 'utf8')
const components = new Set(),
  products = []
const files = new Map()
const add = (name, content) => files.set(name, content + '\n')
const generated = 'site/public/generated/'
const exports = [],
  types = [],
  sources = [
    '# Logo sources',
    '',
    'See NOTICE.md and AUDIT.md for attribution, source records and review status.',
    '',
  ]
for (const slug of fs.readdirSync('assets').sort()) {
  const base = 'assets/' + slug + '/'
  const meta = JSON.parse(read(base + 'meta.json'))
  if (meta.status === 'archived') continue
  const { component, name, palette, variants } = meta
  assert(
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) &&
      slug === meta.slug &&
      name &&
      meta.category,
    slug,
  )
  assert(
    /^[A-Z][A-Za-z0-9]*Logo$/.test(component) && !components.has(component),
    slug,
  )
  components.add(component)
  assert(['draft', 'reviewed'].includes(meta.status) && variants.color, slug)
  if (palette)
    assert(palette.length && palette.every((c) => /^#[a-f0-9]{6}$/.test(c)))
  const art = { palette },
    urls = {}
  sources.push('## ' + name + ' (' + meta.status + ')', '')
  for (const type of ['color', 'mono']) {
    const v = variants[type]
    if (!v) continue
    assert(
      new URL(v.source).protocol === 'https:' &&
        ['official', 'community', 'adapted'].includes(v.origin),
      slug,
    )
    if (v.aiSha256)
      assert.equal(
        createHash('sha256')
          .update(fs.readFileSync(base + 'originals/' + type + '.ai'))
          .digest('hex'),
        v.aiSha256,
      )
    if (v.originalSha256) {
      const digest = createHash('sha256')
        .update(fs.readFileSync(base + 'originals/' + type + '.svg'))
        .digest('hex')
      assert.equal(
        digest,
        v.originalSha256,
        slug + '/' + type + ' source changed',
      )
    }
    const svg = read(base + type + '.svg').trim()
    try {
      art[type] = parseSvg(svg)
    } catch (error) {
      throw Error(slug + '/' + type + ' ' + error.message)
    }
    if (type === 'mono') assert(svg.includes('currentColor'), slug)
    const hash = createHash('sha256').update(svg).digest('hex')
    urls[type] = slug + '-' + type + '.' + hash.slice(0, 12) + '.svg'
    add(generated + urls[type], svg)
    sources.push(
      '- [' + type + ' · ' + v.origin + '](' + v.source + ') · SHA256 ' + hash,
    )
    if (v.member) sources.push('  - Archive file · ' + v.member)
    if (v.originalSha256)
      sources.push('  - Source SHA256 · ' + v.originalSha256)
  }
  if (meta.reference) sources.push('- [Reference](' + meta.reference + ')')
  sources.push('')
  const publicVariants = Object.fromEntries(
    Object.entries(variants).map(
      ([type, { source, origin, originalSha256 }]) => [
        type,
        { source, origin, fromBrand: !!originalSha256 },
      ],
    ),
  )
  const { audit, additionalCategories = [], ...product } = meta
  assert(Array.isArray(additionalCategories), slug)
  const categories = [meta.category, ...additionalCategories]
  assert(
    categories.every((c) => typeof c === 'string' && c.length > 0) &&
      new Set(categories).size === categories.length,
    slug,
  )
  products.push({ ...product, categories, variants: publicVariants, ...urls })
  add(
    'dist/react/' + slug + '.js',
    "'use client'\nimport {createElement} from 'react'\nimport {Logo} from '../runtime.js'\nconst art=" +
      JSON.stringify(art) +
      '\nexport function ' +
      component +
      '(props){return createElement(Logo,{...props,art})}',
  )
  add(
    'dist/react/' + slug + '.d.ts',
    "import type {ReactElement} from 'react'\nimport type {LogoProps} from '../runtime.js'\nexport declare function " +
      component +
      '(props:LogoProps):ReactElement',
  )
  const line = 'export {' + component + "} from './react/" + slug + ".js'"
  exports.push(line)
  types.push(line)
}
assert(products.length)
products.sort(
  (a, b) =>
    a.name.localeCompare(b.name, 'en', {
      sensitivity: 'base',
      numeric: true,
    }) || a.slug.localeCompare(b.slug, 'en'),
)
add(generated + 'catalog.json', JSON.stringify(products))
add('dist/SOURCES.md', sources.join('\n'))
add(
  'dist/index.js',
  "export {LogoProvider} from './runtime.js'\n" + exports.join('\n'),
)
add(
  'dist/index.d.ts',
  "export {LogoProvider,type LogoProps,type LogoDefaults,type LogoProviderProps} from './runtime.js'\n" +
    types.join('\n'),
)
for (const f of ['runtime.js', 'runtime.d.ts'])
  add('dist/' + f, read('scripts/' + f))
if (!process.argv.includes('--check')) {
  for (const dir of ['dist/react', generated]) {
    fs.mkdirSync(dir, { recursive: true })
    for (const name of fs.readdirSync(dir)) {
      const file = dir.replace(/\/$/, '') + '/' + name
      if (!files.has(file) && /\.(svg|js|d\.ts)$/.test(name))
        fs.unlinkSync(file)
    }
  }
  for (const [file, content] of files)
    if (!fs.existsSync(file) || read(file) !== content)
      fs.writeFileSync(file, content)
}
console.log(
  products.length +
    ' logos · ' +
    products.filter((p) => p.mono).length +
    ' mono · ' +
    products.filter((p) => p.status === 'draft').length +
    ' drafts',
)
