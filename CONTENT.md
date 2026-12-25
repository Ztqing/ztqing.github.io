# 内容更新速查

平时改内容只需动 `data/*.yml`，配图再动 `public/images/`；模板、样式和脚本都不用碰。改完运行：

```bash
npm run check && npm run build
```

`npm run check` 校验数据契约，`npm run build` 先校验再生成 `dist/`。报错会指明文件、字段路径和原因，按提示修正即可。

## 通用约定

- `data/` 固定只有 8 个 YAML：`site`、`sections`、`news`、`projects`、`publications`、`honors`、`competitions`、`education`，多一个或少一个都会报错。
- 中英文成对填写：`*_en` 与 `*_zh` 一个都不能少；`authors_en` / `authors_zh` 非空且等长；`ui.en` 与 `ui.zh` 键集合一致。
- 日期一律加引号（`"2026.10"`）；时间线类列表（news、honors、competitions、education）按起始年月降序，新条目放最上面。
- `id` 用小写 kebab-case，且在 publications / projects / honors / competitions 四个文件中全局唯一；`news.ref` 若填写，必须指向这四个文件里已有的 id。
- 富文本字段（`profile.intro_en/zh`、`news` / `honors` / `competitions` / `education` 的 `text_en/zh`、`publications` 的 `summary_en/zh`）里可写成对的 `**粗体**` 与 `[文字](链接)`，其余字段保持纯文本；链接目标只接受 `http://`、`https://`、`mailto:` 与 `#section-id` 锚点，粗体与链接互不嵌套、链接文字不得换行。`projects` 的 `summary_en/zh` 为纯文本，不允许 `**粗体**` 与行内链接。任何字段都禁用原始 HTML；图形字符只放行裸 U+00A9 `©`（任意位置），其他 Extended_Pictographic 字符、U+FE0F（含紧跟 `©` 之后）与 `↗` 一律禁用。
- 结构化链接（`links` 中的单项值、`profile.github`、`profile.scholar` / `orcid` / `cv`）只接受完整的 `https://` URL；`projects.yml` 的 `links` 单项还可以写成严格的双语对象 `{ en: "https://…", zh: "https://…" }`（只允许 `en` 与 `zh` 两个键，两者都必填且均为 https），`publications.yml` 仍只接受字符串。`links` 的单项留空、写 `null` 或省略都表示不显示。
- 必填与可空规则：`profile.brand` 必填且为非空字符串，仅用于顶栏左上角的品牌名，是单语字段、不翻译，也不进 `ui` 映射（中英文页与 404 共用）；它不影响 Hero 大标题、页脚版权、`<title>` 等 SEO 元数据（仍读取各自原有字段），也不影响论文作者自动加粗（仍按 `profile.name_en` / `profile.name_zh` 匹配）。`profile.github` 必填且非空；`publications.links` 映射必填（可为 `{}`，不可为空字符串、`null` 或省略）；`projects.links` 可省略或写 `null`（不可写空字符串）；`projects` 的版本来源 `npm_package` / `github_release` / `github_tag_prefix` 至多声明一个，均可省略、留空或写 `null`；`profile.scholar` / `orcid` / `cv` 可省略、留空或写 `null` 来隐藏。

## 新增动态（`data/news.yml`）

把下面这条插到列表最上面，再改日期和文案：

```yaml
- date: "2026.11"
  text_en: "Our paper was accepted by **ICASSP 2027**."
  text_zh: "我们的论文被 **ICASSP 2027** 接收。"
  # 可选字段：type 取 honor / publication / competition / project / other；
  # ref 填 publications / projects / honors / competitions 中已有的 id。
```

- `ref` 不把正文变成链接：它用于跨文件关联校验，并在目标有外链时于句末追加一个小外链图标——论文先取 `links.project`，没有则取 `links.paper`；项目先取 `links.repo`，没有则取 `links.homepage`（双语值按当前页面语言取对应 URL）；指向荣誉或竞赛（或目标没有这些链接）不生成链接。
- 首页默认只显示最新 5 条，其余可展开；无 JavaScript 时全部可见。

## 新增开源项目（`data/projects.yml`）

文件当前收录两项：`aegisflow`（AegisFlow，Runtime，带 `github_release`）与 `dsh-skill-panel`（Plugin，带 `npm_package`）。新增时复制现有条目或下面模板改写：

```yaml
- id: my-tool
  name: "My Tool"
  kind: "Tool"
  # icon: "/images/icons/my-tool.svg"   # 可选：标题链接文字左侧的 22×22 品牌图标，文件须存在于 public/images/icons/；留空或 null 表示不设置
  # npm_package: "my-tool"   # 可选：npm 包名（可带 @scope/）；有本地统计缓存时卡片右上显示版本与下载量
  # github_release: "owner/repo"   # 可选：GitHub 仓库，卡片右上显示最新 Release 版本（404 回退最新 tag）
  # github_tag_prefix: { repo: "owner/repo", prefix: "name/v" }   # 可选：按 tag 前缀取最高 semver 版本
  summary_en: "A one-sentence introduction to My Tool."
  summary_zh: "用一句话介绍 My Tool。"
  tags:
    - "Python"
  links:
    repo: "https://github.com/Ztqing/my-tool"
    homepage:
      en: "https://example.org/my-tool/"
      zh: "https://example.org/zh/my-tool/"
```

