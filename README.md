# @shulk/logos

**English** · [简体中文](https://github.com/shulkme/logos/blob/main/README.zh-CN.md)

505 product logos for React, each with a full-color and a monochrome SVG. Switch variants with the `mono` prop, use TypeScript completions, and import only the logos you need.

[Browse and download](https://shulkme.github.io/logos/) · [Sources](https://github.com/shulkme/logos/blob/main/AUDIT.md) · [Report an issue](https://github.com/shulkme/logos/issues)

Browse [integrations](https://shulkme.github.io/logos/?category=integrations), [AI providers](https://shulkme.github.io/logos/?category=providers), [OAuth sign-in options](https://shulkme.github.io/logos/?category=oauth) or [social media](https://shulkme.github.io/logos/?category=social). A product can appear in multiple categories and has one component across all of them.

## Install

Requires React 18 or later and an ESM-compatible build tool.

```sh
npm install @shulk/logos
```

## Render a logo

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

Use a named import with a tree-shaking bundler or import one product directly. Each product module contains both variants.

```tsx
import { ReactLogo } from '@shulk/logos/react'
import { ViteLogo } from '@shulk/logos/vite'
```

## Set shared defaults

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

| Prop | Type | Default | Behavior |
| --- | --- | --- | --- |
| `size` | `number \| string` | `24` | Sets both SVG dimensions. The artwork keeps its proportions. |
| `mono` | `boolean` | `false` | Selects the monochrome variant. Pass `false` to override an inherited setting. |
| `color` | `string` | `currentColor` | Sets the monochrome paint. Full-color artwork keeps its original colors. |

Nested providers inherit unspecified values. Component props take precedence. GitHub and GitLab use restricted palettes. Unsupported colors fall back to the first allowed color for that logo. Components accept SVG props such as `className`, `style` and `aria-label`. Decorative logos are hidden from assistive technology by default. Use `role="img"` with a descriptive label for standalone logos.

TypeScript exports include `LogoProps`, `LogoDefaults` and `LogoProviderProps`.

## Download SVG or PNG

Search the [gallery](https://shulkme.github.io/logos/), select a logo and choose a variant. Expand **View code** to copy React or SVG markup. Download a vector SVG or a transparent PNG at 32, 64, 128, 256, 512 or 1024 px. Preview backgrounds are excluded from downloads. When a monochrome SVG uses `currentColor`, PNG export uses the color visible in the preview.

## Development

Use Node.js 24 and npm. Run `npm ci` and `npm run dev` to start the gallery. Run `npm test` to build, check package contents and test an installed consumer. Run `npm run test:browser` with Chrome installed for UI and rendering checks.

See the [release guide](https://github.com/shulkme/logos/blob/main/RELEASING.md) for GitHub Pages and npm automation.

## License and attribution

Project code is licensed under [MIT](https://github.com/shulkme/logos/blob/main/LICENSE). Product artwork and trademarks belong to their respective owners. Check the applicable brand guidelines before use. See [third-party notices](https://github.com/shulkme/logos/blob/main/NOTICE.md) and the [source register](https://github.com/shulkme/logos/blob/main/AUDIT.md) for original, adapted and community-sourced assets.
