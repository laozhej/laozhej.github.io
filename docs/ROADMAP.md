# 路线图与交接

给接手这个网站的人和 AI agent：开工前先读 [AGENTS.md](../AGENTS.md)，再读本文件；AGENTS.md 开头有一行指向这里，站主 2026-11-25 同意添加。本文件记录现在做到哪里、接下来做什么、哪些事要等站主决定。规则以 AGENTS.md 为准，早期布局与交互的来源见 [REFERENCE.md](REFERENCE.md)，美术以 [ART-DIRECTION.md](ART-DIRECTION.md) 为准，技术约定见 [THEMES.md](THEMES.md)。本文件和它们冲突时，以它们为准，并顺手修正本文件。

最后核对：2026-11-25，以 `a026488`（PR #30 合并后的 `main`）加上 PR #31 的内容为准。2026-11-26 补记了 PR #35、#36（终末地交互动效）和 PR #37、#38（终末地点按范围），PR #39（网页平台检查和第一次 axe 检查，第 4.6 节）、PR #40（Blank 点按范围）、PR #41（Ema 点按范围）以及它们涉及的条目，当晚又补记了 PR #43（第四套主题「明日方舟」）、PR #44（AGENTS.md 与项目资料改为四套主题）、PR #45（站主验收明日方舟主题），2026-11-27 补记了 PR #46（第 14 问：读屏名称和颜色对比）和 PR #51、#52（「回到顶部」的滚动），2026-11-28 补记了 PR #75（明日方舟的交互动效）和 PR 表里漏记的 #71 到 #74，当晚又补记了 PR #90（明日方舟和终末地的内页），2026-11-29 补记了 PR #105（文章评论、真机清单、交互反馈）和 PR #106（首页「实践与项目」、关于页「常用工具」），当晚补记了 PR #107（Discord 复制按钮）和 PR 表里漏记的 #106，随后补记了 PR #108（填上 giscus 分类 id，文章评论区上线）和 PR #109（站内跳转后明日方舟文字页筛选栏压住列表），2026-11-30 补记了 PR #111（全站图标重构为 3C 16×16 像素落樱软盘）、「喜欢的角色」头像统一重裁（PR #112）和樱羽艾玛、月代雪换图（第 1 节），随后补记了 PR #114（樱色档案每个页面都有光标光圈）和 PR #115（光圈遇到评论区框架），并记下站主对第 24 问的回答（光圈验收，PR #117）和第 22 问的处理（樱色档案关于页工具标题，PR #118），之后补记了 PR #120（樱色档案手机顶栏只留图标）、PR #121（图标居中）和 PR #122（手机顶栏去掉叠色立体感，改成透明玻璃），以及 PR #123（明日方舟顶栏栏目文字解码）和 PR #124（浅色模式栏目变色），其余内容没有重新核对。文中的“§”编号都指 ART-DIRECTION.md 的章节。

## 标签

| 标签 | 含义 |
| --- | --- |
| **已完成** | 已合并进 `main` 并部署 |
| **已批准** | 站主明确同意过的方向或顺序。开工、提交、合并仍按 AGENTS.md 的流程 |
| **待验收** | 已做出来，等站主看截图决定 |
| **待站主决定** | 站主回答之前，agent 不自行决定，也不开工 |
| **提议** | agent 的建议，没有批准。可以准备材料和数据，不能当成要求 |
| **冻结** | 站主已定稿。没有新请求时不改尺寸、颜色、间距，也不扩展到其他页面 |

## 0. 接手后先做什么

1. 看真实状态，不要相信记忆或旧文档：`git fetch`，`gh pr list --repo laozhej/laozhej.github.io`（`gh` 一律带 `--repo`：有的会话里 `origin` 显示为中转地址，`gh` 认不出仓库），再看工作区里各个 worktree 的 `git status`。
2. 问站主页头插画研究得怎么样了（第 3.2 节）。站主定下来之前不要开始页头美术。
3. 站主没有指定任务时，把第 8 节的问题列给站主，并推荐第 4.1、4.2 节这类低风险优化。AGENTS.md 规定“请求只授权它点名的事”，所以要等站主点头再做。

## 1. 现状

- **已完成**（2026-11-30，PR #124，分支 `claude/ak-nav-light-colour`）：站主要求明日方舟浅色模式下指向顶栏栏目时文字也变色。指向非当前栏目时，英文词和中文名在 0.3 秒内变成深信号色 `#156879`（信号色 45% 混入墨色；纸色上对比度 5.31:1，纯信号色只有 1.55:1，读不清），和 PR #123 的解码同时发生；当前栏目仍是墨色。深色模式不变。只对鼠标和触控板（与深色模式的变色相同）。
- **已完成**（2026-11-30，PR #123，分支 `claude/ak-nav-decode`）：站主发现明日方舟主题在 Windows 和其他设备的浏览器上，鼠标划过顶栏栏目时文字没有动态效果，其他主题没有这个问题。原因：只有深色模式会把指向的栏目字变成信号色，浅色模式（Windows 等设备的常见设置）字不变，只有底下那条细线滑出来。现在指向或用键盘聚焦非当前栏目时，英文词像页脚链接一样逐字解码成原词（约 0.3 秒），深浅色模式都有；解码时锁住宽度，整排栏目不晃。浅色模式仍不把字变成信号色。核对：Node 24 下 `npm test`（400 项）和 `npm run build` 通过；Chrome 158（Playwright）在 1440×900 和 390×844、浅色和深色、四种语言下确认解码、栏目位置不变、结束后文字和宽度复原、当前栏目不动、键盘 Tab 聚焦会解码、触屏/减少动态/暂停动效不解码；真实 Safari 27.3（macOS，safaridriver）在 1440 宽、浅色和深色下确认同样结果。没有在 Windows 真机上测。
- **已完成**（2026-11-30，PR #120，分支 `claude/ema-phone-nav-icons`）：站主要求樱色档案手机版顶栏菜单只留图标、不显示文字。窗口 760px 及以下，五个栏目各是一个 44px 的圆形图标按钮，四种语言宽度相同（菜单宽 248px，380px 以下按钮间距 2px，340px 以下按钮收窄到 40px）；文字仍在链接里，只是视觉上隐藏，读屏照样读出「首页」「文字」等名称。761px 以上（平板、桌面）图标加文字不变，其他三套主题不变。顺带消除了一个旧问题：日文菜单原来在 360px、340px 宽的手机上会压到右边的设置按钮。核对：Node 24 下 `npm test`、`npm run build`、`npm run showcase:check` 通过；Chrome（Playwright 1.65，系统 Chrome）在 390、360、340、320、760、761px 宽下比较了改前改后，四种语言、浅色和深色；iOS 模拟器里的 Safari 这次没能连上，没有测。对照图在工作区 `outputs/ema-phone-nav-icons/`。站主随后指出图标没居中：手机按钮沿用了宽屏的两栏网格（第二栏留给文字，栏间 7px），每个图标偏左 7.3px（340px 以下 6.3px）；PR #121 在 760px 及以下改成一栏、栏间 0，Chrome 量得图标与按钮中心偏差为 0。站主又要求去掉“假 3D 效果”（叠色）、改成玻璃透明效果：PR #122 在 760px 及以下去掉菜单胶囊的内侧高光、粉色下沿和投影，以及当前栏目圆底下方较深的 2px 弧边；胶囊底色由卡片色 70% 降到 40%（深色 36%），模糊加到 20px、饱和度 1.8，保留 1px 细边；当前栏目改成平的半透明底（浅色 blush 72%、lav-wash 75%，深色玫瑰 22%、薰衣草 24%）。761px 以上的顶栏没有改（Chrome 在 1440、761px 下比对计算样式完全一致）。`tests/ema-phone-nav-glass.test.mjs` 守着这些规则。
- **已完成**（2026-11-30，PR #119，分支 `claude/ema-original-petals`）：樱色档案飘落的樱花改用本站自己的花瓣。站主比较了 Yuimi-chaya 冬川篝主题的花瓣和本站的 Sakura.js，觉得对方好看；另一个 agent 会话（antigravity）做了对照板（Sakura.js 和原创 A/B/C 三套花瓣），站主选“A，柔和，清理旧依赖”，并要“顺带优化密度和下落位置还有效果”。
  - **花瓣**：方案 A「清透漫绘樱」的三种花瓣（舒展斜瓣、微卷侧瓣、轻扬宽瓣）原样采用，是那次会话手写的 SVG 路径，没有用图像生成，也没有复制或描摹 Yuimi 的 `sakura-petal.svg`；浅色、深色各一套配色，放在 `src/themes/ema/assets/petals/`，构建时以 data URI 内联进样式表，不多发请求。出处写进 ART-DIRECTION.md 第 14.14 节。
  - **密度和位置**：`lib/petals.mjs` 在构建时摆好 22 片，分远、中、近三层（11–13px 慢而淡，14–17px，18–21px 快而清楚）；横向用黄金比例步长、纵向用三进制 van der Corput 序列铺开，打开页面第一帧就均匀铺满，不会成团或留空；整体有一点向右的风，所以起点偏左一些。桌面首页 22 片，内页 14 片（压在正文上的少一些），手机首页 12 片、内页 8 片；多出来的直接不渲染，不跑动画。
  - **效果**：每片三层各自运动：直落并随风右移（远 4.5%、中 7%、近 9.5% 屏宽）、左右摇摆并倾斜（约 18/30/48px 三档）、在空中翻转（约七成来回摆、三成整圈翻，各两种轴向）；只动 transform 和 opacity，由合成器执行。站内跳页时新页面的花瓣接着上一页的时钟继续落，不会从头重来。动效暂停和“减少动态效果”时不显示；没有 JavaScript 也照样飘落。
  - **清理**：删掉 npm 依赖 `sakura-js`、`src/themes/ema/lib/sakura.mjs`、致谢页第 06 节的 Sakura.js 段落和 `public/licenses/sakura-js-MIT.txt`、友链页「特别链接」里的 sakura.js（四种语言的文案一并删掉），THEMES.md 同步。
  - **检查**：Node 24.19.0 下 `npm test` 397 项全部通过（`tests/ema-sakura.test.mjs` 换成 `tests/ema-petals.test.mjs`），`npm run build` 400 页，`npm run showcase:check` 通过。和 `main`（`554f6e6`）的构建相比：樱色档案的页面多了花瓣层；终末地、明日方舟、Blank 只有致谢页和友链页变了，变化只是删掉的 Sakura.js 段落和链接。Chrome 158（Playwright）：1440×900、1366×620、390×844、360×740 下首页和文章页各显示 22/14/12/8 片，无横向溢出、0 报错；站内链接跳转前后下落进度连续（逐帧最大位移 5px）；暂停、减少动态效果、关掉 JavaScript 都按上面说的表现。性能（4 倍 CPU 降速，10 秒）：首页（终端打字使页面一直在重算样式）新旧主线程耗时相当，约 1.6 秒；文章页静止时新花瓣主线程 0 耗时（Sakura.js 一直在重排），有滚动等逐帧刷新时约 0.36 秒对 0.47 秒。关键帧里不用 `var()`：实测它会让每次重算样式的花瓣开销变成约 2.4 倍。没有在真实 Safari 或实体手机上测试。截图在工作区 `outputs/ema-original-petals/`。
- **已完成**（2026-11-30，PR #118，分支 `claude/ema-tools-title`）：站主回答第 22 问“樱色档案的也改成常用工具”。樱色档案关于页工具一节的标题 `ema.about.techTitle` 由「正在学的技术」改为「常用工具」（繁中「常用工具」、日文「よく使うツール」、英文 "Tools I use"），和其他三套主题的 `about.practice` 一致；上方的小字「TECH LINE / 技术线」没有改。`tests/home-projects.test.mjs` 同时守着两个键。
  - **检查**：Node 24.19.0 下 `npm test` 397 项全部通过，`npm run build` 生成 400 页，`npm run showcase:check` 通过。和 `main` 的构建相比，只有樱色档案四种语言的关于页 HTML 变了，每页只差这个标题（另有致谢页的提交热力图随构建时间变化）。Chrome 158（Playwright）：四种语言 × 深浅色 × 1440×900、820×1180、390×844、360×780，共 32 种状态，标题都在一行，没有溢出，没有脚本报错。日文关于页在 390 宽时页面能横向滚 2px，`main` 上原来就是这样，和这次改动无关，没有处理。真 Safari、iOS 模拟器、真机和 Firefox 没有试过。
- **已完成**（2026-11-30，PR #116，分支 `claude/portrait-cache-bust`）：PR #112、#113 上线后，站主看到的英文关于页仍是旧头像。原因是缓存：头像文件名没变，Cloudflare 边缘和浏览器按 `max-age=14400` 缓存 4 小时，服务器已经是新图，访客看到的还是旧图。`src/core/data/characters.ts` 给每张头像地址加上 `?v=` 加文件 SHA-256 的前 8 位（从 `public/characters/ASSETS.json` 读取），换图后地址跟着变，没换的图地址不变。`tests/ema-avatar.test.mjs` 核对每个地址带着对应文件的版本号。以后换头像只要照常更新 `ASSETS.json` 的校验值（`tests/character-portraits.test.mjs` 会核对），地址会自动更新。
  - **检查**：Node 24.19.0 下 `npm test` 397/397、`npm run build` 400 页；与 `main`（`4c85457`）的构建相比，只有 16 个关于页里 67 个头像地址多了版本号，另有 16 个致谢页的提交热力图不同（基线用 `git archive` 构建、没有提交记录）；脚本和样式包没有变化。
- **已完成**（2026-11-30，PR #115，分支 `claude/ema-ring-frames`）：PR #114 上线后在线上复查文章页末尾的评论区，发现 giscus 的框架来自别的网站、在单独的进程里，指针移进去时页面收不到任何事件（同站的框架会报一次指针移到框架上，测试用的是同站框架，所以之前没发现），光圈停在评论区上边缘不动。改为：指针在内嵌框架 32px 以内、120ms 没有新事件时光圈淡出，出来时立刻出现。Chrome 158 用本地构建加载真实的 giscus 框架测过：进去后光圈淡出，出来后恢复。`tests/ema-ring.test.mjs` 加了 1 项。
- **已完成**（2026-11-30，PR #114，分支 `claude/ema-cursor-ring`；站主 2026-11-30 验收，第 8 节第 24 问、第 3.5 节）：站主要求樱色档案“在所有页面都有鼠标指针光标光圈的效果”，并且要尽量避免“滑动几下页面变卡、光圈不跟随、不规则图形识别”的问题。原来的光圈（r3 原型）只在首页和收藏页开。
  - **先测了原来的做法**：把它原样打开到所有页面，在 Chrome 158 里（CPU 降速 4 倍，每页 20 秒边沿固定路线移动鼠标边滚动）测了文字页、文章页、首页、关于页、动漫收藏页。脚本时间是关掉光圈时的 2–4 倍；光圈比指针慢：每一帧光圈的中心离上一帧的指针位置中位数 8–10px，最差 72–230px。形状上有几类错：只读左上角的圆角，所以目录条目（左直右圆）、收藏分类标签（上圆下直）的光圈形状不对；百分比圆角（`50%`）按像素读；方角又没有底色的按钮一律当成 8px 圆角；控件伸出的 44px 点按范围边缘，光圈在“环住”和“不环住”之间来回跳。打开搜索窗口时，光圈被放进正在做打开变换的对话框里，会偏到别处；站内换页时光圈消失，要等鼠标再动才出现。每次移动都新建 `Range`，在 Safari 里还多一个，页面要一直跟踪这些对象。
  - **改成**：`lib/cursor-ring.mjs` 重写，`EmaLayout` 在每个页面都渲染控制台里的开关（不再由页面传 `cursorRing`）。指针事件只记位置和元素，每帧先读后写、只写变了的样式，指针不动时不运行；四个角分别按控件的圆角，折行链接只环指针下那一行，倾斜或缩放的控件环一个同样倾斜的框；滚动时顶栏这类不动的控件继续环住，随页面移走的放开，滚动停下后再看；光圈放在顶层（popover），对话框打开时也在最上面、不偏位；换页时同一个光圈带到新页面，换页动画期间保持不动。指针在文字和输入框上时，光圈从“消失”改为缩成 10px、半透明（文字多的页面上光圈也一直跟着指针）；自由圆圈的缓动从 24ms 缩到 8ms。细节见 THEMES.md「控制台」一段。
  - **改动后同样的测试**：每帧光圈离上一帧指针位置的中位数约 1px，最差 11–16px；脚本时间比原来少 5–42%（首页的舞台控件多，少得最少）。超过 25ms 的帧数在几次测试之间波动很大（同一页关掉光圈测两次，分别是 71 帧和 109 帧），新旧两版之间看不出稳定的差别。不降速时，开着光圈 12 秒里主线程多花约 140ms（约 1%）。和最新 `main`（`ed6ae31`）的构建比，只有樱色档案的 80 个页面和它自己的一份样式表、一份脚本有变化：76 个页面的控制台多了光圈开关（首页和收藏页原来就有），样式表只改了光圈的几条规则；Blank、终末地、明日方舟的页面除致谢页的提交热力图外完全相同（基线用 `git archive` 构建，没有提交记录，热力图因此不同）。手机和触屏上没有光圈，控制台也不显示这个开关。
  - **检查**：Node 24.19.0 下 `npm test` 396 项全部通过（`tests/ema-ring.test.mjs` 重写为 22 项），`npm run build` 400 页，`npm run showcase:check` 通过。Chrome 158（Playwright）：10 个页面上 244 个能点到的小控件逐个悬停拍照，新光圈环住 242 个；没环住的两个，一个是首页此时透明度为 0 的「向下浏览」链接（看不见但能点，旧光圈会对着空白画圈），一个是拍照时正随舞台移动的资料卡图标。四种语言 × 深浅色 × 1440×900，加 1366×620 和 1100 宽：自由圆圈、环住顶栏链接（四边各外扩 5px）、控制台里的开关、用键盘 Tab 到开关再按空格关和开，都正常；768、390、360 宽的触屏上没有光圈也没有开关；系统减少动态和暂停动效时不显示，开关下给出原因；axe 0 个问题。站内换页逐帧截图：光圈一直留在被点的链接上（原来点击后消失，等鼠标再动才出现）。真 Safari 27.2（macOS，safaridriver，1440 宽）：自由圆圈、文字上的小圈、环住顶栏链接、点击换页后光圈仍在、内页控制台的开关、搜索窗口里环住关闭按钮，都正常。Safari 里的跟随延迟只测完了旧版（每帧离上一帧指针位置的中位数约 9px）；新版只测完文章页的 144 帧（中位数约 1.5px），之后自动化窗口被其他窗口挡住、不再出帧（换回旧版测也一样），其余页面没有测。iOS 模拟器和真机没有测（触屏上本来不显示光圈）。脚本、截图和测量结果在工作区 `outputs/ema-cursor-ring/`。
- **已完成**（2026-11-30，PR #113，分支 `claude/ema-yuki-portraits`）：PR #112 之后，樱羽艾玛、月代雪是「喜欢的角色」里仅剩的两张圆形头像（站主当初圈的截图裁图，没有原图）。站主改选两幅 Pixiv 同人插画代替：艾玛用南霜（用户 24262513）的《桜羽エマ》（[133960045](https://www.pixiv.net/artworks/133960045)，826×1169），月代雪用ばるるん（用户 8004849）的《月代ユキ》（[133760245](https://www.pixiv.net/artworks/133760245)，3000×3000）。两作 Pixiv 元数据都是 `aiType=1`（非 AI），站主给的图与 Pixiv 原图一致（平均像素差 0.1 和 0.48，后者是缩小后比较）。按 PR #112 的同一取景裁成 256px 方形（眼睛在 44% 高度、脸居中；月代雪留了帽檐，边长取 1400px，比公式略宽）。画作版权属于画师、角色权利属于 Acacia，公开使用授权未确认，已记在 `public/characters/ASSETS.json` 与 `THIRD_PARTY_ASSETS.md`。两作的 Pixiv 标签里有「魔女化エマ」「まのさばネタバレ」；按 ART-DIRECTION §9.2 的保守读法（提议，未批准），剧透只限制首页主视觉这类躲不开的位置，关于页的小头像不在其中，选图是站主定的。`tests/ema-avatar.test.mjs` 不再锁旧圆形裁图的字节，改为核对两张图指向站主选的 Pixiv 作品。
  - **检查**：Node 24.19.0 下 `npm test` 383/383、`npm run build` 400 页、`npm run showcase:check` 通过；与 `main`（`2747a2f`）的构建相比只有这两张图、`ASSETS.json` 和 16 个致谢页的提交热力图不同。Chrome 158（Playwright）四套主题 × 四种语言关于页 1072 张头像 0 加载失败；未在真实 Safari 或实体手机上测试。对比图在工作区 `outputs/character-crops/board-ey/`。
