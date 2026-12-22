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

`node scripts/build.mjs` 先在内存中完成校验、两页与 404 渲染以及全部资源读取，全部成功后才替换 `dist/`。数据或渲染出错时以非零退出码结束，不触碰上一次的构建结果。相同的输入重复构建，产物逐字节一致。

预览时把 `dist/` 作为站点根目录交给任意静态文件服务器即可。例如：

```bash
python3 -m http.server 8000 --directory dist
# 打开 http://127.0.0.1:8000/（英文）、/zh/（中文）或 /404.html
```

这里的 Python 只是本机预览的便利示例，站点构建与运行都不依赖它。页面不加载外部字体、图标库、CDN、统计脚本或任何第三方资源。

## 产物

默认一次构建写出 18 个文件：

| 产物 | 用途 |
| --- | --- |
| `index.html`、`zh/index.html`、`404.html` | 由同一组模板渲染的完整英文页与中文页，以及单文件双语 404 文档（`noindex`、根绝对路径资源，任意缺失路径下都能正确加载样式与脚本）。 |
| `assets/css/{tokens,base,profile}.css` | Folio 设计令牌、本地 Folio 基础层、个人主页版式（含 404 样式）。 |
| `assets/js/{theme,language,news,to-top}.js` | `defer` 加载的渐进增强脚本：三态主题、语言链接 hash 同步、动态展开收起、返回顶部。 |
| `images/…` | `public/images/` 下的全部文件原样复制（头像、论文配图、应用图标与 Web 应用清单）。 |
| `sitemap.xml`、`robots.txt` | 两条语言路由及其 `hreflang` 互指（不含 404）；robots 指向 sitemap。 |

防止主题闪烁的同步引导脚本（`src/js/theme-boot.js`）直接内联在每页的 `<head>` 中，不会单独输出到 `dist/`。404 只加载 `theme.js`，其余脚本只被两条语言页引用。构建仍然写出 18 个文件：新增 `404.html` 与 `to-top.js`，删除了两只旧 favicon PNG，净变化为 0。

HTML 中的每个 CSS/JS 引用都带 `?v=<hash>` 内容版本：`scripts/build.mjs` 先读取 `FIXED_ASSETS` 中的全部文件，对 UTF-8 内容取 SHA-256 的前 8 位十六进制，再传给 `renderHead()` 与 `renderNotFound()`。两条语言页的 7 个引用与 404 的 4 个引用（`tokens.css`、`base.css`、`profile.css`、`theme.js`）因此会随文件内容变化自动换 URL，旧 CSS/JS 缓存不会再被复用；构建不含时间戳或随机数，相同源码两次构建逐字节一致。

## 目录职责

| 路径 | 职责 |
| --- | --- |
| `data/` | 唯一需要编辑内容的地方：`site`、`sections`、`news`、`projects`、`publications`、`honors`、`competitions`、`education` 八个 YAML。 |
| `public/images/` | 头像、论文配图、应用图标与 `site.webmanifest`；构建时原样复制到 `dist/images/`。favicon 是模板输出的内联 SVG data URI，不再保留 16×16/32×32 PNG 备用图标。 |
| `src/templates/` | 纯函数渲染模块：HTML 转义与共享富文本解析/渲染（粗体与行内链接）、内联 SVG 图标与 favicon data URI、`head`/顶栏/页脚（含 `renderThemeToggle`、`renderToTop`、`localizedOrgUrl`、为 CSS/JS 加 `?v=<hash>` 的 `assetUrl`）、各板块（News 中性正文与可选 `.news-ref-link` 图标、全部白名单链接按钮、Education 的 `.timeline--range`）、整页文档，以及独立的双语 404 模板 `not-found.mjs`（同样带版本参数）。 |
| `src/css/` | 本地维护的 Folio 基础层 `tokens.css`、`base.css`，以及个人主页版式、返回顶部与 404 样式 `profile.css`。视觉语言与 Ztqing4Sci 组织站一致，但 CSS 已不再与其逐字节相同。 |
| `src/js/` | 原生浏览器脚本（`theme`、`language`、`news`、`to-top`）与内联主题引导片段。 |
| `scripts/build.mjs` | 构建管线：校验、计算可见板块、渲染两页与 404、写出 `dist/`。 |
| `scripts/check-data.mjs`、`scripts/lib/data.mjs` | 数据校验命令行与共用的加载、校验、可见性规则。 |
| `.github/workflows/pages.yml` | Node 22 构建并部署到 GitHub Pages 的工作流。 |
| `AGENTS.md`、`CONTENT.md`、`docs/README-zh.md` | 代理规范、数据契约与更新配方、中文维护说明。 |

`dist/` 与 `node_modules/` 是生成目录，已被 git 忽略，不要手工修改。

## 设计与交互要点

