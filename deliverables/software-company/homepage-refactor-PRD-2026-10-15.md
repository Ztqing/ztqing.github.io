# 个人学术主页重构 PRD

| 项 | 内容 |
| --- | --- |
| 文档日期 | 2026-10-15 |
| 作者 | 许清楚（产品经理） |
| 下游 | 高见远（架构师）做结构设计 |
| 项目路径 | `/Users/zhutongqing/WorkBuddy/Worktrees/ztqing.github.io/main-35e1a155` |
| 技术栈 | Jekyll 3.10 + Ruby 3.4 + `github-pages` gem 232，GitHub Pages（`main` 分支根发布） |
| 主题来源 | AcadHomepage（fork 自 Minimal Mistakes），站点仅一个页面（英文 `/` + 中文 `/zh/`） |
| 构建命令 | `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 bundle exec jekyll build` |
| 基线 commit | `fe179b8`（工作区干净，与 `origin/main` 同步） |

> 说明：本 PRD 中的每一条删除建议都已在仓库中实际核实（Grep / Read / 实际构建验证）。文中所有体积数字均来自本机 `jekyll build` 实测产物，非估算。
> **本次 PRD 未修改任何现有业务文件**；探查过程中产生的临时产物已在核实后清理。

---

## 一、原始需求与需求补充

### 1.1 用户原始需求（原话）

1. 需要便于维护，删掉一些用不着的内容（原来是基于别人的模板做的）；
2. 便于我后续进行更新（也可能是安排 AI 帮我更新）；
3. 规范项目结构以便于长期维护。

### 1.2 需求补充（站在"长期维护 + AI 代更新"角度）

原始三条只覆盖了"减法"和"结构"，缺少下面这些同样会决定项目能否活下去的部分：

| # | 补充需求 | 为什么必须有 |
| --- | --- | --- |
| C1 | **内容单一真源**：所有可编辑文案必须落在 `_data/*.yml`，模板里不出现正文 | 现在 About 段落正文硬编码在 `_includes/sections/about.html`，AI 改简介必须动模板，是本次最大的"易更新"缺口 |
| C2 | **作者信息单一真源**：不能同时存在 `_config.yml author:` 与 `_data/authors.yml` 两份 | 现在英文页读 `site.author`、中文页读 `authors.yml[tongqing_zh]`，改一次邮箱要改两处，且中英文名不对称 |
| C3 | **双语 UI 文案收敛**：导航/按钮/标签等界面词不能散在两个 page 的 front matter 里 | 两个 page 的 front matter 有 10 个重复字段（description/profile_description/email_label/…），天然会漂移 |
| C4 | **数据字段契约**：每个数据文件的必填/可选字段、日期格式、emoji 用法必须写成可执行的规约 | AI 能否"一次填对"完全取决于这个契约是否明确；现在只有 3 行注释 |
| C5 | **机器可校验**：提供脚本让 AI 改完后能自证"没改坏" | 现在只有"人眼看 build 结果"，AI 无从证明 |
| C6 | **给 AI 的内容更新 SOP**：`AGENTS.md` 目前偏工程约定（commit 规范等），缺内容规约 | AI 不知道"新增一条 news / 一篇 paper"分别该动哪些文件 |
| C7 | **站名与身份归位**：README / LICENSE / FUNDING 仍是上游模板作者的内容 | `.github/FUNDING.yml` 的 `github: RayeRen` 会让赞助按钮指向模板作者 |
| C8 | **构建可复现与体积可控**：CI 与本地应有相同的 locale，产物不应包含孤儿资源 | 实测线上发布了一个 76 KB 无人引用的 CSS（见 5.2） |

---

## 二、产品目标

| # | 目标 | 可衡量标准 |
| --- | --- | --- |
| G1 | **删干净**：移除模板残留与死代码，仓库与产物同时变轻 | 仓库源文件减少 ≥ 3.5 MB（当前 4.8 MB，其中字体 2.9 MB + 死 JS 0.29 MB）；`assets/css/main.css` 从 101,086 B 降到 ≤ 60 KB |
| G2 | **改一处即可**：90% 以上的日常内容更新（news / paper / 荣誉 / 竞赛 / 教育经历 / 个人简介）只需改 `_data/` 下的 YAML，不动任何模板 | 提供"内容更新矩阵"验收：6 类更新全部零模板改动；`_includes/` 中不再出现任何正文文案 |
| G3 | **AI 可自证**：任何改动都能用一条命令验证"渲染未变 / 数据合法" | 提供 `scripts/check-data.py`（数据契约校验）+ `scripts/verify.sh`（build 前后 `_site` diff），两者均可被 AI 直接调用且非零退出码即失败 |
| G4 | **结构可理解**：新人/AI 打开仓库 5 分钟内能判断"我要改的东西在哪" | `AGENTS.md` + `CONTENT.md` 覆盖：目录职责表、数据契约、更新 SOP、验证命令；二义性目录（如 `_data/authors.yml` vs `_config.yml author:`）被消除 |
| G5 | **零回归**：重构期间站点对外表现不变（URL、锚点、SEO 标签、sitemap、重定向） | 除预期差异外，`diff -r _site_before _site_after` 为空；`/`、`/zh/`、`/about/`、`/about.html`、sitemap、feed 行为不变 |

---

## 三、用户故事

### 3.1 作为主页主人（朱同庆）

| # | 用户故事 |
| --- | --- |
| US-O1 | 作为主页主人，我希望删掉所有"我根本用不到"的模板残留（30 个空社交字段、jQuery 全家桶、占位图、上游 README），以便仓库里剩下的每一个文件我都知道它是干什么的 |
| US-O2 | 作为主页主人，我希望新增一篇论文时只往 `_data/publications.yml` 顶部加一段 YAML 并放一张图，以便我不需要理解 Jekyll 模板语法 |
| US-O3 | 作为主页主人，我希望中英文两个版本永远同步，以便不会出现"英文页有这条、中文页没有"的尴尬 |
| US-O4 | 作为主页主人，我希望改邮箱/头像/导师链接只改一个地方，以便不会出现中英文两版信息不一致 |
| US-O5 | 作为主页主人，我希望有人（或 AI）改坏站点时能立刻被发现，以便我不必每次手动逐页检查 |
| US-O6 | 作为主页主人，我希望以后想加 Google Scholar / DBLP / ORCID 图标时是"填一个 URL 就出现"，以便不必再去改 220 行的模板分支 |
| US-O7 | 作为主页主人，我希望仓库里写清楚"怎么本地跑、怎么发版、怎么加内容"，以便隔半年回来还能上手 |

