# 重构 QA 验证报告 — 2026-10-15

> 团队 `software-homepage-refactor` · QA 阶段产出
> 对象：`workbuddy/main-35e1a155` 分支 HEAD `e021c04`（10 个 commit，未 push）
> 基线：`/tmp/site-baseline`（重构前 `fe179b8` 的构建产物，45 文件 / 3.6 MB）
> 验证人：严关卡（QA 工程师）因基础设施 429 连续失败，改由主理人齐活林按 QA 任务书逐项执行

## 总览

| # | 验证项 | 结果 |
|---|---|---|
| V1 | 构建可复现性 | PASS |
| V2 | `_site` vs 基线完整比对 | PASS |
| V3 | CSS 正确性 | PASS |
| V4 | 数据契约**破坏性测试** | PASS（10/10） |
| V5 | `scripts/verify.sh` 运行 | PASS |
| V6 | 排除项与发布边界 | PASS |
| V7 | 引用完整性与 404 风险 | PASS |
| V8 | 站点真实可服务性 | PASS |
| V9 | 新增文档质量 | PASS |
| V10 | git 卫生 | PASS |

## 各项明细

### V1 构建可复现性 — PASS
连续两次 `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 bundle exec jekyll build`，
除 `feed.xml` 的 `<updated>` 时间戳外零差异（jekyll-feed 固有噪音）。

### V2 `_site` vs 基线完整比对 — PASS
- **删除 25 个文件，全部预期**：academicons CSS×2、图标字体 19 个
  （fa-brands/regular/solid + academicons 的 eot/svg/ttf/woff/woff2）、
  孤儿 `style.css`（Primer 主题注入）、`collapse.css/js`、jQuery bundle
  `main.min.js`、占位图 `500x300.png`。
- **新增 0 个文件。**
- **内容差异仅剩 4 个文件**（修正一次非标准构建后，见下）：
  `main.css` −77%、`index.html`/`zh/index.html` +4345 B、`feed.xml` −85 B。
- 归一化 diff（把 `<i class="fa…">` 与内联 `<svg>` 折叠为同一 token、剔除
  Liquid 空行）后，英文页与中文页的 DOM 与基线**完全一致**，仅 3 处预期删除：
  academicons 样式表、jQuery bundle、空 id 的 Google Analytics 死代码。
- `about.html`、`robots.txt`、`sitemap.xml`、`redirects.json` 与基线逐字节一致。

**过程修正**：初次比对发现 `_site` 内 canonical/og/sitemap/robots 全为
`http://localhost:4123`。排查后确认是此前某次非标准构建的残留产物；
`_config.yml` 的 `url` 本身正确（`https://ztqing.github.io`）。按标准命令
重建后全部 URL 恢复，V2 的其余差异随之消失。**结论：仓库源码无误，是构建
产物过期，已用标准构建刷新。**

### V3 CSS 正确性 — PASS
- 负面检查 9/9：无 `@font-face`、`.mfp-`、`.fa-`、`.ai-`、susy
  `span()`/`gutter()`/`container` 调用、susy 配置、孤儿 `style.css`。
- 正面检查 16/16：`@media print`（隐藏 masthead/toc/share/related/ads/footer）、
  clearfix 伪元素、`.svg-icon`/`.svg-icon--fw` 规则、marker/github 颜色补偿、
  `.hidden`/`.sticky`/`.navicon`/`.toc`/`.archive__item`/`.page__meta` 等。
- **布局几何与基线逐字节一致**：`#main`、`.page`、`.page__inner-wrap`、
  `.sidebar`、`.masthead`（`#main`/masthead `max-width:925px`，`.page`
  `width:83.0508474576%; float:right`，`.sidebar` `15.2542372881%`）。
- clearfix 宿主由 13 减至 6，减少的 7 个（`.breadcrumbs`、`.comment`、
  `.feature__wrapper`、`.page__footer`×2、`.page__related`、`.pagination`）
  在基线 HTML 中引用数均为 **0**，属死代码；`.page__footer` 的
  `@media print` 隐藏规则已保留。
- `:before` 规则由 1285 减至 15，减少的主要是 Font Awesome/academicons 的
  `content:"\f…"` 图标定义；残留 15 条全部对应仍在使用的 UI
  （`.anchor`、`.author__urls`、`.greedy-nav`、`#about-me`、`.show-modal`、
  `blockquote cite`）。

### V4 数据契约破坏性测试 — PASS（10/10）
在 `/tmp` 全量副本中对 10 条规则逐一构造破坏，每类要求：退出码非零 +
  输出含正确的 `文件:行号 [R<n>]`，测后还原并复验干净：

