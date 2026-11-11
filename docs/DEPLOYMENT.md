# Vercel 部署

本地目录已关联 Vercel 项目 `minglluos-projects/minglluo`，项目使用 Node 24。部署源代码前先运行 `pnpm verify`；它包含旧文原件和迁移清单校验。

使用 Vercel CLI 登录后，预览部署命令：

```sh
vercel deploy --yes --build-env ENABLE_EXPERIMENTAL_COREPACK=1
```

该环境变量使 Vercel 按 `package.json` 使用固定的 pnpm 11.16.0。此参数只作用于该次部署；如需 Git 自动部署，需在 Vercel 项目的相应环境中配置 `ENABLE_EXPERIMENTAL_COREPACK=1`，并检查项目构建设置。`vercel.json` 为当前仓库指定 Astro、构建命令和输出目录；项目原有框架设置仍为 Jekyll，预览构建已验证仓库配置生效。

预览就绪后检查文章、搜索、订阅、规范地址与旧地址跳转。正式发布会影响 `minglluo.cn`，应先审阅预览和 Git 状态。2026-10-27 已从本地工作区发布正式版。从其他设备或 Git 自动部署前，应核对 Git 远程分支是否包含所需改动。

`.vercelignore` 排除旧文归档和本地检查产物；`.vercel/` 与 `.env.local` 为本机项目关联和凭据，不纳入 Git。
