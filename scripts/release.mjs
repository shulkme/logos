import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import semver from 'semver'

export function shouldPublish(version, registry, previous) {
  assert(
    semver.valid(version) === version && !semver.prerelease(version),
    'Use a stable x.y.z version',
  )
  if (previous && !semver.gt(version, previous)) return false
  if (!registry) return false
  assert.equal(registry.name, '@shulk/logos')
  const latest = semver.maxSatisfying(Object.keys(registry.versions), '*')
  assert(latest, 'No stable release found')
  return semver.gt(version, latest)
}

if (import.meta.main) {
  const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
  const { name, version } = read('package.json')
  assert.equal(name, '@shulk/logos')
  const lock = read('package-lock.json')
  assert.equal(lock.version, version)
  assert.equal(lock.packages[''].version, version)
  const first = process.argv.includes('--first')
  const before = process.env.PUSH_BEFORE
  let previous
  if (before && !/^0+$/.test(before)) {
    assert(/^[0-9a-f]{40}$/.test(before))
    const old = execFileSync('git', ['show', before + ':package.json'], {
      encoding: 'utf8',
    })
    previous = JSON.parse(old).version
  }
  const response = await fetch('https://registry.npmjs.org/@shulk%2flogos', {
    signal: AbortSignal.timeout(30000),
  })
  assert(
    response.ok || response.status === 404,
    'Registry returned HTTP ' + response.status,
  )
  const registry = response.ok ? await response.json() : null
  const publish = shouldPublish(version, registry, previous)
  if (first) {
    assert(
      !registry,
      'Already published. Increase the version and use the main branch workflow.',
    )
    console.log('First public release: ' + name + '@' + version)
  } else if (publish) {
    console.log('New version: ' + version)
    if (process.env.GITHUB_OUTPUT)
      fs.appendFileSync(process.env.GITHUB_OUTPUT, 'version=' + version + '\n')
  } else {
    console.log(
      registry
        ? 'No new version. Skipping publication.'
        : 'First publication requires npm run publish:first. Skipping CI publication.',
    )
  }
}
