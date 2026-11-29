export const projectTechLines = [
  { key: "web", label: "Web", note: "个人网站 / 页面与交互" },
  { key: "game", label: "游戏", note: "Three.js / 浏览器单文件小游戏" },
] as const;

export const personalSiteShowcaseUrl = "https://github.com/laozhej/laozhej.github.io/tree/main/showcase";
export const cloudherdRepoUrl = "https://github.com/laozhej/cloudherd";
export const frostbloomRepoUrl = "https://github.com/laozhej/frostbloom";

// Screenshot provenance: public/projects/ASSETS.json. Each locale adds its own alt text.
// `darkSrc` is the same page captured in the dark colour mode; pages in dark mode show it instead.
export const personalSitePreview = { src: "/projects/gallery/blank-2026-11-light.png", darkSrc: "/projects/gallery/blank-2026-11-dark.png", width: 1440, height: 960 } as const;

// Archive captures followed by the current preview pair; provenance is recorded in public/projects/ASSETS.json.
export const personalSiteGallery = [
  { src: "/projects/gallery/blank-desktop.png", width: 1440, height: 960 },
  { src: "/projects/gallery/blank-dark.png", width: 1440, height: 960 },
  { src: "/projects/gallery/projects-desktop.png", width: 1440, height: 960 },
  { src: "/projects/gallery/endfield-desktop.png", width: 1440, height: 960 },
  { src: "/projects/gallery/blank-mobile.png", width: 390, height: 844 },
  { src: "/projects/gallery/endfield-mobile.png", width: 390, height: 844 },
  { src: personalSitePreview.src, width: 1440, height: 960 },
  { src: personalSitePreview.darkSrc, width: 1440, height: 960 },
] as const;

export const cloudherdPreview = { src: "/projects/cloudherd/01-title.webp", width: 1600, height: 900 } as const;

export const cloudherdGallery = [
  { src: "/projects/cloudherd/01-title.webp", width: 1600, height: 900 },
  { src: "/projects/cloudherd/10-hud-zh.webp", width: 1600, height: 900 },
  { src: "/projects/cloudherd/04-gather.webp", width: 1600, height: 900 },
  { src: "/projects/cloudherd/05-fire.webp", width: 1600, height: 900 },
  { src: "/projects/cloudherd/07-thunderhead.webp", width: 1600, height: 900 },
  { src: "/projects/cloudherd/09-great-rain.webp", width: 1600, height: 900 },
] as const;

export const frostbloomPreview = { src: "/projects/frostbloom/01-title.webp", width: 1600, height: 900 } as const;

export const frostbloomGallery = [
  { src: "/projects/frostbloom/01-title.webp", width: 1600, height: 900 },
  { src: "/projects/frostbloom/06-hud-zh.webp", width: 1600, height: 900 },
  { src: "/projects/frostbloom/08-draft.webp", width: 1600, height: 900 },
  { src: "/projects/frostbloom/07-upgrade-hover.webp", width: 1600, height: 900 },
  { src: "/projects/frostbloom/02-monarch.webp", width: 1600, height: 900 },
  { src: "/projects/frostbloom/03-sunrise.webp", width: 1600, height: 900 },
] as const;

export const projectJournals = [
  { projectId: "blank-personal-site", articles: ["dev-log-01", "dev-log-02"] },
  { projectId: "cloudherd", articles: ["cloudherd-log"] },
  { projectId: "frostbloom", articles: ["frostbloom-log"] },
];

