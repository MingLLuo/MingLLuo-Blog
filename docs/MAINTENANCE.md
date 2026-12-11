# 日常维护

- 个人信息与首页标题：编辑 `src/data/profile.json`；经历编辑 `src/data/about.yml`，论文编辑 `src/data/publications.bib`。
- 写作流程见下方「写一篇文章」。
- 新项目：`pnpm new:project my-tool --title "My tool" --tech "Go,Rust"`，会排在项目列表最后；写好 `summary` 后用 `pnpm publish:project my-tool` 发布。
- Notes 展示数量在 `src/data/notes.json`，项目内容在 `src/content/projects/`。
- 图片放在 `public/`，用站点根路径引用。修改个人信息后可运行 `pnpm brand:build` 更新分享图。
- 使用 Node 24 和 pnpm 11.16.0。`pnpm dev` 用于本地编辑；`pnpm verify` 检查测试、构建、链接和迁移原件；`pnpm preview:build` 预览包含搜索的构建。
- 原站原件及源码包位于 `archive/legacy-jekyll/`，校验基线是 `docs/migration.json`。不要把未公开归档放进内容集合。
- 发布步骤和 Git 自动部署注意事项见 [DEPLOYMENT.md](DEPLOYMENT.md)；字体来源见 [FONTS.md](FONTS.md)。

## 写一篇文章

```sh
pnpm new:post my-note --title "文章标题" --tags "Python,C"   # 1. 建草稿（--lang en 写英文）
pnpm dev                                                    # 2. 边写边看，草稿带「草稿」标记
pnpm publish:post my-note                                   # 3. 发布：draft → false，publishedAt 设为今天
pnpm verify                                                 # 4. 检查，然后提交推送
```

- 草稿只在 `pnpm dev` 中可见；正式构建、搜索、RSS 和站点地图都不会包含草稿。
- `description` 还是模板占位文字时不能发布：`publish:post` 会拒绝，构建也会报错。
- 想保留建草稿时的日期，用 `pnpm publish:post my-note --keep-date`。
- 修订已发布的文章后，运行 `pnpm publish:post my-note --update` 记录修订日期（`updatedAt`）。
- 子目录可直接写进 slug，例如 `pnpm new:post crypto/my-note`。
