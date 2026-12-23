# DexShuffle 产品文档 v1.0

> 本文档是 [`product.md`](../product.md) 的落地版产品规格，面向设计、前端、数据与 SEO 执行。文档中的数量、字段和示例均以本轮实际抓取的数据包为准。

| 项目 | 内容 |
|---|---|
| 文档版本 | v1.0 |
| 编写日期 | 2026-12-23 |
| 产品名 | DexShuffle |
| 站点类型 | 纯静态工具站，英文界面 |
| 首期范围 | 5 个页面 + 本地宝可梦数据包 + 图片资源 |
| 数据快照 | 2026-12-23，PokeAPI |
| 数据规模 | 1025 个图鉴种类、1351 个形态、18 个核心属性、2050 张 WebP 图片 |
| 部署域名 | `SITE_ORIGIN` 为部署参数，文档示例统一写作 `https://dexshuffle.example`；正式域名、站名、Logo 均不得包含 “Pokémon” |
| 本轮交付边界 | 产品文档、数据包、抓取/校验脚本；站点页面代码不在本轮范围内 |

---

## 1. 产品定义

### 1.1 一句话定位

**DexShuffle 是一个免费、免注册、纯静态、结果可分享的宝可梦随机工具站。**

首期用 5 个页面覆盖五类高频需求：随机抽一只、按条件抽一队、转盘做选择、人格测试、生成宝可梦风格名字。

### 1.2 目标用户与核心任务

| 用户 | 典型场景 | 对应页面 |
|---|---|---|
| 宝可梦玩家 | 随机选一只宝可梦来通关、孵蛋、对战或做挑战 | 首页、`/pokemon-generator/` |
| 内容创作者 / 主播 | 抽签决定下一只培养对象、做转盘节目效果 | 首页、`/pokemon-wheel-spinner/` |
| 群聊 / 课堂 / 朋友聚会 | 用转盘或随机结果做破冰、分组、小游戏 | 转盘、首页 |
| 泛二次元用户 | 做“你是哪只宝可梦”娱乐测试并分享 | `/which-pokemon-are-you/` |
| 起名需求用户 | 给自设、同人、游戏角色找宝可梦风格名字 | `/pokemon-name-generator/` |

### 1.3 范围

**In scope（首期必须做）**

- 5 个页面：`/`、`/pokemon-generator/`、`/pokemon-wheel-spinner/`、`/which-pokemon-are-you/`、`/pokemon-name-generator/`。
- 英文界面与英文正文；所有用户可见内容按英文定稿。
- 首页 1025 只全名单在构建时写进 HTML，不依赖前端异步渲染。
- 生成、筛选、转盘、测试、起名全部在浏览器本地完成；页面加载完成后不请求 PokeAPI 或任何第三方接口。
- 数据本地化：`data/` JSON + `public/images/` WebP 图片。
- 筛选条件、结果 ID、测试答案、名字种子写入 URL，可复制分享并还原。
- 首页及各工具页的 FAQ、页脚免责声明、内链、结构化数据。
- 按 KD 从低到高安排上线顺序。

**Out of scope（首期不做）**

- 账号、登录、收藏夹、云端保存、排行榜、评论。
- 后端接口、数据库、服务端随机。
- 单只宝可梦独立详情页（首期用首页 `?r={id}` 承载结果）。
- 对手已有的全部 9 个工具（属性克制表、队伍规划器、孵蛋计算器等）暂不做。
- 非英文界面、多语言切换。
- AI 生成名字、图片生成、官方立绘二次创作。
- 动态注入结果相关的结构化数据（避免被判定为垃圾结构化数据）。

### 1.4 成功指标

| 时间点 | 指标 | 目标 | 验证方式 |
|---|---|---|---|
| 上线 2 周 | 收录 | 5/5 页面被 Google 收录 | GSC「网页」逐页检查 |
| 上线 3–4 周 | 核心词排名 | `pokemon random generator` 有曝光，并进入前 20 | GSC 查询报告 |
| 上线 1 个月 | 页面停留 | 平均参与时长 > 60 秒 | GA4 / Plausible；对标第一名 ptgigi.com 约 6 秒 |
| 每次发布 | 性能 | 移动端 LCP < 2.5s；数据就绪后生成 < 100ms；CLS < 0.1 | Lighthouse + Performance 面板 |
| 每次发布 | 离线可生成 | 页面加载后生成/转盘/测试/起名零外部请求 | DevTools Network 过滤第三方域名 |
| 每次发布 | 随机公平 | 1000 次抽取的世代分布通过卡方检验 | 自动化脚本，见 §8.3 |
| 每次发布 | 内容与 SEO | 5 页均有 300–600+ 字有用文本；首页 HTML 含 1025 行名单；FAQ 分页专属且与 JSON-LD 一致（无跨页重复） | curl / 查看源代码 / Rich Results Test |

### 1.5 品牌与商标红线

- 站名固定为 **DexShuffle**；域名、站名、Logo 不得出现 “Pokémon”“Pokemon”“Pokedex” 字样，也不得使用精灵球、官方字体或官方 Logo 变形。
- 页面标题、正文、FAQ 中可以以描述性方式出现 “Pokémon”（如 `Random Pokémon Generator`），但不得让用户误以为这是官方产品。
- 所有页面页脚必须出现原文免责声明：

> Unofficial fan tool, not affiliated with The Pokémon Company / Nintendo.

- 数据来源标注：`Data updated December 23, 2026` + 链接到 `https://pokeapi.co/`。
- 生成的名字为原创组合，不宣称是官方名称；如与现有名称重合纯属巧合。
- 不在页面上使用“官方”“正版”“授权”等表述。

---

## 2. 信息架构与上线顺序

### 2.1 页面清单

| 上线顺序 | 路由 | 目标关键词 | KD | 优先级 | 页面角色 |
|---|---|---|---|---|---|
| 1 | `/` | pokemon random generator | 12.3 | P0 | 流量入口与转化核心，单只随机 + 全名单 |
| 2 | `/pokemon-wheel-spinner/` | pokemon wheel spinner | 16.0 | P1 | 视觉化转盘，差异化互动 |
| 3 | `/pokemon-generator/` | pokemon generator | 17.6 | P1 | 多维筛选 + 1/6/12 只 + 单格重抽 |
| 4 | `/which-pokemon-are-you/` | which pokemon are you | 24.6 | P2 | 10 题人格测试，强分享属性 |
| 5 | `/pokemon-name-generator/` | pokemon name generator | 39.3 | P2 | 起名工具，补足长尾与内容宽度 |

> 说明：`product.md` 的模块表按功能把 generator 放在第二位，但上线原则明确要求“按 KD 从低到高上线”，因此实际发布顺序以上表为准。

### 2.2 导航与内链

- **顶部导航**：左侧 DexShuffle 文字标；右侧 5 个链接：`Random`、`Generator`、`Wheel`、`Quiz`、`Name Generator`。当前页有 `aria-current="page"`。
- **移动端**：`< 768px` 时导航可横向滚动或折叠为菜单按钮；所有触控目标 ≥ 44×44px。
- **首页内链**：Hero 下方工具卡区域固定放 4 个内页入口（Wheel、Generator、Quiz、Name Generator），每张卡片含一句说明。
- **内页回链**：每个内页底部 “More Pokémon tools” 区域列出其余 4 个页面，保证无孤立页。
- **页脚**：三列——Tools（5 页）、Data（PokeAPI 链接、数据更新日期）、About（免责声明、隐私说明）。
- **面包屑**：首页无面包屑；内页为 `Home > {页面名}`，同时输出 `BreadcrumbList` JSON-LD。
- **URL 规范**：子页统一带尾斜杠（`/pokemon-generator/`）；静态托管需将无斜杠版本 301 到带斜杠版本。Canonical 始终指向不带查询参数的干净 URL。

---

## 3. 全局体验规范

### 3.1 视觉与设计 Token

- 风格：干净、明亮、卡片化，避免模仿官方宝可梦视觉体系；主色使用靛蓝，强调色使用琥珀色。
- 字体：不加载外部字体，使用系统字体栈。
- 断点：`360px`（最小支持）、`480px`、`768px`、`1024px`、`1280px`；内容最大宽度 `1120px`。
- 圆角：卡片 `20px`，控件 `12px`；阴影克制，避免重投影。

```css
:root {
  --color-bg: #f7f7fb;
  --color-surface: #ffffff;
  --color-text: #171a2b;
  --color-muted: #5b6078;
  --color-primary: #4f46e5;
  --color-primary-hover: #4338ca;
  --color-primary-contrast: #ffffff;
  --color-accent: #f59e0b;
  --color-border: #e4e6f0;
  --color-success: #15803d;
  --color-danger: #b91c1c;
  --radius-card: 20px;
  --radius-control: 12px;
  --shadow-card: 0 12px 32px rgba(23, 26, 43, 0.08);
  --font-sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
```

属性标签统一使用以下配色，正文与背景对比度满足 WCAG AA：

| 属性 | 背景 | 文字 | 属性 | 背景 | 文字 |
|---|---|---|---|---|---|
| normal | `#e5e7eb` | `#1f2937` | fighting | `#b91c1c` | `#ffffff` |
| flying | `#4f46e5` | `#ffffff` | poison | `#7e22ce` | `#ffffff` |
| ground | `#a16207` | `#ffffff` | rock | `#78716c` | `#ffffff` |
| bug | `#4d7c0f` | `#ffffff` | ghost | `#4338ca` | `#ffffff` |
| steel | `#475569` | `#ffffff` | fire | `#c2410c` | `#ffffff` |
| water | `#1d4ed8` | `#ffffff` | grass | `#15803d` | `#ffffff` |
| electric | `#facc15` | `#1f2937` | psychic | `#be185d` | `#ffffff` |
| ice | `#bae6fd` | `#0c4a6e` | dragon | `#3730a3` | `#ffffff` |
| dark | `#1f2937` | `#ffffff` | fairy | `#f9a8d4` | `#831843` |

### 3.2 通用组件

| 组件 | 规格 |
|---|---|
| Header | 品牌文字 + 5 个导航链接；移动端可横向滚动；`aria-label="Primary"` |
| Hero | 每页唯一 `<h1>`；一句价值说明；首页 Hero 下方直接接生成器 |
| FilterBar | 使用 `<fieldset>` + `<legend>` 分组；桌面横向/两列，移动端单列；实时显示匹配池数量 |
| SegmentedControl | 用于数量（1/6/12）、转盘格数（8/12/16/24）、匹配模式（any/all）；使用原生 radio 或按钮 + `aria-pressed` |
| TypeBadge | 属性色块；文本为属性英文名；不只靠颜色传达信息 |
| ResultCard | `<article>`；含 `<h2>`/`<h3>` 宝可梦名、图片、图鉴编号、属性、简介、六维基础数值、形态列表、Shiny 开关、Copy link、再次抽取按钮 |
| StatBars | 六项基础数值条 + 总和；标签用 `HP / Attack / Defense / Sp. Atk / Sp. Def / Speed`；同时给出数字，不仅靠长度 |
| RosterTable | 仅首页；构建时静态输出 1025 行；列为 `No. / Name / Type(s) / Gen`；表格含 `<caption>` |
| FAQList | 分页专属问答组件：首页 6 组，Wheel / Generator / Quiz / Name 各 4 组；只渲染本页问答，正文可见，并与本页 FAQPage JSON-LD 完全一致；不得跨页复用同一份 FAQ |
| Footer | Tools / Data / About 三列；固定免责声明；数据更新日期 |
| Toast | 复制成功/失败提示；`role="status"`；3 秒自动消失，不抢焦点 |
| EmptyState | 无匹配结果时显示原因与可执行建议（放宽属性、换世代、降低数量） |
| LoadingState | 数据文件加载中；骨架屏或文字状态；按钮禁用并设置 `aria-busy="true"` |

