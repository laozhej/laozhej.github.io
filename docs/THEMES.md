# 新主题接入说明

主题负责页面布局、颜色、字体、插画和动效。个人内容与可复用功能由 `src/core` 提供。2026-11-28 起「明日方舟」作为默认主题使用根路由（旧 `/themes/arknights/` 保留 `noindex` 跳转）；Blank 使用 `/themes/blank/`；艾玛「樱色档案」使用 `/themes/ema/`；「终末地工业风」使用 `/themes/endfield/`；「简约」使用 `/themes/plain/`。共享主题切换器在保留栏目、文章、语言及 URL 状态的同时切换外观。

## 共用内容

| 内容 | 接口或来源 |
| --- | --- |
| 个人资料、近况、兴趣、作品、收藏 | `getSiteContent(locale)`，来自 `src/core/i18n/content.ts` |
| 中文资料源 | `src/core/data/profile.ts`、`projects.ts`、`games.ts`；收藏的漫画和电视剧在 `collection.ts`，电影在 `movies.ts`，动漫在 `anime-list.ts`，由 `animes.ts` 按语言读取 |
| GitHub / Steam 等外链；Discord 用户名 | `socialLinks`，来自 `src/core/data/social.ts`；带 `copy` 而不是 `href` 的一项（Discord）不是链接，是复制按钮（见「Discord 复制按钮」） |
| 已发布文章、稳定 slug、译文缺失处理 | `getPublishedPosts(locale)`，来自 `src/core/content/blog.ts` |
| 站名和全站导航定义 | `site`，来自 `src/lib/site.ts` |
| UI、无障碍与 SEO 文案 | `getI18n(pathname)`，来自 `src/core/i18n` |
| 避免尴尬换行 | `keepTails(text)`，来自 `src/core/i18n/wrap.mjs` |
| 友链、特别链接、失联检查记录 | `getFriendsPage(locale, t, siteUrl)`，来自 `src/core/content/friends.ts`；数据在 `src/core/data/friends.ts`（文件开头写了怎样添加朋友），检查记录在 `friends-status.json` |
| 项目截图及其深色版本 | `project.image.src` 与 `project.image.darkSrc`，来源记录在 `public/projects/ASSETS.json`；截图组 `project.gallery`，每张带 `label`、`meta`（模式、尺寸、截图日期）与 `alt` |

所有主题都从这些接口读取，不在主题目录复制个人资料或文章。文章详细页继续通过 Astro 内容渲染接口显示同一篇 Markdown。更新内容并重新构建、部署后，所有接入的主题同步更新。不同语言的译文仍要分别维护，不能把内容共用理解为自动翻译。

新功能涉及新的内容字段时，先扩展公共数据及各语言内容，再由各主题决定如何展示。展示方式可以不同，数据身份、链接和分类键保持一致。

页面上显示的标题和短句用 `keepTails()` 包一层：它把结尾的数字和前一个词连在一起（「救赎 2」不会只剩「2」换到下一行），并让中日文句末的两个字留在同一行（不会出现「交／互。」）。只用于显示的文字，不要用于 `data-search`、`aria-label` 等属性。数据文件里照常书写，不要手动插入不换行字符。

项目截图有浅色和深色两张，都是同一页面的真实截图。展示截图的页面同时输出两张 `<img>`，分别加上 `blank-shot-light` 和 `blank-shot-dark`，由 Blank 样式按 `html[data-color-mode]` 只显示其中一张，深色页面上不会出现一块亮白的图。更换截图时两张一起重新截取，并更新 `ASSETS.json`。

艾玛的作品页（2026-11-15 试点）同样成对输出主图，但每张图和它的图注各放在一个 `<figure>` 里（`.ema-works-lead.is-light` / `.is-dark`），由 `styles/works.css` 按同一属性切换；`project.gallery` 中其余截图按记录顺序排在下方的截图行，原样显示，深色模式下也保持浅色原图。图注直接使用每张截图的 `label` 与 `meta`，替代文字使用 `alt`，所以更换截图时这三项要和 `ASSETS.json` 一起更新；`tests/ema-works.test.mjs` 核对四种语言图注中的模式、尺寸和日期与清单一致。

喜欢的游戏（`favoriteGames`）每一项都带有 `url`：由 `getSiteContent` 按 `key` 从 `games.ts` 中同一款游戏取得，优先官方游戏页面，没有时用 Steam 商店页面。新主题展示喜欢的游戏时，游戏名必须链接到 `item.url`（新标签页打开，`rel="noopener noreferrer"`）；不要在主题里另写链接。新增喜欢的游戏时，先确认它在 `games.ts` 里，并填写 `url`（官方页面）或 `steam`。

各主题的 `<head>` 统一使用 `src/core/components/SiteIcons.astro`，共用非 AI 的 `B.` 排版网站图标和触屏图标；不要在主题内另外维护图标链接。

搜索与链接预览元数据统一由 `src/core/components/SiteMeta.astro` 输出：描述、规范地址、四种语言及 `x-default` 的 hreflang、Open Graph 与 Twitter 卡片、文章发布时间和本语言 RSS 的 `alternate` 链接。四套主题呈现同一份内容，因此规范地址与 hreflang 一律指向「规范主题」在相应语言下的同一页；规范主题由 `src/core/themes/routing.mjs` 的 `canonicalTheme` 决定（2026-11-28 起随默认根路径改为 `arknights`，并同步更新为深色终端风分享图；原 `2026-11-23` 起为 `blank`）。`og:url` 仍是页面自身地址，分享出去的链接会打开被分享的主题。404 页和旧 `/themes/arknights/` 跳转页加 `noindex`，不进站点地图。主题布局只传入 `title`、`description`、`siteName`、`isArticlePage` 和 `article`，不要另写这些标签。分享图默认使用 `public/og/<locale>.png`（`scripts/og-image.mjs` 生成，域名、署名、`ema.brand`、`home.kicker` 或 `home.statement*` 改动后需重新生成）；文章填写 `cover` 时改用封面。站点地图由 `@astrojs/sitemap` 生成（`/sitemap-index.xml`），按 `isIndexedPath` 只列规范主题下四种语言的页面，不含 404 与跳转页；`public/robots.txt` 指向它。RSS 位于 `/rss.xml` 与 `/<locale>/rss.xml`（`src/core/content/feed.ts`），条目与该语言的文章列表一致，未翻译的文章保留简体中文原文。

各主题的页脚统一挂载 `src/core/components/SiteAttribution.astro`，同时保留站点版权行（所有主题统一为 `site.owner`，即「© 年份 Asahi Arataki」）、指向本站仓库 `site.repository` 的「本站源码」链接和指向 Yuimi-chaya 主仓库的多语言来源署名；不要在新主题中只复制版权行而遗漏作者署名。主题可自行安排其布局，详细素材来源仍在「致谢与许可」页展示。

## 语言与深浅色

在新主题布局的 `<head>` 中放入两个公共组件：

```astro
---
import LanguagePreference from "@/core/i18n/LanguagePreference.astro";
import LanguageSwitcher from "@/core/i18n/LanguageSwitcher.astro";
import ColorModePreference from "@/core/preferences/ColorModePreference.astro";
---
<!-- 放在 head 内、页面绘制前 -->
<LanguagePreference />
<ColorModePreference lightColor="#ffffff" darkColor="#141414" />
```

`ColorModePreference` 同时输出 `theme-color` meta，不要重复添加。新主题可以传入自己的浏览器顶栏颜色；页面 CSS 则使用 `html[data-color-mode="light"]` / `html[data-color-mode="dark"]` 设置自身配色。

导航使用共享 `LanguageSwitcher`（由统一导航生命周期初始化语言偏好）。语言按钮的可访问名称是「切换语言」加上按钮上显示的语言代码（例如「切换语言 简中」），这样用语音操作的人说出看到的字也能点中它（WCAG 2.5.3）；悬停提示仍只写「切换语言」。深浅色按钮保留 `data-color-mode-toggle`、`data-label-dark`、`data-label-light`、`aria-label` 和初始 `aria-pressed="false"`，并在 JS 初始化前设为 `hidden`；按钮外观由主题提供。标签均通过 `t()` 取得各语言译文。

全站使用 `site-locale`、`blank-color-mode`、`site-theme` 和 `ema-home-motion-paused` 四个偏好键。深浅色沿用旧名字以保留访客设置，实际已经全主题共用。未手动选择时实时跟随系统；手动选择后优先使用该选择。每按一次深浅色按钮都切到另一种模式；切到的正好是系统当前的模式时，删掉保存的选择，页面重新跟随系统（2026-11-27 站主同意修改原来“手动选择后一直保持”的规则，条件是体验和交互不受影响）。所以按钮的外观、动效和每次按下的结果都和以前相同，只是不再把和系统相同的模式存下来；改版前已经存下的选择保留，直到访客再按按钮。不另设“自动”按钮。同源页面和标签页共用深浅色选择，不会同步到另一个设备。

## 读屏念出的名称

（2026-11-27，站主同意路线图第 14 问后四套主题一起改。）可以按的东西，名称里要有它上面看得见的字，最好以这些字开头，这样用语音操作的人说出看到的字就能点中它（WCAG 2.5.3）；同一页上的导航区域名字不能重复，读屏列出的区域才分得清。新主题照这几条做：

- 顶栏的站名链接：名称是看得见的字依次排列，再加「首页」（`a11y.home`）。版次标记（`BLANK / 01`、`EMA / 02`、`EF / 03`、`AK / 04`）在布局里是一个常量，显示和名称都用它，两处不会对不上。站名链接里的几段字之间留一个空格：链接是 flex 行，空格不画出来，但把可见文字当成一串读时，字和字不会粘在一起。终末地和明日方舟页脚的站名链接也是看得见的字（站名和 `Base`）。
- 收藏页游戏柜（Ema）和海报卡上的商店链接：`games.opens` 以链接上显示的「Steam」或「官网」开头，后面是游戏名和「在新窗口打开」，不用括号（有的检查工具比较时会去掉括号里的部分）。
- 动效按钮：跟随浏览器减少动态时，名称（`ema.motion.reduced`）以按钮上显示的「动效」开头，说明暂停原因和开启操作。终末地和明日方舟的动效按钮只有图标，这句话出现在它们的悬停提示里。
- 导航区域：顶栏是「主导航」（`a11y.navigation`），每页只有这一个；页脚的栏目链接是「页脚导航」（`a11y.footerNavigation`）；页脚的社交链接是「页脚：在其他地方找到我」（`social.footerHeading`，由 `SocialLinks` 的 `label` 传入），关于页正文里的那一组仍叫「在其他地方找到我」；Blank 首页的计数条是「索引」（`home.index`），和终末地、明日方舟首页的同类区域同名。
- `tests/a11y-names.test.mjs` 守着这几条。

## 主题选择

每个主题的 `<head>` 挂载 `src/core/themes/ThemePreference.astro`，并挂载一次 `src/core/themes/ThemeSwitcher.astro`。Blank 把切换器放在导航里，显示当前主题名称；其他主题传入 `floating`，在 `<body>` 里渲染为固定在右下角、没有文字的调色板按钮，点击后列表向上展开，列出带编号的全部主题。浮动按钮的外观和进出动效由各主题的 `.site-theme-dock` 样式提供：打开和关闭都要有动效（关闭借助 `::details-content` 的 `content-visibility` 过渡保持可见），暂停动效或系统减少动态时直接切换。切换器提供自己的基础菜单样式，主题可用 `--site-menu-background` 和 `--site-menu-color` 调整菜单颜色。

Ema 是例外：窗口宽度不足 1260px 时，页面两侧放不下浮动按钮，Ema 在顶栏按钮里再渲染一次同一个 `floating` 切换器（列表向下展开），由 CSS 按宽度只显示其中一个。`src/core/themes/preference.mjs` 本来就处理页面上的所有 `[data-site-theme-menu]`，共享代码无需改动。

`site-theme` 保存手动选择。**URL 始终决定当前主题**：保存的选择不会把显式主题链接、Blank 根路由或浏览器历史自动重定向。`html[data-theme]` 是当前主题；`data-preferred-theme` 是保存的偏好，存储不可用时回退到当前主题。切换链接在点击时读取当前 URL，保留语言、栏目、完整文章 slug、查询参数和锚点。禁用 JavaScript 时仍可用普通链接切换页面。

## 大屏幕缩放

各主题按笔记本尺寸用 px 设计。为了在大屏幕上不缩在页面中央，构建时 `src/core/styles/fluid-px.mjs`（在 `astro.config.mjs` 注册的 PostCSS 插件）把 `src/` 下样式里的 px 改写为 `calc(N * var(--site-px, 1px))`；1px 及以下的细线、`url()` 和字符串保持原样。`src/core/styles/scale.css` 定义 `--site-px`：窗口宽度不超过 1600px 时恰好是 1px，页面与原设计完全一致；更宽时随宽度增大，最多 1.5px，同时受窗口高度约束（`100vh / 720`），宽而矮的窗口里整屏场景仍放得下。根字号随之同比放大，rem 尺寸也一起缩放，并以访客自己的默认字号为起点。

樱色档案（2026-11-26）、明日方舟（2026-12-19）和终末地（2026-12-20）按站主要求不放大：各自的 `html[data-theme]` 上写 `--site-px: 1px`，字号和控件在大屏上保持常规桌面尺寸，内容收在居中的栏里，画面仍铺满窗口。只有 Blank 仍按上面的规则放大；它会换成新主题，站主说先不动。新主题要不要放大，设计时定。

新主题布局要在主题样式之前 `import "@/core/styles/scale.css";`，样式照常写 px 即可。图标的尺寸来自 HTML 属性，`scale.css` 为 astro-icon 用到的 11–24 号尺寸补充了 CSS 尺寸；用到新尺寸时在那里加一行。脚本会解析、或者表示滚动距离而非视觉尺寸的 px 值，在声明前加 `/* px:fixed */` 注释即可保留原值。宽而矮的窗口里缩放受高度限制，横向排列的内容可以用 `max(设计宽度, 设计宽度 ÷ 1600 × 100vw)` 保持它在 1600px 窗口里所占的宽度比例。

## 字体与字号

2026-11-27 站主看过与 soki.moe 的对照后，选了“先修字体”：修好等宽字体，字号收到六档左右。

### 自托管字体（四套主题）

2026-11-27 站主要求“把字体统一一下，让网站使用我们自己已经找好的独有字体而不是系统字体”，“不喜欢 Windows 的默认字体”，“要有那种日系风格”，并让 agent 按推荐来。从这一天起，四套主题都不再用访客设备上的系统字体，每台电脑和手机看到的是同一套字。

| 主题 | 正文与界面 | 标题与衬线 | 标签与编号 | 拉丁字母展示字 |
| --- | --- | --- | --- | --- |
| Blank | Noto Sans SC / TC / JP（思源黑体） | Noto Serif SC / TC / JP（思源宋体） | JetBrains Mono | 同正文 |
| Ema | 霞鹜文楷（简中）、霞鹜文楷 TC（繁中）、Klee One（日文）、Nunito（英文，2026-11-28 起） | 朱雀仿宋（Zhuque Fangsong，2026-11-29 起），朱雀仿宋没有的少数字符由 Noto Serif SC / TC / JP 兜底 | JetBrains Mono，中日文接正文字体 | Gloock |
| 终末地 | Noto Sans SC / TC / JP | 同正文 | JetBrains Mono | Saira |
| 明日方舟 | Noto Sans SC / TC / JP | 同正文 | JetBrains Mono | Oswald |

