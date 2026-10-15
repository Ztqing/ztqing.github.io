# 个人主页重构 · 实施规格（ARCH）

| 项 | 内容 |
| --- | --- |
| 文档日期 | 2026-10-15 |
| 作者 | 主理人齐活林（综合产品经理 PRD + 技术核实结果） |
| 上游 | `deliverables/software-company/homepage-refactor-PRD-2026-10-15.md` |
| 下游 | 工程师寇豆码按本规格实施；QA 严过关按第七节验证 |
| 基线产物 | `/tmp/site-baseline`（45 文件 / 3.6 MB，构建于 `fe179b8`） |

> **关于本文档的来历**：架构师高见远两次因基础设施故障（429 队列超时）未能产出设计文档。本规格由主理人基于 PRD 与一轮独立技术核实综合而成，所有关键数值均经**本机构建实测**验证（见第二、四节）。
>
> **与 PRD 的差异（均已在核实中确认，按更准确的事实执行）**：
> 1. susy 活调用不是 14 处而是 **8 处**——`_navigation.scss` 的 `.breadcrumbs`/`.pagination`、`_utilities.scss` 的 `.wrapper`、`_page.scss` 的 `.page__comments` 经核实为死代码，整块删除后 susy 调用随之消失。
> 2. susy 替换值**不用 PRD 的估算**（80% / 16.6667% / 4.1667%），改用从 `/tmp/site-baseline/assets/css/main.css` 提取的**实测精确值**（83.0508474576% / 15.2542372881% / 4.2372881356%）。实测与估算差距达 3 个百分点，用估算会导致侧栏与正文错位。
> 3. academicons **保留**（CSS 与字体匹配，`ai-dblp` 等类确实存在），但其图标改为 SVG 提取，因此 `academicons.css` + 全部字体文件**删除**，仓库少 276 KB。
> 4. Font Awesome 图标共 **11 个**（FA solid 5 + FA brands 2 + academicons 4），比 PRD 预估的 6 个多。SVG path 已由脚本从字体文件直接提取，几何与原件一致（`map-marker` 的 `viewBox="0 0 384 512"` 与 Font Awesome 官方 SVG 完全相同）。
> 5. `_sass/_animations.scss` **保留**——`_masthead.scss` 的 `.masthead` 用了 `animation: intro`，删除会丢入场动画。

---

## 一、目标与边界

### 1.1 目标

| # | 目标 | 衡量 |
| --- | --- | --- |
| G1 | 仓库与产物同时变轻 | 源文件从 4.8 MB 降到 ≤ 1.5 MB；`main.css` 从 101,086 B 降到 ≤ 32 KB |
| G2 | 内容更新零模板改动 | `_includes/sections/*.html` 与 `_includes/render/*.html` 中不出现任何正文文案 |
| G3 | AI 可自证 | `scripts/check-data` + `scripts/verify.sh` 均可执行，非零退出码即失败 |
| G4 | 结构可理解 | `AGENTS.md` + `CONTENT.md` 覆盖目录职责、数据契约、更新 SOP |
| G5 | 零回归 | 除预期文件外 `diff -r` 为空（见第七节） |

### 1.2 边界（明确不做）

- **不改视觉设计**：配色、字体、间距、响应式断点全部保持现状。
- **不换框架**：仍是 Jekyll + github-pages gem（GitHub Pages 约束）。
- **不动** `assets/js/masthead.js`（106 行，原生 JS 实现的 greedy 导航 + ESC + aria）与 `assets/js/language-switch.js`（92 行，fetch + DOMParser 无刷新切换）。
- **不动** `_sass/_masthead.scss`、`_navigation.scss`、`_sidebar.scss`、`_page.scss`、`_base.scss`、`_reset.scss`、`_utilities.scss`、`_variables.scss`、`_mixins.scss` 的既有规则（只做本规格列出的删除与替换）。
- **不动** `assets/css/main.scss` 末尾的 `.paper-box` / `.badge` / `.anchor` / `h1:before` 自定义样式（站点真实样式）。
- `_sass/vendor/breakpoint/` **保留**（39 处 `@include breakpoint(...)` 仍在使用）。
- `jekyll-redirect-from` + `/about/`、`/about.html` 重定向**保留**（防外部断链）。
- `jekyll-feed` **保留**（`/feed.xml` 不能 404）。
- `LICENSE` 的 `Copyright (c) 2022 Yi Ren` **不动**（MIT 要求保留原版权声明）。

---

## 二、susy → 原生 CSS 替换表（11 处，实测精确值）

> **数值来源**：`/tmp/site-baseline/assets/css/main.css`（susy 实际生成物）。**不要**改用 PRD 里的估算值。
>
> susy 配置（`_sass/_variables.scss:131-146`）：`$susy: (columns: 12, column-width: 120px, gutters: 1/4, math: fluid, output: float, gutter-position: after, container: $large)`。总栅格宽 = 12×120 + 11×30 = **1770px**，所有百分比以此为分母。
>
> **保留项**：`@include clearfix` 是 `_sass/_mixins.scss` 里的自定义 mixin（生成 `:after{content:" ";display:block;clear:both}`），**不是 susy，不要动**。
>
> `_variables.scss:108` 的 `@include breakpoint-set("to ems", true)` 属于 breakpoint 库（保留），不要动。