### 3.3 结果卡统一规格

- 图片：使用本地 WebP；实测全部 2050 张均为 `475×475`，因此固定写 `width="475" height="475"`（与文件实际尺寸一致，避免 CLS）；默认 `loading="eager"`、`decoding="async"`；结果区之外的图片才使用 `loading="lazy"`。
- `alt`：普通图 `"{Name} official artwork"`；异色图 `"{Name} shiny official artwork"`。
- 信息顺序：图片 → 名称（`<h2>` 或 `<h3>`）→ `#0001` 图鉴编号 → 属性标签 → 分类（如 `Mouse Pokémon`）→ 简介（`flavorText`）→ 六维数值 → 形态列表（仅文字，不换图）→ Shiny 开关 → 操作按钮。
- 形态列表：默认展示最多 6 个形态标签，超出显示 `+N more` 按钮展开；默认形态不重复列在“其他形态”里。首页示例：Charizard 显示 `Mega Charizard X`、`Mega Charizard Y`、`Gigantamax Charizard`。
- 无障碍：结果生成后通过 `aria-live="polite"` 区域播报，例如 `Random result: Pikachu, Electric type, number 0025.`；不要把焦点强行移到结果卡；重抽后焦点留在触发按钮或对应卡片的等价按钮上。
- 结果卡不输出 `Product`、`Review`、`AggregateRating` 等结构化数据。

### 3.4 可访问性与动效

- 目标 WCAG 2.2 AA：键盘可完成全部操作；可见焦点环；表单控件有 label；按钮有可读名称；图标按钮带 `aria-label`。
- 颜色对比度：正文 ≥ 4.5:1，大字号 ≥ 3:1；属性标签按 §3.1 配色。
- 图片均有 `alt`；装饰性图形 `alt=""` 或 `aria-hidden="true"`。
- 转盘提供屏幕阅读器可读的段落/有序列表，说明当前格子的宝可梦；结果通过 live region 播报。
- `prefers-reduced-motion: reduce`：关闭转盘旋转动画、卡片翻转/弹跳、Toast 位移动画；转盘直接显示结果。
- 所有交互元素触控区域 ≥ 44×44px；页面 360px 宽度下无横向滚动。

### 3.5 性能预算

| 项目 | 预算 |
|---|---|
| 首页首屏 JSON | 默认请求 `/data/pokemon.json`（原始约 1.46 MB；实测 gzip 约 177 KB、Brotli 约 115 KB）；仅当 URL 指定具体 `gen=n` 时请求对应 `/data/generations/gen-{n}.json`（约 170–221 KB） |
| 其他工具页数据 | 首屏文字渲染完成后请求 `/data/pokemon.json`（约 1.46 MB，CDN 压缩传输）；加载完成前禁用生成/旋转并显示状态 |
| CSS | < 30 KB（压缩前），无外部字体与 UI 框架运行时 |
| JS | 每页业务 JS 尽量 < 60 KB gzip；不引入 React/Vue 运行时 |
| LCP | 移动端 < 2.5s；Hero 文本不被大图或字体阻塞 |
| CLS | < 0.1；所有图片与结果卡预留固定尺寸 |
| 交互 | 数据就绪后，生成/重抽/测试结果计算 < 100ms |
| 外部请求 | 页面加载后为 0；PokeAPI 仅在构建期访问，不在浏览器端调用 |

---

## 4. 数据包与数据契约

### 4.1 数据来源与抓取策略