- `kind` 是必填的单行短标签（如 `Tool`、`Plugin`、`Benchmark`），不翻译；`tags` 可省略、写 `null` 或 `[]`，每项为非空且不重复的字符串。
- `icon` 可选，填 `/images/icons/…` 开头的本地文件路径且文件须真实存在于 `public/images/icons/`（不得含 `.`/`..` 片段、query 或 hash；文件名大小写须与真实文件精确匹配，路径不得有尾随斜杠、空段或反斜杠）；留空、写 `null` 或省略表示不设置。仅在标题有链接时于项目名左侧显示 22×22 图标。
- `npm_package` 可选，填合法的 npm 包名（小写字母、数字与 `- . _`，可带 `@scope/` 前缀，最长 214 个字符）；留空、写 `null` 或省略表示不统计。它只用于匹配本地统计缓存，不参与按钮渲染。
- `github_release` 可选，填 `owner/repo`（如 `Ztqing/Aegisflow`），卡片右上显示最新 Release 版本（404 时回退最新 tag）；`github_tag_prefix` 可选，必须是只含 `repo` 与 `prefix` 两个键的对象，`repo` 同上，`prefix` 形如 `folio-design/v`（末段为 `v`，不能写死版本号），按该前缀匹配最高 semver tag。两者均可留空、写 `null` 或省略；`npm_package`、`github_release`、`github_tag_prefix` 互斥，同一项目最多声明一个版本来源。
- `links` 可用键：`homepage`、`repo`、`docs`、`demo`、`npm`、`pypi`、`releases`，以及仅作统计链接元数据的 `source`。前七个按该顺序渲染按钮，`homepage` 为首位主按钮（`→` 箭头），其余六个为次按钮（外链图标），未填的不显示；`source` 不渲染按钮，仅在 `github_tag_prefix` 的卡片统计中作为首选链接（`links.source` → `links.repo` → `links.homepage`）。每项可写完整的 `https://` 字符串，或严格的双语对象 `{ en, zh }`（只允许这两个键，两者都必填且均为 https，如 `homepage` 的中英文页面）；留空、写 `null` 或省略表示不填。`links` 可整体省略或写 `null`（不可写成空字符串）。
- 卡片标题链接优先取 `links.homepage`，为空则回退 `links.repo`，两者都未填时保持纯文本；链接在新标签页打开。设置 `icon` 时，标题链接文字左侧显示 22×22 品牌图标；`ui.en.project_homepage` / `ui.zh.project_homepage` 的按钮文案为 `Project` / `项目主页`。
- 卡片顶部 `project-card__meta` 左侧显示 `kind`，右侧在版本来源有可用统计时显示：npm 包为 `v1.2.2 · N downloads` / `v1.2.2 · N 次下载`（有 `links.npm` 时链接到 npm，否则为纯文本，带 `data-package-stats`）；GitHub 版本来源只显示 `vX.Y.Z`（`github_release` 优先链接 `links.releases`，`github_tag_prefix` 优先 `links.source` / `links.repo` / `links.homepage`，无可用链接时为纯文本，带 `data-version-stats`）。项目摘要统一为纯文本正文，不使用 `**粗体**` 强调。统计由 `node scripts/fetch-stats.mjs` 抓取到 `.cache/stats.json`（已 gitignore，可用 `STATS_CACHE_PATH` 覆盖路径；GitHub API 使用 `GITHUB_TOKEN` 时自动附带认证头）；`npm run check` 与 `npm run build` 不联网，缓存缺失或损坏时只省略统计文字。CI 在每次构建前及每日定时运行该脚本，并通过 `actions/cache`（`project-stats-` key 前缀）恢复与保存 `.cache/stats.json`。
- 列表顺序即展示顺序。全部项目暂时不想展示时，把文件恢复为 `[]` 或把 `sections.yml` 里 `projects` 的 `enabled` 改为 `false`。

## 新增论文（`data/publications.yml`）

插到列表最上面并改写各字段：

```yaml
- id: my-paper-2027
  venue: "ICASSP 2027"
  venue_full: "International Conference on Acoustics, Speech, and Signal Processing (ICASSP), 2027"
  rank: "CCF-B"
  title: "My Paper Title"
  authors_en:
    - "Ping Hu* (supervisor)"
    - "Tongqing Zhu"
  authors_zh:
    - "Ping Hu*（导师）"
    - "Tongqing Zhu"
  links:
    project: "https://ztqing4sci.github.io/icassp2027-my-paper/"
    paper: "https://example.org/paper"
  summary_en: "A one-sentence summary of the paper."
  summary_zh: "用一句话概括这篇论文。"
```

