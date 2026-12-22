# 朱同庆的个人主页 — 中文维护说明

双语个人学术主页，纯 Node 静态构建，通过 GitHub Pages 发布。英文页在 `/`，中文页在 `/zh/`。页面输出完整的静态 HTML，禁用 JavaScript 时正文、全部动态条目与链接仍然可读。

数据契约与逐步更新配方见 [CONTENT.md](../CONTENT.md)，面向 AI 协作代理的说明见 [AGENTS.md](../AGENTS.md)，英文版维护说明见 [README.md](../README.md)。

## 本地构建

环境要求：Node.js 20 或更高版本与 npm。运行期只有一个直接依赖 `js-yaml`，版本由 `package-lock.json` 固定；构建不需要 Ruby、Python 或任何站点生成器。

```bash
npm ci                            # 按 lockfile 安装依赖
node scripts/check-data.mjs       # 校验 data/*.yml 契约，退出码 0 才能继续
node scripts/build.mjs            # 再次校验后渲染并写出 dist/
```

`node scripts/build.mjs` 先在内存中完成校验、两页渲染与全部资源读取，全部成功后才替换 `dist/`。数据或渲染出错时以非零退出码结束，不触碰上一次的构建结果。相同的输入重复构建，产物逐字节一致。

预览时把 `dist/` 作为站点根目录交给任意静态文件服务器即可。例如：

```bash
python3 -m http.server 8000 --directory dist
# 打开 http://127.0.0.1:8000/（英文）或 /zh/（中文）
```

这里的 Python 只是本机预览的便利示例，站点构建与运行都不依赖它。页面不加载外部字体、图标库、CDN、统计脚本或任何第三方资源。

## 产物

默认一次构建写出 18 个文件：

| 产物 | 用途 |
| --- | --- |
| `index.html`、`zh/index.html` | 由同一组模板渲染的完整英文页与中文页。 |
| `assets/css/{tokens,base,profile}.css` | 设计令牌、与组织站共享的基础层、个人主页版式。 |
| `assets/js/{theme,language,news}.js` | `defer` 加载的渐进增强脚本：三态主题、语言偏好、动态展开收起。 |
| `images/…` | `public/images/` 下的全部文件原样复制（头像、论文配图、备用图标与 Web 应用清单）。 |
| `sitemap.xml`、`robots.txt` | 两条语言路由及其 `hreflang` 互指；robots 指向 sitemap。 |

防止主题闪烁的同步引导脚本（`src/js/theme-boot.js`）直接内联在每页的 `<head>` 中，不会单独输出到 `dist/`。

## 目录职责

| 路径 | 职责 |
| --- | --- |
| `data/` | 唯一需要编辑内容的地方：`site`、`sections`、`news`、`projects`、`publications`、`honors`、`competitions`、`education` 八个 YAML。 |
| `public/images/` | 头像、论文配图、图标与 `site.webmanifest`；构建时原样复制到 `dist/images/`。 |
| `src/templates/` | 纯函数渲染模块：HTML 转义与粗体、内联 SVG 图标与 favicon、`head`/顶栏/页脚、各板块、整页文档。 |
| `src/css/` | 与 Ztqing4Sci 组织站共享的 `tokens.css`、`base.css`，以及个人主页版式 `profile.css`。 |
| `src/js/` | 原生浏览器脚本与内联主题引导片段。 |
| `scripts/build.mjs` | 构建管线：校验、计算可见板块、渲染、写出 `dist/`。 |
| `scripts/check-data.mjs`、`scripts/lib/data.mjs` | 数据校验命令行与共用的加载、校验、可见性规则。 |
| `.github/workflows/pages.yml` | Node 22 构建并部署到 GitHub Pages 的工作流。 |
| `AGENTS.md`、`CONTENT.md`、`docs/README-zh.md` | 代理规范、数据契约与更新配方、中文维护说明。 |

`dist/` 与 `node_modules/` 是生成目录，已被 git 忽略，不要手工修改。

## 设计与交互要点

视觉严格遵循全局 `folio-design` 技能中的个人主页规范（880px 单栏），并以 Ztqing4Sci 组织站为像素同源基准：