| # | 文件:行 | 选择器上下文 | 原调用 | 替换为 |
| --- | --- | --- | --- | --- |
| S1 | `_sass/_page.scss:6` | `#main` | `@include container;` | `max-width: 925px; margin-left: auto; margin-right: auto;`<br>（**不要**加 `clear: both`——`@include clearfix` 的 mixin 自身会在父规则 emit `clear: both`，见 `_sass/_mixins.scss`；再加就重复） |
| S2 | `_sass/_page.scss:21` | `.page`（`@include breakpoint($large)` 内） | `@include span(10 of 12 last);` | `width: 83.0508474576%; float: right; margin-right: 0;` |
| S3 | `_sass/_page.scss:22` | 同上 | `@include prefix(0.5 of 12);` | `padding-left: 4.2372881356%;` |
| S4 | `_sass/_page.scss:23` | 同上 | `@include suffix(0 of 12);` | `padding-right: 0;` |
| S5 | `_sass/_page.scss:27` | `.page .page__inner-wrap` | `@include full();` | `clear: both; width: 100%; float: left; margin-left: 0; margin-right: 0;` |
| S6 | `_sass/_page.scss:32` | `.page__inner-wrap .page__content, .page__meta, .page__share` | `@include full();` | 同 S5 |
| S7 | `_sass/_sidebar.scss:17` | `.sidebar`（`@include breakpoint($large)` 内） | `@include span(2 of 12);` | `width: 15.2542372881%; float: left; margin-right: 1.6949152542%;` |
| S8 | `_sass/_masthead.scss:17` | `.masthead__inner-wrap` | `@include container;` | `max-width: 925px; margin-left: auto; margin-right: auto;`<br>（同 S1，不加 `clear: both`） |
| S9 | `_sass/_page.scss:399` | `.page__related`（`@include breakpoint($large)` 内） | `margin-left: span(2.5 of 12);` | `margin-left: 21.186440678%;` |
| S10 | `_sass/_sidebar.scss:59` | `.sidebar__right`（`@include breakpoint($large)` 内） | `margin-left: span(0.5 of 12);` | `margin-left: 2.5423728814%;` |
| S11 | `_sass/_utilities.scss:163` | `.full`（`@include breakpoint($large)` 内） | `margin-right: -1 * span(2.5 of 12);` | `margin-right: -19.4915254237%;` |

> S9–S11 是二轮技术核实补充发现的（初版规格只列了 S1–S8）。此外实施中发现第 12 处：`border-box-sizing`（来自 susy 依赖），已按 susy 展开式内联，编译产物与基线一致。这三个选择器（`.page__related` / `.sidebar__right` / `.full`）在当前页面均 0 渲染，但**susy 函数调用必须替换掉**，否则删除 susy 库会构建失败。实施时请先 Read 每处确认实际语法（可能是 `@include pre(...)` 或函数写法），按等价数值替换。

**宽度自检公式**（实施后请心算核对）：`.sidebar` 15.2542372881% + `.sidebar` margin-right 1.6949152542% + `.page` 83.0508474576% = 100.0000000009% ≈ 100%。三者并排铺满一行，与重构前一致。

**替换后的 `_page.scss` 第 19-34 行应读作**：

```scss
.page {
  @include breakpoint($large) {
    width: 83.0508474576%;
    float: right;
    margin-right: 0;
    padding-left: 4.2372881356%;
    padding-right: 0;
  }

  .page__inner-wrap {
    clear: both;
    width: 100%;
    float: left;
    margin-left: 0;
    margin-right: 0;

    .page__content,
    .page__meta,
    .page__share {
      clear: both;
      width: 100%;
      float: left;
      margin-left: 0;
      margin-right: 0;
    }
  }
}
```

**删除 susy 依赖**：完成 S1–S8 后，从 `assets/css/main.scss` 删除 `@import "vendor/susy/susy";`（第 16 行），并删除整个 `_sass/vendor/susy/` 目录（约 70 个文件）。

**注意**：`.page__inner-wrap` 与 `.page__content` 的 `@include full()` **不在 media query 内**，是全局规则；替换后不要把它们放进 `@include breakpoint($large)`。

---

## 三、死代码删除清单

### 3.1 整文件删除（低风险）