- **已完成**（2026-11-30，PR #112，分支 `claude/character-crops`）：站主指出关于页「喜欢的角色」头像“裁切和位置太离谱”（樱色档案那排拍立得：有的是粉底套圆形图标、有的是铺满的动画截图、有的是远处的全身立绘，脸大小高低不一，Saber、Archer、远坂凛压着半透明 “Servant / Master” 字样，图只有 160px，放大后发糊）。67 张里 54 张按同一规则从官网原图重裁：正方形、脸居中、眼睛在 44% 高度、边长 = 3.9 × 眼睛到下巴的距离；原图旁边有字、有别的人物或画面太窄的，取避开它们的最大正方形，坐标逐张记在 `public/characters/ASSETS.json` 的 `crop.box`。输出最大 256px（桌面最大显示 153px 的约 1.7 倍），WebP 质量 82；67 张合计 663 KB → 797 KB，樱色档案首屏 12 张 152 KB → 192 KB。只做矩形裁切和缩放，没有调色、修图或生成式 AI。8 张换了同一官网上的另一张图：Archer（剧场版 HF 第一章角色页）、远坂凛（HF 第二章角色页，原图压着 “Master” 字样）、两仪式（第二章人物介绍，原图很暗、旁边有字）、美美和席娜（原来的圆形头像图标把头顶切掉了，改用同页全身立绘）、惠惠（同页第二张，原图脸太小）、大卫和丽贝卡（同页的 2× 文件）；来源、版权行和原图 SHA-256 都已更新。明日方舟 11 张游戏头像本来就是统一取景，没动；樱羽艾玛、月代雪是站主当初亲手圈的圆形裁图，没有原图，按原字节保留（`tests/ema-avatar.test.mjs` 锁着），等站主提供原图再统一。新增 `tests/character-portraits.test.mjs` 核对清单里的校验值、字节数、尺寸和裁切框与实际文件一致。四套主题都用这批图：樱色档案拍立得墙、终末地和明日方舟的角色名册、Blank 的 32px 圆形小头像。
  - **检查**：Node 24.19.0 下 `npm test` 383/383、`npm run build` 400 页、`npm run showcase:check` 通过。与 `origin/main`（`4679533`）的构建产物相比，只有 `/characters/` 下 54 张图和 `ASSETS.json` 不同，所有 HTML、样式和脚本零差异。Chrome 158（Playwright）四套主题 × 四种语言的关于页展开全部角色后 1072 张头像 0 张加载失败、0 个脚本错误；前后对比图（樱色档案桌面 1440、手机 390 深浅色、展开全部 67 张，终末地和明日方舟名册）和裁切工具在工作区 `outputs/character-crops/`。未在真实 Safari 或实体手机上测试。
- **已完成**（2026-11-30，PR #111，分支 `feat/favicon-floppy-sakura`）：全站共用网页图标由旧 Blank 模板的 `B.` 替换为站主选定的 **3C 奶油复古 16×16 原生像素落樱软盘**（结合计算机专业与日系动漫意象，全站四套主题、四种语言统一共用）。新增确定性 Node 生成脚本 `assets/branding/build-icons.mjs`（零生成式 AI、零系统字体依赖、整数倍最近邻缩放）与源矢量 `assets/branding/floppy-sakura.svg`，更新 `assets/branding/README.md` 与 `sha256.txt`，导出 `public/favicon.svg`、`favicon-16.png`、`favicon-32.png`、含 6 档整数倍图层（16–256）的 `favicon.ico` 及 `180×180` 不透明深炭底 `apple-touch-icon.png`（26px 安全边距，兼容 iOS 圆角与友链页本站名片裁切）；`src/core/components/SiteIcons.astro` 缓存参数统一更新为 `?v=floppy-sakura`，新增 `tests/favicon.test.mjs`。
  - **检查**：Node 24.19.0 下 `npm test` 381/381 通过、`npm run build` 生成 400 页、`npm run showcase:check` 通过。与 `origin/main` 基线构建产物比对，样式与脚本零变化，四套主题 HTML 除 `<link rel="...icon...">` 缓存参数外无差异（仅 16 个 `/credits/` 页因跨零点 `git log` 热力图日期窗口有预期差异）。Chrome 158.0.8127.89（Playwright）：5 个图标地址均返回 200，四套主题首页与友链页在 1440×900 和 390×844、深浅色下 0 报错、0 破图、0 横向溢出；未在真实 Safari 或实体手机上测试。设计稿与验收板位于工作区 `outputs/favicon-redesign-v2/` 与 `outputs/favicon-floppy-sakura/`。
- **已完成**（2026-11-29，PR #109，分支 `claude/site-js-after-swap`）：站主录屏指出明日方舟「文字」页往下滚时，左侧筛选栏和文章列表叠在一起。原因是 Astro 换页时用新页面裸的 `<html>` 属性替换旧的，head 里设 `data-site-js="true"` 的脚本不会重跑，从站内链接进入的每个页面都丢了这个标记；明日方舟文字页的双栏靠这个标记，吸顶却不靠，于是退成单栏、筛选栏仍吸在顶上。直接打开页面没有问题，所以之前的检查没发现。`lifecycle.mjs` 换页前给新页面补上标记，明日方舟筛选栏改为只在双栏时吸顶。
- **已完成**（2026-11-29，PR #108，分支 `claude/comments-enable`）：文章评论区上线（第 8 节第 19 问）。站主在 GitHub 上开了仓库的 Discussions，给 `laozhej.github.io` 装了 giscus 应用；`src/core/data/comments.ts` 填上 giscus 报出的 Announcements 分类 id（`DIC_kwDOVX2xb84DMPn8`，仓库 id `R_kgDOVX2xbw` 原来就对）。四套主题、四种语言的 96 个文章页（6 篇 × 4 × 4）文末都有了评论区。站主选的是四种语言共用一个讨论，原来的代码就是这样（term `blog/<key>`），没有改。一篇文章的讨论在它收到第一条评论或第一个表情时，由 giscus 在 Announcements 分类里建立，标题就是 term。
  - **检查**：Node 24.19.0 下 `npm test` 379 项全部通过（`tests/comments.test.mjs` 改为核对真实的仓库 id 和分类 id），`npm run build` 生成 400 页，`npm run showcase:check` 通过。和 `main`（`3e575bd`）的构建相比，只有 96 个文章页的 HTML 有变化，都只是多出评论区；样式和脚本包没有变。致谢页的提交热力图也不同，那是因为基线用 `git archive` 构建、没有提交记录，与这次改动无关。Chrome 158（Playwright，本机构建，连真的 giscus）测了 28 组：四套主题 × 简中 × 深浅色 × 1440×900 和 390×844（触屏），再加四套主题的繁中、日文、英文（1440 浅色）。结果是读到文末之前都不加载；giscus 画出「0 条评论」和「使用 GitHub 登录」，用的是本站的配色文件；评论框的语言和页面一致；没有失败提示，也没有脚本报错。真正的 Safari 27.2（macOS，safaridriver，1440 宽）测了四套主题的深浅色共 8 组，giscus 都加载出来了。自动化的 Safari 用英文，所以简中地址会跳到 `/en/`。登录和发评论没有试，因为要用 GitHub 账号授权，留给站主按 DEVICE-CHECKLIST.md 第 5 节试；iOS、真机和 Firefox 也没有试过。截图和脚本在工作区 `outputs/comments-enable/`。
- **已完成**（2026-11-29，PR #107，分支 `claude/discord-copy`）：站主要求在四套主题的首页和关于页加一个 Discord 按钮，但不做成链接（Discord 的好友链接 7 天就过期，站主不想每次都换）：指针移到按钮上时，按钮上方显示好友 ID；点一下就把 ID 复制到剪贴板；交互和动效跟随各主题。站主给的 ID 是 `jiuzhea`。
  - **位置**：`socialLinks` 加了 Discord 一项（`copy: "jiuzhea"`，没有 `href`），所以 `SocialLinks` 出现的地方都有它：四个关于页的图标行、樱色档案首页的资料卡、四套主题的页脚。Blank、终末地、明日方舟的首页没有单独的联系方式区，那里的 Discord 在页脚里；页脚每页共用，所以其他页面的页脚也有。樱色档案首页落下的标签只取有链接的平台，没有多出「Discord」。
  - **行为和各主题的样子**：悬停或键盘聚焦时打开提示框（名字和「点击复制」），点一下或轻点一下就复制，显示「已复制」，读屏念同一句；Esc 可以关掉提示框；浏览器拒绝时显示「没能复制，请手动选中复制」并选中名字。Blank 是黑色小标签，樱色档案是弹出的樱花气泡、复制后飘出五朵小樱花，终末地是切角牌子、复制后黄色灌满，明日方舟是终端面板、扫描线显示出来、名字解码。暂停动效和系统减少动态时只淡入淡出。细节和钩子见 THEMES.md「Discord 复制按钮」。
  - **检查**：Node 24.19.0 下 `npm test` 379 项全部通过（新增 `tests/discord-copy.test.mjs`），`npm run build` 生成 400 页，`npm run showcase:check` 通过。和 `main`（`473c106`）的构建相比：去掉 Discord 按钮后 2646 个文件的 HTML 全部相同；变了的是 6 个 CSS/JS 文件，CSS 只增加了规则，没有删改原有规则，所以终末地和明日方舟原有元素的样式不变。Chrome 158（Playwright）：四套主题的关于页图标行和页脚，加上樱色档案首页资料卡，在 1440×900 深浅色、390×844 浅色、360×780 深色、1366×620 英文下，悬停都打开提示框，提示框都在窗口内（窄屏最多横移 66px），剪贴板里是 `jiuzhea`，2 秒后复原；键盘（Tab 打开、Enter 复制、Esc 关闭且焦点不动）、触屏轻点、拒绝写入、没有 JavaScript、减少动态、暂停按钮、四种语言的名称都检查过。axe 4.11.4：四套主题的关于页和首页，深浅色，提示框关闭、打开、显示「已复制」三种状态，没有违规；只有明日方舟首页滚到页脚时，左侧栏的「neroarataki.com」在深色页脚上是 2.56:1，`main` 上原来就是这样，这次没有改（第 8 节第 23 问）。真的 Safari 27.2（macOS，safaridriver，英文）：四套主题关于页的图标行和页脚，悬停打开、点击后显示 Copied。iOS 模拟器、真机和 Firefox 没有试过。
  - **等站主看**：各主题提示框的样子和动效是 agent 定的（第 8 节第 23 问）。
- **已完成**（2026-11-29，PR #106，分支 `claude/home-projects`）：首页「正在进行」改为「实践与项目」，关于页「在做的事」改为「常用工具」。起因是一位读者的评论：「正在进行」只列了六个工具名，像愿望单，不像作品。Claude Code 对照仓库和线上站核实后提了六条建议，站主选了第一条（“先做第 1 条，出对照图给我看”），看过对照图后回复“可以，提交合并上线吧，关于页标题也改成常用工具”。其余五条见第 8 节第 21 问。
  - **首页**：Blank、终末地、明日方舟首页的这一段不再列 `profileTech` 的六个工具，改为列出作品页的项目（`projectEntries`）。每一项打开作品页里对应的那一项（`/projects/#<id>`），并显示类型、状态、开发记录篇数和最近一篇的日期；记录由共用的 `src/core/content/project-logs.mjs` 按 `projectJournals` 算出。明日方舟用作品页式的档案卡（File // 编号条、四角括角里的截图、Type / Status / Logs 规格表）；终末地沿用原来工具看板的外观，加上截图。这两套主题在深色模式下换用项目的深色截图，窄屏上变成左图右文的行。Blank 只有文字行。标题和说明用的是作品页已有的 `projects.label` 和 `projects.intro`，`home.inProgress`、`home.practice1/2` 已删除。樱色档案首页没有这一段，没有改动。作品页以后新加的项目会自动出现在这里，见第 5 节。细节见 THEMES.md。
  - **关于页**：`about.practice` 由「在做的事」改为「常用工具」（繁中「常用工具」、日文「よく使うツール」、英文 "Tools I use"），Blank、终末地、明日方舟的关于页都用这个键。樱色档案关于页的工具标题是它自己的「正在学的技术」（`ema.about.techTitle`），这次没有改（第 8 节第 22 问）；2026-11-30 站主要求也改，已在 PR #118 改成「常用工具」。
  - **检查**：Node 24.19.0 下 `npm test` 全部通过（新增 `tests/home-projects.test.mjs`），`npm run build` 生成 400 页，`npm run showcase:check` 通过。构建产物中只有这三套主题的首页和关于页（各 12 页）HTML 有变化。三套主题的其余页面和关于页，在 1440 浅色、820 浅色、390 深色下逐元素比对改前改后的计算样式和盒子，完全相同（简体中文的新标题和旧标题一样宽）。Chrome 158（Playwright）：三套主题 × 四种语言 × 深浅色 × 1440×900、1366×620、820×1180、390×844、360×780，共 120 种状态，都显示 3 个项目，没有横向滚动，没有脚本报错，图片都能加载，最小可点范围 320×71px；axe 4.12 跑了 48 次，0 违规；键盘焦点可见。关于页在同样的 120 种状态下，新标题都显示在一行里，没有横向滚动，也没有脚本报错，axe 跑了 48 次，0 违规。真正的 Safari 27.2（macOS，1440 宽）：三套主题深浅色下的排版、图片和深色截图切换都正常。iOS 模拟器、真机、Firefox 没有试过。对照图在工作区的 `outputs/home-projects/boards/`。

- **已完成**（2026-11-29，PR #105，分支 `claude/article-comments`）：站主在频道卡片里选了“文章页加评论（Giscus）、真机检查清单、把其他交互给优化一下吧”三件，一个 PR 做完：
  - **文章评论**：四套主题、四种语言的文章页文末都有评论区，用 Giscus，评论存在本仓库的 GitHub Discussions 里，读者用 GitHub 登录后留言和点表情。同一篇文章的所有语言和主题共用一个讨论（按文章 key，term 是 `blog/<key>`）；读到文末附近才加载 giscus；配色按主题和深浅色各做一份；giscus 慢或出错时显示一句说明和「到 GitHub 上查看」。细节见 THEMES.md「文章评论」。合并时 `src/core/data/comments.ts` 的 `categoryId` 还是空的，评论区没有显示；站主在 GitHub 上开了 Discussions、给仓库装了 giscus 应用之后，PR #108 填上 Announcements 分类的 id，评论区上线（第 8 节第 19 问）。
  - **真机检查清单**：[DEVICE-CHECKLIST.md](DEVICE-CHECKLIST.md)，给站主在 iPhone Safari、Mac Safari、触控板上逐项打勾，包括第 8 节第 11 到 13 问和评论。
  - **交互反馈**：先量了四套主题 32 页 1510 个可点元素的四种状态，补上量出来缺的：四套主题按下都有变淡的反馈（明日方舟、终末地首页正文不变）；文章目录点了平滑滚到小节；目录、筛选、可放大的图在指针下有反馈；修好明日方舟文字页每打一个字整列重播进场动画；Blank 和樱色档案页脚的 RSS 点按范围扩到 44px。细节见 THEMES.md「交互反馈」。设计本身等站主看效果（第 8 节第 20 问）。
  - 检查：Node 24.19.0 下 `npm test`（全部通过）、`npm run build`、`npm run showcase:check` 通过；构建产物除样式和脚本包、新增的 8 份 giscus 主题外，所有页面的 HTML 与改动前相同（评论区要填上分类 id 才渲染）。Chrome 158（Playwright）：评论区懒加载、四种语言的 giscus 地址、失败提示、深浅色跟随、无 JavaScript 时的链接；按下反馈、目录平滑滚动（减少动态时直接跳）、明日方舟打字不再重播。真正的 Safari 27.2（macOS，safaridriver）：评论区懒加载、语言、失败提示和深浅色跟随。giscus 配色在 giscus 官网的演示讨论里核对过（八份主题，1440 和 390 宽）。真机、iOS 和 Firefox 没有试过，正是清单要站主做的。

- **已完成**（2026-11-29，PR #104，分支 `claude/footer-section-motion`）：站主看过 PR #103 后要求“页脚左边的栏目链接也加上一样的动效”。终末地和明日方舟页脚的五个栏目链接（文字归档、作品记录、收藏书架、关于这里、友情链接）用上和联系链接相同的效果（终末地：切角强调色块、墨字；明日方舟：信号色字、画出的线、逐字解码），没有箭头。终末地的栏目链接上下各加 3px 内边距放 26px 的色块、外边距抵消，点按扩展层从 12px 改为 9px；明日方舟运行时给栏目链接加上与文字相同的 `aria-label`，读屏不会念到解码中途的字。静止外观、行距和可点范围与改动前相同（Chrome 158 逐像素和逐点测过）。检查：Node 24.19.0 下 `npm test`、`npm run build`、`npm run showcase:check` 通过；Chrome 158 四种语言、深浅色、键盘、减少动态、390 和 360px 触屏按下、点栏目链接换页后页脚完好，联系链接的检查重跑一遍；真正的 Safari 27.2（macOS）指向状态和解码。iOS 模拟器、真机和 Firefox 没有试过。

- **已完成**（2026-11-29，PR #103，分支 `claude/footer-link-motion`）：站主发来终末地页脚联系链接的截图，要求“明日方舟和终末地主题的这些链接跳转也加上动态效果”。只改这两套主题页脚的五个联系链接（GitHub、Steam、发邮件、Instagram、X），页脚的栏目链接、关于页的社交按钮和另外两套主题不变；站主的常设指示是检查通过就提交合并，设计本身等站主看效果（见第 8 节第 16 问，明日方舟的动效原本就在等站主的意见）。细节见 THEMES.md 终末地「动效」和明日方舟「交互动效」两条：
  - 终末地：指向、键盘聚焦或按下时，右下切角的强调色块从左灌满链接，字变墨色，指针离开时色块往右退出；外链箭头往右上飞出、从左下飞回，信封往右飞出、从左边回来。纯 CSS。
  - 明日方舟：字变信号色，1px 信号色线从左画到整条链接下面；文字像计数栏的英文词一样逐字解码（运行时第 6 段，中文和日文用页脚已有的字代替）；箭头同上。触屏不解码，读屏名称不变。
  - 两套主题静止时页脚与改动前逐像素相同；暂停动效时颜色和色块（线）照常，箭头和解码不动；系统减少动态时直接出现终态。构建产物与改动前只差三个样式和脚本包（其余 2635 个文件相同）。检查：Node 24.19.0 下 `npm test`、`npm run build`、`npm run showcase:check` 通过；Chrome 158（Playwright）四种语言 × 深浅色 × 五个链接、键盘、减少动态、暂停按钮（含解码中途暂停）、换页后的解码、390 和 360px 的触屏按下；真正的 Safari 27.2（macOS，safaridriver）的指向状态、动画和解码。iOS 模拟器、真机和 Firefox 没有试过。