- **基础层。** Light/Dark 语义色板、字体栈、圆角、150ms 缓动、两枚幽灵顶栏控件、论文卡片外壳、白底科研图容器与页脚集中在 `src/css/base.css`。`tokens.css` 抬头为 "Folio Design Tokens"，`--layout-width` 与 `--page-width` 同为 `960px`，顶栏、正文与页脚共用一条 960px 栏。CSS 由本仓库本地维护，`base.css` 不再与组织站 `shared/base.css` 逐字节一致。
- **按钮与徽标。** 全站可点击按钮（`.btn`、`.news-toggle`、`.theme-toggle`、`.lang-toggle`、`.to-top`）统一使用 8px 的 `--radius-sm` 圆角，论文操作按钮的胶囊覆盖已移除；三枚徽标（`.paper-venue`、`.venue-tag`、`.tag`）统一为 `0.75rem / line-height 1.4 / padding 0.2rem 0.6rem` 的胶囊度量，`ICASSP 2026` 与 `CCF-B` 在同一行盒与基线上对齐。
- **顶栏。** 左侧是当前语言姓名品牌与页内锚点（只列启用且非空、且不含 `about` 的板块——点击左上角品牌即回到顶部；视口不宽于 960px 时整组导航隐藏，不设汉堡菜单），右侧固定为语言链接与主题按钮两枚控件。语言链接可见文字为 `中`（英文页）/ `EN`（中文页），完整提示保留在 `title` 与 `aria-label`；`.lang-toggle` 固定 `min-width: 2.25rem` 并居中，切换语言时顶栏宽度零抖动。`data/sections.yml` 可为板块提供成对的 `nav_en` / `nav_zh` 作为顶栏短标签（目前 `honors` 为 `Honors` / `荣誉`），标题仍用 `title_en` / `title_zh`。板块锚点带 `scroll-margin-top: 5rem`，卡片标题与时间线条目同样带 5rem 偏移，跳转后不被顶栏遮挡。
- **Hero。** 156×156 头像（`fetchpriority="high"`，16px 圆角、1px 边框）在左，姓名、单位与地点、简介以及快捷链接在右；`.hero-inner` 间距为 `2.25rem`。快捷链接固定顺序为 Email → GitHub → 可选 Google Scholar / ORCID / CV → Ztqing4Sci，三个学术链接只在 `profile.scholar` / `orcid` / `cv` 有值时出现。视口不宽于 640px 时头像在上、信息满宽居中（间距 `1.5rem`）。中文大标题（Hero 名、板块标题、论文与项目卡片标题）字距为 `-0.01em`，英文页保持原值。
- **动态（News）。** 等宽数字日期列加单行文本；默认只展示最新 5 条，底部提供「展开全部 / 收起」按钮；禁用脚本时全部条目直接可见，按钮保持隐藏。News 正文从不被整段包进 `<a>`，始终是 `var(--text-body)` 中性正文，无论条目是否有 `ref` 都可以使用 `**粗体**` 与行内链接 `[文字](url)`；`ref` 是跨文件校验元数据。仅当 `ref` 指向有 `links.project`/`links.paper` 外链的论文，或有 `links.repo`/`links.homepage` 外链的项目时，才在句末追加一个独立的 `.news-ref-link` 图标锚点：使用内联 `external` 图标，`aria-label`/`title` 取目标 `title`/`name`，外链属性齐全，默认 `var(--text-muted)`、hover 为 `var(--text)`；荣誉/竞赛以及没有外部主链接的目标不加任何链接或图标。News 折叠按钮在 600px 以上左对齐正文列（`margin-left: calc(var(--timeline-date-width) + 1rem)`、左内边距 0），600px 及以下恢复 `margin-left: 0; padding-left: 0`。
- **开源项目（Projects）。** 桌面两列卡片、移动端单列，只有 `data/projects.yml` 非空且启用时才渲染；默认数据为空，板块与导航项都不出现。项目 `id` 纳入 publications/projects/honors/competitions 四类全局唯一命名空间。`links` 允许 `repo`、`docs`、`demo`、`homepage`、`releases`、`npm`、`pypi` 七个键，有值的键按该顺序全部渲染按钮：`repo` 为主按钮，其余六个为带外链图标的次按钮，标签取自对应的 `project_*` UI 键。字段细节见 [CONTENT.md](../CONTENT.md)。
- **论文（Publications）。** 桌面为左图右文的横向卡片，移动端上下堆叠。图片放在纯白 `.figure-frame` 中并保留 14px 白边，深色模式下整个容器（包括白边）一起以 `brightness(0.92) contrast(1.02)` 压暗，`<img>` 带真实宽高、alt、`decoding="async"` 与 `loading="lazy"`。图片与标题直达项目页（没有项目链接时退回论文链接）；右上角「在 Ztqing4Sci 查看全部」与 Hero、页脚一样跟随语言指向 `/` 或 `/zh/`。短会议徽标与等级标签同度量对齐；`venue_full` 仍是必填数据，但不再在卡片上渲染。本人作者条目的归一化姓名（反复剥离尾部 `*`/`†` 与尾部中英文括号注释）与 `profile.name_en` 或 `profile.name_zh` 精确相等时自动加粗，显示保留原始符号。`links` 允许 `project`、`paper`、`code`、`arxiv`、`pdf`、`dataset`、`slides`、`video` 八个键，有值的键按该顺序全部渲染按钮：`project` 为主按钮，其余七个为带外链图标的 8px 圆角次按钮，标签取自对应的 `publication_*` UI 键。
- **荣誉、竞赛与教育经历。** 三者与 News 共用同一套时间线，600px 以上默认日期列宽为 `5.5rem`（88px，适配 `YYYY.MM`）；只有教育经历的列表带 `.timeline--range`，把自身日期列放宽到 `10.5rem`（168px），容纳 `2019.09 - 2023.06` 这类区间不折行。600px 及以下每条变为单列（`1fr`、`row-gap: 0.15rem`），日期在上、正文满宽。荣誉与竞赛的每条 `<li class="timeline-item">` 带 `id="entry-${id}"`（`entry-` 前缀避免与板块 id 碰撞）作为稳定深链锚点，News 不再链接到它们。
- **主题。** 系统 → 浅色 → 深色 单按钮循环，偏好存入 `localStorage['ztqing.theme']`。`<head>` 中先声明 `theme-color`，再放同步引导脚本，最后才加载样式表，首帧即为正确主题，不闪白；地址栏颜色随解析后的主题在 `#FFFFFF` 与 `#0B0C0F` 之间切换。
- **语言。** 语言是 `/` 与 `/zh/` 两条静态路由，URL 即状态：默认英文，不读写语言偏好存储，也不存在任何自动重定向。语言链接保留当前 `#hash`，可见文字为 `中` / `EN`；禁用脚本时链接退化为另一语言首页。中文页的 Hero、页脚与论文板块右上角的「在 Ztqing4Sci 查看全部」机构链接都指向 `https://ztqing4sci.github.io/zh/`。
- **返回顶部与 404。** `src/js/to-top.js` 在 `scrollY > 320` 时显示默认 `hidden` 的 `.to-top` 按钮，平滑回顶（减少动效时即时回顶），不改 hash 与历史；1088px 以下页脚底部为按钮预留空间，打印时隐藏。`dist/404.html` 是同一设计语言的双语独立页：`/` 与 `/zh/` 两个入口按钮（`/zh/` 入口复用 `language_switch_text` 显示 `中`）、可用的主题切换、`noindex`、无 canonical/hreflang/Open Graph、不进 sitemap，只加载 `theme.js`，其 3 个样式表与脚本同样带 `?v=<hash>` 版本参数。
- **SEO、页脚、图标与打印。** `og:image` 与 `twitter:image` 指向站点绝对路径头像 `https://ztqing.github.io/images/avatar.jpg`（`twitter:card=summary`）。页脚左侧为版权，右侧为 Ztqing4Sci、GitHub 与返回顶部。Favicon 是内联 SVG data URI，旧的 16×16/32×32 PNG 已删除。打印样式在浅色与深色下都强制白底黑字，隐藏顶栏与控件（含 `.to-top`），取消页脚为按钮预留的底部留白，并强制展开全部 12 条动态。

