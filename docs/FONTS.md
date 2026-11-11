# 字体

- 英文标题：Crimson Pro，可变字体，通过 `@fontsource-variable/crimson-pro` 自托管。
- 英文正文：Maple Mono v7，与代码共用可变网页字体。
- 中文正文与代码：Maple Mono CN 常规字重，通过 `@chinese-fonts/maple-mono-cn` 2.0.0 的中文分片自托管；网页按字符加载分片，粗体由浏览器合成。该包标注的字体版本是 7.000-beta36。
- 字体和 OFL 许可保存在 `public/fonts/maple-mono/`；英文使用上游 v7 可变网页字体，中文使用中文网字计划分片。

以上均为开源字体，完整字体许可随对应 npm 包提供。无需连接第三方字体服务。字体及字号在 `src/layouts/Layout.astro` 和 `src/styles/editorial.css` 中配置。

Maple Mono 的英文可变字体不含完整中文，因此中文使用独立分片；两个字体版本可能存在细微字形差异。早期对比截图保存在本地 `artifacts/maple-font-comparison.png`。
