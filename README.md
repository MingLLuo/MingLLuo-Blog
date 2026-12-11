# Hao Shi · MingLLuo

个人主页与博客，基于 [Scholarly v0.9.0](https://github.com/jxpeng98/astro-theme-scholars/tree/v0.9.0)、Astro 和 Markdown。旁注式布局，暖白／赤陶棕配色，保留深色模式与旧站猫猫风格。

首页展示个人信息、可展开的背景经历和研究。独立的 Notes 页面汇集精选 Writing、Community 链接和项目，默认每组展示三项；其余项目可展开，完整文章索引通过 All writing 进入。旧项目地址转到 Notes，旧 About／Research 地址转到首页。

正式网址为 `https://minglluo.cn`。2026-10-27 已从本地工作区发布；Git 自动部署前应核对远程分支与 Vercel 设置。

## 本地运行与常用命令

需要 Node **24.x**、pnpm **11.16.0**。

```sh
pnpm install --frozen-lockfile
pnpm dev                              # 编辑时即时预览
pnpm new:post my-note --title "文章标题"  # 创建草稿，不覆盖已有文件；pnpm dev 可预览草稿
pnpm publish:post my-note               # 发布草稿，publishedAt 设为今天
pnpm new:project my-tool                # 创建项目草稿
pnpm verify                           # 类型、测试、构建、链接及迁移检查
pnpm preview:build                    # 构建并启动完整预览，包含搜索
pnpm brand:build                      # 重建猫猫图标尺寸和个人分享图
```

[本地完整预览](http://127.0.0.1:4321)。已有预览进程时，修改后运行 `pnpm build` 并刷新即可。Pagefind 搜索随正式构建更新。

## 目录结构

```text
src/data/       个人资料、论文与 Notes 配置
src/content/    Markdown 文章与项目
src/pages/      首页、Notes、文章及兼容跳转
src/components/ 公用组件
src/styles/     全站 CSS
src/scripts/    主题、搜索、目录与复制
public/         可公开图片与图标
scripts/        写作、构建资源与验证命令
tests/、e2e/    当前功能的单元和浏览器回归
archive/        原站原件与完整源码归档
```

日常操作只需阅读维护说明。`dist/`、`.astro/`、`node_modules/` 是构建和安装产物，`artifacts/` 是本地检查记录，不直接编辑。

## 更新入口

| 要修改的内容 | 文件 |
|---|---|
| 姓名、简介、联系方式、首页标题、0xFFFF 链接 | `src/data/profile.json` |
| Notes 每组的展示数量 | `src/data/notes.json` |
| 教育、研究经历和学术活动 | `src/data/about.yml` |
| 论文 | `src/data/publications.bib` |
| 项目简介、正文、仓库链接、顺序 | `src/content/projects/` |
| 文章 | `src/content/posts/` |
| 导航、站点网址、首页研究开关 `showResearch` | `site.config.ts` |
| 配色与排版 | `src/styles/editorial.css` |

修改个人资料或猫猫源图后运行 `pnpm brand:build`，再构建网站。

- [维护说明](docs/MAINTENANCE.md)：写作、图片、归档、校订与更新。
- [部署说明](docs/DEPLOYMENT.md)、[字体来源](docs/FONTS.md)、[迁移清单](docs/migration.json)。

原站全部原件留在 `archive/`，未公开旧文不参与网站、搜索、RSS 或站点地图。旧 Jekyll 源码保存在 `archive/legacy-jekyll/source.tar.gz`；日常主要维护 `src/`。

## 许可与来源

主题代码沿用 [MIT 许可](LICENSE)，保留 Jiaxin Peng 的版权声明。MIT 许可不自动适用于博客文字、课程材料和第三方图片；这些内容保留其原有权利与来源。C 文章中的 xkcd 图片注明原作链接及 CC BY-NC 2.5。猫猫图标参考旧站插画，用图像工具生成。旧 Jekyll 源码与声明保存在完整归档中。
