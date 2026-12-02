import * as profile from "@/core/data/profile";
import * as projects from "@/core/data/projects";
import { games } from "@/core/data/games";
import { getFavoriteCharacters } from "@/core/data/characters";
import { animeListUrl, genreNames, getCollectionAnimes, getFavoriteAnimes } from "@/core/data/animes";
import { manga, movies, tv } from "@/core/data/collection";
import { checkGames, gameGenres, linkFavoriteGames, localizeGames } from "@/core/content/select-games.mjs";
import { buildCollection, checkWorks } from "@/core/content/select-collection.mjs";

// Theme-independent content. Stable keys and URLs are shared by every locale.
checkGames(games);
checkWorks(manga, "manga");
checkWorks(movies, "movies");
checkWorks(tv, "tv");
// Favorite games get their link from the shelf entry with the same key, in every language.
const linked = <T extends { favoriteGames: readonly { key: string }[] }>(content: T) => ({ ...content, favoriteGames: linkFavoriteGames(content.favoriteGames, games) });
const zh = linked({ ...profile, ...projects, gameShelf: localizeGames(games, "zh-CN"), animeFavorites: getFavoriteAnimes("zh-CN"), animeListUrl });

const zhTW = linked({
  gameShelf: localizeGames(games, "zh-TW"),
  animeFavorites: getFavoriteAnimes("zh-TW"),
  animeListUrl,
  profileIdentity: {
    displayName: "荒瀧旭",
    alias: profile.profileIdentity.alias,
    handle: "PROFILE / 個人檔案",
    siteName: "Blank Space",
    bio: "我是荒瀧旭，也可以叫我 Nero。喜歡收集動漫與遊戲周邊，關注 AI 和電腦技術；平時學習程式設計，鑽研動畫、建模與不同的遊戲引擎。",
    intro: "喜歡收集動漫與遊戲周邊，關注 AI 和電腦技術；平時學習程式設計，鑽研動畫、建模與不同的遊戲引擎。",
  },
  profileStatus: ["使用語言：中文（國語）、日語、英語、西班牙語", "掌握多種程式語言", "正在學習如何用 AI 協助開發", "關注遊戲產業的新趨勢"],
  profileTech: [
    { key: "unity", name: "Unity3D", note: "遊戲製作 / 互動邏輯" },
    { key: "blender", name: "Blender", note: "動畫製作 / 場景建模" },
    { key: "unreal", name: "UE5", note: "進階遊戲開發" },
    { key: "godot", name: "Godot", note: "小型遊戲開發" },
    { key: "rpgmaker", name: "RPG Maker MZ", note: "傳統 RPG 遊戲製作" },
    { key: "vscode", name: "Visual Studio Code", note: "日常程式碼編輯器" },
  ],
  favoriteGames: [
    { key: "rdr2", title: "碧血狂殺 2", subtitle: "Red Dead Redemption 2" },
    { key: "tsushima", title: "對馬戰鬼", subtitle: "Ghost of Tsushima" },
    { key: "yotei", title: "羊蹄山戰鬼", subtitle: "Ghost of Yōtei" },
    { key: "manosaba", title: "魔法少女的魔女審判", subtitle: "視覺小說 / 角色與視覺靈感" },
  ],
  xpFavorites: getFavoriteCharacters("zh-TW"),
  currentSignals: [
    { label: "正在做", text: "邊學邊研究 AI、軟體開發和遊戲製作" },
    { label: "接下來", text: "把學習筆記、專案進度和日常陸續寫進網站" },
    { label: "網站規劃", text: "在現有四套主題的基礎上持續精進細節，補充文章與收藏" },
  ],
  projectTechLines: [
    { key: "web", label: "Web", note: "個人網站 / 頁面與互動" },
    { key: "game", label: "遊戲", note: "Three.js / 瀏覽器單檔小遊戲" },
  ],
  projectEntries: [
    {
      id: "blank-personal-site", title: "個人網站 · 多主題與多語言", type: "個人網站", line: "web", status: "持續更新",
      summary: "從 Blank 出發，讓黑白閱讀、櫻色檔案、工業風與明日方舟四套介面共用內容、語言和互動。專案案例記錄設計取捨、共用架構與驗證過程。",
      details: ["四套主題與四種語言", "共用內容、偏好與頁面生命週期", "實際截圖、原始碼導覽與驗證紀錄"],
      url: projects.personalSiteShowcaseUrl,
      linkKey: "projects.caseStudy",
      image: { ...projects.personalSitePreview, alt: "Blank 主題首頁截圖：白底黑字的大標題 Blank Space、簡介與文章入口" },
      gallery: [
        { ...projects.personalSiteGallery[6], label: "Blank 主題 · 首頁", meta: "淺色 · 1440×960 · 2026-11-28 截圖", alt: "Blank 主題首頁截圖：白底黑字的大標題 Blank Space、簡介與文章入口" },
        { ...projects.personalSiteGallery[7], label: "Blank 主題 · 首頁（深色）", meta: "深色 · 1440×960 · 2026-11-28 截圖", alt: "Blank 主題首頁的深色模式截圖：黑底白字的大標題 Blank Space" },
        { ...projects.personalSiteGallery[0], label: "Blank 主題 · 首頁", meta: "淺色 · 1440×960 · 2026-10-31 截圖", alt: "Blank 主題首頁截圖：白底黑字的大標題 Blank Space、簡介與文章入口" },
        { ...projects.personalSiteGallery[1], label: "Blank 主題 · 首頁（深色）", meta: "深色 · 1440×960 · 2026-10-31 截圖", alt: "Blank 主題首頁的深色模式截圖：黑底白字的大標題 Blank Space" },
        { ...projects.personalSiteGallery[2], label: "Blank 主題 · 作品頁", meta: "淺色 · 1440×960 · 2026-10-31 截圖", alt: "Blank 主題作品頁截圖：標題 Works 與個人網站專案條目" },
        { ...projects.personalSiteGallery[3], label: "終末地工業風主題 · 首頁", meta: "淺色 · 1440×960 · 2026-10-31 截圖", alt: "終末地工業風主題首頁截圖：ARATAKI.BR 標題、黃色醒目標語與統計數字" },
        { ...projects.personalSiteGallery[4], label: "Blank 主題 · 手機寬度", meta: "淺色 · 390×844 · 2026-10-31 截圖", alt: "Blank 主題首頁在手機寬度下的截圖" },
        { ...projects.personalSiteGallery[5], label: "終末地工業風主題 · 手機寬度", meta: "淺色 · 390×844 · 2026-10-31 截圖", alt: "終末地工業風主題首頁在手機寬度下的截圖" },
      ],
    },
    {
      id: "cloudherd", title: "CLOUDHERD · 牧雲", type: "天氣模擬小遊戲", line: "game", status: "可離線遊玩",
      summary: "放手讓 Claude 自由構思並用 Three.js 寫成的單一 HTML 檔天氣放牧遊戲。在乾旱小島「雀嶼」扮演一陣風，聚雲降雨、撲滅山火、避開市集、引雷點亮燈塔，走完一週七天。",
      details: [
        "單一約 1 MB HTML 檔案，零外部素材，模型、貼圖與 Web Audio 音效配樂全程式碼生成",
        "一週七天遞進機制與自由天空模式，含 20 級成長、露珠貨幣與天氣小舖",
        "支援中英文切換與鍵盤滑鼠／觸控操作，附 63 局全數破關的無頭瀏覽器自動駕駛測試",
      ],
      url: projects.cloudherdRepoUrl,
      linkKey: "projects.repository",
      image: { ...projects.cloudherdPreview, alt: "CLOUDHERD 牧雲標題畫面：碧海環繞的乾旱小島雀嶼、村莊、燈塔與飄浮雲朵" },
      gallery: [
        { ...projects.cloudherdGallery[0], label: "牧雲 · 標題畫面", meta: "遊戲畫面 · 1600×900 · 2026-11-19 截圖", alt: "CLOUDHERD 牧雲標題畫面：碧海環繞的乾旱小島雀嶼、村莊、燈塔與飄浮雲朵" },
        { ...projects.cloudherdGallery[1], label: "週四晴集 · 中文介面", meta: "遊戲畫面 · 1600×900 · 2026-11-19 截圖", alt: "牧雲中文遊玩介面：週四晴集關卡，正在幫農田降雨並避開廣場市集" },
        { ...projects.cloudherdGallery[2], label: "週二田忙 · 聚雲與彩虹", meta: "遊戲畫面 · 1600×900 · 2026-11-19 截圖", alt: "週二田忙遊戲畫面：畫面中央的風環正在聚雲，雨雲澆灌農田並在小河上方出現彩虹" },
        { ...projects.cloudherdGallery[3], label: "週三山火 · 低語林滅火", meta: "遊戲畫面 · 1600×900 · 2026-11-19 截圖", alt: "週三山火遊戲畫面：低語林起火冒煙，雨雲正在撲火，空中飄過一朵金色雲" },
        { ...projects.cloudherdGallery[4], label: "週五雷雲 · 避雷針與燈塔", meta: "遊戲畫面 · 1600×900 · 2026-11-19 截圖", alt: "週五雷雲遊戲畫面：深灰色雷雲向帶閃電標記的避雷針劈下閃電，為右側燈塔充能" },
        { ...projects.cloudherdGallery[5], label: "週日祈雨節 · 大雨降臨", meta: "遊戲畫面 · 1600×900 · 2026-11-19 截圖", alt: "週日祈雨節遊戲畫面：裝滿雨桶後全島迎來大雨，雀嶼草地一片翠綠" },
      ],
    },
    {
      id: "frostbloom", title: "FROSTBLOOM · 霜華", type: "FPS Roguelike 小遊戲", line: "game", status: "可離線遊玩",
      summary: "用 Three.js 寫成的單一 HTML 檔第一人稱射擊 Roguelike 遊戲。在冰衛星「維爾」的紅隼站迎戰六波活體晶體與首領「晶王」，靠熱量與餘燼循環、技能模組和 54 張卡牌撐到日出。",
      details: [
        "單一約 1 MB HTML 檔案，零外部素材，場景、槍械、著色器與音效配樂全程式碼生成",
        "三把武器、四個可升級技能模組、54 張含「契約」代價的卡牌與八種波次異象",
        "簡單／普通／困難三種難度，支援中英文切換，附無頭 Chrome 機器人平衡測試",
      ],
      url: projects.frostbloomRepoUrl,
      linkKey: "projects.repository",
      image: { ...projects.frostbloomPreview, alt: "FROSTBLOOM 霜華標題畫面：極夜極光下的冰衛星紅隼站、反應爐光柱與三種難度選項" },
      gallery: [
        { ...projects.frostbloomGallery[0], label: "霜華 · 標題畫面", meta: "遊戲畫面 · 1600×900 · 2026-11-14 截圖", alt: "FROSTBLOOM 霜華標題畫面：極夜極光下的冰衛星紅隼站、反應爐光柱與三種難度選項" },
        { ...projects.frostbloomGallery[1], label: "第一波晶潮 · 中文介面", meta: "遊戲畫面 · 1600×900 · 2026-11-14 截圖", alt: "霜華中文戰鬥介面：手持破冰者霰彈槍在停機坪迎戰第一波晶潮" },
        { ...projects.frostbloomGallery[2], label: "開局戰術模組三選一", meta: "遊戲畫面 · 1600×900 · 2026-11-14 截圖", alt: "開局 E 鍵技能模組選擇介面：靜滯脈衝、熱能炸藥與餘燼哨戒砲三選一" },
        { ...projects.frostbloomGallery[3], label: "補給艙 · 卡牌構築選擇", meta: "遊戲畫面 · 1600×900 · 2026-11-14 截圖", alt: "補給艙 Roguelike 選卡介面：稀有鋁熱彈、傳說回饋迴路與契約玻璃大砲同畫面三選一" },
        { ...projects.frostbloomGallery[4], label: "最終波首領戰 · 晶王", meta: "遊戲畫面 · 1600×900 · 2026-11-14 截圖", alt: "最終波首領戰畫面：手持紅隼-9 脈衝卡賓槍迎戰半空紫晶首領晶王與地面預警圈" },
        { ...projects.frostbloomGallery[5], label: "熬到日出 · 守夜破關", meta: "遊戲畫面 · 1600×900 · 2026-11-14 截圖", alt: "擊敗首領後的日出破關畫面：暖色晨光照亮紅隼站，冰原晶噬體盡數碎裂" },
      ],
    },
  ],
} as const);