export const projectEntries = [
  {
    id: "blank-personal-site",
    title: "个人网站 · 多主题与多语言",
    type: "个人网站",
    line: "web",
    status: "持续更新",
    summary: "从 Blank 出发，让黑白阅读、樱色档案、工业风与明日方舟四套界面共用内容、语言和交互。项目案例记录设计取舍、共享架构与验证过程。",
    details: ["四套主题与四种语言", "共享内容、偏好与页面生命周期", "真实截图、源码导览与验证记录"],
    url: personalSiteShowcaseUrl,
    linkKey: "projects.caseStudy",
    image: { ...personalSitePreview, alt: "Blank 主题首页截图：白底黑字的大标题 Blank Space、简介与文章入口" },
    gallery: [
      { ...personalSiteGallery[6], label: "Blank 主题 · 首页", meta: "浅色 · 1440×960 · 2026-11-28 截图", alt: "Blank 主题首页截图：白底黑字的大标题 Blank Space、简介与文章入口" },
      { ...personalSiteGallery[7], label: "Blank 主题 · 首页（深色）", meta: "深色 · 1440×960 · 2026-11-28 截图", alt: "Blank 主题首页的深色模式截图：黑底白字的大标题 Blank Space" },
      { ...personalSiteGallery[0], label: "Blank 主题 · 首页", meta: "浅色 · 1440×960 · 2026-10-31 截图", alt: "Blank 主题首页截图：白底黑字的大标题 Blank Space、简介与文章入口" },
      { ...personalSiteGallery[1], label: "Blank 主题 · 首页（深色）", meta: "深色 · 1440×960 · 2026-10-31 截图", alt: "Blank 主题首页的深色模式截图：黑底白字的大标题 Blank Space" },
      { ...personalSiteGallery[2], label: "Blank 主题 · 作品页", meta: "浅色 · 1440×960 · 2026-10-31 截图", alt: "Blank 主题作品页截图：标题 Works 与个人网站项目条目" },
      { ...personalSiteGallery[3], label: "终末地工业风主题 · 首页", meta: "浅色 · 1440×960 · 2026-10-31 截图", alt: "终末地工业风主题首页截图：ARATAKI.BR 标题、黄色高亮标语与统计数字" },
      { ...personalSiteGallery[4], label: "Blank 主题 · 手机宽度", meta: "浅色 · 390×844 · 2026-10-31 截图", alt: "Blank 主题首页在手机宽度下的截图" },
      { ...personalSiteGallery[5], label: "终末地工业风主题 · 手机宽度", meta: "浅色 · 390×844 · 2026-10-31 截图", alt: "终末地工业风主题首页在手机宽度下的截图" },
    ],
  },
  {
    id: "cloudherd",
    title: "CLOUDHERD · 牧云",
    type: "天气模拟小游戏",
    line: "game",
    status: "可离线游玩",
    summary: "放手让 Claude 自由构思并用 Three.js 写成的单 HTML 文件天气放牧游戏。在干旱小岛“雀屿”扮演一阵风，聚云降雨、扑灭山火、避开集市、引雷点亮灯塔，走完一周七天。",
    details: [
      "单个约 1 MB HTML 文件，零外部素材，模型、贴图与 Web Audio 音效配乐全代码生成",
      "一周七天递进机制与自由天空模式，含 20 级成长、露珠货币与天气小铺",
      "支持中英文切换与键鼠 / 触屏操作，附 63 局全通的无头浏览器自动驾驶测试",
    ],
    url: cloudherdRepoUrl,
    linkKey: "projects.repository",
    image: { ...cloudherdPreview, alt: "CLOUDHERD 牧云标题画面：碧海环绕的干旱小岛雀屿、村庄、灯塔与飘浮云朵" },
    gallery: [
      { ...cloudherdGallery[0], label: "牧云 · 标题画面", meta: "实机 · 1600×900 · 2026-11-19 截图", alt: "CLOUDHERD 牧云标题画面：碧海环绕的干旱小岛雀屿、村庄、灯塔与飘浮云朵" },
      { ...cloudherdGallery[1], label: "周四晴集 · 中文界面", meta: "实机 · 1600×900 · 2026-11-19 截图", alt: "牧云简体中文游玩界面：周四晴集关卡，正在给农田降雨并避开广场集市" },
      { ...cloudherdGallery[2], label: "周二田忙 · 聚云与彩虹", meta: "实机 · 1600×900 · 2026-11-19 截图", alt: "周二田忙实机画面：画面中央的风环正在聚云，雨云浇灌农田并在小河上方出现彩虹" },
      { ...cloudherdGallery[3], label: "周三山火 · 低语林灭火", meta: "实机 · 1600×900 · 2026-11-19 截图", alt: "周三山火实机画面：低语林起火冒烟，雨云正在扑火，空中飘过一朵金色云" },
      { ...cloudherdGallery[4], label: "周五雷云 · 避雷针与灯塔", meta: "实机 · 1600×900 · 2026-11-19 截图", alt: "周五雷云实机画面：深灰色雷云向带闪电标记的避雷针劈下闪电，为右侧灯塔充能" },
      { ...cloudherdGallery[5], label: "周日祈雨节 · 大雨降临", meta: "实机 · 1600×900 · 2026-11-19 截图", alt: "周日祈雨节实机画面：装满雨桶后全岛迎来大雨，雀屿草地一片翠绿" },
    ],
  },
  {
    id: "frostbloom",
    title: "FROSTBLOOM · 霜华",
    type: "FPS 肉鸽小游戏",
    line: "game",
    status: "可离线游玩",
    summary: "用 Three.js 写成的单 HTML 文件第一人称射击肉鸽游戏。在冰卫星“维尔”的红隼站迎战六波活体晶体与首领“晶王”，靠热量与余烬循环、技能模块和 54 张卡牌撑到日出。",
    details: [
      "单个约 1 MB HTML 文件，零外部素材，场景、枪械、着色器与音频全代码生成",
      "三把武器、四个可升级技能模块、54 张含“契约”代价的卡牌与八种波次异象",
      "简单 / 普通 / 困难三档难度，支持中英文切换，附无头 Chrome 机器人平衡测试",
    ],
    url: frostbloomRepoUrl,
    linkKey: "projects.repository",
    image: { ...frostbloomPreview, alt: "FROSTBLOOM 霜华标题画面：极夜极光下的冰卫星红隼站、反应堆光柱与三档难度选项" },
    gallery: [
      { ...frostbloomGallery[0], label: "霜华 · 标题画面", meta: "实机 · 1600×900 · 2026-11-14 截图", alt: "FROSTBLOOM 霜华标题画面：极夜极光下的冰卫星红隼站、反应堆光柱与三档难度选项" },
      { ...frostbloomGallery[1], label: "第一波晶潮 · 中文界面", meta: "实机 · 1600×900 · 2026-11-14 截图", alt: "霜华简体中文战斗界面：手持破冰者霰弹枪在停机坪迎战第一波晶潮" },
      { ...frostbloomGallery[2], label: "开局战术模块三选一", meta: "实机 · 1600×900 · 2026-11-14 截图", alt: "开局 E 键技能模块选择界面：静滞脉冲、热能炸药与余烬哨戒炮三选一" },
      { ...frostbloomGallery[3], label: "补给舱 · 肉鸽卡牌选择", meta: "实机 · 1600×900 · 2026-11-14 截图", alt: "补给舱肉鸽选卡界面：稀有铝热弹、传说反馈回路与契约玻璃大炮同屏三选一" },
      { ...frostbloomGallery[4], label: "最终波首领战 · 晶王", meta: "实机 · 1600×900 · 2026-11-14 截图", alt: "最终波首领战画面：手持红隼-9 脉冲卡宾枪迎战半空紫晶首领晶王与地面预警圈" },
      { ...frostbloomGallery[5], label: "熬到日出 · 守夜通关", meta: "实机 · 1600×900 · 2026-11-14 截图", alt: "击败首领后的日出通关画面：暖色晨光照亮红隼站，冰原晶噬体尽数碎裂" },
    ],
  },
] as const;