| 路径 | 体积 | 依据 |
| --- | --- | --- |
| `assets/js/main.min.js` | 131,018 B | 自包含 jQuery 包；`masthead.js` 已原生重实现 greedy 导航且后加载覆盖它；页面 0 个 `<video>/<iframe>`（fitVids 无目标）、0 个图片灯箱链接（magnificPopup 无目标） |
| `assets/js/_main.js` | 2,934 B | 已被 `_config.yml` exclude，页面未引用 |
| `assets/js/plugins/`（5 文件） | 59,585 B | 同上，源码副本 |
| `assets/js/vendor/jquery/jquery-1.12.4.min.js` | 97,162 B | 全站无任何 `$()`/`jQuery` 调用（`_includes`/`_layouts`/`_pages` 检索为 0） |
| `assets/js/collapse.js` | 545 B | 依赖 jQuery 与 `.header`/`.container` 类，全仓 0 引用，**且未被 exclude、当前会发布上线** |
| `assets/css/collapse.css` | 271 B | 同上配套 |
| `assets/css/academicons.css` | 5,583 B | 改 SVG 后不再需要（**注意**：它提供 `.ai-dblp` 等 73 个类，但页面 0 次使用；CSS 与字体匹配，属"可用但未用"） |
| `assets/css/academicons.min.css` | 4,087 B | 0 引用 |
| `images/500x300.png` | 1,662 B | 模板占位图，0 引用 |
| `_sass/vendor/magnific-popup/`（2 文件） | — | 实测移除 import 后 `main.css` 101,086 → 95,053 B，构建成功；生成 HTML 0 个 `mfp-` 类 |
| `_sass/vendor/susy/`（约 70 文件） | — | S1–S8 完成后删除 |
| `_sass/vendor/font-awesome/`（19 文件） | — | 改 SVG 后删除 |
| `_sass/_archive.scss` | — | 站点无文章集合，0 个 `archive__*` 类 |
| `_sass/_syntax.scss` | — | 0 个 `<code>/<pre>` |
| `_sass/_tables.scss` | — | 0 个 `<table>` |
| `_sass/_forms.scss` | — | 0 个 `<form>/<input>/<select>/<textarea>` |
| `_sass/_buttons.scss` | — | `.btn` 只出现在 `author-profile.html:19` 的 HTML 注释里，未渲染 |
| `_sass/_notices.scss` | — | `.notice--danger` 只出现在 `browser-upgrade.html` 的 IE9 条件注释内；`.page__content .notice h4` 等规则随 `_notices.scss` 一并消失，页面 0 个 `.notice` 元素（仅条件注释文本，现代浏览器不渲染） |
| `_sass/_footer.scss` | — | 0 个 `<footer>`、0 个 `.page__footer*`。**注意**：其中 `.fas`/`.fab` 着色规则删除后侧栏图标颜色会变，必须补第五节 R2 的补偿规则 |
| `assets/fonts/` 整体（19 文件） | **2.82 MB** | 改 SVG 后整目录删除。分项：fa-solid-900 168,070 B、fa-brands-400 126,192 B、fa-regular-400 253,897 B（纯浪费，`main.scss` 未 import regular、页面 0 个 `far`）、academicons 四件套 276,509 B |
| `docs/screenshot.png` | 394,126 B | 上游模板英文站截图 |

### 3.2 保留但易误删

| 文件 | 理由 |
| --- | --- |
| `_sass/_animations.scss` | `_masthead.scss:10` 的 `.masthead` 用 `animation: intro 0.3s both`；`_navigation.scss`、`_page.scss` 亦有 `intro` 引用。删除会丢入场动画 |
| `_sass/_print.scss` | 422 B，隐藏 masthead；成本极低，保留 |
| `_sass/vendor/breakpoint/` | 39 处 `@include breakpoint(...)` 仍在使用 |
| `_includes/browser-upgrade.html` | IE9 条件注释；保留（随 `_notices.scss` 删除后该提示在 IE 下无样式，可接受） |

### 3.3 死代码块删除（用锚点文本定位，不要用行号——行号会因前面的编辑漂移）

以下顶层 SCSS 块在生成 HTML 中 0 命中，整块删除（含其上的注释头）：

| 文件 | 块起始锚点 | 说明 |
| --- | --- | --- |
| `_sass/_navigation.scss` | `/*\n   Breadcrumb navigation links` | 删除 `.breadcrumbs { ... }` 整个顶层块 |
| `_sass/_navigation.scss` | `/*\n   Post pagination navigation links` | 删除 `.pagination { ... }` 整个顶层块 |
| `_sass/_utilities.scss` | `.wrapper {` | 删除该规则（含上方空行） |
| `_sass/_page.scss` | `/*\n   Comments` | 删除从该注释头到文件末尾的整块（`.page__comments` / `.page__comments-title` / `.page__comments-form` / `.comment` / `.comment__date` / `.comment__reply` 等），**删除前先 Read 文件末尾确认块边界，勿删到 `.page__footer` 之外的活规则** |

> 实施建议：用 Python 花括号配对脚本删除顶层块，比手工数花括号可靠。示例：
> ```python
> # 删除指定顶层选择器所在的整个块（含其上方紧邻的注释头）
> import re, sys
> path, anchor = sys.argv[1], sys.argv[2]
> src = open(path).read()
> i = src.index(anchor)
> # 回退到注释头起点
> head = src.rfind('/*', 0, i)
> start = head if head != -1 else i
> j = src.index('{', i)
> depth = 0
> for k in range(j, len(src)):
>     if src[k] == '{': depth += 1
>     elif src[k] == '}':
>         depth -= 1
>         if depth == 0:
>             open(path, 'w').write(src[:start] + src[k+1:].lstrip('\n'))
>             break
> ```

---

## 四、图标方案（11 个 SVG）

### 4.1 设计

**数据**：`_data/icons.yml`（内容已备好，见 `deliverables/software-company/icons.yml`，直接 `cp` 到 `_data/icons.yml`）。每条含 `width` / `height` / `path`。

**模板**：`_includes/icon.html`，用法：

```liquid
{% include icon.html name="map-marker" %}
```

实现思路：从 `site.data.icons[include.name]` 取 `width`/`height`/`path`，输出
`<svg class="icon" viewBox="0 0 {{ w }} {{ h }}" aria-hidden="true" focusable="false"><path d="{{ path }}"/></svg>`。
`name` 不存在时输出空字符串（不要报错）。

**固定宽度包装**（替代 `fa-fw`）：需要等宽对齐时用
```liquid
{% include icon.html name="map-marker" fw=true class="svg-icon--marker" %}
```

**CSS**（加在 `assets/css/main.scss` 末尾，紧跟现有自定义样式之后）：

```scss
/* Inline SVG icons (replaces Font Awesome / academicons icon fonts).
   NOTE: the class is .svg-icon, NOT .icon — _sass/_utilities.scss already
   defines a .icon class for site use and the two would collide. */
.svg-icon {
  display: inline-block;
  height: 1em;
  width: auto;
  fill: currentColor;
  vertical-align: -0.125em;
}

.svg-icon--fw {
  display: inline-block;
  width: 1.25em;
  text-align: center;
}
```