### 3.2 作为代更新的 AI

| # | 用户故事 |
| --- | --- |
| US-A1 | 作为代更新的 AI，我希望明确知道"新增一条 news"该改哪个文件、必填哪些字段，以便我一次改对而不来回试 |
| US-A2 | 作为代更新的 AI，我希望所有可编辑文案都在 `_data/*.yml` 里并且模板只是循环渲染，以便我永远不需要读懂 Liquid 分支 |
| US-A3 | 作为代更新的 AI，我希望有一个字段契约说明（日期格式、emoji 取值、双语成对规则、id 命名），以便我生成的 YAML 与已有条目风格一致 |
| US-A4 | 作为代更新的 AI，我希望有一条命令能校验我写的 YAML（字段齐全、ref 有效、id 不重复、日期格式），以便我在提交前自检 |
| US-A5 | 作为代更新的 AI，我希望有一条命令能证明"我的改动没有意外改变渲染结果"，以便我能向主人自证没改坏 |
| US-A6 | 作为代更新的 AI，我希望模板里没有"条件性死代码"（为一个空字段准备的 40 个分支），以便我判断某个字段到底生不生效 |
| US-A7 | 作为代更新的 AI，我希望跨文件引用（news.ref → honors/competitions/publications 的 id）有机器校验，以便我不会写出悬空引用 |
| US-A8 | 作为代更新的 AI，我希望"中英双语"是数据层的约定而不是模板层的 if/else，以便我加一条内容时不会漏掉某一语言 |

---

## 四、需求池

### 4.1 P0 —— 本次必做

| ID | 需求描述 | 验收标准（可验证） |
| --- | --- | --- |
| P0-1 | **删除已确认死资产（JS）**：`assets/js/main.min.js`、`assets/js/_main.js`、`assets/js/plugins/`（5 个文件）、`assets/js/vendor/`（jQuery 1.12.4）、`assets/js/collapse.js` | ① 五个路径在仓库中不存在；② `assets/js/` 只剩 `masthead.js` + `language-switch.js`；③ 构建成功且 `_site/assets/js/` 只含这两个文件 |
| P0-2 | **删除已确认死资产（CSS / 字体 / 图片）**：`assets/css/collapse.css`、`assets/css/academicons.min.css`、`images/500x300.png` | 三个文件不存在；`_site` 中不再出现；`grep -r "500x300\|collapse\|academicons.min" _includes _layouts _pages assets/css/main.scss` 无结果 |
| P0-3 | **CSS 瘦身第一步（安全项）**：`main.scss` 移除 `vendor/magnific-popup/magnific-popup`、`archive`、`syntax`、`tables`、`forms`、`buttons`、`notices`、`footer`、`animations` 九个 import，并同步删除 `_sass/` 下对应文件 | ① 构建成功；② `main.css` ≤ 84 KB（实测 82,840 B）；③ 生成 HTML 的 class 中不含 `mfp-*`/`archive`/`notice--danger`（生效类）；④ 页面无 `<table>/<form>/<code>/<pre>/<footer>` 元素（当前确实没有，已核实） |
| P0-4 | **用 CSS 平滑滚动替代 jQuery 插件**：在 `main.scss` 增加 `html { scroll-behavior: smooth }` 与 `.anchor { scroll-margin-top: <masthead 高度> }` | 删除 `main.min.js` 后，点击顶栏锚点仍有平滑滚动效果，且锚点标题不被吸顶 masthead 遮挡 |
| P0-5 | **消灭孤儿产物**：`_config.yml` 增加 `theme:`（留空） | ① 构建产物中不再出现 `assets/css/style.css`（实测当前线上发布 76,559 B）；② `diff` 前后 `index.html` / `zh/index.html` 完全一致（已实测） |
| P0-6 | **作者信息单一真源**：删除 `_config.yml` 的整个 `author:` 块，作者信息统一到 `_data/authors.yml`，条目扩展为双语字段 | ① `grep -n "^author:" _config.yml` 无结果；② `authors.yml` 单条含 `name_en/name_zh/bio_en/bio_zh/location_en/location_zh` + 共享 `avatar/email/github/googlescholar/dblp/orcid/researchgate`；③ 英文页显示英文名/英文 bio/英文 location，中文页显示中文对应项；④ 头像、邮箱、GitHub 三个值只出现一次 |
| P0-7 | **精简 `author-profile.html`**：220 行 → ≤ 45 行，删除 30 个社交字段分支，删除重复的 `author__urls_sm` 整块（第 124–218 行），只保留数据驱动循环 | ① 文件 ≤ 45 行；② 英文页与中文页的侧栏渲染结果与重构前**逐字节一致**（用 `_site` diff 验证）；③ `profile_description` 逻辑保留 |
| P0-8 | **About 正文数据化**：把 `_includes/sections/about.html` 里硬编码的中英文简介搬到 `_data/about.yml`（或并入 `sections.yml`），partial 改为只读数据 | ① `_includes/sections/*.html` 中不再有任何中英文句子；② 修改 `_data/about.yml` 即可改变页面简介；③ 渲染结果与重构前一致 |
| P0-9 | **双语 UI 文案收敛**：新建 `_data/i18n.yml`，把两个 page front matter 里的 `navigation_label / menu_label / menu_close_label / home_label / language_switcher_label / language_target_label / email_label` 按语言分组；`_pages/*.md` 只保留 `permalink / title / seo_title / description / lang / og_locale / navigation / author_profile / redirect_from` | ① 两个 page 的 front matter ≤ 10 行；② 界面文案只存在于 `i18n.yml`；③ 渲染结果一致 |
| P0-10 | **数据字段契约文档**：新增 `CONTENT.md`，逐个数据文件列出字段表（必填/可选/格式/示例）+ 通用规约（日期、排序、emoji、双语成对、id 命名、YAML 转义） | 文档存在且覆盖 `sections / navigation / i18n / authors / about / news / publications / honors / competitions / education` 全部 10 个文件；每条规则可被脚本校验 |
| P0-11 | **数据校验脚本**：新增 `scripts/check-data.py`（零依赖，Python 3 标准库 + PyYAML，或用 Ruby 以避免新依赖——见待确认 Q6） | 覆盖 10 项校验（见 6.3）；对当前数据跑通必须 0 error；故意破坏一条数据（删掉 `text_zh`、写错日期、悬空 `ref`）必须非零退出 |
| P0-12 | **渲染无回归验证脚本**：新增 `scripts/verify.sh`，做 build-before / build-after / `diff -r` 三步，并输出 `main.css` 与 `_site` 体积 | 脚本可运行；在"纯重构"改动上跑出来 diff 为空；在"内容改动"上只 diff 出预期文件 |
| P0-13 | **`_config.yml` 清理**：删除 `include` 中的 `.htaccess` 与 `files`（两者在仓库中不存在）、删除无插件支撑的 `compress_html:` 整块、删除 `keep_files`、删除已删文件对应的 `exclude` 条目、补 `exclude: - deliverables - scripts` | ① `grep -c "htaccess\|files\|compress_html\|keep_files" _config.yml` = 0；② 构建成功且产物文件清单与清理前一致；③ `_site` 中不含 `deliverables/` 与 `scripts/` |
| P0-14 | **修正 `.github/FUNDING.yml`**：`github: RayeRen` 改为 `Ztqing` 或整文件删除 | 文件中不再出现 `RayeRen` |
| P0-15 | **`AGENTS.md` 增补内容规约**：补"内容更新 SOP"章节（6 类更新的入口文件）、指向 `CONTENT.md`、补两条验证命令 | `AGENTS.md` 中有明确指向 `CONTENT.md` 的段落，并写明 `python3 scripts/check-data.py` 与 `bash scripts/verify.sh` |
| P0-16 | **CI locale 对齐**：`.github/workflows/jekyll.yml` 的 build 步骤加上 `LANG/LC_ALL=en_US.UTF-8` | workflow 文件含该 env；CI 不再依赖 runner 默认 locale |

