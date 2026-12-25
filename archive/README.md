# 归档、别名与退役索引

> 基线：`8c0c208736dc4b47fbd067dc8e0689a818ad735e`。历史稿不参与现行统计。恢复命令只从该基线读取，不覆盖当前已存在的文件。

- [资源总目录](../docs/README.md) · [基线验收报告](../docs/acceptance/T0-基线核对.md)

## 状态速览

| 状态 | 数量 | 位置 |
| --- | ---: | --- |
| 历史战斗图鉴 | 2 | [须弥](design/sumeru/须弥战斗图鉴.html) · [枫丹](design/fontaine/枫丹战斗图鉴.html) |
| 同内容设计别名（已合并） | 60 | [alias 表](#aliases) · [aliases.json](aliases.json) |
| 退役归档：绮良良整组 | 8 | [retired/kirara](retired/kirara/) · [manifest](retired/kirara/manifest.json) |
| 待核：原位保留、不迁不删 | 4 | [pending.json](pending.json) |

## 检索与恢复原则

- 任意条目可按“原路径 / 设计名 / 稳定 ID / blob / SHA-256”检索。[aliases.json](aliases.json) 与 [pending.json](pending.json) 为机器可读源。
- 同名同内容合并以 Git blob 和迁移后字节一致为依据；设计副件删除前，设计稿链接已改指向 `assets/source/poses/` 的清单原画。
- 所有基线独有图像可以恢复：历史设计稿保留内嵌图；别名在 `aliases.json` 记原始路径、blob、哈希和 `git show <基线>:<原路径>`；退役组按下列原路径恢复。

<a id="aliases"></a>

## 同内容设计别名（60）

| 稳定 ID | 设计名 | 设计动作 → 清单动作 | 原设计路径 | 现行原画路径 | Git blob（基线） |
| --- | --- | --- | --- | --- | --- |
| `clorinde` | 克洛林德 | 举铳 → 举铳 | `枫丹角色设计/姿态/克洛林德_举铳.png` | `assets/source/poses/克洛林德/克洛林德_举铳.png` | `d301a5ec5d1f5b1ef747e4c3899e5a88b4260a18` |
| `clorinde` | 克洛林德 | 持剑 → 驻守 | `枫丹角色设计/姿态/克洛林德_持剑.png` | `assets/source/poses/克洛林德/克洛林德_驻守.png` | `20b5e5f10e9727a1819c14a559f8a032a950cf57` |
| `clorinde` | 克洛林德 | 贯刺 → 贯刺 | `枫丹角色设计/姿态/克洛林德_贯刺.png` | `assets/source/poses/克洛林德/克洛林德_贯刺.png` | `8d0b915b948ce6089f7c5c244be611f451aa1713` |
| `chevreuse` | 夏沃蕾 | 击发 → 普攻 | `枫丹角色设计/姿态/夏沃蕾_击发.png` | `assets/source/poses/夏沃蕾/夏沃蕾_普攻.png` | `60a22a88ffe754027d7bf1ed2d678a1bde7b86fa` |
| `chevreuse` | 夏沃蕾 | 持铳 → 待机 | `枫丹角色设计/姿态/夏沃蕾_持铳.png` | `assets/source/poses/夏沃蕾/夏沃蕾_待机.png` | `e499d589bc13ca45d780cd9e6ea5a19af6650320` |
| `chevreuse` | 夏沃蕾 | 装弹 → 起手 | `枫丹角色设计/姿态/夏沃蕾_装弹.png` | `assets/source/poses/夏沃蕾/夏沃蕾_起手.png` | `79aac7024fbeeb21773d5e72465726d7ec7768ec` |
| `charlotte` | 夏洛蒂 | 取景 → 起手 | `枫丹角色设计/姿态/夏洛蒂_取景.png` | `assets/source/poses/夏洛蒂/夏洛蒂_起手.png` | `73e33a3b69a53058ad74341e21fc8dd79258fcfa` |
| `charlotte` | 夏洛蒂 | 持机 → 待机 | `枫丹角色设计/姿态/夏洛蒂_持机.png` | `assets/source/poses/夏洛蒂/夏洛蒂_待机.png` | `9f3cd4fec97d985531c7138c0b64bbc75576ac36` |
| `charlotte` | 夏洛蒂 | 闪拍 → 闪拍 | `枫丹角色设计/姿态/夏洛蒂_闪拍.png` | `assets/source/poses/夏洛蒂/夏洛蒂_闪拍.png` | `5f74dbb00999496707dbc01bd3603c0a26c2185e` |
| `navia` | 娜维娅 | 举伞 → 起手 | `枫丹角色设计/姿态/娜维娅_举伞.png` | `assets/source/poses/娜维娅/娜维娅_起手.png` | `b7c7793198c0ca0239e01561ab137f5d52dfbf94` |
| `navia` | 娜维娅 | 撑伞 → 待机 | `枫丹角色设计/姿态/娜维娅_撑伞.png` | `assets/source/poses/娜维娅/娜维娅_待机.png` | `5335fd458166281697bf504730eceef9754ea575` |
| `navia` | 娜维娅 | 鸣礼 → 鸣礼 | `枫丹角色设计/姿态/娜维娅_鸣礼.png` | `assets/source/poses/娜维娅/娜维娅_鸣礼.png` | `534f42c6c1a53da06252120d41464e46dc51a5c3` |
| `sigewinne` | 希格雯 | 抱枪 → 待机 | `枫丹角色设计/姿态/希格雯_抱枪.png` | `assets/source/poses/希格雯/希格雯_待机.png` | `4ee9d23e8de84ece69e3eab7d5d39d0256b450d1` |
| `sigewinne` | 希格雯 | 放泡 → 普攻 | `枫丹角色设计/姿态/希格雯_放泡.png` | `assets/source/poses/希格雯/希格雯_普攻.png` | `9ecba5cb7bc038adf0a4398275ddec9dd5d90582` |
| `sigewinne` | 希格雯 | 蓄泡 → 起手 | `枫丹角色设计/姿态/希格雯_蓄泡.png` | `assets/source/poses/希格雯/希格雯_起手.png` | `fe5320b15479382b7629f3b9ce3c296269b925cf` |
| `lyney` | 林尼 | 托帽 → 待机 | `枫丹角色设计/姿态/林尼_托帽.png` | `assets/source/poses/林尼/林尼_待机.png` | `13e9294197b44139c8fe5b05f506d801e703929e` |
| `lyney` | 林尼 | 满弦 → 起手 | `枫丹角色设计/姿态/林尼_满弦.png` | `assets/source/poses/林尼/林尼_起手.png` | `3aa2093d9efab345ab3a2477b4591e81a0042c75` |
| `lyney` | 林尼 | 飞帽 → 普攻 | `枫丹角色设计/姿态/林尼_飞帽.png` | `assets/source/poses/林尼/林尼_普攻.png` | `5cf87c7022889fd75f376cfbd31b683d56675ab0` |
| `furina` | 芙宁娜 | 召演 → 起手 | `枫丹角色设计/姿态/芙宁娜_召演.png` | `assets/source/poses/芙宁娜/芙宁娜_起手.png` | `e59e4dd2ed437b93c44d8c9131fef37e6fdbbd1d` |
| `furina` | 芙宁娜 | 执杖 → 待机 | `枫丹角色设计/姿态/芙宁娜_执杖.png` | `assets/source/poses/芙宁娜/芙宁娜_待机.png` | `cd55a2c5ad2f38b5002b995a5cf43e724b9448c4` |
| `furina` | 芙宁娜 | 狂欢 → 狂欢 | `枫丹角色设计/姿态/芙宁娜_狂欢.png` | `assets/source/poses/芙宁娜/芙宁娜_狂欢.png` | `99ad7392bdcab5979bcb95cccff82773e5be164d` |
| `neuvillette` | 那维莱特 | 启眸 → 启眸 | `枫丹角色设计/姿态/那维莱特_启眸.png` | `assets/source/poses/那维莱特/那维莱特_启眸.png` | `dc2efaa9174ea9bdda859b939067bb4012fce836` |
| `neuvillette` | 那维莱特 | 归潮 → 归潮 | `枫丹角色设计/姿态/那维莱特_归潮.png` | `assets/source/poses/那维莱特/那维莱特_归潮.png` | `09bb98b655c0300456e8082e7cbcd9b42963b53e` |
| `neuvillette` | 那维莱特 | 执杖 → 待机 | `枫丹角色设计/姿态/那维莱特_执杖.png` | `assets/source/poses/那维莱特/那维莱特_待机.png` | `0bf59a99e883a6d9af84dbb78a4ee3e3b514a2c7` |
| `neuvillette` | 那维莱特 | 推裁 → 推裁 | `枫丹角色设计/姿态/那维莱特_推裁.png` | `assets/source/poses/那维莱特/那维莱特_推裁.png` | `0a3aaab8683badbd8304792483b25608f48993ad` |
| `neuvillette` | 那维莱特 | 敛目 → 敛目 | `枫丹角色设计/姿态/那维莱特_敛目.png` | `assets/source/poses/那维莱特/那维莱特_敛目.png` | `229ba7842ba54674fd8d960518d83d75357dd3df` |
| `neuvillette` | 那维莱特 | 聚滴 → 起手 | `枫丹角色设计/姿态/那维莱特_聚滴.png` | `assets/source/poses/那维莱特/那维莱特_起手.png` | `0bc134c531868192dc4ce64799973fd64d4539ff` |
| `arlecchino` | 阿蕾奇诺 | 厄月 → 厄月 | `枫丹角色设计/姿态/阿蕾奇诺_厄月.png` | `assets/source/poses/阿蕾奇诺/阿蕾奇诺_厄月.png` | `98ba311da5882c3e89d5eceaffcd7c6de449972a` |
| `arlecchino` | 阿蕾奇诺 | 嘘声 → 嘘声 | `枫丹角色设计/姿态/阿蕾奇诺_嘘声.png` | `assets/source/poses/阿蕾奇诺/阿蕾奇诺_嘘声.png` | `3d8930c216084c55e8de6f2f0073b5eadfc77189` |
| `arlecchino` | 阿蕾奇诺 | 如月 → 如月 | `枫丹角色设计/姿态/阿蕾奇诺_如月.png` | `assets/source/poses/阿蕾奇诺/阿蕾奇诺_如月.png` | `0a913c7c39faf091a350290c71f4042510fab3e1` |
| `arlecchino` | 阿蕾奇诺 | 张翼 → 张翼 | `枫丹角色设计/姿态/阿蕾奇诺_张翼.png` | `assets/source/poses/阿蕾奇诺/阿蕾奇诺_张翼.png` | `7a1d33a0bdbb73827df458c09f8585e02cb1ba0d` |
| `arlecchino` | 阿蕾奇诺 | 持镰 → 待机 | `枫丹角色设计/姿态/阿蕾奇诺_持镰.png` | `assets/source/poses/阿蕾奇诺/阿蕾奇诺_待机.png` | `e0cfeeb08e284fb1504cc3b5354149d4e341efc9` |
| `arlecchino` | 阿蕾奇诺 | 赤镰 → 赤镰 | `枫丹角色设计/姿态/阿蕾奇诺_赤镰.png` | `assets/source/poses/阿蕾奇诺/阿蕾奇诺_赤镰.png` | `a6426dc20c3ffc4f7e6d46e3e3670acd7515ffdc` |
| `candace` | 坎蒂丝 | 决潮 → 决潮 | `须弥角色设计/姿态/坎蒂丝_决潮.png` | `assets/source/poses/坎蒂丝/坎蒂丝_决潮.png` | `5b2a3a5c2c3af7576ac0c4f62dd81b10de687b48` |
| `candace` | 坎蒂丝 | 持盾 → 待机 | `须弥角色设计/姿态/坎蒂丝_持盾.png` | `assets/source/poses/坎蒂丝/坎蒂丝_待机.png` | `e852d984a587aaba88d0dc100d36d96e3f957629` |
| `candace` | 坎蒂丝 | 架盾 → 普攻 | `须弥角色设计/姿态/坎蒂丝_架盾.png` | `assets/source/poses/坎蒂丝/坎蒂丝_普攻.png` | `529d131071402bb23e2632f4cd8fe77b3d4e229f` |
| `nilou` | 妮露 | 旋舞 → 旋舞 | `须弥角色设计/姿态/妮露_旋舞.png` | `assets/source/poses/妮露/妮露_旋舞.png` | `a0a56ea7fd7b84714771765c33d1c530aa4690f2` |
| `nilou` | 妮露 | 水斩 → 普攻 | `须弥角色设计/姿态/妮露_水斩.png` | `assets/source/poses/妮露/妮露_普攻.png` | `f91d5a7b503fba4b8461dcde7d9d00755a4cd5a4` |
| `nilou` | 妮露 | 舞步 → 待机 | `须弥角色设计/姿态/妮露_舞步.png` | `assets/source/poses/妮露/妮露_待机.png` | `17f718922ace0cead7253678f5a4ae480be58bb1` |
| `tighnari` | 提纳里 | 持弓 → 待机 | `须弥角色设计/姿态/提纳里_持弓.png` | `assets/source/poses/提纳里/提纳里_待机.png` | `ba60ccaa888949d8ec15b11b54d4ddba29280cd4` |
| `tighnari` | 提纳里 | 放箭 → 普攻 | `须弥角色设计/姿态/提纳里_放箭.png` | `assets/source/poses/提纳里/提纳里_普攻.png` | `2e1d52a1705b5c7fb7948221c42b460994945c7e` |
| `tighnari` | 提纳里 | 满弦 → 起手 | `须弥角色设计/姿态/提纳里_满弦.png` | `assets/source/poses/提纳里/提纳里_起手.png` | `4dd3e93cb686f7583ef582ad2007ad97759c8a9c` |
| `wanderer` | 流浪者 | 悬停 → 待机 | `须弥角色设计/姿态/流浪者_悬停.png` | `assets/source/poses/流浪者/流浪者_待机.png` | `981d27325dff5105db0f082278de26a6cf69c196` |
| `wanderer` | 流浪者 | 蓄风 → 起手 | `须弥角色设计/姿态/流浪者_蓄风.png` | `assets/source/poses/流浪者/流浪者_起手.png` | `efe0485c6ce07d93d399c17ae34e19d3c30a2c19` |
| `wanderer` | 流浪者 | 风刃 → 普攻 | `须弥角色设计/姿态/流浪者_风刃.png` | `assets/source/poses/流浪者/流浪者_普攻.png` | `7b1390be3a93c9ce63dfbc42450f218ea9586452` |
| `faruzan` | 珐露珊 | 引弓 → 起手 | `须弥角色设计/姿态/珐露珊_引弓.png` | `assets/source/poses/珐露珊/珐露珊_起手.png` | `4d3732a7a8a8c697a864ab4cd11ecae040f30d89` |
| `faruzan` | 珐露珊 | 待机 → 待机 | `须弥角色设计/姿态/珐露珊_待机.png` | `assets/source/poses/珐露珊/珐露珊_待机.png` | `8b8d18a2d32de1d0b4ee99d6ded0c46dc4c1ec8a` |
| `faruzan` | 珐露珊 | 授风 → 普攻 | `须弥角色设计/姿态/珐露珊_授风.png` | `assets/source/poses/珐露珊/珐露珊_普攻.png` | `d60dbd4b3db91c0a3634691747cb54a1d0eed8b7` |
| `nahida` | 纳西妲 | 取景 → 起手 | `须弥角色设计/姿态/纳西妲_取景.png` | `assets/source/poses/纳西妲/纳西妲_起手.png` | `2bd5062d7c279a9170193faf9b06a8aa23210254` |
| `nahida` | 纳西妲 | 合掌 → 待机 | `须弥角色设计/姿态/纳西妲_合掌.png` | `assets/source/poses/纳西妲/纳西妲_待机.png` | `99afa6c24cbb435965bf06849960330b895fee04` |
| `nahida` | 纳西妲 | 赋种 → 赋种 | `须弥角色设计/姿态/纳西妲_赋种.png` | `assets/source/poses/纳西妲/纳西妲_赋种.png` | `3111991130e53621197159c5a5ec49a3e959ef87` |
| `alhaitham` | 艾尔海森 | 垂剑 → 待机 | `须弥角色设计/姿态/艾尔海森_垂剑.png` | `assets/source/poses/艾尔海森/艾尔海森_待机.png` | `0edea207089e75b6b9979cf5983d6c92a8fff32e` |
| `alhaitham` | 艾尔海森 | 架镜 → 起手 | `须弥角色设计/姿态/艾尔海森_架镜.png` | `assets/source/poses/艾尔海森/艾尔海森_起手.png` | `8ab12cea9e48a8227a6f41bc60df705b5374c889` |
| `alhaitham` | 艾尔海森 | 空间斩 → 空间斩 | `须弥角色设计/姿态/艾尔海森_空间斩.png` | `assets/source/poses/艾尔海森/艾尔海森_空间斩.png` | `0828fde76036455dbfa7dd52d4ddf55fdf02af5a` |
| `cyno` | 赛诺 | 伏身 → 伏身 | `须弥角色设计/姿态/赛诺_伏身.png` | `assets/source/poses/赛诺/赛诺_伏身.png` | `3705dcbadc94fa9073602eb9bac4b5840e4d3fe5` |
| `cyno` | 赛诺 | 持杖备战 → 驻守 | `须弥角色设计/姿态/赛诺_持杖备战.png` | `assets/source/poses/赛诺/赛诺_驻守.png` | `e322d17fe32158e7fd45db38f903ca60d582181e` |
| `cyno` | 赛诺 | 雷爪 → 雷爪 | `须弥角色设计/姿态/赛诺_雷爪.png` | `assets/source/poses/赛诺/赛诺_雷爪.png` | `f904a2a320990bc69dfafa9821a757e2611f9d8b` |
| `dehya` | 迪希雅 | 持剑 → 待机 | `须弥角色设计/姿态/迪希雅_持剑.png` | `assets/source/poses/迪希雅/迪希雅_待机.png` | `516fd9280e7da0e04e15249e094044aebc99752d` |
| `dehya` | 迪希雅 | 炎拳 → 炎拳 | `须弥角色设计/姿态/迪希雅_炎拳.png` | `assets/source/poses/迪希雅/迪希雅_炎拳.png` | `4d85ebb63014ed0faf5894086ac3dc8c307ff455` |
| `dehya` | 迪希雅 | 立域 → 起手 | `须弥角色设计/姿态/迪希雅_立域.png` | `assets/source/poses/迪希雅/迪希雅_起手.png` | `f888a650169003d4f86637bcc7dcc3678d2723fb` |

恢复单个设计副件（示例，目标为临时目录）：`git show 8c0c208736dc4b47fbd067dc8e0689a818ad735e:"枫丹角色设计/姿态/克洛林德_持剑.png" > /tmp/克洛林德_持剑.png`。完整命令见 `aliases.json` 的 `restore`。

合并 60 对，保留例外 0 对；60 对 blob 与 SHA-256 均已核对一致。没有按名称或画面相似度删除。

## 退役：绮良良整组（8）

- 状态：**退役**；原单位 ID `kirara`，中文名“绮良良”。规则 `levels[].unlocks`、`heroes`、`guardians`、动作清单 55 个 ID、现行代码 `src/scene.js/src/battleposes.js/src/game.js` 及测试均不含该 ID。原接入曾出现于历史提交 `f96a626`，但当前已无部署/图鉴/生成依赖。
- 保留原因：历史美术说明仍可查；不接入运行包。替代项：无（非现行角色）。
- 归档入口：[archive/retired/kirara/](retired/kirara/)，8 个文件（静态立绘 1、6 张姿态、1 张旧战斗图集）。
- 恢复：从基线提交逐个恢复原路径，例如 `git restore --source=8c0c208736dc4b47fbd067dc8e0689a818ad735e -- assets/kirara.png assets/combat/kirara.webp assets/绮良良/`；或从 `archive/retired/kirara/` 复制回原路径。

| 原路径 | 归档路径 | blob | SHA-256 | 字节 |
| --- | --- | --- | --- | ---: |
| `assets/combat/kirara.webp` | `archive/retired/kirara/kirara.webp` | `aaa78fd056cc8a8f231ca020a54c9cbf02a6a8cf` | `6f7b850f1c168523e38049b802d39334e8913493d2923454c3933aab13b07522` | 129926 |
| `assets/kirara.png` | `archive/retired/kirara/kirara.png` | `fcdb540eb90753def0126f289d450a4b6d018dff` | `f6f2257da1e518fa9e30e3ca8ce760a6c7d3c1700b84b81441ec0b7e1e8c918e` | 883874 |
| `assets/绮良良/绮良良_变身.png` | `archive/retired/kirara/绮良良_变身.png` | `3317a999dce91f7f5830ce5f4e824881d7803f16` | `4884092b0ce2618d6cc9c24b556edc92061f037fc7245f6fde2c632eb9adb3ee` | 272931 |
| `assets/绮良良/绮良良_开箱.png` | `archive/retired/kirara/绮良良_开箱.png` | `c84c1769ae5349a61c480af47e6bbef1717e681c` | `f7bf2632bc41a5ce3bad39f34f85ad1863c8f397f8c1a39633234af3aace52a1` | 289525 |
| `assets/绮良良/绮良良_待机.png` | `archive/retired/kirara/绮良良_待机.png` | `be76d49c75ecbdeeb62b41d5e5d24a6544b00e5b` | `3e0908481961df919167c50ece9bcb396de6b96e2750744e6b4f32962ba70110` | 242175 |
| `assets/绮良良/绮良良_猫箱冲刺.png` | `archive/retired/kirara/绮良良_猫箱冲刺.png` | `70d34a736b4cab52772d9875e606254c26a7fa93` | `a08e602fa8f7f6acc81ec21fa7bd27691ab288f7a6ff8f4c115230ae2921e722` | 170178 |
| `assets/绮良良/绮良良_起手.png` | `archive/retired/kirara/绮良良_起手.png` | `360d5ff870625c837e09f6107926e9f78beb3cc1` | `9bbb30c65c3b33a13b13ea4312c370d93d143b1c6ee881f8c5b24a6ea87f36be` | 247874 |
| `assets/绮良良/绮良良_部署.png` | `archive/retired/kirara/绮良良_部署.png` | `572e901864f6407bef31a6b1c7910841d22c8490` | `3eb44e0cbb9edc876c524fbae7c4168d614fc038442bde35a120f1bcddc40b3a` | 268665 |


<a id="pending"></a>

## 待核：原位保留（4）

证据不足以判定为退役或可合并，**原位保留并标记待核**；未从运行目录删除，不进入发布包以外的归档目录。

| 原路径（原位） | 观察与依据 | 处理 | 待核原因 | blob |
| --- | --- | --- | --- | --- |
| `assets/casts.png` | 1448 × 1086 PNG；文档中作为早期合图参考，当前运行脚本/测试/构建链无引用。 | 原位保留 | 疑似早期总图参考；缺独立生产说明，不据此删除。 | `febde130377eab98a7a1d721b8ecc85ade66c478` |
| `assets/fontaine/salon.png` | 768 × 256 PNG；当前无引用。与运行用 salon-members.png 哈希不同（后者 1254×1254），不是重复文件。 | 原位保留 | 疑似早期召唤物稿/测试稿；不能据旧命名删除。 | `6b8837a2f5c584ce8e430ca7e17cb1a7ff085483` |
| `assets/raiden-cutin.webp` | 1672 × 941 WebP；仅美术提示词的“拔刀特写”链接，运行用离场斩痕是 runtime/effects/raiden-slash.png。 | 原位保留 | 历史效果参考；是否仍对外展示待确认。 | `d5ae8277ea4f8d6d74b5870173462c8036063123` |
| `assets/raiden-eye.webp` | 1672 × 941 WebP；仅美术提示词的“雷眼斩痕”参考，当前运行/测试无引用。 | 原位保留 | 历史效果参考；是否仍对外展示待确认。 | `9383bee83bd88ea6f819f4d53d98b83e6bf7160b` |

### 与 `salon-members.png` 的区分

`assets/fontaine/salon.png`（768×256，现无引用）保留在待核；运行中的 `assets/runtime/fontaine/salon-members.png`（1254×1254，`src/scene.js` 的 `islandSheets.salon` 使用）是现行图片。两者路径、尺寸、哈希均不同，不能因为都叫“沙龙”而合并。

### 历史图鉴的冻结方式

`archive/design/sumeru/须弥战斗图鉴.html` 与 `archive/design/fontaine/枫丹战斗图鉴.html` 保留内嵌图及原设计文案；须弥稿保留坎蒂丝等原九人，不反映后来多莉接管的现行阵容。图鉴内的“进入离线游戏”需先在根目录 `node src/build.cjs`，并已提供 `index.html` 开发入口。
