'use client'
import { createContext, createElement, useContext, useId } from 'react'
const Context = createContext({ size: 24, mono: false, color: 'currentColor' })
export function LogoProvider({ size, mono, color, children }) {
  const parent = useContext(Context)
  return createElement(
    Context.Provider,
    {
      value: {
        size: size ?? parent.size,
        mono: mono ?? parent.mono,
        color: color ?? parent.color,
      },
    },
    children,
  )
}
function render([tag, attributes, children], prefix, root) {
  const props = {}
  for (const [key, value] of Object.entries(attributes)) {
    props[key] =
      key === 'style'
        ? value
        : key === 'id'
          ? prefix + value
          : key === 'href'
            ? '#' + prefix + value.slice(1)
            : value.replace(/url\(#/g, 'url(#' + prefix)
  }
  return createElement(
    tag,
    { ...props, ...root },
    ...children.map((n) => render(n, prefix)),
  )
}
export function Logo({ art, size, mono, color, ...props }) {
  const defaults = useContext(Context)
  const prefix = 'logo-' + useId().replace(/[^\w-]/g, '_') + '-'
  const useMono = (mono ?? defaults.mono) && art.mono
  const dimension = size ?? defaults.size
  const ink = color ?? defaults.color
  return render(useMono ? art.mono : art.color, prefix, {
    'aria-hidden':
      props['aria-label'] || props['aria-labelledby'] || props.role
        ? undefined
        : true,
    ...props,
    width: dimension,
    height: dimension,
    fill: useMono ? art.mono[1].fill : (art.color[1].fill ?? '#000'),
    color: useMono
      ? art.palette?.includes(ink) || !art.palette
        ? ink
        : art.palette[0]
      : undefined,
  })
}
