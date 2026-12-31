export const base = import.meta.env.BASE_URL + 'generated/'
export async function load(file: string) {
  const response = await fetch(base + file)
  if (!response.ok) throw Error(file)
  return response.text()
}
export function svgMarkup(raw: string, size: number, ink: string) {
  return raw
    .trim()
    .replace('<svg ', '<svg width="' + size + '" height="' + size + '" ')
    .replaceAll('currentColor', ink)
}
export async function download(
  svg: string,
  name: string,
  png: boolean,
  size: number,
) {
  let blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  if (png) {
    const img = new Image()
    img.src = URL.createObjectURL(blob)
    try {
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      const ctx = canvas.getContext('2d')
      if (!ctx) throw Error('No canvas context')
      ctx.drawImage(img, 0, 0, size, size)
      blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject()), 'image/png'),
      )
    } finally {
      URL.revokeObjectURL(img.src)
    }
  }
  const a = document.createElement('a')
  a.download = name + (png ? '-' + size + '.png' : '.svg')
  a.href = URL.createObjectURL(blob)
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