### 4.2 P1 —— 建议做

| ID | 需求描述 | 验收标准 |
| --- | --- | --- |
| P1-1 | **移除 Font Awesome**：删除 `_sass/vendor/font-awesome/`（19 个文件）+ `assets/fonts/fa-*`（15 个文件，2.56 MB），3 个实际用到的图标（map-marker / envelope / github）改为内联 SVG | `main.css` ≈ 52 KB（实测移除 FA import 后 52,461 B）；仓库减 2.56 MB；页面上三个图标视觉不变（截图对比） |
| P1-2 | **移除 susy**：删除 `_sass/vendor/susy/`（70 个文件），把 14 处 susy mixin 调用改写为原生 CSS（`container` → `max-width + margin auto`；`span/prefix/suffix/full` → flex/百分比） | 构建成功；`main.css` 不出现 susy 生成物；桌面/移动两档断点下侧栏与正文宽度与重构前一致（截图 + `_site` CSS 结构 diff） |
| P1-3 | **academicons 二选一**（见 Q2）：保留则只留 `academicons.css` + `woff/ttf` 两个字体文件（删 `academicons.min.css`、`.eot`、`.svg`）；移除则删 `assets/css/academicons.css` + `assets/fonts/academicons.*` 并去掉 `head/custom.html` 的 link | 二选一落地后页面无 404 字体请求；Network 面板 0 个被浪费的字体请求 |
| P1-4 | **重写 README / docs，保留署名**：`README.md` 改为本站维护说明（本地跑、发版、加内容、目录职责），在末尾单独保留对 AcadHomepage / Minimal Mistakes / Font Awesome 的署名段落；`docs/` 改为存放主人自己的维护文档（或删除 `docs/screenshot.png` 394 KB 模板截图） | README 通篇以本站为主体；署名段落完整保留 |
| P1-5 | **`analytics.html` 条件化**：仅当 `site.google_analytics_id` 非空时输出 gtag | `google_analytics_id` 为空时，`_site/index.html` 中不含 `googletagmanager` |
| P1-6 | **插件收敛**：移除 `jekyll-paginate`（无分页）、`jekyll-gist`（无 gist）；`whitelist` 与 `plugins` 对齐并移除 `jemoji` | 构建成功；`whitelist` 与 `plugins` 列表完全一致 |
| P1-7 | **`jekyll-feed` 取舍**（见 Q5）：若确认无订阅者则移除插件与 `feed.xml` | 二选一落地；若保留，`feed.xml` 仍需能构建 |
| P1-8 | **`seo.html` 精简**：删掉引用了不存在的 `site.twitter.username` / `site.facebook` 的分支（第 53–72 行） | 生成 HTML 中不再有空的 twitter/facebook meta |
| P1-9 | **publications 卡片支持无图条目**：`publication-card.html` 加 `{% if publication.image %}` 分支，且 `image` 缺失时不渲染空 `<img>` | 造一条无 image 的数据，构建成功且无 `src=""` 的 img |
| P1-10 | **`permalink` 收敛**：删除 `permalink: /:categories/:title/`（两个 page 均显式指定 permalink，该配置对本站无作用且易误导） | 构建成功；`/` 与 `/zh/` 的 URL 不变 |
| P1-11 | **目录规范化**：`scripts/`（校验脚本）、`docs/`（维护文档）加入 `exclude`；`_data/` 内文件按"结构在前、内容在后"排序并统一头部注释格式 | `exclude` 含两项；`_site` 不含这两目录 |

### 4.3 P2 —— 可选

| ID | 需求描述 | 验收标准 |
| --- | --- | --- |
| P2-1 | 移除 `breakpoint` 依赖（39 处 `@include breakpoint(...)` 改原生 `@media`），清空 `_sass/vendor/` | 构建成功、响应式表现不变 |
| P2-2 | 用 `jekyll-seo-tag` 替换手写 `_includes/seo.html` | 生成的 meta 覆盖 title/description/canonical/og/twitter/hreflang |
| P2-3 | 删除 `_sass/_print.scss`（89 B，仅隐藏 masthead）或保留并补上页面级打印样式 | 二选一 |
| P2-4 | 脱离 `github-pages` meta gem，改为 `jekyll` + 逐个插件，解除版本锁（同时天然消除 gem 主题资源注入） | 构建成功、产物一致；dependabot 可跟踪 bundler |
| P2-5 | 新增 `CHANGELOG.md`（`AGENTS.md` 与 `_config.yml` 已预留该名） | 文件存在并被 exclude |
| P2-6 | 为 publications 增加结构化 `links:` 数组（project / paper / code / bib），替代 `venue_*` 里手拼的 `\|` 链接 | 渲染视觉不变，数据结构更清晰 |
| P2-7 | 加入 `html-proofer` 或等价的链接/图片存在性检查 | 对 `_site` 跑通 0 error |