- **已完成**（2026-11-29，分支 `feat/threejs-games-blog-projects`）：补写两款 Three.js 单文件小游戏（《CLOUDHERD · 牧云》与《FROSTBLOOM · 霜华》）的四语博客文章并同步收录至作品页（站主先确认简体中文初稿、补录日期与选图方案，看过 4 张四套主题多端实机验收图板后批准提交并开 PR 合并）：
  - **四语博客（8 份，共享 `translationKey`，分类 `creative`）**：新增 `frostbloom-log`（2026-11-14）与 `cloudherd-log`（2026-11-19）的 `zh-CN`、`zh-TW`（台湾用词）、`ja`、`en` 版本，每篇正文嵌入 2 张对应仓库的实机截图（明日方舟、终末地与樱色档案正文恢复彩色展示，Blank 保持黑白单色印刷风，点击均可走原生 `<dialog>` 灯箱放大）。
  - **作品页与双向关联**：`src/core/data/projects.ts` 与 `src/core/i18n/content.ts` 保留 `01 blank-personal-site`，新增 `game` 方向（`游戏` / `遊戲` / `ゲーム` / `Games`）与 `02 cloudherd`、`03 frostbloom` 四语文案，四套主题作品页「全部项目 / Web / 游戏」分类筛选自动启用；`projectJournals` 双向绑定两款游戏与对应文章；`messages.ts` 新增四语键 `projects.repository` 供游戏外链显示“查看 GitHub 仓库”，四套主题 `ProjectsPage.astro` 按项目 `linkKey` 切换文案，Blank 作品页同步兼容无 `darkSrc` 的单主图条目。
  - **实机截图与素材登记**：从站主开源仓库 `laozhej/cloudherd@c2524a3` 与 `laozhej/frostbloom@87a0e3d` 的 `screenshots/` 精选各 6 张（1 主图 + 5 图集，共 12 张，零生成式 AI 图），无裁切按原 `1600×900` 转为 WebP（quality 88，39–152 KB）存入 `public/projects/{cloudherd,frostbloom}/`，逐张登记原始仓库链接、commit、`sourceSha256` 与输出 `sha256` 至 `public/projects/ASSETS.json` 及 `THIRD_PARTY_ASSETS.md`。
  - **实测样式修复与验证**：修复明日方舟（`.ak-work-points span`）与终末地（`.ef-device-points .ef-num`）长要点下编号 `01`–`03` 折行问题，为 `.blank-filters button` 增加 `min-width: 24px` 保证极短筛选词叠加 `::before` 后稳达 44px；新增 `tests/threejs-games.test.mjs` 并同步 `tests/ema-works.test.mjs`。Node 24.19.0 下 `npm test` 340/340 通过、`npm run build` 400 页、`npm run showcase:check` 通过；Chrome 158.0.8127.89（Playwright）覆盖四套主题 × 四语 × 浅深色 × `1440×900` / `1366×620` / `390×844` / `360×780` 共 336 组检查，0 报错、0 横向溢出、0 破图、0 小于 44px 触控目标，28 组 `axe-core`（WCAG 2A/2AA）0 违规，作品筛选、灯箱、双向跳转、四语 RSS / sitemap 与顶栏搜索「牧云」「霜华」均通过（未在 WebKit、真实 Safari 或实体手机上测试）。验收图板在工作区 `outputs/games-draft/verify/boards/`。

- **已完成**（2026-11-29，分支 `feat/ema-inner-pages`）：重做樱色档案剩余内页并收口友链页头，拉齐整套主题的内页完成度（站主在私聊选定“重做剩余内页（推荐）”，看过 5 张改前改后对照板后批准提交并开 PR 合并）。只改樱色档案；首页、关于页、作品页、收藏页、致谢页、404 与另外三套主题均保持不变，无新增文案、无生成式图片。细节见 THEMES.md「Ema 剩余内页」：
  - **文字列表页**（`pages/BlogIndexPage.astro`、`styles/journal.css`）：脱离 Blank 薄壳，改用樱粉纸面档案夹版式，保留 `ArchiveHeading` 与右侧冻结的笔记本线稿 `PagePlate`；奶油纸筛选卡包含 `<search><form>` 搜索、排序、RSS 胶囊与带计数/图标的分类筛选（完整保留 `data-site-*` 挂钩与防 CLS 规则）；下方以胶带点阵最新置顶页搭配旧到新编号的樱粉索引条，深浅色均复用 `shelf.css` 的樱粉色阶。
  - **文章正文页**（`pages/ArticlePage.astro`、`styles/article-page.css`）：脱离 Blank 薄壳，改用樱粉纸面阅读版式，完整保留冻结的 `ArticleArt`（书签飘带、桌面网点角饰、文末落瓣）；顶部留出顶栏安全间距并配返回胶囊与编号，左侧粘性樱粉目录卡（含阅读百分比与 CSS Anchor Positioning 滑动高亮条及回退）与右侧正文对齐（无目录短文居中），正文恢复彩色插图（覆盖 Blank 灰度规则），收细引用块、章节标线、`ProjectJournalLinks` 关联日志卡与文末版权卡，完整保留目录、进度、章节 `#` 锚点、代码块复制/折叠、灯箱与译文回退提示。
  - **友链页头收口与英文撇号核查**（`pages/FriendsPage.astro`）：完整保留 PR #95 的全樱粉配色与 PR #81 的交换友链对齐面板，将旧 Blank `PageHead` 统一改为 `ArchiveHeading`。顺手核查先前记录的英文「Friends’ sites」撇号偏宽问题：PR #92 切到朱雀仿宋（`Site Zhuque`）后，`’` 在 24px 标题中已收紧至 `4.23px`（正文 `2.83px`），改用 Noto Serif 引号字族反而会拉宽到 `6.20px` 且字重不协调，故保持朱雀仿宋原样未改。
  - **样式顺序与验证**：`journal.css` 与 `article-page.css` 在 `EmaLayout.astro` 紧随 `works.css` 导入，守住共享基础样式先于主题样式的打包顺序；`presentation.mjs` 补齐新页面入场浮现目标；新增 `tests/ema-inner-pages.test.mjs` 并同步 `tests/ema-plate.test.mjs`、`tests/ema-article-art.test.mjs`。Node 24.19.0 下 `npm test`、`npm run build`（360 页）、`npm run showcase:check` 全部通过；与基线比对 360 页 HTML 仅预期的 24 个樱色档案页有变化，其余 336 页零差异，7 个未动页面计算样式零差异；Chrome 158（Playwright）四语 × 浅深色 × 5 档视口（1440×900、1366×620、820×1180、390×844、360×780）× 4 页共 160 组状态 0 报错、0 溢出、0 顶栏遮挡、0 小于 44px 触控目标，64 组 `axe-core` 0 违规，筛选/排序/重置/进度/目录高亮/复制交互均通过（未在 WebKit、真实 Safari 或实体手机上测试）。对照板在工作区 `outputs/ema-inner-pages/boards/`。

- **已完成**（2026-11-29，PR #95，分支 `claude/ema-collection-sakura`）：樱色档案收藏页和友链页的配色收成樱粉一系。站主看了收藏页深色截图，嫌分类和卡片“一会绿色一会粉色”，在 Claude Code 的两个方案里选了“全部樱粉一系（推荐）”，看过对照板后选了“认可，开 PR 合并”。原来左边五个分类各占粉、紫、黄、蓝、绿一色，海报卡和游戏卡按第一个题材上色；现在分类都用樱粉，靠图标和名字区分，当前分类亮成粉色，还没有作品的分类是灰色虚线；卡片是纸色，编号和题材字灰色，阴影中性、悬停变樱粉，「官网」「Steam」统一成纸面描边按钮、悬停填满樱粉；只有站主标了最爱的游戏卡有樱粉描边和编号后的小樱花。题材筛选、分组标题、空书架、友链页（标题图标、朋友卡、特别链接、「暂未开放」）一起改，用关于页那组樱粉、玫瑰、花瓣、奶油色；这组色阶在共用的 `shelf.css` 里（`.ema-shelf .sk-*`，和 `about.css` 里关于页那份同值），五色 `tone-*` 删除。顺带修了不是标准 2:3 的动漫海报下面露出一条网点的问题。只改樱色档案；关于页逐元素样式不变，另外三套主题的构建结果与改前完全相同（致谢页的提交热力图随 Git 历史变化，不算）。检查：Node 24 下 `npm test` 333 项通过、`npm run build` 360 页；收藏总览、动漫、游戏、漫画、友链在四种语言 × 浅色深色 × 1440×900 和 390×844 下 axe 4.11 没有违规，新配色文字对比度最低 5.0:1（Chrome 158 自动截图，不是真机）。对照图在工作区 `outputs/ema-collection-sakura/board/`。

- **已完成**（2026-11-29，PR #94，分支 `feat/ema-about-portrait`）：樱色档案个人页（关于页）首屏右侧由代码线稿格替换为无框柔边艾玛立绘（站主选定方案 B 并提供原帖）。选用画师 Mery（Pixiv `24907809`）2026-11-17 发布的《사쿠라바 에마》（[Pixiv 152171335](https://www.pixiv.net/artworks/152171335) `p0`，经核对 Pixiv 元数据 `aiType=1` 非 AI，与站主提供图逐像素一致；公开网站使用授权待核实，记录在 `public/themes/ema/ASSETS.json` 与 `THIRD_PARTY_ASSETS.md`）。经确定性外边缘泛洪去白底、1px 白边去杂色并编码为 `public/themes/ema/assets/about-portrait.webp`（705×1200，163 KB，无生成式 AI 处理），在 `src/themes/ema/pages/AboutPage.astro` 与 `styles/about.css` 以无框透明立绘（`.about-portrait`）置于个人资料卡右侧（900px 以下自动居中排在资料卡下方），对底边与左右裁切边做柔雾羽化融入纸面，浅深色均配柔和投影。同步更新 `tests/about-pages.test.mjs` 与 `docs/THEMES.md`。验证：Node 24.19.0 下 `npm test` 332/332、`npm run build` 360 页、`npm run showcase:check` 全部通过；明日方舟、终末地、Blank 及樱色档案非关于页 HTML 零差异；Playwright Chromium 149.0.7827.55 完成四语 × 1440×900 / 1366×620 / 390×844 / 360×780 × 浅深色共 32 组检查，0 报错 0 破图 0 溢出（未在 WebKit、真实 Safari 或实体手机上测试），验证图在 `outputs/ema-about-portrait/`。

- **已完成**（2026-11-29，PR #93，分支 `claude/search-entry`）：顶栏的全站搜索按钮。站主觉得全站搜索不够显眼（Blank 和樱色档案只在页脚有入口，不滑到底就不知道快捷键），让 Claude Code 参考友站给四套主题各找合适的位置。调研了 soki.moe 和能打开的友链站点（工作区 `outputs/search-entry-research/`）：有搜索的 16 个站全部放在顶栏，没有放页脚的，也没有在顶栏写 ⌘K。看过各主题不同样式的方案稿后，站主定下“顶栏不显示快捷键，页脚保留”，最后选了更简单的做法：只用一个按钮，按下弹出搜索窗口，桌面和手机一样，樱色档案不改。Blank 的顶栏右侧多了一个和语言、深浅色、主题同样的方块按钮；终末地和明日方舟本来就有放大镜，外观不变，读屏名称和悬停提示从「搜索文章 (⌘K)」改为「站内搜索」（四种语言用 `cmdk.trigger`）。细节见 THEMES.md「全站搜索的入口」。樱色档案的构建产物与改动前相同（只有致谢页的提交热力图因构建环境不同而不同）；样式表和脚本没有变化。
  - **验证**：Node 24.19.0 下 `npm test`（新增 `tests/search-entry.test.mjs` 3 项）、`npm run build` 360 页、`npm run showcase:check` 通过。和改动前的构建比：Blank 每页只多这个按钮，终末地和明日方舟只改了名称和悬停提示，样式表和脚本相同。Chrome 158：三套主题 × 四种语言 × 1440×900、1366×620、1100、1024、768（触屏）、390×844（触屏）、360（触屏），1440 和 390 另看深色，共 108 组，都只有一个顶栏搜索按钮，点按范围不小于 44px，菜单仍居中、不和其他按钮重叠、没有横向滚动；鼠标点击、触屏轻点和键盘（Tab 到按钮后回车）都能打开搜索窗口并把光标放进输入框，Esc 关闭后焦点回到按钮（输入框里有字时，第一次 Esc 先清空文字，这是浏览器对搜索框的处理）。改动前后顶栏逐像素比较（四套主题 × 首页、文字、收藏 × 简中和英文 × 五个尺寸）：终末地、明日方舟、樱色档案完全相同，Blank 只多出按钮、其他元素位置不变，页面高度都不变；axe 24 次 0 违规。真 Safari 27.2（macOS，1366 宽）和 iOS Simulator 18.6 的 Mobile Safari（iPhone 16 Pro，402 宽）：三套主题按下按钮都弹出搜索窗口、光标在输入框里；模拟器里点关闭按钮能关上。macOS Safari 的自动化在一次会话里第一次输入之后就收不到输入，所以那里没有验证关闭。没有在真手机上试。脚本和截图在工作区 `outputs/search-entry/`。

- **已完成**（2026-11-29，PR #92，分支 `fix/ema-signal-blend`）：樱色档案两项视觉与排版升级（站主验收并直接授权上线）：
  1. **消除首页胶囊下落区与文字区之间的底色割裂**：移除 `src/themes/ema/styles/stage.css` 中 `#ema-stage .k-signal` 的不透明实色背景，让 `html[data-theme="ema"]` 的 22px 纸面点阵从 `.k-signal` 连续延伸至 `.k-journal`；将 `#ema-stage .k-signal-bg img` 的桌面与移动端底部遮罩调整为渐隐至 `transparent 100%`，并移除 `.k-signal-bg::after` 底部的实色渐层条，仅保留标题与时钟背后的局部径向柔雾护字。
  2. **樱色档案全站衬线字体升级为朱雀仿宋（Zhuque Fangsong，B 方案）**：引入 `TrionesType/zhuque` v0.212（SIL OFL 1.1，许可全文存于 `public/licenses/zhuque-fangsong-OFL.txt`，致谢页四语补齐条目并更新 `THIRD_PARTY_ASSETS.md` 与 `docs/THEMES.md`），用 Playwright 扫描全部 64 个樱色档案页面（四语）实测使用 `"Site Zhuque"` 渲染的 1,370 个唯一字符（含四语标题、导航、引文、收藏片名及动态剧场用字），截成自托管精简子集 `public/fonts/site/zhuque-fangsong.woff2`（434 KB）。在 `src/themes/ema/styles/theme.css` 将 `"Site Zhuque"` 置于 `--blank-serif` 栈首并保留各语言自托管 Noto Serif 兜底（不回退系统字体）；`EmaLayout.astro` 改为预加载 `zhuque-fangsong.woff2` 避免无用 `noto-serif-*.woff2` 预加载警告。同步更新 `tests/self-hosted-fonts.test.mjs`。
  - **验证**：Node 24.19.0 下 `npm test` 329/329 通过、`npm run build` 360 页、`npm run showcase:check` 通过；对比合并前构建产物，明日方舟、终末地、Blank 除法律要求的 12 个 `/credits/` 页外 276 个页面 HTML 零差异；Playwright Chromium 149.0.7827.55 完成四语 × 首页/关于/致谢 × 1440×900 / 1366×620 / 390×844 / 360×780 × 浅深色共 96 组检查，0 报错、0 预加载警告、0 破图、0 横向溢出（未在 WebKit、真实 Safari 或实体手机上测试），验证图在 `outputs/ema-signal-blend/`。

- **已完成**（2026-11-28，PR #91，分支 `feat/ema-manga-panels`）：樱色档案首页漫画分镜墙重排填图 + 胶囊下落区背景立绘（ART-DIRECTION §14.13）。站主指出首页原有代码画方格太空虚，提供了 8 件非 AI 的 Pixiv 同人漫画与横幅插画（经逐一核对 Pixiv 元数据均为非生成式 AI 作品，裁切坐标、原始与输出校验值及未确认公开使用授权说明已记入 `public/themes/ema/ASSETS.json` 和 `THIRD_PARTY_ASSETS.md`）。首页分镜重排为 14 格：四周 10 个显眼大格填入精准裁切的漫画分镜，左上樱枝、左侧文字区及艾玛两肩正后方保留 4 块留白网点/花瓣呼吸格；浅色用奶油纸正向 `multiply` 叠印，深色按站主反馈去掉反色负片感，改为月夜紫灰纸底（`#433e54`）正向 `multiply` 叠印。首页下方胶囊下落区（`.k-signal`）选用艾玛横幅插画（Pixiv `143145233`）作懒加载背景并配柔和纸雾护字。艾玛五张立绘仍保持零滤镜；Journal 页头分镜条与文章页装饰不动；明日方舟、终末地、Blank 首页构建产物逐字节不变。站主选定微调 A（保留现有 10 格漫画 + 留白呼吸区）。验证：Node 24.19.0 下 `npm test` 328/328 通过、`npm run build` 360 页、`npm run showcase:check` 通过；Playwright Chromium 149.0.7827.55 检查四语 × 1440×900 / 1366×620 / 390×844 / 360×780 × 浅深色 0 报错 0 溢出（未在 WebKit、真实 Safari 或实体手机上测试），审查图在工作区 `outputs/ema-manga-panels/`。

- **已完成**（2026-11-28，PR #90，分支 `claude/ak-ef-inner`）：明日方舟和终末地的内页各有自己的版式。站主问“我们应该如何优化或者重新设计明日方舟/终末地主题的页面，不然就只是 blank 加了一些元素而已”，看过 Claude Code 的方案（明日方舟做成档案终端，终末地做成工业手册）后选了“内页一起重做”，看过对照稿后选了“认可，开 PR 合并”。文字、作品、文章、收藏、友链五种页面在两套主题里都不再用 Blank 的页面组件，各有 `pages/*Page.astro`、页头 `components/PageHead.astro` 和样式表 `styles/pages.css`（细节见 THEMES.md 两节的「内页」）；致谢和 404 仍是 Blank 的页面。数据、搜索、筛选、排序、⌘K、RSS 和三类文章、作品与开发记录的互链都用原来共用的那一套；没有新文案，只加固定英文小标（Index、Search、Type、Status 这类）。明日方舟的颜色和字体不变（第 3.5 节）。
  - 明日方舟：页头是三角网格加裁切的背景大字（用和标题不同的词，比如文字页是 Records），标题下是信号色铭牌，右边是墨色的点阵计数牌；文字页左边是检索栏（搜索、带篇数和指示灯的分类、排序、RSS），右边第一篇是首页那块信号色「Latest record」点阵牌，其余是一行一篇的档案表；作品页是工程档案（取景框里的截图、规格表、开发记录、胶片边的截图联系表）；文章页标题区是档案卡（点阵编号和分类、日期、字数、时长）；友链页是通讯录。收藏页沿用共用结构，换上新页头，分类栏加了指示灯。
  - 终末地：页头是首页铭牌的大字、黄色底色的页名、空心大数字的计数和底边的斜线纹；文字页的工具放在带墨色页签的看板上，最新一篇是首页那张斜切白卡，其余是带切角的作业记录（`// 03`）；作品页是设备规格卡（两角切掉、页签、斜线纹阴影、空心编号、参数表），卡下的截图按拍摄日期分组；文章页标题区是斜切卡，正文小标题前加 `//`；友链页是细线登记册，空的地方用斜线纹。
  - 检查（Chrome 158，Playwright）：两套首页四种语言 × 浅色深色 × 1440×900 和 390×844 共 32 张整页截图与改前逐像素相同；两套主题的关于、致谢、404，Blank 和樱色档案的首页、文字、作品、收藏、友链、文章：构建出的 HTML 与改前相同（统一资源哈希后），1440×900 浅色和 390×844 深色下逐元素比对的盒子和计算样式（含伪元素）也相同（整页截图在这些页面上有图片加载时机造成的噪声，所以不用像素比）。新内页在四种语言、浅色深色、1440×900 和 390×844（触屏）共 256 种状态下：axe 4.11 没有违规，没有横向溢出，没有脚本报错，页面里能按的东西都有 44px 的可点范围（文章目录 44px，和改前相同）。终末地收藏页的黄色当前分类块原来在深色模式下被 axe 判成对比度不足（黄块画在整行下面，axe 看不到），现在把它放在行和文字之间，外观不变。真机、真正的 Safari 没有试过。对照图在工作区 `outputs/ak-ef-inner/board/`。
