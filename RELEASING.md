# 维护与发布

## 预览站

推送到 `main` 后，[`pages.yml`](.github/workflows/pages.yml) 在 Node.js 24 上执行 `npm ci` 和 `npm run build`，将 `preview/` 部署到 [GitHub Pages](https://shulkme.github.io/logos/)。仓库 Settings → Pages 的 Source 选择 GitHub Actions。也可以手动运行 [Preview site](https://github.com/shulkme/logos/actions/workflows/pages.yml)。

## 首次发布

项目根目录设为 `private: true`，公开包从独立临时目录构建。使用具有 `@shulk` 权限的 npm 账号，在浏览器完成登录和双因素验证。核对品牌素材的展示、下载、改色和分发条件，来源见 [AUDIT.md](AUDIT.md)。

```sh
npm ci
npm run pack:release
npm run test:browser
npm publish ./dist/shulk-logos.tgz --access public --ignore-scripts --dry-run
npm login --auth-type=web --registry=https://registry.npmjs.org
npm whoami
npm run publish:first
```

`publish:first` 再次测试并检查注册表。仅在公开包尚不存在时发布已测的压缩包。发布后为这个包设置 [npm 可信发布](https://docs.npmjs.com/trusted-publishers/)，账号为 `shulkme`，仓库为 `logos`，工作流文件为 `publish.yml`，环境名留空。允许直接发布。也可以使用支持 `npm trust` 的 CLI 完成设置。

```sh
npm trust github @shulk/logos --repo shulkme/logos --file publish.yml --allow-publish
npm trust list @shulk/logos
```

## 后续发版

1. 修改组件或素材，使用 `npm run trim -- --check` 检查图形边界，使用 `npm run audit:assets` 校验存档并更新来源清单。按变更内容更新 CHANGELOG.md。
2. 运行 `npm version patch --no-git-tag-version`，也可以按兼容性使用 `minor` 或 `major`。同时提交 package.json 和 package-lock.json。仅改预览站时保留现有版本号。
3. 运行 `npm test` 和 `npm run test:browser`，确认通过后推送到 `main`。

[`publish.yml`](.github/workflows/publish.yml) 仅在 `main` 上的 package.json 变化时自动启动。稳定版本必须同时高于推送前的版本和 npm 上全部已发布的稳定版本。重复、回退和纯站点更新不会发布。首发前的 npm 404 会跳过自动发布，其他注册表错误会中止检查。若发布中途失败，在 [Publish @shulk/logos](https://github.com/shulkme/logos/actions/workflows/publish.yml) 手动对 `main` 重试，仍会检查 npm 上已有的版本。

构建任务生成并验证 `dist/shulk-logos.tgz`，独立发布任务通过 OIDC 发布同一个压缩包。无需将 npm 登录凭证提交到仓库。仅包含公开清单、两份 README、LICENSE、NOTICE、ESM 入口、运行时、各产品组件与类型声明。使用 `npm run pack:local` 可生成供本地安装的同格式包。