---

## 五、清理清单（已逐条核实）

> **核实方法**：Grep 全仓检索引用、Read 逐个读文件、`jekyll build` 实测产物、并对可疑删除做了"删掉后重新构建"的对照实验（实验在 `/tmp` 的仓库副本中进行，未改动本项目）。
> **风险等级**：高 = 直接导致构建失败或明显视觉回归；中 = 有可见行为差异、需配套改动；低 = 已确认无人引用、删除无副作用。

### 5.1 确认可删（低风险 / 中风险）

| # | 路径 | 体积 | 删除理由（核实依据） | 删除前需确认 | 风险 |
| --- | --- | --- | --- | --- | --- |
| 1 | `assets/js/main.min.js` | 131,018 B | 内含 jQuery 1.12.4 + greedy-nav + fitVids + Stickyfill + smoothScroll + magnificPopup。① greedy 导航已被 `masthead.js` 原生重实现且后者后加载、覆盖前者；② fitVids 需要 `<video>/<iframe>`，实测生成 HTML 中 0 个；③ magnificPopup 只作用于 `a[href$='.jpg/.png/...]`，实测页面图片链接只有 favicon 的 `<link>`（不是 `<a>`），0 命中；④ Stickyfill 是 `position:sticky` 的老浏览器 polyfill | 确认可接受"锚点跳转由平滑变瞬间"→ 必须由 P0-4 的 CSS 补偿；确认不需要 IE/老 Safari 的 sticky | **中** |
| 2 | `assets/js/_main.js` | 2,934 B | 依赖 fitVids / Stickyfill / smoothScroll / magnificPopup 的 jQuery 版本；已被 `_config.yml` 排除、页面未引用、`_site` 中不出现 | 无 | 低 |
| 3 | `assets/js/plugins/jquery.fitvids.js` | 3,220 B | 同上，无视频 | 无 | 低 |
| 4 | `assets/js/plugins/jquery.greedy-navigation.js` | 1,523 B | 已被 `masthead.js` 原生替代 | 无 | 低 |
| 5 | `assets/js/plugins/jquery.magnific-popup.js` | 45,671 B | 页面无图片灯箱需求 | 无 | 低 |
| 6 | `assets/js/plugins/jquery.smooth-scroll.min.js` | 3,499 B | 由 P0-4 的 CSS 替代 | 与 #1 同时删除 | 低 |
| 7 | `assets/js/plugins/stickyfill.min.js` | 5,672 B | 老浏览器 polyfill | 无 | 低 |
| 8 | `assets/js/vendor/jquery/jquery-1.12.4.min.js` | 97,162 B | 全站无任何 `$()` / `jQuery` 调用（`_includes`、`_layouts`、`_pages` 检索为 0）；`masthead.js` 与 `language-switch.js` 均为原生 JS | 无 | 低 |
| 9 | `assets/js/collapse.js` | 545 B | 依赖 jQuery 与 `.header`/`.container` 类的手风琴；全仓无 `.header`/`.container` 类、无引用。**注意：它未被 `exclude`，目前会随站点发布** | 无 | 低 |
| 10 | `assets/css/collapse.css` | 271 B | 同上配套样式，无引用 | 与 #9 同时删除 | 低 |
| 11 | `assets/css/academicons.min.css` | 4,087 B | `head/custom.html` 只引用 `academicons.css`，`.min` 版全仓无引用 | 无 | 低 |
| 12 | `images/500x300.png` | 1,662 B | 模板占位图，全仓 0 引用（Grep 确认） | 无 | 低 |
| 13 | `_sass/vendor/magnific-popup/`（2 文件） | — | 实测移除 import 后 `main.css` 101,086 → 95,053 B（−6,033 B），构建成功；生成 HTML 中 0 个 `mfp-` 类 | 与 P0-3 一起删（先删 import 再删文件） | 低 |
| 14 | `_sass/_archive.scss` | — | 站点无文章集合/归档页，生成 HTML 中不存在 `archive` 类；文件内 14 处 susy 调用也随之消失 | 无 | 低 |
| 15 | `_sass/_syntax.scss` | — | Rouge 代码高亮样式，124 个选择器，实测生成 HTML 中 0 个 `<code>/<pre>` | 确认站点永不贴代码块（若贴需保留） | 低 |
| 16 | `_sass/_tables.scss` | — | 生成 HTML 中 0 个 `<table>` | 同上 | 低 |
| 17 | `_sass/_forms.scss` | — | 生成 HTML 中 0 个 `<form>/<input>/<select>/<textarea>`；无搜索功能 | 无（`<button>` 的样式由 `_masthead.scss`/`_buttons.scss` 提供） | 低 |
| 18 | `_sass/_buttons.scss` | — | `.btn` 只出现在 `author-profile.html` 第 19 行的**注释**里（`<!-- <button class="btn btn--inverse"> -->`），未渲染 | 无 | 低 |
| 19 | `_sass/_notices.scss` | — | `.notice--danger` 只出现在 `browser-upgrade.html` 的 `<!--[if lt IE 9]>` 条件注释内，现代浏览器不渲染 | 确认放弃 IE9 以下提示 | 低 |
| 20 | `_sass/_footer.scss` | — | 只定义 `.page__footer*`，实测生成 HTML 中 0 个 `<footer>`；其中 `.fas/.fab` 着色规则嵌套在 `.page__footer` 内，**不影响侧栏图标** | 无 | 低 |
| 21 | `_sass/_animations.scss` | — | 只有 `@keyframes intro`，被 `_footer.scss`（将删）、`_masthead.scss`、`_navigation.scss`、`_page.scss` 引用 | **需先确认 `_masthead/_navigation/_page` 里的 `animation: intro` 是否保留**：若保留则保留本文件，改为内联 keyframes 亦可 | 低 |
| 22 | `_config.yml` `include:` 中的 `.htaccess`、`files` | — | 两个路径在仓库中均不存在 | 无 | 低 |
| 23 | `_config.yml` `compress_html:` 整块 + `_layouts/default.html` 的 `layout: compress` | — | `jekyll-compress-html` **未安装**（`Gemfile.lock` 中无此 gem），且仓库无 `_layouts/compress.html` → 整块配置是死的 | 无 | 低 |
| 24 | `_config.yml` `keep_files:`（`.git` / `.svn`） | — | GitHub Actions 构建产物不含 `.git`，无意义 | 无 | 低 |
| 25 | `_config.yml` `whitelist:` 中的 `jemoji` | — | 列在 `whitelist` 但不在 `plugins` 中，实际未启用 | 无 | 低 |
| 26 | `_config.yml` `author:` 块中的 24 个空字段 | — | `bitbucket / codepen / dribbble / flickr / facebook / foursquare / google_plus / keybase / instagram / impactstory / lastfm / linkedin / pinterest / soundcloud / stackoverflow / steam / tumblr / twitter / vine / weibo / xing / youtube / wikipedia / employer`（全为空，从未渲染） | 见 P0-6，整块迁移到 `authors.yml` | 中 |
| 27 | `_includes/author-profile.html` 第 124–218 行（`author__urls_sm` 整块） | — | 与上方 `author__urls` **完全重复**的 30 个字段分支；`.author__urls_sm` 在小屏显示、大屏隐藏，与 `.author__urls` 互补，但内容重复 | 删除后需确认小屏（< 925px）侧栏仍显示图标行 → 若删除则需把该块改为从同一份数据循环渲染 | 中 |
| 28 | `_includes/seo.html` 第 53–72 行（twitter / facebook 分支） | — | 引用 `site.twitter.username`、`site.facebook.*`，`_config.yml` 中均无此配置 → 永不输出 | 无 | 低 |
| 29 | `.github/FUNDING.yml` 的 `github: RayeRen` | — | 指向上游模板作者，赞助按钮指错人 | 改为 `Ztqing` 或删文件 | 低 |
| 30 | `docs/screenshot.png` | 394,126 B | 上游模板的英文站截图；`docs/` 已被 exclude 不发布，但占仓库体积 | 见 P1-4 | 低 |

