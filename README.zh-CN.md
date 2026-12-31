# @shulk/logos

[English](https://github.com/shulkme/logos/blob/main/README.md) · **简体中文**

面向 React 的产品图标库。共收录 505 个产品，每个产品都提供原色和单色 SVG。用 `mono` 切换版本，支持 TypeScript 类型提示和按产品 tree shaking。

[浏览与下载](https://shulkme.github.io/logos/) · [素材来源](https://github.com/shulkme/logos/blob/main/AUDIT.md) · [反馈问题](https://github.com/shulkme/logos/issues)

可以按使用场景查找[插件集成](https://shulkme.github.io/logos/?category=integrations)、[AI 供应商](https://shulkme.github.io/logos/?category=providers)、[OAuth 登录](https://shulkme.github.io/logos/?category=oauth)和[社交媒体](https://shulkme.github.io/logos/?category=social)图标。同一产品可以出现在多个分类里，使用同一个 React 组件。

## 安装

需要 React 18 或更高版本，以及支持 ESM 的构建工具。

```sh
npm install @shulk/logos
```

## 渲染图标

```tsx
import { FigmaLogo, GitHubLogo } from '@shulk/logos'

export function DesignTools() {
  return (
    <div>
      <FigmaLogo size={32} role="img" aria-label="Figma" />
      <FigmaLogo size={32} mono color="#2563eb" />
      <GitHubLogo size="1em" mono color="#000000" /> GitHub
    </div>
  )
}
```

支持 tree shaking 的打包工具可以按需保留具名导入的图标。也可以通过独立子路径直接导入。每个产品模块包含原色和单色两套图形。

```tsx
import { ReactLogo } from '@shulk/logos/react'
import { ViteLogo } from '@shulk/logos/vite'
```

## 设置公共默认值

```tsx
import { FigmaLogo, LogoProvider, ReactLogo } from '@shulk/logos'

export function Stack() {
  return (
    <LogoProvider size={28} mono color="currentColor">
      <ReactLogo />
      <FigmaLogo mono={false} />
    </LogoProvider>
  )
}
```

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `size` | `number \| string` | `24` | 同时设置 SVG 的宽和高。可见图形保持原比例居中。 |
| `mono` | `boolean` | `false` | 启用单色版本。传入 `false` 可以覆盖上层设置，恢复原色。 |
| `color` | `string` | `currentColor` | 设置单色图形的颜色。原色图形保留自身配色。 |

嵌套的 `LogoProvider` 会继承上层未被覆盖的属性，单个组件显式设置的值优先。GitHub 和 GitLab 限定了可选颜色，传入其他颜色时使用色板中的第一色。

组件支持 `className`、`style`、`aria-label` 等 SVG 属性。装饰性图标默认对辅助技术隐藏。图标单独表达含义时，请同时提供 `role="img"` 和可读的名称。

可导入的 TypeScript 类型包括 `LogoProps`、`LogoDefaults` 和 `LogoProviderProps`。

## 下载 SVG 或 PNG

在[图标库](https://shulkme.github.io/logos/)搜索产品，选择图标和配色。展开「查看代码」可复制 React 或 SVG 代码。支持下载 SVG 矢量文件，以及 32、64、128、256、512、1024 px 的透明 PNG。预览背景不会写入文件。单色版本使用 `currentColor` 时，PNG 采用预览中实际显示的颜色。

## 本地开发

使用 Node.js 24 和 npm。运行 `npm ci` 安装依赖，运行 `npm run dev` 启动预览站。执行 `npm test` 构建、检查包内容并在临时项目中安装测试包。安装 Chrome 后运行 `npm run test:browser` 验证界面交互和渲染结果。

GitHub Pages 部署和 npm 发布自动化详见[发布指南](https://github.com/shulkme/logos/blob/main/RELEASING.md)。

## 许可与来源

项目代码采用 [MIT 许可证](https://github.com/shulkme/logos/blob/main/LICENSE)。产品图形和商标归各自权利人所有，使用前请核对适用的品牌规范。[第三方声明](https://github.com/shulkme/logos/blob/main/NOTICE.md)和[来源清单](https://github.com/shulkme/logos/blob/main/AUDIT.md)列出了原稿、适配稿和社区素材的来源。