- 每种语言用自己的字形：简中和英文用 SC，繁中用 TC（Ema 用台湾字形的霞鹜文楷 TC），日文用 JP（Ema 用日本 Fontworks 的 Klee One，霞鹜文楷就是由它衍生的）。
- Ema 的英文页面（2026-11-28，站主从四款对照里选了 Nunito）：`html[data-theme="ema"]:lang(en)` 把正文字体栈换成 `"Nunito Variable","Site Kai SC","LXGW WenKai"`。Nunito 只有拉丁字母等西文字符，页面里的中文名字和术语照旧落到霞鹜文楷。Nunito 来自 Fontsource（`@fontsource-variable/nunito/wght.css`，和 Gloock 一样打进主题 CSS，五条 `@font-face` 约 1.5KB，没用到就不下载），不另做截字文件；`EmaLayout.astro` 只在英文页面预加载拉丁字母文件（约 39KB），有 ō、š 这类带变音符号字母的页面（英文首页、关于页）再取约 36KB 的扩展分片。没有加载斜体：Ema 英文正文里没有斜体文字。
- Ema 的艺术衬线标题与导航（2026-11-29，站主从对照板选定 B 方案并要求推广到全站 Ema 标题）：`src/themes/ema/styles/theme.css` 声明 `"Site Zhuque"`（`public/fonts/site/zhuque-fangsong.woff2`，取自 `TrionesType/zhuque` v0.212 朱雀仿宋，SIL OFL 1.1），在 `html[data-theme="ema"]` 及 `:lang(zh-TW)`、`:lang(ja)` 的 `--blank-serif` 栈首插入 `"Site Zhuque"`，保留对应语言的 `"Site Serif SC/TC/JP","Noto Serif SC/TC/JP Variable",serif` 作为缺字兜底（不回退到系统字体）。`EmaLayout.astro` 改为预加载 `zhuque-fangsong.woff2`（不再预加载无用的 `noto-serif-*.woff2`），同时保留页尾的 Noto Serif 分片样式表。Blank、终末地、明日方舟不受影响。
- 朱雀仿宋的第二层（2026-11-30）：截字文件只含截取时页面上的字，之后新加的文章标题会缺字。原来缺的字直接落到 Noto Serif，同一行标题里混进另一款宋体（站主在 CLOUDHERD 一文的标题里发现「单」「拟」「牧」，繁中和文中小标题也有）。现在朱雀仿宋和其他字体一样有两层：第一层仍是预加载的 `public/fonts/site/zhuque-fangsong.woff2`，第二层是整款字体按 unicode-range 切成的 100 个分片（`src/core/fonts/zhuque/`，共 12,882 个字符、约 5.2MB，样式表约 94KB、gzip 后约 31KB，和 Fontsource 的分片样式表相当），字体名 `"Zhuque Fangsong"`，排在字体栈的 `"Site Zhuque"` 之后、Noto Serif 之前。`sources.ts` 把它登记为 `ema-serif`，`EmaLayout.astro` 和其他分片样式表一起链接在页面内容之后。分片按 Noto Serif SC 在 Fontsource 里的切法（Google 按字频切）分组，SC 切法不含的字再按 TC、JP 的切法分组，剩下的按码位顺序分组，太小的组并到相邻组，所以新加的常用字多半落在少数几个分片里。朱雀仿宋本身没有的字仍落到 Noto Serif：目前页面上用到的有日文的「々」、片名里的「☆」、全角字母「ＣＬＡＮＮＡＤ」、语言和主题菜单里的「✓」。
- 两层朱雀仿宋都由 `scripts/zhuque-fangsong.py` 从发布页的 `ZhuqueFangsong-v0.212.zip`（其中 `ZhuqueFangsong-Regular.ttf`，脚本核对 sha256）生成，需要带 Brotli 的 fontTools：`uvx --from 'fonttools[woff]' python -I scripts/zhuque-fangsong.py pieces <ttf>` 重做分片，`… subset <ttf> <字符文件>` 给第一层补字（保留文件原有的字，只加新字）。同样的输入生成同样的文件。字符文件是在构建好的樱色档案页面上，字体栈以 `"Site Zhuque"` 开头的元素（含隐藏元素、`::before`/`::after`、输入框提示）显示的所有字。2026-11-30 用 Chrome 158 扫了全部 80 个樱色档案页面，补进 67 个字，其中包括空格：原文件没有空格，标题里的空格一直借用 Noto Serif 的（字宽 0.259em，朱雀仿宋是 0.200em），所以这次之后朱雀仿宋标题里的词距略窄。
- 加载分两层。第一层是 `src/core/fonts/subsets.css` 声明的“Site …”字体：`public/fonts/site/` 里的 12 个文件，每个只含全站用这款字体显示的字（约 300–950 个，另加 ASCII、常用标点和日期用字），每个 180–430KB，同一种语言的所有页面共用，访客只下载一次。各布局在 `<head>` 里预加载本页主题和语言用到的字体，文件清单在 `src/core/fonts/sources.ts`。第二层使用同款字体的 Fontsource 分片。樱色档案把当前语言的分片样式表直接链接在页面内容之后，让首屏先用预加载的字体绘制。遇到缺字或主字体请求失败时，浏览器可以立即匹配备用字形，即使禁用 JavaScript 也能生效。其余主题在页面加载完、浏览器空闲时请求这些样式表。
- 樱色档案栏目大标题和计数使用的常规西文字形随主题 CSS 一起到达。`src/themes/ema/fonts/noto-serif-ascii-400.woff2` 取自已有的 `public/fonts/site/noto-serif-sc.woff2`，用 FontTools 保留 U+0020–007E 并将 `wght` 固定为 400。这些字符在本站 SC、TC、JP 三份宋体中的轮廓和字宽相同。
- 实测（Chrome 158，本地服务器，冷缓存）：Blank 简中页面的字体共约 455KB，Ema 简中约 700KB，繁中约 950KB，日文约 1.1MB（Klee One 字形较复杂）；终末地、明日方舟约 400KB。不截字、只用分片版时，同样的页面要 0.9–3.3MB。
- 全站逐页检查（Chrome 158）时，关于页和致谢页（Blank、终末地、明日方舟，各语言）还会多下载一两个分片（约 50–100KB）。在页面文字、属性和伪元素里都没找到截取文件缺的字，原因还没查清；字体显示不受影响。
- 2026-11-28 重做三套关于页后，终末地和明日方舟的关于页多显示了角色名、作品名和动画名，补截了 `noto-sans-sc/tc/jp` 和 `noto-serif-jp` 四个文件（每个文件原有的字全部保留，只加新字，各大 0–10KB）。补截后这三页不再比改前多取中文分片；英文名里的 ō 仍会让 Saira 或 JetBrains Mono 取一个很小的拉丁扩展分片。
- 字体样式表不放进打包的主题 CSS：共用的页面布局会把四套主题的样式都带到每一页，所有分片的 `@font-face` 加起来有 1.5MB。
- 内容有较多新字时，重新截取第一层可以省下分片的下载：在构建好的页面上统计每款字体显示的字（包括 data 属性和 `::before`、`::after` 里的提示文字），再用 `subset-font` 从原始字体截取。原始字体来自 google/fonts 和 lxgw 的发布页，脚本在工作区 `outputs/self-hosted-fonts/`（`collect-all-slow.mjs`、`subset-all.mjs`），还没放进仓库。不重新截取也不会显示错字体，只是多下载几个分片。朱雀仿宋的截取方法见上面两条。
- 等宽字体统一用 JetBrains Mono（明日方舟原本就自托管），中日文接本主题的正文字体。霞鹜文楷 Mono 的字母和汉字分在同一批分片里，单独取字母做不到，繁中页还会显示大陆字形，所以没有用。
- 许可都是 SIL OFL 1.1，文件在 `public/licenses/`，致谢页四种语言都有条目。`tests/self-hosted-fonts.test.mjs` 守着这些约定：字体栈里没有系统字体名，每个“Site …”字体都有文件，后面都接着同一款字体的分片版，每个布局都加载这两层，每款字体都有许可文件；朱雀仿宋的分片正好覆盖整款字体的 12,882 个字符，每个字符只在一个分片里。

### 六档字号（Blank 和 Ema）

- 阅读和界面文字只用六档：`--blank-fs-xs` 12px、`--blank-fs-sm` 14px、`--blank-fs-md` 16px、`--blank-fs-lg` 20px、`--blank-fs-xl` 24px、`--blank-fs-2xl` 30px。变量用 rem 写，随大屏幕缩放。Blank 和 Ema 在各自的 `html[data-theme]` 上定义这六个变量，样式里写成 `var(--blank-fs-sm, 原来的值)`。终末地和明日方舟不定义它们，所以这两个主题页面里复用的 Blank 组件会取括号里的原值，外观不变。
- 不进六档的有：32px 及以上的大标题、站名、页数和编号大字，Ema 首屏的标题、幕号、印章、时钟这些画面里的字，还有 Ema 手机顶栏图标下的说明文字。最后这项是 10px，窄于 360px 时 9.5px，和手机标签栏一样；用 12px 时，英文菜单在 360px 宽的手机上会伸到设置按钮底下。
- 新写样式时从六档里选。要用别的尺寸，先在这里写明理由。

## 功能入口

每个主题布局在 `<head>` 挂载一次 `src/core/navigation/SiteNavigation.astro`，由它提供 Astro `ClientRouter` 和统一的页面生命周期。不要再在布局或切换器中单独调用运行时入口。

站内跳转的抓取地址带构建号（`request-version.mjs` 的 `__site_build`），避免部署后打开旧的缓存页面。Astro 自带的预取请求的是不带构建号的地址，点击时用不上，所以在 `astro.config.mjs` 关闭（`prefetch: false`），改由 `navigation/prefetch.mjs` 在悬停 80ms、聚焦或按下链接时，用同一个带构建号的地址预取；省流量或 2G 网络只在按下时预取，锚点、外站、新标签页和 `data-astro-reload` 链接不预取。主题切换链接带 `data-astro-reload`，以完整页面加载目标主题（与上游一致），不在路由内跨主题替换文档。颜色模式和暂停动效都由 `ColorModePreference.astro` 的内联脚本在首次绘制前写入 `html`。语言和主题菜单处理 Escape 时调用 `preventDefault()`，外层面板（Ema 的设置面板）跳过已处理的按键，所以一次 Escape 只关闭一层；焦点移出菜单时菜单收起。列表筛选只在同一页面的历史记录间恢复筛选状态，返回到其他页面时不重排即将离开的列表。

滚动位置的恢复：路由内的后退和前进由 `lifecycle.mjs` 在新页面挂载之后恢复。刷新或整页后退时，路由一启动就按 `history.state` 滚动，这时页面脚本还没挂载，页面往往比最终矮；所以 `SiteNavigation.astro` 用一段内联脚本先记下这个位置（`window.__siteRestoredScroll`），`lifecycle.mjs` 在页面挂载后再应用一次，主题运行时晚到时（`themes/runtime.mjs` 发出 `site:theme-runtime-mounted`）再应用一次；读者一有操作（滚轮、触摸、按键、点按）或开始跳转就丢弃。主题里会接管滚动的脚本，必须把恢复出来的位置当作读者原本所在的位置：Ema 的场景遮罩（`lib/rail.mjs`）在挂载时如果页面已经滚动过，或 `history.state.scrollY` 大于 2，就不触发遮罩，直到读者下一次用滚轮。

```astro
---
import SiteNavigation from "@/core/navigation/SiteNavigation.astro";
import { pageTransition } from "@/core/navigation/animations.mjs";
---
<head><SiteNavigation /></head>
<header transition:name="site-header" transition:animate="none">…</header>
<main transition:name="site-content" transition:animate={pageTransition}>…</main>
```

`SiteNavigation` 统一挂载动效偏好、语言与主题偏好和公共功能入口 `mountSiteFeatures`。每次 `astro:before-swap` 清理旧实例，`astro:after-swap` 同步测量并挂载新页面，`astro:page-load` 做幂等兜底；先建立首页完整高度，再恢复历史滚动位置或跨页锚点。重复初始化、普通离页和浏览器缓存恢复都必须保留清理机制。

公共层不导入任何主题代码。主题专属的页面增强由主题布局在 `<body>` 末尾自行登记，主题 id 与 `themes` 登记一致：

```astro
<script>
  import { registerThemeRuntime } from "@/core/themes/runtime.mjs";
  import { mountNewTheme } from "../lib/runtime.mjs";
  registerThemeRuntime("new", mountNewTheme);
</script>
```

挂载函数接收 `(document, window)`，可返回清理函数；不要在其中再次调用 `mountSiteFeatures`。生命周期只挂载 `html[data-theme]` 对应的运行时，因此其他主题的页面不会加载或执行它。首次从别的主题进入时，布局脚本在页面替换之后才执行，登记时会立即挂载到当前页面；同一主题重复登记会被忽略。Blank 的 `lib/runtime.mjs` 只处理 404 路径提示；Ema 的 `lib/runtime.mjs` 组合 `mountEmaHome`、`mountEmaPresentation` 与 `mountEmaConsole`。可复用功能继续放在 `src/core/features`。

页面正文使用 200ms 淡出和 280ms 淡入／轻微位移，页头保持稳定；不支持原生 View Transition 时由 Astro 的动画回退接管。终末地在支持 View Transition 的浏览器里改用自己的换页动效（见「终末地工业风」一节），其余不变。动效暂停时跳过过渡。

### 动效偏好

五套主题的顶栏都有暂停／播放按钮，搜索面板也可切换。首次访问跟随浏览器的 `prefers-reduced-motion`，一般播放，收到 `reduce` 时暂停。浏览器请求减少动态时仍可手动开启。切回与浏览器一致的状态，就恢复自动跟随。下文的“系统减少动态”均指未手动覆盖时的默认行为。

- `src/core/preferences/motion.mjs` 沿用 `ema-home-motion-paused`。保存的 `true` 表示暂停，`play` 表示主动开启，未设置或旧值 `false` 都跟随浏览器。首次绘制、站内换页、切换语言和主题、其他标签页都采用同一规则。无法写入存储时，选择仅保留到当前文档关闭或重载。
- `html[data-motion-paused]` 表示最终状态。各主题和落雪按此值控制动效，监听 `site:motion-change` 更新。事件中的 `paused` 是最终结果，`userPaused` 是手动暂停，`reduced` 是浏览器报告的原始值。
- 主题样式仍使用标准媒体查询。`src/core/styles/motion-preference.mjs` 在构建时将播放条件绑定到最终状态，并让减弱动效规则在主动播放时失效。无脚本时保留减少动态的样式。打印和强制颜色等独立条件不受播放偏好影响。

季节落雪：总开关是 `src/core/features/seasonal.mjs` 里的 `SEASONAL_SNOW_ENABLED`（`EMA_SNOW_REPLACES_PETALS` 决定樱色档案是否用雪代替花瓣），关掉这一行就整层移除。`SeasonalSnow.astro` 在每套主题里放一个固定的 `<canvas class="site-snow">`，`seasonal.mjs` 只管画布、逐帧循环和页面生命周期，雪的样子和运动都在 `snow-field.mjs`（2026-12-28 重写，PR #150）。做法是把屏幕当作镜头看进一片正在下的雪，每片雪只有一个「远近」，大小、速度、清晰度都由它决定：远处的细雪多而慢，近处的大片少而快，并且略微虚焦；所有雪花共用一阵时强时弱的风和同一个缓慢变化的无散度湍流场，相邻的雪花会一起偏，每片自己再带一点翻飘；位置用纯随机，保留真实的疏密，不要换成均匀分布。雪花是几粒软绒叠成的不规则小团，不画六角或八角的冰晶图案。数量按窗口面积算（`SNOW_DENSITY`：首页、内页、文章三档，文章最稀、最慢、没有大片），滚动时近处的雪跟着页面略动。颜色在 `snow.css`：`--snow-ink` 是雪本身，浅色页面用偏冷的浅色，`--snow-light` 是里面的一点白，免得白底上看起来像灰尘；深色页面只用接近白色的 `--snow-ink`。画布高度用 `100lvh`，手机工具栏收放时不会重建画布。暂停动效、`forced-colors: active`、打印、页面隐藏和 `pagehide` 时停止循环并清空画布；站内跳转、切换主题或深浅色、改变窗口大小时立即重画。关闭落雪不会移除任何主题的动效按钮。测试是 `tests/seasonal-snow.test.mjs`。

Blank 首页（`src/themes/blank/pages/HomePage.astro`，结构对照见 REFERENCE.md）：首屏是两条眉标、大字站名、两句宣言、简介和「关于我」、往下的方块按钮，底部三格索引分别打开最新一篇、第一个项目和一款喜欢的游戏；01 是最新一篇的黑底条加最多三行编号文章，没有文章时是一行空状态，缺少译文时标明原文语言；02 实践与项目（2026-11-29 起，原来是常用工具清单）左边是作品页的说明 `projects.intro`，右边每个项目一行：编号、名称、类型、状态、开发记录篇数和最近一篇的日期，整行打开作品页里的这一项（`/projects/#<id>`），不放图片；最后是一条近况。常用工具只在关于页。项目和开发记录的对应关系由共用的 `src/core/content/project-logs.mjs` 算出，终末地和明日方舟的首页也用它。

Blank 的点按范围（2026-11-26，站主要求“和终末地一样处理”）：凡是能按的东西都至少有 44px 的可点范围，规则在 `styles/journal.css` 最后的 “Tap targets” 一段，全部限定在 `html[data-theme="blank"]` 下（Ema 和终末地的页面也带 `data-blank`，并经 `PageLayout` 加载这份样式表），`tests/blank-targets.test.mjs` 守着。做法和终末地相同：在控件外面加一个不画任何东西的 `::before` 或 `::after`，外观不变。顶栏的站名、五个栏目（很高但只有约 42px 宽，向两侧伸进栏目之间的空隙）、语言、深浅色和主题三个按钮（40px 带 1px 描边，绝对定位从描边内侧算起，所以伸出 3px）、文字页搜索框的清除按钮、页脚的外链和最后一行、筛选按钮（标签短的只有约 30px 宽）、文章的分类和标签链接，以及宽于 760px 时 36px 高的文字链接都这样处理；栏目和筛选按钮的 `::after` 已用来画下划线，所以用 `::before`。标签可能折行、页脚最后一行在平板宽度会折行，这两处的扩展层放在链接下面（容器 `z-index:0`，伪元素 `z-index:-1`）。页脚加了 `isolation:isolate`，理由同终末地。挨得太近、只能加间距的几处（外观有变化）：主题列表的每一行从 42.8px 加到 44px；宽于 760px 时文章目录的标题 44px、条目上下各 12.5px（和它在 760px 以下原有的尺寸一致）；致谢页紧跟在另一个链接后面的链接上方留 8px；宽于 760px 时页脚最后一行折行的行距从 12px 加到 25px（不折行时没有变化）。页面因此只在两处变高：致谢页在宽于 760px 时高 8px（1920px 宽的屏幕上按比例为 10px）；平板宽度下页脚最后一行折成两行的语言里，页面高 13px。另外修了一个原有的问题：480px 以下，主题列表从按钮左边缘向右展开（共用样式 `theme.css` 里 `.blank-header .site-theme-options { left:0; right:auto; }`，当初切换器在顶栏左侧），而按钮在顶栏最右端，列表因此大半伸出屏幕右缘，各行点不到；现在 `journal.css` 在同一宽度下让它从按钮右边缘向左展开，整份列表都在屏幕里。

