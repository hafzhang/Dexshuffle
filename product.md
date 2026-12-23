我先查看第一页排名最高的两个站的页面结构，确认它们使用什么数据来源、生成器怎样实现；同时核实宝可梦数据接口是否可以正常使用。

第一页排名最高的站点页面结构已经拿到了（它的数据是前端异步加载的，正文里写着「Loading Pokémon data...」）。我再看一眼它的源码，确认数据文件放在哪里、结构化数据是怎么写的。

**结论**：分两步做——**数据**：用 PokeAPI 抓一次，存成自己的 JSON 文件（本轮实测这个接口返回 `count: 1025`，也就是 1025 个宝可梦种类）；**生成**：全部用纯前端 JavaScript 在浏览器里算，不调外部接口。页面共 5 个，按 KD 从低到高上线。这一轮我实测了第一页排名的对手站点 randompokemonpicker.com：它的正文里只有一句「Loading Pokémon data...」，说明数据是页面加载后才由前端拉取的；因此，如果你把 1025 只宝可梦的名单直接写进 HTML，这是最容易拉开的第一个差距。

## 一、宝可梦数据从哪里来、怎么存

1. **抓三个接口，一次性存成本地 JSON**（上线后不再调 PokeAPI，避免别人接口一慢，你的页面也跟着慢）：
   - `/api/v2/pokemon-species`：1025 条，含名字、图鉴编号、世代、进化链、简介
   - `/api/v2/pokemon`：形态（Mega、超极巨、地区形态都在这条里，数量比 1025 多）、属性、六项基础数值、特性
   - `/api/v2/type`：18 个属性的克制关系（给「按属性筛」和「which pokemon are you」用）
2. **每条只保留用得上的字段**，做成 `data/pokemon.json`：`{id, name, slug, gen, types[], stats{}, forms[], legendary, mythical, evolutionStage, sprite}`。再按世代拆成 9 个文件按需加载，首屏只拉首页要用的 Gen 1——全量一次性加载会把首屏拖慢。
3. **图片不要热链别人的 CDN**（对手自建了 `cdn.randompokemonpicker.com` 的图）。用 PokeAPI 指向的官方 artwork/home 图，下载到自己仓库压成 webp，每张写 `alt="Pikachu artwork"`。
4. 加一个 `npm run data` 之类的脚本重抓数据，页面底部写「数据更新于 YYYY-MM-DD」+ 链接到 PokeAPI——被问到数据出处时你有答案。

## 二、随机到底怎么算（生成逻辑）

1. **先筛池子再抽**：把「世代 + 属性 + 是否传说」过滤后的候选数组存起来，从里面抽——不要抽完再判断要不要重来（那样筛得严时会死循环）。
2. **真随机**：`crypto.getRandomValues()` 取随机数再用拒绝采样去模（避免 `Math.random()` 的偏斜），每只概率相等。**不要写 `Math.round()` 这种带偏的算法**，也不要每次刷新都是同一只。
3. **不重复**：抽 6 只（队伍模式）时用洗牌抽前 n 个（Fisher–Yates）；单格重抽时从「排除当前那几只」的池子里抽。
4. **分享可复现**：把筛选条件写进 URL（`/?gen=1&type=electric&count=6&legendary=no`），打开就能还原条件、重新抽一次；结果本身也可以写进参数（`?r=25,6,150`）方便用户分享「我抽到了什么」。对手已经这么做了（它 FAQ 里写「筛选条件会更新地址栏」），这既方便传播，也给你长尾入口。
5. **角色形态只作文字说明，不自己画**；异色切换就是个布尔开关换图 URL，不难做。

## 三、5 个页面各怎么做（完整模块表已存表「宝可梦随机生成器站·每页模块与生成逻辑」）

| 页面 | 目标词（KD） | 页面主结构 |
|---|---|---|
| 首页 `/` | pokemon random generator（12.3） | 筛选条 → Generate 按钮 → 结果卡（图、名、属性、编号、一句话）→ 8~10 组 FAQ → **1025 只全名单表（写进 HTML）** |
| `/pokemon-generator/` | pokemon generator（17.6） | 多维筛选器（世代/属性/六维滑块/特性）+ 一次出 1、6、12 只 + 单只 reroll |
| `/pokemon-wheel-spinner/` | pokemon wheel spinner（16） | SVG 转盘（8/12/16/24 格）+ 转动动画 + 指针 + 结果卡 |
| `/which-pokemon-are-you/` | which pokemon are you（24.6） | 8~10 道题 → 加权到属性 → 该属性里随机一只 → 结果可分享 |
| `/pokemon-name-generator/` | pokemon name generator（39.3） | 前缀 × 词根组合出 10 个名字，可一键复制 |

**首页是成败那一页**，四个必做点：
- **全名单写进 HTML**：1025 只的名字 + 编号 + 属性做成 `<table>`（或 `<ul>` 带详情链接）。对手这一块是前端加载的（本轮实测正文只有「Loading Pokémon data...」），搜索引擎首轮抓不到；你写死它就多了几百个长尾词的入口。
- **FAQ 抄问法、自己写答案**：对手首页的 FAQ 问法很值得对标（怎么用、能筛什么、双属性怎么筛、只要传说的怎么办、Mega 和地区形态算不算、性格是筛什么、能不能分享筛选、怎么看数值和异色、和 wheel 有什么区别）。8~10 组，每组 2~3 句，别写给搜索引擎看的空话。
- **按钮和结果用真实 DOM**（不是 canvas），结果卡带 `<h2>`、属性标签、`alt`；按钮加 `aria-label`。
- **内链**：首页 → 4 个内页各一处；每页底部「其他工具」回链，不留孤立页。

**TDK 示例（英文照写）**：
- 首页 Title：`Random Pokémon Generator – Pick Random Pokémon (Gen 1–9)`；Description：`Generate a random Pokémon in one click, or filter by generation, type and Legendary status. Free, instant, no signup.`
- wheel 页 Title：`Pokémon Wheel Spinner – Spin for a Random Pokémon`；quiz 页 Title：`Which Pokémon Are You? – 10-Question Personality Quiz`

## 四、技术和合规上的硬要求

- **纯静态站**（Astro / Next export / 干脆 HTML+JS 都行），5 页，一次构建完推 CDN；首屏 LCP 压到 2.5 秒内，生成结果 < 100ms。
- **结构化数据**：首页和各工具页加 `WebApplication` + `FAQPage`（只用首页那批问答）+ `BreadcrumbList`；结果不动态注入结构化数据。
- **商标红线**：域名、站名、logo 都不带 Pokémon 字样，页面评论/结果里只出现宝可梦的名字；每页页脚一句「Unofficial fan tool, not affiliated with The Pokémon Company / Nintendo」。
- **每页至少 300~600 字有用文本**（筛选各项什么意思、结果怎么算、常见问题），别只放一个按钮就完事。
- **不要一次性抄对手那 9 个工具页**（wheel、team planner、type chart、breeding calculator…）。第一批就这 5 页；`pokemon randomizer`（KD 45）和 `random pokemon`（KD 41.7）已经到中等，等站有排名了再补内页。

## 五、验收

1. 上线 **2 周**：5 页全部被收录（GSC 里逐页查）。
2. 上线 **3~4 周**：`pokemon random generator` 有没有曝光、有没有进前 20。
3. 上线 **1 个月**：页面停留能不能过 60 秒——第一名 ptgigi.com 只有 6 秒，这个数字是你最直观的超越信号。
4. 每次改动后自查两条：页面能否在无外部请求下生成结果；随机 1000 次，8 个世代的出现率是否符合各自数量占比（不偏最佳）。