## 更新内容

**所有可编辑内容都在 `data/*.yml`，模板只负责渲染数据。** 个人资料、SEO 文案与界面文案在 `site.yml`；板块开关与顺序在 `sections.yml`；动态、项目、论文、荣誉、竞赛、教育经历各占一个文件。新增论文、动态、项目、奖项或学历都不需要改模板。

几条必须遵守的约定：

- 中英文成对填写；`ui.en` 与 `ui.zh` 的键集合必须一致，并包含全部 39 个必备键：在 `hero_scholar`、`hero_orcid`、`hero_cv`、`not_found_title`、`not_found_message` 之外，新增 `publication_arxiv`、`publication_pdf`、`publication_dataset`、`publication_slides`、`publication_video`、`project_homepage`、`project_releases`、`project_npm`、`project_pypi` 九个按钮标签。返回顶部复用 `back_to_top`，404 入口复用 `language_switch_text`。
- 文本是纯文本，禁用原始 HTML；只有特定富文本字段（`profile.intro_*`、news/honors/competitions/education 的 `text_*`、projects/publications 的 `summary_*`）允许成对 `**粗体**` 与行内链接 `[文字](url)`。行内链接仅放行 `https://`、`http://`、`mailto:` 与 `#anchor`，粗体与链接不可嵌套，畸形写法与禁用协议会报错；外链自动带 `target="_blank" rel="noopener noreferrer"`，`mailto:` 与 `#anchor` 保持当前页。带 `ref` 的新闻正文同样可以使用行内链接，`ref` 只添加跨文件校验关联。
- 全站禁用 Emoji，数据中只有版权行的裸 `©` 例外，箭头由模板输出。
- 日期一律加引号，时间线列表按起始年月从新到旧排列，新条目插在最上面。
- 结构化外链写成完整的 `https://` 地址（`profile.scholar/orcid/cv` 可选，不填真实链接）；站内图片写成 `/images/…` 且文件必须真实存在。`publications.links` 8 键（`project`/`paper`/`code`/`arxiv`/`pdf`/`dataset`/`slides`/`video`）与 `projects.links` 7 键（`repo`/`docs`/`demo`/`homepage`/`releases`/`npm`/`pypi`）中，有值的键全部渲染按钮，顺序与 UI 键见 [CONTENT.md](../CONTENT.md)。
- `publications.yml`、`projects.yml`、`honors.yml`、`competitions.yml` 共用一套全局唯一的 kebab-case `id`，`news.ref` 必须指向其中之一；`proj-2026-autonomous-region` 属于荣誉（honors），不是项目。荣誉与竞赛条目的 DOM id 为 `entry-${id}`，仅保留为稳定深链锚点，News 不再链接到它们。`news.ref` 只驱动跨文件校验；当目标论文有 `links.project`/`links.paper` 外链、目标项目有 `links.repo`/`links.homepage` 外链时，该条新闻句末出现一个小巧的 `.news-ref-link` 外链图标，其余情况（荣誉、竞赛或无外链目标）保持纯文本正文，不产生任何悬空锚点。
- `data/sections.yml` 的 `nav_en` / `nav_zh` 是可选的顶栏短标签，必须同时出现且均为非空字符串（只写一个、空串或 `null` 都报错）；板块标题仍由 `title_en` / `title_zh` 决定。顶栏不渲染 `about`。
- 作者自动加粗：循环剥离尾部 `*`/`†` 与尾部半/全角括号注释后，与 `profile.name_en` 或 `profile.name_zh` 区分大小写精确相等才加粗，显示保留原文；`Tongqing Zhu* (supervisor)` 命中，`Ping Hu* (supervisor)` 不命中。

