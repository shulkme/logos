import fs from 'node:fs'
const catalog = fs
  .readdirSync('assets')
  .map((slug) =>
    JSON.parse(fs.readFileSync('assets/' + slug + '/meta.json', 'utf8')),
  )
  .filter((m) => m.status !== 'archived')
  .sort((a, b) =>
    a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true }),
  )
function label(v) {
  if (!v) return '缺少'
  if (v.origin === 'official') return '官方'
  if (v.origin === 'community') return '社区'
  return v.originalSha256 ? '官方稿适配' : '社区稿适配'
}
function count(type, origin) {
  return catalog.filter((m) => label(m.variants[type]) === origin).length
}
function asset(m, k) {
  const v = m.variants[k]
  if (!v) return '—'
  const link = '[' + label(v) + '](' + v.source + ')'
  return v.originalSha256
    ? link +
        ' · [存档](assets/' +
        m.slug +
        '/originals/' +
        k +
        (v.method === 'ai' ? '.ai' : '.svg') +
        ')'
    : link
}
const lines = [
  '# 产品图标来源核验',
  '',
  '按产品记录原色与单色来源。点击产品名打开核验参考页，点击来源类型打开素材链接，点击存档查看本地文件。',
  '',
  '| 版本 | 官方 | 官方稿适配 | 社区 | 社区稿适配 | 缺少 |',
  '| --- | ---: | ---: | ---: | ---: | ---: |',
  ...['color', 'mono'].map(
    (k) =>
      '| ' +
      (k === 'color' ? '原色' : '单色') +
      ' | ' +
      ['官方', '官方稿适配', '社区', '社区稿适配', '缺少']
        .map((origin) => count(k, origin))
        .join(' | ') +
      ' |',
  ),
  '',
  '## 核验口径',
  '',
  '- 优先核对品牌素材中心，其次是官方仓库、官网及官方组件包。社区来源保留原链接。未找到指本次检查没有取得与产品匹配的独立矢量稿。',
  '- 官方表示独立图形来自品牌或项目维护者。运行文件会清理编辑器属性、调整画布或把单色墨色绑定到 currentColor。存档保留原始 SVG、站点内联片段或组件中的矢量片段。片段可能依赖宿主样式。',
  '- 从组合标拆取图形、转换 AI 文件或把原色稿另制为单色稿，均单列为适配。Facebook 存档链接指向 AI 原件，同目录有转换后的矢量页。源文件摘要和压缩包内路径见各产品的 meta.json。',
  '- 核验范围限于来源与图形。公开展示、下载、改色和 npm 分发条件仍待逐项审核。',
  '',
  '## 逐项记录',
  '',
  '| 产品 | 原色 | 单色 | 核验日期 | 选择依据 |',
  '| --- | --- | --- | --- | --- |',
  ...catalog.map(
    (m) =>
      '| ' +
      (m.reference ? '[' + m.name + '](' + m.reference + ')' : m.name) +
      ' | ' +
      asset(m, 'color') +
      ' | ' +
      asset(m, 'mono') +
      ' | ' +
      (m.audit?.date || '待核验') +
      ' | ' +
      (m.audit?.note || '待核验') +
      ' |',
  ),
  '',
]
fs.writeFileSync('AUDIT.md', lines.join('\n'))