const ja = linked({
  gameShelf: localizeGames(games, "ja"),
  animeFavorites: getFavoriteAnimes("ja"),
  animeListUrl,
  profileIdentity: {
    displayName: "荒滝旭",
    alias: profile.profileIdentity.alias,
    handle: "PROFILE / プロフィール",
    siteName: "Blank Space",
    bio: "荒滝旭です。Nero とも呼ばれています。アニメやゲームのグッズ集めが好きで、AI やパソコンの技術にも関心があります。プログラミングを学びながら、アニメーション、モデリング、さまざまなゲームエンジンを探究しています。",
    intro: "アニメやゲームのグッズ集めが好きで、AI やパソコンの技術にも関心があります。プログラミングを学びながら、アニメーション、モデリング、さまざまなゲームエンジンを探究しています。",
  },
  profileStatus: ["使用言語：中国語（標準語・普通話）、日本語、英語、スペイン語", "複数のプログラミング言語を習得", "AI を開発に活用する方法を学習中", "これからのゲーム業界の動向を追っている"],
  profileTech: [
    { key: "unity", name: "Unity3D", note: "ゲーム制作 / インタラクションのロジック" },
    { key: "blender", name: "Blender", note: "アニメーション制作 / シーンのモデリング" },
    { key: "unreal", name: "UE5", note: "本格的なゲーム開発" },
    { key: "godot", name: "Godot", note: "小規模ゲーム開発" },
    { key: "rpgmaker", name: "RPG Maker MZ", note: "王道 RPG 制作" },
    { key: "vscode", name: "Visual Studio Code", note: "普段使いのコードエディタ" },
  ],
  favoriteGames: [
    { key: "rdr2", title: "レッド・デッド・リデンプション2", subtitle: "Red Dead Redemption 2" },
    { key: "tsushima", title: "ゴースト・オブ・ツシマ", subtitle: "Ghost of Tsushima" },
    { key: "yotei", title: "ゴースト・オブ・ヨウテイ", subtitle: "Ghost of Yōtei" },
    { key: "manosaba", title: "魔法少女ノ魔女裁判", subtitle: "ビジュアルノベル / キャラクターとデザインの着想" },
  ],
  xpFavorites: getFavoriteCharacters("ja"),
  currentSignals: [
    { label: "いま", text: "AI、ソフトウェア開発、ゲーム制作を学びながら試しています" },
    { label: "これから", text: "学習ノートや制作の進捗、日々の記録をサイトに足していきます" },
    { label: "サイトについて", text: "4つのテーマをベースに細部を磨きつつ、記事やコレクションを増やしていきます" },
  ],
  projectTechLines: [
    { key: "web", label: "Web", note: "個人サイト / ページとインタラクション" },
    { key: "game", label: "ゲーム", note: "Three.js / 単一 HTML のブラウザゲーム" },
  ],
  projectEntries: [
    {
      id: "blank-personal-site", title: "個人サイト · テーマと言語の切り替え", type: "個人サイト", line: "web", status: "継続更新中",
      summary: "Blank を出発点に、モノクロ、桜色の記録、工業風、アークナイツの4つのテーマでコンテンツ、言語、操作を共有。設計上の判断、共通アーキテクチャ、検証の過程を事例としてまとめています。",
      details: ["4つのテーマと4つの言語", "コンテンツ・設定・ページのライフサイクルを共有", "実際の画面、ソースコード案内、検証記録"],
      url: projects.personalSiteShowcaseUrl,
      linkKey: "projects.caseStudy",
      image: { ...projects.personalSitePreview, alt: "Blank テーマのホーム画面：白地に黒の大きな見出し Blank Space、紹介文と記事への入口" },
      gallery: [
        { ...projects.personalSiteGallery[6], label: "Blank テーマ · ホーム", meta: "ライト · 1440×960 · 2026-11-28 撮影", alt: "Blank テーマのホーム画面：白地に黒の大きな見出し Blank Space、紹介文と記事への入口" },
        { ...projects.personalSiteGallery[7], label: "Blank テーマ · ホーム（ダーク）", meta: "ダーク · 1440×960 · 2026-11-28 撮影", alt: "Blank テーマのホーム画面（ダークモード）：黒地に白の大きな見出し Blank Space" },
        { ...projects.personalSiteGallery[0], label: "Blank テーマ · ホーム", meta: "ライト · 1440×960 · 2026-10-31 撮影", alt: "Blank テーマのホーム画面：白地に黒の大きな見出し Blank Space、紹介文と記事への入口" },
        { ...projects.personalSiteGallery[1], label: "Blank テーマ · ホーム（ダーク）", meta: "ダーク · 1440×960 · 2026-10-31 撮影", alt: "Blank テーマのホーム画面（ダークモード）：黒地に白の大きな見出し Blank Space" },
        { ...projects.personalSiteGallery[2], label: "Blank テーマ · 制作ページ", meta: "ライト · 1440×960 · 2026-10-31 撮影", alt: "Blank テーマの制作ページ：見出し Works と個人サイトのプロジェクト項目" },
        { ...projects.personalSiteGallery[3], label: "エンドフィールド・インダストリアル · ホーム", meta: "ライト · 1440×960 · 2026-10-31 撮影", alt: "エンドフィールド・インダストリアルテーマのホーム画面：ARATAKI.BR の見出し、黄色で強調したキャッチコピーと数字" },
        { ...projects.personalSiteGallery[4], label: "Blank テーマ · スマートフォン幅", meta: "ライト · 390×844 · 2026-10-31 撮影", alt: "スマートフォン幅で表示した Blank テーマのホーム画面" },
        { ...projects.personalSiteGallery[5], label: "エンドフィールド・インダストリアル · スマートフォン幅", meta: "ライト · 390×844 · 2026-10-31 撮影", alt: "スマートフォン幅で表示したエンドフィールド・インダストリアルテーマのホーム画面" },
      ],
    },
    {
      id: "cloudherd", title: "CLOUDHERD · 牧雲", type: "天気シミュレーション", line: "game", status: "オフラインで遊べる",
      summary: "Claude に発想を任せて Three.js で作った単一 HTML の天気放牧ゲーム。干ばつの小島「雀嶼」で一陣の風になり、雲を集めて雨を降らせ、山火事を消し、市場を避け、雷雲で灯台に明かりを灯しながら一週間を過ごします。",
      details: [
        "約1 MB の単一 HTML ファイル。モデル・テクスチャ・Web Audio の効果音と音楽まで外部素材ゼロでコード生成",
        "7日間の段階的なギミックとフリースカイモード、20レベルの成長・露通貨・天気ショップを搭載",
        "英語／中国語切替とマウス・タッチ操作に対応。全63回クリアのヘッドレス自動運転テスト付き",
      ],
      url: projects.cloudherdRepoUrl,
      linkKey: "projects.repository",
      image: { ...projects.cloudherdPreview, alt: "CLOUDHERD 牧雲のタイトル画面：青い海に囲まれた雀嶼、村、灯台と浮かぶ雲" },
      gallery: [
        { ...projects.cloudherdGallery[0], label: "牧雲 · タイトル画面", meta: "実機 · 1600×900 · 2026-11-19 撮影", alt: "CLOUDHERD 牧雲のタイトル画面：青い海に囲まれた雀嶼、村、灯台と浮かぶ雲" },
        { ...projects.cloudherdGallery[1], label: "木曜・晴れの市 · 中国語 UI", meta: "実機 · 1600×900 · 2026-11-19 撮影", alt: "木曜の市場ステージの中国語 UI：広場の市場を避けながら畑に雨を降らせる場面" },
        { ...projects.cloudherdGallery[2], label: "火曜・農繁期 · 雲集めと虹", meta: "実機 · 1600×900 · 2026-11-19 撮影", alt: "火曜の実機画面：中央の風リングで雲を集め、雨雲の下に虹が出ている場面" },
        { ...projects.cloudherdGallery[3], label: "水曜・山火事 · 鎮火", meta: "実機 · 1600×900 · 2026-11-19 撮影", alt: "水曜の実機画面：ささやきの森の山火事を雨雲で消火しつつ金色の雲が飛来する場面" },
        { ...projects.cloudherdGallery[4], label: "金曜・雷雲 · 避雷針と灯台", meta: "実機 · 1600×900 · 2026-11-19 撮影", alt: "金曜の実機画面：雷雲を避雷針の上に留めて稲妻を受け止め、灯台を充電する場面" },
        { ...projects.cloudherdGallery[5], label: "日曜・雨乞い祭り · 大雨", meta: "実機 · 1600×900 · 2026-11-19 撮影", alt: "日曜の実機画面：雨樽を満たして島全体に大雨が降り、雀嶼が緑を取り戻した場面" },
      ],
    },
    {
      id: "frostbloom", title: "FROSTBLOOM · 霜華", type: "FPS ローグライク", line: "game", status: "オフラインで遊べる",
      summary: "Three.js で作った単一 HTML の一人称シューティング・ローグライク。氷衛星「ヴェール」のケストレル基地で6波の結晶体とボス「モナーク」を退け、熱量と残り火の循環・スキルモジュール・54枚のカードで夜明けまで守り抜きます。",
      details: [
        "約1 MB の単一 HTML ファイル。マップ・銃器・シェーダー・効果音と音楽まで外部素材ゼロでコード生成",
        "3種類の武器、強化可能な4つのスキルモジュール、代償付きの「契約」を含む54枚のカードと8種の異変",
        "イージー／ノーマル／ハードの3段階の難易度と英中切替に対応。ヘッドレス Chrome のボットによるバランス検証付き",
      ],
      url: projects.frostbloomRepoUrl,
      linkKey: "projects.repository",
      image: { ...projects.frostbloomPreview, alt: "FROSTBLOOM 霜華のタイトル画面：オーロラの下のケストレル基地、反応炉の光柱と難易度選択" },
      gallery: [
        { ...projects.frostbloomGallery[0], label: "霜華 · タイトル画面", meta: "実機 · 1600×900 · 2026-11-14 撮影", alt: "FROSTBLOOM 霜華のタイトル画面：オーロラの下のケストレル基地、反応炉の光柱と難易度選択" },
        { ...projects.frostbloomGallery[1], label: "第1波 · 中国語戦闘 UI", meta: "実機 · 1600×900 · 2026-11-14 撮影", alt: "第1波の中国語戦闘画面：ショットガン Breaker を構えて結晶体を迎え撃つ場面" },
        { ...projects.frostbloomGallery[2], label: "開幕の戦術モジュール選択", meta: "実機 · 1600×900 · 2026-11-14 撮影", alt: "E キーに装備するスキルモジュールを3択から選ぶ画面" },
        { ...projects.frostbloomGallery[3], label: "補給ポッド · ローグライクカード", meta: "実機 · 1600×900 · 2026-11-14 撮影", alt: "補給ポッドのカード選択画面：レア・レジェンダリー・契約の3枚とリロールボタン" },
        { ...projects.frostbloomGallery[4], label: "最終波ボス戦 · モナーク", meta: "実機 · 1600×900 · 2026-11-14 撮影", alt: "最終波のボス戦画面：パルスカービン Kestrel-9 を構えてモナークと対峙する場面" },
        { ...projects.frostbloomGallery[5], label: "夜明け · クリア画面", meta: "実機 · 1600×900 · 2026-11-14 撮影", alt: "ボス撃破後の夜明け画面：朝日がケストレル基地を照らし結晶体が砕け散る場面" },
      ],
    },
  ],
} as const);

