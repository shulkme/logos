import { DOMParser } from '@xmldom/xmldom'
import assert from 'node:assert/strict'
const tags = new Set(
  'svg path defs linearGradient stop g circle radialGradient use mask ellipse filter feFlood feBlend symbol feColorMatrix feOffset feComposite feGaussianBlur rect polygon line polyline clipPath'.split(
    ' ',
  ),
)
const attrs = new Set(
  'xmlns viewBox fill d fill-rule gradientUnits id x1 x2 y1 y2 stop-color offset stop-opacity cx cy r fx fy gradientTransform fill-opacity stroke href stroke-width mask mask-type maskUnits x y width height filter rx ry transform filterUnits color-interpolation-filters flood-opacity result mode in in2 stdDeviation opacity stroke-linecap stroke-linejoin stroke-opacity clip-path clip-rule points type values dy dx operator stroke-dasharray style shape-rendering'.split(
    ' ',
  ),
)
const reference = /^url\(#([\w.-]+)\)$/
export function parseSvg(svg) {
  assert(!/<!|<\?/.test(svg), 'Unexpected XML declaration')
  const doc = new DOMParser({
    onError: (_, message) => {
      throw new Error(message)
    },
  }).parseFromString(svg, 'image/svg+xml')
  const ids = new Set(),
    refs = []
  const root = doc.documentElement
  assert(
    root.tagName === 'svg' &&
      root.getAttribute('xmlns') === 'http://www.w3.org/2000/svg',
  )
  const box = root
    .getAttribute('viewBox')
    ?.trim()
    .split(/[\s,]+/)
    .map(Number)
  assert(
    box?.length === 4 && box.every(Number.isFinite) && box[2] > 0 && box[3] > 0,
    'Invalid viewBox',
  )
  function walk(el) {
    const tag = el.tagName
    assert(tags.has(tag), 'Unsupported ' + tag)
    const props = {}
    for (const { name, value } of Array.from(el.attributes)) {
      assert(attrs.has(name), 'Unsupported ' + name)
      if (name === 'style') {
        assert(
          /^mix-blend-mode:(multiply|soft-light|overlay)$/.test(value),
          'Unsupported style',
        )
        props.style = { mixBlendMode: value.split(':')[1] }
        continue
      }
      if (name === 'id') {
        assert(/^[\w.-]+$/.test(value) && !ids.has(value), 'Invalid id')
        ids.add(value)
      }
      if (name === 'href') {
        assert(
          ['use', 'linearGradient', 'radialGradient'].includes(tag) &&
            /^#[\w.-]+$/.test(value),
          'External href',
        )
        refs.push(value.slice(1))
      }
      if (
        [
          'fill',
          'stroke',
          'stop-color',
          'filter',
          'clip-path',
          'mask',
        ].includes(name)
      ) {
        const ref = value.match(reference)
        if (ref) refs.push(ref[1])
        else
          assert(
            /^(?:#[\da-f]{3,8}|[a-z]+)$/i.test(value),
            'Unexpected paint ' + value,
          )
      }
      const key =
        name === 'mask-type'
          ? name
          : name.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
      props[key] = value
    }
    const children = []
    for (const child of Array.from(el.childNodes)) {
      if (child.nodeType === 1) children.push(walk(child))
      else
        assert(
          child.nodeType === 3 && !child.nodeValue.trim(),
          'Unexpected SVG text',
        )
    }
    return [tag, props, children]
  }
  const tree = walk(root)
  for (const ref of refs) assert(ids.has(ref), 'Unknown reference ' + ref)
  return tree
}