Ema 首页（`src/themes/ema/pages/HomePage.astro`）保留 B 构图：站长姓名与 Nero 在左、艾玛在舞台前层、五姿态剧场在右（手机上在角色下缘）。`lib/stage.mjs` 管理舞台视差与资料卡拉起，`lib/rail.mjs` 管理章节导览；触屏、暂停动效、减少动态或关闭脚本时使用静态页面与原生滚动，具体行为见 `docs/REFERENCE.md`。2026-11-14 按站主要求从 `76c9da5` 原样恢复的 `ema-pose-01.webp` 至 `ema-pose-05.webp` 替换线框与占位说明，图片地址与原尺寸读取 `public/themes/ema/ASSETS.json`，在原舞台框内等比显示并沿用底部淡出。手机及竖屏平板中剧场卡横跨人物时，整个 `.k-frames` 在卡片后方完全淡出并裁去不可见点击区域，避免腿部在卡片下方重新显露；淡出终点与卡片底部共用偏移量，另留 16px 视差余量。图片框尺寸与原图文件不变，横向并排布局和无 JavaScript 时不启用此遮罩。首图直接加载；页面空闲后预取下一幕，之后每次切换再预取下一幕（开启省流量或处于 2G 网络时，只在指针或键盘焦点移到艾玛或剧场卡时预取），`lib/frames.mjs` 等待解码成功后切换；失败保留当前图并允许重试，快速切换只接受最后一次请求。提示、上一幕／下一幕、最后一幕的「重新翻阅」和四语姿态名称仍来自 `ema-messages`。素材来源及公开使用授权仍未确认，文件校验不代表授权。背景分镜（`components/Storyboard.astro`）在右侧两格画有代码绘制的静物（合上的笔记本，上面放着一支笔，下缘露出粉色书签；托碟上的一杯茶，茶面有几道涟漪，杯口一道浅樱色），纸面上部另有一层自观者左上方斜落、带淡淡窗棂的窗光（`.k-window-light`）。2026-11-27 起这三件用 Codex 的早期草稿画法（站主对 ROADMAP 第 15 问的回答，PR #50）；Journal 页头和文章页的装饰仍用 `lib/still-life.mjs` 里 PR #15 的画法。三者都不随姿态切换，颜色取自主题现有的墨色、纸色与浅樱色变量，手机与竖屏平板的上下排布中不显示。剧场卡以上边缘定位，提示较长时向下延展。2026-12-25 起，首页分镜的 4 块留白格改用四层丝滑矢量氛围背景（多段渐变底色、柔雾径向光晕、跨格流动的贝塞尔光纱与细丝弧线，取代原有圆点网点与斜线排线，保留 10 块同人漫画格、樱枝与分镜框），首屏叠加通透毛玻璃层次（`.k-window-light` 窗光与背光、低遮挡 `oklab` `.k-veil`、多层发光 `text-shadow` 标题与别名、晶透磨砂 `~/sakura.sh` 终端与相呼应的 `.k-theatre` / `.k-cue` 磨砂玻璃，均附 `@supports` 回退），并在 `SEASONAL_SNOW_ENABLED && EMA_SNOW_REPLACES_PETALS` 为真时以全站落雪暂代 `.ema-sakura` 飘落花瓣。

「樱色便笺」暂时下架。`HomePage.astro` 中的 `sakuraNotesEnabled` 关闭时，四种语言的首页都省略便笺入口、预览、对话框和便笺数据。

功能启用时，「樱色便笺」使用原生 `<dialog>`（`lib/notice.mjs`），访客点击入口后打开，不会自动弹出，也不在浏览器里保存任何状态。关闭方式包括关闭按钮、Esc，以及在遮罩上按下并松开（`closedby="any"`）。不支持该属性的浏览器由 `notice.mjs` 按同样的规则处理。便笺按访客本地日期从共享便笺中选取，缺少译文时显示原文并说明。

喜欢的标签只读取公共资料、收藏与社交链接，较长的分组先显示一部分。「让标签落下一次」只在动效开启时出现。


Ema 的点按范围（2026-11-26，站主要求“和终末地、Blank 一样处理”）：凡是能按的东西都至少有 44px 的可点范围（Games 和 About 页自 PR #31 起已经如此），规则在 `styles/theme.css` 最后的 “Tap targets” 一段，全部限定在 `html[data-theme="ema"]` 下（Blank 和终末地的页面也经 `PageLayout` 加载这份样式表，而且 Blank 的页面也用 `.blank-*` 这些类名），`tests/ema-tap-targets.test.mjs` 守着。能不改外观的地方，在控件外面加一个不画任何东西的 `::before` 或 `::after`：顶栏的站名（窄于 1101px 时只剩 34px 的花形标志，四面都伸出）、语言和设置按钮、三个控制按钮（40px 带 1px 描边，伸出 3px；动效按钮的 `::after` 是提示，用 `::before`。语言按钮和动效按钮是毛玻璃背景，扩展层向两侧伸出时 Chrome 会把它们边缘的几个像素画得差一点（最多 9/255）：语言按钮本来就有 84px 宽，只向上下伸出；动效按钮的扩展层加 `will-change: transform`，画在单独的图层上，按钮本身的画法就不变）、1260px 以上左缘控制台的标签（34px 宽，向右伸进旁边的空白）、首页舞台的便笺按钮（约 100px 宽、带阴影，向两侧伸出时同样会改变边缘几个像素，所以只向上下伸出）、向下箭头、资料卡上的链接、“让标签落下一次”和文章区的“全部文章”、页脚的站名、外链和最后一行，以及 Ema 显示的共用页面上的筛选按钮、文章的分类和标签链接和宽于 760px 时 36px 高的文字链接。标签和页脚最后一行会折行，扩展层放在链接下面（容器 `z-index:0`，伪元素 `z-index:-1`）；页脚加了 `isolation:isolate`，理由同终末地。挨得太近、只能加间距的几处（外观有变化）：340–760px 宽时顶栏五个栏目从约 34px 宽变成至少 44px（中日文两个字的标签；英文本来就更宽，不变），图标和文字居中，间距仍是 2px，菜单仍然居中；主题列表的每一行从 42.8px 加到 44px；页脚最后一行折行时行距从 12px 加到 25px；宽于 760px 时文章目录的标题 44px、条目上下各 12.5px；致谢页紧跟在另一个链接后面的链接上方留 8px。窄于 340px 时，五个 44px 的栏目放不进窗口两边和设置按钮之间、同时保持居中，所以那里的栏目保持原来约 30px 宽。

控制台（`lib/console.mjs`）在 1260px 及更宽的窗口里从左侧边缘的标签打开；更窄时标签收进页脚的「控制台」按钮，面板从窗口底部升起，两种位置都不遮挡页面内容。控制台里有「光标光圈」开关（`lib/cursor-ring.mjs`）。原来只有首页和收藏页有光圈；2026-11-30 站主要求樱色档案所有页面都有，并且不能“滑动几下页面变卡”、光圈不能跟不上、形状不能认错，所以 `EmaLayout` 在每个页面都渲染这个开关，光圈的做法也重写了：

- **外观**：细圈跟随鼠标或触控板指针，系统指针保持不变。靠近不大于 340×76 的小控件（链接、按钮、`summary`、`select`、复选框等）时，从控件外 5px 处环住它：四个角各按控件自己的圆角（百分比按控件的宽高换算，两个圆角加起来超过边长时按浏览器的规则一起缩小），折成两行的链接只环指针下的那一行，自身或祖先带 `rotate`、`scale`、`transform` 的控件环一个同样倾斜、同样缩放的框；控件本身不画底色、边框和阴影、圆角又是 0 的（文字链接）用 8px 的软角。指针离控件的框超过 12px（只在它伸出的点按范围里）时不环。更大的卡片保持自由的圆圈。指针在文字上（指针下元素自己的文字行，上下各多算 9px、左右 8px，所以行间空隙也算）或输入框里时，光圈缩成 10px、半透明，不挡字；离开文字后 170ms 内保持小圈，跨行、跨段落不闪。指针停 2.6 秒后自由圆圈淡出，环住控件时不淡出。松开按键时有一圈涟漪（Web Animations）。指针进入内嵌框架后页面收不到指针事件，光圈淡出，出来时立刻再出现：同站的框架会先报一次指针移到框架上；文章评论区（giscus）来自别的网站，在单独的进程里，指针进去时页面连离开事件也收不到，所以指针在框架 32px 以内、120ms 没有新事件，就当作已经进了框架（2026-11-30，PR #115）。
- **跟随**：自由圆圈画在最新一次指针事件的位置，只做 8ms 的缓动（原来 24ms）。光圈层是 `popover="manual"`，处在顶层：打开的对话框（搜索窗口、看图、便笺）上面也有它，对话框打开时的变换不会让它偏位；之后再打开的对话框会盖在它上面，所以每次有对话框打开时重新显示一次，回到最上层。不支持 popover 的浏览器把它放在 `body` 末尾，对话框打开时不显示。光圈层有自己的 `view-transition-name: ema-ring`，换页、深浅色揭开、收藏筛选的过渡期间仍是活的，不会冻在快照里。站内换页时同一个光圈移到新页面，不必等指针再动：换页动画进行中浏览器会对没动的指针补发指向根元素的悬停事件，这些事件不改变光圈；动画结束后再看指针下是什么。换到别的主题（不再挂载樱色档案运行时）时光圈随之移除。
- **开销**：指针事件处理只记下位置和元素、请求一帧，不读页面的布局和样式。每帧先读后写：最多一次命中测试（平时用指针事件自带的目标元素，只有滚动停下、点按、换页之后才需要 `elementFromPoint`）、一次控件测量（`getClientRects`，控件的圆角和是否画框 200ms 读一次）和缓存的文字行框（同一个元素 300ms 内、页面没滚动时不重测，复用同一个 `Range`）；只写数值变了的样式；没有变化时不再请求帧，指针静止时完全不运行。滚动或滚轮期间不开始新的环绕：仍在指针下的控件（固定在顶栏的链接）继续环住，随页面移走的放开、光圈留在指针上；滚动停下 120ms（或 `scrollend`）后看一次。环住控件后 400ms 内每帧量一次控件，跟上悬停时的上浮和展开的菜单。光圈层 `contain: strict`，它的变化不影响页面布局。
- **开关**：默认开启，访客的选择保存在 localStorage 的 `ema-cursor-ring`；触屏、触控笔、暂停动效或系统减少动态时不显示。测量和检查脚本在工作区 `outputs/ema-cursor-ring/`。

「樱色电台」（`lib/radio.mjs`）通过一个音频播放器按《思い出はずっと》（慢版）、《星をかぞえて》（慢版）、《上海红茶馆》（管弦乐）的顺序循环播放。只有点击播放后才加载选中的 MP3。在樱色档案内换页时保留当前曲目、播放进度和音量。最后一个页面释放播放器 1.5 秒后仍无新页面接手时暂停。曲目文件、顺序和署名记录在[音频清单](../public/themes/ema/audio/ASSETS.json)。

### 搜索、筛选和排序

| DOM 标记 | 用途 |
| --- | --- |
| `data-site-collection` | 集合根节点；用 `data-unit` 和 `data-unit-one` 提供本语言的数量单位 |
| `data-site-filter-form` | 筛选表单，初始 `hidden`，初始化后显示。含搜索框时，把这个属性和 `hidden` 放在包住表单的 `<search>` 元素上，不写 `role="search"`（文字页如此）：没有 JavaScript 时不会留下空的搜索区域，表单的提交事件会冒泡到它 |
| `data-site-entries` | 条目容器 |
| `data-site-entry` | 条目；`data-category` 是分类键（可以有几个，用空格分开：一部动漫属于两个题材），`data-search` 是标题/摘要/标签文本，`data-date` 是时间戳 |
| `data-site-query` | 可选搜索输入，建议 `maxlength="300"` |
| `data-site-sort` | 可选 select，选项值 `newest` / `oldest` |
| `data-site-category="all"` 或分类键 | 分类按钮，使用 `type="button"` 和 `aria-pressed` |
| `data-site-clear` / `data-site-reset` | 可选清空搜索 / 重置所有条件按钮 |
| `data-site-empty` | 可选空结果提示，初始 `hidden` |
| `data-site-count` | 可选结果数量输出，建议 `aria-live="polite"` |
| `data-site-group` | 可选，条目容器里的分组（收藏页按类型分的组）：组里没有符合条件的条目时整组隐藏；组里的 `data-site-group-count` 写入当前显示的条数，属性值是补零的位数 |

要使用筛选时，表单和条目容器是必需的；搜索、排序和提示可以按页面需要省略。没有可选的条件时不输出表单：作品页只有一个项目时省略分类，文章页没有文章时只保留空状态（它保留 `#blank-search` 锚点，顶栏的搜索入口仍然落在这里）。没有表单时公共核心不做任何处理，条目照常显示。含筛选控件的主题应确保 `[hidden]` 元素不会被自己的 CSS 强制显示。窄屏要收起「排序」这类标签时，只在视觉上隐藏（Blank 在 760px 及以下如此），不要用 `display:none`：那样下拉框就没有名字了，读屏只念出当前选项。无 JavaScript 时仍显示全部内容。

URL 参数 `q`、`category`、`sort` 由公共核心读写，保留当前语言、主题路径、无关参数和锚点。一个页面只放一组使用这些 URL 参数的集合，避免相互覆盖。Blank 继续保留原来的 `#blank-search` 输入锚点，其他主题可用自己的输入 id。

2026-11-28 起，离散的分类切换、排序切换与重置操作在支持 View Transitions 的浏览器中以局部 `startViewTransition` 平滑过渡（过渡期间给 `html` 挂 `site-filtering`、给各条目写 `viewTransitionName` 与 `viewTransitionClass: "site-collection-item"`，在 `finished.finally` 与清理函数中移除）。搜索输入、历史恢复、`popstate`、收藏切架（`data-shelf-swap`）、暂停动效、系统减少动态以及保留自有 WAAPI 扫入动效的终末地主题均跳过此过渡。

### 全站搜索的入口（2026-11-29）

全站搜索窗口（`CommandPalette.astro` + `features/command-palette.mjs`）由带 `data-site-cmdk-open` 的元素打开，也可以按 `⌘K` / `Ctrl+K` 或 `/`。站主 2026-11-29 定下：Blank、终末地、明日方舟的顶栏各有一个搜索按钮，桌面和手机都一样，按下就弹出搜索窗口；顶栏不写快捷键（悬停提示也不写），页脚的「站内搜索 ⌘K」保留。樱色档案暂时不改（仍是页脚和控制台里的入口）。页面存在 `[data-motion-toggle]` 或 `.site-snow` 时，命令面板同时提供暂停／恢复动效动作（无顶栏按钮时派发 `site:motion-toggle`）。

- Blank：顶栏右侧按钮组最前面，和语言、深浅色、主题按钮同样的 40px 描边方块（760px 及以下 44px），读屏名称和悬停提示都是 `cmdk.trigger`（站内搜索、站內搜尋、サイト内検索、Search）。它是带 `hidden` 的 `<button>`，脚本挂上搜索窗口后才显示，和页脚的入口一样。
- 终末地、明日方舟：沿用原来顶栏的放大镜（`<a href="…/blog/#blank-search">`，没有脚本时去文字页），外观和位置不变，只把名称和悬停提示从「搜索文章 (⌘K)」改成 `cmdk.trigger`。

### 文章阅读

在正文上设置 `data-site-prose`，在进度条的可缩放子元素上设置 `data-site-progress`，固定页头设置 `data-site-header`。进度元素由主题设置 `transform-origin: left` 及样式。目录容器使用 `data-site-toc`，内部为指向真实标题 id 的锚点链接；可选的 `[data-site-reading-pct]` 由 `reading.mjs` 同步写入阅读百分比（无 JavaScript 时由 `html:not([data-site-js="true"])` 隐藏）。公共核心设置进度条 `scaleX()`，并给当前章节链接设置 `aria-current="location"`；四套主题在支持 CSS Anchor Positioning 时通过 `anchor-name: --site-toc-active` 与 `nav::before` 的 `border-inline-start` 绘制平滑滑动高亮条，不支持时回退到静态左边框。

