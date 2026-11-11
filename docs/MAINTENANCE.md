# 日常维护

- 个人信息与首页标题：编辑 `src/data/profile.json`；经历编辑 `src/data/about.yml`，论文编辑 `src/data/publications.bib`。
- 新文章：运行 `pnpm new:post my-note --title "标题"`，在 `src/content/posts/` 编辑 Markdown；新文章默认为草稿，确认后再发布。
- Notes 展示数量在 `src/data/notes.json`，项目内容在 `src/content/projects/`。
- 图片放在 `public/`，用站点根路径引用。修改个人信息后可运行 `pnpm brand:build` 更新分享图。
- 使用 Node 24 和 pnpm 11.16.0。`pnpm dev` 用于本地编辑；`pnpm verify` 检查测试、构建、链接和迁移原件；`pnpm preview:build` 预览包含搜索的构建。
- 原站原件及源码包位于 `archive/legacy-jekyll/`，校验基线是 `docs/migration.json`。不要把未公开归档放进内容集合。
- 发布步骤和 Git 自动部署注意事项见 [DEPLOYMENT.md](DEPLOYMENT.md)；字体来源见 [FONTS.md](FONTS.md)。
