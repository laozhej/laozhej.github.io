# 共用 16×16 落樱软盘网站图标（3C）

当前网站图标是一枚 16×16 原生像素画「奶油复古 3.5 寸软盘 + 右下角樱花瓣」（变体 3C，2026-11-30 由站主选定）。全部图标由 `build-icons.mjs` 通过确定性代码与整数倍最近邻缩放生成，未调用任何生成式 AI 图像工具，也不依赖系统字体。所有四套主题与四种语言通过 `src/core/components/SiteIcons.astro` 共享这一套图标。

- `build-icons.mjs`：确定性渲染脚本（基于仓库内的 `sharp`），输出 SVG、PNG、多尺寸 ICO、Apple 图标和校验值。
- `floppy-sakura.svg`：16×16 像素画矢量源（`shape-rendering="crispEdges"`）。
- `public/favicon.svg`：同一 SVG 源文件的发布副本。
- `public/favicon-16.png`、`public/favicon-32.png`：1× 与 2× 整数倍最近邻放大 PNG，保留外轮廓透明度。
- `public/favicon.ico`：内含 16、32、48、64、128、256 像素（1× 至 16× 整数倍）PNG 图层的多尺寸 ICO。
- `public/apple-touch-icon.png`：180×180 不透明 RGB 图标（8× 整数倍放大为 128×128，居中于 `#1a1c24` 深炭底板并留 26px 安全边距，兼容 iOS 圆角与友链页本站名片裁切）。
- `sha256.txt`：当前发布文件的 SHA-256，可逐项验证。

重新生成（Node 24）：

```sh
PATH=/usr/local/bin:/usr/bin:/bin node assets/branding/build-icons.mjs
```

## 历史素材

- `b-mark.svg` 与 `build_icons.py`：2026-10-27 至 2026-11-29 期间使用的 `B.` 排版图标与脚本，保留在非 `public/` 目录作历史记录。
- `sakura-pixel-master.png`：2026-10-26 使用 imagegen 制作的历史原图，记录见 `SAKURA_HISTORY.md`，未被页面引用，不进入构建发布文件。
