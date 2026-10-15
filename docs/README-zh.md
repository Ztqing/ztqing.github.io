# 朱同庆的主页 — 维护说明

双语个人学术主页，使用 Jekyll 构建、通过 GitHub Pages 发布。英文主页在 `/`，中文主页在 `/zh/`。

本文件是本站的中文维护说明。数据文件契约与内容更新流程见 [CONTENT.md](../CONTENT.md)，面向 AI 协作代理的说明见 [AGENTS.md](../AGENTS.md)，英文版维护说明见 [README.md](../README.md)。

## 本地预览

环境要求：Ruby（版本固定在 `.ruby-version`，当前 3.4）与 Bundler。

```bash
bundle install          # 每个 checkout 只需执行一次
bash run_server.sh      # 固定 UTF-8 locale，然后启动 jekyll liveserve（实时重载）
```

浏览器打开 <http://127.0.0.1:4000>，编辑源码后页面自动刷新。`run_server.sh` 特意固定了 `LANG`/`LC_ALL`：缺少 UTF-8 locale 时，SCSS 构建会以 `Invalid US-ASCII character` 报错中止。

如果只需要一次性构建（与 CI 工作流相同的命令）：

```bash
LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 bundle exec jekyll build
```

产物输出到 `_site/`，该目录为自动生成，请勿直接修改。

## 部署

推送到 `main` 会触发 `.github/workflows/jekyll.yml`，由 GitHub Actions 构建并发布到 <https://ztqing.github.io>。没有额外的手动部署步骤，工作流使用的就是上面同一条 UTF-8 构建命令。

## 更新内容

**所有可编辑内容都在 `_data/*.yml`，模板只负责渲染数据。** 动态、论文、荣誉、竞赛、教育经历、侧栏资料和 About 正文都是数据文件——新增条目从不需要改模板。完整的字段契约和六类更新流程见 [CONTENT.md](../CONTENT.md)。

任何修改后都要跑这两条检查，全部通过再提交：

```bash
bash scripts/check-data   # 校验 _data 契约（退出码 0 表示通过）
bash scripts/verify.sh    # 分别构建 HEAD 与工作区，并 diff 两个 _site
```

纯内容改动时，`verify.sh` 只应报告 `/`、`/zh/`、`feed.xml`、`sitemap.xml` 的差异，且每条差异都能由这次编辑本身解释。

提交信息格式为 `<类型>: <祈使句摘要>`，类型见 [AGENTS.md](../AGENTS.md)（`add`/`update`/`fix`/`docs`/`style`/`build`/`chore`/`remove`），例如 `add: ICASSP 2026 publication`。

## 目录职责

| 路径 | 职责 |
| --- | --- |
| `_data/` | 唯一应该改内容的地方；每个关注点一个 YAML（契约见 CONTENT.md）。 |
| `_pages/about.md`、`_pages/about-zh.md` | 页面外壳：只有 front matter 和 section 引用列表。 |
| `_includes/sections/`、`_includes/render/` | 各 section 的 partial 及其共用的渲染组件。 |
| `_includes/icon.html` | 从 `_data/icons.yml` 渲染内联 SVG 图标。 |
| `_sass/`、`assets/css/main.scss` | 主题样式；站点自定义规则在 `main.scss` 末尾。 |
| `assets/js/` | `masthead.js`（贪婪导航）与 `language-switch.js`（中英无刷新切换）。 |
| `scripts/` | `check-data`（数据契约检查）与 `verify.sh`（渲染差异比对）。 |
| `images/` | 头像、favicon、论文配图。 |
| `docs/` | 维护文档（本文件所在目录）。 |

## 致谢

本站起始于 [AcadHomepage](https://github.com/RayeRen/acad-homepage.github.io)，并继承其所基于的 Jekyll 项目：

- [mmistakes/minimal-mistakes](https://github.com/mmistakes/minimal-mistakes) — MIT 许可。
- [academicpages/academicpages.github.io](https://github.com/academicpages/academicpages.github.io) — MIT 许可。
- Font Awesome — SIL OFL 1.1 与 MIT 许可。其提供的 11 个图标已在 2026 年 10 月的重构中被从原字体提取的内联 SVG 路径取代，此处保留致谢。
- academicons — 同样处理，同样原因。

上游 MIT 许可文本保留在 [LICENSE](../LICENSE) 中。