完整字段表、校验规则与每类内容的更新步骤见 [CONTENT.md](../CONTENT.md)。任何修改之后都要运行：

```bash
node scripts/check-data.mjs
node scripts/build.mjs
```

两条命令都退出 0 才算通过；校验器会逐条列出出错的文件、字段路径与原因（包括非白名单协议、畸形或嵌套的行内链接、不成对的 `nav_en`/`nav_zh`）。提交前请在浏览器里检查 `/`、`/zh/` 与 `/404.html` 在浅色、深色下的效果。

## 部署

推送到 `main`（或在 Actions 中手动触发）会运行 [`.github/workflows/pages.yml`](../.github/workflows/pages.yml)：

1. 检出仓库，安装 Node.js 22 并启用 npm 缓存。
2. 依次执行 `npm ci`、`node scripts/check-data.mjs`、`node scripts/build.mjs`。
3. 配置 Pages，并用 `actions/upload-pages-artifact@v3` 上传 `./dist`。
4. 用 `actions/deploy-pages@v4` 部署到 `github-pages` 环境。

工作流权限为 `contents: read`、`pages: write`、`id-token: write`；并发组为 `pages`，`cancel-in-progress: false`，不会取消正在进行的生产部署。只有 `dist/` 会被上传，源码不会对外发布。

**需要手动确认一次的仓库设置：** 在 GitHub 打开 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。如果来源仍是某个分支，工作流不会发布新站。首次在 `main` 上成功运行后，新站生效于 <https://ztqing.github.io>。

## 致谢

设计语言来自全局 `folio-design` 技能，并借鉴 [Ztqing4Sci 组织站](https://ztqing4sci.github.io/)的视觉层（语义令牌、基础样式、三态主题模式与论文卡片样式）。主站保留本地的一份样式副本，并按上文所述 Folio v1.1 数值维护，两站视觉语言一致但不再逐字节同源。

历史说明：本站早期版本由源自 [AcadHomepage](https://github.com/RayeRen/acad-homepage.github.io)、[minimal-mistakes](https://github.com/mmistakes/minimal-mistakes) 与 [academicpages](https://github.com/academicpages/academicpages.github.io) 的 Jekyll 主题生成；该套 Ruby 技术栈与模板现已整体移除。上游 MIT 许可文本保留在 [LICENSE](../LICENSE) 中。