### 5.2 实测：CSS 瘦身收益（构建对照实验）

| 实验 | 产物 `main.css` | 相对基线 |
| --- | --- | --- |
| 基线 | 101,086 B | — |
| 移除 `vendor/magnific-popup` | 95,053 B | −6,033 B |
| 移除 `archive/syntax/tables/forms/buttons/notices/footer/animations` | 82,840 B | −18,246 B |
| 移除 `vendor/font-awesome`（3 个 import） | 52,461 B | −48,625 B |
| 移除 `print` | 100,997 B | −89 B |
| **P0-3 全部叠加（ magnific + 8 个死 partial + print）** | **28,093 B** | **−73 KB（−72%）** |
| 直接移除 `vendor/susy` | **构建失败** | `Undefined mixin 'border-box-sizing'` |

### 5.3 删除后必须同步的配置项

删除 5.1 第 2–8 项后，`_config.yml` 的 `exclude` 中这三行必须一并删除：
`assets/js/_main.js`、`assets/js/plugins`、`assets/js/vendor`。

删除 5.1 第 13–21 项后，`assets/css/main.scss` 中对应 `@import` 行必须一并删除（**顺序：先删 import，再删文件**，否则构建失败）。

### 5.4 待确认清单（疑似但未 100% 确定，需先验证再删）

| # | 对象 | 疑点 | 如何验证 | 建议 |
| --- | --- | --- | --- | --- |
| D1 | `_site/assets/css/style.css`（76,559 B） | 本地构建凭空产生、线上确认已发布（`curl` 返回 200 / 76,559 B），内容是 Primer CSS（normalize v4.1.1 + 工具类），页面 0 引用。来源：`github-pages` gem 依赖的 `jekyll-theme-primer` 被作为默认主题注入 | `curl -sI https://ztqing.github.io/assets/css/style.css`（已做，200） | **不删文件**（仓库里没有该文件），改用 P0-5：在 `_config.yml` 加 `theme:` 留空。已实测：产物中该消失，且 `index.html` / `zh/index.html` 与改动前**逐字节一致** |
| D2 | `_data/navigation.yml` 中两行注释掉的 section id（`# - invited-talks`、`# - internships`） | 是"未来计划"还是"已废弃" | 询问主人；检查 `_includes/sections/` 下是否有对应文件（**没有**） | 若半年内不打算加这两个 section，删注释；否则保留并补 `sections.yml` 条目 |
| D3 | `_pages/about.md` 的 `redirect_from: [/about/, /about.html]` | 是否有外部链接（简历 PDF、邮件签名、DBLP/Google Scholar 主页链接）指向 `/about/` | ① 在 Google Scholar / DBLP / 简历 PDF 中搜索 `ztqing.github.io/about`；② GitHub 仓库 Insights → Traffic 看历史路径 | **建议保留**（成本 2 行，断链代价高）。只有在明确确认无外部引用后才删，且删除前需确认 `jekyll-redirect-from` 也可一并移除 |
| D4 | `assets/fonts/fa-regular-400.*`（5 个文件，253,897 B） | 页面上只用到 `fas`（solid：map-marker / envelope / graduation-cap / link / key）与 `fab`（brands：github / researchgate），`far`（regular）无任何使用 | 生成 HTML 的 class 中确实**没有 `far`**（已核实：`fa / fab / fas / fa-map-marker / fa-envelope / fa-github / fa-fw`） | 若走 P1-1（整体移除 FA）则全删；若保留 FA，可只删 regular 五件套并去掉 `@import "vendor/font-awesome/regular"`（main.scss 当前也未 import regular，属纯浪费） |
| D5 | `docs/README-zh.md`（3,408 B） | 上游模板作者的中文说明，与 `README.md` 内容重复 | 人工判断 | 见 P1-4：改写成本站维护文档，或删除并在 README 保留署名 |
| D6 | `_config.yml` 的 `permalink: /:categories/:title/` | 两个 page 都显式设了 `permalink`，该全局配置对本站无作用；但若将来新增 page 忘了设 permalink 会产生奇怪 URL | 新增一个测试 page 观察其 URL | 见 P1-10，建议删除（或改 `permalink: pretty` 更直观） |
| D7 | `LICENSE`（MIT，Copyright (c) 2022 Yi Ren） | fork 自上游，版权归模板作者；主人是否要加自己的署名 | 询问主人；法务上 MIT 要求保留原版权声明 | **建议保留原样**（MIT 要求），如需加自己署名可在 README 中另起一段说明，不要改 LICENSE 的 Copyright 行 |
| D8 | `run_server.sh` 的 `bundle exec jekyll liveserve` | 依赖 `hawkins` gem（在 Gemfile 中且已锁定 2.0.5），命令有效；但 GitHub Actions 用的是 `jekyll build` | 本地跑一次 | 保留；另建议 CI 与本地统一用同一命令 |

