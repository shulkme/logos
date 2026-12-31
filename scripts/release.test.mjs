import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shouldPublish } from './release.mjs'
const registry = {
  name: '@shulk/logos',
  versions: { '0.1.0': {}, '0.1.9': {}, '0.2.0-beta.1': {} },
}
test('only higher, stable versions can publish after bootstrap', () => {
  assert(!shouldPublish('0.1.0', null))
  assert(!shouldPublish('0.1.0', registry))
  assert(!shouldPublish('0.1.9', registry))
  assert(!shouldPublish('0.1.10', registry, '0.1.10'))
  assert(!shouldPublish('0.1.10', registry, '0.2.0'))
  assert(shouldPublish('0.1.10', registry, '0.1.9'))
  assert(shouldPublish('0.2.0', registry))
  assert.throws(() => shouldPublish('0.2.0-beta.3', registry))
  assert.throws(() => shouldPublish('1.0.0', {}))
})