- **已完成**（2026-11-28，PR #84，分支 `claude/ema-radio-seek`）：樱色电台可以控制播放位置。站主发来控制台截图问“怎么这里不能控制歌曲位置？马上修复”：原来的进度条只是显示用的细条。现在它是一个进度滑块，外观仍是细条加一个粉色圆点，可以点、拖，也可以用方向键前后跳（每次 1 秒），读屏读作“播放进度 00:32 / 03:02”，点按范围 44px（与上下空隙重叠，面板高度不变）。还没开始播放时也能先选位置，开始播放后从那里接着放；切歌从头开始。新增读屏名称 `ema.radio.seek`（四种语言）。只改樱色档案的控制台。检查：Chrome 158（Playwright）1440×900 浅色、390×844 深色，点、拖、方向键都能跳转，0 报错；合并后又用 safaridriver 测了真正的 Safari：macOS Safari 27.2 在线上网站（1440 宽）点、拖、方向键、播放中点按都跳到对应时间；iOS 模拟器 iPhone 16 Pro（iOS 18.6 的 Mobile Safari，402×678）用模拟手指点按、拖动、边播边跳都正常，跳后接着播放。模拟器连不上外网（本机走代理），测的是最新 `main` 的本地构建。线上跳到还没缓冲的位置时 Safari 会停 3～4 秒再播，原因是网络（取一段音频首字节要 1～1.4 秒），不是代码问题；要不要加“缓冲中”提示等站主决定。没在真 iPhone 上试过。

- **已完成**（2026-11-28，PR #82，分支 `claude/about-rebuild`）：重做终末地、明日方舟和樱色档案的关于页。站主说终末地和明日方舟的个人页“太像 blank 了……能不能回炉重造一下，使用 arknights 相关的 skills”，樱色档案的个人页“可以展现出自己的风格，然后再保留原主题的特色，没有必要一直参考 yuimi 的网页”。Blank 的关于页不变。站主看过对照图后两项都选了合并。
  - 终末地（照 endfield-ui）和明日方舟（照 hypergryph-graphic-design）：两套主题原来直接用 Blank 的关于页，现在各有自己的页面，细节见 THEMES.md 两节里的「关于页」。终末地是大字名牌加空心编号索引板，明日方舟是档案页式首屏加「旭」字方块；下面都有工具、游戏图、角色名册（先显示 16 个）、动画海报和近况。没有新文案，只加固定英文眉标。两套主题其他 24 种页面（各语言、两种尺寸、深浅色，共 96 种状态）逐元素比对与改动前完全相同，构建产物除 12 个关于页外与改前相同（统一资源哈希后）。关于页多显示的名字补截进 `public/fonts/site` 的四个字体文件，原有字全部保留。
  - 樱色档案：第一版方向稿（名字加来信加贴在页面上的档案卡）站主问左边的文案栏要不要改，并指出下面的分类色和粉色不搭；随后站主提出照参考图的排法“个人卡片在左侧，右边再放个漫画或者插图”，只用于樱色档案。现在是左边个人卡片、右边一页用代码画的原创分镜（`components/AboutManga.astro`，不用参考站或任何他人的图，也没有生成式 AI 图），下面是目录标签和五章，颜色统一为樱粉一系。细节见 THEMES.md「Ema 关于页」和 ART-DIRECTION §14.12。
  - 检查：Chrome 158（Playwright）四种语言、1440×900、1366×620、768、390×844、360 宽，深浅色，axe 0 问题，点按范围都不小于 44px，键盘逐个聚焦可见。没有在真正的 Safari 或真手机上看过。对照图在工作区 `outputs/about-rebuild/review/`。

- **已完成**（2026-11-28，PR #81，分支 `claude/friends-exchange-align`）：Ema 友链页交换友链区左右两栏对齐。站主发来截图说“左右两个信息栏没有对齐”：右栏申请条件是一整块带边框的面板，小标题在面板里；左栏的“本站信息”小标题在名片外面，名片下面又是一块单独的字段框，复制按钮在框外，所以两栏顶边差一截，底边也不齐。现在左栏也是同样的面板（小标题、本站名片、字段、复制按钮都在里面，字段不再单独加框），两块面板顶边、小标题、底边对齐、等高，复制按钮贴左面板底边，栏宽由 1 : 1.15 改为 1.2 : 1，让右栏底部空白少一些；900px 以下仍上下排。只改 `themes/ema/styles/friends.css`；Blank、终末地、明日方舟的交换区是左标题右正文的单栏，没有这个问题，构建产物逐字节相同。对照图在工作区 `outputs/friends-exchange-align/review/`。
- **已完成**（2026-11-28，PR #79，分支 `claude/friends-page`）：友链页。站主让 Claude Code 和 Gemini 讨论友链怎么设计和排版，看过 Claude Code 的方案后回复“Go with your recommendations.”；看过截图后选了“推送、开 PR 并合并”。新加 `/friends/`，四套主题、四种语言都有：朋友（还没有，先是空状态）、特别链接（致谢页已列的 Yuimi-chaya、Astro、Tabler Icons、sakura.js）、暂时失联（有站点时才出现）、交换友链（暂未开放，本站信息可一键复制，写了申请条件和收录说明）。入口在四套主题的页脚和关于页，⌘K 也能搜到，不进主导航；按站主在另一次讨论里的勾选，终末地和明日方舟页脚的栏目列表同时补上了收藏。GitHub Actions 每天检查一次朋友站点，连续 7 次打不开才移到暂时失联，不删除，`friends.ts` 的 `status` 可以手动覆盖。细节见 THEMES.md「友链」。终末地和明日方舟的页面 HTML 除页脚多两项、关于页多一个链接外与改动前相同（样式表只在末尾加了友链页用的规则），首页页脚以上的元素位置和逐屏截图都与改动前一致。对照图在工作区 `outputs/friends-page/review/`。朋友名单和什么时候开放申请等站主决定（第 8 节第 17 问）。

- **已完成**（2026-11-28，站主批准合并，分支 `feat/cmdk-serendipity-perf`）：完成站主选定的前 5 项交互、展示与底层性能优化，并按最新 `main`（含 145 部电影、56 部已看动漫与明日方舟官网级动效）对齐并补截自托管字体子集：
  1. **全站 `⌘K` / `Ctrl+K`（及 `/`）快捷搜索与命令面板**：构建期按四语生成静态索引（`/search-index.json`、`/{zh-TW,ja,en}/search-index.json`，排除出 sitemap），覆盖栏目、文章、作品及 224 件收藏条目；原生 `<dialog closedby="any">` 弹窗（含 WebKit 轻关闭回退、输入法安全 `Enter`、不锁死根节点滚动条）内置深浅色、动效、主题与语言快捷切换，四套主题独立皮肤，明日方舟与终末地直接复用顶栏搜索图标零像素改动。
  2. **收藏页「随机抽一部」推荐（Serendipity）**：`SerendipityPicker.astro` + `serendipity.mjs` 挂载于四套主题收藏总览与有内容分类架，渐进增强（无 JS 隐藏）、跟随当前筛选子集且避免连续重复抽取。
  3. **构建期真实 `git log` 52 周静态提交热力图**：`git-activity.mjs` + `CommitHeatmap.astro` 置于致谢页 `07 / EVOLUTION`，纯静态内联 SVG 零 JS 可见，四套主题明暗五阶色阶，窄屏默认靠右展示最新活跃周；`.github/workflows/deploy.yml` 补齐 `fetch-depth: 0`。
  4. **长代码块自动折叠与不可选中行号**：`prose.mjs` 为 `>= 18` 行代码块提供渐隐折叠与 44px 四语展开/收起按钮（无 JS 默认展开），CSS counter 行号不污染剪贴板复制内容。
  5. **底层性能与控制台修复**：`FontLinks.astro` 改用 `<meta name="site-font-pieces">` 消除客户端换页 `/null` 404（第 4.1 节第 5 项）；长收藏架首屏以下卡片启用 `content-visibility: auto` + `contain-intrinsic-size` 并限制大列表筛选 View Transition 命名上限（24 项）；生产路由改为直传主题布局并补齐 `JetBrains Mono` 显式导入，实现按主题拆分 CSS（单页首屏 CSS：Blank `291 → 125 KB`、Arknights/Endfield `291 → 166 KB`、Ema `383 → 260 KB`）。
  - **验证**：新增 `tests/batch3-cmdk-serendipity-perf.test.mjs`，全量单测、构建与 `showcase:check` 通过；Chrome 158 与 Playwright WebKit 27.2 双引擎验证 0 报错 0 `/null` 404、明日方舟与终末地冻结首页 0 像素差异、12 组四主题明暗 `axe-core` 0 违规、44px 触控与多视口 0 溢出，审查图板见 `outputs/batch3-cmdk-serendipity-perf/review/`。

- **已完成**（2026-11-28，PR #75，分支 `claude/arknights-motion`；设计待站主验收）：站主要求“给明日方舟主题增加更多的交互效果，让其更加接近明日方舟官网的那种效果，但是又不失去之前的特色”。agent 先录下官网 <https://ak.hypergryph.com/> 的实际交互（工作区 `outputs/arknights-motion/reference/`），再对应到本主题已有的元素上：打开首页时点阵牌的亮点从散开的位置聚拢（官网「设定」的点阵徽标），鼠标在牌上移动时格子被推开（官网徽标让出空洞）；首页四个区段第一次滚到时依次进场，游戏面板从右一块接一块滑入（官网每屏的进场和「更多内容」）；背景大字随滚动平移；指向日志里的一篇时，它的编号以大号描边字浮现（官网列表的悬停）；计数栏的英文词逐字解码，进度线上标出各区段，首屏有“Scroll”提示；深色模式下指向的栏目变成信号色；主题内换页时顶栏不动、栏目下的线滑到新栏目，新页面在竖向扫描线后面横向揭开（官网切换栏目的擦入）。颜色、字体、版式、间距和五个区段都不变：系统减少动态时 102 种页面、尺寸和深浅色组合逐元素比对，计数栏以外完全相同；Blank、樱色档案、终末地的 168 个页面构建产物与改动前相同（只差共用样式表的文件名）。动效暂停或减少动态时都不播放，没有 JavaScript 时内容完整。细节见 THEMES.md「明日方舟」的「交互动效」，录像和对照在工作区 `outputs/arknights-motion/review/`。新增 `tests/arknights-motion.test.mjs`（9 项）。
- 2026-11-28，动漫收藏页按站主确认的 Notion 已看清单收录 56 部，其中 50 部为本次新增，关于页仍展示原有的 6 部精选。每部都有本地封面、四语片名和年份。系列使用代表封面时，年份注明对应封面作品。数据见 `src/core/data/anime-list.ts`，图片出处见 `public/animes/ASSETS.json`。

- 2026-11-28，站主同意公开电影清单中片名、海报和年份都已确认的作品。本次导入 145 部，按 Notion 原顺序排列，片名支持四种语言，海报随站点托管。另有 10 条待确认具体作品或版本。电影数据在 `src/core/data/movies.ts`，逐张海报的出处见 `public/collection/ASSETS.json`。

- **已完成**（2026-11-28，站主批准合并，PR #72，分支 `feat/polish-reading-ab`）：在参考 `soki.moe` 及友链调研后，按站主选定的方案 A + B 完成表面层级打磨、微交互增强与文章阅读/个人记录补充（并在 PR #71 基础上对齐，补截自托管字体子集）：
  - **方案 A（表面一致性与微交互）**：将 Ema 散落的圆角与阴影统一为 3 档圆角（`--ema-r-sm/md/pill`）与 3 档阴影（`--ema-shadow-flat/lift/panel`），并在关于页区分可点击卡片（游戏/动漫悬停轻抬）与静态参考卡片（技术栈/角色/现在安静平贴）；为 Blank 与 Ema 增加 `:active` 触感轻压，并将顶栏语言/主题菜单改为触发源锚定（`transform-origin: top right`）的可打断 `::details-content` + `@starting-style` + 独立 `transition-behavior: allow-discrete` 过渡；在 `src/core/features/collection.mjs` 为分类切换、排序切换与重置加入局部 View Transition（`view-transition-class: site-collection-item`），跳过搜索输入、`popstate`、暂停/减少动态、收藏切架与终末地主题。
  - **方案 B（文章阅读与个人记录）**：在 PR #71 的 `reading-time.mjs` 与 `prose.mjs` 基础上，为文章列表行（`PostRow.astro`）补充预计阅读时长、为四套主题适配复制按钮与提示气泡主题色；粘性目录显示实时阅读百分比（无 JS 自动隐藏）并以 CSS Anchor Positioning + `border-inline-start` 绘制平滑滑动高亮条（带 `@supports not` 回退）；文末新增双栏信息卡（`.site-colophon`，严格遵循 `CONTENT_LICENSE.md` 无虚构许可）；在 `animes.ts` 与关于页预留可选 `status`/`note` 字段；致谢页新增四语 `07 / EVOLUTION` 建站演化时间轴。
  - **验证与字体**：新增 `tests/polish-reading-ab.test.mjs`，全量单测与 `showcase:check` 通过，明日方舟与终末地冻结首页逐像素一致，Chrome 158 与 Playwright WebKit 27.2 多视口交互验收及 axe-core 48 轮 0 违规（未测实体手机与独立 Safari），新增用字已补截进 `public/fonts/site/`；前后对照图板见 `outputs/polish-reading-ab/review/`，细节见 THEMES.md。
- **已完成**（2026-11-28，站主批准上线，PR #71，分支 `feat/batch2-reading-ema-terminal`）：完成第二批阅读与站点体验升级及艾玛首页浮动代码框创意化：
  1. **可见 RSS 入口与 XSLT 样式表**：四套主题文章归档新增 44px `RSS 订阅` 按钮，Blank 与 Ema 页脚补充本地化 RSS 链接，新增 `public/rss.xsl` 并挂接至四语 RSS Feed（WebKit 27.2 直接渲染为排版页；Chrome 158 已移除内置 XSLT 解析器，RSS 阅读器不受影响）。
  2. **文章字数与阅读时长**：新增 `src/core/content/reading-time.mjs`，在四套主题 × 四语文章页显示字数与预计阅读分钟数。
  3. **章节 `#` 锚点、代码块复制与原生 `<dialog>` 图片灯箱**：新增 `src/core/features/prose.mjs`，支持章节标题 `#` 一键复制链接、Invoker Commands（`command="--copy"`）代码块复制按钮（触屏文档流置于 `<pre>` 上方、桌面悬停/聚焦显示，含 VoiceOver 去重与 44px 触控面积）、正文图片与艾玛 Works 截图原生 `<dialog closedby="any">` 灯箱（含 Safari 轻关闭回退、顶层进出场过渡回退与 `overscroll-behavior: contain` 滚动隔离）。
  4. **JSON-LD 结构化数据与艾玛樱粉选中色**：`SiteMeta.astro` 为首页输出 `WebSite`、文章页输出 `BlogPosting`；Ema 新增浅深色樱粉 `::selection`。
  5. **艾玛首页浮动代码框创意化**：参考 Yuimi `fuyukawa-kagari`，将 `.k-terminal` 升级为三色马卡龙圆点 + `~/sakura.sh` 磨砂玻璃浮动终端窗，循环键入 4 条基于站主真实共享数据的单行命令，入场后仅走合成层缓慢漂浮并严格服从减弱动效与暂停开关；同步收紧竖屏平板间距。明日方舟（`4013px`）与终末地（`2073px`）首页指纹与基线一致，`npm test` 271 项全绿，`npm run build` 160 页，`showcase:check` 通过，Chrome 158 与 WebKit 27.2 验证通过。
- **已完成**（2026-11-28，站主批准合并，PR #69，分支 `feat/default-arknights`）：将**明日方舟（Arknights，`AK / 04`）**设为默认根路径主题与规范主题（`canonicalTheme = "arknights"`），Blank 迁至 `/themes/blank/`（修正 `BlankLayout.astro` 链接与首页进场路径判断），旧 `/themes/arknights/...` 保留 `noindex` 瞬时跳转页（保留 query 与 hash，排除在 `sitemap-0.xml` 之外），404 缺失路径提示移入公共层 `src/core/features/runtime.mjs`，并同步更新深色终端风四语 OG 分享图（`neroarataki.com`）。四套主题页面指纹与基线一致（明日方舟 `4013px`、Blank `2257px`、终末地 `2073px`、Ema `4176px`），Chrome 158 与 WebKit 27.2 验证通过。
- **已完成**（2026-11-28，站主批准合并，PR #68，分支 `fix/batch1-domain-cwv-typo-avatars`）：完成对标 `soki.moe` 及友链后的第一批基础修复：
  1. **规范域名统一为 `https://neroarataki.com`**：同步 `astro.config.mjs`、`public/robots.txt`、sitemap、RSS、Ema 资料卡地址、OG 图与 `showcase/` 校验。
  2. **消除筛选栏首屏 CLS 与修正 LCP 图片优先级**：`ColorModePreference.astro` 在首屏前写入 `data-site-js="true"`，使筛选栏在有 JS 时首屏直接占位（无 JS 仍隐藏），Ema Games CLS 由 `0.3202` 降至 `0.0008`，Blank Blog 由 `0.0417` 降至 `0.0002`，Blank Games 由 `0.0171` 降至 `0.0002`；首屏前 3 张游戏封面取消 `loading="lazy"`，首图与 Ema 关于页头像提升 `fetchpriority="high"`。
  3. **英文弯引号比例字形与 Blank 移动端目录单行**：从 Noto Sans / Noto Serif 仅切出 4 个比例弯引号码位（`public/fonts/latin/`，各约 1.6 KB，仅 `:lang(en)` 加载），英文撇号宽度从 `12–30px` 降至 `2.1–8.1px`；Blank 移动端 `.bj-index a` 首列放宽至 `6.5rem` 并禁止折行，`02 / PRACTICE` 恢复单行。
  4. **角色头像减重与首屏按需加载**：65 张 `320×320` 头像缩放为 `160×160` WebP（保留 `ema-sakuraba.webp` 与 `yuki-tsukishiro.webp` 原样不变），总大小 `2,118 KB → 648 KB`（-69%）；首屏前 CSS 隐藏第 7 张及之后的折叠项，About 首屏头像下载由 `44` 张（`1,299 KB`）降至 `6` 张（`115 KB`，-91%）。

