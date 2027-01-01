# 风起地 · 资源总目录

> 由 `scripts/build-catalog.cjs` 从 `rules.js` 与 `assets/角色动作清单.json` 生成。现行状态以规则为准；历史设计稿与退役素材不参与现行统计。

- [返回仓库首页](../README.md) · [基线验收报告](acceptance/T0-基线核对.md) · [归档与退役索引](../archive/README.md)
- [现行角色与怪物汇总](catalog/风起地-角色汇总.html) · [现行动作预览](catalog/角色动作预览.html)
- [历史须弥战斗图鉴](../archive/design/sumeru/须弥战斗图鉴.html) · [历史枫丹战斗图鉴](../archive/design/fontaine/枫丹战斗图鉴.html)
- [统一立绘图集](../assets/runtime/units/portraits.webp) · [卡面对照](media/screenshots/portrait-comparison.webp) · [来源与重建](art/prompts.md#portraits)
- 现行技能演示（离线版战斗画布录制，按文件路径从 Git 恢复） · [神里绫华-雪暴](media/screenshots/ayaka-fx.gif) · [玛薇卡-坠日斩痕](media/screenshots/mavuika-fx.gif) · [雷电影-纵斩](media/screenshots/raiden-fx.gif) · [刻晴-空间斩](media/screenshots/keqing-fx.gif) · [芙宁娜-万众狂欢](media/screenshots/furina-fx.gif) · [阿蕾奇诺-赤月](media/screenshots/arlecchino-fx.gif) · [八重神子-三连落雷](media/screenshots/yae-fx.gif) · [神里绫人-瞬水剑](media/screenshots/ayato-fx.gif) · [珊瑚宫心海-游鱼与化海月](media/screenshots/kokomi-fx.gif)
- [六章资源索引 CSV](资源索引.csv)（可直接用表格软件按中文名、别名、ID 筛选）
- [T6 外部资料台账](external/README.md)（仓库外 46 项，独立计数，不纳入主线或发布包）

## 一眼看懂状态

| 项目 | 当前值 | 说明 |
| --- | ---: | --- |
| 章节 / 可玩关卡 | 6 / 54 | 六章各 9 关，按关卡逐步开放角色 |
| 现行解锁角色 | 57 | 52 名部署、5 名守护；按 `levels[].unlocks` 去重 |
| 留档角色 | 2 | 坎蒂丝（`candace`，原 4-8 设计留档）、卡齐娜（`kachina`，原 6-2 设计留档），现行不可部署 |
| 怪物定义 | 74 | 关卡编队 73 种、召唤 1 种；按稳定 ID 唯一 |
| 动作清单 | 59 ID / 309 帧 | 含 坎蒂丝、卡齐娜留档；现行 57 人与留档各按 ID 关联 |

状态约定：**现行**指能从当前选关/选人入口使用；**留档**指保留资料但不参与当前部署；**历史设计稿**冻结在归档页；**退役**需有证据、替代项与恢复路径。
- 同内容设计别名：**60** 对已按 blob 核对并合并，旧路径与恢复命令见[归档索引](../archive/README.md#aliases)。
- **退役**：绮良良（`kirara`）整组 8 件在 [archive/retired/kirara/](../archive/retired/kirara/)，不参与现行阵容、运行与图集生成。
- **待核**：`assets/casts.png`、`assets/fontaine/salon.png`、`assets/raiden-cutin.webp`、`assets/raiden-eye.webp` 原位保留，依据与去向见[归档索引](../archive/README.md#pending)，不按搜索无结果删除。

### 放置规则（新增资源先看这里）

- 角色透明原画：`assets/source/poses/<设计目录>/<名>_<动作>.png`；动作清单留在 `assets/角色动作清单.json`，其中 `frames[].file` 相对 `assets/`。不要按名字猜路径。
- 怪物姿态：`assets/source/enemies/<章节键>/<名>_<状态>.png`；运行图集仍在 `assets/combat/`，由 `node build.cjs`（含 `packposes.cjs`）生成，不手改。
- 运行图片：`assets/runtime/{scenes,units,summons,effects,inazuma-enemies,sumeru,fontaine,natlan}/`，使用 ASCII 路径和 PNG/WebP，构建才能内嵌。
- 设计稿与提示词：`docs/design/<章节键>/{heroes,enemies}/`；规范与制作记录：`docs/art/`；通用与章节截图：`docs/media/screenshots/`；历史图鉴与冻结稿：`archive/design/`；退役素材：`archive/retired/<单位ID>/`。
- 新增/改名单后运行 `node scripts/sync-catalog-data.cjs`、`node scripts/sync-catalog-pages.cjs`、`node scripts/build-catalog.cjs` 与 `node build.cjs`，再运行资源检查和测试。新增展示页/旧地址跳转的规则见 [UNITS.md](../UNITS.md)。

### 状态、来源与更新索引

- 每个新增/迁移资源要在迁移表或本目录的对应章节登记：来源（原路径/提交/哈希）、状态（现行/测试关/留档/历史/退役/待核）、实际去向与恢复方法。只有规则或动作清单能证明其现行身份，不能按名称或“搜索无结果”判定退役。
- 新增角色：先登记 `rules.js` 的 `heroes` 与 `levels[].unlocks`，再把各姿态放 `assets/source/poses/<设计目录>/` 并更新 `assets/角色动作清单.json` 的 `frames`；顺序、动作名与 `file` 以清单为唯一依据。
- 新增怪物/效果：运行图放 `assets/runtime/` 并接 `scene.js` 或对应章节特效模块；画风与帧参考放 `assets/source/enemies/<章节键>/`。旧图鉴或退役证据放 `archive/`，不得放回运行目录。
- 更新索引与重建：运行 `node scripts/sync-catalog-data.cjs` → `node scripts/sync-catalog-pages.cjs` → `node scripts/build-catalog.cjs` → `node build.cjs`，然后跑 `node --test tests/resources.test.cjs`、完整 Node 测试、`node check.cjs`、`node tests/viewport-browser.cjs` 与 `node tests/archive-browser.cjs`。
- 提交边界：不提交本地生成的 `风起地.html`、`node_modules/`、缓存或临时截图。外部资料只在 [T6 台账](external/README.md) 登记，原件不放进本仓。

## 中文名、别名与 ID 速查

| 中文名 | 别名 | ID | 类型 | 现行状态 | 首个可用关 |
| --- | --- | --- | --- | --- | --- |
| [安柏](#hero-ember) | — | `ember` | 部署 | 现行 | 1-1 |
| [阿贝多](#hero-gold) | — | `gold` | 部署 | 现行 | 1-2 |
| [凯亚](#hero-frost) | — | `frost` | 部署 | 现行 | 1-3 |
| [丽莎](#hero-lisa) | — | `lisa` | 部署 | 现行 | 1-4 |
| [可莉](#hero-klee) | — | `klee` | 部署 | 现行 | 1-5 |
| [班尼特](#hero-bennett) | — | `bennett` | 部署 | 现行 | 1-5 |
| [迪卢克](#hero-diluc) | — | `diluc` | 守护 | 现行 | 1-6 |
| [诺艾尔](#hero-noelle) | — | `noelle` | 部署 | 现行 | 1-7 |
| [琴](#hero-jean) | — | `jean` | 部署 | 现行 | 1-8 |
| [温迪](#hero-venti) | — | `venti` | 部署 | 现行 | 1-9 |
| [凝光](#hero-ningguang) | — | `ningguang` | 部署 | 现行 | 2-1 |
| [行秋](#hero-xingqiu) | — | `xingqiu` | 部署 | 现行 | 2-2 |
| [甘雨](#hero-ganyu) | — | `ganyu` | 部署 | 现行 | 2-3 |
| [白术](#hero-baizhu) | — | `baizhu` | 部署 | 现行 | 2-4 |
| [刻晴](#hero-keqing) | — | `keqing` | 部署 | 现行 | 2-5 |
| [魈](#hero-xiao) | — | `xiao` | 守护 | 现行 | 2-6 |
| [胡桃](#hero-hutao) | — | `hutao` | 部署 | 现行 | 2-7 |
| [闲云](#hero-xianyun) | — | `xianyun` | 部署 | 现行 | 2-8 |
| [钟离](#hero-zhongli) | — | `zhongli` | 部署 | 现行 | 2-9 |
| [托马](#hero-thoma) | — | `thoma` | 部署 | 现行 | 3-1 |
| [宵宫](#hero-yoimiya) | — | `yoimiya` | 部署 | 现行 | 3-2 |
| [神里绫华](#hero-ayaka) | — | `ayaka` | 部署 | 现行 | 3-3 |
| [神里绫人](#hero-ayato) | — | `ayato` | 部署 | 现行 | 3-4 |
| [八重神子](#hero-yae) | — | `yae` | 部署 | 现行 | 3-5 |
| [枫原万叶](#hero-kazuha) | — | `kazuha` | 部署 | 现行 | 3-5 |
| [荒泷一斗](#hero-itto) | — | `itto` | 部署 | 现行 | 3-6 |
| [九条裟罗](#hero-sara) | — | `sara` | 守护 | 现行 | 3-7 |
| [雷电影](#hero-raiden) | — | `raiden` | 部署 | 现行 | 3-8 |
| [珊瑚宫心海](#hero-kokomi) | — | `kokomi` | 部署 | 现行 | 3-9 |
| [提纳里](#hero-tighnari) | — | `tighnari` | 部署 | 现行 | 4-1 |
| [妮露](#hero-nilou) | — | `nilou` | 部署 | 现行 | 4-2 |
| [纳西妲](#hero-nahida) | — | `nahida` | 部署 | 现行 | 4-3 |
| [流浪者](#hero-wanderer) | — | `wanderer` | 部署 | 现行 | 4-4 |
| [赛诺](#hero-cyno) | — | `cyno` | 守护 | 现行 | 4-5 |
| [珐露珊](#hero-faruzan) | — | `faruzan` | 部署 | 现行 | 4-6 |
| [艾尔海森](#hero-alhaitham) | — | `alhaitham` | 部署 | 现行 | 4-7 |
| [多莉](#hero-dori) | — | `dori` | 部署 | 现行 | 4-8 |
| [迪希雅](#hero-dehya) | — | `dehya` | 部署 | 现行 | 4-9 |
| [夏洛蒂](#hero-charlotte) | — | `charlotte` | 部署 | 现行 | 5-1 |
| [林尼](#hero-lyney) | — | `lyney` | 部署 | 现行 | 5-2 |
| [芙宁娜](#hero-furina) | — | `furina` | 部署 | 现行 | 5-3 |
| [爱可菲](#hero-escoffier) | — | `escoffier` | 部署 | 现行 | 5-3 |
| [娜维娅](#hero-navia) | — | `navia` | 部署 | 现行 | 5-4 |
| [夏沃蕾](#hero-chevreuse) | — | `chevreuse` | 部署 | 现行 | 5-5 |
| [阿蕾奇诺](#hero-arlecchino) | — | `arlecchino` | 部署 | 现行 | 5-6 |
| [克洛琳德](#hero-clorinde) | 克洛林德；克洛林德（设计名） | `clorinde` | 守护 | 现行 | 5-7 |
| [希格雯](#hero-sigewinne) | — | `sigewinne` | 部署 | 现行 | 5-8 |
| [那维莱特](#hero-neuvillette) | — | `neuvillette` | 部署 | 现行 | 5-9 |
| [基尼奇](#hero-kinich) | — | `kinich` | 部署 | 现行 | 6-1 |
| [玛拉妮](#hero-mualani) | — | `mualani` | 部署 | 现行 | 6-2 |
| [欧洛伦](#hero-ororon) | — | `ororon` | 部署 | 现行 | 6-3 |
| [恰斯卡](#hero-chasca) | — | `chasca` | 部署 | 现行 | 6-4 |
| [玛薇卡](#hero-mavuika) | — | `mavuika` | 部署 | 现行 | 6-5 |
| [茜特菈莉](#hero-citlali) | — | `citlali` | 部署 | 现行 | 6-6 |
| [希诺宁](#hero-xilonen) | — | `xilonen` | 部署 | 现行 | 6-7 |
| [伊安珊](#hero-iansan) | — | `iansan` | 部署 | 现行 | 6-8 |
| [丝柯克](#hero-skirk) | — | `skirk` | 部署 | 现行 | 6-9 |
| [坎蒂丝](#hero-candace) | 坎蒂斯（不采用） | `candace` | 留档 | 留档 | 留档（原 4-8） |
| [卡齐娜](#hero-kachina) | 卡齐娜（留档，不登场） | `kachina` | 留档 | 留档 | 留档（原 6-2） |
| [丘丘人](#monster-scout) | — | `scout` | 普通敌人／关卡编队 | 现行怪物定义 | 1-1 |
| [棍棒丘丘人](#monster-guard) | — | `guard` | 普通敌人／关卡编队 | 现行怪物定义 | 1-3 |
| [岩盾丘丘人](#monster-rock) | — | `rock` | 普通敌人／关卡编队 | 现行怪物定义 | 1-5 |
| [丘丘人暴徒](#monster-brute) | — | `brute` | 普通敌人／关卡编队 | 现行怪物定义 | 1-7 |
| [愚人众火枪](#monster-musketeer) | — | `musketeer` | 普通敌人／关卡编队 | 现行怪物定义 | 2-1 |
| [愚人众雷莹](#monster-cicinMage) | — | `cicinMage` | 普通敌人／关卡编队 | 现行怪物定义 | 2-2 |
| [雷莹](#monster-cicin) | — | `cicin` | 普通敌人／召唤 | 现行怪物定义 | 2-2 |
| [愚人众雷锤](#monster-hammer) | — | `hammer` | 普通敌人／关卡编队 | 现行怪物定义 | 2-3 |
| [愚人众冰胖](#monster-cryoGunner) | — | `cryoGunner` | 普通敌人／关卡编队 | 现行怪物定义 | 2-4 |
| [野伏·阵刀番](#monster-jintou) | — | `jintou` | 野伏／关卡编队 | 现行怪物定义 | 3-1 |
| [野伏·火付番](#monster-hitsuke) | — | `hitsuke` | 野伏／关卡编队 | 现行怪物定义 | 3-2 |
| [野伏·机巧番](#monster-kikou) | — | `kikou` | 野伏／关卡编队 | 现行怪物定义 | 3-2 |
| [海乱鬼·炎威](#monster-enwai) | — | `enwai` | 海乱鬼／关卡编队 | 现行怪物定义 | 3-8 |
| [海乱鬼·雷腾](#monster-raikou) | — | `raikou` | 海乱鬼／关卡编队 | 现行怪物定义 | 3-8 |
| [遗迹机兵·侦察者](#monster-scout-machine) | — | `scout-machine` | 遗迹机兵／关卡编队 | 现行怪物定义 | 3-7 |
| [遗迹机兵·歼击者](#monster-destroyer) | — | `destroyer` | 遗迹机兵／关卡编队 | 现行怪物定义 | 3-7 |
| [遗迹机兵·防卫者](#monster-defender) | — | `defender` | 遗迹机兵／关卡编队 | 现行怪物定义 | 3-6 |
| [火飘浮灵](#monster-pyro) | — | `pyro` | 飘浮灵／关卡编队 | 现行怪物定义 | 3-3 |
| [水飘浮灵](#monster-hydro) | — | `hydro` | 飘浮灵／关卡编队 | 现行怪物定义 | 3-3 |
| [雷飘浮灵](#monster-electro) | — | `electro` | 飘浮灵／关卡编队 | 现行怪物定义 | 3-5 |
| [冰飘浮灵](#monster-cryo) | — | `cryo` | 飘浮灵／关卡编队 | 现行怪物定义 | 3-4 |
| [风飘浮灵](#monster-anemo) | — | `anemo` | 飘浮灵／关卡编队 | 现行怪物定义 | 3-4 |
| [岩飘浮灵](#monster-geo) | — | `geo` | 飘浮灵／关卡编队 | 现行怪物定义 | 3-6 |
| [草飘浮灵](#monster-dendro) | — | `dendro` | 飘浮灵／关卡编队 | 现行怪物定义 | 3-5 |
| [浮游草蕈兽](#monster-sporeLeaf) | — | `sporeLeaf` | 蕈兽／关卡编队 | 现行怪物定义 | 4-1 |
| [伸缩风蕈兽](#monster-stretchGale) | — | `stretchGale` | 蕈兽／关卡编队 | 现行怪物定义 | 4-1 |
| [伸缩火蕈兽](#monster-stretchFlare) | — | `stretchFlare` | 蕈兽／关卡编队 | 现行怪物定义 | 4-2 |
| [浮游水蕈兽](#monster-sporeTide) | — | `sporeTide` | 蕈兽／关卡编队 | 现行怪物定义 | 4-2 |
| [伸缩岩蕈兽](#monster-stretchStone) | — | `stretchStone` | 蕈兽／关卡编队 | 现行怪物定义 | 4-3 |
| [伸缩雷蕈兽](#monster-stretchVolt) | — | `stretchVolt` | 蕈兽／关卡编队 | 现行怪物定义 | 4-3 |
| [浮游风蕈兽](#monster-sporeGale) | — | `sporeGale` | 蕈兽／关卡编队 | 现行怪物定义 | 4-4 |
| [镀金旅团·灵风猎手](#monster-galeHuntress) | — | `galeHuntress` | 镀金旅团／关卡编队 | 现行怪物定义 | 4-4 |
| [镀金旅团·炽沙叙事人](#monster-scorchNarrator) | — | `scorchNarrator` | 镀金旅团／关卡编队 | 现行怪物定义 | 4-5 |
| [镀金旅团·叶轮舞者](#monster-leafDancer) | — | `leafDancer` | 镀金旅团／关卡编队 | 现行怪物定义 | 4-5 |
| [镀金旅团·魔岩役使](#monster-stoneEnchanter) | — | `stoneEnchanter` | 镀金旅团／关卡编队 | 现行怪物定义 | 4-6 |
| [圣骸飞蛇](#monster-boneSerpent) | — | `boneSerpent` | 圣骸兽／关卡编队 | 现行怪物定义 | 4-6 |
| [圣骸赤鹫](#monster-boneVulture) | — | `boneVulture` | 圣骸兽／关卡编队 | 现行怪物定义 | 4-7 |
| [圣骸毒蝎](#monster-boneScorpion) | — | `boneScorpion` | 圣骸兽／关卡编队 | 现行怪物定义 | 4-7 |
| [圣骸角鳄](#monster-boneCroc) | — | `boneCroc` | 圣骸兽／关卡编队 | 现行怪物定义 | 4-8 |
| [圣骸牙兽](#monster-boneFang) | — | `boneFang` | 圣骸兽／关卡编队 | 现行怪物定义 | 4-9 |
| [泡泡海马](#monster-bubbleFoal) | — | `bubbleFoal` | 原海异种／关卡编队 | 现行怪物定义 | 5-1 |
| [重甲蟹](#monster-shellCrab) | — | `shellCrab` | 原海异种／关卡编队 | 现行怪物定义 | 5-1 |
| [球球章鱼](#monster-ballOctopus) | — | `ballOctopus` | 原海异种／关卡编队 | 现行怪物定义 | 5-1 |
| [泡泡雄海马](#monster-bubbleStallion) | — | `bubbleStallion` | 原海异种／关卡编队 | 现行怪物定义 | 5-2 |
| [丘丘风行游侠](#monster-galeRogue) | — | `galeRogue` | 丘丘游侠／关卡编队 | 现行怪物定义 | 5-2 |
| [丘丘水行游侠](#monster-tideRogue) | — | `tideRogue` | 丘丘游侠／关卡编队 | 现行怪物定义 | 5-4 |
| [浊水喷吐幻灵](#monster-taintedSpout) | — | `taintedSpout` | 浊水幻灵／关卡编队 | 现行怪物定义 | 5-7 |
| [浊水粉碎幻灵](#monster-taintedCrusher) | — | `taintedCrusher` | 浊水幻灵／关卡编队 | 现行怪物定义 | 5-8 |
| [机关·侦察记录型](#monster-recordHound) | — | `recordHound` | 发条机关／关卡编队 | 现行怪物定义 | 5-3 |
| [机关·算力增幅器](#monster-clockAmp) | — | `clockAmp` | 发条机关／关卡编队 | 现行怪物定义 | 5-4 |
| [机关·地质勘探型](#monster-geoProbe) | — | `geoProbe` | 发条机关／关卡编队 | 现行怪物定义 | 5-3 |
| [建造特化型机关](#monster-builderMek) | — | `builderMek` | 特化机关／关卡编队 | 现行怪物定义 | 5-5 |
| [攻坚特化型机关](#monster-assaultMek) | — | `assaultMek` | 特化机关／关卡编队 | 现行怪物定义 | 5-5 |
| [压制特化型机关](#monster-suppressionMek) | — | `suppressionMek` | 特化机关／关卡编队 | 现行怪物定义 | 5-6 |
| [歼灭特化型机关](#monster-annihilationMek) | — | `annihilationMek` | 特化机关／关卡编队 | 现行怪物定义 | 5-9 |
| [深邃摹结株](#monster-abyssPlant) | — | `abyssPlant` | 深渊魔物／关卡编队 | 现行怪物定义 | 6-3 |
| [深邃拟覆叶](#monster-abyssLeaf) | — | `abyssLeaf` | 深渊魔物／关卡编队 | 现行怪物定义 | 6-3 |
| [焚燃·大灵显化身](#monster-flameSpirit) | — | `flameSpirit` | 大灵显化身／关卡编队 | 现行怪物定义 | 6-5 |
| [溯流·大灵显化身](#monster-tideSpirit) | — | `tideSpirit` | 大灵显化身／关卡编队 | 现行怪物定义 | 6-6 |
| [窟岩·大灵显化身](#monster-stoneSpirit) | — | `stoneSpirit` | 大灵显化身／关卡编队 | 现行怪物定义 | 6-7 |
| [雳震·大灵显化身](#monster-stormSpirit) | — | `stormSpirit` | 大灵显化身／关卡编队 | 现行怪物定义 | 6-6 |
| [凛冽·大灵显化身](#monster-frostSpirit) | — | `frostSpirit` | 大灵显化身／关卡编队 | 现行怪物定义 | 6-8 |
| [横蛮勇士·摔跤客](#monster-brawlWarrior) | — | `brawlWarrior` | 部族勇士／关卡编队 | 现行怪物定义 | 6-1 |
| [疾迅勇士·荡风斥候](#monster-galeScout) | — | `galeScout` | 部族勇士／关卡编队 | 现行怪物定义 | 6-1 |
| [结羽勇士·削羽人](#monster-featherBlade) | — | `featherBlade` | 部族勇士／关卡编队 | 现行怪物定义 | 6-1 |
| [灵觉勇士·控念师](#monster-spiritGuide) | — | `spiritGuide` | 部族勇士／关卡编队 | 现行怪物定义 | 6-4 |
| [嵴锋龙武士·碎晶打者](#monster-crystalStriker) | — | `crystalStriker` | 部族勇士／关卡编队 | 现行怪物定义 | 6-7 |
| [鳍游龙武士·穿浪之梭](#monster-waveArcher) | — | `waveArcher` | 部族勇士／关卡编队 | 现行怪物定义 | 6-3 |
| [突角龙](#monster-tatankasaur) | — | `tatankasaur` | 纳塔龙类／关卡编队 | 现行怪物定义 | 6-2 |
| [绒翼龙](#monster-qucusaur) | — | `qucusaur` | 纳塔龙类／关卡编队 | 现行怪物定义 | 6-5 |
| [鳍游龙](#monster-koholasaur) | — | `koholasaur` | 纳塔龙类／关卡编队 | 现行怪物定义 | 6-3 |
| [匿叶龙](#monster-yumkasaur) | — | `yumkasaur` | 纳塔龙类／关卡编队 | 现行怪物定义 | 6-1 |
| [暝视龙](#monster-iktomisaur) | — | `iktomisaur` | 纳塔龙类／关卡编队 | 现行怪物定义 | 6-4 |
| [嵴锋龙](#monster-tepetlisaur) | — | `tepetlisaur` | 纳塔龙类／关卡编队 | 现行怪物定义 | 6-2 |

<a id="mond"></a>

## 1. 蒙德 · `mond`

关卡：**1-1 初巡** · **1-2 林间小径** · **1-3 棍棒先遣** · **1-4 双线夹击** · **1-5 岩盾来袭** · **1-6 烽火防线** · **1-7 破盾狂潮** · **1-8 疾风突围** · **1-9 风起决战**。

| 角色 | ID | 类型 | 首个可用关 | 动作数 | 原画与预览 |
| --- | --- | --- | --- | ---: | --- |
| <a id="hero-ember"></a>**安柏** | `ember` | 部署 | 1-1 | 9 | [动作预览](catalog/角色动作预览.html#ember) · [原画目录](../assets/source/poses/安柏/) |
| <a id="hero-gold"></a>**阿贝多** | `gold` | 部署 | 1-2 | 6 | [动作预览](catalog/角色动作预览.html#gold) · [原画目录](../assets/source/poses/阿贝多/) |
| <a id="hero-frost"></a>**凯亚** | `frost` | 部署 | 1-3 | 6 | [动作预览](catalog/角色动作预览.html#frost) · [原画目录](../assets/source/poses/凯亚/) |
| <a id="hero-lisa"></a>**丽莎** | `lisa` | 部署 | 1-4 | 6 | [动作预览](catalog/角色动作预览.html#lisa) · [原画目录](../assets/source/poses/丽莎/) |
| <a id="hero-klee"></a>**可莉** | `klee` | 部署 | 1-5 | 6 | [动作预览](catalog/角色动作预览.html#klee) · [原画目录](../assets/source/poses/可莉/) |
| <a id="hero-bennett"></a>**班尼特** | `bennett` | 部署 | 1-5 | 3 | [动作预览](catalog/角色动作预览.html#bennett) · [原画目录](../assets/source/poses/班尼特/) |
| <a id="hero-diluc"></a>**迪卢克** | `diluc` | 守护 | 1-6 | 6 | [动作预览](catalog/角色动作预览.html#diluc) · [原画目录](../assets/source/poses/迪卢克/) |
| <a id="hero-noelle"></a>**诺艾尔** | `noelle` | 部署 | 1-7 | 6 | [动作预览](catalog/角色动作预览.html#noelle) · [原画目录](../assets/source/poses/诺艾尔/) |
| <a id="hero-jean"></a>**琴** | `jean` | 部署 | 1-8 | 9 | [动作预览](catalog/角色动作预览.html#jean) · [原画目录](../assets/source/poses/琴/) |
| <a id="hero-venti"></a>**温迪** | `venti` | 部署 | 1-9 | 9 | [动作预览](catalog/角色动作预览.html#venti) · [原画目录](../assets/source/poses/温迪/) |

| 怪物 | ID | 类别 | 状态 | 首遇 |
| --- | --- | --- | --- | --- |
| [丘丘人](#monster-scout) | `scout` | 普通敌人 | 关卡编队 | 1-1 |
| [棍棒丘丘人](#monster-guard) | `guard` | 普通敌人 | 关卡编队 | 1-3 |
| [岩盾丘丘人](#monster-rock) | `rock` | 普通敌人 | 关卡编队 | 1-5 |
| [丘丘人暴徒](#monster-brute) | `brute` | 普通敌人 | 关卡编队 | 1-7 |

- 独立角色/怪物章节设计稿：**缺口**（执行包只提供全局 [美术提示词](art/prompts.md) 与 [战斗姿态标准](art/角色战斗姿态与技能特效设计标准.md)）；现行规则、关卡与动作分别以规则模块、动作清单和本页链接为准。
- 历史图鉴：无独立文件；通用入口和实战截图见下。
- 截图：[codex-preview.png](../docs/media/screenshots/codex-preview.png) · [preview.png](../docs/media/screenshots/preview.png) · [team-preview.png](../docs/media/screenshots/team-preview.png) · [mobile-preview.png](../docs/media/screenshots/mobile-preview.png)

<a id="liyue"></a>

## 2. 璃月 · `liyue`

关卡：**2-1 港口枪声** · **2-2 紫灯引路** · **2-3 雷霆重卫** · **2-4 寒潮登岸** · **2-5 栈桥伏击** · **2-6 双盾压境** · **2-7 群莹夜袭** · **2-8 千帆拒敌** · **2-9 璃月守望**。

| 角色 | ID | 类型 | 首个可用关 | 动作数 | 原画与预览 |
| --- | --- | --- | --- | ---: | --- |
| <a id="hero-ningguang"></a>**凝光** | `ningguang` | 部署 | 2-1 | 6 | [动作预览](catalog/角色动作预览.html#ningguang) · [原画目录](../assets/source/poses/凝光/) |
| <a id="hero-xingqiu"></a>**行秋** | `xingqiu` | 部署 | 2-2 | 6 | [动作预览](catalog/角色动作预览.html#xingqiu) · [原画目录](../assets/source/poses/行秋/) |
| <a id="hero-ganyu"></a>**甘雨** | `ganyu` | 部署 | 2-3 | 9 | [动作预览](catalog/角色动作预览.html#ganyu) · [原画目录](../assets/source/poses/甘雨/) |
| <a id="hero-baizhu"></a>**白术** | `baizhu` | 部署 | 2-4 | 6 | [动作预览](catalog/角色动作预览.html#baizhu) · [原画目录](../assets/source/poses/白术/) |
| <a id="hero-keqing"></a>**刻晴** | `keqing` | 部署 | 2-5 | 9 | [动作预览](catalog/角色动作预览.html#keqing) · [原画目录](../assets/source/poses/刻晴/) |
| <a id="hero-xiao"></a>**魈** | `xiao` | 守护 | 2-6 | 6 | [动作预览](catalog/角色动作预览.html#xiao) · [原画目录](../assets/source/poses/魈/) |
| <a id="hero-hutao"></a>**胡桃** | `hutao` | 部署 | 2-7 | 10 | [动作预览](catalog/角色动作预览.html#hutao) · [原画目录](../assets/source/poses/胡桃/) |
| <a id="hero-xianyun"></a>**闲云** | `xianyun` | 部署 | 2-8 | 9 | [动作预览](catalog/角色动作预览.html#xianyun) · [原画目录](../assets/source/poses/闲云/) |
| <a id="hero-zhongli"></a>**钟离** | `zhongli` | 部署 | 2-9 | 6 | [动作预览](catalog/角色动作预览.html#zhongli) · [原画目录](../assets/source/poses/钟离/) |

| 怪物 | ID | 类别 | 状态 | 首遇 |
| --- | --- | --- | --- | --- |
| [愚人众火枪](#monster-musketeer) | `musketeer` | 普通敌人 | 关卡编队 | 2-1 |
| [愚人众雷莹](#monster-cicinMage) | `cicinMage` | 普通敌人 | 关卡编队 | 2-2 |
| [雷莹](#monster-cicin) | `cicin` | 普通敌人 | 召唤 | 2-2 |
| [愚人众雷锤](#monster-hammer) | `hammer` | 普通敌人 | 关卡编队 | 2-3 |
| [愚人众冰胖](#monster-cryoGunner) | `cryoGunner` | 普通敌人 | 关卡编队 | 2-4 |

- 独立角色/怪物章节设计稿：**缺口**（执行包只提供全局 [美术提示词](art/prompts.md) 与 [战斗姿态标准](art/角色战斗姿态与技能特效设计标准.md)）；现行规则、关卡与动作分别以规则模块、动作清单和本页链接为准。
- 历史图鉴：无独立文件；通用入口和实战截图见下。
- 截图：[harbor-preview.png](../docs/media/screenshots/harbor-preview.png) · [liyue-preview.png](../docs/media/screenshots/liyue-preview.png)

<a id="inazuma"></a>

## 3. 稻妻 · `inazuma`

关卡：**3-1 离岛刀光** · **3-2 宿场暗火** · **3-3 绀田浮灯** · **3-4 镇守之森** · **3-5 雷樱伏流** · **3-6 荒海铁阵** · **3-7 鸣神机雷** · **3-8 踏鞴烽烟** · **3-9 双刃鸣神**。

| 角色 | ID | 类型 | 首个可用关 | 动作数 | 原画与预览 |
| --- | --- | --- | --- | ---: | --- |
| <a id="hero-thoma"></a>**托马** | `thoma` | 部署 | 3-1 | 6 | [动作预览](catalog/角色动作预览.html#thoma) · [原画目录](../assets/source/poses/托马/) |
| <a id="hero-yoimiya"></a>**宵宫** | `yoimiya` | 部署 | 3-2 | 9 | [动作预览](catalog/角色动作预览.html#yoimiya) · [原画目录](../assets/source/poses/宵宫/) |
| <a id="hero-ayaka"></a>**神里绫华** | `ayaka` | 部署 | 3-3 | 6 | [动作预览](catalog/角色动作预览.html#ayaka) · [原画目录](../assets/source/poses/神里绫华/) |
| <a id="hero-ayato"></a>**神里绫人** | `ayato` | 部署 | 3-4 | 9 | [动作预览](catalog/角色动作预览.html#ayato) · [原画目录](../assets/source/poses/神里绫人/) |
| <a id="hero-yae"></a>**八重神子** | `yae` | 部署 | 3-5 | 6 | [动作预览](catalog/角色动作预览.html#yae) · [原画目录](../assets/source/poses/八重神子/) |
| <a id="hero-kazuha"></a>**枫原万叶** | `kazuha` | 部署 | 3-5 | 3 | [动作预览](catalog/角色动作预览.html#kazuha) · [原画目录](../assets/source/poses/枫原万叶/) |
| <a id="hero-itto"></a>**荒泷一斗** | `itto` | 部署 | 3-6 | 9 | [动作预览](catalog/角色动作预览.html#itto) · [原画目录](../assets/source/poses/荒泷一斗/) |
| <a id="hero-sara"></a>**九条裟罗** | `sara` | 守护 | 3-7 | 6 | [动作预览](catalog/角色动作预览.html#sara) · [原画目录](../assets/source/poses/九条裟罗/) |
| <a id="hero-raiden"></a>**雷电影** | `raiden` | 部署 | 3-8 | 10 | [动作预览](catalog/角色动作预览.html#raiden) · [原画目录](../assets/source/poses/雷电影/) |
| <a id="hero-kokomi"></a>**珊瑚宫心海** | `kokomi` | 部署 | 3-9 | 9 | [动作预览](catalog/角色动作预览.html#kokomi) · [原画目录](../assets/source/poses/珊瑚宫心海/) |

| 怪物 | ID | 类别 | 状态 | 首遇 |
| --- | --- | --- | --- | --- |
| [野伏·阵刀番](#monster-jintou) | `jintou` | 野伏 | 关卡编队 | 3-1 |
| [野伏·火付番](#monster-hitsuke) | `hitsuke` | 野伏 | 关卡编队 | 3-2 |
| [野伏·机巧番](#monster-kikou) | `kikou` | 野伏 | 关卡编队 | 3-2 |
| [海乱鬼·炎威](#monster-enwai) | `enwai` | 海乱鬼 | 关卡编队 | 3-8 |
| [海乱鬼·雷腾](#monster-raikou) | `raikou` | 海乱鬼 | 关卡编队 | 3-8 |
| [遗迹机兵·侦察者](#monster-scout-machine) | `scout-machine` | 遗迹机兵 | 关卡编队 | 3-7 |
| [遗迹机兵·歼击者](#monster-destroyer) | `destroyer` | 遗迹机兵 | 关卡编队 | 3-7 |
| [遗迹机兵·防卫者](#monster-defender) | `defender` | 遗迹机兵 | 关卡编队 | 3-6 |
| [火飘浮灵](#monster-pyro) | `pyro` | 飘浮灵 | 关卡编队 | 3-3 |
| [水飘浮灵](#monster-hydro) | `hydro` | 飘浮灵 | 关卡编队 | 3-3 |
| [雷飘浮灵](#monster-electro) | `electro` | 飘浮灵 | 关卡编队 | 3-5 |
| [冰飘浮灵](#monster-cryo) | `cryo` | 飘浮灵 | 关卡编队 | 3-4 |
| [风飘浮灵](#monster-anemo) | `anemo` | 飘浮灵 | 关卡编队 | 3-4 |
| [岩飘浮灵](#monster-geo) | `geo` | 飘浮灵 | 关卡编队 | 3-6 |
| [草飘浮灵](#monster-dendro) | `dendro` | 飘浮灵 | 关卡编队 | 3-5 |

- 独立角色/怪物章节设计稿：**缺口**（执行包只提供全局 [美术提示词](art/prompts.md) 与 [战斗姿态标准](art/角色战斗姿态与技能特效设计标准.md)）；现行规则、关卡与动作分别以规则模块、动作清单和本页链接为准。
- 历史图鉴：无独立文件；通用入口和实战截图见下。
- 截图：[inazuma-battle.png](../docs/media/screenshots/inazuma-battle.png) · [inazuma-intel.png](../docs/media/screenshots/inazuma-intel.png) · [inazuma-preview.png](../docs/media/screenshots/inazuma-preview.png) · [inazuma-enemies-field.png](../docs/media/screenshots/inazuma-enemies-field.png) · [inazuma-enemies-preview.png](../docs/media/screenshots/inazuma-enemies-preview.png)

<a id="sumeru"></a>

## 4. 须弥 · `sumeru`

关卡：**4-1 林间初芽** · **4-2 莲池余火** · **4-3 菌岩回响** · **4-4 飞隼越林** · **4-5 赤沙密契** · **4-6 风廊伏击** · **4-7 赤羽与雷棘** · **4-8 裂颚潮痕** · **4-9 金砂归林**。

| 角色 | ID | 类型 | 首个可用关 | 动作数 | 原画与预览 |
| --- | --- | --- | --- | ---: | --- |
| <a id="hero-tighnari"></a>**提纳里** | `tighnari` | 部署 | 4-1 | 3 | [动作预览](catalog/角色动作预览.html#tighnari) · [原画目录](../assets/source/poses/提纳里/) |
| <a id="hero-nilou"></a>**妮露** | `nilou` | 部署 | 4-2 | 3 | [动作预览](catalog/角色动作预览.html#nilou) · [原画目录](../assets/source/poses/妮露/) |
| <a id="hero-nahida"></a>**纳西妲** | `nahida` | 部署 | 4-3 | 3 | [动作预览](catalog/角色动作预览.html#nahida) · [原画目录](../assets/source/poses/纳西妲/) |
| <a id="hero-wanderer"></a>**流浪者** | `wanderer` | 部署 | 4-4 | 3 | [动作预览](catalog/角色动作预览.html#wanderer) · [原画目录](../assets/source/poses/流浪者/) |
| <a id="hero-cyno"></a>**赛诺** | `cyno` | 守护 | 4-5 | 3 | [动作预览](catalog/角色动作预览.html#cyno) · [原画目录](../assets/source/poses/赛诺/) |
| <a id="hero-faruzan"></a>**珐露珊** | `faruzan` | 部署 | 4-6 | 3 | [动作预览](catalog/角色动作预览.html#faruzan) · [原画目录](../assets/source/poses/珐露珊/) |
| <a id="hero-alhaitham"></a>**艾尔海森** | `alhaitham` | 部署 | 4-7 | 3 | [动作预览](catalog/角色动作预览.html#alhaitham) · [原画目录](../assets/source/poses/艾尔海森/) |
| <a id="hero-dori"></a>**多莉** | `dori` | 部署 | 4-8 | 3 | [动作预览](catalog/角色动作预览.html#dori) · [原画目录](../assets/source/poses/多莉/) |
| <a id="hero-dehya"></a>**迪希雅** | `dehya` | 部署 | 4-9 | 3 | [动作预览](catalog/角色动作预览.html#dehya) · [原画目录](../assets/source/poses/迪希雅/) |
> 另有 1 名**留档**：坎蒂丝（`candace`），不计入现行名单，见下方留档区。

| 怪物 | ID | 类别 | 状态 | 首遇 |
| --- | --- | --- | --- | --- |
| [浮游草蕈兽](#monster-sporeLeaf) | `sporeLeaf` | 蕈兽 | 关卡编队 | 4-1 |
| [伸缩风蕈兽](#monster-stretchGale) | `stretchGale` | 蕈兽 | 关卡编队 | 4-1 |
| [伸缩火蕈兽](#monster-stretchFlare) | `stretchFlare` | 蕈兽 | 关卡编队 | 4-2 |
| [浮游水蕈兽](#monster-sporeTide) | `sporeTide` | 蕈兽 | 关卡编队 | 4-2 |
| [伸缩岩蕈兽](#monster-stretchStone) | `stretchStone` | 蕈兽 | 关卡编队 | 4-3 |
| [伸缩雷蕈兽](#monster-stretchVolt) | `stretchVolt` | 蕈兽 | 关卡编队 | 4-3 |
| [浮游风蕈兽](#monster-sporeGale) | `sporeGale` | 蕈兽 | 关卡编队 | 4-4 |
| [镀金旅团·灵风猎手](#monster-galeHuntress) | `galeHuntress` | 镀金旅团 | 关卡编队 | 4-4 |
| [镀金旅团·炽沙叙事人](#monster-scorchNarrator) | `scorchNarrator` | 镀金旅团 | 关卡编队 | 4-5 |
| [镀金旅团·叶轮舞者](#monster-leafDancer) | `leafDancer` | 镀金旅团 | 关卡编队 | 4-5 |
| [镀金旅团·魔岩役使](#monster-stoneEnchanter) | `stoneEnchanter` | 镀金旅团 | 关卡编队 | 4-6 |
| [圣骸飞蛇](#monster-boneSerpent) | `boneSerpent` | 圣骸兽 | 关卡编队 | 4-6 |
| [圣骸赤鹫](#monster-boneVulture) | `boneVulture` | 圣骸兽 | 关卡编队 | 4-7 |
| [圣骸毒蝎](#monster-boneScorpion) | `boneScorpion` | 圣骸兽 | 关卡编队 | 4-7 |
| [圣骸角鳄](#monster-boneCroc) | `boneCroc` | 圣骸兽 | 关卡编队 | 4-8 |
| [圣骸牙兽](#monster-boneFang) | `boneFang` | 圣骸兽 | 关卡编队 | 4-9 |

- [角色设计稿](design/sumeru/heroes/须弥角色设计.md) · [怪物与关卡设计](design/sumeru/enemies/须弥怪物与关卡设计.md)
- [角色美术提示词](design/sumeru/heroes/美术提示词.md) · [怪物美术提示词](design/sumeru/enemies/美术提示词.md)
- [九人战斗姿态总图](design/sumeru/heroes/九人战斗姿态.png)
- [须弥战斗图鉴（历史冻结稿，保留原九人与坎蒂丝）](../archive/design/sumeru/须弥战斗图鉴.html)
- [怪物姿态原画目录](../assets/source/enemies/sumeru/)
- 截图：[雨林实战.jpg](../docs/media/screenshots/sumeru/雨林实战.jpg) · [沙漠实战.jpg](../docs/media/screenshots/sumeru/沙漠实战.jpg)

<a id="fontaine"></a>

## 5. 枫丹 · `fontaine`

关卡：**5-1 白露港潮声** · **5-2 双帆过隙** · **5-3 巡轨警报** · **5-4 发条共振** · **5-5 铆钉工坊** · **5-6 陆桥封锁** · **5-7 浊流回廊** · **5-8 深水重压** · **5-9 终幕裁决**。

| 角色 | ID | 类型 | 首个可用关 | 动作数 | 原画与预览 |
| --- | --- | --- | --- | ---: | --- |
| <a id="hero-charlotte"></a>**夏洛蒂** | `charlotte` | 部署 | 5-1 | 3 | [动作预览](catalog/角色动作预览.html#charlotte) · [原画目录](../assets/source/poses/夏洛蒂/) |
| <a id="hero-lyney"></a>**林尼** | `lyney` | 部署 | 5-2 | 3 | [动作预览](catalog/角色动作预览.html#lyney) · [原画目录](../assets/source/poses/林尼/) |
| <a id="hero-furina"></a>**芙宁娜** | `furina` | 部署 | 5-3 | 6 | [动作预览](catalog/角色动作预览.html#furina) · [原画目录](../assets/source/poses/芙宁娜/) |
| <a id="hero-escoffier"></a>**爱可菲** | `escoffier` | 部署 | 5-3 | 3 | [动作预览](catalog/角色动作预览.html#escoffier) · [原画目录](../assets/source/poses/爱可菲/) |
| <a id="hero-navia"></a>**娜维娅** | `navia` | 部署 | 5-4 | 3 | [动作预览](catalog/角色动作预览.html#navia) · [原画目录](../assets/source/poses/娜维娅/) |
| <a id="hero-chevreuse"></a>**夏沃蕾** | `chevreuse` | 部署 | 5-5 | 3 | [动作预览](catalog/角色动作预览.html#chevreuse) · [原画目录](../assets/source/poses/夏沃蕾/) |
| <a id="hero-arlecchino"></a>**阿蕾奇诺** | `arlecchino` | 部署 | 5-6 | 6 | [动作预览](catalog/角色动作预览.html#arlecchino) · [原画目录](../assets/source/poses/阿蕾奇诺/) |
| <a id="hero-clorinde"></a>**克洛琳德** | `clorinde` | 守护 | 5-7 | 3 | [动作预览](catalog/角色动作预览.html#clorinde) · [原画目录](../assets/source/poses/克洛林德/) |
| <a id="hero-sigewinne"></a>**希格雯** | `sigewinne` | 部署 | 5-8 | 3 | [动作预览](catalog/角色动作预览.html#sigewinne) · [原画目录](../assets/source/poses/希格雯/) |
| <a id="hero-neuvillette"></a>**那维莱特** | `neuvillette` | 部署 | 5-9 | 6 | [动作预览](catalog/角色动作预览.html#neuvillette) · [原画目录](../assets/source/poses/那维莱特/) |

| 怪物 | ID | 类别 | 状态 | 首遇 |
| --- | --- | --- | --- | --- |
| [泡泡海马](#monster-bubbleFoal) | `bubbleFoal` | 原海异种 | 关卡编队 | 5-1 |
| [重甲蟹](#monster-shellCrab) | `shellCrab` | 原海异种 | 关卡编队 | 5-1 |
| [球球章鱼](#monster-ballOctopus) | `ballOctopus` | 原海异种 | 关卡编队 | 5-1 |
| [泡泡雄海马](#monster-bubbleStallion) | `bubbleStallion` | 原海异种 | 关卡编队 | 5-2 |
| [丘丘风行游侠](#monster-galeRogue) | `galeRogue` | 丘丘游侠 | 关卡编队 | 5-2 |
| [丘丘水行游侠](#monster-tideRogue) | `tideRogue` | 丘丘游侠 | 关卡编队 | 5-4 |
| [浊水喷吐幻灵](#monster-taintedSpout) | `taintedSpout` | 浊水幻灵 | 关卡编队 | 5-7 |
| [浊水粉碎幻灵](#monster-taintedCrusher) | `taintedCrusher` | 浊水幻灵 | 关卡编队 | 5-8 |
| [机关·侦察记录型](#monster-recordHound) | `recordHound` | 发条机关 | 关卡编队 | 5-3 |
| [机关·算力增幅器](#monster-clockAmp) | `clockAmp` | 发条机关 | 关卡编队 | 5-4 |
| [机关·地质勘探型](#monster-geoProbe) | `geoProbe` | 发条机关 | 关卡编队 | 5-3 |
| [建造特化型机关](#monster-builderMek) | `builderMek` | 特化机关 | 关卡编队 | 5-5 |
| [攻坚特化型机关](#monster-assaultMek) | `assaultMek` | 特化机关 | 关卡编队 | 5-5 |
| [压制特化型机关](#monster-suppressionMek) | `suppressionMek` | 特化机关 | 关卡编队 | 5-6 |
| [歼灭特化型机关](#monster-annihilationMek) | `annihilationMek` | 特化机关 | 关卡编队 | 5-9 |

- [角色设计稿](design/fontaine/heroes/枫丹角色设计.md) · [怪物与关卡设计](design/fontaine/enemies/枫丹怪物与关卡设计.md)
- [角色美术提示词](design/fontaine/heroes/美术提示词.md) · [怪物美术提示词](design/fontaine/enemies/美术提示词.md)
- [九人战斗姿态总图](design/fontaine/heroes/九人战斗姿态.png)
- [枫丹战斗图鉴（历史冻结设计稿）](../archive/design/fontaine/枫丹战斗图鉴.html)
- [怪物姿态原画目录](../assets/source/enemies/fontaine/)
- 截图：[全员同场.jpg](../docs/media/screenshots/fontaine/全员同场.jpg)

<a id="natlan"></a>

## 6. 纳塔 · `natlan`

> [纳塔怪物图集](../assets/runtime/natlan/enemies.webp) · [深渊魔物](../assets/runtime/natlan/abyss.png) · [关卡与波次](../README.md#natlan-campaign) · 6-9 解锁「其他」阵营的[丝柯克](#hero-skirk)
关卡：**6-1 悬木初巡** · **6-2 钻岩隘口** · **6-3 流泉伏击** · **6-4 烟谜回声** · **6-5 花羽焚风** · **6-6 溯流雷阵** · **6-7 回声重锤** · **6-8 寒锋夜袭** · **6-9 圣火长明**。

| 角色 | ID | 类型 | 首个可用关 | 动作数 | 原画与预览 |
| --- | --- | --- | --- | ---: | --- |
| <a id="hero-kinich"></a>**基尼奇** | `kinich` | 部署 | 6-1 | 3 | [动作预览](catalog/角色动作预览.html#kinich) · [原画目录](../assets/source/poses/基尼奇/) |
| <a id="hero-mualani"></a>**玛拉妮** | `mualani` | 部署 | 6-2 | 3 | [动作预览](catalog/角色动作预览.html#mualani) · [原画目录](../assets/source/poses/玛拉妮/) |
| <a id="hero-ororon"></a>**欧洛伦** | `ororon` | 部署 | 6-3 | 3 | [动作预览](catalog/角色动作预览.html#ororon) · [原画目录](../assets/source/poses/欧洛伦/) |
| <a id="hero-chasca"></a>**恰斯卡** | `chasca` | 部署 | 6-4 | 3 | [动作预览](catalog/角色动作预览.html#chasca) · [原画目录](../assets/source/poses/恰斯卡/) |
| <a id="hero-mavuika"></a>**玛薇卡** | `mavuika` | 部署 | 6-5 | 6 | [动作预览](catalog/角色动作预览.html#mavuika) · [原画目录](../assets/source/poses/玛薇卡/) |
| <a id="hero-citlali"></a>**茜特菈莉** | `citlali` | 部署 | 6-6 | 3 | [动作预览](catalog/角色动作预览.html#citlali) · [原画目录](../assets/source/poses/茜特菈莉/) |
| <a id="hero-xilonen"></a>**希诺宁** | `xilonen` | 部署 | 6-7 | 3 | [动作预览](catalog/角色动作预览.html#xilonen) · [原画目录](../assets/source/poses/希诺宁/) |
| <a id="hero-iansan"></a>**伊安珊** | `iansan` | 部署 | 6-8 | 3 | [动作预览](catalog/角色动作预览.html#iansan) · [原画目录](../assets/source/poses/伊安珊/) |
> 另有 1 名**留档**：卡齐娜（`kachina`），不计入现行名单，见下方留档区。

| 怪物 | ID | 类别 | 状态 | 首遇 |
| --- | --- | --- | --- | --- |
| [深邃摹结株](#monster-abyssPlant) | `abyssPlant` | 深渊魔物 | 关卡编队 | 6-3 |
| [深邃拟覆叶](#monster-abyssLeaf) | `abyssLeaf` | 深渊魔物 | 关卡编队 | 6-3 |
| [焚燃·大灵显化身](#monster-flameSpirit) | `flameSpirit` | 大灵显化身 | 关卡编队 | 6-5 |
| [溯流·大灵显化身](#monster-tideSpirit) | `tideSpirit` | 大灵显化身 | 关卡编队 | 6-6 |
| [窟岩·大灵显化身](#monster-stoneSpirit) | `stoneSpirit` | 大灵显化身 | 关卡编队 | 6-7 |
| [雳震·大灵显化身](#monster-stormSpirit) | `stormSpirit` | 大灵显化身 | 关卡编队 | 6-6 |
| [凛冽·大灵显化身](#monster-frostSpirit) | `frostSpirit` | 大灵显化身 | 关卡编队 | 6-8 |
| [横蛮勇士·摔跤客](#monster-brawlWarrior) | `brawlWarrior` | 部族勇士 | 关卡编队 | 6-1 |
| [疾迅勇士·荡风斥候](#monster-galeScout) | `galeScout` | 部族勇士 | 关卡编队 | 6-1 |
| [结羽勇士·削羽人](#monster-featherBlade) | `featherBlade` | 部族勇士 | 关卡编队 | 6-1 |
| [灵觉勇士·控念师](#monster-spiritGuide) | `spiritGuide` | 部族勇士 | 关卡编队 | 6-4 |
| [嵴锋龙武士·碎晶打者](#monster-crystalStriker) | `crystalStriker` | 部族勇士 | 关卡编队 | 6-7 |
| [鳍游龙武士·穿浪之梭](#monster-waveArcher) | `waveArcher` | 部族勇士 | 关卡编队 | 6-3 |
| [突角龙](#monster-tatankasaur) | `tatankasaur` | 纳塔龙类 | 关卡编队 | 6-2 |
| [绒翼龙](#monster-qucusaur) | `qucusaur` | 纳塔龙类 | 关卡编队 | 6-5 |
| [鳍游龙](#monster-koholasaur) | `koholasaur` | 纳塔龙类 | 关卡编队 | 6-3 |
| [匿叶龙](#monster-yumkasaur) | `yumkasaur` | 纳塔龙类 | 关卡编队 | 6-1 |
| [暝视龙](#monster-iktomisaur) | `iktomisaur` | 纳塔龙类 | 关卡编队 | 6-4 |
| [嵴锋龙](#monster-tepetlisaur) | `tepetlisaur` | 纳塔龙类 | 关卡编队 | 6-2 |

- 独立角色/怪物章节设计稿：**缺口**（执行包只提供全局 [美术提示词](art/prompts.md) 与 [战斗姿态标准](art/角色战斗姿态与技能特效设计标准.md)）；现行规则、关卡与动作分别以规则模块、动作清单和本页链接为准。
- 历史图鉴：无独立文件；通用入口和实战截图见下。

<a id="other"></a>

## 7. 其他 · `other`

非七国户口的现行角色，仍按关卡顺序解锁，但不计入纳塔户口（直击深渊护盾每击削 1 点）。

| 角色 | ID | 类型 | 首个可用关 | 动作数 | 原画与预览 |
| --- | --- | --- | --- | ---: | --- |
| <a id="hero-skirk"></a>**丝柯克** | `skirk` | 部署 | 6-9 | 4 | [动作预览](catalog/角色动作预览.html#skirk) · [原画目录](../assets/source/poses/丝柯克/) |

<a id="candace"></a><a id="kachina"></a>

测试关「枫火霜宴」可提前试用班尼特、枫原万叶与爱可菲。[立绘来源与动作设计](art/prompts.md#trio)

## 留档角色

坎蒂丝（`candace`）与卡齐娜（`kachina`）只在原始设计、动作清单和原画中保留（代码实现仍在仓库），`levels[].unlocks` 不含她们。4-8 的现行角色是[多莉（`dori`）](catalog/角色动作预览.html#dori)。

| 名称 | ID | 状态 | 动作数 | 预览与原画 |
| --- | --- | --- | ---: | --- |
| <a id="hero-candace"></a>坎蒂丝 | `candace` | **留档**，现行不可部署 | 3 | [动作预览](catalog/角色动作预览.html#candace) · [原画目录](../assets/source/poses/坎蒂丝/) |
| <a id="hero-kachina"></a>卡齐娜 | `kachina` | **留档**，现行不可部署 | 3 | [动作预览](catalog/角色动作预览.html#kachina) · [原画目录](../assets/source/poses/卡齐娜/) |

## 怪物逐项索引（74 个定义）

| ID | 名称 | 类型 | 首遇 | 出场/状态 |
| --- | --- | --- | --- | --- |
| `scout` | <a id="monster-scout"></a>丘丘人 | 普通敌人 | 1-1 | 关卡编队 |
| `guard` | <a id="monster-guard"></a>棍棒丘丘人 | 普通敌人 | 1-3 | 关卡编队 |
| `rock` | <a id="monster-rock"></a>岩盾丘丘人 | 普通敌人 | 1-5 | 关卡编队 |
| `brute` | <a id="monster-brute"></a>丘丘人暴徒 | 普通敌人 | 1-7 | 关卡编队 |
| `musketeer` | <a id="monster-musketeer"></a>愚人众火枪 | 普通敌人 | 2-1 | 关卡编队 |
| `cicin` | <a id="monster-cicin"></a>雷莹 | 普通敌人 | 2-2 | 召唤（由 cicinMage 召唤） |
| `cicinMage` | <a id="monster-cicinMage"></a>愚人众雷莹 | 普通敌人 | 2-2 | 关卡编队 |
| `hammer` | <a id="monster-hammer"></a>愚人众雷锤 | 普通敌人 | 2-3 | 关卡编队 |
| `cryoGunner` | <a id="monster-cryoGunner"></a>愚人众冰胖 | 普通敌人 | 2-4 | 关卡编队 |
| `jintou` | <a id="monster-jintou"></a>野伏·阵刀番 | 野伏 | 3-1 | 关卡编队 |
| `hitsuke` | <a id="monster-hitsuke"></a>野伏·火付番 | 野伏 | 3-2 | 关卡编队 |
| `kikou` | <a id="monster-kikou"></a>野伏·机巧番 | 野伏 | 3-2 | 关卡编队 |
| `hydro` | <a id="monster-hydro"></a>水飘浮灵 | 飘浮灵 | 3-3 | 关卡编队 |
| `pyro` | <a id="monster-pyro"></a>火飘浮灵 | 飘浮灵 | 3-3 | 关卡编队 |
| `anemo` | <a id="monster-anemo"></a>风飘浮灵 | 飘浮灵 | 3-4 | 关卡编队 |
| `cryo` | <a id="monster-cryo"></a>冰飘浮灵 | 飘浮灵 | 3-4 | 关卡编队 |
| `dendro` | <a id="monster-dendro"></a>草飘浮灵 | 飘浮灵 | 3-5 | 关卡编队 |
| `electro` | <a id="monster-electro"></a>雷飘浮灵 | 飘浮灵 | 3-5 | 关卡编队 |
| `defender` | <a id="monster-defender"></a>遗迹机兵·防卫者 | 遗迹机兵 | 3-6 | 关卡编队 |
| `geo` | <a id="monster-geo"></a>岩飘浮灵 | 飘浮灵 | 3-6 | 关卡编队 |
| `destroyer` | <a id="monster-destroyer"></a>遗迹机兵·歼击者 | 遗迹机兵 | 3-7 | 关卡编队 |
| `scout-machine` | <a id="monster-scout-machine"></a>遗迹机兵·侦察者 | 遗迹机兵 | 3-7 | 关卡编队 |
| `enwai` | <a id="monster-enwai"></a>海乱鬼·炎威 | 海乱鬼 | 3-8 | 关卡编队 |
| `raikou` | <a id="monster-raikou"></a>海乱鬼·雷腾 | 海乱鬼 | 3-8 | 关卡编队 |
| `sporeLeaf` | <a id="monster-sporeLeaf"></a>浮游草蕈兽 | 蕈兽 | 4-1 | 关卡编队 |
| `stretchGale` | <a id="monster-stretchGale"></a>伸缩风蕈兽 | 蕈兽 | 4-1 | 关卡编队 |
| `sporeTide` | <a id="monster-sporeTide"></a>浮游水蕈兽 | 蕈兽 | 4-2 | 关卡编队 |
| `stretchFlare` | <a id="monster-stretchFlare"></a>伸缩火蕈兽 | 蕈兽 | 4-2 | 关卡编队 |
| `stretchStone` | <a id="monster-stretchStone"></a>伸缩岩蕈兽 | 蕈兽 | 4-3 | 关卡编队 |
| `stretchVolt` | <a id="monster-stretchVolt"></a>伸缩雷蕈兽 | 蕈兽 | 4-3 | 关卡编队 |
| `galeHuntress` | <a id="monster-galeHuntress"></a>镀金旅团·灵风猎手 | 镀金旅团 | 4-4 | 关卡编队 |
| `sporeGale` | <a id="monster-sporeGale"></a>浮游风蕈兽 | 蕈兽 | 4-4 | 关卡编队 |
| `leafDancer` | <a id="monster-leafDancer"></a>镀金旅团·叶轮舞者 | 镀金旅团 | 4-5 | 关卡编队 |
| `scorchNarrator` | <a id="monster-scorchNarrator"></a>镀金旅团·炽沙叙事人 | 镀金旅团 | 4-5 | 关卡编队 |
| `boneSerpent` | <a id="monster-boneSerpent"></a>圣骸飞蛇 | 圣骸兽 | 4-6 | 关卡编队 |
| `stoneEnchanter` | <a id="monster-stoneEnchanter"></a>镀金旅团·魔岩役使 | 镀金旅团 | 4-6 | 关卡编队 |
| `boneScorpion` | <a id="monster-boneScorpion"></a>圣骸毒蝎 | 圣骸兽 | 4-7 | 关卡编队 |
| `boneVulture` | <a id="monster-boneVulture"></a>圣骸赤鹫 | 圣骸兽 | 4-7 | 关卡编队 |
| `boneCroc` | <a id="monster-boneCroc"></a>圣骸角鳄 | 圣骸兽 | 4-8 | 关卡编队 |
| `boneFang` | <a id="monster-boneFang"></a>圣骸牙兽 | 圣骸兽 | 4-9 | 关卡编队 |
| `ballOctopus` | <a id="monster-ballOctopus"></a>球球章鱼 | 原海异种 | 5-1 | 关卡编队 |
| `bubbleFoal` | <a id="monster-bubbleFoal"></a>泡泡海马 | 原海异种 | 5-1 | 关卡编队 |
| `shellCrab` | <a id="monster-shellCrab"></a>重甲蟹 | 原海异种 | 5-1 | 关卡编队 |
| `bubbleStallion` | <a id="monster-bubbleStallion"></a>泡泡雄海马 | 原海异种 | 5-2 | 关卡编队 |
| `galeRogue` | <a id="monster-galeRogue"></a>丘丘风行游侠 | 丘丘游侠 | 5-2 | 关卡编队 |
| `geoProbe` | <a id="monster-geoProbe"></a>机关·地质勘探型 | 发条机关 | 5-3 | 关卡编队 |
| `recordHound` | <a id="monster-recordHound"></a>机关·侦察记录型 | 发条机关 | 5-3 | 关卡编队 |
| `clockAmp` | <a id="monster-clockAmp"></a>机关·算力增幅器 | 发条机关 | 5-4 | 关卡编队 |
| `tideRogue` | <a id="monster-tideRogue"></a>丘丘水行游侠 | 丘丘游侠 | 5-4 | 关卡编队 |
| `assaultMek` | <a id="monster-assaultMek"></a>攻坚特化型机关 | 特化机关 | 5-5 | 关卡编队 |
| `builderMek` | <a id="monster-builderMek"></a>建造特化型机关 | 特化机关 | 5-5 | 关卡编队 |
| `suppressionMek` | <a id="monster-suppressionMek"></a>压制特化型机关 | 特化机关 | 5-6 | 关卡编队 |
| `taintedSpout` | <a id="monster-taintedSpout"></a>浊水喷吐幻灵 | 浊水幻灵 | 5-7 | 关卡编队 |
| `taintedCrusher` | <a id="monster-taintedCrusher"></a>浊水粉碎幻灵 | 浊水幻灵 | 5-8 | 关卡编队 |
| `annihilationMek` | <a id="monster-annihilationMek"></a>歼灭特化型机关 | 特化机关 | 5-9 | 关卡编队 |
| `brawlWarrior` | <a id="monster-brawlWarrior"></a>横蛮勇士·摔跤客 | 部族勇士 | 6-1 | 关卡编队 |
| `featherBlade` | <a id="monster-featherBlade"></a>结羽勇士·削羽人 | 部族勇士 | 6-1 | 关卡编队 |
| `galeScout` | <a id="monster-galeScout"></a>疾迅勇士·荡风斥候 | 部族勇士 | 6-1 | 关卡编队 |
| `yumkasaur` | <a id="monster-yumkasaur"></a>匿叶龙 | 纳塔龙类 | 6-1 | 关卡编队 |
| `tatankasaur` | <a id="monster-tatankasaur"></a>突角龙 | 纳塔龙类 | 6-2 | 关卡编队 |
| `tepetlisaur` | <a id="monster-tepetlisaur"></a>嵴锋龙 | 纳塔龙类 | 6-2 | 关卡编队 |
| `abyssLeaf` | <a id="monster-abyssLeaf"></a>深邃拟覆叶 | 深渊魔物 | 6-3 | 关卡编队 |
| `abyssPlant` | <a id="monster-abyssPlant"></a>深邃摹结株 | 深渊魔物 | 6-3 | 关卡编队 |
| `koholasaur` | <a id="monster-koholasaur"></a>鳍游龙 | 纳塔龙类 | 6-3 | 关卡编队 |
| `waveArcher` | <a id="monster-waveArcher"></a>鳍游龙武士·穿浪之梭 | 部族勇士 | 6-3 | 关卡编队 |
| `iktomisaur` | <a id="monster-iktomisaur"></a>暝视龙 | 纳塔龙类 | 6-4 | 关卡编队 |
| `spiritGuide` | <a id="monster-spiritGuide"></a>灵觉勇士·控念师 | 部族勇士 | 6-4 | 关卡编队 |
| `flameSpirit` | <a id="monster-flameSpirit"></a>焚燃·大灵显化身 | 大灵显化身 | 6-5 | 关卡编队 |
| `qucusaur` | <a id="monster-qucusaur"></a>绒翼龙 | 纳塔龙类 | 6-5 | 关卡编队 |
| `stormSpirit` | <a id="monster-stormSpirit"></a>雳震·大灵显化身 | 大灵显化身 | 6-6 | 关卡编队 |
| `tideSpirit` | <a id="monster-tideSpirit"></a>溯流·大灵显化身 | 大灵显化身 | 6-6 | 关卡编队 |
| `crystalStriker` | <a id="monster-crystalStriker"></a>嵴锋龙武士·碎晶打者 | 部族勇士 | 6-7 | 关卡编队 |
| `stoneSpirit` | <a id="monster-stoneSpirit"></a>窟岩·大灵显化身 | 大灵显化身 | 6-7 | 关卡编队 |
| `frostSpirit` | <a id="monster-frostSpirit"></a>凛冽·大灵显化身 | 大灵显化身 | 6-8 | 关卡编队 |

## 展示页、历史图鉴与通用截图

- [现行角色与怪物汇总](catalog/风起地-角色汇总.html) · [现行动作预览](catalog/角色动作预览.html)
- [须弥历史战斗图鉴](../archive/design/sumeru/须弥战斗图鉴.html)（冻结，保留原九人，不反映多莉接替坎蒂丝后的现行状态）
- [枫丹历史战斗图鉴](../archive/design/fontaine/枫丹战斗图鉴.html)（历史设计稿，不代表当前数值）

- [codex-preview.png](../docs/media/screenshots/codex-preview.png)
- [preview.png](../docs/media/screenshots/preview.png)
- [team-preview.png](../docs/media/screenshots/team-preview.png)
- [mobile-preview.png](../docs/media/screenshots/mobile-preview.png)
- [harbor-preview.png](../docs/media/screenshots/harbor-preview.png)
- [liyue-preview.png](../docs/media/screenshots/liyue-preview.png)
- [inazuma-battle.png](../docs/media/screenshots/inazuma-battle.png)
- [inazuma-intel.png](../docs/media/screenshots/inazuma-intel.png)
- [inazuma-preview.png](../docs/media/screenshots/inazuma-preview.png)
- [inazuma-enemies-field.png](../docs/media/screenshots/inazuma-enemies-field.png)
- [inazuma-enemies-preview.png](../docs/media/screenshots/inazuma-enemies-preview.png)
- [雨林实战.jpg](../docs/media/screenshots/sumeru/雨林实战.jpg)
- [沙漠实战.jpg](../docs/media/screenshots/sumeru/沙漠实战.jpg)
- [全员同场.jpg](../docs/media/screenshots/fontaine/全员同场.jpg)

- [全局美术提示词](art/prompts.md) · [角色动作生成说明](art/角色动作生成说明.md) · [角色战斗姿态与技能特效设计标准](art/角色战斗姿态与技能特效设计标准.md)
- [归档与退役索引](../archive/README.md) · [验收与回退](acceptance/T5-验收报告.md)

> 旧地址 `角色动作预览.html`、`风起地-角色汇总.html`、`须弥角色设计/须弥战斗图鉴.html`、`枫丹角色设计/枫丹战斗图鉴.html` 均保留轻量跳转并保留查询串与锚点。内容只维护当前副本。