> `fill: currentColor` 让图标继承所在 `<a>`/`<li>` 的文字色，等价于 FA 的 `color: inherit` 行为。
> `width: auto` + 各自 viewBox 保持原始宽高比；`height: 1em` 统一视觉高度。
> `.svg-icon--fw` 的 `width: 1.25em; text-align: center` 逐字复现 FA 的 `.fa-fw` 规则。

### 4.2 `_includes/author-profile.html` 中 11 处图标的替换对照

| 行 | 原写法 | 新写法 |
| --- | --- | --- |
| 25 | `<i class="fa fa-fw fa-map-marker" aria-hidden="true"></i>` | `{% include icon.html name="map-marker" fw=true class="svg-icon--marker" %}` |
| 28 | `<i class="fa fa-fw fa-map-marker" aria-hidden="true"></i>`（employer，字段已空，随精简删除） | — |
| 31 | `<i class="fas fa-fw fa-link" aria-hidden="true"></i>` | `{% include icon.html name="link" %}` |
| 34 | `<i class="fas fa-fw fa-envelope" aria-hidden="true"></i>` | `{% include icon.html name="envelope" %}` |
| 37 | `<i class="fas fa-fw fa-key" aria-hidden="true"></i>`（keybase，字段已空，随精简删除） | — |
| 40 | `<i class="fab fa-fw fa-researchgate" aria-hidden="true"></i>` | `{% include icon.html name="researchgate" %}` |
| 55 | `<i class="ai ai-dblp ai-fw" aria-hidden="true"></i>` | `{% include icon.html name="dblp" fw=true %}` |
| 70 | `<i class="fab fa-fw fa-github" aria-hidden="true"></i>` | `{% include icon.html name="github" class="svg-icon--github" %}` |
| 109 | `<i class="fas fa-fw fa-graduation-cap"></i>` | `{% include icon.html name="graduation-cap" %}` |
| 112 | `<i class="ai ai-pubmed-square ai-fw"></i>` | `{% include icon.html name="pubmed" fw=true %}` |
| 115 | `<i class="ai ai-orcid-square ai-fw"></i>` | `{% include icon.html name="orcid" fw=true %}` |
| 118 | `<i class="ai ai-impactstory ai-fw"></i>` | `{% include icon.html name="impactstory" fw=true %}` |

第 124–218 行的 `author__urls_sm` 块**整块删除**（与上方 `author__urls` 内容完全重复），改为对同一份数据循环两次（见 6.2）。

---

## 五、CSS 瘦身后的补偿规则（必须补，否则视觉回归）

### 5.1 图标颜色补偿（R1，**必须**）

`_sass/_utilities.scss` 第 184–285 行有一个 `.social-icons` 块，其中这些规则**只作用于 `.author__urls.social-icons` 内部**：

```scss
.social-icons .fa { color: #000; }                                              /* map-marker */
.social-icons .fa-github, .fa-github-alt, .fa-github-square { color: #171516; }  /* github */
```

删除 Font Awesome 后这些规则失去作用对象，SVG 的 `fill: currentColor` 改为继承父级颜色，结果是**可见回归**：

| 图标 | 重构前 | 若不补偿 | 说明 |
| --- | --- | --- | --- |
| map-marker | `#000` | `#494e52` | 命中 `.social-icons .fa` |
| github | `#171516` | `#494e52` | 命中 `.social-icons .fa-github` |
| envelope | `#494e52` | `#494e52` | 原本是 `fas` 不是 `fa`，无规则命中，继承链路不变 |
| 移动端 `.author__urls_sm` 内全部 | `#494e52` | `#494e52` | 该 div 是 `<ul>` 的**兄弟节点**、不在 `.social-icons` 内，规则从不生效 |

**执行步骤**：
1. Read `_sass/_utilities.scss` 第 180–290 行，把该块内**所有** `.fa-*` / `.fab` / `.fas` 颜色规则删掉（随 FA 一起成为死规则；块内非 fa 的规则如有请保留）。
2. 在 `main.scss` 末尾补：

```scss
/* Icon colours carried over from the .social-icons .fa* rules removed with
   Font Awesome. Desktop list only: the mobile .author__urls_sm strip sits
   outside .social-icons and inherits the link colour, as it always did. */
.social-icons .svg-icon--marker { color: #000; }
.social-icons .svg-icon--github { color: #171516; }
```

3. `_includes/author-profile.html` 中给这两个图标加修饰类：
   - `{% include icon.html name="map-marker" fw=true class="svg-icon--marker" %}`
   - `{% include icon.html name="github" class="svg-icon--github" %}`

因此 `_includes/icon.html` 需支持可选 `class` 参数，拼接到 svg 的 class 上（默认只有 `svg-icon`）。

### 5.2 类名撞车（R2，**必须**）

`_sass/_utilities.scss` 第 **171–180 行已定义 `.icon` 类**（站点自用，`1em × 1.1em` + `fill: currentColor`）。新图标类**必须**命名为 `.svg-icon`，否则两条规则叠加冲突。

### 5.3 实施顺序铁律

**先**加 `.svg-icon` CSS + 落盘 `_data/icons.yml` + 新建 `_includes/icon.html` + 改完 `author-profile.html`，**再**删除 `_sass/vendor/font-awesome/` 与 `assets/fonts/`。反序执行会得到无样式图标。

---

## 六、数据层与模板最终形态

### 6.1 `_data/` 最终清单（10 个文件）