2026-11-28 起新增三项共享阅读能力：
- **构建期字数与阅读时间**（`src/core/content/reading-time.mjs`）：统计中日文字符与拉丁词数，在文章头部、文末信息卡与 `PostRow` 列表中按四种语言展示。
- **正文复制与图片灯箱**（`src/core/features/prose.mjs`）：由 `mountSiteFeatures` 挂载，为代码块添加 Invoker Commands 复制按钮、为 `h2[id]` / `h3[id]` 添加 `#` 锚点复制链接（按钮外部 `role="status"` 气泡与 44×44px 触控区），并为正文与作品截图提供原生 `<dialog closedby="any">` 图片灯箱；四套主题在各自样式表中提供主题色适配。
- **文末双栏信息卡**（`.site-colophon`）：位于 `<footer class="blank-article-end">` 内，左栏列出作者、日期与篇幅，右栏给出与 `CONTENT_LICENSE.md` 一致的版权说明与致谢页链接，在四套主题中各自适配风格。

### 文章链接预览

在博客 Markdown 正文里把 Steam 游戏、YouTube 视频、哔哩哔哩视频或公开 X 帖子的链接独立放成一段，前后留空行。例如：

```markdown
https://store.steampowered.com/app/620/Portal_2/

https://www.youtube.com/watch?v=M7lc1UVf-VE

https://www.bilibili.com/video/BV18J411t7tA/

https://x.com/Interior/status/507185938620219395
```

Steam 卡片显示平台提供的价格及折扣。YouTube 支持常用的分享链接及起播时间，读者可在文章里播放。哔哩哔哩只认 `bilibili.com/video/BV…` 形式的链接（`b23.tv` 短链和 av 号不展开），保留分 P（`p`）和起播秒数（`t`），其余参数（如 `vd_source`）不带进播放器；播放器不自动播放（`autoplay=0`），界面只有中文。X 也接受 `twitter.com` 的帖子链接。预览下方保留原页面链接。想用普通链接时，写成 `[链接文字](URL)`。

### 文章评论（2026-11-29）

站主选了 Giscus：评论存在本仓库的 GitHub Discussions 里，读者用 GitHub 账号登录后留言和点表情，不登录也能看。只有文章页有评论区。

- **一篇文章一个讨论**：四套主题、四种语言的同一篇文章共用一个讨论，按文章的 key（各语言译文共用的那个，见 `select-posts.mjs`）归档，giscus 的 term 是 `blog/<key>`，`strict` 模式按 term 的哈希精确匹配。讨论的标题就是这个 term。配置在 `src/core/data/comments.ts`；`repoId` 和 `categoryId` 是站主 2026-11-29 在 GitHub 上开了 Discussions、给仓库装了 giscus 之后 giscus 报出的 id（PR #108 填入），把 `categoryId` 清空，评论区就整段不渲染。讨论在一篇文章收到第一条评论或第一个表情时由 giscus 建立。分类用 giscus 推荐的 Announcements：只有站主和 giscus 能开新讨论，读者只能在文章下面回复。仓库根目录的 `giscus.json` 只允许本站（和本机调试地址）加载这些讨论。
- **组件**：`src/core/components/ArticleComments.astro`，四套主题的 `ArticlePage.astro` 在文末 `</footer>` 之后、`</article>` 之前渲染它，各自传一个类名（`blank-comments`、`ema-art-comments`、`ef-comments`、`ak-comments`）改标题样式。基础样式在共用底层 `src/core/styles/base.css`（`.site-comments`），标题沿用各主题 END 标记的样式。没有 JavaScript 时显示一句说明和「到 GitHub 上查看」的链接。
- **加载**：`src/core/features/comments.mjs` 代替 giscus 自己的 client.js，用同样的地址和参数建 iframe（登录回跳带回的 `giscus` 参数存进 giscus 自己的 localStorage 键，并从地址栏去掉，保留路由的 history state）。评论区进入视口下方 900 px 以内才建 iframe，所以没读到文末的读者不会请求 giscus；地址带 `#site-comments`（登录回来）时立刻加载。giscus 报告高度之前 iframe 只有 1 px 高、透明，下面显示「正在载入评论…」；报告高度后淡入（暂停和减少动态时不淡入）。评论区进入视野 12 秒后还没画出来，或者 giscus 报错，就显示一句说明和 GitHub 链接。还没人评论的文章 giscus 会报「Discussion not found」，这不算错误。
- **配色**：`src/core/content/giscus-themes.mjs` 按四套主题 × 深浅色生成 8 份 giscus 主题，由 `src/pages/giscus/[name].css.ts` 输出到 `/giscus/<主题>-<light|dark>.css`。giscus 在它自己的域名里跨域加载，所以地址固定用 `https://neroarataki.com/…`，后面带内容哈希 `?v=` 防止旧缓存。主题只设 giscus 的颜色变量和几处形状（圆角、Ema 的胶囊按钮、终末地主按钮的切角、明日方舟评论框左边的竖线）；giscus 的工具类挂在 `#__next` 下，形状规则都以 `#__next main` 开头才压得过。iframe 和主题都写明 `color-scheme`，两边一致时 iframe 背景透明，评论框直接落在文章底色上。点深浅色按钮时用 giscus 的 `setConfig` 消息换主题，不重新加载。评论框里的字体是 giscus 的系统字体：本站字体只截了站内用到的字，评论里什么字都可能出现。
- **修改和删除评论**（2026-11-30）：giscus 的框架里没有修改、删除评论的菜单（giscus/giscus#36 自 2021 年起未做），本站也改不了别站的框架。所以加载时带 `emitMetadata=1`，giscus 会把讨论的信息发给页面；讨论里有评论（`totalCommentCount + totalReplyCount > 0`）时，评论框下方显示一句和标题下说明同样式的话（`.site-comments-note.site-comments-manage`）：「要修改或删除自己的评论，请到 GitHub 上的讨论页，点评论右上角的「…」。」，链接指向这篇文章的讨论（`discussionPage()` 只接受 `https://github.com/<本仓库>/discussions/<编号>`）。只有表情、还没有评论时不显示；评论删光后再次隐藏。站主删别人的评论也在 GitHub 的讨论页上做（「…」→ Delete 或 Hide）。
- `tests/comments.test.mjs` 守着这些约定，包括 8 份主题里正文、次要文字、链接、按钮和已点表情的对比度都达到 AA。

### 交互反馈（2026-11-29）

站主要求“把其他交互给优化一下”。先在 Chrome 158 里对四套主题 32 个页面的 1510 个可点元素量了静止、悬停、键盘聚焦和按下四种状态（脚本和结果在工作区 `outputs/interaction-audit/`），补的是量出来缺的几处：

- **按下**：原来四套主题几乎所有链接、按钮和展开项按下时都没有变化（只有少数按钮会缩一下），手机上点了没有回应，因为 `body[data-blank]` 关掉了 iOS 的灰色点按高亮。现在按住时整个控件变淡：Blank 到 62%，樱色档案 74%，终末地和明日方舟 70%（`--site-press`）。规则在共用底层 `src/core/styles/base.css` 末尾，四套主题共用；用 `filter: opacity()`，和控件自己的透明度相乘，本来就淡的控件（例如标题旁的 `#`）按下后仍比别的淡。明日方舟和终末地首页的正文（`main` 里有 `.ak-hero` / `.ef-hero`）不受影响，顶栏和页脚照常。没有位移，所以暂停动效和系统减少动态时照样有。iOS 只在页面监听了 `touchstart` 时才应用 `:active`，预取脚本已经在 `document` 上监听，所以不用另加。
- **文章目录**：点目录现在平滑滚到那一节，四套主题一样（原来只有 Blank 是平滑的，其余三套直接跳）。做法和「回到顶部」相同（`GLIDE_LINKS`），暂停动效和减少动态时仍然直接跳。Blank、终末地、明日方舟的目录链接在指针下预先显出当前小节那条竖线的淡色版本（樱色档案原来就有）。
- **筛选和可放大的图**：Blank 没选中的分类在指针下变墨色并显出 1px 下划线（选中的是 2px）；终末地没选中的筛选显出左边 8px 宽的一条强调色，是选中时灌满的那块的开头；樱色档案没选中的筛选变樱粉。樱色档案和终末地作品页里能点开放大的图，在指针下出现一圈细框（樱粉 / 墨色）。
- **明日方舟文字页打字时整列重播**：共用的筛选脚本每次输入都把所有文章行重新插入一遍，明日方舟给文章行写了进场动画，重新插入就会重播，所以每打一个字整列闪一下。现在只有顺序变了（换排序）才移动文章行。
- **点按范围**：Blank 和樱色档案页脚的「RSS」只有 22–24px 宽，点按范围向两边各扩 11px 到 44px，看起来不变。
- `tests/interaction-polish.test.mjs` 和 `tests/features.test.mjs` 的最后一项守着这些约定。

### GitHub 热力图的提示框（2026-12-20）

`src/core/features/heatmap.mjs` 挂在 `GitHubHeatmap.astro` 的 `[data-site-heatmap]` 上。构建时每格仍输出 `<title>`，没有 JavaScript 时就是浏览器自带的提示；脚本运行后把文字移到 `data-tip` 并删掉 `<title>`，两种提示不会同时出现。

- **行为**：指针移到格子上立即显示，格子之间的空隙各归一半，移动时不闪；触屏轻点显示，左右拖动仍是滚动图表，点别处关闭；键盘聚焦图表时先显示最近一天，方向键按天、按周移动，Home 和 End 到头尾，这些移动写进 `role="status"` 给读屏；Esc 关闭。
- **位置**：提示框放在滚动容器外面，免得被裁掉；左右不超出图框，离窗口顶部太近时（和 Discord 提示框同一条线）改到格子下方（`data-flip`）。
- **外观**：基础样式在 `base.css`，主题只改 `.site-heatmap-tip` 的 `--heat-tip-bg`、`--heat-tip-fg` 和少量细节。
- `tests/github-heatmap.test.mjs` 守着这些约定。

### Discord 复制按钮（2026-11-29）

站主要求在四套主题的首页和关于页加 Discord 按钮，但不用链接：Discord 的好友邀请链接 7 天就过期，所以按钮复制用户名（`jiuzhea`）。`socialLinks` 里 Discord 一项写 `copy`，没有 `href`；`SocialLinks.astro` 遇到这种项输出一个 `<button>`，后面跟一个提示框，凡是用到 `SocialLinks` 的地方都有它：四套主题的页脚联系方式（所以每一页的页脚都有，首页也在页脚里）、四个关于页的图标行、樱色档案首页的资料卡。樱色档案首页落下的标签只取有链接的平台，所以没有多出「Discord」。

- **行为**（`src/core/features/handle.mjs`，挂在 `[data-site-handle]` 上）：指针移到按钮上，或用键盘把焦点移到按钮上（`:focus-visible`），提示框在按钮上方打开，写着用户名和「点击复制」；指针可以移到提示框上而不关掉它，按 Esc 关掉（WCAG 1.4.13）。点一下或在手机上轻点一下就复制：图标换成对勾，「已复制」替换「点击复制」，2 秒后复原。触屏没有悬停，轻点时直接复制并打开提示框。浏览器拒绝写入剪贴板时，先用 `execCommand("copy")` 再试一次，仍然不行就显示「没能复制，请手动选中复制」，并选中提示框里的用户名。提示框离窗口左右边缘不到 8px 时横向挪进来（`--site-handle-shift`），离窗口顶部太近（会钻到固定顶栏下面）时改在按钮下方打开（`data-flip`）。
- **读屏**：按钮的名称以它显示的字开头，并带上用户名（「Discord：复制用户名 jiuzhea」，四种语言在 `social.discord`）；提示框里的用户名和提示对读屏隐藏，免得念两遍。提示框里的状态行是 `role="status"`，复制后念「已复制」，和眼睛看到的是同一行字；连续复制两次时第二次的消息末尾加一个不换行空格，VoiceOver 才会再念。
- **没有 JavaScript 时**：悬停或聚焦仍会显示用户名，但不显示「点击复制」。
- **钩子**：外层 `.site-handle` 上的 `data-ready`（脚本在运行）、`data-open`（提示框打开）、`data-state="copied" | "failed"`（反馈期间）、`data-flip`，以及冒泡的 `site:handle` 事件（`detail.type` 为 `open`、`copied`、`failed`、`close`）。主题只按这些属性画提示框和动效。基础的显示和隐藏写在 `SocialLinks.astro` 里，全部用 `:where()`，特异性为零，主题的规则总能覆盖。**类名不要用 `site-copy-*`**：代码块和友链卡片的复制按钮已经在用，而且四套主题都给它们写了样式。
- **各主题**：Blank 是一块黑底白字的小标签，上浮 4px 出现，用一根细线连到按钮；复制后名字下面画出一条线。页脚是黑底，标签保持黑底并加一圈白色细线，因为它可能伸出页脚、落在白色页面上。樱色档案是一个圆角气泡，带小尖角，从按钮弹出来；复制后气泡轻轻一弹，五朵小樱花从气泡上飘起。终末地是一块和按钮左边对齐的切角牌子，左边一条黄色，标着 `// DISCORD`，从左往右划入、往右划出；复制后黄色从左往右灌满整块牌子，和页脚链接的效果一样（页脚是深色的，牌子用浅色，和页脚的标签一致）。明日方舟是一块左边对齐、深浅色模式下都是深色的终端面板，有信号色的转角括号，标着 `DISCORD // ID`，跟着一条信号色的扫描线从上往下显示出来，运行时脚本让用户名像页脚的链接文字一样解码出来；复制后扫描线再扫一遍。关于页的图标在复制后保持填满的状态（樱粉、黄、信号蓝、黑）。终末地和明日方舟页脚里的这个按钮像旁边的链接一样灌色或画线，明日方舟的文字也解码，但没有链接那个飞出去再回来的箭头：它只复制，不跳到别处。
- **暂停动效和减少动态**：提示框只淡入淡出，没有弹出、划入、扫描、樱花和解码。
- `tests/discord-copy.test.mjs` 守着这些约定。

### 回到顶部

Ema、终末地和明日方舟页脚的「回到顶部」链接带 `data-site-top`（2026-11-27，站主要求给这些按钮加上滚动的动效）。它仍是指向本页 `<main>` 的普通链接：落点、地址栏里的 `#…-main`、后退回到页脚、焦点移到 `<main>` 都和以前一样，没有 JavaScript 时照常跳转。公共核心的 `src/core/features/back-to-top.mjs` 在捕获阶段监听点击，赶在 Astro 路由处理之前：点击时给根元素写上行内的 `scroll-behavior: smooth`，等这次滚动结束（`scrollend`）再撤掉，原来有行内值就还原；没有收到 `scrollend` 时（本来就在顶部，或者浏览器不支持这个事件），3 秒后撤掉。所以只有这一次跳转是平滑滚动，主题里其他的滚动照旧，例如跳到正文的链接、Ema 首页的场景切换。不能在下一帧就撤掉（PR #51 最初这样做）：页面还在加载图片时，Chrome 和 WebKit 都会把锚点跳转推迟到下一次排版，那时已经撤掉，就变成直接跳。线上的 Ema 页面经常碰到这种情况；在本机把图片放慢 2.5 秒，Ema 在 Chrome 和 WebKit 里都会直接跳，终末地和明日方舟在 Chrome 里也会。PR #52 改成等滚动结束。滚动的快慢由浏览器决定，和 Blank 相同。系统减少动态或者按了站内的暂停按钮时不处理，照旧瞬间跳到顶部；带修饰键或用中键的点击也不处理。Blank 不加这个属性：它的根元素本来就是 `scroll-behavior: smooth`（暂停和减少动态时为 `auto`），效果一样。地址里带着筛选条件时（例如收藏页选了一个类型），路由把页内的 `#` 链接当作换页，重新换上整个页面（路线图第 4.1 节第 1 项），这时四套主题的「回到顶部」都和以前一样直接跳到顶部，不滚动。在 Playwright 驱动的 Chrome 158 和 WebKit 27.2 里，滚动途中转动滚轮停不下它（Blank 的也一样，这是浏览器自己的平滑滚动），从点击到停在顶部，Chrome 里按距离约 0.3 到 1.2 秒，WebKit 里约 0.3 秒；真机和真正的 Safari 上没有试过。`tests/back-to-top.test.mjs` 守着这些约定。

### Blank 和 Ema 的动效（2026-11-27）

站主看过与 soki.moe 的对照后，要求“补动态效果，增加并优化”。只改了 Blank 和 Ema。终末地和明日方舟有自己的动效，没有动。这一节写的所有动效，在站内暂停按钮按下（`html[data-motion-paused="true"]`）或系统开了减少动态时都不播放，开关和链接照常生效。