数据来自 [PokeAPI](https://pokeapi.co/) v2，构建期抓取一次，运行期只读本地 JSON：

| 用途 | 接口 | 请求量 | 落盘内容 |
|---|---|---|---|
| 物种列表与详情 | `/pokemon-species?limit=2000` + 各物种详情 | 1 + 1025 | 名称、世代、传说/幻兽标记、进化链、英文简介、形态列表 |
| 默认形态数值 | 各物种默认 `varieties[].pokemon.url` | 1025 | 属性、六维、特性、身高体重、官方 artwork 与 shiny 图 URL |
| 进化链 | `/evolution-chain/{id}` | 540 条唯一链 | `evolutionStage`、`evolutionChainId`、`evolvesFrom` |
| 核心属性克制 | `/type/{normal…fairy}` | 18 | 18 个属性的攻防克制关系 |
| 额外形态名称 | `/pokemon-form/{slug}` | 326（非默认形态） | 形态英文显示名；404 时回退到 slug 标题化 |
| 图片 | PokeAPI sprites 的 official-artwork | 2050 张 | 1025 普通 + 1025 异色，转为 WebP |
| 口径对照 | `/pokemon-species` 1025 物种 vs `/pokemon` 1351 形态 | 物种 1025 / 形态 1351 | 抽取池只按物种 1025；形态仅作 `forms[]`；页面文案只许用 1025，不得写成 `1,351 Pokémon` |

- 抓取并发默认 8，带超时、指数退避与本地缓存；脚本见 [`scripts/fetch-data.mjs`](../scripts/fetch-data.mjs)。
- 图片下载并发默认 6，Pillow 转 WebP；脚本见 [`scripts/fetch-images.py`](../scripts/fetch-images.py)。
- 原始响应缓存位于 `.cache/pokeapi/`，不属于交付物，可删除；重新运行会自动重建。
- 数据快照：**2026-12-23**；实际结果：**1025 个物种（抽取池）、1351 个形态（含 326 个非默认形态）、18 个属性、71 个传说、23 个幻兽、19 个幼年形态**。

**口径对照（必须遵守）**

| 口径 | 数值 | 说明 | 页面文案用法 |
|---|---:|---|---|
| 物种（抽取池） | 1025 | `pokemon-species` 返回 1025；`pokemon.json` 共 1025 条；每次抽取的单位 | 页面只许写 `1,025 Pokémon` / `1,025 species`；首页、FAQ、Title 中的 1,025 均指这个口径 |
| 形态 | 1351 | 1025 个默认形态 + 326 个非默认形态（Mega、超极巨、地区形态等） | 仅用于数据说明与内部口径；不得写成 `1,351 Pokémon`，也不得替换抽取池数量 |

> **1351 个形态 ≠ 1025 个物种。** 运营和文案不得把页面中的 1,025 改成 1,351；形态不增加抽取权重（首页 FAQ 第 5 组已向用户说明）。

### 4.2 目录结构

```text
Dexshuffle/
├─ product.md
├─ docs/
│  └─ product-spec.md                  # 本文档
├─ scripts/
│  ├─ fetch-data.mjs                   # 抓取 PokeAPI 并生成 data/
│  ├─ fetch-images.py                  # 下载图片并转 WebP
│  └─ verify-data.mjs                  # 校验数据与图片，输出质量报告
├─ data/
│  ├─ manifest.json                    # 数据清单、计数、来源、文件映射
│  ├─ pokemon.json                     # 1025 条完整记录（按 id 升序）
│  ├─ types.json                       # 18 个核心属性及克制关系
│  ├─ quality-report.json              # 最近一次校验结果
│  └─ generations/
│     ├─ gen-1.json … gen-9.json       # 按世代拆分的数组
├─ public/
│  └─ images/
│     ├─ images-manifest.json          # 图片计数、体积、失败列表
│     └─ pokemon/
│        ├─ 0001.webp … 1025.webp      # 普通官方 artwork
│        └─ shiny/
│           └─ 0001.webp … 1025.webp   # 异色官方 artwork
└─ package.json                        # data / images / verify / data:all 脚本
```

运行时 URL 映射：`data/` 映射到站点静态路径 `/data/`；`public/images/` 映射到 `/images/`。因此记录里的 `sprite` 值 `/images/pokemon/0025.webp` 可直接作为 `<img src>`。

### 4.3 世代文件计数

| 世代 | 地区 | 数量 | 每 1000 次期望抽中次数 | 传说 | 幻兽 | 双属性数量 |
|---|---|---:|---:|---:|---:|---:|
| Gen 1 | Kanto | 151 | 147.3 | 4 | 1 | 67 |
| Gen 2 | Johto | 100 | 97.6 | 5 | 1 | 49 |
| Gen 3 | Hoenn | 135 | 131.7 | 8 | 2 | 66 |
| Gen 4 | Sinnoh | 107 | 104.4 | 9 | 5 | 53 |
| Gen 5 | Unova | 156 | 152.2 | 9 | 4 | 74 |
| Gen 6 | Kalos | 72 | 70.2 | 3 | 3 | 41 |
| Gen 7 | Alola | 88 | 85.9 | 11 | 5 | 55 |
| Gen 8 | Galar | 96 | 93.7 | 11 | 1 | 44 |
| Gen 9 | Paldea | 120 | 117.1 | 11 | 1 | 77 |
| **合计** | — | **1025** | **1000** | **71** | **23** | **526** |

单属性 499 只，双属性 526 只。

### 4.4 `data/pokemon.json` 字段契约

`pokemon.json` 是数组，按 `id` 升序；`generations/gen-{n}.json` 是同一结构的子集。

| 字段 | 类型 | 必填 | 说明 / 示例 |
|---|---|---|---|
| `id` | number | 是 | 全国图鉴编号，1–1025；同时决定图片文件名 `{id4}.webp` |
| `dexNumber` | string | 是 | 展示用编号，4 位补零：`#0025` |
| `name` | string | 是 | 英文显示名：`Pikachu`、`Mr. Mime`、`Nidoran♀` |
| `slug` | string | 是 | PokeAPI slug：`pikachu`、`mr-mime`、`nidoran-f` |
| `gen` | number | 是 | 世代 1–9 |
| `types` | string[] | 是 | 1–2 个核心属性 slug，按槽位排序：`["electric"]`、`["grass","poison"]` |
| `stats` | object | 是 | `{hp, attack, defense, specialAttack, specialDefense, speed, total}`，均为整数，`total` 为六项之和 |
| `abilities` | object[] | 是 | `[{slug, name, hidden}]`，如 `{slug:"static", name:"Static", hidden:false}`；普通特性在前，隐藏特性保留 `hidden:true` |
| `forms` | object[] | 是 | `[{slug, name, isDefault}]`；默认形态在首位；包含 Mega、超极巨、地区形态等；仅文字展示 |
| `legendary` | boolean | 是 | 是否传说 |
| `mythical` | boolean | 是 | 是否幻兽 |
| `baby` | boolean | 是 | 是否幼年形态（PokeAPI `is_baby`） |
| `evolutionStage` | number | 是 | 进化链深度，从 1 开始：Pichu=1、Pikachu=2、Raichu=3；当前数据最大 3 |
| `evolutionChainId` | number \| null | 是 | 进化链 ID，如 Pikachu 为 10；全部 1025 条均有值 |
| `evolvesFrom` | string \| null | 是 | 上一阶段物种 slug；链首为 `null` |
| `genus` | string | 是 | 英文分类：`Mouse Pokémon` |
| `flavorText` | string | 是 | 最新英文版本图鉴简介，已清理换行/软连字符/多余空格；长度 58–198 字符 |
| `heightM` | number | 是 | 身高（米），由分米换算，保留 1 位小数 |
| `weightKg` | number | 是 | 体重（千克），由百克换算，保留 1 位小数 |
| `sprite` | string | 是 | 本地普通图路径：`/images/pokemon/0025.webp` |
| `shinySprite` | string | 是 | 本地异色图路径：`/images/pokemon/shiny/0025.webp` |
| `spriteSource` | string | 是 | 普通图原始 URL（仅构建追溯用，运行时不请求） |
| `shinySpriteSource` | string | 是 | 异色图原始 URL；缺失时回退到普通图源 |

**示例（Pikachu，截取字段）**

```json
{
  "id": 25,
  "dexNumber": "#0025",
  "name": "Pikachu",
  "slug": "pikachu",
  "gen": 1,
  "types": ["electric"],
  "stats": {
    "hp": 35,
    "attack": 55,
    "defense": 40,
    "specialAttack": 50,
    "specialDefense": 50,
    "speed": 90,
    "total": 320
  },
  "abilities": [
    { "slug": "static", "name": "Static", "hidden": false },
    { "slug": "lightning-rod", "name": "Lightning Rod", "hidden": true }
  ],
  "forms": [
    { "slug": "pikachu", "name": "Pikachu", "isDefault": true },
    { "slug": "pikachu-rock-star", "name": "Pikachu Rock Star", "isDefault": false }
  ],
  "legendary": false,
  "mythical": false,
  "baby": false,
  "evolutionStage": 2,
  "evolutionChainId": 10,
  "evolvesFrom": "pichu",
  "genus": "Mouse Pokémon",
  "flavorText": "It has small electric sacs on both its cheeks. When in a tough spot, this Pokémon discharges electricity.",
  "heightM": 0.4,
  "weightKg": 6.0,
  "sprite": "/images/pokemon/0025.webp",
  "shinySprite": "/images/pokemon/shiny/0025.webp",
  "spriteSource": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png",
  "shinySpriteSource": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/25.png"
}
```

> 注：示例中的 `forms` 仅截取前两项；实际 Pikachu 有 17 个形态条目。

**数据口径**

- 随机池按 **物种** 计数，一只物种只有一条记录；**1025 个物种 = 1025 条记录，1351 个形态 = 1025 默认形态 + 326 非默认形态**，两者不是同一口径。形态不增加抽取权重，也不单独参与抽取；页面文案只许使用 1025。
- 传说/幻兽筛选：`legendary=rare` 包含 71 只传说 + 23 只幻兽，共 94 只；`legendary=exclude` 为其余 931 只。
- 六维数值范围（用于滑块上限）：HP 1–255、Attack 5–181、Defense 5–230、Sp. Atk 10–173、Sp. Def 20–230、Speed 5–200、Total 175–720。
- 属性池大小（含双属性）：water 154、normal 131、grass 127、flying 109、psychic 102、bug 92、poison 83、fire 81、ground 75、rock 74、fighting 73、dragon 70、electric 69、dark 69、steel 65、ghost 65、fairy 64、ice 48。
- 进化阶段分布：Stage 1 = 540、Stage 2 = 364、Stage 3 = 121。
- 只包含 18 个核心对战属性；PokeAPI 的 `stellar`、`unknown`、`shadow` 不进入筛选器与克制表。

### 4.5 `data/types.json` 契约

```json
{
  "schemaVersion": "1.0.0",
  "generatedAt": "2026-12-23T04:25:49.310Z",
  "source": { "name": "PokeAPI", "url": "https://pokeapi.co/", "endpoint": "https://pokeapi.co/api/v2/type/{type}" },
  "types": [
    {
      "id": 13,
      "slug": "electric",
      "name": "Electric",
      "damageRelations": {
        "doubleDamageTo": ["flying", "water"],
        "halfDamageTo": ["grass", "electric", "dragon"],
        "noDamageTo": ["ground"],
        "doubleDamageFrom": ["ground"],
        "halfDamageFrom": ["flying", "steel", "electric"],
        "noDamageFrom": []
      }
    }
  ]
}
```

- `types` 固定 18 项，顺序为 normal → fighting → flying → poison → ground → rock → bug → ghost → steel → fire → water → grass → electric → psychic → ice → dragon → dark → fairy。
- 六个关系数组只引用 18 个核心属性；已校验双向对称（例如 electric 对 flying 双倍，则 flying 的 `doubleDamageFrom` 含 electric）。
- 该文件供属性筛选、克制展示、以及测试页的类型加权使用；首期不做完整属性克制表页面。

### 4.6 `data/manifest.json`、图片清单与质量报告

- `manifest.json`：`schemaVersion`、`generatedAt`、`dataUpdatedAt`（`2026-12-23`）、`source`、`counts`（物种/世代/属性/形态/传说/幻兽/幼年/特性条目数）、`generationCounts`、`files`、`images` 映射、`notes`。页面页脚的数据更新日期读取 `dataUpdatedAt`。
- `public/images/images-manifest.json`：记录格式 `webp`、质量 `82`、最大边 `512`、普通/异色/总数/失败数、总字节数、平均字节数、失败明细。当前：**2050 张、0 失败、40.9 MB、平均约 20.9 KB**；`maxSize: 512` 只是压缩上限（不放大），实测全部 2050 张输出均为 **475×475**，与结果卡 `width="475" height="475"` 一致。
- `data/quality-report.json`：最近一次校验的逐项结果；当前 **56/56 通过**，包含字段完整性、世代计数、形态唯一性、属性关系、1025 张普通 + 1025 张异色文件存在性检查。

### 4.7 数据重抓与更新流程

```bash
# 1. 重新抓取并生成 data/*.json
npm run data

# 2. 重新下载/压缩图片（已有文件会跳过；加 --force 强制重做）
npm run images

# 3. 校验 JSON、图片与计数，写入 data/quality-report.json
npm run verify

# 一步完成全部
npm run data:all
```

- 环境要求：Node.js ≥ 20；Python 3 + Pillow（需支持 WebP，当前 Pillow 12.3.0 已确认支持）。
- `node scripts/fetch-data.mjs --refresh` 忽略缓存重新请求；`POKEAPI_CONCURRENCY=8` 可调并发。
- `python scripts/fetch-images.py --workers 6 --quality 82 --max-size 512`；`--force` 覆盖已有文件。
- 更新数据后必须同步：
  1. 更新页脚 `Data updated` 日期（读取 `manifest.dataUpdatedAt`）；
  2. 检查 `quality-report.json` 是否全部通过；
  3. 若 PokeAPI 新增物种导致数量不再是 1025，`verify-data.mjs` 会失败；此时不要静默放宽断言，需同步更新页面文案、文档、测试用例与预期计数。
- 数据升级风险：PokeAPI 可能调整形态命名或新增游戏版本简介；重抓后需人工抽查 Pikachu、Charizard、Nidoran♀、Mr. Mime、Flabébé、Mimikyu、Pecharunt 等特殊命名样本。

---

## 5. 随机、筛选与分享算法

### 5.1 随机数：crypto + 拒绝采样

所有宝可梦抽取必须使用浏览器加密随机源，禁止 `Math.random()`、`Math.round()` 或任何带模偏斜的写法。

```js
export function randomInt(maxExclusive) {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError('maxExclusive must be a positive integer');
  }
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const buffer = new Uint32Array(1);
  let value;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % maxExclusive;
}
```

- 拒绝采样保证 `0 … maxExclusive-1` 每个值概率完全相等。
- 不得在抽取路径中使用 `Math.round(Math.random() * n)`、`Date.now()`、`performance.now()` 或基于时间种子的 PRNG。
- 唯一例外：名字生成页允许“crypto 生成 32 位种子 + Mulberry32 确定性展开”，用于分享可复现（见 §6.5）；宝可梦抽取、转盘选格、测试页选宝可梦都必须直接使用 `randomInt`。

### 5.2 先筛池，再抽取

```js
// URL 短键 → pokemon.json 数据字段；禁止直接用 pokemon.stats[shortKey]
export const STAT_KEY_MAP = {
  hp: 'hp',
  atk: 'attack',
  def: 'defense',
  spa: 'specialAttack',
  spd: 'specialDefense',
  spe: 'speed',
};

function buildPool(allPokemon, filters) {
  return allPokemon.filter((pokemon) => {
    if (filters.gens?.length && !filters.gens.includes(pokemon.gen)) return false;
    if (filters.types?.length) {
      const matched = filters.typemode === 'all'
        ? filters.types.every((type) => pokemon.types.includes(type))
        : filters.types.some((type) => pokemon.types.includes(type));
      if (!matched) return false;
    }
    if (filters.legendary === 'rare' && !(pokemon.legendary || pokemon.mythical)) return false;
    if (filters.legendary === 'exclude' && (pokemon.legendary || pokemon.mythical)) return false;
    if (filters.stats) {
      for (const [shortKey, min] of Object.entries(filters.stats)) {
        const statKey = STAT_KEY_MAP[shortKey];
        if (!statKey) continue; // 未知短键已在解析阶段丢弃
        if (min > 0 && pokemon.stats[statKey] < min) return false;
      }
    }
    if (filters.ability && !pokemon.abilities.some((ability) => ability.slug === filters.ability)) {
      return false;
    }
    return true;
  });
}
```

- 候选池顺序固定为 `id` 升序，保证同样条件下调试与测试可复现。
- 空池：不抽、不重试、不死循环；显示空状态并禁用生成按钮。
- 多选属性：最多选 2 个；选第 3 个时替换最早选中的属性。匹配模式 `any` 为“至少含一个”，`all` 为“同时含全部”；选择 2 个属性时展示模式切换。
- 数量不足：请求数量 `count` 大于池大小时禁用生成，提示 `Only {N} Pokémon match — choose a smaller count or relax filters.`；不要重复抽取或补位。

### 5.3 不重复抽样

```js
export function sampleUnique(pool, count) {
  if (count > pool.length) return null;
  const array = pool.slice();
  for (let i = 0; i < count; i += 1) {
    const j = i + randomInt(array.length - i);
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array.slice(0, count);
}
```

- 单只抽取：`pool[randomInt(pool.length)]`。
- 1/6/12 只抽取：使用 Fisher–Yates 洗牌取前 `count` 个，天然无重复。
- 单格重抽（Generator 页）：从“池中排除当前已展示的全部 ID（含被重抽的那只）”后的剩余池里 `randomInt` 抽 1 只；剩余池为空时禁用该卡的重抽按钮，并提示 `No other Pokémon match these filters.`。
- 首页/转盘/测试页的“再来一次”等价于重新执行一次完整抽取，不保留旧结果。

### 5.4 URL 参数协议

所有状态写入 URL 查询串；页面加载时解析并校验；使用 `history.replaceState` 更新，避免污染浏览器后退历史。

**通用参数**

| 参数 | 取值 | 说明 |
|---|---|---|
| `gen` | `1`…`9`、逗号列表（仅 Generator）、`all` | 世代；`all` 或省略按页面默认；首页/Wheel 只接受 `all` 或单个 `1`–`9` |
| `type` | 属性 slug，逗号分隔，最多 2 个 | 首页/Generator/Wheel 为属性筛选，如 `electric`、`ghost,fairy`；Quiz 页表示结果属性，如 `psychic` |
| `typemode` | `any`（默认）\| `all` | 仅选 2 个属性时有意义 |
| `legendary` | `any`（默认）\| `rare` \| `exclude` | `rare` = 传说或幻兽（94 只）；`exclude` = 排除二者（931 只） |
| `shiny` | `0`（默认）\| `1` | 仅展示开关，不改变候选池 |
| `r` | 图鉴 ID，逗号分隔 | 结果 ID；首页 1 个、Generator 1/6/12 个、Wheel 1 个、Quiz 1 个 |

**各页参数与默认值**

| 页面 | 默认状态 | 额外参数 | 示例 |
|---|---|---|---|
| `/` | `gen=all`（全部 1,025 物种）、无属性、`legendary=any`、`shiny=0` | `count` 不适用（固定 1 只）；URL 指定 `gen=1..9` 时只加载对应世代文件 | `/?gen=1&type=electric&legendary=exclude&r=25` |
| `/pokemon-generator/` | `gen=all`、`count=6`、无属性、无能力、无最低数值 | `count=1\|6\|12`；`stats=hp:100,atk:80,def:0,spa:0,spd:0,spe:90`（只写非 0 项）；`ability=levitate` | `/pokemon-generator/?gen=1&type=water&count=6&r=7,8,9,54,55,60` |
| `/pokemon-wheel-spinner/` | `gen=all`、`segments=12` | `segments=8\|12\|16\|24` | `/pokemon-wheel-spinner/?gen=1&type=electric&segments=8&r=25` |
| `/which-pokemon-are-you/` | 无参数时显示测试首页 | `a=0123012301`（10 位，每位 0–3 对应 A–D）；`type=electric`；`r=25` | `/which-pokemon-are-you/?a=2222222222&type=psychic&r=151` |
| `/pokemon-name-generator/` | 无 `seed` 时生成新种子并自动出 10 个名字 | `seed=123456789`（0–4294967295 的十进制整数） | `/pokemon-name-generator/?seed=123456789` |

**`stats` URL 短键 → 数据字段映射**

| URL 短键 | 数据字段（`pokemon.stats.*`） | 滑块标签 | 允许范围（步长 5） |
|---|---|---|---:|
| `hp` | `hp` | HP | 0–255 |
| `atk` | `attack` | Attack | 0–185 |
| `def` | `defense` | Defense | 0–230 |
| `spa` | `specialAttack` | Sp. Atk | 0–175 |
| `spd` | `specialDefense` | Sp. Def | 0–230 |
| `spe` | `speed` | Speed | 0–200 |

> 解析 URL 的 `stats` 后必须先按上表映射为数据长字段，再执行 `pokemon.stats[statKey] < min` 比较；不得直接写 `pokemon.stats['atk']`，否则会取到 `undefined` 导致滑块门槛静默失效。

**解析与优先级规则**

1. 先解析 URL；未知属性、非法世代、越界 ID、重复 ID 一律丢弃并回退默认值；属性最多保留 2 个；`stats` 只接受上表 6 个短键，未知短键丢弃，数值限制在对应范围并取整到 5 的倍数。`gen` 的逗号列表仅 Generator 支持；首页与 Wheel 只接受 `all` 或单个 `1`–`9`，遇到列表时回退各自默认值。
2. 根据最终筛选条件构建候选池；`r` 只有在“数量匹配、ID 全部存在、全部属于当前候选池”时才生效并直接渲染，不自动重新抽取。**Wheel 页例外**：`r` 必须在池中，但不一定在重建后的扇区里；重建时先把 `r` 放入扇区，再从池中排除它后补足其余扇区，保证结果卡与转盘一致。
3. `r` 非法或缺失时显示空状态，等待用户点击生成/旋转；不要用 `r` 之外的隐式状态自动生成宝可梦，也不要自动展示一个替代结果。
4. 任何影响候选池的筛选变更（世代、属性、匹配模式、传说、数量、数值、能力、转盘格数）都会清空当前结果与 `r`，更新 URL 并刷新匹配数量；`shiny` 只换图，不清空结果，只更新 `shiny=1/0`。
5. 参数写回时使用固定顺序：`gen,type,typemode,legendary,ability,stats,count,shiny,segments,a,r,seed`（不适用项省略；默认值可省略）；Quiz 页无筛选参数，分享顺序为 `a,type,r`；`stats` 内固定顺序 `hp,atk,def,spa,spd,spe`。
6. 空值/默认值不写入 URL，保持分享链接简洁；`r` 生成后必须写入。
7. 解析失败不得抛出白屏；最差回退到页面默认状态。

### 5.5 分享与复制

- 首页、Generator、Wheel、Quiz 的结果卡均提供 `Copy link`：复制当前完整 URL（含筛选与 `r`）。
- 优先 `navigator.clipboard.writeText(location.href)`；被拒绝时弹出只读输入框并全选 URL，提示手动复制；成功 Toast 文案 `Link copied`。
- Quiz 额外在支持 `navigator.share` 的设备上显示 `Share result`；否则只显示 `Copy link`。
- Name Generator 提供 `Copy name`（单个名字）、`Copy all`（10 个名字换行分隔）、`Copy share link`（`?seed=...`）。
- 不依赖任何第三方分享 SDK 或短链服务。

### 5.6 随机公平性验收

- 无筛选抽 1000 次，按世代统计；期望次数见 §4.3；执行卡方拟合优度检验（df = 8，α = 0.01，临界值 20.09），`χ² < 20.09` 为通过。
- 另做过滤池测试：`Gen 1 + Electric`（池 9 只）抽 1000 次，每只期望约 111.1 次；卡方检验 df = 8，`χ² < 20.09`。
- 转盘 8 格模式旋转 1000 次，8 个格子期望各 125 次；df = 7，`χ² < 18.48`。
- 测试代码或脚本中不得出现 `Math.random` 用于宝可梦抽取；Code Review 时全局搜索确认。
- 以上为上线前与每次改动随机逻辑后的必跑项。

---

## 6. 页面规格

### 6.1 首页 `/`

| 项目 | 内容 |
|---|---|
| 目标关键词 | `pokemon random generator`（KD 12.3） |
| Title | `Random Pokémon Generator – Pick Random Pokémon (Gen 1–9)` |
| Description | `Generate a random Pokémon in one click, or filter by generation, type and Legendary status. Free, instant, no signup.` |
| H1 | `Random Pokémon Generator` |
| 默认状态 | `gen=all`（All generations，1,025 只）、任意属性、任意传说状态、Shiny 关闭；首屏请求 `/data/pokemon.json` |
| 结果数量 | 固定 1 只 |
| 数据加载 | 默认加载 `/data/pokemon.json`；URL 指定具体 `gen=n` 时只加载 `/data/generations/gen-{n}.json`；加载完成前禁用 Generate 并显示 `Loading Pokémon data…`；已加载数据缓存于内存 |

**页面模块（从上到下）**

1. **Header**：品牌 + 5 个导航。
2. **Hero**：H1 + 一句副标题：`Pick a random Pokémon from 1,025 species. Filter by generation, type, or Legendary status — then generate in one click.`
3. **生成器卡片**：
   - 筛选条：
     - `Generation` 下拉：`All generations (1,025)`、`Gen 1 — Kanto (151)` … `Gen 9 — Paldea (120)`；默认 `All generations`，与 Title 的 `Gen 1–9` 及 FAQ 的 1,025 口径一致。
     - `Type` 多选：18 个属性按钮/复选，最多 2 个；未选显示 `Any type`；选 2 个后出现 `Match any` / `Match both`。
     - `Legendary` 下拉或分段：`Any`、`Legendary & Mythical only (94)`、`Exclude Legendary & Mythical (931)`。
     - 主按钮：`Generate Pokémon`；次按钮：`Reset filters`。
   - 匹配池提示：`1,025 Pokémon match`（数据未就绪时显示 `Loading Pokémon data…`）。
   - 结果区：初始为空状态文案 `Click “Generate Pokémon” to pick your first Pokémon.`；生成后显示 §3.3 的结果卡。
   - 结果卡操作：`Shiny` 开关、`Copy link`、`Pick again`。
4. **How it works**：3 段说明（先筛池 → 加密随机 → URL 可分享），约 120–160 词。
5. **More Pokémon tools**：4 张工具卡，分别链接 `/pokemon-wheel-spinner/`、`/pokemon-generator/`、`/which-pokemon-are-you/`、`/pokemon-name-generator/`，每张一句话描述。
6. **全名单区块**：
   - H2：`All 1,025 Pokémon (Gen 1–9)`。
   - 引导文案：说明这是完整全国图鉴名单，可按名称搜索或跳转到对应世代；点击名字可在生成器中打开该宝可梦。
   - 搜索框：`Search the full Pokédex list`；仅前端隐藏不匹配行，**不删除 DOM**。
   - 世代锚点：`Gen 1` … `Gen 9`，点击跳到对应分组或第一行。
   - 表格：`<table>` + `<caption>Complete National Dex list with number, name, type and generation</caption>`；列 `No. / Name / Type(s) / Gen`；1025 行在构建时写入 HTML；无图片，避免拖慢首屏；每行 `id="pokemon-{id}"`，名字链接到 `/?r={id}`。
7. **FAQ**：首页专属 6 组问答（见 §7.4），正文可见。
8. **Footer**：Tools / Data / About + 固定免责声明。

**交互与状态**

- 默认加载：请求 `/data/pokemon.json`（`manifest.json` 可在构建时内联，避免额外请求），成功后池数量 1,025；加载期间禁用 Generate 并显示 `Loading Pokémon data…`。
- URL 指定具体 `gen=n`：只请求 `/data/generations/gen-{n}.json`，加载完成后池数量为对应世代数量；此时不请求全量文件。
- 切换世代：从 `All generations` 切到具体世代时，若全量数据已加载则直接从内存筛选，不再发请求；从具体世代切到 `All generations` 时请求 `/data/pokemon.json`；从 `gen=1` 切到 `gen=2` 时请求 `gen-2.json`；已加载文件缓存于内存。
- 点击 Generate：若当前池为空或数据未就绪则按钮禁用；否则 `pool[randomInt(pool.length)]`，渲染结果卡，写入 `r`，播报结果。
- 结果卡 `Pick again`：使用当前池再抽一次，覆盖旧结果；不重复判断（单只允许与上次相同，因为每次独立均匀抽样）。
- 改变筛选：清空结果、移除 `r`、更新 URL；不自动生成。
- URL 带合法 `r`：先加载所需数据（默认全量 `pokemon.json`；URL 指定 `gen=n` 时只加载 `gen-{n}.json`），校验通过后直接渲染结果；非法则显示空状态。
- 数据加载失败：显示 `Couldn't load Pokémon data. Check your connection and reload.`；不显示假结果。

**首页验收**

- 查看源代码可检索到 1025 个宝可梦名称与 `#0001`…`#1025`，不依赖 JS 渲染名单。
- 默认首屏网络面板只出现 `pokemon.json`（`manifest.json` 在构建时内联，不单独请求），不出现 PokeAPI 请求；打开 `/?gen=1` 时只出现 `gen-1.json`，不出现 `pokemon.json`。
- 默认首屏池数量显示 `1,025 Pokémon match`，与 Title 的 `Gen 1–9` 和 FAQ 的 1,025 一致；不再出现首屏 `151` 与 FAQ `1,025` 打架的情况。
- `/?gen=1&type=electric&legendary=exclude&r=25` 打开即显示 Pikachu，且匹配池为 8（Zapdos 被传说过滤排除）。
- 选择 Ghost + Fairy + Match both，匹配池为 2（Mimikyu、Flutter Mane）。
- 1025 行表格不导致横向溢出；移动端表格可横向滚动或卡片化，但 DOM 中仍为表格行。

---

### 6.2 `/pokemon-wheel-spinner/`

| 项目 | 内容 |
|---|---|
| 目标关键词 | `pokemon wheel spinner`（KD 16.0） |
| Title | `Pokémon Wheel Spinner – Spin for a Random Pokémon` |
| Description | `Spin an animated Pokémon wheel with 8, 12, 16 or 24 slots. Filter by generation and type, then spin for a random Pokémon. Free and instant.` |
| H1 | `Pokémon Wheel Spinner` |
| 默认状态 | `gen=all`、`segments=12`、任意属性、`legendary=any`、Shiny 关闭 |
| 数据加载 | 首屏渲染后请求 `/data/pokemon.json`；加载完成前 Spin 禁用并显示 `Loading Pokémon data…` |

**页面模块**

1. Header / Hero：H1 + 副标题 `Build a wheel from your favorite filters, then spin to let chance choose.`
2. 工具卡片：
   - 控制区：`Segments` 分段（8 / 12 / 16 / 24）；`Generation`；`Type`（最多 2 个，any/all）；`Legendary`；`Spin the wheel` 主按钮；`Reset filters`。
   - 匹配池提示：`{N} Pokémon match — wheel uses {segments} unique entries.`；不足时显示 `Only {N} Pokémon match. Lower the segment count or relax filters.` 并禁用 Spin。
   - 转盘区：SVG 转盘 + 顶部固定指针 + 中心轴；每个扇区显示宝可梦名字（过长截断）；相邻同属性扇区用明暗交替区分；扇区填充色取主属性色。
   - 结果区：初始提示 `Press “Spin the wheel” to see where it lands.`；停止后显示结果卡（同 §3.3，含 Shiny、Copy link、Spin again）。
3. How the wheel works：说明等分扇区、唯一取样、均匀随机、指针判定、减少动效处理，约 120–160 词。
4. More Pokémon tools（4 个内页链接）。
5. FAQ（本页专属 4 组，见 §7.4）。
6. Footer。

**SVG 与旋转规格**

- `viewBox="0 0 400 400"`；圆心 `(200, 200)`，半径 `180`；指针固定在 12 点方向指向圆心；转盘使用 `<g id="wheel-rotor">` 承载扇区与文字。
- 扇区绘制：`segAngle = 360 / segments`；第 `i` 个扇区从 `-90 + i * segAngle` 开始顺时针绘制；中心角 `(i + 0.5) * segAngle`。
- 扇区内容：从候选池用 `sampleUnique(pool, segments)` 取不重复的宝可梦；若池不足 `segments`，不生成转盘并禁用 Spin。
- 标签：8/12 格显示最多 12 个字符；16 格最多 10 个；24 格最多 9 个；超出用 `…`。字号随格数减小，最小 9px；文字沿半径方向排布。
- 无障碍：SVG `role="img"` + `aria-label="Pokémon wheel with {N} segments"`；旁边提供 `sr-only` 有序列表列出所有扇区宝可梦名；结果通过 live region 播报。
- 旋转算法：
  1. `winnerIndex = randomInt(segments)`（等概率选格，不按角度/权重偏置）。
  2. 基准角 `R0 = (360 - ((winnerIndex + 0.5) * segAngle) % 360) % 360`，使该扇区中心对准顶部指针。
  3. 抖动 `jitter = (randomInt(1_000_000) / 1_000_000 * 2 - 1) * 0.3 * segAngle`，保证指针落在该扇区中心 ±30% 范围内，不跨格。
  4. 目标角 `target = currentRotation + 360 * 5 + ((R0 + jitter - currentRotation) % 360 + 360) % 360`；至少转 5 圈且角度单调增加。
  5. 设置 `style.transform = rotate(${target}deg)`；过渡 `4.2s cubic-bezier(0.12, 0.72, 0.16, 1)`；旋转期间禁用 Spin 与筛选，`aria-busy="true"`。
  6. 监听 `transitionend`（并设 4500ms 兜底定时器），显示结果卡、写入 `r={winner.id}`、播报结果、恢复按钮。
  7. `prefers-reduced-motion: reduce`：跳过动画，直接设置最终角度并显示结果。
- 刷新/分享带 `r`：加载数据后重建转盘，不自动旋转。`r` 合法（存在且属于当前候选池）时，先把 `r` 放入扇区，再从池中排除它后补足其余扇区，显示结果卡并高亮对应扇区；`r` 非法或缺失时，丢弃 `r`、不显示结果卡、不自动旋转，按 §5.4 进入空状态等待用户点击 Spin，不要自动生成替代结果。

**验收**

- 转盘是 SVG，不是 canvas；8/12/16/24 格均无重复条目。
- 旋转停止后指针指向的扇区与结果卡一致（自动化或人工检查 20 次）。
- 池不足时禁用 Spin 并给出原因；筛选变更会重建转盘并清空结果。
- 带合法 `r` 打开：不自动旋转，显示同一结果并在转盘高亮；带非法 `r` 打开：不显示结果、不自动旋转，空状态等待点击 Spin。
- 1000 次 8 格旋转的卡方检验通过（df=7，临界 18.48）。
- 开启减少动效后无旋转动画，直接出结果。

---

### 6.3 `/pokemon-generator/`

| 项目 | 内容 |
|---|---|
| 目标关键词 | `pokemon generator`（KD 17.6） |
| Title | `Pokémon Generator – Filter by Generation, Type & Stats` |
| Description | `Build a custom Pokémon pool by generation, type, base stats and ability, then generate 1, 6 or 12 random Pokémon. Free, no signup.` |
| H1 | `Pokémon Generator` |
| 默认状态 | `gen=all`、`count=6`、任意属性、任意传说、六项最低值均为 0、任意特性 |
| 数据加载 | 首屏渲染后请求 `/data/pokemon.json`；加载完成前禁用 Generate 并显示状态 |

**页面模块**

1. Header / Hero：H1 + 副标题 `Filter the Pokédex your way, then generate a single pick or a full team of six.`
2. 工具卡片：
   - 筛选面板（桌面两列，移动端单列）：
     - `Generation`：9 个复选（Gen 1–9）+ `All` 快捷；默认全选。
     - `Type`：18 个属性，最多 2 个；匹配模式 `Match any` / `Match both`。
     - `Legendary`：`Any` / `Legendary & Mythical only` / `Exclude Legendary & Mythical`。
     - `Base stat minimums`：六个滑块——`HP`（0–255，URL 键 `hp`）、`Attack`（0–185，`atk`）、`Defense`（0–230，`def`）、`Sp. Atk`（0–175，`spa`）、`Sp. Def`（0–230，`spd`）、`Speed`（0–200，`spe`）；步长 5；0 显示 `Any`，非 0 显示 `≥ N`；URL 短键到数据字段的映射见 §5.4。
     - `Ability`：下拉，首项 `Any ability`，其余为去重后的特性名（按字母排序，value 为 slug）；如 `Levitate`（`levitate`）。
     - `Count`：分段 `1` / `6` / `12`，默认 `6`。
     - 操作：`Generate` 主按钮、`Reset filters` 次按钮、`Copy share link`（有结果时可用）。
   - 匹配池提示：`{N} Pokémon match — ready to generate {count}.`；不足时 `Only {N} Pokémon match — choose a smaller count or relax filters.` 并禁用 Generate。
   - 结果区：初始为空状态 `Set your filters and press “Generate” to draw Pokémon.`；生成后显示结果网格。
3. 结果网格：桌面 3 列、平板 2 列、手机 1 列；每张卡包含图片、名称、编号、属性、基础数值总和、`Reroll this slot` 按钮、`<details>` 展开完整六维与形态列表。第一张图 eager，其余 lazy。
4. How the filters work：逐项解释世代、属性 any/all、传说、六项最低值、特性、数量与重抽规则，约 180–220 词。
5. More Pokémon tools（4 个内页链接）。
6. FAQ（本页专属 4 组，见 §7.4）。
7. Footer。

**交互与状态**

- 任一筛选变更：重新计算池大小，清空结果与 `r`，更新 URL；若当前 `count` 大于池大小，保留 `count` 选择但禁用 Generate 并显示原因。
- 点击 Generate：`sampleUnique(pool, count)`；若 `pool.length < count` 不执行；渲染结果并写入 `r=id1,id2,...`；播报 `Generated 6 Pokémon: ...`（可简化为 `Generated 6 Pokémon.`）。
- 单格重抽：`remaining = pool.filter(p => !currentIds.has(p.id))`；若 `remaining.length === 0` 禁用该按钮；否则 `replacement = remaining[randomInt(remaining.length)]`；替换该格，更新 `r`，播报 `Slot {i} rerolled: {name}.`；焦点移到该卡新的 `Reroll this slot` 按钮。
- 复制分享链接：复制当前 URL（筛选 + `r`）。
- URL 还原：`r` 数量必须等于 `count`、ID 不重复、全部在池中；否则忽略 `r` 并显示空状态。
- 改变 `shiny`：只切换结果图，不清空结果。

**验收**

- Gen 1 + Water + count 6：池 32，生成 6 只不重复；URL 形如 `/pokemon-generator/?gen=1&type=water&count=6&r=...`。
- Gen 1 + Electric + count 12：池 9，Generate 禁用并提示；切回 count 6 可生成。
- HP ≥ 150：池 15；Speed ≥ 120：池 44；Ability = Levitate：池 32。
- 单格重抽不会出现当前其他格已有的宝可梦；池只剩当前展示的 N 只时按钮禁用。
- 带合法 `r` 的 URL 打开后直接渲染相同结果，不重新随机。
- 数据就绪后生成耗时 < 100ms。

---

### 6.4 `/which-pokemon-are-you/`

| 项目 | 内容 |
|---|---|
| 目标关键词 | `which pokemon are you`（KD 24.6） |
| Title | `Which Pokémon Are You? – 10-Question Personality Quiz` |
| Description | `Answer 10 quick questions to discover which Pokémon type matches your personality, then meet a random Pokémon from that type. Share your result.` |
| H1 | `Which Pokémon Are You?` |
| 默认状态 | 未作答时显示开始页；`a` 存在时按答案计算；`r` + `type` 存在时展示分享结果 |
| 数据加载 | 首屏渲染后请求 `/data/pokemon.json`；开始答题前完成加载，未完成时按钮禁用 |

**页面模块**

1. Header / Hero：H1 + 副标题 `Answer 10 quick questions. We'll match you to a Pokémon type, then draw one Pokémon from that type.`
2. 开始页：说明文案（约 80 词）、`Start quiz` 按钮、预计用时 `About 2 minutes`、`No signup`。
3. 答题区：
   - 进度：`Question 3 of 10` + 进度条（`role="progressbar"`，`aria-valuemin=1`、`aria-valuemax=10`、`aria-valuenow`）。
   - 题干 `<h2>`；4 个选项使用原生 radio 或按钮组，每个选项可点击整行。
   - 底部：`Back`（第 1 题禁用）、`Next`（未选择时禁用；第 10 题文案改为 `See my result`）。
   - 选择后不自动跳题；允许返回修改，已选答案保留。
4. 结果区：
   - 标题：`Your Pokémon type is {Type}`（如 `Electric`）。
   - 展示该类型的最高分及前三名分数条（如 `Electric 8 / 30`）；若仅通过 `r`+`type` 分享打开且无 `a`，隐藏分数条，仅显示类型与结果。
   - 结果卡：从该属性池中随机抽 1 只（§3.3），含 Shiny、`Copy link`、`Share result`（支持时）、`Retake quiz`。
   - 说明：`Your type was matched from your answers; the Pokémon was drawn uniformly from all {N} {Type}-type species.`
5. How the quiz works：说明 10 题、每题两个类型加权、总分 30、平局规则、属性池随机，约 120–160 词。
6. More Pokémon tools（4 个内页链接）。
7. FAQ（本页专属 4 组，见 §7.4）。
8. Footer。

**计分规则**

- 共 10 题，每题 4 个选项（A–D）；每个选项给一个主属性 +2 分、一个副属性 +1 分；每人总分固定 30 分。
- 18 个属性都可达；每个属性在 40 个选项中合计出现 4–6 次（主属性次数 1–3 次）。
- 最终取总分最高的属性；平局时按固定顺序裁决：`normal, fighting, flying, poison, ground, rock, bug, ghost, steel, fire, water, grass, electric, psychic, ice, dragon, dark, fairy`，排序靠前者胜出。
- 平局规则必须与文档、实现、测试一致，不得使用随机破平。
- 胜出属性确定后，从 `pokemon.filter(p => p.types.includes(winnerType))` 中 `randomInt(pool.length)` 抽 1 只；不按双属性加权。

**题目与权重矩阵（定稿）**

| 题号 | 题干 | 选项 A | 选项 B | 选项 C | 选项 D |
|---|---|---|---|---|---|
| 1 | It's Saturday morning. What's the plan? | Wander a forest trail — **bug +2, grass +1** | Hit the gym or do a hard workout — **fighting +2, rock +1** | Curl up with a book or a puzzle — **psychic +2, ghost +1** | Head to the beach with friends — **water +2, electric +1** |
| 2 | A friend is having a rough day. What do you do? | Listen quietly and let them talk — **fairy +2, normal +1** | Crack jokes until they smile — **electric +2, normal +1** | Help them fix the problem — **fighting +2, steel +1** | Give them space and check in later — **ghost +2, ice +1** |
| 3 | Pick a travel companion for a long journey. | A loyal, steady dog — **rock +2, normal +1** | A clever, independent cat — **dark +2, fairy +1** | A playful dragon that loves to soar — **flying +2, dragon +1** | A mysterious fox — **psychic +2, ghost +1** |
| 4 | Where would you most like to live? | A treehouse in an old forest — **grass +2, bug +1** | A cabin high in snowy mountains — **rock +2, ice +1** | A quiet house by the sea — **water +2, flying +1** | A bright apartment in a big city — **electric +2, steel +1** |
| 5 | In a group project, which role do you naturally take? | The planner who keeps everyone on schedule — **steel +2, psychic +1** | The hype person who starts the momentum — **fire +2, fighting +1** | The wildcard with the strange, creative idea — **fairy +2, poison +1** | The calm observer who notices what others miss — **ice +2, ghost +1** |
| 6 | Choose one superpower. | Turn invisible — **ghost +2, dark +1** | Move at lightning speed — **electric +2, flying +1** | Heal any wound — **grass +2, fairy +1** | Lift anything with pure strength — **ground +2, fighting +1** |
| 7 | What's your ideal midnight snack? | Spicy noodles — **fire +2, poison +1** | Fresh fruit and cold water — **water +2, grass +1** | A cute bug-shaped candy — **bug +2, fairy +1** | Strong black coffee — **dark +2, steel +1** |
| 8 | How do you handle a tough battle? | Go all-in with overwhelming offense — **dragon +2, fire +1** | Hold your ground and counter at the right moment — **ground +2, steel +1** | Outthink the opponent — **psychic +2, dark +1** | Wear them down slowly — **poison +2, grass +1** |
| 9 | Pick a color palette. | Forest floor: mossy green and beetle brown — **ground +2, bug +1** | Ocean blue and icy white — **ice +2, water +1** | Sunset red and blazing orange — **fire +2, dragon +1** | Midnight purple and black — **poison +2, dark +1** |
| 10 | What do you value most? | Freedom to go anywhere — **dragon +2, flying +1** | Loyalty to your people — **normal +2, rock +1** | Knowledge and mastery — **steel +2, psychic +1** | Harmony with the world around you — **fairy +2, ground +1** |

**URL 与分享**

- `a`：10 位字符串，第 i 位为第 i 题答案（`0`=A、`1`=B、`2`=C、`3`=D）；例如全选 C 为 `a=2222222222`。
- 完成测试后写入 `a`、`type`、`r`；分享链接同时包含三者，打开后可复算并显示同一只宝可梦。
- 只有 `a` 没有 `r`：重新计算类型，从该属性池抽 1 只，并写回 `r`。
- 只有 `r` + `type`：校验 `r` 存在且属于 `type`，直接显示；否则回退开始页。
- `a` 与 `r` 同时存在但不一致（`r` 不属于胜出属性）：以 `a` 为准，重抽并覆盖 `r`。
- `Retake quiz`：清空答案、结果、`a`/`r`/`type`，回到开始页。

**验收**

- 全选 A → 胜出属性 `bug`（4 分；`bug` 4 分与 `dragon` 4 分打平，按固定顺序 `bug` 胜出）；全选 B → `rock`（4 分；`rock` 4 分与 `electric` 4 分打平，`rock` 胜出）；全选 C → `psychic`（5 分；Q1C +2、Q8C +2、Q10C +1）；全选 D → `poison`（4 分；`poison` 4 分与 `ghost` 4 分打平，`poison` 胜出）。以上已按 §6.4 权重矩阵用脚本逐题复核。
- 任意结果宝可梦的 `types` 必含胜出属性；结果卡属性标签与 `type` 参数一致。
- `a=2222222222` 分享链接可复算 psychic，并保留同一只 `r`。
- 返回修改答案后重新计算，不残留旧结果。
- 未选选项时 Next 禁用；键盘可完成全部 10 题。

---

### 6.5 `/pokemon-name-generator/`

| 项目 | 内容 |
|---|---|
| 目标关键词 | `pokemon name generator`（KD 39.3） |
| Title | `Pokémon Name Generator – Create 10 Random Pokémon Names` |
| Description | `Generate 10 original Pokémon-style names from prefixes and roots. Copy one name or all ten, and share your seed. Free and instant.` |
| H1 | `Pokémon Name Generator` |
| 默认状态 | 无 `seed` 时生成新种子，自动出 10 个名字，并把 `seed` 写入 URL |
| 数据加载 | 不请求宝可梦数据；词库内联在页面/JS 中 |

**页面模块**

1. Header / Hero：H1 + 副标题 `Mix {prefixCount} prefixes with {rootCount} roots to create 10 original, Pokémon-style names.`；`prefixCount` / `rootCount` 从词库常量动态读取（当前各 30），不得在模板中写死数字。
2. 工具卡片：
   - 主按钮 `Generate 10 names`；次按钮 `Copy all`；分享按钮 `Copy share link`。
   - 结果列表：10 行，每行名字 + `Copy name` 按钮（`aria-label="Copy name {Name}"`）。
   - 种子说明：`Seed: 123456789`；同一种子会生成同一组名字。
   - 初始加载即生成，不留空白。
3. How names are built：解释前缀 + 词根、去重、种子复现、原创声明，约 120–160 词。
4. Word banks：可见列出词库中的全部前缀与词根（当前各 30 个，两列或两段），数量由常量计算并同步到 Hero 文案，让用户理解生成来源。
5. More Pokémon tools（4 个内页链接）。
6. FAQ（本页专属 4 组，见 §7.4）。
7. Footer。

**词库（定稿）**

- **前缀（30）**：Pyro, Aqua, Volt, Terra, Aero, Umbra, Lumi, Frost, Veno, Ferro, Sylva, Nyx, Zephyr, Magma, Solar, Lunar, Thala, Ignis, Cinder, Mist, Boulder, Gale, Blossom, Dusk, Ember, Tide, Stone, Storm, Glimmer, Rune。
- **词根（30）**：tail, wing, fang, claw, horn, scale, puff, whisker, shell, mane, fin, beak, paw, spike, plume, shard, bloom, spark, frost, ember, tide, stone, shadow, bolt, crest, drift, glow, howl, reed, thistle。
- 说明：`Mist` 只作为前缀、不作为词根；`Thala` 为原 `Thalassa` 的缩短版，避免生成超过 14 个字母的长名字（如 `Thalassawhisker`）。

**生成算法**

1. 构造候选组合数组：按前缀顺序 × 词根顺序遍历，`name = prefix + capitalize(root)`；若 `prefix.toLowerCase() === root.toLowerCase()` 则跳过（避免 `Frostfrost`、`Tidetide`、`Stonestone`、`Emberember`），并强制 `name.length <= 14`（当前词库下所有非同名组合均满足，最长 14 个字母，如 `BlossomWhisker`；该上限用于防止未来改词库时出现超长名字）。当前有效组合共 **896** 个（30×30 − 4 个同名冲突），实现中由 `VALID_COMBOS.length` 计算，不写死 896。
2. 种子：
   - URL 有合法 `seed`（0–4294967295 的整数）时使用该值；
   - 否则用 `randomInt(0x100000000)` 生成种子，并 `replaceState` 写入 `seed`。
3. 使用 Mulberry32 以种子初始化确定性 RNG：

```js
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

4. 对当前有效组合数组（当前 896 个）做 Fisher–Yates 洗牌，取前 10 个作为结果；保证 10 个名字不重复；允许不同名字复用同一个前缀或词根（如 `DuskShard` 与 `DuskFin`）。
5. 已知示例：`seed=123456789` 的 10 个名字为 `FrostStone, RuneClaw, DuskShard, LumiWhisker, FerroScale, BlossomBeak, DuskFin, VenoTide, PyroShadow, UmbraFang`（用于回归测试）。
6. `Generate 10 names`：生成新种子并重算；`Copy share link`：复制含 `seed` 的 URL。

**复制交互**

- 单个 `Copy name`：复制该名字；Toast `Copied {Name}`。
- `Copy all`：按显示顺序换行拼接 10 个名字；Toast `Copied 10 names`。
- `Copy share link`：复制完整 URL；Toast `Link copied`。
- 剪贴板失败时降级为只读文本框并全选，提示手动复制。

**验收**

- `?seed=123456789` 打开后必须得到上述 10 个名字，顺序一致。
- 任意种子生成 10 个不重复名字，且不含 `Frostfrost`、`Tidetide`、`Stonestone`、`Emberember`；所有名字长度 ≤ 14 个字母（含 `Thala` 缩短后的词库，不再出现 `Thalassawhisker`）。
- 点击 Generate 后种子变化、名字变化；刷新后因 URL 带 `seed`，结果保持不变。
- 单名复制、全部复制、分享链接复制均可用，Toast 与 `aria-live` 正常。

---

## 7. SEO、内容与结构化数据

### 7.1 五页 TDK 汇总

| 页面 | Title | Description |
|---|---|---|
| `/` | `Random Pokémon Generator – Pick Random Pokémon (Gen 1–9)` | `Generate a random Pokémon in one click, or filter by generation, type and Legendary status. Free, instant, no signup.` |
| `/pokemon-wheel-spinner/` | `Pokémon Wheel Spinner – Spin for a Random Pokémon` | `Spin an animated Pokémon wheel with 8, 12, 16 or 24 slots. Filter by generation and type, then spin for a random Pokémon. Free and instant.` |
| `/pokemon-generator/` | `Pokémon Generator – Filter by Generation, Type & Stats` | `Build a custom Pokémon pool by generation, type, base stats and ability, then generate 1, 6 or 12 random Pokémon. Free, no signup.` |
| `/which-pokemon-are-you/` | `Which Pokémon Are You? – 10-Question Personality Quiz` | `Answer 10 quick questions to discover which Pokémon type matches your personality, then meet a random Pokémon from that type. Share your result.` |
| `/pokemon-name-generator/` | `Pokémon Name Generator – Create 10 Random Pokémon Names` | `Generate 10 original Pokémon-style names from prefixes and roots. Copy one name or all ten, and share your seed. Free and instant.` |

- 每页唯一 `<h1>`；Title 长度控制在 45–65 字符（当前 5 页实测 49–56 字符），Description 控制在 140–160 字符。
- Canonical：所有干净页面指向自身绝对 URL（不带查询参数）；任何带 `?r=`、`?gen=`、`?type=`、`?a=`、`?seed=` 等参数的结果页一律 canonical 回对应干净页面，规则见 §7.5。
- Open Graph / Twitter Card：每页 `og:title`、`og:description`、`og:url`、`og:type=website`、`og:image`（1200×630 PNG/WebP）、`twitter:card=summary_large_image`；图片需有 `og:image:alt`。不得使用官方 Logo 或精灵球。
- 语言：`<html lang="en">`；`hreflang` 暂不需要（单语言）。

### 7.2 结构化数据

- 每页输出：
  1. `WebApplication`：`name`、`url`、`description`、`applicationCategory: "GameApplication"`、`operatingSystem: "Any"`、`browserRequirements: "Requires JavaScript"`、`isAccessibleForFree: true`、`offers`（price 0）。
  2. `FAQPage`：只输出**本页专属**问答（首页 6 组，其余每页 4 组，见 §7.4）；`mainEntity` 必须与当前页面可见的 FAQ 文本逐字一致，不得跨页复用同一份 FAQ。
  3. `BreadcrumbList`：内页为 Home → 当前页；首页可省略或仅 Home。
- FAQ 内容必须彼此独立、与该页主题直接相关；不同页面的问题不得重复。禁止把同一份 FAQ 复制到多页，也禁止输出页面不可见的 FAQPage。
- 不在结果卡或动态结果区域注入 `Product`、`Review`、`AggregateRating`、`ItemList` 等结构化数据。
- 所有 JSON-LD 使用 `application/ld+json` 写在 `<head>` 或 `<body>` 末尾；上线前用 Rich Results Test 与 Schema.org Validator 检查。
- 示例（首页）：

```json
{
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "name": "DexShuffle Random Pokémon Generator",
  "url": "https://dexshuffle.example/",
  "description": "Generate a random Pokémon in one click, or filter by generation, type and Legendary status. Free, instant, no signup.",
  "applicationCategory": "GameApplication",
  "operatingSystem": "Any",
  "browserRequirements": "Requires JavaScript",
  "isAccessibleForFree": true,
  "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }
}
```

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "How do I use the Random Pokémon Generator?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Choose a generation, optionally add up to two types and a Legendary filter, then press Generate Pokémon. The tool builds a pool of every matching species and draws one uniformly at random. No signup, download, or external API call is needed after the page loads."
      }
    }
  ]
}
```

> 实际输出时只把当前页 §7.4 对应分组的全部问答放入 `mainEntity`（首页 6 组，其余页各 4 组）；上面仅展示结构。

### 7.3 内容与内链要求

- 每页正文（不含导航/页脚）至少 300–600 字有用英文内容；首页因全名单与 FAQ 会明显更长。
- 每页必须有：一句价值说明、工具操作说明、算法/规则解释、FAQ、其他工具入口、数据来源与免责声明。
- 关键词自然出现，不堆砌；每页主关键词在 Title、H1、首段、FAQ 中各出现 1–2 次即可。
- 内链锚文本使用描述性词：`Pokémon wheel spinner`、`Pokémon generator`、`Which Pokémon are you quiz`、`Pokémon name generator`，避免 `click here`。
- 首页 4 个工具卡 + 页脚全站链接；内页底部 `More Pokémon tools` 回链；不产生孤立页。
- 首页全名单中每个名字链接到 `/?r={id}`，确保链接为真实 `<a href>`，让爬虫可以发现参数页；这些参数页通过 canonical 合并到首页，不单独追求长尾排名（规则见 §7.5）。

### 7.4 分页 FAQ 定稿（仅本页可见、仅本页输出 FAQPage）

> 规则：FAQ 按页拆分；每页只渲染本页专属问答，FAQPage JSON-LD 只包含本页可见的问答。禁止把同一份 FAQ 复制到多页，禁止输出页面不可见的 FAQPage。首页 6 组，Wheel / Generator / Quiz / Name 各 4 组。

#### 首页 `/`（6 组）

**1. How do I use the Random Pokémon Generator?**
Pick a generation (or keep All generations), optionally add up to two types and a Legendary filter, then press Generate Pokémon. The tool filters the 1,025 species first and draws one uniformly at random; the result card shows its base stats, alternate forms as text, and a Shiny artwork toggle. No signup or external API call is needed after the page loads.

**2. What can I filter by on this page?**
This page filters by generation (Gen 1–9), one or two types, and Legendary/Mythical status. It does not filter by base stats or abilities.

**3. How do dual-type Pokémon work when I filter by type?**
Select up to two types. With Match any, a Pokémon qualifies if it has at least one selected type; with Match both, it must have every selected type. For example, Ghost + Fairy with Match both returns only Mimikyu and Flutter Mane in the current data.

**4. How do I get only Legendary or Mythical Pokémon?**
Set the Legendary filter to Legendary & Mythical only. That pool contains 94 species (71 Legendary and 23 Mythical). Choose Exclude Legendary & Mythical for the other 931 species.

**5. Do Mega Evolutions and regional forms count as separate Pokémon?**
No. The draw pool contains the 1,025 National Dex species, one entry each. Alternate forms such as Mega Charizard X, Alolan Raichu, and Gigantamax Pikachu are listed on the result card as text, but they do not add extra entries or change the odds.

**6. Is every Pokémon equally likely?**
Yes. After filters are applied, every species in the pool has the same chance: 1 divided by the pool size. The generator uses crypto.getRandomValues() with rejection sampling, never Math.random(), so there is no rounding bias toward any generation or species.

#### Wheel `/pokemon-wheel-spinner/`（4 组）

**1. How does the wheel choose a winner?**
Every segment covers an equal angle, and the winner is selected with crypto.getRandomValues() before the animation starts. The wheel then rotates so the pointer lands inside that segment, near its center. Rarity does not change segment size or odds.

**2. How are the Pokémon on the wheel selected?**
The wheel builds a pool from the current generation, type, and Legendary filters, then samples unique species for the 8, 12, 16, or 24 segments. A species appears at most once on a wheel, and changing a filter rebuilds the segments.

**3. Why can't I spin when fewer Pokémon match than segments?**
The wheel never duplicates entries to fill empty slots. If only 9 Pokémon match and you choose 16 segments, Spin is disabled until you lower the segment count or relax the filters.

**4. Does the wheel work with shared links or reduced-motion settings?**
Yes. A shared link containing a valid result ID rebuilds a wheel that includes that Pokémon and highlights it without spinning automatically. If your system requests reduced motion, the wheel skips the spin animation and shows the result immediately.

#### Generator `/pokemon-generator/`（4 组）

**1. What do the six base-stat sliders do?**
Each slider sets a minimum threshold from 0 to that stat's maximum; 0 means Any. A Pokémon must meet every non-zero threshold to stay in the pool. The thresholds apply to the base stats shown on each result card, not to in-game level or nature modifiers.

**2. How do the type and ability filters combine?**
Pick up to two types and choose Match any or Match both. The Ability dropdown keeps Pokémon that have the selected ability, including hidden abilities; all active filters combine with AND, so every condition must match.

**3. Can I generate 6 or 12 Pokémon without duplicates?**
Yes. When the pool has at least as many species as the requested count, the generator uses a Fisher–Yates shuffle to draw unique species. If fewer species match than the requested count, Generate is disabled instead of repeating entries.

**4. How does "Reroll this slot" work?**
Rerolling one card removes every currently displayed Pokémon from the pool and draws one replacement uniformly from what remains. If no other species match the filters, the reroll button is disabled. Each reroll updates the result IDs in the shareable URL.

#### Quiz `/which-pokemon-are-you/`（4 组）

**1. How is my Pokémon type calculated?**
Each of the 10 questions has four options; every option awards +2 points to one type and +1 point to another, for 30 points total. The type with the highest total becomes your result.

**2. What happens if two types tie?**
Ties are resolved by a fixed, published type order rather than another random draw: normal, fighting, flying, poison, ground, rock, bug, ghost, steel, fire, water, grass, electric, psychic, ice, dragon, dark, fairy. The earlier type in that list wins.

**3. How is the Pokémon chosen after my type is decided?**
Once your winning type is known, the quiz draws one Pokémon uniformly from every species that has that type, including dual-type species. The draw uses crypto.getRandomValues() with rejection sampling, so each matching species has the same chance.

**4. Can I retake the quiz or share my result?**
Yes. Back lets you change earlier answers, and Retake quiz clears your answers and result. After finishing, the URL stores your answers, result type, and Pokémon ID, so opening the link reproduces the same type and Pokémon.

#### Name Generator `/pokemon-name-generator/`（4 组）

**1. How are the names generated?**
Each name combines one prefix from the prefix bank with one root from the root bank, such as Frost + Stone = FrostStone. Combinations that repeat the same word stem, such as Frost + frost, are skipped; the remaining valid combinations are shuffled and 10 unique names are drawn.

**2. Why do I get the same names when I reopen a link?**
Every batch uses a numeric seed. The seed is stored in the URL, and the same seed always shuffles the valid combinations into the same 10 names. Press Generate 10 names to create a new seed and a new batch.

**3. Are these official Pokémon names?**
No. They are original word combinations made for fan characters, stories, or games. Any resemblance to an existing name is coincidental, and this tool is not affiliated with The Pokémon Company or Nintendo.

**4. How do I copy names or share a batch?**
Use Copy name next to a single result, or Copy all to copy the 10 names separated by line breaks. Copy share link copies a URL containing the seed so someone else can open the exact same list.

### 7.5 抓取与收录配置

- `robots.txt`：允许全站抓取；声明 `Sitemap: {SITE_ORIGIN}/sitemap.xml`。
- `sitemap.xml`：**只包含 5 个干净页面 URL**（`/`、`/pokemon-generator/`、`/pokemon-wheel-spinner/`、`/which-pokemon-are-you/`、`/pokemon-name-generator/`）；`changefreq` 可省略或设为 `monthly`；`priority` 首页 1.0，其余 0.8。
- **sitemap `lastmod` 规则**：固定取 `data/manifest.json` 的 `dataUpdatedAt`，当前为 **`2026-12-23`**；只有数据更新导致 `dataUpdatedAt` 变化时才更新 `lastmod`。不得使用构建日期自动刷新，否则属于虚假 `lastmod`。
- **参数页 / 唯一结果页索引策略**（当前采用：canonical 回干净页 + 不单独进 sitemap + 不加 noindex）：
  - 所有带查询参数的页面——`/?r=25`、`/?gen=1&type=electric`、`/pokemon-generator/?...`、`/pokemon-wheel-spinner/?...`、`/which-pokemon-are-you/?a=...&r=...`、`/pokemon-name-generator/?seed=...`——一律 **canonical 回对应干净页面**（首页 `/`，其余 `/{path}/`），**不单独加入 sitemap**。
  - **不加 `noindex`**：让这些参数页可以被抓取，但通过 canonical 把索引信号合并到干净页面，避免 1025 个 `/?r={id}` 产生重复索引。
  - 首页名单中的 `/?r={id}` 链接保持真实 `<a href>`，用于让爬虫发现参数页；不单独做 SEO 落地页，也不为其争取长尾排名。
  - 如果以后要做单只详情页（如 `/pokemon/pikachu/`），再单独定义详情页的 canonical、sitemap 与内链；首期不做。
  - 页面 canonical 使用绝对 URL、不带查询参数；`og:url` 同步使用干净 URL。
- 静态托管：确保 `/pokemon-generator/` 等路径返回 200（目录式 `index.html`）；无斜杠 301 到带斜杠；404 页面返回真实 404 状态。
- 上线后：GSC 提交 sitemap，逐页 URL Inspection 检查 5 个干净页面；参数页抽查 canonical 是否指向正确、是否未被单独索引；不要为参数页提交 sitemap。
- 数据更新日：页脚显示 `Data updated December 23, 2026` 并链接 PokeAPI；只有 `dataUpdatedAt` 变化时才同步更新页脚日期与 sitemap `lastmod`。

---

## 8. 埋点与验收

### 8.1 建议埋点

优先使用无 Cookie 的轻量统计（如 Plausible）或 GA4；不采集个人信息。

| 事件名 | 触发时机 | 关键属性 |
|---|---|---|
| `generate` | 首页/Generator 生成成功 | `page`、`pool_size`、`count`、`gen`、`types`、`legendary` |
| `reroll` | Generator 单格重抽 | `page`、`slot`、`pool_size` |
| `spin` | 转盘停止并出结果 | `segments`、`pool_size`、`result_id` |
| `quiz_complete` | 完成第 10 题并出结果 | `type`、`pokemon_id` |
| `quiz_share` | 点击 Copy link / Share result | `type`、`pokemon_id` |
| `name_generate` | 生成 10 个名字 | `seed` |
| `copy_name` | 复制单个/全部名字 | `mode`（`single`/`all`） |
| `copy_link` | 复制结果链接 | `page` |
| `filter_change` | 任一筛选变更 | `page`、`filter`、`value` |

### 8.2 功能验收用例

| 编号 | 页面 | 操作 | 预期 |
|---|---|---|---|
| T01 | 首页 | 默认加载 | 选中 `All generations`，池 1,025；只请求 `pokemon.json`；无结果卡 |
| T02 | 首页 | 打开 `?gen=1&type=electric` | 只请求 `gen-1.json`；池 9（Pikachu、Raichu、Magnemite、Magneton、Voltorb、Electrode、Electabuzz、Jolteon、Zapdos） |
| T03 | 首页 | Ghost + Fairy + Match both | 池 2（Mimikyu、Flutter Mane） |
| T04 | 首页 | Legendary = Legendary & Mythical only | 池 94；Exclude 为 931 |
| T05 | 首页 | 生成后复制 URL 重开 | 同一只宝可梦直接显示，不重新随机 |
| T06 | 首页 | 查看源代码 | 含 1025 个名称与 `#0001`–`#1025` 表格行 |
| T07 | Generator | Gen 1 + Water + count 6 | 池 32；生成 6 只不重复；`r` 有 6 个 ID |
| T08 | Generator | Gen 1 + Electric + count 12 | 池 9；Generate 禁用并提示数量不足 |
| T09 | Generator | HP ≥ 150 | 池 15；Speed ≥ 120 池 44；Ability Levitate 池 32 |
| T10 | Generator | 单格重抽 | 新宝可梦不等于当前任意已展示 ID；URL 更新 |
| T11 | Wheel | Gen 1 + Electric + segments 8 | 池 9，转盘 8 格不重复；可旋转并出结果 |
| T12 | Wheel | Gen 1 + Electric + segments 16 | 池不足 16，Spin 禁用并提示 |
| T13 | Wheel | 旋转后刷新带 `r` 的 URL | 不自动旋转，显示同一结果并高亮对应扇区；`r` 非法时不显示结果、不自动旋转 |
| T14 | Quiz | 全选 A / B / C / D | 分别胜出 bug（4 分）/ rock（4 分）/ psychic（5 分）/ poison（4 分） |
| T15 | Quiz | `a=2222222222` 打开 | 复算 psychic，结果宝可梦含 psychic 属性 |
| T16 | Quiz | 返回修改第 3 题 | 分数重算，无旧结果残留 |
| T17 | Name | `seed=123456789` | 输出 §6.5 规定的 10 个名字，顺序一致 |
| T18 | Name | 点击 Generate | 种子与名字变化；刷新后因 URL 带 seed 保持不变 |
| T19 | 全站 | 数据加载完成后断网再操作 | 生成/重抽/旋转/测试/起名均可用 |
| T20 | 全站 | 键盘 Tab + Enter 完成主流程 | 焦点可见，无键盘陷阱，结果有 live region 播报 |

### 8.3 随机与公平性验收

| 测试 | 方法 | 通过标准 |
|---|---|---|
| 无筛选 1000 次 | 记录 9 个世代频数，期望见 §4.3 | 卡方 χ² < 20.09（df=8，α=0.01） |
| Gen 1 Electric 1000 次 | 9 只各期望 111.1 | 卡方 χ² < 20.09（df=8，α=0.01） |
| 8 格转盘 1000 次 | 8 格各期望 125 | 卡方 χ² < 18.48（df=7，α=0.01） |
| 静态检查 | 搜索源码 `Math.random` | 宝可梦抽取/转盘/测试路径 0 处使用 |
| 无偏抽样 | 审查 `randomInt` | 拒绝采样；无 `Math.round`/取模偏斜 |

### 8.4 性能与可访问性验收

- Lighthouse 移动端：Performance ≥ 90、Accessibility ≥ 95、Best Practices ≥ 95、SEO = 100（以实际环境为准，核心是 LCP < 2.5s、CLS < 0.1、无控制台错误）。
- 首页 HTML 大小合理（目标 < 300 KB，1025 行表格与 FAQ 均静态输出）；Gzip/Brotli 后更小。
- 数据就绪后，生成/重抽/测试计算耗时 < 100ms（Performance 面板或 `performance.now()` 测量）。
- axe DevTools 无严重/致命问题；键盘可完成 5 页主流程；`prefers-reduced-motion` 下无旋转动画。
- 结果播报、按钮 `aria-label`、表格 `<caption>`、表单 `<fieldset>/<legend>` 全部到位。

### 8.5 上线后验收节奏

| 时间 | 检查项 | 通过标准 |
|---|---|---|
| 上线 2 周 | GSC 收录 | 5/5 页面已收录；无“已抓取但未编入索引” |
| 上线 3–4 周 | 核心词表现 | `pokemon random generator` 有曝光；进入前 20 为达标 |
| 上线 1 个月 | 参与时长 | 平均参与时长 > 60 秒；重点对比第一名 ptgigi.com 约 6 秒 |
| 每次改动后 | 自查两条 | ① 无外部请求可生成结果；② 1000 次抽取世代占比符合数量占比 |
| 每次改动后 | 回归 | 本文档 §8.2 全部用例 + §8.3 随机测试 |

---

## 9. 技术实现建议与目录约定

- **推荐栈**：Astro（静态输出）或纯 HTML + 原生 ES Modules；不引入客户端 UI 框架运行时。Astro 可在构建期读取 `data/pokemon.json` 生成首页 1025 行表格与 FAQ，并把交互脚本按页拆成小模块。
- **数据接入**：
  - 构建期读取 `data/pokemon.json`、`data/types.json`、`data/manifest.json`。
  - 运行时默认请求 `/data/pokemon.json`（首页及其他工具页）；仅当首页 URL 指定单个 `gen=n` 时请求 `/data/generations/gen-{n}.json`；名字页不请求宝可梦数据。构建时需把 `data/` 复制到静态根目录 `/data/`（例如 Astro 构建钩子复制到 `public/data/`）。
  - 图片目录 `public/images/` 直接作为静态资源根 `/images/`，记录中的 `sprite`/`shinySprite` 路径已按此约定生成。
- **建议模块拆分**：
  - `lib/random.js`：`randomInt`、`sampleUnique`、`mulberry32`（仅名字页）。
  - `lib/pool.js`：筛选条件解析、`buildPool`、URL 参数编解码。
  - `lib/quiz.js`：题目矩阵、计分、平局裁决。
  - `lib/names.js`：词库、组合、种子洗牌。
  - `components/`：`ResultCard`、`TypeBadge`、`StatBars`、`FilterBar`、`Faq`、`Header`、`Footer`。
- **静态托管**：Cloudflare Pages / Netlify / Vercel 静态部署均可；开启 Brotli/Gzip 与长缓存（图片带 hash 或 immutable；JSON 可按部署版本刷新）；不配置任何运行时函数。
- **构建校验**：CI 中运行 `npm run verify`；若数据计数变化或图片缺失，阻止部署。站点构建后再跑一次链接检查（5 页互链、无 404）与 HTML 断言（1025 行、FAQ 首页 6 组/其余各 4 组且无跨页重复、JSON-LD 可解析）。
- **本轮不实现**：站点源码与部署配置。数据包、脚本与文档已就绪，可直接作为下一阶段实现输入。

---

## 10. 风险、边界与后续迭代

### 10.1 风险与应对

| 风险 | 影响 | 应对 |
|---|---|---|
| PokeAPI 数据更新导致数量不再是 1025 | 文案、测试、结构化数据不一致 | `verify-data.mjs` 失败阻止发布；按 §4.7 同步更新 |
| 首页 HTML 过大导致 LCP 变差 | 排名与体验下降 | 全名单不加载图片；压缩 HTML；默认只取 `pokemon.json`（Brotli 约 115 KB），具体 `gen=n` 链接才取 `gen-{n}.json`；LCP 元素不使用大图 |
| 转盘格数多时文字拥挤 | 可读性下降 | 截断 + 缩小字号 + `sr-only` 列表；必要时 24 格只显示编号/简称 |
| 用户误以为官方站点 | 商标/信任风险 | 站名/Logo/域名去 Pokémon 化；页脚固定免责声明；不使用官方素材做 Logo |
| URL 参数被篡改 | 状态错乱/报错 | 严格解析与回退；`r` 必须通过池校验；非法参数静默回退默认 |
| 随机结果被质疑有偏 | 信任受损 | 公开算法说明；crypto + 拒绝采样；提供公平性测试与可复现 URL |
| 图片下载失败/缺失 | 结果卡破图 | 构建期校验 2050 张文件存在；运行时 `onerror` 显示占位图与名称 |
| FAQ 结构化数据与可见内容不一致 | 富媒体结果被罚 | 分页 FAQ 组件同源渲染，每页 FAQPage 只含本页可见问答；CI 校验 JSON-LD 文本与 DOM 文本一致且无跨页重复 |

### 10.2 后续迭代（首期之后）

1. 等首页有稳定排名后，再评估 `pokemon randomizer`（KD 45）、`random pokemon`（KD 41.7）等中等难度词的内页。
2. 评估对手的 9 个工具页，但一次只补 1–2 个，优先与现有数据强相关的（属性克制表、队伍规划器）。
3. 数据增强：多语言简介、形态图（需评估版权与体积）、地区图鉴编号。
4. 交互增强：结果历史（仅本地 `localStorage`，需隐私说明）、更多分享卡片（OG 动态图需静态生成，不用运行时函数）。
5. 若新增页面，必须复用本文件的随机、URL、FAQ、免责声明与验收规范，不另起一套。

---

## 附录 A：数据交付核对清单

- [x] `data/pokemon.json`：1025 条，id 连续 1–1025，字段完整。
- [x] `data/generations/gen-1.json` … `gen-9.json`：数量 151/100/135/107/156/72/88/96/120，合并等于全量。
- [x] `data/types.json`：18 个核心属性，六个克制关系数组对称且无未知属性。
- [x] `data/manifest.json`：计数、世代计数、来源、文件映射、数据日期。
- [x] `data/quality-report.json`：56/56 通过。
- [x] `public/images/pokemon/0001.webp` … `1025.webp`：1025 张普通图。
- [x] `public/images/pokemon/shiny/0001.webp` … `1025.webp`：1025 张异色图。
- [x] `public/images/images-manifest.json`：2050 张、0 失败、约 40.9 MB。
- [x] `scripts/fetch-data.mjs`、`scripts/fetch-images.py`、`scripts/verify-data.mjs` 可重复运行。
- [x] `package.json`：`npm run data`、`npm run images`、`npm run verify`、`npm run data:all`。