| 文件 | 状态 | 职责 |
| --- | --- | --- |
| `sections.yml` | 保留 | section 单一真源（id/emoji/title_en/title_zh），顺序即渲染顺序 |
| `navigation.yml` | 保留+清理 | 删除注释掉的 `# - invited-talks`、`# - internships` 两行 |
| `i18n.yml` | **新增** | 界面文案按语言分组（见 6.3） |
| `authors.yml` | **改造** | 唯一作者真源，含双语字段（见 6.4） |
| `about.yml` | **新增** | 个人简介正文双语（见 6.5） |
| `icons.yml` | **新增** | 图标 SVG path 库（资产已备好） |
| `news.yml` | 保留 | 动态，`text_en`/`text_zh` |
| `publications.yml` | 保留 | 论文卡片 |
| `honors.yml` | 保留 | 荣誉 |
| `competitions.yml` | 保留 | 竞赛 |
| `education.yml` | 保留 | 教育经历 |

（共 11 个，比 PRD 的 10 个多 `icons.yml`。）

### 6.2 `_includes/author-profile.html` 精简后结构（目标 ≤ 60 行）

```liquid
{%- assign author = site.data.authors[page.author] -%}
{%- assign profile_description = page.profile_description | default: site.description -%}
{%- assign email_label = site.data.i18n[page.lang].email_label -%}

<div itemscope itemtype="http://schema.org/Person" class="profile_box">
  <div class="author__avatar">
    <img src="{{ author.avatar | relative_url }}" class="author__avatar" alt="{{ author.name }}">
  </div>
  <div class="author__content">
    <h3 class="author__name">{{ author.name }}</h3>
    {% if author.bio %}<p class="author__bio">{{ author.bio }}</p>{% endif %}
  </div>
  <div class="author__urls-wrapper">
    <ul class="author__urls social-icons">
      {% if profile_description %}<li><div style="white-space: normal; margin-bottom: 1em;">{{ profile_description }}</div></li>{% endif %}
      {% if author.location %}<li>{% include icon.html name="map-marker" fw=true class="svg-icon--marker" %} {{ author.location }}</li>{% endif %}
      {% if author.uri %}<li><a href="{{ author.uri }}">{% include icon.html name="link" %} Website</a></li>{% endif %}
      {% if author.email %}<li><a href="mailto:{{ author.email }}">{% include icon.html name="envelope" %} {{ email_label }}</a></li>{% endif %}
      {% if author.researchgate %}<li><a href="{{ author.researchgate }}">{% include icon.html name="researchgate" %} ResearchGate</a></li>{% endif %}
      {% if author.github %}<li><a href="https://github.com/{{ author.github }}">{% include icon.html name="github" %} GitHub</a></li>{% endif %}
      {% if author.googlescholar %}<li><a href="{{ author.googlescholar }}">{% include icon.html name="graduation-cap" %} Google Scholar</a></li>{% endif %}
      {% if author.dblp %}<li><a href="{{ author.dblp }}">{% include icon.html name="dblp" fw=true %} DBLP</a></li>{% endif %}
      {% if author.orcid %}<li><a href="{{ author.orcid }}">{% include icon.html name="orcid" fw=true %} ORCID</a></li>{% endif %}
      {% if author.pubmed %}<li><a href="{{ author.pubmed }}">{% include icon.html name="pubmed" fw=true %} PubMed</a></li>{% endif %}
      {% if author.impactstory %}<li><a href="{{ author.impactstory }}">{% include icon.html name="impactstory" fw=true %} Impactstory</a></li>{% endif %}
    </ul>
    <div class="author__urls_sm">
      {%- comment -%} 小屏图标行：与上方同一份数据，只出图标不出文字 {%- endcomment -%}
      ...（同样的条件分支，去掉文字标签。注意：sm 块**不含** location——基线的 sm 块 30 个分支里就没有 location 那一支，移动端只有 email + github 两个图标）...
    </div>
  </div>
</div>
```

**必须保留的行为**：
- `author.name` / `author.bio` / `author.location` / `author.avatar` / `author.email` / `author.github` 六个有值字段的渲染结果与重构前**逐字节一致**（用 `_site` diff 验证）。
- `profile_description` 的 `<div style="white-space: normal; margin-bottom: 1em;">` 包装保留。
- `itemscope itemtype="http://schema.org/Person"` 与 `class="profile_box"` 保留（SEO）。
- 英文页 `alt` 用英文名、中文页用中文名（由 `authors.yml` 双语字段按 `page.lang` 取值实现）。

**关于 `{% include icon.html %}` 的参数**：单个 include 文件支持三个参数——`name`（必填，图标名）、`fw`（可选，`true` 时外包 `.svg-icon--fw`  span 实现等宽对齐，替代 FA 的 `fa-fw`）、`class`（可选，追加到 svg 的 class 上，用于 5.1 的颜色修饰类）。实现：

```liquid
{%- assign icon = site.data.icons[include.name] -%}
{%- if icon -%}
{%- if include.fw %}<span class="svg-icon--fw">{% endif -%}
<svg class="svg-icon{% if include.class %} {{ include.class }}{% endif %}" viewBox="0 0 {{ icon.width }} {{ icon.height }}" aria-hidden="true" focusable="false"><path d="{{ icon.path }}"/></svg>
{%- if include.fw %}</span>{% endif -%}
{%- endif -%}
```

`name` 不存在时输出空字符串（不要报错）。

### 6.3 `_data/i18n.yml` 结构