- **深浅色从按钮处圆形展开**。共用的 `src/core/preferences/color-mode-reveal.mjs` 在捕获阶段接住深浅色按钮的点击，用同文档的视图过渡包住原来的切换（`color-mode.mjs` 照旧负责切换和保存），新配色从点击的位置以圆形铺满窗口。用键盘按下时，从按钮中心展开。Blank 用 480ms、`--blank-ease`，Ema 用 640ms，曲线更柔和。过渡期间根元素带 `site-mode-reveal` 类：只截取根，Astro 的页头和正文分组暂时取消；圆里不播颜色过渡，以免旧颜色闪一下。样式在各主题自己的样式表里，限定在 `html[data-theme="blank"]` 或 `html[data-theme="ema"]`。浏览器不支持视图过渡、动效暂停或减少动态时，点击直接切换。终末地仍用自己的版本。
- **首页首次打开的进场**。只在第一次完整加载首页时播放：BlankLayout 和 EmaLayout 的 `<head>` 里有一段内联脚本，在第一次绘制之前给根元素加上 `data-intro`；动效暂停时（同在 `<head>` 里、先一步运行的偏好脚本已经判断过）或站内跳转途中（根元素带 `data-astro-transition`）不加。约两秒后脚本把它去掉，所以之后暂停再恢复也不会重播。站内跳转回首页时，由换页过渡负责入场。
  - Blank（`styles/motion.css`）：2026-12-25 收紧为上浮 `0.625rem`（10px）并淡入，每项 520ms（延迟 `0 / 55 / 140 / 195 / 245 / 305ms`），同时三格索引顶部墨线经 `bj-rule-draw`（`.bj-index a::before` 的 `scaleX(0→1)`，移动端次格沿用 `--blank-line`）依次划出；全程保持黑白印刷克制，无毛玻璃或模糊。
  - Ema（`styles/stage.css` 末尾）：2026-12-25 升级为光学墨韵对焦进场（`k-intro-fade`、`k-intro-figure`、`k-intro-eyebrow`、`k-intro-title`、二拍樱色醒色的 `k-intro-alias`、`k-intro-rise`，磨砂玻璃元素 `.k-terminal` / `.k-cue` / 触屏与竖排 `.k-theatre` 采用无模糊且以 `transform` 合成的 `k-intro-glass` 以保留自身 `translate` 并避免桌面悬停隐藏的 `.k-theatre` 闪现，随后 `k-intro-glint` 在 `~/sakura.sh` 玻璃面单次掠光）；所有关键帧长度用 `rem` 或无单位数值，避免 `fluid-px` 注入 `var(--site-px)`（`tests/hero-entrance-translucency.test.mjs` 守约）。
- **Blank 的滚动浮现**（`lib/reveal.mjs`）：首屏以下的栏目标题、文章行、项目、游戏行、关于页各块和文章结尾，第一次滚进视口时上浮 18px 并淡入，520ms，同一批之间相隔 60ms，最多相隔 240ms。打开页面时已在首屏里的内容不播放；从下方直接跳到页中间时，视口上方的内容也不播放。嵌在另一个目标里的元素跟随外层一起动。内容在 CSS 里始终可见，所以没有 JavaScript 时页面完整。做法和 Ema 内页原有的滚动浮现（`presentation.mjs`）相同。
- **Blank 标题下划线的划出**：文章行、首页大块、索引格、项目名等标题在悬停时下划线从下方升上来并显现（`text-underline-offset` 和 `text-decoration-color` 的过渡），代替原来一下子出现；多行标题也逐行带线。按钮和图标按钮的底色、字色变化有 180ms 的过渡。
- **Ema 首页目录卡**：鼠标悬停时卡片上浮 4px，彩色投影加深、边框带粉色，和收藏页的游戏柜一致。
- **Ema 的“向下浏览”箭头**：三个箭头原本依次一亮一灭地硬闪，现在是柔和的明暗起伏，依次过去，像一道向下的波。
- **表面层级、按压反馈与可打断菜单（2026-11-28）**：Ema 将界面圆角与阴影收拢为 `--ema-r-sm`（8px）、`--ema-r-md`（14px）、`--ema-r-pill`（999px）与 `--ema-shadow-flat` / `--ema-shadow-lift` / `--ema-shadow-panel`，关于页区分可点击卡片（游戏/动漫悬停轻抬）与静态参考卡片（技术栈/角色/现在保持平贴；2026-11-28 关于页重做后见「Ema 关于页」）；Blank 与 Ema 按钮增加短暂 `:active` 轻压回弹；两套主题的顶栏语言/主题菜单使用触发源锚定（`transform-origin: top right`）的 `::details-content` + `@starting-style` 与独立的 `transition-behavior: allow-discrete` 过渡。

`tests/blank-ema-motion.test.mjs` 与 `tests/polish-reading-ab.test.mjs` 守着这些约定：样式不越出所属主题，进场只在动效开启时播放，进场标记只在首次完整加载时设置，深浅色切换在暂停、减少动态或不支持视图过渡时立即生效且只切换一次。

## Ema 关于页（2026-11-28）

站主要求樱色档案的关于页“展现出自己的风格，然后再保留原主题的特色”，不再照参考站做；看过第一版方向稿后，又指定“个人卡片在左侧，右边再放个漫画或者插图”，只用于樱色档案。`pages/AboutPage.astro` 不再用 Blank 的 `PageHead`：

- 首屏：左边是斜贴着胶带的个人卡片（`profile.ts` 的头像、名字和 Nero、简介，`ema.about.letterTitle` / `letterBody`，社交链接和友情链接，四条现状），名字是页面唯一的 `h1`；右边原为 `components/AboutManga.astro` 用代码画的一页漫画，2026-11-29 按站主要求替换为无框柔边艾玛立绘（`public/themes/ema/assets/about-portrait.webp`，来源 Pixiv `152171335` 非 AI 同人插画，去白底并对其底边与左右裁切边做柔雾羽化），整个 `figure` 对读屏隐藏。900px 以下卡片在上、立绘居中放在下面。
- 目录：五个活页夹标签（编号、栏目名、真实数量），点了跳到对应一章；640px 以下变成一行一章、带点状引线的目录。
- 五章：角色拍立得墙（先显示 12 个，其余由共用的 `data-site-disclosure` 展开）、动画海报（整张是链接）、游戏票根（整张是链接，图片来自 `games.ts`）、技术工具盘和近况便签并排。“更多游戏”仍链到收藏的游戏分类。
- 颜色：这一页只用一族樱粉色调（`.sk-blush`、`.sk-rose`、`.sk-petal`、`.sk-cream`，写在 `styles/about.css`），不用首页标签的蓝、绿、黄、紫；色调字对底色至少 6:1，大号装饰编号至少 3:1。
- 所有控件按设计就有至少 44px 高，不再需要不画任何东西的扩展层（`tests/ema-targets.test.mjs`）。`tests/about-pages.test.mjs` 守着色调和右侧立绘插图这两条。

## Ema 剩余内页（2026-11-29）

站主选定重做樱色档案剩余内页，将文字列表页与文章正文页从 Blank 薄壳改为独立樱粉纸面版式，并收口友链页头，对齐明日方舟和终末地（PR #90）的内页完成度：

- 文字列表页（`pages/BlogIndexPage.astro`、`styles/journal.css`）：沿用 `ArchiveHeading` 与冻结的笔记本线稿 `PagePlate`（`slot="art"`），下方放奶油纸 `<search><form>` 筛选卡（保留全部 `data-site-*` 挂钩、防 CLS 占位规则、`autocorrect="off"` 与 44px 触控高度）、樱花分隔条、胶带点阵最新置顶页（`NO. 04` 等按旧到新编号）及樱粉索引条；色阶复用 `styles/shelf.css` 的 `.sk-*` 樱粉族。
- 文章正文页（`pages/ArticlePage.astro`、`styles/article-page.css`）：保留冻结的 `ArticleArt`（`part="header"` 书签飘带与桌面网点角饰、`part="end"` 落瓣分隔），顶部留出顶栏安全间距（`.ema-content:has(> .ema-article)`）并配返回胶囊与编号；阅读区左侧为粘性樱粉目录卡（含 `[data-site-reading-pct]` 与 CSS Anchor Positioning 高亮条及 `@supports not` 回退），右侧正文限宽 `78ch`、恢复彩色插图（覆盖 Blank 灰度规则）并收细引用块、章节左侧标线、`ProjectJournalLinks` 与文末版权卡，完整保留 `data-site-prose`、`data-site-toc`、`data-site-progress` 等共用阅读挂钩。
- 友链页（`pages/FriendsPage.astro`）：保留 PR #95 的全樱粉配色与 PR #81 的交换友链对齐面板，将页头从 Blank `PageHead` 统一改为 `ArchiveHeading`。
- 样式导入顺序：`styles/journal.css` 与 `styles/article-page.css` 必须在 `EmaLayout.astro` 中紧随 `styles/works.css` 导入，不能直接由页面文件导入，否则 Rollup 会将樱色档案样式块排到共用 Blank 基础样式之前，导致未动页面样式被覆盖。`presentation.mjs` 同步登记新内页的滚动浮现目标；`tests/ema-inner-pages.test.mjs` 守着路由、共用挂钩、作用范围、布局导入顺序与“不写死文案”。

## 收藏（2026-11-28）

站主的要求是“参照 soki 的网站的结构，把游戏栏目改为收藏，加入左侧的分类栏：漫画、动漫、电影/电视剧、游戏”，“四个主题都要”，并让关于页的“更多游戏”链到收藏的游戏分类。“电影/电视剧”按站主说的“五个区分”理解为两类，所以一共五类，顺序照站主写的：漫画、动漫、电影、电视剧、游戏。

- 地址：总览 `/collection/`，五个分类 `/collection/manga/`、`anime/`、`movies/`、`tv/`、`games/`，四套主题、四种语言都有（`static-paths.ts`）。每个分类是单独的页面，所以侧栏是普通链接，没有 JavaScript 也能用，也能直接链到某一类（关于页的“更多游戏”、各首页的游戏入口都链到 `/collection/games/`）。原来的 `/games/` 保留为跳转页（`core/components/MovedPage.astro`，`routing.mjs` 的 `movedPaths`）：带着查询和锚点跳到同一主题、同一语言的 `/collection/games/`（`?category=story` 仍是同一个类型筛选，`#game-tsushima` 仍落在那款游戏上），没有 JavaScript 时由 `meta refresh` 跳转；`noindex`，规范地址指向新页，不进站点地图。
- 数据：`getSiteContent(locale).collection`（`core/content/select-collection.mjs`）。游戏来自 `games.ts`，按类型分组，顺序和类型筛选相同；动漫来自站主确认公开的已看清单 `anime-list.ts`，关于页只取其中标为精选的作品。收藏卡片显示首播或上映年份，系列代表图的年份标为“封面作品”；同一作品可以用多个题材筛选；电影来自 `core/data/movies.ts`，收录站主同意公开并已核对片名、海报和上映年份的单片；漫画、电视剧写在 `core/data/collection.ts`，文件开头写了怎样添加（名称、题材、链接、封面），题材沿用动漫的九个，四种语言已有名称；`checkWorks` 在 `npm test` 和构建时检查。封面放 `public/collection/`，来源记录写进同目录的 `ASSETS.json`，不用生成式 AI 图片。每个条目的形状相同：编号、本语言名称（缺译名时显示简体中文并标 `lang`）、原名、题材键、封面（宽或竖）、链接（Steam 或官网）、是否最爱。
- 结构：页头照各主题原样（Blank 是 `PageHead` 的 “Collection.”，Ema 是中文标题加拉丁副标题；终末地和明日方舟 2026-11-28 起用自己的页头，见两节的「内页」），下面是侧栏加分类内容。侧栏列出“全部”和五个分类及数量，当前项 `aria-current="page"`；桌面上随页面滚动保持在顶栏下方，900px 及以下变成分类内容上方的格子（Ema 窄于 560px 时两列）。分类页：编号和名称、数量和类型数，类型筛选和搜索（共用的 `data-site-*`），按类型分组，组标题带当前条数；空的分类显示“这一格还空着。之后再补上。”。总览：有内容的分类各显示一行预览（游戏以关于页的最爱打头）和“查看全部 N 款游戏”，空的分类合成一句话列在最后。
- 组件：Blank、终末地、明日方舟的收藏页用同一套标记和共用卡片 `src/core/components/WorkCard.astro`（Blank 的页面是 `themes/blank/pages/CollectionPage.astro`，终末地和明日方舟 2026-11-28 起各有自己的 `pages/CollectionPage.astro`；卡片是 `<article>`，标题链接的 `::after` 盖住整张卡，链接名称以看得见的标题开头，再说明打开哪个网站、在新窗口打开）；各主题在自己的样式表里改外观。Ema 用自己的 `themes/ema/pages/CollectionPage.astro` 和 `styles/collection.css`（由 `games.css` 改名而来）：游戏仍是站主 2026-11-27 选定的游戏柜（手机上是紧凑的横排），其余分类是同一家族的竖版海报卡。
- 各主题的样子：Blank 是带编号、细线分隔的目录，当前项左侧一条墨线，卡片只有图、编号和衬线标题，悬停时标题下划线划出；Ema 是樱色档案的分类卡片，每类一个色块图标和计数胶囊，当前项是一块粉色底和一朵别在角上的樱花；终末地是“//”标注的编号目录，每类配宽体英文词，当前项是切角的黄色色块，卡片是切角面板，悬停时露出斜线纹影子、链接标签被黄色擦满；明日方舟是档案索引，每类英文词在上、本语言名称在下（英文页只显示一次），当前项是信号色竖线加浅底，图片平时降低饱和度、指向时恢复，分类标题后面有一个大号的英文水印。
- 动效（`core/navigation/shelf-swap.mjs`）：在总览和各分类之间换页时，页头和侧栏不动，只有分类内容换掉；当前项的标记从刚离开的那一类滑到新的一类（时长和曲线由各主题在标记上的 `--shelf-marker-duration`、`--shelf-marker-ease` 决定：Blank 420ms，Ema 560ms 带一点回弹，终末地 320ms 机械曲线，明日方舟 360ms）。新内容的进场按各主题：Blank 从下方（往回走时从上方）淡入上浮；Ema 像一页纸放到桌上那样轻轻落定，新标记角上的樱花弹出；终末地沿一条竖边切入，旧内容同时沿同一条边被切走，往后走从左、往回走从右；明日方舟由上往下扫描出来，扫描线是一条信号色的光（运行时用脚本播放，因为它的测试要求定时动效都由脚本控制）。读者已经滚进旧分类时，新分类从侧栏同样的高度开始，旧内容不再显示，免得它整块滑过窗口。换页期间 `html` 带 `data-shelf-swap="next|prev"`（和 `data-shelf-jump`），这时页头、侧栏和分类内容才各有自己的 view-transition 名字（`SiteNavigation.astro`），其他换页和深浅色切换都不受影响。暂停动效、系统减少动态或浏览器不支持 View Transitions 时直接换页。终末地另外沿用它的列表动效：打开页面时前 8 张卡片依次出现，筛选后窗口内的卡片逐张点亮，侧栏的数字在指向时跳动后停在真实数值。
- 首页和关于页：顶栏第四项改为“收藏”（`nav.collection`：收藏、收藏、コレクション、Collection），Ema 的提示词是 collection，明日方舟的英文词是 Collection（右侧计数栏里这个较长的词用较小的字距，保持一行）。Ema 首页目录的第三张卡改为“收藏 / Collection”，大数字是收藏总数。关于页“喜欢的游戏”下面是“更多游戏”（`about.gamesMore`），四套主题都链到 `/collection/games/`；Ema 原来的“全部 23 款游戏”换成这个链接。
- 译名：繁体中文的“动漫”用“動畫”（“動漫”也包括单独成类的漫画），电视剧用“影集”；日文用マンガ、アニメ、映画、ドラマ、ゲーム；英文的计数单位分单复数。
- `tests/collection.test.mjs` 守着这些约定；`npm run showcase:check` 检查每种语言、每套主题的 12 个栏目页（含总览和五个分类）和 16 个跳转页。

## 友链（2026-11-28）

站主的要求是讨论友链怎么设计和排版，看过方案后回复“Go with your recommendations.”。方案的要点：单独一页，数据只存一份，四套主题各自换皮；站主还没有给朋友站点，所以不编造，朋友一组先是空的；现在只有一篇文章，申请暂不开放，条件先写清楚；入口放页脚和关于页，不进主导航（明日方舟的顶栏已定稿），⌘K 面板也能搜到。站主在另一次讨论里还勾选了“四套主题页脚导航同步补齐收藏和友链”，所以终末地和明日方舟页脚的栏目列表也加上了收藏。