const en = linked({
  gameShelf: localizeGames(games, "en"),
  animeFavorites: getFavoriteAnimes("en"),
  animeListUrl,
  profileIdentity: {
    displayName: "Asahi Arataki",
    alias: profile.profileIdentity.alias,
    handle: "PERSONAL PROFILE",
    siteName: "Blank Space",
    bio: "I'm Asahi Arataki, also known as Nero. I collect anime and game merchandise and enjoy learning about AI and computer technology. I'm studying programming and exploring animation, modeling, and different game engines.",
    intro: "I collect anime and game merchandise and enjoy learning about AI and computer technology. I'm studying programming and exploring animation, modeling, and different game engines.",
  },
  profileStatus: ["Languages: Mandarin Chinese, Japanese, English, and Spanish", "Proficient in multiple programming languages", "Learning how to use AI to assist development", "Exploring future trends in gaming"],
  profileTech: [
    { key: "unity", name: "Unity3D", note: "Game creation / Interaction logic" },
    { key: "blender", name: "Blender", note: "Animation / Scene modeling" },
    { key: "unreal", name: "UE5", note: "Advanced game development" },
    { key: "godot", name: "Godot", note: "Small-scale game development" },
    { key: "rpgmaker", name: "RPG Maker MZ", note: "Traditional RPG creation" },
    { key: "vscode", name: "Visual Studio Code", note: "Daily code editor" },
  ],
  favoriteGames: [
    { key: "rdr2", title: "Red Dead Redemption 2", subtitle: "Action & RPG" },
    { key: "tsushima", title: "Ghost of Tsushima", subtitle: "Action & RPG" },
    { key: "yotei", title: "Ghost of Yōtei", subtitle: "Action & RPG" },
    { key: "manosaba", title: "Magical Girl Witch Trials", subtitle: "Visual novel / Character and visual inspiration" },
  ],
  xpFavorites: getFavoriteCharacters("en"),
  currentSignals: [
    { label: "Now", text: "Learning and experimenting with AI, software development, and game making" },
    { label: "Next", text: "Sharing study notes, project progress, and everyday entries on the site" },
    { label: "Site plans", text: "Refining the four themes and adding more articles and collection entries" },
  ],
  projectTechLines: [
    { key: "web", label: "Web", note: "Personal website / Pages and interactions" },
    { key: "game", label: "Games", note: "Three.js / Single-file browser games" },
  ],
  projectEntries: [
    {
      id: "blank-personal-site", title: "Personal website · Themes and languages", type: "Personal Website", line: "web", status: "Ongoing",
      summary: "Built from Blank, with monochrome, Sakura Archive, industrial, and Arknights interfaces sharing content, languages, and behavior. The case study documents design decisions, the shared architecture, and validation.",
      details: ["Four themes and four languages", "Shared content, preferences, and page lifecycle", "Real screenshots, source tour, and validation records"],
      url: projects.personalSiteShowcaseUrl,
      linkKey: "projects.caseStudy",
      image: { ...projects.personalSitePreview, alt: "Blank theme homepage: the large black-on-white title Blank Space, a short intro, and the way into the journal" },
      gallery: [
        { ...projects.personalSiteGallery[6], label: "Blank theme · Home", meta: "Light · 1440×960 · captured 2026-11-28", alt: "Blank theme homepage: the large black-on-white title Blank Space, a short intro, and the way into the journal" },
        { ...projects.personalSiteGallery[7], label: "Blank theme · Home (dark)", meta: "Dark · 1440×960 · captured 2026-11-28", alt: "Blank theme homepage in dark mode: the large white-on-black title Blank Space" },
        { ...projects.personalSiteGallery[0], label: "Blank theme · Home", meta: "Light · 1440×960 · captured 2026-10-31", alt: "Blank theme homepage: the large black-on-white title Blank Space, a short intro, and the way into the journal" },
        { ...projects.personalSiteGallery[1], label: "Blank theme · Home (dark)", meta: "Dark · 1440×960 · captured 2026-10-31", alt: "Blank theme homepage in dark mode: the large white-on-black title Blank Space" },
        { ...projects.personalSiteGallery[2], label: "Blank theme · Works page", meta: "Light · 1440×960 · captured 2026-10-31", alt: "Blank theme Works page: the title Works and the personal website project entry" },
        { ...projects.personalSiteGallery[3], label: "Endfield Industrial theme · Home", meta: "Light · 1440×960 · captured 2026-10-31", alt: "Endfield Industrial theme homepage: the ARATAKI.BR title, a yellow-highlighted tagline, and figures" },
        { ...projects.personalSiteGallery[4], label: "Blank theme · Phone width", meta: "Light · 390×844 · captured 2026-10-31", alt: "Blank theme homepage at phone width" },
        { ...projects.personalSiteGallery[5], label: "Endfield Industrial theme · Phone width", meta: "Light · 390×844 · captured 2026-10-31", alt: "Endfield Industrial theme homepage at phone width" },
      ],
    },
    {
      id: "cloudherd", title: "CLOUDHERD", type: "Weather Simulation", line: "game", status: "Playable offline",
      summary: "A single-file Three.js weather-herding game designed freely by Claude. Play as a young wind over drought-struck Wrenholm—gathering clouds, watering crops, dousing wildfires, steering rain around the fair, and lighting the lighthouse across seven days.",
      details: [
        "One ~1 MB HTML file with zero external assets—island, clouds, shaders, and Web Audio sound all generated in code",
        "Seven-day progression plus Free Sky sandbox, 20 levels, dewdrops, and the Weather Shop",
        "English and Chinese UI, mouse and touch support, verified across 63 passing headless autopilot runs",
      ],
      url: projects.cloudherdRepoUrl,
      linkKey: "projects.repository",
      image: { ...projects.cloudherdPreview, alt: "CLOUDHERD title screen showing the island of Wrenholm, lighthouse, village, and drifting clouds" },
      gallery: [
        { ...projects.cloudherdGallery[0], label: "CLOUDHERD · Title screen", meta: "In-game · 1600×900 · captured 2026-11-19", alt: "CLOUDHERD title screen showing the island of Wrenholm, lighthouse, village, and drifting clouds" },
        { ...projects.cloudherdGallery[1], label: "Thursday Fair · Chinese UI", meta: "In-game · 1600×900 · captured 2026-11-19", alt: "CLOUDHERD Chinese interface on Thursday, watering fields while keeping rain off the village fair" },
        { ...projects.cloudherdGallery[2], label: "Tuesday Fields · Gathering & rainbow", meta: "In-game · 1600×900 · captured 2026-11-19", alt: "Tuesday gameplay showing the cloud gathering ring, rain over crops, and a rainbow over the river" },
        { ...projects.cloudherdGallery[3], label: "Wednesday · Whisperwood wildfire", meta: "In-game · 1600×900 · captured 2026-11-19", alt: "Wednesday gameplay showing rain dousing a wildfire in Whisperwood while a golden cloud drifts in" },
        { ...projects.cloudherdGallery[4], label: "Friday · Thunderheads & rods", meta: "In-game · 1600×900 · captured 2026-11-19", alt: "Friday gameplay showing a thunderhead striking a marked lightning rod to charge the lighthouse" },
        { ...projects.cloudherdGallery[5], label: "Sunday · The Great Rain", meta: "In-game · 1600×900 · captured 2026-11-19", alt: "Sunday Rain Festival finale with rain pouring across green Wrenholm" },
      ],
    },
    {
      id: "frostbloom", title: "FROSTBLOOM", type: "FPS Roguelike", line: "game", status: "Playable offline",
      summary: "A single-file Three.js first-person roguelike shooter set at Kestrel Station on the ice moon Vael. Hold off six crystal surges and The Monarch until sunrise with a heat-and-ember loop, skill modules, and a 54-card deck.",
      details: [
        "One ~1 MB HTML file with zero external assets—glacier arena, weapons, shaders, and audio all generated in code",
        "Three weapons, four upgradable skill modules, 54 cards including risk-reward Pacts, and eight surge anomalies",
        "Easy / Normal / Hard tiers, English and Chinese UI, tuned with headless Chrome bot balance runs",
      ],
      url: projects.frostbloomRepoUrl,
      linkKey: "projects.repository",
      image: { ...projects.frostbloomPreview, alt: "FROSTBLOOM title screen showing Kestrel Station under polar aurora, the glowing reactor beam, and difficulty tiers" },
      gallery: [
        { ...projects.frostbloomGallery[0], label: "FROSTBLOOM · Title screen", meta: "In-game · 1600×900 · captured 2026-11-14", alt: "FROSTBLOOM title screen showing Kestrel Station under polar aurora, the glowing reactor beam, and difficulty tiers" },
        { ...projects.frostbloomGallery[1], label: "Surge 1 · Chinese combat HUD", meta: "In-game · 1600×900 · captured 2026-11-14", alt: "FROSTBLOOM Chinese HUD during Surge 1 holding the Breaker scattergun" },
        { ...projects.frostbloomGallery[2], label: "Opening tactical module draft", meta: "In-game · 1600×900 · captured 2026-11-14", alt: "Opening draft picking an E-key tactical skill module from three choices" },
        { ...projects.frostbloomGallery[3], label: "Supply pod · Roguelike cards", meta: "In-game · 1600×900 · captured 2026-11-14", alt: "Supply pod card selection showing Rare, Legendary, and Pact cards with a reroll button" },
        { ...projects.frostbloomGallery[4], label: "Final surge · The Monarch", meta: "In-game · 1600×900 · captured 2026-11-14", alt: "Final surge boss battle facing The Monarch with the Kestrel-9 pulse carbine" },
        { ...projects.frostbloomGallery[5], label: "Sunrise · Night watch held", meta: "In-game · 1600×900 · captured 2026-11-14", alt: "Sunrise victory screen lighting up Kestrel Station after defeating The Monarch" },
      ],
    },
  ],
} as const);

type Locale = "zh-CN" | "zh-TW" | "ja" | "en";
type Content = typeof zh | typeof zhTW | typeof ja | typeof en;
// The Collection page's five shelves (select-collection.mjs), built once per language from the content above.
const shelved = <T extends Content>(locale: Locale, content: T) => ({
  ...content,
  collection: buildCollection({
    locale, gameShelf: content.gameShelf, favoriteKeys: content.favoriteGames.map((game) => game.key),
    animes: getCollectionAnimes(locale), works: { manga, movies, tv }, gameGenres, genreNames,
  }),
});
const byLocale = { "zh-CN": shelved("zh-CN", zh), "zh-TW": shelved("zh-TW", zhTW), ja: shelved("ja", ja), en: shelved("en", en) };

export function getSiteContent(locale: Locale) {
  return byLocale[locale] ?? byLocale["zh-CN"];
}