- **已完成**（2026-11-28，站主确认推送合并，分支 `copy-fixes`）：按站主选定的方案 A、B、C 完成全站四套主题、四种语言的文案校对与润色、`showcase/` 案例文档同步更新，并补截 12 个自托管字体子集文件（不改布局和样式）：
  - **方案 A（错漏与一致性修正）**：Blank 关于页英文版不再重复两行 `PERSONAL PROFILE`（人名下改为 `Nero`，中日文为 `Asahi Arataki / Nero`）；樱色档案游戏页英文版省略重复副标题，显示 `Game shelf`；终末地首页第三节眉题统一为 `// 03 Currently`（`<section>` 保留本地化 `aria-label`）。全站英文名统一为 `Asahi Arataki`；关于页游戏小节标题由 `GAMES / 作品` 改为 `GAMES / 喜欢的游戏`（四语同步）；移除未使用的 `about.contact` 占位；简中项目案例按钮去掉多余的「（中文）」（同步更新 `showcase/check.mjs`）；更新致谢页 `02 / ADAPTATION`、`credits.fontHosting` 与 `06 / MEDIA`（补齐 OtoLogic CC BY 4.0 署名与音频清单）；修正终末地/明日方舟英文 `favourite` → `favorite`、英文喜欢的游戏副标题改用 `Action & RPG`、`NOW STATUS` → `CURRENT STATUS`、日文量词 `作` → `本` 与敬体/口语混用、电台曲名 `（スロー）`、首页 `03 / ゲーム`、4 条游戏日文名与角色/人名空格、繁中台湾用词及个人资料中英文空格。
  - **方案 B（去模板腔与人称润色）**：精简全站泛滥的「慢慢……」与空泛元说明（仅保留 Blank 首页 `home.statement2` 以与 OG 分享图一致），Ema 页脚改为 theme 自己的 `ema.home.diary`；将致谢页素材说明从第三人称代理备注改为自然的第一人称/站主口吻（保留全部出处与未确认授权边界）；理顺个人状态、工具说明与近况（`视觉方向` → `站点规划`），不编造任何新事实，不动文章 `dev-log-01` 正文。
  - **方案 C（`showcase/` 案例文档同步）**：更新 `showcase/README.md`、`docs/01`–`05`、`provenance.md`、`gallery/README.md` 至四主题、四语言、128 页、255 项测试、真实博文 `dev-log-01`、MP3 电台、自托管字体（含 PR #62 的 Ema 英文 Nunito）与无 Live2D 的现状；用 Chrome 158 重跑 16 个作品页与 6 项交互检查并更新 `showcase/browser-checks.json`。画廊 6 张 PNG 及 `manifest.json` 仍保留 2026-10-31 快照，等站主定稿页头美术与截图清单后再统一重拍（第 3.3 节）。
  - **字体与验证**：Chrome 158 扫描全部 128 页并把全部新增字符补截进 `public/fonts/site/` 的 12 个 `.woff2` 文件；`tests/i18n.test.mjs` 与 `tests/ema-games.test.mjs` 同步更新。

- **已批准**（2026-11-28；2026-11-30 起由 PR #119 的本站花瓣取代，Sakura.js 已删除，见第 1 节）：站主觉得 Ema 的樱花“不够明显，只是一小部分花瓣飘落”，先在 PR #63 把自绘花瓣加到首页 42 片；站主又觉得那个花瓣形状“像 AI 生成的”，要现成的网页素材。agent 给了对比页（现在的、sakura.js、Noto/Twemoji/Fluent 的整朵 🌸、混合），站主选“直接使用 sakura.js”。现在 Ema 的花瓣由 npm 包 `sakura-js`（Jeroen Hammann，MIT，锁定 1.2.0）生成，样式用它自带的；本站只设了花瓣大小（11–17px）和落下的间隔（桌面首页 200ms、内页 280ms，手机 260ms / 360ms，同屏约 40 / 25 / 24 / 18 片），由 `src/themes/ema/lib/sakura.mjs` 在动效暂停、减少动态效果和站内跳页时停掉。致谢页第 06 节记了出处和许可。对比页和截图在工作区 `outputs/ema-petal-styles/`、`outputs/ema-sakura-js/`。
- **已批准**（2026-11-28，站主确认合并发布）：新增邮件、Instagram 和 X。四套主题的关于页使用纯图标圆钮，樱色档案首页资料卡的五个圆钮采用主题樱粉色，名字旁保留「关于我」文字链接。各主题页脚同步显示新联系方式。桌面和手机截图在工作区 `outputs/sakura-social-circles/`。
  正式域名一度把「发邮件」改写成 Cloudflare 保护页的链接。公开联系方式现使用 Cloudflare 的 HTML 注释保留原生邮件链接，访客关闭 JavaScript 时也能使用。

- **已完成**（2026-11-28，PR #62）：站主觉得英文文案的字体“看着有些旧”，指定改 Ema 的正文。原因是英文从来没有单独选字体，Ema 的英文字母借的是霞鹜文楷（来自 Klee One 的教科书手写体）。agent 给了现状加三款候选的对照图（Figtree、Nunito、Literata，文章页、关于页、文字列表与首页、手机），站主选了 B，Nunito。现在 Ema 的英文页面正文用 Nunito，页面里的中文仍是霞鹜文楷；简中、繁中、日文页面和其他三套主题不变。Nunito 通过 Fontsource 自托管，英文页面预加载它的拉丁字母文件（约 39KB），有 ō、š 这类带变音符号字母的页面再多取一个约 36KB 的扩展分片；致谢页四种语言加了条目和许可。细节见 THEMES.md「自托管字体」。对照图在工作区 `outputs/ema-latin-body/board/`。
- **已完成**（2026-11-27，PR #60）：站主要求“把字体统一一下，让网站使用我们自己已经找好的独有字体而不是系统字体”，不喜欢 Windows 的默认字体，要日系风格，按 agent 的推荐来；看过对照图后选了“合并上线”。四套主题都改成自托管字体：Ema 正文霞鹜文楷（繁中霞鹜文楷 TC、日文 Klee One），标题和导航 Noto Serif；Blank 用 Noto Sans 和 Noto Serif；终末地和明日方舟的中日文用 Noto Sans，原来的英文字体不变；标签统一 JetBrains Mono。全站用字截成 12 个小文件，新字由同款字体的分片补上。细节和实测大小见 THEMES.md「自托管字体」。对照图在工作区 `outputs/self-hosted-fonts/board/`。明日方舟已冻结，这次只换了中日文字体，站主的请求说的是整个网站。上线后在模拟 4G 下复查（Chrome 158，冷缓存）：首屏文字出现的时间基本不变，Ema 首页的立绘因为和字体同时下载晚了约 0.8 秒；PR #61 把补字用的分片样式表改到页面加载完、浏览器空闲时再取，省回约 0.15 秒和 100–200KB，并把 main 上新加的联系方式用字（信、送）补进截取文件。
- **已完成**（2026-11-28，PR #70；设计待站主验收）：站主要求“下一个版本我们参照 soki 的网站的结构，把‘游戏’栏目改为‘收藏’，同时加入如图所示左侧的分类栏，我们有‘漫画，动漫，电影/电视剧，游戏’这五个区分”，“尽量在不同主题间发挥不同的动态效果”，“让 profile 里面的‘更多游戏’能够超链接到收藏的‘游戏’分类”，随后补充“四个主题都要”。“电影/电视剧”按“五个区分”理解为两类。四套主题、四种语言都有收藏总览和五个分类页（`/collection/` 和 `/collection/{manga,anime,movies,tv,games}/`），顶栏第四项改为“收藏”，原来的 `/games/` 跳转到收藏的游戏分类（保留筛选和锚点，`noindex`）。左侧分类栏带数量，桌面上随页面滚动保持在顶栏下方，手机上变成分类格子；分类页有类型筛选、搜索和按类型分组。游戏 23 款、动漫 6 部来自原有数据；该版上线时漫画、电影、电视剧还没有数据，显示“这一格还空着”，添加方法写在 `src/core/data/collection.ts` 开头。Ema 的游戏分类沿用站主 11-27 选定的游戏柜。四套主题各有自己的分类栏样式和换页动效（Blank 淡入上浮、Ema 落定加樱花、终末地切入、明日方舟扫描），当前项的标记在分类之间滑动，页头和分类栏不动。关于页“喜欢的游戏”下面的“更多游戏”在四套主题都链到游戏分类。收藏页的新字（漫画、电视剧、影集、藏等）补进了 12 个自托管字体的截取文件：每个文件都保留原来的全部字，各大 6–18KB，收藏页不再另取字体分片。细节见 THEMES.md「收藏」，截图和录像在工作区 `outputs/collection/`。设计是 agent 定的，等站主看过后决定保留或调整。
- **已完成**（2026-11-27，PR #60）：站主要求“把字体统一一下，让网站使用我们自己已经找好的独有字体而不是系统字体”，不喜欢 Windows 的默认字体，要日系风格，按 agent 的推荐来；看过对照图后选了“合并上线”。四套主题都改成自托管字体：Ema 正文霞鹜文楷（繁中霞鹜文楷 TC、日文 Klee One），标题和导航 Noto Serif；Blank 用 Noto Sans 和 Noto Serif；终末地和明日方舟的中日文用 Noto Sans，原来的英文字体不变；标签统一 JetBrains Mono。全站用字截成 12 个小文件，新字由同款字体的分片补上。细节和实测大小见 THEMES.md「自托管字体」。对照图在工作区 `outputs/self-hosted-fonts/board/`。明日方舟已冻结，这次只换了中日文字体，站主的请求说的是整个网站。
- **已完成**（2026-11-27，PR #58）：四套主题的无语言前缀入口及缺页会按浏览器偏好顺序选择简体中文、繁体中文、日语或英语，全部不匹配时显示英语。手动保存的选择优先，带语言前缀的链接直接打开指定版本。 即使页面脚本仍在下载，点击语言菜单也会保存选择。