- 地址：`/friends/`，四套主题、四种语言都有（`static-paths.ts` 的 `sectionPages`），根主题的简体中文页是 `src/pages/friends.astro`。页头编号 06，拉丁大标题 “Friends.”，计数是列出的朋友站点数。
- 从上到下：朋友（每条是头像、站名、对方原话的一句介绍、小字网址，整条是一个链接，新窗口打开，`rel="noopener"`，让对方能看到来访来源）→ 特别链接（本站借用过、致谢页里已经列出的项目：Yuimi-chaya、Astro、Tabler Icons；没有头像和编号，说明是本站自己的话，四种语言都有）→ 暂时失联（只在有站点时出现，折叠在 `<details>` 里）→ 交换友链（是否开放、本站信息和复制按钮、申请条件、收录说明）。没有朋友时，朋友一组显示一行空状态，链到交换友链。
- 对方的话不翻译：站名和介绍原样显示，带 `lang`；和页面语言不同时，网址后面注明“原文 · 日本語”这样的语种（`localeNames`，其他语言用 `Intl.DisplayNames`）。
- 头像（`src/core/components/FriendAvatar.astro`）：本站保存的副本放在 `public/friends/`，记入 `public/friends/ASSETS.json` 和 `THIRD_PARTY_ASSETS.md`，不引用对方的图片地址。图片下面垫着站名第一个字（`initialOf`，按字素取，拉丁字母大写）；没有头像时只显示这个字，图片加载失败时 `alt=""` 的图片本身不画东西，`src/core/features/friends.mjs` 再把它隐藏。
- 本站信息：名称 `site.name`，地址是站点根地址，头像是 B. 网站图标 `/apple-touch-icon.png`（站主头像的使用许可还没确认，所以不拿它给别的网站用），简介是 `site.description`。复制按钮（`data-site-friends-copy`）把这四项按 `name:`、`link:`、`avatar:`、`descr:` 四行放进剪贴板（`siteCardText`），按钮旁的 `role="status"` 气泡说“已复制”；没有 JavaScript 时按钮不出现，四项照样可以选中复制。
- 失联检查：`.github/workflows/friends-check.yml` 每天 02:23（UTC）跑一次 `scripts/check-friends.mjs`，打开每个没有手动设定 `status` 的朋友站点。服务器有回应就算能打开，包括拒绝自动访问的 401、403、405、429 和 Cloudflare 的人机验证；404、410、5xx、超时和连不上算失败，失败会隔几秒再试一次。结果写进 `src/core/data/friends-status.json`：只记失败的站点、连续失败次数和第一次失败的日期，次数到 `lostAfterFailures`（7）为止，成功一次就清掉。连续 7 次失败的站点移到“暂时失联”，恢复后移回，从不删除。记录有变化时工作流把这个文件提交到 `main`；有站点移进或移出“暂时失联”时，再用 `gh workflow run deploy.yml` 重新部署（用 `GITHUB_TOKEN` 推送不会自己触发部署）。检查从海外的 GitHub 服务器发出，国内站点可能误报，所以 `friends.ts` 里的 `status` 可以手动覆盖：`"active"` 不管检查结果都列在朋友里，`"lost"` 直接放进暂时失联。
- 各主题的样子：Blank 是编号列表加细线，小圆头像跟在编号旁，不做卡片墙；交换友链里本站信息是一个细墨线框。终末地和明日方舟原来用 Blank 的同一个页面，2026-11-28 起（PR #90）各有自己的友链页（见两节的「内页」），当时的细节：编号用它们日志行的标签（终末地是切角标签，明日方舟是描边编号框），头像是方的，下面垫斜线纹，指向一行时整行右移、左边出现竖条，和它们的文字列表一样。Ema 用自己的 `themes/ema/pages/FriendsPage.astro` 和 `styles/friends.css`（2026-11-29 起页头统一为 `ArchiveHeading`，配色统一为全樱粉一系）：朋友是一张张交换来的名片（米色纸、按色调贴一条和纸胶带、白边圆头像），桌面三列、1100px 以下两列、760px 以下一列，圆角和阴影用 `--ema-r-*`、`--ema-shadow-*` 三档，指向时轻轻抬起；特别链接是没有阴影、左边一条色带的纸条；交换友链里本站信息（小标题、本站名片、字段、复制按钮）和申请条件是左右两块同样的面板，栏宽 1.2 : 1，小标题在面板里同一行，两块等高，复制按钮贴左面板底边（站主指出两栏没对齐后改的，PR #81），900px 以下上下排。
- 入口：四套主题页脚都有“友情链接”（`footer.friends`：友情链接、友站連結、相互リンク、Friend links）。Blank 和 Ema 放在页脚底行“致谢与许可”前面；终末地和明日方舟放在页脚的栏目列表里，同时加上“收藏书架”（`footer.collection`），列表变成文字归档、作品记录、收藏书架、关于这里、友情链接。关于页：四套主题都在社交链接旁边（终末地、明日方舟 2026-11-28 起有自己的关于页，Ema 在个人卡片里）。⌘K 的索引里有友链页，排在致谢后面，所以不输入时面板显示的六个栏目不变；以后有朋友站点时，每个站点按站名、介绍和网址也能搜到。
- 字体：新文案用到的字已补进 `public/fonts/site/` 的 12 个截字文件（原有的字一个不少）。以后朋友的站名和介绍里出现新字时，由同款字体的分片补上。
- `tests/friends.test.mjs` 守着这些约定；`npm run showcase:check` 也检查每种语言、每套主题的友链页。

## 终末地工业风

`src/themes/endfield/` 借鉴《明日方舟：终末地》界面的结构习惯，不使用游戏的任何字体、标志、图标、立绘或截图。变体为 standard：唯一强调色 `#FFFA00`、中性纸色、标准切角、等高线底纹。规则：

- 大屏幕（2026-12-20，站主要求和明日方舟一起改）：不随窗口放大，字号和控件保持常规桌面尺寸。内容栏（`--blank-width`，含左右各 40px 内边距）在 1600px 及以下的窗口里是 1180px，再宽就跟着变宽，窗口到 1860px 时是 1440px，和顶栏一样宽，内容 1360px，和明日方舟相同（同日站主要求放宽）。致谢和 404 的容器没有内边距，所以在 `.ef-content` 上把上限设成 1360px。文章正文仍是 760px，每行字数不变。只有等高线底纹仍随窗口变大（`--ef-land`，1600px 窗口里 1rem 等于 1vw，最多 1.5rem），在宽屏两侧的覆盖范围和原来一样。1600px 及以下和原来完全一样。
- 强调色只表示当前位置、可点击内容和醒目提醒，只做填充，上面写墨字；浅色模式里不当线或文字用。标出当前位置的线用 `--ef-trace`（浅色为墨，深色为强调色）。
- 可以按的东西切掉右下角，不可点的是直角，圆角一律为 0。切角用渐变绘制而非 `clip-path`，避免裁掉焦点框和动效提示。
- 拉丁字（标签、编号、计数）用自托管的 Saira 可变字体，宽度 112%–125%；中日文使用系统黑体。编号、日期和计数都来自真实数据：首页文章编号按发布先后从 `No.001` 起，最新一篇编号最大。
- 首页（`pages/HomePage.astro`）是展示页：字段统计、实心加空心的站名、一处马克笔、带斜线纹影子的最新文章画框；下面是最近写下的事、实践与项目和一条近况。实践与项目（2026-11-29 起，原来是六个工具的看板）沿用工具看板的外观（面板、左上墨色页签，指向时页签拉满整宽），每个项目一块，三块并排：作品页那张主截图（项目有深色截图时深色模式换用它）、编号块加类型、名称，底部是带指示灯的状态框和开发记录篇数、最近一篇的日期；整块打开作品页里的这一项，指向或聚焦时编号块变强调色。900px 以下变成左图右文的行。标题和说明沿用作品页的 `projects.label`、`projects.intro`。关于页和五个内页有自己的页面（见下面两条）；致谢和 404 复用 Blank 页面，由 `styles/theme.css` 中 `.ef-content` 下的规则统一外观。
- 关于页（`pages/AboutPage.astro`，2026-11-28，站主嫌它“只是在 Blank 的基础上改了一些元素”，要求用 endfield-ui 重做）：首屏左边是实心“ASAHI”加空心“ARATAKI”的大字名牌、`// NERO` 牌、马克笔标出的本语言名字、简介、四条现状和切角的社交按钮；右边是带墨色页签和斜线纹影子的索引板，四个切角块各放一个空心大编号（工具、喜欢的游戏、角色、动画的真实数量，游戏和动画另标收藏总数），指向或聚焦时强调色擦入、编号灌满，点了跳到对应栏目。下面五个栏目：工具是两栏规格清单（不可点，所以不切角）；喜欢的游戏是四个切角画框，图片是 `games.ts` 里登记的游戏图，平时降低饱和度；角色是方形头像名册，先显示 16 个，其余由共用的展开按钮打开；动画是带海报的记录行；近况三条，“正在做”用实线状态框，其余用虚线框。文字都是已有的四语文案，固定英文眉标只用 Index、Practice、Games、Characters、Anime、Currently。页面要整宽，所以布局多了一个 `bleed` 参数（和首页一样用 `.ef-home-main`，但不算首页）；样式在 `styles/about.css`，每条规则都限定在 `ef-` 类名或主题属性下，`tests/about-pages.test.mjs` 守着。
- 内页（2026-11-28，站主选了“内页一起重做”，PR #90）：文字、作品、文章、收藏、友链各有自己的页面（`pages/BlogIndexPage.astro`、`ArticlePage.astro`、`ProjectsPage.astro`、`CollectionPage.astro`、`FriendsPage.astro`），和关于页一样用 `bleed` 整宽（这时文章页不再加 `blank-main--article`）。共用的页头 `components/PageHead.astro` 是首页铭牌缩到页面尺寸：字段行（`// 01`、最新日期、站点地址）、Saira 大字的固定英文词、马克笔标出的本语言页名（强调色只做底色）、简介，右边是空心大数字的计数，底边一条斜线纹带。文字页：搜索、排序、RSS 和切角分类块（带篇数）放在一块有墨色页签的白色看板上；列表第一项是首页那种斜切画框（两角切掉、斜线纹影子、空心编号 `004`、「最新一篇」标签），其余是右下切角的作业记录（`// 03` 切角编号、日期、虚线分类框、标题、摘要、标签、时长），悬停时左边落下当前位置线、整行右移 6px、编号变黄。画框也是一条记录：筛选掉就隐藏，按最早排序时排到最后。作品页：每个作品是一张设备规格卡（左上右下两角朝中心切掉、页签、斜线纹影子），里面是空心编号、类型、名称、实线状态框、截图（深色模式换深色截图）、参数表（Type、Line、Status、Frames、Logs，值都来自 `projects.ts`）、摘要、要点、项目案例按钮和开发记录；卡下的截图按说明里的拍摄日期分组（`2026-11-28`、`2026-10-31`），新的在前，点开放大。文章页：标题区是斜切卡（页签、斜线纹影子、右上角淡淡的空心编号、切角分类标签、日期字数时长、三色条、切角标签），正文仍是共用的阅读栏，小标题和目录标题前加 `//`，代码块顶边一道墨线；文末是 `END` 加斜线纹、相关记录（`ProjectJournalLinks`，切角块）、信息卡和返回按钮。友链页：每部分是首页的区段标题（`// 01 Friends` 加斜线纹带），朋友和特别链接是细线登记册，没有朋友时是斜线纹底板上的空心 `00` 和一句话，交换友链是带页签的看板。收藏页沿用共用结构（见「收藏」），只换上这个页头；它在 `theme.css` 的规则从 `.ef-content` 改挂到 `.ef-coll`。样式都在 `styles/pages.css`，每条规则都以 `.ef-page` 开头（Blank 的 `body[data-blank] :where(p, h1…)` 清零外边距，单个类名压不过它）。运行时的行入场、筛选后逐行出现和数字跳动也作用于 `.ef-page`。`tests/inner-pages.test.mjs` 守着路由、共用钩子、作用范围和“不写死文案”。
- 动效都对应一次操作，短而硬，只改变 `transform`、`opacity`、`clip-path` 和 `background-size`，不改变布局；静止时页面和没有动效时完全一样。系统要求减少动态时全部关闭。暂停动效时，打开页面、换页、深浅色、数字、指针和列表这几类停止；按钮、链接的悬停填充和按下反馈照常，它们只是对指针的直接回应。
  - 打开页面：首页的站名、统计字段和黄色标记从左向右展开；其余栏目的大标题同样展开，随后是计数、说明和列表的前 8 行（更靠下的行直接显示），文章标题下的三色线从左画出。日期、计数和编号里的数字先跳动，再从左到右依次停在真实数值上：只有数字变化，文字和宽度都不动。整段不超过 1 秒。键盘跳转后正文区域获得焦点时不跳动，读屏不会读到中间值。一次访问的第一个页面要等脚本到达才能跳动；如果脚本在页面显示 200ms 之后才到（冷缓存的首次访问通常如此），数字就保持原样，不在入场结束后再跳一次。
  - 悬停或聚焦：按钮和右下角主题按钮的强调色从左擦入，文字按钮上另有一条细线随之扫过；文字链接、首页三个计数、筛选块、顶栏站名的标签和「最新一篇」标签由强调色从左填满；顶栏栏目的灰块擦入；看板顶边的墨条伸到整宽；所在块里的编号和日期再停一次（聚焦时只动对读屏隐藏的数字）。按下时切角块下沉 1px。
  - 首页首屏，只在鼠标或触控板下：最新文章的画框、斜线纹影子、标签和大编号随指针错开几个像素（最多 12px），站名后面露出同一行字的描边。指针离开后回到原位。
  - 换页（主题内）：顶栏不动，新页面由一道斜边盖过旧页面，前进时从左到右，后退时从右到左；两页沿同一条边裁切，旧页面留在原位；顶栏的强调色块从上一个栏目滑到当前栏目。跨主题仍是整页加载。不支持 View Transitions 的浏览器沿用共享的淡入淡出。
  - 深浅色：新模式从按钮处以圆形揭开，约 3000px/秒，240–600ms。切换本身仍由共享的 `mountColorMode` 完成；主题运行时在捕获阶段接住这次点击，在一次 View Transition 里把同一个点击重新派发给按钮。暂停动效或浏览器不支持时不接管，点击照常直达共享逻辑。
  - 筛选、排序、清除条件：结果立即更新，窗口内的行从上到下依次出现（每行间隔 38ms，行多时压缩间隔）。
  - 语言菜单的开合与右下角主题列表相同：先展开，各行依次出现；关闭时反向。
  - 页脚的联系链接（GitHub、Steam、发邮件、Instagram、X；2026-11-29，站主要求“明日方舟和终末地主题的这些链接跳转也加上动态效果”）：指向、键盘聚焦或按下时，一块右下切角的强调色块从左灌满链接（0.24 秒），字变成墨色；指针离开时色块往右退出。外链箭头沿链接去的方向（右上）飞出、再从左下飞回（0.46 秒），发邮件的信封向右飞出、从左边回来。原来的黄色下划线由色块取代。为了让色块在文字周围留出空间，链接左边多出 8px、右边多出 8px 加切角，左边用 −8px 的外边距抵消，静止时文字位置不变（1440×900 和 390×844、深浅色下截图与改动前逐像素相同）。色块只用 `background-size` 和 `background-position`，箭头只用 `translate` 和 `opacity`。暂停动效时色块照常、箭头不动；系统减少动态时色块直接出现。没有 JavaScript 也一样，运行时没有改动。2026-11-29 站主又要求左边的栏目链接（文字归档、作品记录、收藏书架、关于这里、友情链接）“也加上一样的动效”（PR #104）：同样的色块和墨字，没有箭头。栏目链接只有 21px 高，装不下 26px 的色块，所以上下各加 3px 内边距、再用 −3px 外边距抵消，文字和行距都不动；它们的点按扩展层相应从 12px 改成 9px，可点范围仍是 45px（Chrome 158 逐像素点测，与改动前完全相同）。