```yaml
# UI strings for the masthead and profile. Grouped by page lang.
# Add a new string here, never in _pages/*.md front matter.
en:
  navigation_label: "Primary navigation"
  menu_label: "Open navigation"
  menu_close_label: "Close navigation"
  home_label: "Homepage"
  language_switcher_label: "Language"
  language_target_label: "Switch to Chinese"
  email_label: "Email"

zh-CN:
  navigation_label: "主导航"
  menu_label: "打开导航"
  menu_close_label: "关闭导航"
  home_label: "主页"
  language_switcher_label: "语言"
  language_target_label: "切换到英文"
  email_label: "邮箱"
```

`_pages/about.md` / `about-zh.md` 中删除这 7 个字段（以及 `navigation_label` 等），只保留：
`permalink` / `title` / `seo_title` / `description` / `profile_description` / `lang` / `og_locale` / `navigation` / `author` / `author_profile` / `redirect_from` / `language_url` / `home_url` / `alternate_en_url` / `alternate_zh_url`。

> `_includes/masthead.html` 中 7 处 `page.xxx | default: "..."` 改为 `site.data.i18n[page.lang].xxx`。
> `_includes/author-profile.html:5` 的 `page.email_label | default: "Email"` 改为 `site.data.i18n[page.lang].email_label`。
> **注意**：`site.data.i18n[page.lang]` 的 key 是 `zh-CN`（与 `page.lang` 完全一致），YAML 中 `zh-CN` 不要加引号也能解析为字符串，但**建议加引号**避免被当作布尔/日期解析。

### 6.4 `_data/authors.yml` 最终形态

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
  googlescholar:
  dblp:
  orcid:
  pubmed:
  researchgate:
  impactstory:
