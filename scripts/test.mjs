import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { build } from 'esbuild'
import { parseSvg } from './svg.mjs'
import { Logo } from '../dist/runtime.js'
const data = JSON.parse(
  fs.readFileSync('site/public/generated/catalog.json', 'utf8'),
)
fs.mkdirSync('.tmp', { recursive: true })
const dir = fs.mkdtempSync(resolve('.tmp', 'consumer-'))
after(() => fs.rmSync(dir, { recursive: true, force: true }))
fs.writeFileSync(
  resolve(dir, 'package.json'),
  '{"name":"consumer","type":"module","private":true}',
)
execFileSync(
  process.execPath,
  [
    process.env.npm_execpath,
    'install',
    '--offline',
    '--ignore-scripts',
    '--legacy-peer-deps',
    '--no-audit',
    '--no-fund',
    resolve('dist/shulk-logos.tgz'),
  ],
  { cwd: dir },
)
fs.writeFileSync(resolve(dir, 'consumer.mjs'), "export * from '@shulk/logos'")
const lib = await import(pathToFileURL(resolve(dir, 'consumer.mjs')))
test('type declarations and direct subpath in an installed consumer', () => {
  const sample = resolve(dir, 'consumer.tsx')
  fs.writeFileSync(
    sample,
    [
      "import {FigmaLogo,LogoProvider,type LogoProps} from '@shulk/logos'",
      "import {GitHubLogo} from '@shulk/logos/github'",
      "const props:LogoProps={mono:false,size:'1em'}",
      'export const tree=<LogoProvider mono><FigmaLogo {...props}/><GitHubLogo mono={false}/></LogoProvider>',
      '// @ts-expect-error mono must be a boolean',
      "const invalid=<FigmaLogo mono='yes'/>",
    ].join('\n'),
  )
  execFileSync(process.execPath, [
    createRequire(import.meta.url).resolve('typescript/bin/tsc'),
    '--noEmit',
    '--strict',
    '--skipLibCheck',
    '--jsx',
    'react-jsx',
    '--module',
    'nodenext',
    '--target',
    'es2022',
    sample,
  ])
})
test('tree shaking keeps exactly the requested products', async () => {
  for (const names of [[], ['FigmaLogo'], ['FigmaLogo', 'GitHubLogo']]) {
    const result = await build({
      stdin: {
        contents:
          "import {FigmaLogo,GitHubLogo,VueLogo} from '@shulk/logos';export default [" +
          names.join(',') +
          ']',
        resolveDir: dir,
      },
      write: false,
      bundle: true,
      format: 'esm',
      minify: true,
      external: ['react'],
      metafile: true,
    })
    const output = Object.values(result.metafile.outputs)[0]
    const kept = Object.entries(output.inputs)
      .filter(
        ([path, rec]) =>
          rec.bytesInOutput &&
          path.replaceAll('\\', '/').includes('dist/react/'),
      )
      .map(([path]) => path.split(/[\\/]/).pop())
      .sort()
    assert.deepEqual(kept, ['figma.js', 'github.js'].slice(0, names.length))
    console.log(
      names.length,
      'products:',
      output.bytes,
      'bytes (React external)',
    )
  }
})
test('both variants render with valid references and isolated ids', () => {
  for (const p of data)
    for (const mono of [false, true]) {
      const svg = render(
        h(
          'div',
          null,
          h(lib[p.component], { mono }),
          h(lib[p.component], { mono }),
        ),
      )
      const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
      assert.equal(new Set(ids).size, ids.length, p.name)
      for (const [, ref] of svg.matchAll(/(?:url\(#|href="#)([\w.-]+)/g))
        assert(ids.includes(ref), p.name)
      assert.equal(svg.includes('currentColor'), !!(mono && p.mono), p.name)
      assert.match(svg, /aria-hidden="true"/)
    }
})
test('provider inheritance, local false, fixed palette and fallback', () => {
  const draw = (props) =>
    render(
      h(
        lib.LogoProvider,
        { mono: true, color: '#456abc', size: 40 },
        h(lib.LogoProvider, { size: 30 }, h(lib.FigmaLogo, props)),
      ),
    )
  assert.match(draw({}), /color="#456abc"/)
  assert.match(draw({}), /width="30"/)
  assert.match(draw({ size: '1em' }), /height="1em"/)
  assert.doesNotMatch(draw({ mono: false }), /currentColor|#456abc/)
  assert.doesNotMatch(draw({ 'aria-label': 'Figma' }), /aria-hidden/)
  assert.match(
    render(h(lib.GitHubLogo, { mono: true, color: 'orange' })),
    /color="#000000"/,
  )
  const art = {
    color: parseSvg(fs.readFileSync('assets/figma/color.svg', 'utf8')),
  }
  assert.equal(render(h(Logo, { art })), render(h(Logo, { art, mono: true })))
})
test('unsafe SVG input rejected', () => {
  for (const child of [
    '<script/>',
    '<path onclick="run()"/>',
    '<image href="data:xxx"/>',
    '<use href="https://example.com"/>',
    '<path fill="url(https://example.com)"/>',
    '<path mask="url(#unknown)"/>',
  ])
    assert.throws(() =>
      parseSvg(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">' +
          child +
          '</svg>',
      ),
    )
})
