import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
assert.equal(pkg.private, true)
assert.equal(pkg.name, '@shulk/logos')
const catalog = JSON.parse(
  fs.readFileSync('site/public/generated/catalog.json', 'utf8'),
)
const manifest = Object.fromEntries(
  [
    'name',
    'version',
    'description',
    'license',
    'author',
    'homepage',
    'repository',
    'bugs',
    'keywords',
    'type',
    'sideEffects',
    'main',
    'types',
    'exports',
    'peerDependencies',
  ].map((key) => [key, pkg[key]]),
)
const files = [
  'README.md',
  'README.zh-CN.md',
  'LICENSE',
  'NOTICE.md',
  'dist/runtime.js',
  'dist/runtime.d.ts',
  'dist/index.js',
  'dist/index.d.ts',
  ...catalog.flatMap((item) =>
    ['js', 'd.ts'].map((ext) => 'dist/react/' + item.slug + '.' + ext),
  ),
]
const stage = fs.mkdtempSync(resolve('dist', 'local-'))
try {
  fs.mkdirSync(resolve(stage, 'dist/react'), { recursive: true })
  for (const file of files) fs.copyFileSync(file, resolve(stage, file))
  fs.writeFileSync(
    resolve(stage, 'package.json'),
    JSON.stringify(manifest, null, 2),
  )
  const [pack] = JSON.parse(
    execFileSync(
      process.execPath,
      [process.env.npm_execpath, 'pack', '--json', '--ignore-scripts'],
      { cwd: stage, encoding: 'utf8' },
    ),
  )
  assert.equal(pack.name, manifest.name)
  assert.equal(pack.version, manifest.version)
  assert.deepEqual(
    pack.files.map((x) => x.path).sort(),
    [...files, 'package.json'].sort(),
  )
  fs.renameSync(resolve(stage, pack.filename), 'dist/shulk-logos.tgz')
  console.log(
    pack.name +
      '@' +
      pack.version +
      ' · dist/shulk-logos.tgz · ' +
      pack.entryCount +
      ' files · ' +
      pack.size +
      ' bytes',
  )
} finally {
  fs.rmSync(stage, { recursive: true, force: true })
}