```

取值时按 `page.lang` 选择：`{% assign author_name = author.name_zh | default: author.name_en %}` 之类。
**删除 `_config.yml` 的整个 `author:` 块**（约 30 行，其中 24 个字段为空）。

### 6.5 `_data/about.yml` 与 `_includes/sections/about.html`

`_data/about.yml`：
```yaml
# About section body. Rendered by _includes/sections/about.html.
text_en: "I am an M.S. student in Computer Science and Technology at Xinjiang University. My research focuses on human behavior understanding."
text_zh: "我是新疆大学计算机科学与技术专业的**学术性硕士研究生**，研究方向为人类行为理解。"
```

`_includes/sections/about.html`：
```liquid
{% include render/heading.html key="about" %}
{%- if page.lang == 'zh-CN' -%}
{{ site.data.about.text_zh }}
{%- else -%}
{{ site.data.about.text_en }}
{%- endif -%}
```

> `text_zh` 含 Markdown 粗体，Jekyll 会对 page content 做 markdown 转换，因此直接输出即可（与重构前行为一致）。

### 6.6 `_includes/render/timeline.html` 的字段统一

当前实现取 `date_en` 并 fallback `date`，但数据中从未出现 `date_en`。统一为：取 `date_zh`（仅中文页）并 fallback `date`。即把
`{%- assign date_field = 'date_en' -%}` 改为 `{%- assign date_field = 'date' -%}`（英文直接用 `date`），中文仍用 `date_zh` fallback `date`。**渲染结果不变**（因为数据里没有 `date_en`）。

---

## 七、批次任务表与验证门禁

> **通用规则**：
> - 每个任务完成后必须能成功构建：`LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 bundle exec jekyll build`
> - 每批次结束跑对应门禁命令
> - commit message 遵循 `AGENTS.md`：`<type>: <imperative summary>`，type 用 `remove`/`build`/`update`/`add`/`docs`/`style`
> - **不要 push**（用户未要求）

### 批次 A：配置与孤儿产物（预期 `_site` 无变化）

> ⚠️ **A1+A2 必须在任何 `jekyll build` 之前完成**：`deliverables/` 目录内的 PRD/规格 markdown 含有 Liquid 语法，未加 `exclude` 时构建会直接报错（二轮核实已实测）。

| ID | 任务 | 文件 | 验收 |
| --- | --- | --- | --- |
| A1 | `_config.yml` 增加 `theme:`（留空）消灭 76,559 B 孤儿 `style.css` | `_config.yml` | `bundle exec jekyll build && ls _site/assets/css/` 无 `style.css` |
| A2 | `exclude` 增加 `deliverables`、`scripts`；删除 `include` 中的 `.htaccess`、`files`；删除 `compress_html:` 整块、`keep_files:`；删除 `whitelist` 中的 `jemoji` | `_config.yml` | `grep -c "htaccess\|compress_html\|keep_files\|jemoji" _config.yml` = 0；构建成功 |
| A3 | `_layouts/default.html` 删除 `layout: compress` | `_layouts/default.html` | 构建成功 |
| A4 | `.github/FUNDING.yml` 的 `github: RayeRen` → `Ztqing` | `.github/FUNDING.yml` | `grep -c RayeRen .github/FUNDING.yml` = 0 |
| A5 | `.github/workflows/jekyll.yml` build 步骤加 `LANG: en_US.UTF-8` / `LC_ALL: en_US.UTF-8` | 同上 | workflow 含该 env |
| A6 | 删除已删文件对应的 `exclude` 条目：`assets/js/_main.js`、`assets/js/plugins`、`assets/js/vendor` | `_config.yml` | 构建成功 |

**A 门禁**：`bash scripts/verify.sh`（若尚未建立则手动 `diff -r /tmp/site-baseline _site`）——**必须只有 `assets/css/style.css` 一项差异**（消失）。

### 批次 B：删除死资产（预期 `_site` 减少文件，HTML 无变化）

| ID | 任务 | 依据 |
| --- | --- | --- |
| B1 | 删除 3.1 表中的 JS 7 项 | `assets/js/` 只剩 `masthead.js` + `language-switch.js` |
| B2 | 删除 3.1 表中的 CSS/图片 4 项 | — |
| B3 | 删除 3.3 的 4 个死代码块 | 按锚点删除 |
| B4 | `assets/css/main.scss` 删除 **8 个** import：`vendor/magnific-popup/magnific-popup`、`archive`、`syntax`、`tables`、`forms`、`buttons`、`notices`、`footer`；同步删除 3.1 对应 scss 文件。**注意 `print` 不删**——3.2 已明确要求保留 `_print.scss`，早期版本此处误列导致打印样式丢失，已修正 | **先删 import 再删文件** |
| B5 | 删除 `assets/fonts/fa-regular-400.*` 5 文件 | `main.scss` 未 import regular |

**B 门禁**：`diff -r /tmp/site-baseline _site` —— **只允许** `assets/css/main.css`（变小）与被删文件消失；所有 `.html` 必须完全一致。

### 批次 C：图标与 susy（预期 `main.css` 变小，HTML 中 `<i class="fa...">` 变 `<svg>`）

| ID | 任务 | 依赖 |
| --- | --- | --- |
| C1 | `cp deliverables/software-company/icons.yml _data/icons.yml` | — |
| C2 | 新建 `_includes/icon.html`（支持 `name` 与 `fw` 参数） | C1 |
| C3 | `assets/css/main.scss` 末尾加第四节 4.1 的 `.svg-icon`/`.svg-icon--fw` 规则 + 第五节 5.1 颜色补偿 | — |
| C4 | 按第四节 4.2 对照表改 `_includes/author-profile.html` 的 11 处图标 | C2, C3 |
| C5 | **验证 C4 渲染**：把基线的 `<i class="fa...">…</i>` 与新的 `<svg class="svg-icon...">…</svg>`（含 `.svg-icon--fw` 包装 span）都归一化成同一个占位符后再 diff，**除图标元素外必须无差异**。注意：只归一化 `<svg>` 而基线是 `<i>` 时，按字面执行 diff 永远非空 | C4 |
| C6 | 删除 `_sass/vendor/font-awesome/`（19 文件）+ `assets/css/academicons.css` + `assets/fonts/fa-solid-900.*` + `fa-brands-400.*` + `academicons.*` | C5 通过 |
| C7 | 删除 `_includes/head/custom.html` 第 7 行 `<link rel="stylesheet" href=".../academicons.css">` | C6 |
| C8 | 按第二节 S1–S8 替换 8 处 susy 调用 | — |
| C9 | `main.scss` 删除 `@import "vendor/susy/susy";`，删除 `_sass/vendor/susy/` | C8 |
| C10 | `main.scss` 删除 `@import "vendor/font-awesome/fontawesome"`、`solid`、`brands` 三行（若 C6 未一并处理） | C6 |

**C 门禁**：
1. `main.css` ≤ 32 KB（`ls -l _site/assets/css/main.css`）
2. `grep -c "fa-\|ai-" _site/index.html _site/zh/index.html` = 0（无残留图标类）
3. `grep -c "<svg" _site/index.html` ≥ 6（英文页至少 6 个图标：location/email/github + 3 个预留）
4. C5 的 sed 归一化 diff 为空
5. 仓库 `du -sh` 较基线下降 ≥ 3 MB

### 批次 D：数据层收敛（预期 HTML 有**可解释**的差异）

| ID | 任务 | 依赖 |
| --- | --- | --- |
| D1 | 新建 `_data/i18n.yml`（6.3）；`_pages/about.md` / `about-zh.md` 删除 7 个重复字段；`masthead.html` 与 `author-profile.html` 改读 `site.data.i18n[page.lang].xxx` | — |
| D2 | `_data/authors.yml` 改为 6.4 的双语形态；删除 `_config.yml` 的 `author:` 块；两个 page 都设 `author: tongqing_zh` | — |
| D3 | 新建 `_data/about.yml`；改 `_includes/sections/about.html` 读数据（6.5） | — |
| D4 | `_includes/render/timeline.html` 统一 date 字段（6.6） | — |
| D5 | `_data/navigation.yml` 删除两行注释掉的 section id | — |
| D6 | `_includes/render/publication-card.html` 加 `{% if publication.image %}` 分支，支持无图条目 | — |
| D7 | `_includes/seo.html` 删除第 18–30 行（`seo_author` 死块，唯一用途是算 `seo_author_twitter`，而 `site.twitter.username` 为空 → 永不输出）与第 53–72 行（twitter/facebook 死分支） | — |
| D8 | `_includes/analytics.html` 加 `{% if site.google_analytics_id %}` 外层条件 | — |
| D9 | `_config.yml` 删除 `permalink: /:categories/:title/`；移除 `plugins` 中的 `jekyll-paginate`、`jekyll-gist`；`whitelist` 与 `plugins` 对齐 | — |

**D 门禁**：`diff -r /tmp/site-baseline _site` —— 只允许 `index.html`、`zh/index.html`、`feed.xml`、`sitemap.xml` 有差异，且差异**逐条可解释**（如英文页 `<title>` 不变、侧栏文字不变、仅个别 meta 顺序变化）。任何"解释不了的差异"必须查明原因再提交。

### 批次 E：新增工具与文档

| ID | 任务 | 依赖 |
| --- | --- | --- |
| E1 | 新建 `scripts/check-data`（Ruby，`require "yaml"`，零新依赖），实现 PRD 第 9.1 节的 10 项校验，输出 `文件:行号 规则编号 说明`，非零退出 | D1–D6 的数据形态 |
| E2 | 新建 `scripts/verify.sh`：build-before（`git stash -u`）→ build-after → `diff -r` → 输出 `main.css` 与 `_site` 体积 | — |
| E3 | 新建 `CONTENT.md`：目录职责表 + 10 个数据文件的字段契约（必填/可选/格式/示例）+ 6 类更新 SOP + 验证命令 | E1, E2 |
| E4 | `AGENTS.md` 增补"内容更新 SOP"章节，指向 `CONTENT.md`，写明两条验证命令 | E3 |
| E5 | 重写 `README.md` 为本站维护说明（本地跑 / 发版 / 加内容 / 目录职责），末尾保留 AcadHomepage / Minimal Mistakes / academicons 致谢段落 | — |
| E6 | `docs/README-zh.md` 改为本站中文维护说明（或删除），删除 `docs/screenshot.png` | E5 |

**E 门禁**：`bash scripts/check-data` 退出码 0；`bash scripts/verify.sh` 可运行并输出体积对比。

---

## 八、风险登记与快速定位

| # | 风险 | 触发条件 | 快速定位 |
| --- | --- | --- | --- |
| R1 | 侧栏与正文错位 | susy 替换值用错（用了 PRD 估算值而非实测值） | 心算自检：15.2542372881 + 1.6949152542 + 83.0508474576 = 100；浏览器看 1280px 宽度下侧栏是否约 195px |
| R2 | 图标变黑色大方块 | 先删字体/FA scss，后加 `.icon` CSS | 按 C1→C2→C3→C4→C6 顺序执行，**不可逆序** |
| R3 | 图标颜色变化 | 删 `_footer.scss` 后未补第五节 R1 规则 | 对比基线 `_site` 中 `.author__urls a` 的计算颜色 |
| R4 | `full()` 丢小屏底边距 | S5/S6 只写 `width: 100%` 漏了 `float: left; margin-left: 0; margin-right: 0; clear: both` | 375px 宽度下正文与侧栏间距 |
| R5 | 构建失败 `Undefined mixin 'border-box-sizing'` | 先删 `@import "vendor/susy/susy"` 再改调用 | 严格按 C8 → C9 顺序 |
| R6 | `deliverables/` 被发布成公开页面 | 忘加 `exclude` | A2 已含；`ls _site/deliverables` 应为空 |
| R7 | 锚点跳转被吸顶 masthead 遮挡 | 删 `main.min.js` 后未补 CSS 平滑滚动与 `scroll-margin-top` | 在 `main.scss` 加：`html { scroll-behavior: smooth } .anchor { scroll-margin-top: 4em }` |
| R8 | 中英文页信息不对称 | `about.md` 未设 `author`，回落 `site.author`（已删） | D2 要求两个 page 都设 `author: tongqing_zh` |
| R9 | YAML 中 `zh-CN` 被误解析 | 未加引号 | 一律写 `'zh-CN':` 或确保 `page.lang` 取值与 key 完全一致 |
| R10 | `.icon` 类名与 `_sass/_utilities.scss:171-180` 的既有 `.icon` 规则叠加冲突 | 新图标类命名为 `.icon` | 必须命名为 `.svg-icon`（见第五节 5.2） |
| R11 | map-marker / github 图标颜色从 `#000`/`#171516` 变灰为 `#494e52` | 删 FA 后未补 `.social-icons .fa*` 颜色规则 | 按第五节 5.1 三步执行；用浏览器取色器对比基线 |
| R12 | `deliverables/` 目录内的 markdown 含 Liquid 语法，导致 `jekyll build` 直接报错失败 | 未先加 `exclude` 就构建 | **批次 A 的 A1+A2 必须在任何构建之前完成**；已实测该目录会让构建失败 |
| R13 | 删 susy 库后构建失败（漏改 11 处中的某一处） | 只改了 S1–S8，漏了 S9–S11 | `grep -rn "span(\|prefix(\|suffix(\|full()\|container\|pre(" _sass/_*.scss` 应只剩 breakpoint 相关；再删库 |
| R14 | 打印样式丢失（打印时 masthead 不隐藏） | 规格 3.2 说保留 `_print.scss` 但 B4 又把它列进删除 import 清单（自相矛盾） | `grep -o '@media print{[^}]*}' _site/assets/css/main.css` 应输出 `@media print{.masthead,...{display:none}}` |
| R15 | clearfix 伪元素疑似丢失（**假警报**，记录以免重复排查） | 用 `grep -o '[^{},:]*:after{'` 这类正则查不到 `::after` 双冒号 | 直接用 `grep -o '#main[^{]*{[^}]*}'` 查具体选择器；`_sass/_mixins.scss` 的 clearfix mixin 会同时 emit 父规则 `clear: both` 与 `&::after` |

**回滚策略**：每批次独立 commit。任何批次门禁未过，`git reset --hard HEAD~1` 回退该批次，不影响已完成批次。基线 `fe179b8` 的 `_site` 在 `/tmp/site-baseline`，可随时重新比对。

---

## 九、commit 拆分建议（7 个）

```text
build: drop unused Primer theme assets and dead config
remove: delete unused jQuery bundle, plugins and placeholder assets
style: replace icon fonts with inline SVG and drop susy grid
update: move UI strings, author and about copy into _data
remove: strip dead social profile branches and SEO fallbacks
add: data contract checker and render diff script
docs: rewrite README and add content maintenance guide
```

每条 subject ≤ 50 字符，符合 `AGENTS.md` 规范。