- 点按范围：凡是能按的东西都至少有 44px 的可点范围（规则在 `styles/theme.css` 的 “Tap targets” 一段，`tests/endfield-targets.test.mjs` 守着）。绝大多数是在不改变外观的前提下扩大的（PR #37）；最后四处彼此挨得太近，站主 2026-11-26 同意为它们加大间距（PR #38），这四处的外观因此有变化，见本段最后一条。
  - 做法是在控件外面加一个不画任何东西的 `::before` 或 `::after`。顶栏三个图标按钮的两个伪元素都已占用（强调色擦入、动效按钮的提示），所以布局里给它们各放了一个空的 `<span class="ef-hit" aria-hidden="true">`，绝对定位，四周比色块多出 1px（手机 2px）。按钮本身的盒子和背景一点不动：试过用内边距或透明边框加 `background-clip` 来扩大按钮，WebKit 里顶栏灰色块的颜色会在每次加载之间差 1–3/255；直接把边框盒写成 44px，宽于 1600px 的屏幕上旁边的控件还会偏移约 0.1px。
  - 挨在一起的链接平分中间的空隙。页脚最后一行在窄屏会折行，文章的标签也可能折行：这两处把扩展层放在链接下面（容器自成层叠上下文，伪元素 `z-index:-1`），每个链接自己的文字永远归它自己。这个办法只在容器内没有别的块级盒子挡着、而且那块地方不在某一行文字的行盒里时有效，所以别处不用；致谢页正文里的链接就因此改回了普通的扩展层。
  - 文字链接（`.blank-text-link`）在 760px 以下本来就是 44px，只在更宽的布局里扩展；手机上再扩展会压到下面紧挨着的链接。
  - 页脚加了 `isolation:isolate`。扩展层要求链接是定位元素；文章页在页脚之前有粘性定位的目录，浏览器会把之后的定位文字画进另一个透明图层，字的混色因此差一点（实测约 2000 个像素差 1/255，宽于 1600px 时个别字缘差到 49/255）。让页脚自成一层、连同它的实色背景一起画，像素就和原来完全相同。给页脚里别的元素加定位时不要去掉这一条。
  - 加了间距的四处（PR #38，站主 2026-11-26 同意；改之前它们是 29px、27px、33–40px、36px）：页脚三个栏目链接的间隔从 8px 加到 24px（`.ef-footer-sections`，每个链接 21px 高，相邻两行相距 45px；2026-11-29 起链接上下各有 3px 内边距放色块，扩展层改为 9px，范围不变）；页脚最后一行折行时的行距从 8px 加到 26px（`row-gap`，每行 19px 高，相距 45px；只有一行时没有变化）；宽于 760px 时文章目录的标题从 40px 加到 44px，每个条目上下各留 12.5px（单行条目从 33px 变成 44px），和它在 760px 以下原有的尺寸一致；致谢页正文里紧跟在另一个链接后面的链接上方留 8px，折到下一行时两个链接相距 44px。页面因此变高：手机上页脚高 68px，平板 32–50px，桌面 31px；致谢页在宽于 760px 时再多 8px。改完之后，终末地所有页面上量到的 4438 个控件没有小于 44px 的（Chrome 158；WebKit 里文字页的排序下拉框除外，见路线图第 8 节）。
- 主题运行时 `lib/runtime.mjs` 由布局用 `registerThemeRuntime("endfield", mountEndfield)` 登记，只在终末地页面加载；数字跳动在 `lib/readout.mjs`。换页的斜边写在样式表里（`ef-shutter-left`、`ef-shutter-right`，分别保留斜边左侧和右侧；后退时两页互换并反向播放）：运行时在页面替换后把新旧两页正文区域在窗口中的位置写到 `html` 的 `--ef-old-x`、`--ef-old-y`、`--ef-old-w`、`--ef-new-x`、`--ef-new-y`，约 1 秒后移除，这样首页（整宽）和其余栏目（居中内容栏）之间、以及滚动过的页面换页时，旧页面都不缩放、不跳动。深浅色揭开期间 `html` 带有 `ef-moding` 类，整页作为一张图捕获。
- 两处容易写错的地方：`clip-path` 的起止形状必须有相同的顶点数，否则浏览器不会过渡而是直接切换（按钮的擦入此前就是这样）；入场关键帧要同时写出起点和终点，从某个形状过渡到「无裁切」同样只会跳变。`tests/endfield-motion.test.mjs` 检查这两点，也检查样式表里所有 View Transition 规则都限定在 `html[data-theme="endfield"]` 下（这份样式表会经 `PageLayout` 加载到其他主题的页面）。

## 明日方舟

`src/themes/arknights/`（2026-11-26，PR #43，站主的请求是“设计一个新的明日方舟主题……发挥创意，结构和其他主题一样”；站主同日验收：“keep the Arknights design as it is”，没有新请求时按现状保留；2026-11-28 站主要求“给明日方舟主题增加更多的交互效果，让其更加接近明日方舟官网的那种效果，但是又不失去之前的特色”，动效按下面「交互动效」一条加入，颜色、字体、版式和五个区段不变）借鉴《明日方舟》官网 <https://ak.hypergryph.com/> 的版式习惯：英文分类词配中文栏目名、右侧的计数栏、大号裁切的背景英文、单一信号色和技术标注。设计依据是 hypergryph-graphic-design 技能的设计语言（`references/design-language.md`、`composition-recipes.md`），设定是“这个网站是一台正在运行的档案终端”。不使用游戏的任何字体、标志、图标、角色、立绘、截图或世界观用语；结构和其他主题一样：一个布局、一个首页、一份样式表、一个运行时，其余栏目复用 Blank 的页面。

- 颜色：深色模式是运行中的终端（近黑底 `#0d0f11`、墨白字，信号色 `#19cff2` 可以作文字和线）；浅色模式是打印出来的档案纸（暖纸色 `#eceae4`、墨色 `#121416`，信号色只做填充、上面写墨字）。当前位置的标记（`--ak-trace`、`--ak-number`）浅色为墨、深色为信号色。对比度：浅色正文 15.4、次要文字 6.5；深色正文 15.9、次要文字 7.8；信号色上的墨字 10.4。
- 字体有三种角色：拉丁栏目词、标题和大号编号用 Oswald 可变字体；日期、编号和标注用 JetBrains Mono 可变字体；中文、日文和正文用系统黑体。两种字体都是 SIL OFL 1.1，经 Fontsource 自托管，许可全文在 `public/licenses/`，致谢页有说明。
- 顶栏：站名标志（CSS 画的方块菱形图标、“ARATAKI.BR”、信号色的“BASE”牌、主题编号“AK / 04”，编号按 `themes` 的登记顺序算出）、居中的五个栏目，以及语言、深浅色、搜索和动效按钮。栏目上一行是固定的英文分类词（Index、Journal、Works、Collection、About，在 `lib/sections.mjs`；2026-11-28 起 Games 改为 Collection），下一行是本语言的栏目名；英文页面两者相同，只显示一次。当前栏目：深色为信号色字，浅色为墨字，顶栏底边有一条 3px 的信号色线。
- 右侧计数栏（1200px 及更宽）：竖线右边 112px 的一栏，显示当前位置的大号编号、“// 01 / 04”和英文词，下面是阅读进度（支持 `animation-timeline: scroll()` 的浏览器按滚动位置填充），最下面是站点地址和主题按钮。首页按读者滚动经过的区段计数（00 Index 到 04 Status，`lib/runtime.mjs`），其他页面显示所属的栏目，致谢页和 404 不显示编号。首页的进度线上，每个区段的起点有一个小方块，放在区段成为当前区段时进度线填到的位置，当前区段的方块点亮（深色为信号色，浅色为墨色）；读者还在首屏时，计数下面有一个“Scroll”和一个往下落的箭头，离开首屏就隐去。窗口矮于 760px 时不显示“Scroll”，矮于 680px 时也不显示小方块，让进度线留够长度。它重复顶栏已经说明的信息，所以对读屏隐藏，里面也没有可按的东西。正文让出这一栏的宽度，顶栏的菜单仍按整个页面居中。窄于 1200px 时不显示。
- 首页（`pages/HomePage.astro`）分五个区段，内容都来自共享数据：00 首屏（标注行、站名大标题和 BASE 牌、两句宣言、简介、两个按钮；右边是最新一篇的点阵牌，用 5×7 点阵画出它的编号，编号规则与终末地相同，最早的一篇是 001，见 `lib/matrix.mjs`（亮点打开页面时从哪里聚拢过来由同一文件的 `gatherFrom` 给出，每格固定）；底部是文字、作品、游戏三个计数）、01 最近写下的事（日志式列表：分类、日期、标题、摘要、编号）、02 实践与项目（2026-11-29 起，原来是工具的两栏术语表；每个项目一张档案卡，三张并排：作品页那样的 File // 编号条、四角括角里的主截图（项目有深色截图时深色模式换用它）、名称和 Type / Status / Logs 规格表，Logs 是开发记录篇数和最近一篇的日期；整张卡打开作品页里的这份档案，指向或聚焦时括角向截图收拢、卡底画出信号色线；1024px 以下变成左图右文的行；标题和说明沿用作品页的 `projects.label`、`projects.intro`）、03 喜欢的游戏（四个竖条面板，图片是 `games.ts` 里已经登记的游戏图，平时降低饱和度，指向或聚焦时恢复原色，链接与关于页相同）、04 最近的状态（三条近况）。区段底部被裁切的大号英文词是 CSS 生成内容，替代文字为空，只是装饰。日期在页面上写成“2026 // 11 / 15”，读屏读到的是本语言的普通日期。
- 关于页（`pages/AboutPage.astro`，2026-11-28，站主要求用 hypergryph-graphic-design 重做，不再套 Blank 的关于页）是一份档案：00 首屏左边是裁切的超大英文名“ASAHI / ARATAKI”、信号色的 NERO 牌、本语言名字、简介和带编号的四条现状、方形社交按钮；右边是按站主标注内沿裁切的方形立绘头像，保留半透明的四个括角、ID、NERO、姓名和信号色方块；在手机上以较小的方形显示在名字上方；底部的索引条是工具、游戏、角色、动画的真实数量，点了跳到对应区段。下面 01 到 05 沿用首页的区段写法（大号编号、固定英文词、本语言标题、裁切的背景大字）：工具是带图标方块的三栏模块，游戏是图文卡（图平时降低饱和度），角色是 8 列方形名册（先显示 16 个，其余由共用的展开按钮打开），动画是海报条，近况同首页。没有用游戏的标志、角色、阵营标记或字体。这一页不按区段计数，右侧计数栏仍显示“04 About”。页面要整宽，布局多了一个 `bleed` 参数；样式在 `styles/about.css`，每条规则都限定在 `ak-` 类名或主题属性下。
- 内页（2026-11-28，站主选了“内页一起重做”，PR #90）：文字、作品、文章、收藏、友链各有自己的页面（`pages/BlogIndexPage.astro`、`ArticlePage.astro`、`ProjectsPage.astro`、`CollectionPage.astro`、`FriendsPage.astro`），和关于页一样用 `bleed` 整宽。共用的页头 `components/PageHead.astro` 是首页首屏的写法：测绘网格、裁切的背景大字（用和标题不同的词：Records、Practice、Shelves、Links，文章页 Record）、标注行、Oswald 大字的固定英文词加信号色铭牌（本语言页名）、简介；右边是墨色的点阵计数牌（四角括角，深色模式里点是信号色），这样每页大面积的信号色只有一处。文字页：左边是检索栏（搜索、三个分类带篇数和指示灯、排序、RSS），桌面上随页面停在顶栏下；右边第一项是首页那块信号色「Latest record」点阵牌横过来（编号、分类、日期、时长、标题、摘要），其余是一行一篇的档案表（描框编号、日期、分类、标题、摘要、标签、时长），悬停时右移、出现信号色竖条和大号描边编号。点阵牌也是一条记录：筛选掉就隐藏，按最早排序时排到最后。作品页：每个作品一份工程档案（文件条、四角取景框里的截图、规格表 Type/Line/Status/Frames/Logs、摘要、要点、项目案例按钮），下面是开发记录（同文字页的行）和胶片边的截图联系表（平时降低饱和度，点开放大）。文章页：标题区是档案卡，左栏是点阵编号和分类、日期、字数、时长，右栏是标题、信号色粗线、摘要和标签；正文仍是共用的阅读栏；文末是 END 标记、「关联档案」块（`ProjectJournalLinks`）、信息卡和返回按钮。友链页：编号区段写法的通讯录，朋友和特别链接是目录行，没有朋友时是斜线底上的描边 `00` 和一句话，交换友链是带括角的本站档案卡。收藏页沿用共用结构（见「收藏」），只换上这个页头，分类栏加了指示灯（当前亮、有作品空心、空分类虚线）；它在 `theme.css` 的规则从 `.ak-content` 改挂到 `.ak-coll`。样式都在 `styles/pages.css`，每条规则都以 `.ak-page` 开头。`tests/inner-pages.test.mjs` 守着路由、共用钩子、作用范围和“不写死文案”。
- 致谢和 404 用共用页面 `src/core/components/CreditsPage.astro`、`NotFoundPage.astro`（2026-11-30 前放在 Blank 里），由 `styles/theme.css` 中 `.ak-content` 下的规则统一外观：页面标题用 Oswald 大写，句号换成标题下的一条信号色粗线；编号框、筛选块、目录当前项、文章标题下的信号色线、404 的编号。页脚两种模式都是深色，站名大字裁切在底部；页脚的栏目链接不再叫“主导航”，不和顶栏重名。
- 主题按钮：计数栏底部的方块按钮，指向或打开时信号色从下往上填满。列表向上展开，展开的边缘有一条信号色线，各行一步一行地出现；关闭时反向、更快。
- 动效只在动效开启、系统没有要求减少动态时播放，都对应一次操作或页面的打开：打开首页时标题从左擦入、点阵牌从上往下扫出、亮点从散开的位置逐行聚拢到格子里（2026-11-28 起，原来是逐行点亮），测绘网格像镜头对焦一样收拢，背景大字滑到位置，整段约 1.5 秒；内页标题擦入、标题下的线画出；计数栏在区段变化时编号做一次短的竖直切换，英文词逐字解码成新词（2026-11-28 起）；指向点阵牌时一道扫描线扫过一次；切换深浅色时新模式从窗口顶部往下扫出，边缘有一条信号色扫描线（运行时接住按钮的点击，在一次 View Transition 里重新派发给共享的切换逻辑；扫描线元素只在切换期间存在，结束前移除）；语言菜单和主题列表的开合。按钮填充、链接箭头和行的位移这类悬停反馈在暂停动效时照常，系统减少动态时关闭。
- 交互动效（2026-11-28）：站主要求更接近官网的效果，同时不失去原有特色。agent 先录下官网的实际交互（工作区 `outputs/arknights-motion/reference/`，不入库），再对应到本主题已有的元素上，不搬官网的素材、图形和版式。静止时每个页面和以前一样：系统减少动态时，102 种页面、尺寸和深浅色组合逐元素比对，计数栏以外完全相同；计数栏只在首页多了下面说的小方块和“Scroll”。动效暂停或系统减少动态时下面这些都不播放，没有 JavaScript 时内容完整。
  - 点阵牌聚拢（对应官网「设定」里由散点聚成的点阵徽标）：打开首页时，亮点从散开的位置逐行聚拢到格子里。每格的起点固定（`gatherFrom`，在牌面及其四周两格以内），同一行的格子错开 0–90ms。
  - 点阵牌被指针推开（对应官网徽标在指针周围让出空洞）：鼠标或触控板在牌上移动时，指针周围 2.8 格以内的格子被推开，正下方的移开约 1.45 格，指针移走或离开后 0.55 秒内回到原位（`repel`）。只对精确指针生效，触屏没有。
  - 区段进场（对应官网每一屏的进场编排）：首页 01 到 04 四个区段第一次滚到时（区段顶边越过窗口高度的 78%），标题行沿底线从左擦入，编号竖直切入，背景大字滑到位置，内容逐项进来：日志和项目档案从左擦入，游戏面板从右一块接一块滑入，状态三格从上往下亮起。只有运行时挂载时还在首屏以下的区段会等待（`data-ak-armed`，到达时加 `data-ak-shown`），读者已经看到的不会消失；键盘焦点先到的区段直接显示、不播进场；打印时不等待。按下暂停后，还没到达的区段立即显示。
  - 背景大字随滚动平移（对应官网背景大字的缓慢平移）：各区段和页脚的裁切大字穿过窗口时横向平移（±5vw）；首屏滚走时，测绘网格和 BASE 字比页面走得慢。用 `animation-timeline: view()`，不支持的浏览器里保持不动。
  - 日志行的描边编号（对应官网列表指向时出现的大号英文词）：指向或用键盘聚焦“最近写下的事”里的一篇时，它的编号以大号描边字出现在这一行右侧的后面。这是生成内容，替代文字为空，不算页面文字。
  - 游戏面板（对应官网「更多内容」）：指向时图片放大到 1.08 倍（原来 1.04），时间 0.7 秒。
  - 顶栏：深色模式下，指向的栏目字变成信号色（对应官网的导航悬停）。浅色模式原来只有底线；2026-11-30 起（站主要求浅色也变色），指向非当前栏目时英文词和中文名变成深信号色（信号色 45% 混入墨色，`#156879`，在纸色上对比度 5.31:1；纯信号色只有 1.55:1，不能当文字色），当前栏目仍是墨色。2026-11-30 起（站主发现在 Windows 和其他设备上指向栏目时文字没有动态效果，这些设备多是浅色模式），指向或用键盘聚焦非当前栏目时，上一行的英文词像页脚链接一样逐字解码成原词（约 0.3 秒），深浅色模式都一样，当前栏目不解码。解码期间英文词锁住静止时的宽度，结束或恢复时去掉，所以居中的整排栏目不会晃动（Chrome 量得各栏目位置变化为 0）。只对鼠标、触控笔和键盘焦点生效，触屏、暂停动效、系统减少动态时不解码；运行时挂载时给栏目链接加上与文字相同的 `aria-label`（卸载时移除），读屏不会念到解码中途的字。主题内换页时，当前栏目下的信号色线从上一个栏目滑到新栏目（0.38 秒）。
  - 换页（对应官网切换栏目时的横向擦入）：主题内换页时顶栏不动，新页面在一条竖向的信号色扫描线后面横向揭开，前进从右往左，后退从左往右（窗口宽 1440px 时 0.45 秒，范围 320–560ms），被盖住的旧页面变暗到 55%。做法：导航开始时（`astro:before-preparation`）决定要不要扫；旧页面截图之前给 html 加 `ak-paging`，让顶栏以外的整个窗口截成一张图（正文暂时去掉自己的过渡名，两张图都不透明），新页面挂载后再加一次；运行时用 Web Animations 裁切 `::view-transition-new(root)`；扫描线是只在换页期间存在的元素（`view-transition-name: ak-page-scan`，在顶栏下面）。正文的 `transition:animate` 改为 `none`，共用的淡入淡出不再用于明日方舟。收藏的分类之间仍用自己的扫描（PR #70）；同一页因筛选重新载入时不扫。
  - 页脚的联系链接（2026-11-29，站主要求“明日方舟和终末地主题的这些链接跳转也加上动态效果”）：页脚两种模式都是深色，所以指向、键盘聚焦或按下时，链接的字变成信号色，一条 1px 的信号色线从左画到整条链接下面（0.32 秒），指针离开时线往右退出；链接文字逐字解码成原文（约 0.3 秒，做法同计数栏的英文词：拉丁字母用随机大写字母代替，中文和日文用页脚里已经显示的字代替，不会为此加载新的字体分片，宽度不变）；外链箭头沿链接去的方向（右上）飞出、再从左下飞回，发邮件的信封向右飞出、从左边回来。原来的信号色下划线由这条线取代。解码由运行时完成（`lib/runtime.mjs` 第 6 段），只在鼠标、触控笔或键盘聚焦时进行，触屏不解码；读屏念的是链接的 `aria-label`，不受解码影响；暂停动效、页面离开或换页时文字立即恢复原样。暂停动效时线和颜色照常，解码和箭头不动；系统减少动态时线直接出现。静止时与改动前逐像素相同（1440×900 和 390×844、深浅色）。2026-11-29 站主又要求左边的栏目链接“也加上一样的动效”（PR #104）：同样的信号色字、画出的线和解码，没有箭头；线在链接中线下方 9px，所以在 21px 高的栏目链接里离文字的距离和联系链接一样，链接的盒子不变。栏目链接没有 `aria-label`、名字就是文字，所以运行时挂载时给它们加上与文字相同的 `aria-label`（卸载时移除），读屏在解码中途念到的仍是原名。
  - 在 Playwright 驱动的 Chrome 158 和 WebKit 27.2 里检查过：动效在 1440×900 和 390×844、深浅色下录像逐帧看过，键盘、减少动态、暂停按钮和没有 JavaScript 在 1440×900 下检查；静止版面在 1440×900、1366×620、820×1180、390×844、360×780 下逐元素比对（Chrome）。真机、真正的 Safari 和 Firefox 没有试过。`tests/arknights-motion.test.mjs` 守着这些约定。