---

## 六、保留清单（要保留并强化的现有资产）

| 资产 | 现状评价 | 本次如何强化 |
| --- | --- | --- |
| `_data/sections.yml` | **优秀**：section 的单一真源（id/emoji/title_en/title_zh），列表顺序即渲染顺序 | 保留；新增校验：每个 `id` 必须有对应的 `_includes/sections/<id>.html`，且 `navigation.yml` 引用的 id 必须在此表中（P0-11 第 7、8 项） |
| `_data/navigation.yml` | **优秀**：顶栏只列 section id，label 与锚点从 `sections.yml` 解析 | 保留；清理 D2 的注释行 |
| `_data/news.yml / publications.yml / honors.yml / competitions.yml / education.yml` | **优秀**：内容数据化 + `text_en`/`text_zh` 双语 | 保留结构；补字段契约（P0-10）；`publications` 增加无图分支（P1-9）；`news.ref` 增加悬空校验（P0-11） |
| `_includes/render/heading.html / timeline.html / publication-card.html` | **优秀**：三个共享渲染器，section partial 只做参数化调用 | 保留；`publication-card.html` 加 `{% if image %}` 分支（P1-9）；`timeline.html` 的 `date_en`/`date_zh` → 统一为 `date` + 可选 `date_zh`（P0-10） |
| `_includes/sections/*.html`（6 个） | **优秀**：每个 partial 只有 1–2 行 | 保留；`about.html` 改为读数据（P0-8） |
| `_pages/about.md / about-zh.md` 的"纯壳"设计 | **优秀**：只剩 front matter + include 列表 | 保留；front matter 去重到 ≤ 10 行（P0-9） |
| `assets/js/masthead.js`（106 行） | **优秀**：原生 JS，无 jQuery 依赖，实现了响应式 greedy 导航 + 语言切换时保持锚点 + ESC 关闭 + aria 属性 | 保留并作为唯一导航实现；它是删除 `main.min.js` 的前提 |
| `assets/js/language-switch.js`（92 行） | **优秀**：fetch + DOMParser 做无刷新中英切换，popstate 兼容浏览器前进后退 | 保留；与 `masthead.js` 中的 `currentSection()` 存在**重复实现**（两处几乎相同的函数）→ P2 可抽公共函数 |
| `AGENTS.md` | **良好**：Ruby/Bundler 版本、构建命令、locale 坑、commit 规范齐全 | 保留全部；新增"内容更新 SOP"章节（P0-15） |
| `.github/workflows/jekyll.yml` | **良好**：actions 版本新（checkout@v7 / deploy-pages@v5），Ruby 版本取自 `.ruby-version` | 保留；补 locale（P0-16） |
| `.github/dependabot.yml` | **良好**：只跟踪 github-actions，明确说明不跟踪 bundler 的理由 | 保留原样 |
| `_sass/_masthead.scss / _navigation.scss / _sidebar.scss / _page.scss / _base.scss / _reset.scss / _utilities.scss / _mixins.scss / _variables.scss` | 全部有实际命中（生成 HTML 的 class 中有匹配） | 全部保留；其中 susy 调用按 P1-2 改写 |
| `_sass/vendor/breakpoint/` | **仍在重度使用**：39 处 `@include breakpoint(...)`，遍布 8 个 partial | **保留**（P2-1 才考虑替换） |
| `assets/css/main.scss` 末尾的 `.paper-box` / `.badge` / `.anchor` 自定义样式 | 站点真实样式，非模板残留 | 保留；`.paper-box` 的"相邻卡片加分隔线"注释体现了维护者的用心，保留注释 |
| `images/` 的 favicon 六件套 + `site.webmanifest` + `avatar.jpg` + `images/publications/2026-ICASSP-PRISM.webp` | 全部被 `head/custom.html` 或数据文件引用 | 保留 |
| `_includes/head/custom.html` 的 MathJax 引入 | 页面当前无公式，但学术主页随时可能写公式 | **建议保留**（P2 议题）；若要极致精简可改为按 page front matter 开关 |
| `_includes/browser-upgrade.html` | IE9 条件注释，6 字节级成本 | 保留（或随 `_notices.scss` 一起在 P1 清理） |

---

## 七、目标目录结构（供架构师参考）

```
.
├── _config.yml              # 只留：站点元信息 / plugins / exclude / kramdown / defaults
├── _data/                   # ★ 内容唯一真源，AI 只改这里
│   ├── sections.yml         # section 定义与渲染顺序（保留）
│   ├── navigation.yml       # 顶栏（保留）
│   ├── i18n.yml             # ★ 新增：界面文案（导航/按钮/标签）按语言分组
│   ├── authors.yml          # ★ 唯一作者真源（含双语 name/bio/location）
│   ├── about.yml            # ★ 新增：个人简介正文（双语）
│   ├── news.yml             # 保留
│   ├── publications.yml     # 保留
│   ├── honors.yml           # 保留
│   ├── competitions.yml     # 保留
│   └── education.yml        # 保留
├── _includes/
│   ├── sections/            # 每个 section 一个 partial，只做参数化调用（保留）
│   ├── render/              # 共享渲染器（保留）
│   ├── head/                # head.html + custom.html（保留）
│   ├── author-profile.html  # ★ 精简到 ≤ 45 行，数据驱动
│   ├── masthead.html / sidebar.html / scripts.html / seo.html（精简）
├── _layouts/default.html    # 去掉 layout: compress
├── _pages/about.md / about-zh.md   # ★ front matter ≤ 10 行
├── _sass/                   # 9 个自有 partial + vendor/breakpoint（susy/FA 视 P1 决定）
├── assets/
│   ├── css/main.scss        # import 从 23 行降到 ~12 行
│   ├── js/                  # ★ 只剩 masthead.js + language-switch.js
│   └── fonts/               # 视 P1-1/P1-3 决定
├── images/                  # 删除占位图
├── scripts/                 # ★ 新增：check-data + verify（加入 exclude）
├── docs/                    # 主人自己的维护文档（加入 exclude）
├── AGENTS.md                # 工程约定 + 内容 SOP
├── CONTENT.md               # ★ 新增：数据字段契约
└── README.md                # 重写为本站维护说明（保留上游署名）
```

---

## 八、数据字段契约（P0-10 的核心内容，供架构师直接采用）