- **共享基础层。** Light/Dark 语义色板、字体栈、圆角、150ms 缓动、吸顶的 1080px 顶栏、两枚幽灵按钮、按钮、标签、论文卡片外壳、白底科研图容器与页脚，全部来自与组织站相同的 CSS。`src/css/base.css` 与组织站 `shared/base.css` 逐字节一致；`tokens.css` 只在原文件基础上增加一行 `--page-width: 880px`。
- **顶栏。** 左侧是当前语言姓名品牌与页内锚点（只列启用且非空的板块；视口不宽于 960px 时整组隐藏，不设汉堡菜单），右侧固定为语言链接与主题按钮两枚控件。所有锚点目标带 `scroll-margin-top: 5rem`，跳转后不被顶栏遮挡。
- **Hero。** 左侧为姓名、单位与地点、简介以及 Email、GitHub、Ztqing4Sci 三个克制链接；右侧为 120×120 头像，14px 圆角、1px 边框。窄屏改为单列居中，头像在上。
- **动态（News）。** 等宽数字日期列加单行文本；默认只展示最新 5 条，底部提供「展开全部 / 收起」按钮；禁用脚本时全部条目直接可见，按钮保持隐藏。
- **开源项目（Projects）。** 桌面两列卡片、移动端单列，只有 `data/projects.yml` 非空且启用时才渲染。默认数据为空，板块与导航项都不出现。
- **论文（Publications）。** 桌面为左图右文的横向卡片，移动端上下堆叠。图片放在纯白 `.figure-frame` 中并保留 14px 白边，深色模式下整个容器（包括白边）一起以 `brightness(0.92) contrast(1.02)` 压暗。图片与标题都直达项目页（没有项目链接时退回论文链接），另有强调色会议胶囊、中性等级标签、自动加粗的本人作者名，以及炭黑的 Project 主按钮和细描边的 Paper、Code 胶囊按钮。
- **荣誉、竞赛与教育经历。** 三者与 News 共用同一套时间线，日期列同为 10rem（160px）等宽列，足以容纳 17 个字符的 `2019.09 - 2023.06` 不折行、不侵入正文。
- **主题。** 系统 → 浅色 → 深色 单按钮循环，偏好存入 `localStorage['ztqing.theme']`。`<head>` 中先声明 `theme-color`，再放同步引导脚本，最后才加载样式表，首帧即为正确主题，不闪白；地址栏颜色随解析后的主题在 `#FFFFFF` 与 `#0B0C0F` 之间切换。
- **语言。** 语言是 `/` 与 `/zh/` 两条静态路由。语言链接保留当前 `#hash`，点击时把目标语言写入 `localStorage['ztqing.lang']`。已保存中文偏好的访客打开根入口 `/`（或 `/index.html`）会被替换到 `/zh/` 并带上 hash；`/zh/` 自身从不自动跳转，因此不存在循环。禁用脚本时链接退化为另一语言首页。
- **页脚、图标与打印。** 页脚左侧为版权，右侧为 Ztqing4Sci、GitHub 与返回顶部。Favicon 是与组织站逐字符相同的内联 SVG data URI。打印样式在浅色与深色下都强制白底黑字，隐藏顶栏与控件，并强制展开全部 12 条动态。

## 更新内容

**所有可编辑内容都在 `data/*.yml`，模板只负责渲染数据。** 个人资料、SEO 文案与界面文案在 `site.yml`；板块开关与顺序在 `sections.yml`；动态、项目、论文、荣誉、竞赛、教育经历各占一个文件。新增论文、动态、项目、奖项或学历都不需要改模板。

几条必须遵守的约定：

- 中英文成对填写；`ui.en` 与 `ui.zh` 的键集合必须一致，并包含全部 25 个必备键。
- 文本是纯文本，禁用原始 HTML；只有特定富文本字段允许成对 `**粗体**`。
- 全站禁用 Emoji，数据中只有版权行的裸 `©` 例外，箭头由模板输出。
- 日期一律加引号，时间线列表按起始年月从新到旧排列，新条目插在最上面。
- 外链写成结构化的完整 `https://` 地址，站内图片写成 `/images/…` 且文件必须真实存在。
- `publications.yml`、`honors.yml`、`competitions.yml` 共用一套全局唯一的 kebab-case `id`，`news.ref` 必须指向其中之一。

完整字段表、校验规则与每类内容的更新步骤见 [CONTENT.md](../CONTENT.md)。任何修改之后都要运行：

```bash
node scripts/check-data.mjs
node scripts/build.mjs
```

两条命令都退出 0 才算通过；校验器会逐条列出出错的文件、字段路径与原因。提交前请在浏览器里检查 `/` 与 `/zh/` 在浅色、深色下的效果。

## 部署

推送到 `main`（或在 Actions 中手动触发）会运行 [`.github/workflows/pages.yml`](../.github/workflows/pages.yml)：

1. 检出仓库，安装 Node.js 22 并启用 npm 缓存。
2. 依次执行 `npm ci`、`node scripts/check-data.mjs`、`node scripts/build.mjs`。
3. 配置 Pages，并用 `actions/upload-pages-artifact@v3` 上传 `./dist`。
4. 用 `actions/deploy-pages@v4` 部署到 `github-pages` 环境。

工作流权限为 `contents: read`、`pages: write`、`id-token: write`；并发组为 `pages`，`cancel-in-progress: false`，不会取消正在进行的生产部署。只有 `dist/` 会被上传，源码不会对外发布。

**需要手动确认一次的仓库设置：** 在 GitHub 打开 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。如果来源仍是某个分支，工作流不会发布新站。首次在 `main` 上成功运行后，新站生效于 <https://ztqing.github.io>。

## 致谢

设计语言来自全局 `folio-design` 技能，以及与 [Ztqing4Sci 组织站](https://ztqing4sci.github.io/)共享的视觉层（语义令牌、基础样式、三态主题模式与论文动作按钮的度量），主站直接复用这些规则以保持两站观感一致。

历史说明：本站早期版本由源自 [AcadHomepage](https://github.com/RayeRen/acad-homepage.github.io)、[minimal-mistakes](https://github.com/mmistakes/minimal-mistakes) 与 [academicpages](https://github.com/academicpages/academicpages.github.io) 的 Jekyll 主题生成；该套 Ruby 技术栈与模板现已整体移除。上游 MIT 许可文本保留在 [LICENSE](../LICENSE) 中。