- `venue_full` 必填但页面不渲染，卡片上显示的是短徽章 `venue`；`rank` 可省略（写 `null` 或空字符串同样表示无等级）。
- `links` 映射必须存在，可以是 `{}`；可用键：`project`、`paper`、`code`、`arxiv`、`pdf`、`dataset`、`slides`、`video`，按此顺序渲染按钮（`project` 为主按钮，其余为次按钮）。卡片标题与配图的链接同样优先取 `project`，没有则取 `paper`。
- 作者姓名原样显示；每条作者会反复去掉末尾的 `*` / `†` 标记与末尾半角或全角括号注释、去掉首尾空白，再与 `profile.name_en` / `profile.name_zh` 之一精确比较（区分大小写，与页面语言无关），命中即加粗。
- 只在确认接收并列入正式论文列表时新增；只在动态里宣布的接收消息留在 `news.yml` 即可。

### 论文配图（可选）

不放图就忽略本节，卡片自动变成纯文字。放图时先把图片放进 `public/images/publications/`，再在条目末尾补：

```yaml
  image: "/images/publications/2027-ICASSP-my-paper.webp"
  image_width: 1600
  image_height: 900
  image_alt_en: "Framework overview"
  image_alt_zh: "框架概览"
```

图片文件须先就位，否则校验会报文件不存在。`image_width` / `image_height` 必填且为正整数，但校验器只检查类型与正数，不核对图片真实尺寸，须自行按实际像素填写；两个 alt 都必填；未设置 `image`（省略、`null` 或空字符串）时，这四个附属字段不得有值（省略、`null` 或空字符串均可）。

## 隐藏板块（`data/sections.yml`）

把对应条目的 `enabled` 改为 `false` 即可连同顶栏锚点一起隐藏：

```yaml
- id: projects
  enabled: false
  title_en: "Projects"
  title_zh: "开源项目"
```

- 其余板块同样只靠 `enabled` 控制；`about` 是顶部个人简介，只看开关，其余板块在列表为空时也会自动隐藏。
- 隐藏后数据仍在文件里，改回 `true` 即恢复；板块顺序固定，不要调整条目顺序或 id。
- 顶栏可选的短标签 `nav_en` / `nav_zh` 必须成对出现，板块标题仍用 `title_en` / `title_zh`。

## 图片规范

- 站点图片一律放 `public/images/`，在 YAML 中写 `/images/…` 站内路径；论文配图建议放 `public/images/publications/`。构建时按原样复制到 `dist/images/`。
- 论文配图推荐 WebP，宽度不超过 2000px，单图约 100–300 KB；替换图片后记得同步 `image_width` / `image_height`。
- 头像由 `profile.avatar` 指定（当前为 `/images/avatar.jpg`），替换 `public/images/` 里的文件即可生效；尺寸与格式以现有头像为参考。
- 论文配图必须同时提供 `image_alt_en` / `image_alt_zh` 两个 alt；头像没有单独的 alt 字段，模板按当前语言使用 `profile.name_en` / `profile.name_zh`。论文图默认懒加载，模板会把 `image_width` / `image_height` 写入 `<img>` 的 `width` / `height` 属性以避免布局跳动。

## 其他内容

`data/site.yml` 放个人资料、组织链接、SEO 元信息与全部界面文案；`orgs` 是组织列表，每项含 `id`、`name`、`url` 三个非空字符串以及可选的 `role`：`id` 为唯一 kebab-case，`url` 为以 `/` 结尾且不带 query / hash 的 https 地址；`role` 提供时必须是唯一 kebab-case，省略、写 `null` 或空串表示未设置，且至少需要一项 `role: "publications"`（决定论文「查看全部」链接指向的组织）。项目「查看全部」链接改为指向 `profile.github`（文案 `All on GitHub` / `在 GitHub 查看全部`）；Hero 与页脚按列表顺序渲染所有组织的 `name` 链接。改 `ui.en` / `ui.zh` 时两边的键要一致，新增界面键还需同步 `scripts/lib/data.mjs` 的 `UI_KEYS`。`honors.yml` 与 `competitions.yml` 每条需要 `id`、`date`、`text_en`、`text_zh`；`education.yml` 每条需要 `date`、`text_en`、`text_zh`，中文日期写法不同时再加 `date_zh`（如 `"2024.09 - 至今"`）。

## 提交前

1. 运行 `npm run check && npm run build`，两条命令都应退出 0。
2. 本地预览 `dist/`：`python3 -m http.server 8000 --directory dist`，打开 `/`、`/zh/` 与 `/404.html` 检查中英文和深浅色。
3. 确认无误后再自行提交（如 `add: ICASSP 2027 publication`）。