### 8.1 通用规约

| 规则 | 内容 |
| --- | --- |
| G-1 双语成对 | 任何 `xxx_en` 必须有配对 `xxx_zh`，反之亦然。校验脚本对此零容忍 |
| G-2 日期格式 | `YYYY.MM`；区间用 `YYYY.MM - YYYY.MM` 或 `YYYY.MM - Now`（中文用 `YYYY.MM - 至今`）。禁止 `2026-10`、`2026/10`、`Oct 2026` |
| G-3 排序 | 所有列表**倒序（新的在上）**，新增条目插入到文件顶部 |
| G-4 id 命名 | kebab-case，结构 `<type>-<year>-<slug>`，如 `honor-2026-national-scholarship`、`prism-icassp-2026`。全局唯一 |
| G-5 emoji | 只允许使用 `sections.yml` 中已出现的 emoji；`news` 条目的 emoji 应与其 `type` 对应 section 的 emoji 一致（🏆 荣誉 / 🎉 论文 / 🏅 竞赛 / 🔥 动态） |
| G-6 YAML 转义 | 中文引号 `“”` 可直写；行内表格分隔用的 `\|` 必须转义为 `\\|`；`*` 需转义为 `\\*`（见 publications 的 `authors_zh`） |
| G-7 一条一改 | 一次提交只做一类改动（新增 / 修订 / 删除），便于 `_site` diff 复核 |

### 8.2 `news.yml`

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `date` | ✅ | `YYYY.MM` |
| `text_en` / `text_zh` | ✅ | 一句话新闻 |
| `emoji` | ⭕ | 缺省则按 `type` 自动取 `sections.yml` 中对应 section 的 emoji |
| `type` | ⭕ | 枚举：`honor` \| `publication` \| `competition` \| `project` \| `other` |
| `ref` | ⭕ | 指向 `publications/honors/competitions` 中已存在的 `id`；**填了就必须能在目标文件中找到** |

### 8.3 `publications.yml`

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | ✅ | 唯一，被 `news.ref` 引用 |
| `badge` | ✅ | 右上角标签，如 `ICASSP 2026` |
| `title` | ✅ | 论文标题（中英共用，不翻译） |
| `authors_en` / `authors_zh` | ✅ | Markdown 行内；本人用 `**Tongqing Zhu**`；通讯标记写作 `\\*` |
| `venue_en` / `venue_zh` | ✅ | 可含 Markdown 链接；多个链接用 `\\|` 分隔 |
| `summary_en` / `summary_zh` | ✅ | 一句话摘要 |
| `image` | ⭕ | 缺则卡片只渲染文字（P1-9 后支持） |
| `image_width` / `image_height` | 条件必填 | 有 `image` 时必填，避免布局抖动 |
| `image_alt_en` / `image_alt_zh` | 条件必填 | 有 `image` 时必填 |

### 8.4 `honors.yml` / `competitions.yml`

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `date` | ✅ | `YYYY.MM` |
| `id` | ✅ | 唯一，被 `news.ref` 引用 |
| `text_en` / `text_zh` | ✅ | |

### 8.5 `education.yml`

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `date` | ✅ | 如 `2024.09 - Now` |
| `date_zh` | ⭕ | 仅当中文写法不同（`- 至今`） |
| `text_en` / `text_zh` | ✅ | |

> 注：`timeline.html` 当前为英文取 `date_en` 并 fallback 到 `date`，但数据里从未出现过 `date_en`。契约统一为 `date` + 可选 `date_zh`，避免双写法。

### 8.6 `authors.yml`（P0-6 后的形态）

```yaml
tongqing_zh:
  name_en: "Tongqing Zhu"
  name_zh: "朱同庆"
  avatar: "/images/avatar.jpg"
  bio_en: "Xinjiang University"
  bio_zh: "新疆大学"
  location_en: "Urumqi, China"
  location_zh: "中国，乌鲁木齐"
  email: "zhutongqing01@stu.xju.edu.cn"
  github: "Ztqing"
  googlescholar:   # 留空即不渲染，未来填 URL 即自动出现图标
  dblp:
  orcid:
  researchgate:
```

两个 page 均设 `author: tongqing_zh`，彻底消除 `site.author` 这一份。

---

## 九、验收与自证手段（P0-11 / P0-12）

### 9.1 `scripts/check-data.py` 的 10 项校验

1. 所有 `_data/*.yml` 可被 YAML 解析；
2. 必填字段齐全（按第 8 节契约）；
3. `*_en` 与 `*_zh` 严格成对；
4. `date` 字段匹配 `^\d{4}\.\d{2}( - (\d{4}\.\d{2}|Now|至今))?$`；
5. `news.ref` 能在 `publications/honors/competitions` 中找到同 `id`（无悬空引用）；
6. `id` 在 `publications/honors/competitions` 中全局唯一；
7. `sections.yml` 的 `id` 与 `_includes/sections/<id>.html` **双向一一对应**；
8. `navigation.yml` 引用的每个 id 都在 `sections.yml` 中；
9. `publications.image` 指向的文件在 `images/` 下真实存在；
10. 每个列表按 `date` 倒序。

> 退出码 0 = 通过，非 0 = 失败并打印具体文件与行号。**AI 每次内容改动后必须先跑它。**

### 9.2 `scripts/verify.sh` 的三步

```bash
# 1) 基线：切到 HEAD 构建
git stash -u && LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 bundle exec jekyll build -d /tmp/_site_before
git stash pop
# 2) 当前：构建
LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 bundle exec jekyll build -d /tmp/_site_after
# 3) 比对
diff -r /tmp/_site_before /tmp/_site_after
```

- 纯重构改动 → 除预期文件（如 `main.css`、`assets/js/*`）外 diff 必须为空；
- 内容改动 → 只允许 `/`、`/zh/`、`feed.xml`、`sitemap.xml` 出现差异，且差异内容可被逐条解释；
- 同时输出 `main.css` 与 `_site` 体积，便于确认"确实变轻了"。

> 补充：`AGENTS.md` 已有"build 前后 diff `_site`"的建议，本脚本把它固化成一条命令，让 AI 无需自己拼。

---

## 十、待确认问题（需用户拍板）