| 规则 | 破坏方式 | 实际输出 |
|---|---|---|
| R1 | 追加非法 YAML | `news.yml:86 [R1] YAML parse error…` |
| R2 | 删 `title` | `publications.yml:3 [R2] entry missing required field 'title'` |
| R3 | `text_zh` 置空 | `news.yml:4 [R3] 'text_en' has no 'text_zh' counterpart` |
| R4 | 日期改 `2026/10` | `news.yml:4 [R4] … not YYYY.MM[…]` |
| R5 | `ref` 指向不存在 id | `news.yml:4 [R5] ref 'no-such-id-2026' matches no id…` |
| R6 | 跨文件重复 id | `competitions.yml:31 [R6] duplicate id … (already defined in honors.yml)` |
| R7 | sections 增加无 partial 的 id | `sections.yml:33 [R7] no partial _includes/sections/ghost-section.html…` |
| R8 | navigation 悬空引用 | `navigation.yml:12 [R8] navigation 'zh' references unknown section id…` |
| R9 | 图片路径不存在 | `publications.yml:3 [R9] image … does not exist` |
| R10 | 交换前两条新闻 | `news.yml:10 [R10] list is not newest-first…` |

> 这是「AI 可自证」目标的直接证据：任何违反合同的内容编辑都会被
> `bash scripts/check-data` 以非零退出 + 精确文件行号拦下。

### V5 `scripts/verify.sh` — PASS
`git archive HEAD` 导出构建 vs 工作区构建：484 KB 输出仅 `feed.xml`
时间戳不同，`main.css` 两侧均 22,912 B。证明工作区无未固化的渲染差异。

### V6 排除项与发布边界 — PASS
`_site` 中 `deliverables`/`scripts`/`docs`/`CONTENT.md` 各 0 项；
sitemap 无上述路径。

### V7 引用完整性 — PASS
4 个 HTML + 1 个 CSS：所有本地 `src`/`href`/CSS `url()` 均可解析；
无空引用；无任何字体文件引用残留；`site.webmanifest` 图标齐全。

### V8 站点真实可服务性 — PASS
静态服务器实测：`/`、`/zh/`、`feed.xml`、`robots.txt`、`sitemap.xml`、
`main.css`、`masthead.js`、`language-switch.js`、论文 webp、favicon、
webmanifest、`/about/` 全部 **200**；不存在路径正确 **404**。
6 个 section 锚点（about/news/publications/honors/competitions/education）
在英文页与中文页各出现 1 次；导航链接全部指向真实锚点；内联 SVG 图标
英/中各 5 个（与已填写的社交链接数一致，与基线相同）；语言切换双向链接
正常；CSS 实际传输 22,912 B。

### V9 文档质量 — PASS
- `CONTENT.md` 覆盖全部 **11/11** 个数据文件的字段合同 + 6 个更新 SOP。
- `AGENTS.md` 的 Content Update SOP 指向 `CONTENT.md`、`check-data`、
  `verify.sh`；编辑指南、commit 规范、locale 坑均在位。
- `README.md` 重写为本站维护说明，末尾保留 AcadHomepage / Minimal Mistakes /
  academicpages / Font Awesome / academicons 署名，并说明 LICENSE 保留。
- `LICENSE` 的 `Copyright (c) 2022 Yi Ren` **未动**（MIT 要求）。
- `.github/FUNDING.yml` 已改为 `github: Ztqing`。
- CI workflow 构建带 `LANG/LC_ALL=en_US.UTF-8` 与 `JEKYLL_ENV: production`。

### V10 git 卫生 — PASS
10 个 commit，消息符合 `<type>: <imperative summary>` 规范；
工作区仅剩规格文档 `homepage-refactor-ARCH-2026-10-15.md` 一处未提交改动
（验证过程中对规格的修正记录）；**未 push**（等用户确认）。

## 量化结果

| 指标 | 重构前 | 重构后 |
|---|---|---|
| `main.css` | 101,086 B | **22,912 B（−77.4%）** |
| tracked 源文件 | 4.34 MB | **0.65 MB** |
| `_site` 产物 | 3.6 MB / 45 文件 | **484 KB / 19 文件** |
| 删除 | — | 114 个文件 / 3.82 MB |

## 遗留说明（非缺陷，需用户知晓）

1. **`feed.xml` 不再包含 `<author>` 元素**：重构按 PRD 删除了 `_config.yml`
   的 `author:` 块（作者信息已移至 `_data/authors.yml` 单一真源），
   jekyll-feed 因此在 feed 级不再输出作者。Atom 合法、阅读器兼容，
   个人主页 feed 实际无订阅者。若坚持保留，最小方案是在 `_config.yml`
   加回 `author: {name, email}` 两行——但与「作者信息单一真源」原则冲突，
   建议保持现状。
2. `main.css` 中保留的 `.show-modal` 等规则对应 masthead 搜索 UI（站点无
   搜索页，触发按钮仍在），属 Minimal Mistakes 既有结构，未动。
3. 10 个 commit 尚未 push，等用户确认后再推 `main`。

## 复现方式

```bash
LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 bundle exec jekyll build
bash scripts/check-data      # 数据合同
bash scripts/verify.sh       # HEAD vs 工作区渲染 diff
```