- 大屏幕（2026-12-19，站主觉得 2560×1440 下整体偏大，要求像樱色档案那样处理）：不随窗口放大。窗口宽于 1600px 时，各区段的内容保持 1600px 窗口里的 1360px 宽，在计数栏左边居中，多出来的宽度给两侧留白；顶栏、计数栏、网格底纹和区段之间的横线仍到窗口边缘。`--ak-gutter` 是页边距（16–64px），`--ak-pad` 是区段的左右内边距（页边距，或把内容收到 1360px 所需的留白，取大的）。自带宽度的容器（页脚两行）用 `--ak-gutter`。1600px 及以下和原来完全一样。
- 点按范围：凡是能按的东西都至少有 44px 的可点范围（`styles/theme.css` 的 “Tap targets” 一段，`tests/arknights.test.mjs` 守着）。做法与终末地相同：不画任何东西的伪元素，顶栏的图标按钮用空的 `.ak-hit`。页脚栏目链接 21px 高、间隔 24px；页脚最后一行 19px 高，折行时行距 26px；窄于 1200px 时页脚最后一行右侧留出主题按钮的位置，页面滚到底时按钮不压住链接。Chrome 158 在 1440×900、1366×620、820×1180、390×844、360×780 下量到的 4718 个控件没有小于 44px 的。
- 作用范围：每条规则都限定在 `html[data-theme="arknights"]`、`[data-arknights]` 或主题自己的 `ak-` 类名下，关键帧名都带 `ak-` 前缀，View Transition 规则都以 `html[data-theme="arknights"]` 开头；`tests/arknights.test.mjs` 逐条检查。这份样式表经 `PageLayout` 加载到所有主题的页面：加入后共用样式表从 171.0 KB（gzip 27.5 KB）变成 225.2 KB（gzip 38.7 KB），原来的内容一字不差地排在前面，所以其他主题的层叠顺序不变。

## 简约（2026-12-22）

站主 2026-12-20 的要求：不做「拂晓」「地平线」，另起一套简约的主题，混搭、以好看为先、要有动态交互；排版参考夏夜流萤的技术文章。站主试用后于 2026-12-22 同意上线，和另外四套并排，Blank 保留；以后要不要用它接替 Blank 由站主定。它排在切换列表最后（05），路径 `/themes/plain/`，不进站点地图。源码在 `src/themes/plain/`。

排版：

- 给人读的字都用宋体（Noto Serif），只有日期、数量和按钮用黑体。全站六种字号：14 / 16 / 18 / 22 / 32 / 44px，手机上后四种改成 17 / 20 / 24 / 34px。字号写成 rem，`--site-px` 固定为 1px，大屏幕上不放大。
- 正文一行 684px（38 个汉字）、行距两倍，桌面两边对齐，手机左对齐。所有文字从同一条左边线开始；图片和图片上方的标签可以更宽（1080px），宽屏上日期挂在左侧空白里。条目之间只用空白分开，不画线。
- 只有黑白灰，页面上的颜色来自站主自己的图片。2026-12-25 起在支持 `backdrop-filter` 的浏览器中为粘性顶栏 `.pl-header` 与右下角 `.site-theme-dock summary` / `.site-theme-options` 启用轻度磨砂透色（`color-mix(in oklab, var(--pl-bg) 82%, transparent)` + `blur(14px) saturate(1.4)`），滚过顶栏的照片色彩柔和晕染其上；位于 `.pl-header`（带 `view-transition-name`）内部的 `.site-language-options` 保持不透明，不支持时全部回退为实色 `--pl-bg`。
- 标点和断行在构建时处理（`lib/type.mjs`，纯函数，`tests/plain.test.mjs` 有用例）：中文标题只在词与词之间换行；简中和日文的大字标题收掉全角标点多出的半个字宽，繁中标点居中，不收；数字和后面的单位不分开。标题有「：」时先在冒号后换行。

文案：首页那段话、作品介绍和关于页都是整句，四种语言写在 `src/core/i18n/plain-messages.ts`。句子里的 `{frostbloom}` 这类占位是首页可以展开的词、头像和链接。改文案时四种语言的占位要一致，测试会核对。事实以文章、项目条目和个人资料为准。

文章（`lib/article.mjs` 在构建时把 Markdown 的输出换成本主题的结构，正文照常写 Markdown）：

- 挨着写的图片排成一行、高度相同、不裁切；四张图排成两行。手机上三张以上可以横着滑。
- 单独一行 `[[文章的 slug]]` 变成那篇文章的卡片；slug 写错时构建会报错。这个写法其他主题不认识，会原样显示，所以要等它们也支持再用到正式文章里；`> [!NOTE]`、`> [!TIP]`、`> [!WARNING]` 也一样。
- 图片从原位放大，方向键换下一张，说明文字用图片的 `alt`。列表里的配图取文章自己的第一张横图，没有就不显示。
- 「接着读」按系列、共同标签、标题里共同的词、分类和时间挑三篇。

动效（`lib/`，样式在 `styles/motion.css`）：首屏自述在首次完整加载时以轻柔光学落定（`pl-rise`：`translateY(.625rem)` + `blur(.1875rem)` → 无模糊，`0.62s`，`0 / 70 / 140ms` 错峰，行内头像 `.pl-portrait` 与小图 `.pl-thumb` 保持清晰 `pl-pop`）；首页的小图从句子里长成下面的大图；列表标题移动成文章标题，返回时再回去；作品截图随鼠标左右翻看，手机上滑动；收藏封面随指针倾斜；角色头像指到谁，上面的标题就换成谁。主题自身没有自动播放和循环的动画；季节落雪启用期间（`SEASONAL_SNOW_ENABLED`）挂载共用 `<SeasonalSnow />` 并在顶栏显示临时暂停／播放按钮（`.pl-tool.site-snow-motion`）。系统减少动态效果或站内暂停时全部停止，直接切换。没有 JavaScript 时，首页的词是普通链接，文章和收藏照常能看。

接上的公共功能：搜索、四种语言、深浅色、分类筛选、收藏换架（`shelf-swap.mjs`）、随机抽一部、热力图、评论（`giscus-themes.mjs` 的 `plain-light` / `plain-dark`）、代码复制与折叠、标题链接、Discord 复制、友链。致谢和 404 用公共页面，`PageHead.astro` 在本主题下用读者语言的栏目名作标题。

作品页里的网站截图在 `public/themes/plain/works/`，来源记在同目录上一级的 `ASSETS.json`；另外三套主题首页大改后要重新截。

## 路由与新增功能

新增主题仍需实现页面、样式和四种语言的路由；公共模块不会自动生成这些 UI。`src/core/themes/registry.ts` 导出 `routing.mjs` 中的主题登记与纯函数；在 `themes` 登记主题根路径，并用 `getThemePath(theme, path, locale)` 生成该主题内的导航和文章链接。传入已有主题路径也不会重复添加根路径；省略 locale 时保留输入路径中的语言。`getTheme(path)` 识别当前主题，`stripTheme(path)` 返回去除语言和主题前缀的内容路径。原始 `core/i18n` 的 `getI18n().href()` 只处理语言前缀，不会自动添加主题根路径。

共用内页可使用 `core/themes/i18n.ts` 的 `getThemedI18n(pathname)`；它保留原翻译接口，并让 `href()` 根据当前 URL 自动选择主题。`core/themes/PageLayout.astro` 按当前主题选择完整布局，同时透传页面 props 和正文 slot。Ema 的非首页包装页复用现有内容与功能标记，避免维护另一套文章、搜索或收藏逻辑；Ema 首页独立实现。Ema 的作品页（2026-11-15 试点）也独立实现：读取同一份 `projectEntries` 与 `projectTechLines`，保留 Blank 作品页的 `data-site-*` 标记，在不止一个项目和方向时同样输出筛选；Blank 的 `ProjectsPage` 不变（终末地 2026-11-28 起有自己的作品页）。其样式 `styles/works.css`、`styles/journal.css`、`styles/article-page.css` 随 Ema 布局的样式表在 `article.css` 之后加载，全部限定在 `.ema-content` 或 `html[data-theme="ema"]` 下。共用的 `PageHead`（`src/core/components/PageHead.astro`，2026-11-30 前是 Blank 的组件）在标题行内留有可选的具名插槽 `art`，`BlogIndexPage` 以 `head-art` 转发；Blank 的 `ArticlePage` 另有两个空的具名插槽：文章头部标签行之后的 `header-art`，以及正文（`data-site-prose`）之后、文末说明之前的 `end-art`；Blank、终末地与明日方舟不传入内容，输出不变（2026-11-29 起 Ema 的文字列表页与文章正文页已改为独立页面组件，直接挂载 `PagePlate` 与 `ArticleArt`，不再借道 Blank 插槽）。装饰不放进正文容器，阅读进度、目录和正文排版不受影响。插槽内容的样式须限定在本主题的类名下（Ema 为 `.ema-content`），因为各主题布局的样式表会经 `PageLayout` 加载到所有主题的页面。`stripTheme("/ja/themes/ema/blog/")` 返回 `/blog/`，可直接用于导航当前栏目的判断。

语言前缀位于主题路径之前，例如 `/ja/themes/ema/blog/`。`src/pages/themes/ema/[...page].astro` 生成中文页面，`src/pages/[lang]/themes/ema/[...page].astro` 生成繁中、日、英页面，统一调用 `getThemeStaticPaths` 读取公共文章和稳定 slug。主题内包含首页、文章列表与详情、作品、收藏（总览和五个分类）、关于、致谢和 404，另有 `/games/` 跳转页。根目录的中文错误页是 `/404.html`（2026-11-28 起由明日方舟布局呈现），Blank 对应 `/themes/blank/404/`，艾玛对应 `/themes/ema/404/`；语言和主题切换均映射到实际生成路径。

GitHub Pages 对任意未生成的路径仍返回根目录的 404 文档（共用的 `NotFoundPage`）。主题运行时尊重这个文档实际渲染的主题，不能仅根据不存在的请求路径改成 Ema；错误页的主题菜单切到另一主题实际存在的 404 路由，并保留 URL 中的语言、查询参数和锚点。

以后添加留言、点赞、登录或后台管理等功能时，把数据访问与规则放在公共服务模块，各主题只做相应的 UI。如果需要跨访客或跨设备共享动态数据，应接入同一个后端服务。当前静态站尚未包含这些后端功能。

## 共用底层（2026-11-30）

站主决定把 Blank 换成一套全新的主题，并选了“现在先拆共用部分”。另外三套主题原来借用的 Blank 部分已经移到 `src/core`，删掉 `src/themes/blank` 不会影响它们：

- **样式**：`src/core/styles/base.css` 是四套主题共同的底层：`body[data-blank]` 下的重置、跳转链接、读屏文字、文字链接和按钮、阅读进度条、页头、搜索筛选排序、正文排版、代码块、灯箱、评论区、致谢、404、收藏的分类栏和卡片、⌘K 搜索窗、提交热力图、友链头像、按下变淡。四个布局都先引入它，再引入自己的 `theme.css`。原来 Blank `theme.css` 里凡是可能落到其他主题页面上的规则都移了过来，写法和先后顺序不变；只会落在 Blank 页面上的规则（Blank 的颜色和字体变量、顶栏和页脚、首页、关于、作品、文字页工具、文章头、友链）留在 `src/themes/blank/styles/theme.css`，同样保持原来的顺序。同时写着两类选择器的 8 条规则拆成两半，各放一边。判断依据是 400 个构建页面里实际出现的类名，加上 Blank 目录以外源码里出现的类名（只在某些数据下才渲染的标记、脚本加的类）。Blank 的 `journal.css`、`motion.css` 本来就全部限定在 `html[data-theme="blank"]` 下，没有动。
- **组件**：致谢页、404 页、页头和收藏卡片在 `src/core/components/`（`CreditsPage.astro`、`NotFoundPage.astro`、`PageHead.astro`、`WorkCard.astro`），用 `layout` 参数套上各主题的布局。
- **名字没有改**：类名仍是 `blank-*`，`<body>` 仍带 `data-blank`，颜色和字体变量仍是 `--blank-*`（每套主题在自己的 `html[data-theme]` 上设定，终末地和明日方舟不设字号，用底层写好的默认值），深浅色偏好仍存在 `blank-color-mode`（改名会让访客已经存下的选择失效）。这些只是名字，不依赖 Blank 目录；全站改名可以等新主题定下来再做。
- **守护**：`tests/blank-removable.test.mjs` 核对 Blank 目录以外只有 Blank 自己的两个路由文件和 `PageLayout.astro` 引用它，`base.css` 里没有 `[data-theme="blank"]`，四个布局都先加载底层。
- **真正删掉 Blank 时**还要做：删除 `src/themes/blank` 和两个 Blank 路由文件，从 `PageLayout.astro` 去掉 `BlankLayout`，从 `routing.mjs` 的主题登记和 `messages.ts` 的 `theme.blank` 去掉 Blank，让旧的 `/themes/blank/…` 地址跳到新主题，再更新相关测试、本文件和 AGENTS.md 的主题表。2026-11-30 在工作区的副本里试过前三步：构建出 320 页，和拆分后的构建逐页相同（只有致谢页的提交热力图不同，因为副本没有 Git 记录）。署名不受影响：底层仍来自 Yuimi-chaya 的 Blank 主题，`base.css` 开头和致谢页都保留它的 MIT 声明。

## 验证

运行 `npm test` 和 `npm run build`。文字压在图片、渐变或半透明层上时 axe 判断不了对比度，要在渲染后的页面上逐像素量（2026-11-27 起的做法见路线图第 4.6 节第 5 项）。新增主题时还需检查四种语言的路由、共享资料及文章是否一致，切换主题后的语言和深浅色偏好、搜索筛选、文章目录，以及手机宽度下的操作入口。公共行为升级应修改 `src/core`，避免在各主题分别修补。