| # | 问题 | 选项 | **推荐** | 理由 |
| --- | --- | --- | --- | --- |
| Q1 | **jQuery 全家桶（`main.min.js`，131 KB）是否整体删除？** 删除后锚点跳转不再平滑（可用 CSS 补偿），老浏览器失去 sticky | A. 整体删除 + CSS 平滑滚动补偿（P0-4）  B. 保留 | **A** | `masthead.js` 已原生实现了同样的导航逻辑且更好（支持 `data-nav-order` 排序、ESC 关闭、语言切换保锚点）；fitVids / magnificPopup 在本站 0 命中；jQuery 1.12.4 是 2016 年的版本，留着是安全与体积双重负担。省 131 KB + 1 个 HTTP 请求 |
| Q2 | **academicons 还要不要？**（`academicons.css` 5.6 KB + 4 个字体 276 KB） | A. 保留精简版（只留 css + woff/ttf），并保留 `dblp / orcid / googlescholar / researchgate` 四个字段  B. 整体删除，学术链接改用文字/内联 SVG | **A** | 学术主页迟早要挂 DBLP / ORCID / Google Scholar，academicons 是这套图标的事实标准，删了以后要加回来成本更高。当前 4 个 `ai-*` 分支确实只在空字段上，属于"预留而非残留"；同时必须删掉 `.min.css`（全仓无引用）与 `.eot`/`.svg`（现代浏览器用不到） |
| Q3 | **Font Awesome 是否移除，改内联 SVG？** | A. 移除（P1-1）：`main.css` 101 KB → 52 KB，仓库 −2.56 MB  B. 保留 | **A（但放 P1）** | 全站只用了 3 个图标（map-marker / envelope / github），为 3 个图标加载 3 套字体（solid+brands+regular，2.56 MB）与 48 KB CSS 极度不划算。但这是"有可见视觉差异"的改动，必须在 P0 的零回归工作全部完成、截图基线建立之后再单独做，故排 P1 |
| Q4 | **`docs/` 与 `README` 里的模板原作者内容怎么处理？** | A. 重写为本站维护说明，末尾保留上游署名段落  B. 原样保留  C. 全删 | **A** | 现在的 README 是"如何 fork 模板"的说明（还挂着 RayeRen 的 star/fork badge），对主人毫无用处；但 MIT 与上游致谢必须保留。LICENSE 的 `Copyright (c) 2022 Yi Ren` **建议不动**（MIT 要求保留原版权声明） |
| Q5 | **`jekyll-redirect-from` 与 `/about/`、`/about.html` 的历史重定向是否保留？** | A. 保留  B. 删除 | **A** | 成本极低（2 行 + 一个已装的插件），但断链代价高：简历 PDF、邮件签名、Google Scholar 个人链接都可能指向 `/about/`。只有在明确确认无外部引用后才可删，届时 `jekyll-redirect-from` 也可一并移除 |
| Q6 | **`jekyll-feed`（`feed.xml`）是否保留？** 站点无博客，`feed.xml` 里 0 条内容 | A. 移除  B. 保留 | **B（保留）** 除非主人确认无订阅者 | 移除会直接让 `/feed.xml` 变 404；若有人通过 RSS 阅读器订阅了（哪怕现在为空），断掉会静默失败。建议保留，留到 Q5 之后再二次确认 |
| Q7 | **校验脚本用什么语言？** | A. Python 3 + PyYAML（`scripts/check-data.py`）  B. Ruby（复用已装的 `psych`，零新依赖）  C. 纯 Shell + `ruby -ryaml` | **C / B** | 项目已经锁定 Ruby 3.4 + Bundler，引入 Python 依赖会让"AI 能一键跑校验"打折扣（需额外确认 PyYAML 是否安装）。**推荐用 Ruby 写**（`require "yaml"` 原生可用），或纯 Shell 调 `ruby -ryaml -e`；若主人本机 Python 环境稳定，Python 版本可读性更好 |
| Q8 | **About 段落（个人简介）是否拆成独立数据文件？** | A. 拆到 `_data/about.yml`  B. 并入 `sections.yml` 的 about 条目加 `text_en/text_zh` | **A** | `sections.yml` 的定位是"section 的结构定义"，往里塞正文会混淆职责；独立 `about.yml` 语义清晰，也便于将来扩展成多段（研究兴趣/当前方向） |
| Q9 | **是否现在就为 Google Scholar / DBLP / ORCID 预留字段？** | A. 预留（填空值，填了才渲染）  B. 不预留，将来再加 | **A** | 硕士阶段这些几乎必然会填；预留字段的成本是 5 行 YAML + 数据驱动循环，不预留的成本是将来又要改模板。这与"删掉 30 个空社交字段"不矛盾：**删的是"永远用不到的社交平台"，留的是"学术主页必备的学术档案"** |
| Q10 | **中英双语机制是否重构？** 现在是 `page.lang == 'zh-CN'` 散落在 4 个模板里 | A. 保持现状，只收敛文案到 `i18n.yml`  B. 抽 `lang` 变量 + 统一取值 helper | **A（P0）/ B（P2）** | 现状只有 4 处 if/else（`heading.html`、`timeline.html`、`publication-card.html`、`about.html`），可读尚可；P0 优先做影响更大的数据层收敛（i18n.yml + authors 双语），把模板层抽象放 P2，避免过度设计 |
| Q11 | **是否接受"侧栏小屏图标行"（`author__urls_sm`）与"大屏列表"合并为同一份数据渲染？** | A. 合并（删掉重复的 95 行，改为循环两次）  B. 保留两份 | **A** | 两份内容完全重复，是"改一处漏一处"的典型隐患；合并后 `author-profile.html` 可从 220 行降到 ≤ 45 行 |
| Q12 | **`deliverables/` 目录（本文档所在位置）如何处理？** | A. 加入 `_config.yml` 的 `exclude`  B. 评审结束后删除整个目录 | **先 A，最终 B** | **已实测**：`deliverables/` 下没有 front matter 的 `.md` 会被 `jekyll-optional-front-matter` 渲染成公开页面并进 sitemap。因此**在目录存在的期间必须先加 `exclude`**；评审结束后建议移出仓库或删除，让仓库只留站点本身 |

---

## 十一、交付前必做的一件事

`deliverables/software-company/*.md` 没有 YAML front matter，**实测会被 Jekyll 渲染成公开页面**（`/deliverables/software-company/homepage-refactor-PRD-2026-10-15/index.html`）并写入 sitemap。

因此在本目录存在于仓库期间，`_config.yml` 的 `exclude` 必须增加：

```yaml
exclude:
  - deliverables
  - scripts
```

（`scripts/` 同理，P0-13 已包含此项。）