- **已完成**（2026-11-27，PR #55）：站主看过与 soki.moe 的对照后，要求“补动态效果，增加并优化”，看过录像对照后选了“全部合并上线”。这次只改 Blank 和 Ema，终末地和明日方舟没有动。全站 127 页在桌面、手机、浅色、深色下逐元素比对（减少动态），计算样式和位置与改动前都相同，所以变化只在动起来的时候出现。新增和改动的动效有：深浅色从按钮处圆形展开（两套主题），首页首次完整打开时内容依次浮现（两套主题），Blank 的滚动浮现和标题下划线的划出动画，Ema 首页目录卡的悬停上浮，Ema“向下浏览”箭头从硬闪改为柔和的波动。动效暂停或系统减少动态时全都不动。细节见 THEMES.md「Blank 和 Ema 的动效」。录像抽帧的前后对照在工作区 `outputs/motion/board/`。
- **已完成**（2026-11-27，PR #56）：站主把 soki.moe（<https://www.soki.moe/friends>，源码 SokiSama/Next-Sukoshi）和本站对照后问差在哪里。agent 的对照结论按影响排是：字体、视觉语言、布局和内容、动效、细节，对照图和录像在工作区 `outputs/soki-compare/`。站主选了“先修字体”，又要求 Ema 的网页宋体“下一步做，先给对照”，看过对照后选了“全部合并上线”。这一项改了三件事。一是 Blank 和 Ema 的等宽字体：原来 macOS 和 iOS 上会退成 Courier，现在 Safari 用 SF Mono，Chrome 和 Firefox 用 Menlo，Windows 不变。二是阅读和界面文字收成 12、14、16、20、24、30px 六档，大标题和画面里的字不动。三是 Ema 的中日文宋体改用自托管的 Noto Serif SC、TC、JP，只截取页面用宋体显示的字，致谢页有条目。细节见 THEMES.md「字体与字号」。终末地和明日方舟只有致谢页多了 Noto Serif 的条目（字体许可要求），其余 56 页在桌面、手机、浅色、深色下逐元素比对，计算样式和位置都相同。前后对照在工作区 `outputs/font-stacks/board/` 和 `outputs/ema-serif/board/`。
- **已完成**（2026-11-27，PR #57）：深浅色可以回到“跟随系统”。站主看过 soki.moe 友链站点的调研（工作区 `outputs/friends-research/`）后，同意修改 AGENTS.md 里“不设自动选项”的规则，条件是“要保证体验和交互不会受到影响”。所以没有加第三个按钮，也没有做三档轮换（轮换时每按三次就有一次看不出变化）：四套主题的深浅色按钮外观、动效和每次按下的结果都和以前一样，每按一次都换到另一种模式；只是换到的正好是系统当前的模式时，不再存下这个选择，页面重新跟随系统。以前访客点过一次就一直锁定，只有清掉浏览器数据才能回到跟随系统。改动前已经存下的选择保留，直到访客再按按钮。构建产物里 128 页除了导航脚本的文件名都和改动前相同，CSS 没有变化，脚本里只改了保存这一步。Chrome 158 和 WebKit 27.2 里，四套主题 × 四种语言 × 桌面（1440×900，鼠标）和手机（390×844，触屏）都按过两次并切换系统深浅色，另外检查了键盘、主题内换页、减少动态和改动前已存的选择；脚本和结果在工作区 `outputs/color-mode-system/qa/`。真正的 Safari、实体手机和 Firefox 没有试。AGENTS.md 和 THEMES.md 的规则同步修改。`npm test` 245 项通过（`tests/preferences.test.mjs` 加了 5 项、改了 1 项）。
- **已批准**（2026-11-27）：今后的页面和动效可以按本站内容独立设计，Yuimi 作为可选参考。当前设计规则见 [AGENTS.md](../AGENTS.md#design-direction)。已冻结的页面以站主对该页的决定为准。
- **已批准**（2026-11-27，站主已验收并同意上线）：站主选择保留 Blank 桌面文字页的原版布局、计数、搜索、排序和分类。按主题现有的 1100px 断点，手机和平板文字页只有一篇时直接展示文章，文章增多后提供搜索和排序，有多个类别时显示分类。桌面和手机首页均采用已确认的三个内容入口，可直接打开文章、项目和游戏。

- **已批准**（2026-11-27，站主确认发布）：樱色档案首页的胶囊改在站名和时钟共用的居中内容栏内下落，左右各留 12px，按胶囊的圆角轮廓碰撞。「再落一次」在落点下方居中。760px 及以下、暂停动效或启用减少动态时显示静态标签。桌面与手机对照见工作区 `outputs/ema-rain-preview/`。
- **已完成**（2026-11-27，PR #51）：站主要求给「回到顶部」按钮加上滚动的动效，原话是“For some "back to top" buttons, please add a motion of "scrolling". Otherwise the web looks so weird”。改之前只有 Blank 的会平滑滚上去，Ema、终末地和明日方舟都是一下子跳到顶部。现在这三套主题页脚的「回到顶部」也平滑滚动，快慢和 Blank 一样；落点、地址栏的 `#…-main`、后退回到页脚和焦点都和以前相同，系统减少动态或按了暂停按钮时照旧直接跳。页面外观没有变化：这三套主题的 96 个页面只多了一个 `data-site-top` 属性，Blank 的页面只有导航脚本的文件名变了。明日方舟已冻结（第 3.5 节），这次只改了它页脚这个链接的滚动方式，因为站主的请求点名了这些按钮。上线后在线上的 Ema 页面发现，页面还在加载图片时点得早，仍会直接跳到顶部；在本机把图片放慢后，Ema 在 Chrome 和 WebKit 里都会这样，终末地和明日方舟在 Chrome 里也会。PR #52 改为等滚动结束后再还原，修好了这个问题。做法见 THEMES.md 的「回到顶部」。
- **已完成**（2026-11-27，PR #50）：站主回答第 15 问（“yes, do question 15. you can also merge right now”）后，Ema 首页的静物（笔记本、茶杯、窗光）换成 Codex 的早期草稿（`codex/ema-art-p0-p1`，一直没有提交）。草稿的窗光比原来的淡得多，浅色纸面上几乎看不出来。草稿在 1180px 及更窄时隐藏笔记本，这一条没有沿用，因为现在剧场卡以上边缘定位，量出的间距至少 20px。Journal 页头和文章页的装饰不变。细节见 ART-DIRECTION §14.11。
- **已批准**（2026-11-27，PR #48，站主同意合并）：樱色电台换成站主提供的三首 MP3，默认从《思い出はずっと》（慢版）开始，之后是《星をかぞえて》（慢版）和《上海红茶馆》（管弦乐）。
- **已批准**（2026-11-27，PR #47，站主同意合并）：樱色档案的站主头像按站主圈出的范围裁切，替换首页资料卡、首页 Profile 书签和关于页的「旭」字。已核实画师为游亜，公开使用授权待核实。[原作](https://www.pixiv.net/artworks/136654991)
  2026-11-28 按站主要求把头像里的方格换成纯白底，保留原裁切、白色描边和手写字。对照图在工作区 `outputs/ema-avatar-transparent/avatar-comparison-white.png`。
- **已完成**（2026-11-27，PR #46）：站主回答第 14 问“yes, do question 14 for all four themes”。四套主题的读屏名称和颜色对比按第 4.6 节的五项改完，axe 报的名称不一致和同名区域都降到 0，量出的对比度不足的文字都已改好（只是装饰的水印除外）。细节见第 4.6 节。
- 2026-11-27 按站主要求暂时下架 Ema 首页的「樱色便笺」，包括四种语言的入口和预览。便笺内容和实现保留，之后再调整。

- **已完成**（2026-11-26，PR #43）：新增第四套主题「明日方舟」（`/themes/arknights/`，四种语言共 32 页）。站主的请求是“设计一个新的明日方舟主题，参考 ak.hypergryph.com，用 hypergryph-graphic-design 技能和它的设计说明，发挥创意，结构和其他主题一样，用 Astro”。方向是 agent 按技能的设计语言自己定的：深色是运行中的终端，浅色是打印出来的档案纸，唯一的信号色是青色；英文分类词配本语言的栏目名，右侧有计数栏，首页把最新一篇的编号画成点阵牌，喜欢的游戏排成四个竖条面板，切换深浅色时新模式从上往下扫出。结构和终末地相同（一个布局、一个首页、一份样式表、一个运行时，其余栏目复用 Blank 的页面），内容都来自共享数据，没有新增图片。细节见 [THEMES.md](THEMES.md) 的「明日方舟」一节。其他三套主题的页面只有两处变化：主题菜单多了第四行；致谢页多了两种新字体（Oswald、JetBrains Mono）的说明和许可。桌面、平板、手机的浅深色截图在工作区 `outputs/arknights-theme/review/`。站主同一天验收，原话是“keep the Arknights design as it is”，设计按现状保留（第 3.5 节）。
- **已完成**（2026-11-26，PR #44）：站主回答了原来的第 17、18 问（“yes, update AGENTS.md and the project text”）。AGENTS.md 开头改为四套主题，设计方向表加了明日方舟一行（保持独立的档案终端设计，不套用参考站的视觉），并照终末地的写法加了一段：共享改动不能改变它的外观和行为，改动前后比对它的构建产物。同一文件里“`PageLayout` 引入了三个布局”、复用 Blank 页面的主题和验证一节的指纹比对也相应写进了明日方舟。共享的项目资料在四种语言里都从三套主题改成四套（作品页上个人网站项目的简介和第一条要点）。
- 站主已于 2026-11-26 验收 Ema 宽屏布局。界面采用常规桌面尺寸，首页立绘舞台铺满视口，时钟和便笺按居中的 1280px 内容栏对齐。
- **已完成**（2026-11-26，PR #42）：Ema 首页左缘的 yamachem CC0 樱枝（Codex 做的试点）。站主要求把剩下的 worktree 都合并进 `main`（“merge all of them to the main”），agent 据此把这个试点原样放到最新的 `main` 上并合并；同一次还把首屏的眉题和日记行改为墨色，终端框和“向下浏览”的底色更不透明。桌面、平板和手机的浅深色前后对照在工作区 `outputs/merge-leftovers/review/`。同一请求里的另外两个 worktree 当时没有合并（原因见第 8 节第 15 问）；站主 2026-11-27 回答第 15 问后也已合并（PR #49、#50）。原作和试作范围见[美术指引 §3.1](ART-DIRECTION.md#31-manga-cover-references-for-emas-backgrounds)。

- 网站：Blank、Ema（樱色档案）、Endfield（终末地）、Arknights（明日方舟，PR #43）四套主题，各有 zh-CN、zh-TW、ja、en 四种语言，构建出 280 个页面（含旧的 `/themes/arknights/` 地址的跳转页；PR #70 之前是 160 个）。Astro 7.3.5，推送到 `main` 后由 GitHub Pages 自动部署。
- 规范主题：`src/core/themes/routing.mjs` 的 `canonicalTheme = "arknights"`（2026-11-28 起默认根路径主题为明日方舟，Blank 位于 `/themes/blank/`）。各主题的 canonical、hreflang 和 sitemap 都指向规范主题的根路径。改主界面时同步更新路由、该常量和 `public/og/` 分享图（`scripts/og-image.mjs`）。
- 文章：1 篇，`dev-log-01`，四种语言都有。
- 检查基线（Node 24.19.0，PR #75 的内容，基于 `2664aea`）：`npm test` 293 项全部通过（`main` 的 284 项加 `tests/arknights-motion.test.mjs` 的 9 项）；`npm run build` 生成 280 页；`npm run showcase:check` 通过。上一个基线（PR #70 的内容，基于 `36b97df`）：`npm test` 272 项全部通过（`main` 的 264 项；PR #70 删去 `tests/ema-games.test.mjs` 的 4 项，新增 `tests/collection.test.mjs` 的 12 项）；`npm run build` 生成 280 页（每套主题每种语言 14 页：首页、文字、文章、作品、收藏总览、五个收藏分类、`/games/` 跳转页、关于、致谢、404，共 224 页；另有 PR #69 留下的旧 `/themes/arknights/` 地址的 56 个跳转页）；`npm run showcase:check` 通过（四套主题 × 四种语言 × 十二个栏目页，共 192 页，另查 16 个跳转页）。更早的基线（PR #52 的内容，基于 `65d9a78`）：`npm test` 228 项全部通过（PR #51 加了 5 项、PR #52 加了 1 项，都在 `tests/back-to-top.test.mjs`；PR #50 改了 `tests/ema-plate.test.mjs` 和 `tests/ema-storyboard.test.mjs` 的断言，项数不变；PR #49 恢复 `tests/ema-games.test.mjs` 的 4 项、删去 `tests/ema-targets.test.mjs` 里旧 Games 页的 1 项；PR #46 加了 4 项，在 `tests/a11y-names.test.mjs`；PR #43 加了 9 项，在 `tests/arknights.test.mjs`，并把明日方舟加进 `tests/seo.test.mjs`、`tests/themes.test.mjs` 的主题列表；PR #35 加了 10 项、PR #36 加了 1 项，都在 `tests/endfield-motion.test.mjs`；PR #37 加了 5 项、PR #38 加了 1 项，在 `tests/endfield-targets.test.mjs`；PR #39 加了 8 项，在 `tests/web-platform.test.mjs`；PR #40 加了 7 项，在 `tests/blank-targets.test.mjs`；PR #41 加了 6 项，在 `tests/ema-tap-targets.test.mjs`）；`npm run build` 生成 128 页；`npm run showcase:check` 通过（四套主题 × 四种语言 × 七个栏目，共 112 页）。
- 终末地主题在 2026-11-26 增加了一组交互动效（PR #35，站主的请求是“给终末地加更多交互动效，可以发挥创意”）：数字跳动后停在真实数值、首屏随指针错开、主题内换页的斜边和滑动的强调色块、深浅色从按钮处圆形揭开、筛选后逐行出现，以及按钮和链接的悬停、按下反馈。主题因此有了自己的运行时 `src/themes/endfield/lib/runtime.mjs`。每种动效的触发方式、时长和实现约定见 [THEMES.md](THEMES.md) 的「终末地工业风」一节。静止时页面和改动前相同，其他主题的页面没有变化；比对方法和结果写在 PR #35 的说明里。
- 终末地的点按范围在 2026-11-26 扩大到至少 44 px，外观不变（PR #37，站主的要求是“扩大点按范围，外观保持不变”）：顶栏的站名、语言按钮和三个图标按钮，首页的文字链接，页脚的站名和各组链接，以及终末地里共用页面上的文字链接、筛选块、文章的分类和标签链接。只改了终末地的样式，Blank 和 Ema 的页面没有变化。当时还有四处因为彼此挨得太近而到不了 44 px；站主同一天同意为它们加大间距（PR #38）：页脚三个栏目链接、页脚最后一行折行时的行距、宽于 760 px 时的文章目录、致谢页上下紧贴的一对链接。这四处的外观有变化（手机上页脚高了 68 px，桌面 31 px），细节见 THEMES.md「终末地工业风」一节的“点按范围”。现在终末地页面上没有小于 44 px 的控件（Chrome 里量的）。
- 2026-11-26 按站主的要求（“用 modern-web 技能检查网站并改进”），对照现行的网页平台指南（modern-web-guidance）检查了全站，并第一次跑了 axe-core 自动可访问性检查（第 4.6 节）。改了六处，页面外观都没有变化（PR #39）：
  1. Ema 首页的樱色便笺：选中便笺文字、拖到遮罩上松开，或者从遮罩按下、拖进便笺松开，便笺都会被关掉（Chrome 158 和 WebKit 27.2 都能复现）。现在用原生的 `closedby="any"`，只有在遮罩上按下并松开才关；不支持这个属性的浏览器由 `notice.mjs` 按同样的规则处理。
  2. 文字页在 760 px 及以下把“排序”两个字设成了 `display:none`，下拉框因此没有名字，读屏只念出“最新”（axe 判为严重）。现在只在视觉上隐藏，名字还在。三个主题的文字页都用这个组件。
  3. 语言按钮的可访问名称加上按钮上显示的语言代码（“切换语言 简中”），用语音操作的人说出看到的字也能点中它（WCAG 2.5.3）。
  4. 文字页的搜索和筛选放进 `<search>` 元素，代替 `role="search"`；没有 JavaScript 时这个区域和表单一起隐藏。
  5. Ema 首页可以用键盘聚焦的书签轨道加上 `role="region"`，它的名字“页面目录”这才会被读出来。
  6. 排序改用 `toSorted()`，不再先复制数组。
- Blank 的点按范围同一天按站主“和终末地一样处理”的要求扩大到至少 44 px（PR #40）：做法相同，能不改外观的地方都不改外观；主题列表的行、宽于 760 px 时的文章目录、致谢页的一对链接、平板宽度下页脚最后一行折行时的行距加了间距。同时修了一个原有的问题：手机上主题列表向右展开、大半伸出屏幕，现在向左展开。现在 Blank 页面上量到的 3990 个控件没有小于 44 px 的（Chrome 158；WebKit 里只剩文字页的排序下拉框，见第 8 节第 13 问）。只改了 Blank 的样式，Ema 和终末地的页面没有变化。细节见 THEMES.md 里 Blank 首页之后的“Blank 的点按范围”一段。
- Ema 的点按范围同一天也按站主“同样处理”的要求扩大到至少 44 px（PR #41；Games 和 About 页在 PR #31 已经处理过）：能不改外观的地方都不改外观；手机上顶栏的五个栏目（340–760 px 宽时至少 44 px 宽，菜单仍居中）、主题列表的行、页脚最后一行折行时的行距、宽于 760 px 时的文章目录、致谢页的一对链接加了间距。窄于 340 px 时栏目放不下，保持原样。只改了 Ema 的样式，Blank 和终末地的页面没有变化。细节见 THEMES.md 里“Ema 的点按范围”一段。
- PR #1 到 #31 全部已合并（#31 就是扩大点按区域的这一次）；没有未关闭的 PR 或 issue（2026-11-25 核对）。之后合并的有 #32、#33、#34（其他会话）和 #35 到 #41（#39 是另一个会话的网页平台检查），见下表。

近期已完成的工作（都已部署）：

| PR | 内容 |
| --- | --- |
| #12–#14 | 按参考站重做 Ema 首页舞台和 Blank 首页；全屏舞台，剧场卡悬停时才显示；预取下一幕立绘 |
| #15 | 首页静物：笔记本、茶杯、窗光（[ART-DIRECTION §14](ART-DIRECTION.md#14-owners-art-plan-homepage-still-life-2026-11-14)） |
| #16 | Journal 页头分镜条（§14.5，冻结） |
| #17 | 第一篇文章 dev-log-01，文章页目录和正文版式 |
| #18 | Ema 文章页装饰（§14.6，冻结） |
| #19 | Ema Works 页（§14.7） |
| #20、#21 | SEO 基础：sitemap、RSS、robots.txt、分享图、canonical |
| #22 | 前端交互问题修复：导航、菜单、动效、电台 |
| #23 | 按参考站重做的 Ema About 页（§14.8）。站主 2026-11-25 决定撤回，见 #30 |
| #24 | Ema 首页终端光标和首屏跳动修复 |
| #25 | 本路线图和文档整理 |
| #26 | 按参考站重做的 Ema Games 页（§14.9）。站主 2026-11-25 决定撤回，见 #29 |
| #27 | 后退、前进或刷新后回到原来的滚动位置；Ema About 游戏链接的点按区域 |
| #28 | AGENTS.md 增加指向本路线图的一行 |
| #29 | Ema Games 页恢复为 PR #26 之前的版式（第 2 节） |
| #30 | Ema About 页恢复为 PR #23 之前的版式（第 2 节） |
| #31 | Ema Games 页和 About 页的点按区域扩大到至少 44 px，外观不变（第 2 节） |
| #32 | Ema 在宽屏上保持桌面尺寸的控件（其他会话，标题为 “Keep Ema controls at desktop scale on wide screens”） |
| #33 | 文档：补充樱色档案的漫画封面背景参考（其他会话） |
| #34 | 恢复角色头像并修正四语翻译（其他会话） |
| #35 | 终末地交互动效，并修好两处一直没有生效的旧动效：首页入场的展开、按钮和主题按钮的强调色擦入（见 THEMES.md） |
| #36 | 终末地：一次访问的第一个页面，脚本到得晚（页面显示 200ms 之后）时不再补播数字跳动。上线后在冷缓存下实测，数字要到页面显示约 0.8 秒后才开始跳，那时入场已经结束 |
| #37 | 终末地：小于 44 px 的链接和按钮扩大可点范围，外观不变（THEMES.md「终末地工业风」） |
| #38 | 终末地：给最后四处挨得太近的链接加大间距，让它们也有 44 px 的可点范围（页脚栏目链接、页脚最后一行、文章目录、致谢页的一对链接）；这四处外观有变化 |
| #39 | 网页平台检查和第一次 axe 检查：樱色便笺拖动时误关、窄屏文字页的排序框没有名字、语言按钮的名称、`<search>` 区域、Ema 首页书签轨道的角色、`toSorted()`；外观不变（第 1 节、第 4.6 节） |
| #40 | Blank：链接和按钮的可点范围扩大到至少 44 px，大多外观不变；主题列表的行、文章目录、致谢页的一对链接、页脚最后一行折行时的行距加了间距；手机上主题列表不再伸出屏幕右缘 |
| #41 | Ema：链接和按钮的可点范围扩大到至少 44 px，大多外观不变；手机上的五个栏目、主题列表的行、页脚最后一行、文章目录、致谢页的一对链接加了间距 |
| #42 | Ema 首页左缘的 CC0 樱枝（Codex 的试点，站主要求合并），首屏眉题、日记行和终端框的对比度略提高 |
| #43 | 第四套主题「明日方舟」：档案终端的设计，深色终端和浅色档案纸、右侧计数栏、点阵编号牌、喜欢的游戏面板、深浅色扫描切换；自托管 Oswald 和 JetBrains Mono（第 1 节，THEMES.md「明日方舟」） |
| #44 | 站主同意后，AGENTS.md 和共享的项目资料（四种语言）从三套主题改为四套，AGENTS.md 加了明日方舟的设计规则（第 1 节） |
| #45 | 记录站主对明日方舟主题的验收（“keep the Arknights design as it is”），列入冻结项；只改文档 |
| #46 | 第 14 问，四套主题：读屏名称（站名链接、商店链接、页脚的导航区域、减少动态时的动效按钮）和逐像素的颜色对比检查；改了 Ema 当前栏目的提示、Ema 搜索框的占位文字、明日方舟游戏面板的编号（第 4.6 节） |
| #47 | 樱色档案的站主头像：按站主圈出的范围裁切，替换首页资料卡、首页 Profile 书签和关于页的「旭」字（其他会话，站主同意合并；第 1 节） |
| #48 | 樱色电台改放站主提供的三首 MP3，点击播放后才加载，在樱色档案内换页时保留曲目、进度和音量（其他会话，站主同意合并；第 1 节，THEMES.md） |
| #49 | 站主回答第 15 问：Ema Games 页改回参考站式的游戏架（PR #26），并采用手机紧凑版；PR #31 为旧版式加的点按测试随之删去（第 2 节） |
| #50 | 站主回答第 15 问：Ema 首页的静物（笔记本、茶杯、窗光）换成 Codex 的早期草稿；Journal 页头和文章页的装饰不变（第 1 节，ART-DIRECTION §14.11） |
| #51 | Ema、终末地和明日方舟页脚的「回到顶部」改为平滑滚动，和 Blank 一样；外观、落点、地址和后退不变（第 1 节，THEMES.md「回到顶部」） |
| #52 | 修正 #51：页面还在加载图片时点「回到顶部」仍会直接跳（Ema 在 Chrome 和 WebKit 里，终末地和明日方舟在 Chrome 里），改为等滚动结束再还原（THEMES.md「回到顶部」） |
| #55 | Blank 和 Ema 补动效：深浅色从按钮处圆形展开、首页首次打开时依次浮现、Blank 的滚动浮现和标题下划线划出、Ema 目录卡悬停上浮和“向下浏览”箭头的波动；静止画面不变（第 1 节，THEMES.md「Blank 和 Ema 的动效」） |
| #56 | 修好 Blank 和 Ema 的等宽字体（macOS、iOS 上不再退成 Courier），阅读和界面文字收成六档字号，Ema 的中日文宋体改用自托管、只截取用字的 Noto Serif SC/TC/JP，致谢页加了条目（第 1 节，THEMES.md「字体与字号」） |
| #57 | 深浅色：换到系统当前的模式时不再保存选择，页面重新跟随系统；按钮外观、动效和每次按下的结果不变；AGENTS.md、THEMES.md 的规则同步修改（第 1 节，THEMES.md） |
| #60 | 四套主题改用自托管字体：Ema 正文霞鹜文楷（繁中霞鹜文楷 TC、日文 Klee One），标题 Noto Serif；Blank 用 Noto Sans 和 Noto Serif；终末地、明日方舟的中日文用 Noto Sans；标签 JetBrains Mono。全站用字截成 12 个文件，新字由同款字体的分片补上（第 1 节，THEMES.md「自托管字体」） |
| #61 | 修正 #60：补字用的字体分片样式表改到页面加载后再取，慢速网络上 Ema 立绘早约 0.15 秒出现；补入联系方式的新字（THEMES.md「自托管字体」） |
| #62 | Ema 英文页面的正文改用 Nunito（站主从四款对照里选定），中文仍是霞鹜文楷，其他语言和主题不变；致谢页加条目和许可（第 1 节，THEMES.md「自托管字体」） |
| #63 | Ema 首页飘落的樱花更密、更容易看到（其他会话） |
| #64 | 四种语言的文案校对与润色、`showcase/` 文档同步、字体子集补字（其他会话，见第 1 节） |
| #65 | Ema 首页飘落的樱花改用 Sakura.js 绘制（其他会话） |
| #66 | 繁体中文个人资料里的语言写法改为“中文（國語）”（其他会话） |
| #67 | 四种语言的地区用词和官方译名修正，字体子集补字（其他会话） |
| #68 | 自定义域名对齐、筛选栏不再引起布局跳动、英文引号、头像压缩（其他会话，见第 1 节） |
| #69 | 明日方舟设为默认根路径主题和规范主题，Blank 移到 `/themes/blank/`（其他会话，见第 1 节） |
| #70 | 「游戏」栏目改为「收藏」：四套主题的收藏总览和漫画、动漫、电影、电视剧、游戏五个分类页，左侧分类栏，类型筛选、搜索和分组，各主题自己的换页动效；`/games/` 跳转；关于页的“更多游戏”链到游戏分类（第 1 节，THEMES.md「收藏」） |
| #71 | 第二批阅读体验：可见的 RSS 入口和样式表、文章字数和阅读时长、章节锚点、代码块复制、图片灯箱、结构化数据；Ema 首页的浮动代码框（其他会话，见第 1 节） |
| #72 | 表面层级和微交互打磨、文章阅读和个人记录的补充（其他会话，见第 1 节） |
| #73 | 收藏的电影：导入 145 部已确认的作品及海报和年份（其他会话，见第 1 节） |
| #74 | 收藏的动漫：按站主确认的 Notion 已看清单补入 50 部，共 56 部，带本地封面、四语片名和年份（其他会话，见第 1 节） |
| #75 | 明日方舟的交互动效：点阵牌聚拢和被指针推开、区段进场、背景大字随滚动平移、日志行的描边编号、计数栏的解码和区段标记、栏目线滑动、横向扫描换页；静止画面不变（第 1 节，THEMES.md「明日方舟」） |
| #76 | 全站 ⌘K 搜索和命令面板、收藏的“随机抽一部”、致谢页的提交热力图、长代码块折叠、按主题拆分样式表（其他会话，见第 1 节） |
| #77 | README 记下快捷搜索的键盘操作（其他会话，只改文档） |
| #78 | README 链到 Pages 部署工作流（其他会话，只改文档） |
| #79 | 友链页：四套主题、四种语言的 `/friends/`（朋友、特别链接、暂时失联、交换友链），页脚和关于页入口，终末地和明日方舟页脚补上收藏，⌘K 索引，每日失联检查工作流（第 1 节，THEMES.md「友链」） |
| #80 | 三篇四种语言的博客文章（其他会话，只加内容） |
| #81 | Ema 友链页交换友链区：本站信息也做成面板，与申请条件两块面板顶边、小标题、底边对齐（第 1 节，THEMES.md「友链」） |
| #90 | 明日方舟和终末地的文字、作品、文章、收藏、友链各有自己的页面组件和样式（第 1 节，THEMES.md 两节的「内页」） |
| #93 | 顶栏的全站搜索按钮：Blank 新加一个，终末地和明日方舟的放大镜改名「站内搜索」、去掉悬停提示里的 ⌘K；樱色档案不变（第 1 节，THEMES.md「全站搜索的入口」） |
| #95 | 樱色档案收藏页和友链页配色收成樱粉一系：分类、海报卡、游戏卡、按钮、题材筛选、分组标题和友链页去掉五色，只在当前分类、最爱和悬停处用樱粉；修正动漫海报下方露出的网点（第 1 节） |
| #98 | 全站搜索弹窗的提示文字改为「输入关键词或短语进行搜索」（四种语言，四套主题共用） |
| #99 | 手机上全站搜索弹窗的提示字号随输入框宽度缩小（最小 11px，不超过原字号），360px 起四种语言的提示都能完整显示；输入的文字字号不变 |
| #102 | 文字页和收藏页的搜索框提示改用同一句「输入关键词或短语进行搜索」（四种语言、四套主题，和搜索弹窗共用一个文案）；提示字号随各输入框宽度缩小（最小 11px），樱色档案收藏侧栏和明日方舟文字页桌面上的英文、日文提示约 11px，日文末尾显示省略号（站主看过对照图后选择照此上线） |
| #103 | 终末地和明日方舟页脚的联系链接加上动效：终末地强调色块灌满、箭头飞出飞回；明日方舟信号色线画出、文字解码、箭头飞出飞回（第 1 节，THEMES.md 两节的动效） |
| #104 | 终末地和明日方舟页脚的栏目链接用上和联系链接一样的动效（没有箭头），可点范围不变（第 1 节，THEMES.md 两节的动效） |
| #105 | 文章评论（Giscus，四套主题四种语言共用一个讨论，填上分类 id 后显示）、真机检查清单 DEVICE-CHECKLIST.md、交互反馈（按下变淡、目录平滑滚动、悬停补齐、明日方舟打字不再重播、RSS 点按范围）（第 1 节，THEMES.md「文章评论」「交互反馈」） |
| #106 | 首页「正在进行」改为列出作品页的项目（Blank、终末地、明日方舟），关于页「在做的事」改为「常用工具」（第 1 节） |
| #107 | Discord 复制按钮：关于页图标行、樱色档案首页资料卡和四套主题的页脚，悬停显示用户名，点一下复制，提示框和动效各随主题（第 1 节，THEMES.md「Discord 复制按钮」） |
| #108 | 文章评论区上线：填上 giscus 的 Announcements 分类 id，四套主题、四种语言的 96 个文章页文末显示评论区，四种语言共用一个讨论（第 1 节，THEMES.md「文章评论」） |
| #109 | 站内跳转后保留 `data-site-js` 标记，修复明日方舟文字页筛选栏在单栏时吸顶、压住文章列表（第 1 节） |
| #111 | 全站共用网页图标替换为 3C 16×16 原生像素落樱软盘，补齐确定性生成脚本、校验测试与 `?v=floppy-sakura` 缓存刷新（第 1 节） |
| #112 | 「喜欢的角色」头像统一重裁：脸居中、眼睛同一高度、去掉压字，8 张换同一官网的另一张图，最大 256px（第 1 节） |
| #113 | 樱羽艾玛、月代雪的圆形头像换成站主选的两幅 Pixiv 插画（南霜 133960045、ばるるん 133760245），按同一取景裁成方形（第 1 节） |
| #114 | 樱色档案每个页面都有光标光圈：重写光圈的读写方式和形状识别（逐角圆角、折行链接、倾斜控件、滚动和换页时不丢、对话框里不偏位），文字上改为缩小变淡（第 1 节，THEMES.md「控制台」） |
| #115 | 光标光圈：指针移进评论区（giscus，别站的框架）后光圈淡出，不再停在评论区边上（第 1 节，THEMES.md「控制台」） |
| #116 | 头像地址加内容版本号 `?v=`，换图后不再被 CDN 和浏览器缓存的旧图挡住（第 1 节） |
| #117 | 记下站主验收光标光圈的三处设计（第 24 问，第 3.5 节冻结项；只改文档） |
| #118 | 樱色档案关于页工具标题「正在学的技术」改为「常用工具」，四种语言（第 22 问，第 1 节） |
| #119 | 樱色档案飘落的樱花改用本站自己的三种 SVG 花瓣（站主选的方案 A、柔和密度），三层景深、均匀铺开、随风翻转，跳页不重来；删除 Sakura.js 及其致谢和友链条目（第 1 节，ART-DIRECTION.md 第 14.14 节） |
| #120 | 樱色档案手机版（760px 及以下）顶栏五个栏目只留图标，文字改为只给读屏读的隐藏文字（站主要求，第 1 节） |
| #121 | 樱色档案手机顶栏的图标在圆形按钮里居中（原来偏左 7px，站主指出，第 1 节） |
| #122 | 樱色档案手机顶栏去掉叠色的立体感（内高光、下沿、投影、当前栏目的深色弧边），菜单改成更通透的毛玻璃（站主要求，第 1 节） |
| #123 | 明日方舟顶栏：指向或键盘聚焦栏目时英文词逐字解码，深浅色都有（原来只有深色模式字会变色，站主在 Windows 等设备上看不到文字动效，第 1 节） |
| #124 | 明日方舟浅色模式：指向顶栏栏目时字变成深信号色 `#156879`（站主要求，第 1 节） |

## 2. Ema Games 页和 About 页：恢复为改版前的版式

- **已完成**（2026-11-27，PR #49）：站主回答第 15 问（“yes, do question 15. you can also merge right now”）后，Games 页重新用参考站 playroom 式的版式（PR #26 的游戏架：中文标题“游戏架”加拉丁副标题 Games、每款游戏一个 cabinet），并采用当时没有提交的手机紧凑版（`ema-games-compact`）：手机上每张卡片是一条 104 px 的小屏幕加文字，卡片 148–171 px 高。页面比改版前长：zh-CN 在 1440 px 宽时 4388 px（改版前 2863 px），390 px 触屏 5029 px（改版前 4138 px）。About 页仍是改版前的版式。下面 PR #29、#31 关于 Games 页的记录是当时的情况；PR #31 为旧 Games 页加的点按扩展层随旧版式去掉，参考站式版式的控件本来就有 44 px（Chrome 158 在五种尺寸下量了 676 个控件，没有小于 44 px 的）。
- **已完成**（PR #29，站主 2026-11-25 的决定）：Games 页恢复为 PR #26 之前的版式，也就是 Blank 的 `PageHead` 拉丁大标题“Games.”加按类型着色的卡片网格。站主看过“改版前 / 线上 / 紧凑版”三个版本的整页对照后决定改回去，原话是“改版前的那些界面和文字挺不错的，新的就不好看”；PR #29 的说明里记的理由是新版式对齐参差、影响观感。`GamesPage.astro`、`games.css`、`shelf.css`、`presentation.mjs` 四个文件与 `bccc077`（PR #26 之前）逐字节相同，PR #26 加的 `tests/ema-games.test.mjs` 随之删除，PR #27、#28 的改动都保留。检查记录见 §14.9。
- 按参考站 playroom 重做的版式（中文标题、每款游戏一个 cabinet）当时撤回；2026-11-27 站主回答第 15 问后又用回（PR #49，见本节第一条）。
- 没有提交的手机紧凑版当时随之作废（工作区 `worktrees/ema-games-compact`，分支 `claude/ema-games-compact`）；2026-11-27 站主回答第 15 问后已合并（PR #49）。
- **已完成**（PR #30，站主 2026-11-25 的决定）：About 页恢复为 PR #23 之前的版式，也就是 Blank 的 `PageHead` 拉丁大标题“About.”、左侧的个人卡片、信笺和下面的卡片架。站主要求改回之前的设计时说的是“改版前的那些界面和文字”；agent 把 About 页“改版前 / 线上”的整页对照发给站主，问这一页要不要也改回去，站主的回答是“continue”，agent 据此恢复。`AboutPage.astro`、`about.css`、`presentation.mjs` 三个文件与 `ea0898b`（PR #23 之前）逐字节相同，PR #23 加的 `tests/ema-about.test.mjs` 随之删除；PR #27 给重做后的 About 加的整行游戏链接也随版式一起撤回，PR #27 的滚动位置恢复保留。检查记录见 §14.8。
- 按参考站 About 页重做的版式不是现行规范，也没有冻结。如果站主其实想留着它，撤销 PR #30 的合并提交就能恢复。
- 2026-11-28 起 About 页按站主的新要求重做（PR #82，第 1 节）：左边个人卡片、右边一页代码画的漫画，下面五章。上面几条记的是那之前的经过。
- **已完成**（PR #31，2026-11-25）：恢复后的两个页面和改版前一样，有不少小于 44 px 的点按区域，而 AGENTS.md 要求触控目标至少 44 px。Games：卡片上的 Steam / 官网链接高 27.9 px，筛选按钮在 761 px 及更宽的窗口里高 38 px。About：外链和书签高 38.8 px，游戏和动画的标题链接每行 18 px，两个“更多”链接高 22.8 px。agent 问过站主要不要只扩大可点区域、外观不变，站主回复“continue”，agent 据此动手；站主此前同意过对重做后的 About 页做同类处理（PR #27）。PR #31 给这些链接和按钮各加一个透明的伪元素，把可点范围扩大到至少 44 px：不画任何东西，也不移动任何东西。`tests/ema-targets.test.mjs` 守着这些规则。每个元素的版面盒都和改动前相同；Chrome 里个别圆角边缘和倾斜的动画海报内有零星像素不同，放大 4 倍也看不出来。做法和检查记录见 §14.10。

## 3. 美术

### 3.1 顺序

2026-11-24 批准的顺序是 About → Games → 页头美术 → 重拍截图。前两步做完并上线后，站主在 2026-11-25 把它们都撤回了。后两步还要不要做，先问站主。

1. About：按参考站重做过（PR #23），站主 2026-11-25 决定撤回，页面恢复为之前的版式（PR #30，见第 2 节）。
2. Games：按参考站重做过（PR #26），站主 2026-11-25 决定撤回，页面恢复为之前的版式（PR #29）；2026-11-27 站主回答第 15 问后改回参考站式的版式，并用手机紧凑版（PR #49，见第 2 节）。
3. 页头美术：**待站主决定**（见 3.2）。站主 2026-11-24 说插画这几天再研究。
4. 重拍截图：**待站主决定**（见 3.3）。

### 3.2 第 3 步：Ema 内页页头美术

参考站内页的页头是左边中文标题、拉丁副标题和说明，右边一张图。About 和 Games 在 2026-11-24 试过中文标题加斜体拉丁副标题（PR #23、#26），2026-11-25 都已撤回；2026-11-27 起 Games 又用回中文标题加拉丁副标题（“游戏架 Games”，PR #49），Journal、Works、About 用 Blank 的拉丁大标题（“Journal.”“Works.”“About.”）。页头右侧目前只有 Journal 的分镜条，它已冻结，而且不扩展到 About、Works、Games（§14.5）。

站主撤回 Games 页和 About 页的重做时说，改版前的界面和文字更好。所以这一步还要不要做、往哪个方向做，先问站主，不要默认继续往参考站的样式改。

确定要做的话，开工前要站主决定三件事：

1. 图从哪里来：代码绘制（与首页静物同一种画法，马上可以做）、站主自己的照片、委托画师（必须满足 ART-DIRECTION §9.5 的全部条件）、站主自己画。无论哪种，都不用生成式 AI，不用参考站或官方素材。
2. Journal 分镜条是否解冻，成为整组页头美术的一员；还是保持原样，其他页面另做。
3. Journal 和 Works 是否也改成中文标题。agent 先提四种语言的文案，站主批准后再改。

**提议**：每次只做一个页面的试点，出桌面和手机截图，等验收后再做下一页。

### 3.3 第 4 步：重拍截图

- 范围：`public/projects/gallery/` 的六张项目截图（2026-10-31 拍摄）；`showcase/gallery/`（现在没有 Ema 的截图）；也可以新增一张 Ema 截图（§12、§14.7 记为 Open）。
- 时机：美术定稿之后。站主说过可以用开发工具拍，不需要站主提供。
- **提议**：重拍截图时同步刷新 `showcase/gallery/` 的 PNG 与 `manifest.json`（`showcase/` 的文字说明与 `browser-checks.json` 已于 2026-11-28 在 `copy-fixes` 分支同步至四主题现状，但 6 张画廊 PNG 仍保留 2026-10-31 快照）。
- 改 `public/` 和 `showcase/` 之前，要站主批准截图清单。

### 3.4 其他待站主决定的美术问题

- Blank 的游戏页有 23 张封面缩略图，而参考站的 Blank 不放图片。游戏缩略图是否保留仍待决定。站主于 2026-11-26 要求保留并补齐角色头像。Works 页的缩略图是 round 5 批准的清理结果（§10 C 组），不在这个问题里。
- 站主已于 2026-11-26 确认发布角色头像与翻译修复。已从 `5236eb4` 找回樱羽艾玛、月代雪两张原头像；2026-11-30 站主改用两幅出处可查的 Pixiv 插画代替（第 1 节）。三个主题、四种语言的关于页共用 67 张头像。
- 首页五张 Ema 立绘的来源和授权仍未确认（§8.3、§9）。站主要求恢复它们，这不等于权利人授权。不要重新编码、缩放或重绘这五张图。
- 手绘贴纸、Q 版小人：只有站主委托或自己画的时候才做。

### 3.5 冻结项（没有新请求不要动）

- 首页：构图 B、五幕切换、剧场文案。2026-11-28 起按站主提供的非 AI 漫画与插画重做首页分镜（四周 10 格裁切漫画 + 4 块樱枝/文字/主角背后留白呼吸格，浅深色均正向 `multiply` 叠印）与胶囊下落区横幅立绘背景（§14.13），取代此前的三件代码静物方案。左缘的樱枝（PR #42）所有尺寸都显示（手机横屏除外）。Ema 的图片在任何状态下都不加滤镜（§14.4）。
- Journal 页头分镜条（§14.5）。
- Ema 文章页的书签丝带、花瓣分隔线、网点角（§14.6）。
- Ema Works（§14.7）：已经验收；要扩展这个设计，需要新请求。
- Ema About：站主 2026-11-28 选定的版式（左边个人卡片、右边代码画的一页漫画，目录标签和五章，樱粉一族色调；PR #82，§14.12）。没有新请求时按现状保留；右边的图要换成站主自己的或有授权的图，先记录来源和许可。
- Ema Games：站主 2026-11-27 回答第 15 问后改回参考站式的游戏架（PR #26 的版式加手机紧凑版，PR #49，§14.9）。2026-11-28 起游戏页并入收藏（PR #70），游戏柜和手机紧凑版原样用在收藏的游戏分类里；收藏页本身的设计等站主验收。
- Blank 保持黑白排版；Endfield 保持自己的工业风，不套用参考站的视觉。
- 明日方舟主题（PR #43）：站主 2026-11-26 验收，原话是“keep the Arknights design as it is”。没有新请求时按现状保留：颜色、字体、版式、间距、动效和首页的五个区段都不改，也不套用参考站的视觉（AGENTS.md 的设计方向表）。验收后有两处改动。一处来自第 14 问（PR #46）：首页游戏面板上的编号改为更浅的灰并加深色光晕、链接图标加阴影，让它们压在亮色画面上时也达到 AA。另一处来自站主 2026-11-27 的请求（PR #51，PR #52 修正）：页脚「回到顶部」改为平滑滚动，外观不变。2026-11-28 站主要求给它加更多、更接近官网的交互效果（PR #75）：动效按 THEMES.md「交互动效」新增和调整，颜色、字体、版式、间距和五个区段仍按现状保留；这批动效是 agent 设计的，等站主看过后决定保留或调整（第 8 节第 16 问）。2026-11-28 站主又要求明日方舟和终末地的内页不再像 Blank（选了“内页一起重做”，PR #90）：文字、作品、文章、收藏、友链改用本主题自己的页面结构和美术，颜色、字体和首页都不变。2026-11-29 站主要求明日方舟和终末地页脚的联系链接也加上动效（PR #103），随后栏目链接也用上同样的动效（PR #104）：只加指向、聚焦和按下时的反馈，静止外观不变。
- 樱色档案的光标光圈（PR #114、#115，THEMES.md「控制台」一段）：站主 2026-11-30 验收，原话是“三处都按你定的保留”（第 24 问）。没有新请求时按现状保留：光圈的大小、颜色、文字上的 10px 半透明小圈、8ms 跟随、环住控件的规则和对话框上层的做法都不改，也不搬到其他主题。

## 4. 优化

以下都是 **提议**，站主同意后再做。

### 4.1 前端已知问题

PR #22（2026-11-24）留下的问题。第 1、2 项写在 PR #22 的说明里，第 3 项来自同一轮排查的记录，动手前都要先复现：

1. 筛选之后点页内 `#` 链接，页面会重新加载。结果是对的，只是先淡出再显示，而不是直接跳过去。要修，就得绕过 Astro 路由的私有状态。
2. **已完成**（2026-11-25）：后退、前进或刷新回到 Ema 首页时位置会变（后退 300、700 → 900，2413 → 1963；刷新 2413、3163 → 页面底部）。原因有两个：场景遮罩把恢复位置时的滚动当成读者在滚动；刷新时路由在主题脚本挂载之前、页面还比较短的时候就恢复了位置。修复见 THEMES.md 的导航一节和 `tests/scroll-restore.test.mjs`。之前说这是“舞台本来的吸附行为”，那是没有查证的说法。
   仍然没查清：Playwright 的 WebKit 27.2 里，键盘操作后在首页第一屏（0–900 px）内，滚动位置会在约 0.5 秒内自己变化（例如 300 → 138），没有任何脚本调用 `scrollTo`；修复前的线上版本也一样，Chrome 里没有。没有在真正的 Safari 上确认过。
3. 不支持 View Transitions 的浏览器上，`fallback="animate"` 会在淡入动画之前就清理掉。
4. 两个从参考站带过来、但没有任何代码设置的属性（2026-11-24 核实过）：`src/themes/blank/styles/theme.css` 第 611–613 行的 `html[data-yuimi-visibility="hidden"]`，以及 `src/themes/ema/lib/stage.mjs` 第 237 行的 `html.dataset.yuimiPerformance !== 'lite'`。
5. **已完成**（2026-11-28，分支 `feat/cmdk-serendipity-perf`）：`FontLinks.astro` 改为输出 `<meta name="site-font-pieces" content={href} data-site-font-pieces />` 并由空闲脚本去重追加 `<link rel="stylesheet">`，消除 Astro `ClientRouter` 换页时的 `/null` 404（Chrome 158 与 WebKit 27.2 均已验证 0 条 404）。

另外，站主还没有说过自己遇到了哪些问题，开工前先问。

### 4.2 删除 r3 首页残留代码

2026-11-24 在 `68bfbf4` 上核实：

- `src/themes/ema/lib/home.mjs`（216 行）：r3 首页的运行时 `mountEmaHome`。`lib/runtime.mjs` 在每个 Ema 页面都会调用它，但已经没有页面渲染 `#ema-home`，所以它一进入就返回。`runtime.mjs` 的注释写着重做确认之后连同测试一起删除；重做已经在 PR #12、#13 合并。
- `src/themes/ema/lib/gallery.mjs`（86 行）：只有 `home.mjs` 引用它。
- `src/themes/ema/styles/home.css`（294 行）：没有任何文件引入。
- 测试：`tests/ema-gallery.test.mjs` 的 6 项都只测 `gallery.mjs`。`tests/ema-motion.test.mjs` 共 11 项，前 9 项测 `home.mjs`，最后 2 项测樱色电台（`radio.mjs`），电台这 2 项要保留。
- 这些要保留：`lib/notice.mjs`（`stage.mjs` 在用）；存储键 `ema-home-motion-paused`（共享的动效偏好在用）；`data-ema-home` 和 `.ema-home-main`（`EmaLayout` 在用）；`styles/shelf.css`（About 和 Games 在用）。Games 页和 About 页本身（`GamesPage.astro`、`AboutPage.astro`、`games.css`、`about.css`、`shelf.css` 里的卡片规则）是改版前的版式，站主 2026-11-25 决定保留，不属于要删的残留代码。
- 验证：构建产物里只有 Ema 的脚本包应该变化；Endfield 的页面要前后比对。

### 4.3 性能

数据来自 `68bfbf4` 的本地构建：

- CSS：每个页面原本都通过 `PageLayout.astro` 统一加载四套主题样式（291 KB，Ema 另加 92 KB）。**已完成**（2026-11-28，分支 `feat/cmdk-serendipity-perf`）：生产路由改为直接传入对应主题布局（保留 `PageLayout.astro` 供兼容测试），并为四套布局补齐 `JetBrains Mono` 显式导入，实现按主题拆分 CSS；单页首次 CSS 降至 Blank `125 KB`、Arknights/Endfield `166 KB`、Ema `260 KB`，冻结首页逐像素不变。
- PR #35 之后（2026-11-26，`09cec98` 之上）：`PageLayout` 样式表 162.8 KB，gzip 后 27.0 KB，其中终末地动效占 11.6 KB（gzip 后 1.5 KB），三套主题的每个页面都会下载。终末地页面另外加载主题运行时 7.1 KB，gzip 后 3.2 KB。按主题拆分样式表之后，这部分就只由终末地页面承担。 PR #37（点按范围）之后是 164.7 KB，gzip 后 27.2 KB；PR #38 只多了 50 字节。 PR #40（Blank 点按范围）之后是 167.4 KB，gzip 后 27.6 KB；PR #41（Ema 点按范围）之后是 171.0 KB，gzip 后 28.0 KB。
- PR #43（明日方舟主题）之后：225.2 KB，gzip 后 38.7 KB（本地 `gzip -9`；合并前的 `main`，即 `d90f5fa`，同样量法是 171.0 KB、gzip 后 27.5 KB）。多出的部分整段排在原有内容之后，原有内容一字不差，所以其他主题的层叠顺序不变；其中 2.8 KB（gzip 后）是两种新字体的 `@font-face` 声明，字体文件本身只有明日方舟的页面会下载。这一次是四套主题里增加最多的，按主题拆分样式表的收益随之变大：拆分之后，这 11 KB 只由明日方舟的页面承担。
- 首屏大图：`ema-pose-01.webp` 752 KB（905×2400），是 Ema 首页的 LCP 图片；其余四张只在需要时加载（PR #14）。2026-11-24 用 Chrome 158 实测，立绘在屏幕上需要的高度是：1920×1080（1 倍屏）991 设备像素，1440×900（2 倍屏）1652，390×844（3 倍屏）1800，360×780（3 倍屏）1608。约 1800 px 高的副本就能覆盖这些屏幕，像素约为原图的 56%，1 倍屏还能用更小的。但 AGENTS.md 禁止重新编码这五张图，所以要 **待站主决定**。
- JS：Ema 布局脚本 46 KB，gzip 后 16 KB。做完 4.2 会小一些。
- HTML：Ema 首页约 64 KB，gzip 后 15 KB，其中约 32 KB 是代码绘制的分镜 SVG，暂时不用处理。

### 4.4 CI

- 现在只有推送到 `main` 时才跑 CI（`.github/workflows/deploy.yml`：`npm test && npm run build`）。PR 合并之前没有自动检查，`npm run showcase:check` 也不在 CI 里。**提议**加一个 `pull_request` 工作流，用 Node 24 跑 test、build 和 showcase:check。
- GitHub 上还留着 25 个已经合并的分支（PR #27 合并后的数字），以及两个没有合并、已经弃用的 Frieren 分支（`codex/frieren-mascot`、`codex/frieren-pointer`；Live2D 已在 round 5 移除）。要不要删，**待站主决定**。

### 4.5 真机验证

到目前为止，所有检查都是 Playwright 驱动的桌面版 Chrome（157、158）和 WebKit 27.2。下面这些从来没做过，需要站主在真设备上检查：

- 真正的 Safari（macOS 和 iOS）；
- 实体手机；
- 真实触控板：桌面上的滚轮接管（舞台上拉身份卡、场景之间的遮罩）仍在等站主验收（REFERENCE.md 的 “Open review items”）。
- 终末地的交互动效（PR #35）同样只在 Chrome 158 和 Playwright 的 WebKit 27.2 里看过；Firefox 本机没有，完全没有测。换页的斜边和深浅色的圆形揭开依赖 View Transitions，值得在真正的 Safari 和 Firefox 里各看一眼。
- 明日方舟主题（PR #43）也是这样：只在 Chrome 158 和 Playwright 的 WebKit 27.2 里看过。深浅色切换时的扫描依赖 View Transitions，计数栏的阅读进度依赖 `animation-timeline: scroll()`（不支持的浏览器里进度条保持空白，其余照常）。

检查清单在 [DEVICE-CHECKLIST.md](DEVICE-CHECKLIST.md)（2026-11-29，PR #105）。

### 4.6 可访问性

工作区 `outputs/frontend-qa/` 里的爬取脚本会检查控制台错误、失败的请求、横向滚动、坏图、重复 id 和没有名字的控件。

**已完成**（2026-11-26，PR #39）：第一次跑了 axe-core 4.14.1，规则是 WCAG 2.0、2.1、2.2 的 A 和 AA 加上 axe 的最佳实践，页面都在“减少动态”下检查。范围：Chrome 158 的 96 页 × 浅色和深色（1440×900），96 页手机尺寸（390×844，触屏，浅色）；WebKit 27.2 的 96 页（1440×900，浅色）。脚本和结果在工作区 `outputs/modern-web/`（`axe.mjs`、`logs/`）。修好的三项见第 1 节（语言按钮的名称、书签轨道上不允许的 `aria-label`、窄屏排序框没有名字）。axe 报出的其余问题只有两类：可访问名称和看得见的字不一致（WCAG 2.5.3，下面第 2 到 4 项），以及同名的导航区域（最佳实践，第 1 项）。

明日方舟主题（PR #43）的 32 页在 Chrome 158 下跑了同样的规则（浅色和深色 × 1440×900 和 390×844，共 128 次）。它的背景大字改成 CSS 生成内容（只是装饰），页脚的栏目链接不再叫“主导航”，所以没有这两类问题；剩下的都是下面第 1 到 3 项的同类：站名链接和页脚站名的名称、游戏页商店链接的名称、关于页两组“在其他地方找到我”同名。改的话四套主题一起改。

**已完成**（2026-11-27，PR #46）：站主回答第 14 问“yes, do question 14 for all four themes”，下面五项四套主题一起做完。读屏念出的新名称由 agent 拟定（四种语言），站主可以再改；规则写在 THEMES.md 的「读屏念出的名称」一节，`tests/a11y-names.test.mjs` 守着。改之前和改之后都在 Chrome 158 里对 128 页 × 浅色和深色 × 1440×900 和 390×844（共 512 次）跑了同样的 axe 规则：名称和看得见的字不一致从 344 次降到 0，同名的导航区域从 176 次降到 0。

1. 导航区域同名：终末地和明日方舟页脚的栏目链接改叫“页脚导航”（`a11y.footerNavigation`）；四套主题页脚的社交链接改叫“页脚：在其他地方找到我”（`social.footerHeading`），关于页正文里的那组不变；Blank 首页的计数条改叫“索引”（`home.index`，和终末地、明日方舟首页的同类区域同名）。
2. 游戏页的商店链接：名称改为以看得见的字开头，例如“Steam：对马岛之魂，在新窗口打开”“官网：……”（`games.opens`，Blank 的游戏页和 Ema 自己的游戏页都用它）。
3. 站名链接：顶栏的名称改为看得见的字依次排列再加“首页”，版次标记也写进去，例如“blank BLANK / 01 首页”“Arataki.br’s Base EMA / 02 首页”“Arataki.br Base EF / 03 首页”“Arataki.br Base AK / 04 首页”；终末地和明日方舟页脚的站名链接改为“Arataki.br Base”。版次标记在各布局里是一个常量，显示和名称共用；站名链接里几段字之间写进了空格（HTML 压缩会去掉标签之间的换行，字会粘在一起），flex 行不画空格。
4. 动效按钮：系统要求减少动态时的名称改为以按钮上的字开头：“动效：系统已开启减少动态，页面保持静态展示”（四种语言同样处理；终末地和明日方舟的这句话出现在悬停提示里）。
5. 颜色对比：axe 判断不了的文字（压在渐变、图片、半透明层或伪元素上）改在渲染后的页面上逐像素量：把这些文字的字形设为透明（光晕保留），一屏一屏地截图，取每行文字底下每个像素和文字颜色的对比度，第 10 百分位要达到 AA（4.5:1，大字 3:1）。量了 10,742 个文字元素（四套主题，浅色和深色，1440×900 和 390×844；脚本在工作区 `outputs/a11y-names/contrast.mjs`）。不达标的四类：Ema 顶栏当前栏目下的英文提示（3.4:1，改为满色）、Ema 搜索框的占位文字（4.3:1，原来用浏览器默认的灰，改用 Ema 的次要墨色）、明日方舟首页游戏面板上的编号（1.8–2.5:1，改为更浅的灰并加深色光晕，链接图标加同样的阴影）、Ema 游戏页背景里的大号“03”（只是装饰的水印，WCAG 对纯装饰没有对比度要求，不改）。改完重量：前三类全部达标。这三处是仅有的外观变化，只改了颜色和阴影，前后对照在工作区 `outputs/a11y-names/review/`。改动前后，150 种页面、尺寸和深浅色组合里每个元素的版面盒、站名链接里文字的位置和页面高度都完全相同；改完的 512 次 axe 检查没有任何违规。

对照指南检查过、决定不改的：终末地 `--ef-i` 的 `:nth-child` 阶梯（换成 `sibling-index()` 会让第 9 行以后也错开，行为会变）；悬停提示用的 `title`（站主要求动效按钮在悬停和聚焦时显示提示）；Ema 游戏卡片封面没写 `width`/`height`（封面盒的尺寸由 CSS 固定，不会跳动）；致谢页的 `<pre>`（自动换行，不会出现横向滚动）。

## 5. 内容

- 文章：站主在对话里贴正文，agent 只整理 Markdown 结构，正文一字不改。中文原文放在 `src/content/blog/`，译文放在 `zh-TW/`、`ja/`、`en/`，用同一个 `translationKey`。以 dev-log-01 为样板。
- 不编内容：角色台词、游戏评价、个人近况、项目信息都只能来自共享数据（AGENTS.md）。个人资料、游戏、动画、角色数据只按站主提供的改。
- 项目：在 `src/core/data/projects.ts` 的 `projectEntries` 里加一项（四种语言的文案在 `src/core/i18n/content.ts`），并在 `projectJournals` 里写上它的开发记录，就会同时出现在作品页和 Blank、终末地、明日方舟首页的「实践与项目」里（PR #106）。首页要用项目的主截图 `image`，有深色截图时还要填 `darkSrc`。

## 6. 工作方式

### 6.1 流程（细则见 AGENTS.md）

1. 新工作从最新的 `origin/main` 开新分支，放在工作区的 `worktrees/<名字>`。不要在 `website/` 或别人的 worktree 里改。
2. 用 Node 24 检查：`PATH=/usr/local/bin:/usr/bin:/bin npm test`，然后 `npm run build` 和 `npm run showcase:check`。其他 Node 版本的结果不算。
3. 视觉改动要出截图：桌面 1440×900 和 1366×620，平板，手机 390×844 和 360 宽，浅色和深色，放到工作区的 `outputs/<名字>/`，然后等站主验收。重做一个已有页面时，另外给一张“改版前 / 改版后”的整页并排对照，并写明实测的页面长度；手机的数字要在触屏环境里量。Games 页的重做（PR #26）验收时报错了长度，站主看到这种对照后把它撤回了，About 页的重做（PR #23）也随后撤回。
4. 改了共享代码，要前后比对 Endfield 的构建产物；改了 Blank，要检查 Endfield 和 Ema。
5. 报告时写明用了哪个引擎、哪个版本、哪些尺寸。自动化的 Chromium 或 WebKit 不等于真正的 Safari 或真手机。
6. 提交、推送、PR、合并：AGENTS.md 规定每一步都要站主明确批准。站主 2026-11-15 对 Claude 说过“以后检查通过就直接提交合并”（合并就会部署），AGENTS.md 没有因此修改。其他 agent 是否也适用，先问站主。
7. 分工：AGENTS.md 写明 Claude Code 是主要的设计者和实现者，不把主要工作交给别的编码 agent。接手的如果不是 Claude Code，先和站主确认分工。
8. 收尾时更新本文件：现状、下一步、待决定事项。对应 docs 里的 **Open** 要改写成结果，而且要写成合并之后仍然成立的样子。

### 6.2 踩过的坑

- 在 Ema 的页面或组件里新引入一个 CSS 文件，会让所有 Ema 页面的样式表顺序翻转。新样式要放进 `EmaLayout` 已经引入的文件，或者在 `EmaLayout` 里引入；改完检查 `<link>` 的顺序。
- Ema 的通用规则（图片高度、链接颜色）优先级高于普通类选择器，页面样式要加页面前缀，比如 `.ema-games`。
- `astro preview` 会自己转到后台运行，用 `npx astro preview stop` 停止。静态服务用 `python3 -m http.server PORT --directory <dist 的绝对路径>`，因为 `astro build` 会删掉再重建 `dist`。
- 截图脚本只等可见的图片，并且要设超时。Works 页的暗色备用图是 `display:none` 加懒加载，永远不会加载。
- 比较线上和本地的 HTML 时，先统一 `<meta name="site-build">`。
- 做重叠检查时要排除看不见的元素，因为收起的主题菜单仍然占着布局盒。
- `<html>` 上由 head 内联脚本设的属性，站内跳转后会被 Astro 换成新页面的原始属性，脚本也不会重跑；要保留的属性得在 `lifecycle.mjs` 的 `before-swap` 里设到 `event.newDocument` 上（PR #109 之前 `data-site-js` 就这样丢了）。检查版面时除了直接打开，还要从别的页面点链接进入。
- 有 mask 或 transform 的元素会形成隔离组，它的伪元素上的 `mix-blend-mode` 不起作用。`color-mix(in srgb …)` 里含有 “rgb”，写正则测试时要小心。
- 同一套主题各页面的样式打在同一个包里，新类名可能撞上别的页面已有的类：明日方舟关于页已经用了 `.ak-file`、`.ak-files`，终末地作品页的外层就叫 `.ef-works`（PR #106 差点把它排成三栏）。起类名前先在整个主题里 `git grep`；只比对 HTML 发现不了样式漏到别的页面，要逐元素比对计算样式。
- Blank 的 `body[data-blank] :where(h1, h2, h3, p, dl, dd, figure)` 和 `:where(ul, ol)` 会把外边距清零，优先级 (0,1,1)，高于单个类名。所以 `.ak-lede` 的下边距、原来 `.ef-boards` 的上边距一直没有生效。新加的间距要写成 `[data-arknights] .x`、`[data-endfield] .x` 这样。

## 7. 本机工作区

站主电脑上的工作区（`worktrees/`、`outputs/` 等）不在仓库里。各目录的用途、哪些 worktree 可以清理、本机工具在哪里，见工作区根目录的 `README.md`。工作区根目录的 `AGENTS.md` 也有一行指向本文件（站主 2026-11-25 同意添加）。

## 8. 待站主回答的问题

1. **已完成**（2026-11-28）：Ema 的 About 页按你的新要求重做并合并（PR #82，第 1 节），不再是 PR #30 恢复的版式。
2. 页头美术：图从哪里来？Journal 分镜条要不要解冻？Journal 和 Works 要不要改成中文标题？（3.2）
3. Blank 游戏页的缩略图要保留还是去掉？（3.4）
4. 能不能给五张立绘做手机用的小尺寸版本？（4.3）
5. “检查通过就直接提交合并”是否对所有 agent 都适用？要不要写进 AGENTS.md？（6.1）
6. 要不要加 PR 检查工作流？要不要删掉已经合并的远程分支？（4.4）
7. 你自己遇到过哪些问题？（4.1）
8. 什么时候做真机检查（Safari、手机、触控板）？清单在 [DEVICE-CHECKLIST.md](DEVICE-CHECKLIST.md)，第 11 到 13 问也在里面。（4.5）
9. 接手的 agent 如果不是 Claude Code，AGENTS.md 里“Claude Code 是主要设计者和实现者”这一条怎么处理？（6.1）
10. 终末地的交互动效（PR #35）是 agent 按“可以发挥创意”自己定的。哪些想留、哪些想去掉或调整（比如首屏随指针错开、站名后面的描边、换页的斜边），看过之后说一声；整体不要的话，撤销 PR #35 的合并提交即可。（第 1 节）
11. 三个主题的可点范围都已扩大到至少 44 px（终末地 PR #37、#38，Blank PR #40，Ema PR #31、#41）。剩下的只有窄于 340 px 时 Ema 手机顶栏的五个栏目（约 30 px 宽，放不下）和 WebKit 里的排序下拉框（第 13 问）。窄于 340 px 的手机要不要专门处理（比如让菜单在那里不再居中）？
12. 360 px 宽的手机上，页面较短时右下角的主题按钮曾经盖住页脚最后一行里的一个链接的一部分。PR #38 加大那一行的行距之后，量到的各页都不再重叠，但这只是行距变化带来的结果，页脚并没有专门给这个按钮留位置；换一种语言或改了页脚文字，仍有可能重叠。要不要专门留出位置？
13. Playwright 的 WebKit 27.2（macOS）里，文字页的“排序”下拉框只有 18–28 px 高（终末地 22–28 px，Blank 18–22 px；Chrome 里都是 44 px；PR #37 之前就是这样）。它是共用的原生 `<select>`，WebKit 不理会它的 `min-height`，不改外观就没法扩大可点范围；在真正的 iPhone Safari 上是多高也没有量过。要不要处理，等真机检查时一起看。
14. **已完成**（2026-11-27，PR #46）：第 4.6 节的五项已在四套主题上做完（读屏名称和颜色对比）。
15. **已完成**（2026-11-27，PR #49、#50）：剩下的两个 worktree 按站主的回答（“yes, do question 15. you can also merge right now”）都已合并：Games 页改回参考站式并用手机紧凑版（PR #49），首页静物换成 Codex 的草稿（PR #50）。两份内容都已进入 `main`，`worktrees/ema-games-compact` 和 Codex 的 `ema-art-p0-p1` 留着没删，删不删由站主决定。
16. 明日方舟的交互动效（PR #75）是 agent 按你给的方向（更接近官网，保留原有特色）设计的。看过录像后，哪些想留、哪些想调整（点阵牌的聚拢和被指针推开、区段进场、背景大字随滚动平移、日志行的描边编号、计数栏的标记和 Scroll 提示、栏目线滑动、横向扫描换页），说一声；整体不要的话，撤销 PR #75 的合并提交即可。（第 1 节）
17. 友链页（PR #79，第 1 节）：朋友站点名单由你给；申请什么时候开放（现在写的是“等内容多一些”），开放时用 GitHub issue 还是邮件，还是两个都用？
18. **已完成**（2026-11-28，PR #90，第 1 节）：终末地和明日方舟的文字、作品、文章、收藏、友链按你选的“内页一起重做”各做了一版；致谢和 404 仍是 Blank 的页面。樱色档案关于页右边的漫画以后想换成你自己的或有授权的图，也说一声。
19. **已完成**（2026-11-29，PR #108）：你在 GitHub 上开了 Discussions、装了 giscus，评论区已经在四套主题、四种语言的文章页上线，按你选的四种语言共用一个讨论。真的登录和发评论还没试过，请按 [DEVICE-CHECKLIST.md](DEVICE-CHECKLIST.md) 第 5 节试一次。原来这一问里的评论区说明文字要不要改，并到第 20 问。
20. 交互反馈（PR #105）：按下变淡的程度（Blank 62%、樱色档案 74%、终末地和明日方舟 70%）、目录的平滑滚动和悬停时的淡色竖线、筛选和可放大的图的悬停样式，都是 agent 按审计结果定的。看过之后哪些想调，说一声。评论区标题下那句说明（四种语言，agent 拟的）要不要改，也一起说。
21. 读者评论（2026-11-29）的其余建议，等你挑：统一站名（三套主题叫 “Arataki.br’s Base”，Blank 叫 “Blank Space”，域名是 neroarataki；你说过 Blank 以后可以换成别的主题，所以站名不该跟着 Blank 走）；关于页改成“自我介绍 → 做过的东西 → 喜好”，角色名册少显示一些或者挪到收藏页；近况由你写两三句具体的，或者改成从数据自动生成；默认主题按主要读者再定；不加第五套主题，现有主题除了修 bug 先不做视觉打磨。Blank 换成什么主题，你有想法了说一声：换之前要设计新主题，并在 AGENTS.md 里改 Blank 那一行。
22. **已完成**（2026-11-30，PR #118）：站主回复“樱色档案的也改成常用工具”，樱色档案关于页的工具标题已和其他三套一样改为「常用工具」（第 1 节）。
23. Discord 按钮（PR #107）：四套主题的提示框和动效是 agent 按各主题的风格定的（Blank 黑色小标签；樱色档案樱花气泡，复制后飘出小樱花；终末地切角牌，复制后黄色灌满；明日方舟终端面板，扫描线和名字解码）。看过之后想调哪里，说一声。另外两点等你定：樱色档案首页资料卡在 390px 及更窄的手机上图标排不下一行，Discord 单独折到第二行（把图标间距从 8px 改成 6px 可以让 390px 放下，360px 仍会折行）；明日方舟首页滚到页脚时，左侧栏的「neroarataki.com」在深色页脚上对比度只有 2.56:1，这是原来就有的，要不要修。
24. **已完成**（2026-11-30）：光标光圈（PR #114、#115）里 agent 定的三处——指针在文字和输入框上时缩成 10px 的半透明小圈、自由圆圈 8ms 跟随、对话框打开时也在最上层——站主回复“三处都按你定的保留”，记入第 3.5 节冻结项。
