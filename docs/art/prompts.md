# 内置 imagegen 生成记录

> **归档标注**：原文、旧数字和生成来源按交接稿保留；文中人数、帧数或关卡统计为设计当时口径，不是现行验收计数。现行 54 人、74 个怪物定义及 56 ID / 300 帧见[资源总目录](../README.md)。

<a id="portraits"></a>

## 六章角色立绘统一

基准为 `c0bc770` 的 [角色动作清单](../../assets/角色动作清单.json) 与 [透明原画](../../assets/source/poses/)。按解锁顺序将每章九张「待机」或「驻守」排成三列三行，每张保留原角色的配色、装备和动作。以内置 imagegen 编辑，先用蒙德原图指导第二至六章，再以完成的璃月组回校蒙德。枫丹的起手、释放各一组，阿蕾奇诺与那维莱特的终结技各三帧合成另一组，夏沃蕾另校正三帧眼罩。其余章节沿用原有战斗动作。两名留档角色保持原样。

- 现行原画拆分为 768 × 512 透明 PNG，按脚底中心对齐 [384, 467]，保留腾空位移。`sourceRect` 记录生成图中的裁切框，`bounds` 和 `eyes` 使用单帧 PNG 坐标。对照基准可用 `git show c0bc770:assets/角色动作清单.json` 查旧图路径。
- 运行 `node build.cjs` 由 [打图脚本](../../packposes.cjs) 生成 [战斗图集](../../assets/combat/) 和 [现行立绘图集](../../assets/runtime/units/portraits.webp)。每行依次为同章九名角色，末格为归属「其他」的丝柯克。每格 360 × 360，四边至少留 8 像素。图鉴绘制全身，卡面按眼睛中点定位。旧静态素材保留作参考，含怪物和投射物的混合图集仍供战斗使用。
- [卡面验收对照](../media/screenshots/portrait-comparison.webp) 由 Chromium 调用离线版 `portrait` 绘制，按解锁顺序排列，上方为基准，下方为本次结果。对照图仅供文档使用。

### 立绘编辑提示词

Use case: style-transfer. Image 1 is the EDIT TARGET. Image 2 is the STYLE GUIDE ONLY. Restyle the nine existing full-body transparent chibi illustrations of Image 1 to look hand inked by exactly the artist of Image 2. Preserve Image 1's 3x3 order, all nine distinct identities, detailed original costumes, specific props and weapons, eye colors, hairstyles, skin tones, expressions, stance, body orientation and gender. No elements or characters from Image 2. Match Image 2's proportions, slightly bigger rounded heads, short stout bodies, tiny boots, glossy sparkling and expressive anime eyes, warm blush, confident dark warm brown clean ink contour of even thickness, colorful rich luminous cel shading, crisp glossy highlights, graphic readable shadow shapes, and contrast, with warm light from top left. Every figure including the headwear about 2.1 heads tall. Each character must stay wholly inside its own equal square cell with a clear transparent gutter on ALL four sides including the bottom row feet. Each figure fills 86% of its cell height, centered. Square canvas. True transparent alpha background, NO grid or borders, NO lettering, NO sticker outline, NO casts or floor shadows, NO scenery, NO background glow. High detail at maximum resolution.

- 第 1 章　Keep the exact red bow, white coat, eyepatch, witch hat, lantern, stuffed toy, dark sword, maid headdress, fine turquoise sword and the lyre. Maintain gaze to the right. Match the style guide's rich colors, glossy highlights and face sizes closely.
- 第 2 章　Preserve the two pairs of glasses, neck snake, hair ornaments, mask, weapons and crossed arms. Keep faces turned to the right.
- 第 3 章　Maintain the precise fan, wand, red horns, bow, purple braid and other accessories as shown. Preserve original faces turned to the right.
- 第 4 章　Preserve dark skin of central and bottom right figures, tall ears, elaborate headgear, turquoise halo, staffs, bows, magical lamp, glasses, and weapons. Faces turned to the right.
- 第 5 章　Retain the camera, top hat and bow, little crown and sword, parasol, long gun, red scythe, rapier and pistol, syringe and folded gloved hands respectively. Especially shorten the long legs to match the style guide.
- 第 6 章　Match Image 1 skin tones exactly especially bottom center, top center and bottom left. Keep sunglasses, fancy tall headwear, earphones, mixing deck, feather, skull hair ornament and ponytail. Keep faces turned to the right.

### 枫丹动作与眼罩校正

Use case: style-transfer. Redraw the transparent sprite sheet in Image 1 in the EXACT illustrated style and character proportions of Image 2. Image 1 is the action drawing to edit. Preserve its poses, gestures, expressions, facing, clothing and weapon directions exactly, in the same cells. Image 2 is ONLY a model sheet for anatomy, costume and drawing style. Match Image 2's compact short chibi legs and bodies, extra large glossy expressive heads HALF as tall as the whole character, warm blush, dark warm clean strong ink outlines and bright rich saturated cel shading. No printed text, borders, white sticker edges, scenery, ground shadows, background or extraneous elements. True transparent background. Keep ALL figures including feet, hats, small effects and weapons INSIDE individual evenly spaced invisible square cells with generous transparent padding between rows and columns.

- Square 3x3. Aim camera, draw bow firing to the right, prepare bubbles, aim closed parasol gun, kneel aiming long rifle, swing red scythe, fire flintlock gun while holding rapier, aim pink bubble gun, hold cane with bubbles. Keep open spaces inside bow transparent.
- Square 3x3. Jump with camera flash, conjure black kitten in tiny top hat, raise sword, salute with parasol gun firing, standing firing long rifle, point red star and hold red scythe, lunge right with long electrified rapier, shoot blue bunny bubble, outstretched palm with blue water ring. Preserve exact poses and effects.
- Landscape 3x2 grid. EXACTLY SIX sprites! Same woman three times in top row with same single red wing. First index finger vertically to lips, second side pose turned to the right, third wing fully extended. Same man three times in bottom row, frontal with hands on cane, first eyes firmly closed, second glowing cyan eyes and raised hands on cane, third long blue coat fully flared, eyes glowing. Use ONLY the two corresponding white-haired characters from Image 2. Preserve the same height and head size in all six.

Precise object edit on transparent illustration. Make the character's black eye patch with a gold four pointed star identical on all three figures: copy the eyepatch on viewer's RIGHT in the third pose onto the same eye in the first and second pose, covering that eye fully. Always keep the purple eye on viewer's left visible. Three matching full-body chibis, 3 equal columns in one horizontal row, separated by empty space. Preserve all other details including exact poses standing at rest, kneeling and aiming, standing firing with muzzle flash, hat, colors, proportions and size. No cropping. Keep the background fully transparent with no ground and no shadow.

## cast.png
参考图片依次为用户提供的丘丘人、阿贝多、凯亚、安柏。下排敌人在渲染时水平翻转，图集按实际边界切分。

Adapt the four uploaded reference images into a single finished game SPRITE SHEET. Wide landscape canvas 3:2, 3 columns by 2 rows, six separate full body CHIBI characters on genuinely transparent alpha background. Each fits into its own invisible square with generous clear padding, no touching other cells. HIGH QUALITY OFFICIAL ANIME CHIBI EMOTE ART. Crisp bold dark warm outline, extremely cute proportions, HUGE head about 60% of height, tiny feet, expressive glossy eyes, warm blush, strong colors, cel-shading and glossy hair highlights. Match all four uploaded designs very faithfully. No writing, no frames, NO white sticker edge, no shadows or ground, no environmental effects or ornaments. All standing in ready poses. All fully visible. TOP ROW, all 3 heroes face to viewer's RIGHT in three-quarter view. Top left Amber from reference #4 with long dark brown flowing hair, prominent red bunny ribbon, amber eyes, red ranger jacket, boots, holding her bow in front on right. Do not include her doll. Top middle Albedo from reference #2 with ash blond swept back hair, teal eyes, white and dark navy coat with gold trim, holding a tiny golden alchemy flower. Top right Kaeya from reference #3, brown skin, dark blue hair, right eye black eye patch, fluffy white fur collar and blue cloak, holding an ice blue sword on right. BOTTOM ROW: left cell: regular little chibi hilichurl copied from reference #1, facing LEFT in 3/4 view, dark grey skin, spiky creamy beige mane, two dark ears, white horned mask with golden diamond symbol. Middle cell: same hilichurl facing LEFT wearing brown leather shoulder guards wielding a very visible large wooden club on the left. Right cell: identical regular hilichurl in alternate walking pose also facing left. Each individual chibi character's hair, ears, weapon and feet MUST be inside its respective cell with 5% margin. No other objects.

## meadow.png

Create a beautiful detailed full bleed 16:9 LANDSCAPE background painting for a bright sunny anime fantasy lane-defense video game, high quality Japanese anime hand-painted cel shaded background art, no characters or text or interface. The most important compositional requirement is VERY LARGE EMPTY LEVEL GRASS LAWN taking up 78% of the image height. We look slightly down on a rectangular smooth luminous yellow-green flat meadow. Entire central 78% width x 68% height rectangle MUST be unobstructed empty grass with only subtle soft grass textures, occasional tiny leaf blades and little pale flowers, ready for gameplay. No lines, NO grid, no decorations in that area, NO PATH across lawn. Frame this lawn beautifully with detailed scenery at the extreme margins. At the very top 20% of the screen only, a stunning panorama like Mondstadt in Genshin Impact, blue summer sky, towering luminous soft clouds, distant pale blue mountains, a lake and a distant European fantasy walled town with towers and orange roofs, a white windmill with red roof on the left, a rustic wooden rail fence in the far distance separating the lawn from the view, bushes and flowers along it. Along the extreme left edge a little bit of stone castle wall, vines, blue hanging banners with gold stars. Along the very right edge golden dirt forest trail leading off to the right. ONLY AT THE VERY BOTTOM AND CORNERS framing the meadow there are painterly clusters of bushes, rich dark green foliage, daisies, small blue flowers, sunlit mossy stones, a few dandelions, painterly cast tree shadows at the edges. Warm sunny lighting. Grass must be lush medium light vivid fresh green. Polished detailed painterly anime game illustration. Do not add characters, creatures, people or text.

## reinforcements.png

内置 imagegen，参考用户上传的丽莎、可莉、琴、温迪和岩盾丘丘人。岩盾丘丘人在游戏中水平翻转。

Adapt the five uploaded reference images faithfully into a single finished game SPRITE SHEET for a sequel. Landscape 3:2 canvas, EXACTLY 3 columns by 2 rows, six separate full body CHIBI sprites on genuinely transparent alpha background. Each fits into its own invisible square with generous clear padding, no overlapping or touching other cells. HIGH QUALITY OFFICIAL ANIME CHIBI EMOTE ART. Crisp bold dark warm outline, extremely cute compact proportions, HUGE head about 60% of height, tiny feet, expressive glossy eyes, warm blush, strong colors, cel-shading and glossy hair highlights. No writing or labels, no frames, NO white sticker edge, no shadows or ground, no environmental effects or ornaments. All standing in ready poses, fully visible, facing viewer's RIGHT in 3/4 view. TOP LEFT Lisa from ref #1, honey brown wavy hair, green eyes, large dark violet witch hat decorated with purple rose, purple and white robe, holding a purple lightning lantern in front on right. TOP CENTER Klee from ref #2, red hat with clover and white feather, pale blond hair, red coat, brown backpack, holding her cute round red and cream bunny bomb in both hands. TOP RIGHT Jean from ref #3, high blonde ponytail, blue eyes, white and navy knight uniform gold trim and cape, holding a turquoise wind sword in front on right. BOTTOM LEFT Venti from ref #4, green hat with white flower, black hair and two teal tipped braids, white and green bard cape, holding a golden lyre with green glowing strings. BOTTOM CENTER a cute rock shield hilichurl derived from ref #5, dark grey skin, spiky creamy beige mane, two dark ears, white horned mask with golden diamond marking, holds a thick angular dark brown rock shield with glowing golden geo pattern and its small stone club, facing right. BOTTOM RIGHT the standalone red round bunny-eared bomb from ref #2 as a game projectile sprite, no person. Each individual object's hair, hats, weapons and feet MUST fit inside its respective square with clear transparent margins between all sprites. No extra objects.

## guardians.png

内置 imagegen，参考用户上传的丘丘人暴徒、迪卢克、诺艾尔。

Adapt the three uploaded reference images faithfully to a polished Japanese anime chibi game sprite atlas. Landscape 3:2 transparent PNG, exactly 3 equal columns by 2 equal rows, SIX isolated separate game sprites each fully contained in one square with 5% padding all sides, clear gaps between cells, no text, no borders, no shadows, transparent alpha. Rich cel shading, bold dark fine ink outlines, tiny feet, giant head 60% of height, glossy highlights, bright colors, high quality cute chibi emote art. TOP LEFT Noelle from #3, short silver bob with white maid headdress, red roses, green eyes, silver plate armor, dark red skirt, holding silver claymore upright ready facing RIGHT in 3/4 view. TOP MIDDLE Diluc from #2 red long ponytail hair, red eyes, black coat gold trim, holding big dark claymore in a battle stance facing RIGHT. TOP RIGHT a standalone large fiery orange and gold phoenix spell projectile from #2 soaring to the RIGHT with wings up and tail of fire, no people. BOTTOM LEFT mitachurl brute from #1, powerful broad black furry body, white tribal skull mask with red horns, holds large brown wooden shield as reference facing RIGHT in 3/4 view. BOTTOM MIDDLE exact same brute but enraged, with NO SHIELD AT ALL, sprinting with both fists forward facing RIGHT, glowing red eyes, fiery scarlet aura sparks. BOTTOM RIGHT Diluc from #2 swinging mighty claymore in horizontal attack facing RIGHT, sword ablaze. Fit each sprite completely in its square. No other objects.

## 璃月
assets/runtime/units/liyue.png 使用本次上传的甘雨、行秋、钟离、白术立绘生成。透明 2×2 图集，按上述顺序从左至右、从上至下排列。两头身、全身入画、朝右、清晰描边，保留冰弓、水剑、天星和白蛇。

assets/runtime/units/keqing.png 根据刻晴立绘单独绘制。两头身、透明背景、朝右持剑，保留浅紫双马尾、尖发髻、金色花饰、紫色裙装与雷光剑。

## 战斗动作

根据现有 Q 版图集绘制透明 4 列 × 3 行动作帧，保持两头身、深色轮廓和赛璐璐上色。原图朝右，敌人在绘制时翻转。scene.js 的 casts 与 strikes 按脚底位置对齐。

- assets/casts.png 包含安柏、阿贝多、凯亚、丽莎、可莉、琴、温迪、诺艾尔、行秋、甘雨、白术、刻晴各自的出招姿势。
- assets/runtime/units/strikes.png 的前两排依次是普通、棍棒、岩盾、暴徒的迈步与攻击。第三排为狂暴冲刺、狂暴重拳、钟离施法和迪卢克持剑守卫。

## fatui.png

参考用户上传的愚人众火枪、雷莹、冰胖、雷锤四张形象图。雷莹小怪取自第二张图中围绕召唤者飞行的紫色双翼生物。五列依次为火枪、召唤者、冰胖、雷锤、雷莹。三行依次为待机、迈步或振翅、攻击或施法。原画已朝左，绘制时不翻转。边界、支点和动作缩放见 scene.js 的 fatuiFrames。

Transform the four supplied enemy models into ONE production-quality transparent 2D game sprite atlas. A LANDSCAPE wide sheet 5:3 ratio with EXACTLY FIVE equally spaced columns and THREE rows, 15 isolated full-body adorable enemy chibi sprites, a clean invisible regular grid, even transparent margins/gutters around each sprite, all fully INSIDE cells, no overlap or clipping. All face towards screen LEFT in readable 3/4 view, side-scrolling game. Like premium anime chibi character sticker art with bold clean dark contours, big head about half height, cute short legs, vivid polished cel shading, highlights, expressive poses, detailed identifiable costumes, high contrast. No white sticker border, no writing, no lines or frames, no shadow, no ground, absolutely transparent outside silhouettes, no stars, no background, no glow outside weapons.
Every column is ONE same character repeated vertically in three different animation poses, identical costume and proportions. Column order left to right is exactly A B C D E:
A = Ref 1 red-coated gunner, dark feather red band hat, white masked face glowing amber eye, pale fur collar, red-black long musket rifle pointing LEFT.
B = Ref 2 purple Cicin Mage alone, long swept rabbit-ear shaped purple headpiece, green bangs and dark eye mask, holding a glowing violet lantern, no pets in this column.
C = Ref 3 very round stout blue armored cryo gunner with indigo top hat, steel mask with cyan dot eyes, blue cannon and tank backpack.
D = Ref 4 burly purple electrohammer warrior, dark peaked military cap, visor mask showing lilac light, white fur collar, angular violet chunky warhammer.
E = just ONE separate flying tiny monster from ref 2 (one of the little cicin familiars, no mage). Round dark purple spiky ball body, two vertical glowing pink eyes and two outstretched narrow purple bat-like wings with delicate spikes.
Row 1: all five in idle battle-ready stance holding weapons, insect wings spread horizontally.
Row 2: same 5 in same order, walking energetically toward LEFT with one knee up, arms and weapon position different, insect wings swept UP.
Row 3: same 5 in same order each in dynamic ATTACK pose leaning LEFT. Red gunner aiming rifle horizontally toward LEFT, mage raising lantern casting, blue fat gunner pointing cannon to left, hammer soldier swinging down toward LEFT, insect charging with wings flapped DOWN. Keep everything separate, regular clear transparent space around all 15 sprites including weapons.

## harbor.png

璃月独立战斗背景。参考项目 meadow.png 的棋盘留白和高地平线构图，港口、建筑、山水、灯笼与场地重新绘制。格子、落叶和所有战斗元素由程序绘制。

Repaint the attached 16:9 landscape game board background into an entirely new Chinese fantasy port terrace landscape. Preserve ONLY the exact spatial composition and the clean empty playing surface of this reference. Full bleed, bright and enchanting, very high quality polished hand-painted anime game environment concept art, clear afternoon light, striking autumn golden ginkgo and red maple against vivid aquamarine. In the TOP QUARTER only, the beautiful bustling terraced Chinese harbor town with dozens of detailed red wooden pagoda buildings with upturned dark turquoise tiled roofs, a tall red & gold pagoda left of center, a golden-sailed junk on the jade bay, little stone arches, tall golden limestone karst pinnacles and distant mountains drifting into mist under blue sky, painterly white clouds. Narrow red timber railing across horizon at 23% height. Very far left edge, a Chinese red gate post with ornate gold detailing and a couple hanging red tasselled paper lanterns. Far right edge is a stone path and low shrubs of autumn leaves. Foreground extreme lower corners are framed by ginkgo leaves, lanterns, little ivory flowers and stones.
CRITICAL: the huge perfectly level open playable court fills the center and lower portion of the entire image just like in the reference, unobstructed uninterrupted from 10% to 90% width and from 25% all the way down to 87% height, no architecture, trees or shadows intruding. Replace green lawn with warm honey-ochre aged sandstone terrace, subtle mottled pale gold and sandy texture, soft diffuse hints of stone seams, a few tiny scattered maple leaves. Keep playing surface evenly lit and visually very quiet. No markings, no characters, no text, no lettering or symbols, no checkerboard, no grid, no prominent paving lines, no interface, no border. The mountain skyline and port are a narrow panorama across the very TOP. Wide 16:9 canvas, keep the exact original high horizon and perspective.

## ningguang.png

使用用户指定下载目录中的凝光立绘。透明横向双帧，左侧待机，右侧抬手产石，按各自的脚底锚点绘制。

Adapt the supplied Ningguang art into two separate full-body chibi sprites facing right on one row. Match the silver hair, golden ornament, white and gold outfit, bright red eyes and black ribbon. Crisp brown outlines and cel shading for readability at 86 pixels. Left, calm idle pose. Right, a raised palm summoning a golden faceted gem. Keep the same scale and baseline, transparent background and no text.

## xianyun.png

参考用户上传的闲云立绘，结合 `ningguang.png`、`liyue.png` 的两头身赛璐璐风格生成 16:9 透明横向双帧（`1344×756`），朝右同基线。左侧为从容扶红框眼镜的待机站姿（`[112, 29, 457, 703]`），右侧为抬手凝聚青绿色风元素涡流与浮羽的施法姿势（`[678, 30, 569, 698]`）。

## crane.png

参考用户上传的鹤形机关（竹星）截图与 `xianyun.png` 配色，生成单独透明飞行素材（`892×758`），朝右滑翔，保留金铜云纹双翼、青蓝鹤颈与发光眼眸、莲苞晶石及三枚青光云纹符箓。

## xiao.png

参考用户上传的魈立绘，结合 `xianyun.png`、`guardians.png` 风格生成 16:9 透明横向双帧（`1344×756`），朝右同基线。左侧为未戴面具、持青绿长枪与夜叉面具的备战站姿（`[64, 44, 549, 689]`），右侧为戴上夜叉面具化身靖妖魔舞、持枪前刺冲锋的战斗姿势（`[674, 84, 644, 637]`）。

## hutao.png

根据用户提供的《胡桃_立绘.png》，参考 keqing.png 的 Q 版比例和描边，生成透明双帧图集（1774×887）。保留梅花帽、符纸、红瞳、渐变双马尾与黑金衣摆。左侧手持红黑护魔长枪站立待机（[5,5,615,875]），右侧俯身向右持枪突刺（[644,150,1130,712]）。冲刺位移、火光与蝶形粒子在战斗中绘制。

新增战斗姿态 `assets/source/poses/胡桃/胡桃_安神秘法.png`（768×512 透明 RGBA）：以 `胡桃_待机.png` 为画风、比例、服饰与描边参考，结合用户提供的「安神秘法」立绘参考，生成朝右三四分视角的张臂眨眼跃起召唤姿态（无武器、无魂灵/火焰/蝴蝶/问号/阴影，经外缘漫水抠图与边缘去白边处理）。炽热魂灵、问号、赤金火环、金蝴蝶与星光在战斗特效中绘制。

## 稻妻角色双帧图集（均 1344×756 透明 RGBA，两头身赛璐璐，朝右同基线，左待机右动作）

均参考用户本次上传的稻妻角色立绘，延续 `xianyun.png`、`xiao.png`、`hutao.png`、`ningguang.png` 的两头身 Q 版比例、深色暖墨描边与横向双帧规范，白底初稿经外缘漫水抠图与半透明光效去底色处理为透明 PNG。

- `assets/runtime/units/thoma.png`（托马 · 火系护盾）：保留金发马尾红绳、额前黑角饰、绿瞳、红黑武士甲裙与喜多院十文字长枪。左侧持枪站立待机（`[68, 52, 458, 682]`），右侧收枪抬手在前方展开炽火武士甲护盾（`[613, 68, 704, 663]`）。
- `assets/runtime/units/yoimiya.png`（宵宫 · 火系弓箭手）：保留高发髻花饰、金瞳、绷带橙红祭典服、背后粗红白注连绳结与反曲弓。左侧持弓轻笑待机（`[140, 40, 415, 690]`），右侧拉满长弓向右射出炽焰烟花箭（`[751, 50, 529, 679]`）。
- `assets/runtime/units/ayaka.png`（神里绫华 · 冰系）：保留浅冰蓝姬发高马尾与金冠、蓝黑武士铠裙、粉绳腰结与折扇。左侧轻持蓝金折扇优雅待机（`[121, 49, 433, 685]`），右侧挥斩寒冰太刀带起霜雪弧光与樱瓣（`[709, 49, 569, 681]`）。
- `assets/runtime/units/ayato.png`（神里绫人 · 水系）：保留浅天蓝短发、紫蓝瞳、白蓝宽袖礼服、黑手套与水蓝太刀。左侧持刀端立待机（`[44, 85, 523, 650]`），右侧参考瞬水剑实机姿态，大步分脚居合收握剑柄并迸发青白闪光，两侧伴随半透明冰蓝横向残影与速度线（`[612, 114, 666, 618]`）。
- `assets/runtime/units/yae.png`（八重神子 · 雷系召唤师）：保留淡粉长发、下垂狐耳与雷神之眼耳坠、金色狐冠、红白巫女服与御币。左侧执御币浅笑待机（`[65, 33, 472, 702]`），右侧挥动御币向前召唤紫色雷灵狐（杀生樱）（`[696, 37, 607, 697]`）。
- `assets/runtime/units/itto.png`（荒泷一斗 · 岩系前排）：保留红尖银白刺发、红鬼角、赤瞳、身纹与紫白粗绳、黑金带刺岩元素狼牙棒。左侧扛棒张扬待机（`[135, 60, 502, 677]`），右侧前冲猛挥巨棒伴随金色岩晶雷光（`[643, 86, 667, 638]`）。
- `assets/runtime/units/sara.png`（九条裟罗 · 雷系守护角色）：保留深蓝短发、侧戴红天狗面具、金瞳、黑白军装与黄腰结、绒球裙饰、红木高齿天狗木屐与漆黑天狗双翼。左侧收翼持弓警戒待机（`[124, 43, 484, 690]`），右侧展翼前踏拉弓蓄发紫电雷矢与落羽（`[684, 60, 609, 672]`）。
- `assets/runtime/units/raiden.png`（雷电影 · 神明角色）：保留深紫长麻花辫、蓝金花扇发饰、紫瞳、紫白雷纹宽袖和服与长袜。左侧端立神姿、掌心浮现雷巴纹光环（`[140, 74, 450, 660]`），右侧双瞳绽放紫光、挥出炽亮雷电梦想一心太刀（`[696, 73, 572, 661]`）。
- 已退役素材 `archive/retired/kirara/kirara.png`（绮良良 · 草系）：保留米金双猫耳发髻与青黑蝴蝶结、翠绿猫瞳与小虎牙、青金和风短裙、猫脸邮包、双条猫又尾巴与肉球猫爪脚。左侧举爪俏皮待机（`[111, 52, 406, 670]`），右侧参考猫箱急件实机截图，化身狛荷屋猫猫盒（头顶绑带小包裹、额头交叉胶带与花饰、荧光竖瞳猫眼、黄白条纹蝴蝶结、底部露爪、身后双尾）并环绕草元素半透明护盾光弧（`[634, 166, 647, 488]`）。

## inazuma.png · 鸣神岛「樱庭暮雷」

稻妻第三章战场。内置 Imagegen 生成，参考项目已有的 `assets/runtime/scenes/harbor.png` 构图。原画 1672 × 941，不含网格、角色或 HUD。预览中的 5 路 × 9 列沿用 1536 × 864 画布上从 (192, 218) 开始的 1152 × 464 战场。在第三章使用该场景。

Use case: style-transfer. Repaint this supplied empty landscape game background into a completely different setting, a Japanese island shrine court at violet blue hour, called “Sakura Court Before Thunder”. Preserve ONLY the input’s very specific framing, clean negative space for the gameplay, proportions and detailed hand-painted anime environment finish. Full bleed ultra-wide 16:9 LANDSCAPE. This is an EXQUISITE premium production-ready background plate for a lane defense game. No characters, creatures, letters, symbols, interface, grid, lanes, cards or text.
Hard composition rule: preserve the exact high horizon and horizontal ground line one quarter down the picture from the top. The enormous EMPTY flat level playing court fills the lower 76% of the canvas edge to edge, seen slightly from above. Inside x=10% to 90%, y=24% to 82% there must be ONLY understated luminous silvery pale lavender stone with gently mottled, softly brushed subtle natural texture, almost seamless, no visible tiles, lines, paths, center markings, blossoms or hard shadows. This central court is even mid-light cool periwinkle grey, bright enough for gameplay and completely free. Keep high contrast detail only on the extreme edges. No perspective lines across the court, no grid.
Upper 24% only: layered panoramic sense of wonder. A thin carved vermilion shrine railing at the far horizontal edge of the platform, amber pinpricks of stone lamps; beyond, an island strait of vivid turquoise-blue sea reflecting purple sunset and warm windows. Just left of center on its own layered sea cliff, an elegant, memorable many-tiered white and indigo Japanese castle keep with golden finials, dark sweeping gables and lit amber windows. To the right an iconic great scarlet torii rising out of misty water before a deep violet mountain island. A distant fine fork of lightning in luminous blue-violet storm clouds over the island; one narrow coral horizon glow. A long low town of tiled Japanese roofs and lanterns. Distant tiny details with depth, crisp silhouettes. Against this cool evening, a sense of luminous festival lights, beautifully painterly, clean, atmospheric, nuanced, a fresh vibrant yet serene spring setting. No Chinese pagodas or junk boats.
Only at extreme left edge a cropped dark red shrine post with braided gold rope, folded white paper streamers, a softly glowing cylindrical Japanese paper lantern, partially framed by an arch of pink sakura. At upper right a gracefully sweeping black cherry tree branch thick with pale rose blossoms; sparse petals in the sky and around outermost edges only. Only bottom corners: richly detailed violet hydrangeas, grass, little fox-shaped carved stone lantern and glowing honey lights. Keep the right edge clear where enemies enter. Center of image stays totally empty, soft and calm. Sophisticated anime background art, sharp cel and gouache shapes, detailed brush painting. No central decorations, NO checkerboard, no human or animal figures, no HUD.

## 稻妻怪物图集 · 第三章

使用内置 Imagegen 将用户提供的 15 张稻妻怪物参考图改编为 5 张透明双帧图集。每组依次输入下列对应的原图，最后附项目的 `assets/runtime/units/fatui.png` 作为画风、尺寸比例和朝向参考。完整生成提示词由以下通用前缀、各组正文及通用后缀依次组成。

图集原件保留在 `assets/inazuma-enemies/`。同目录的 `draft.json` 记录每个怪物的两帧裁框（原图像素，依次为左、上、宽、高）、必要时的动作轮廓裁切路径、拟定机制及对应角色。汇总页内嵌 WebP 副本用于离线展示。第三章已接入全部 15 种怪物，实战裁框与动作支点由 scene.js 中的 islandArt 管理。

### 通用前缀

Use case: style-transfer. A finished, genuine transparent PNG sprite atlas of the enemies for a polished 2D lane-defense game, using the supplied enemy designs in order. The LAST reference with many tiny soldiers is purely a rendering/style and scale guide, do NOT draw any of those soldiers. Adapt the other provided character(s) faithfully with their silhouettes, costume details, masks and elemental colors, discard the starry background, reflections, ground effects and all UI. Match the last reference's exquisite crisp chibi anime/tactics game sprites, bold dark aubergine contour lines, controlled saturated palette, compact two-head proportions, cel painted hard shadows, crisp highlights, luminous focal points and strong silhouettes recognizable at 75 pixels. Facing and attacking to the viewer's LEFT as enemies walking left, clear side or left 3/4 view. Standalone orthographic full bodies with NO backdrop.
ATLAS CONTENT:

### nobushi.png

按列从左到右参考 `野伏_阵刀番.png`、`野伏_火付番.png`、`野伏_机巧番.png`。上排为行进或悬停，下排为攻击或发动技能。

EXACTLY 3 columns and 2 rows, SIX individual full body sprites. Landscape 3:2 canvas. Top row: the THREE DIFFERENT masked bandits in grounded left-facing walking stance, all with oversized hats casting shadows over their eyes. Only one of each. Bottom row mirrors the same column order with dramatic different attack poses.
Column 1 ONLY: indigo-blue samurai bandit with a distinctive VERY TALL pointed slanted conical straw hat like reference 1, katana resting across shoulder, indigo jacket and baggy trousers, red rope trim on boots. In his lower frame he is crouched, dashing left with a strong horizontal silver katana slash towards the left.
Column 2 ONLY: rust-orange sleeveless fire bandit, flat slatted broken beige straw hat with lattice rim like reference 2, orange tattoo and sash, brown baggy pants. In his lower frame he leans left tossing a round orange firecracker bomb, lit fuse and compact orange flame in LEFTWARD outstretched hand, clearly readable.
Column 3 ONLY: purple-and-white trickster, broad dark purple circular disk hat, black arm sleeves, rope and katana at belt like reference 3. In his lower frame he kneels aiming a beautiful small mechanical wood-and-steel CROSSBOW to the LEFT with a bright violet tipped bolt.

### kairagi.png

按列从左到右参考 `海乱鬼_炎威.png`、`海乱鬼_雷腾.png`。上排为行进或悬停，下排为攻击或发动技能。

EXACTLY 2 columns and 2 rows. Square canvas. FOUR INDIVIDUAL full body chibi mighty armored samurai sprites in a 2 by 2 grid. Oversized detailed fierce demon samurai kabuto helmets, masks, long white hair, no exposed faces. Bulky 2.3 heads tall, imposing compact silhouette. Both face LEFT.
Left column, BOTH rows: the fire samurai of ref 1; crimson red lacquered plating, golden crescent horns, ivory hair, flaring scarlet spiked pauldron and dark trousers, red katana. Top left: heavy stoic forward marching pose carrying a long sword low to the left. Bottom left: crouch into a powerful two handed sword slash lunging LEFT with a compact golden flame arc curling along the katana to the left; a few ember sparks.
Right column, BOTH rows: the electro samurai from ref 2; purple black, ivory and silver armoured helmet with angular antlers and a white electro motif, violet shoulder armor, thick striped rope. Top right: torso turned to the left, forward walking guard stance holding purple katana diagonally close. Bottom right: low, elongated thrust stance sliding towards the LEFT, crackling violet lightning wrapped closely along horizontal blade extended left. Do not mix the two armors.

### sentinels.png

按列从左到右参考 `遗迹机兵_侦察者.png`、`遗迹机兵_歼击者.png`、`遗迹机兵_防卫者.png`。上排为行进或悬停，下排为攻击或发动技能。

EXACTLY 3 columns and 2 rows, SIX individual full-body inorganic mechanical monster sprites. Landscape 3:2 canvas. Rust-dark bronze and sand colored beveled segmented levitating stone, luminous tangerine cores and bright fine amber joint lines. A family of almost toy-like compact chunky ancient constructs, NOT humanoids and absolutely no human faces, no arms/hands unless specified. Top row = calm advancing. Bottom row = same three types same column order in battle stance, cores fully lit.
Column 1 ONLY: the floating mechanical jellyfish scout of ref 1, a wide glowing inverted bronze umbrella mushroom cap, orange eye looking LEFT under its rim, short hanging segmented spine and several thin angular trailing tendrils. Bottom pose: bell lifts, orange core beneath it shines, feelers splay toward left in a scanning pulse.
Column 2 ONLY: ref 2, a rearing long serpentine mechanical turret made of separated angular stone segments, flared grounded base, no legs, triangular jackal-like three pronged split jaw head with orange core pointing to left. Bottom pose: bends forward to left, mouth opens in three parts with a bright small concentrated horizontal beam of orange light shooting LEFT, fully inside its cell.
Column 3 ONLY: ref 3, a low heavy mechanical crab on four short armored articulated legs with massive twin fan-shaped orange-inlaid bronze shield claws and glowing orange one-eyed central core, marching left. Bottom pose: both huge shield plates snap together to form one large vertically oriented circular shield on the LEFT with an orange star at hub, crab legs visible on right.

### specters-a.png

按列从左到右参考 `火飘浮灵.png`、`水飘浮灵.png`、`雷飘浮灵.png`、`冰飘浮灵.png`。上排为行进或悬停，下排为攻击或发动技能。

EXACTLY 4 columns and 2 rows, EIGHT individual flying spirit sprites. Wide landscape 2:1 canvas. Each of the FIRST FOUR reference sheets shows two views of one species. Draw ONE per cell, same species in both rows of a column. Rounded plump, floating, legless magical seed-like creatures. A single luminous featureless circular eye with a colored rim, looking LEFT; no mouth, no human face, no arms or feet. Colored curling wing flaps, small crest above head and single tiny tail crystal below. Do NOT add horns, arms, legs, weapons or people. Top row: resting hover pose, wings lifted. Bottom row: the same species in the same order attacking left, wings swept open, body angled forward, eye shines intensely with a small bright matching element effect extending a little to the left, still completely inside its own cell.
Column 1 FIRE only: reference 1, fiery vermilion and orange, flame scroll flaps, tiny red horns, leaf sprout, red droplet. Bottom action throws a tiny flame.
Column 2 WATER only: reference 2, cyan and teal draping water flaps, pearl droplet crest and blue water drop below. Bottom action releases bubbles.
Column 3 ELECTRO only: reference 3, violet and mauve spiraled flaps, curled ornament, small flame-like light above, dangling lightning spark. Bottom action emits a tiny violet lightning arc.
Column 4 ICE only: reference 4, glacial sky blue, white snowy flaps with snowflake flecks, pointed crystal crown, diamond icicle. Bottom action emits small ice shards.

### specters-b.png

按列从左到右参考 `风飘浮灵.png`、`岩飘浮灵.png`、`草飘浮灵.png`。上排为行进或悬停，下排为攻击或发动技能。

EXACTLY 3 columns and 2 rows, SIX individual flying spirit sprites. Landscape 3:2 canvas. Each of the FIRST THREE reference sheets shows two views of one species. Draw ONE per cell, same species in both rows of a column. Rounded plump floating, legless magical seed-like creatures. A single luminous featureless circular eye with a colored rim, looking LEFT; no mouth, no faces, no arms or feet. Distinct expressive wing flaps, small crest above head and single tiny tail crystal below. Top row: resting hover pose, wings lifted. Bottom row: the SAME three species in the SAME ORDER attacking left, wing flaps swept open, body angled forward, eye shines intensely with a compact matching elemental effect extending to its left, fully within cell.
Column 1 WIND only: reference 1, mint green and ivory, pale upturned air-scroll wing tips, soft yellow crest nubs, small seed sprout, teal kite pendant. Bottom action releases a little seafoam wind curl to the left.
Column 2 ROCK only: reference 2, golden bronze, stone armor plated petal wings with ornate brown seams, diamond up top and amber gem below. Bottom action releases a handful of sharp golden pebbles.
Column 3 PLANT only: reference 3, cream and vivid spring green leafy flaps with yellow curl stripe, tiny orange fruit crown and lime teardrop leaf pendant. Bottom action releases small green leaves.

### 通用后缀

LAYOUT IS CRITICAL: invisible strict rectangular grid of equal square cells, one isolated sprite centered in each cell, same character twice vertically aligned. Every sprite including weapon tips, energy effects and feet fits INSIDE the middle 84% of its cell. Leave generous crystal clear transparent gutters between columns and rows. Equal visual weight; no overlap, floating extras, missing or cropped body parts. Absolutely no labels, no letters, no numbers, no outlines around cells, no swatches, no background or ground shadows or reflections, no checkerboard. Clean alpha transparency around each figure.

## sakura.png · 杀生樱

参考用户提供的杀生樱形象图与 `assets/runtime/summons/crane.png` 的清透赛璐璐道具画风生成（`199×320` 透明 RGBA PNG），朝右立于晶柱之上，保留紫光灵狐、双环粉白光晕与勾玉花瓣，用于八重神子召唤物渲染。

## 角色战斗姿态单图

[27 名角色的参考图、武器、处理步骤和最终提示词](./角色动作生成说明.md) · [199 张透明 PNG 的动作清单](../../assets/角色动作清单.json) · [离线预览](../catalog/角色动作预览.html)

## 雷电影无想一刀

使用内置 imagegen 生成。参考图由用户提供，角色比例沿用现有的愿力已满姿态。用 Sharp 将透明姿态按脚底锚点对齐到 768 × 512，并将两张全屏图打包为 16∶9 WebP。演出时的雷光、遮罩、粒子和斩痕方向由游戏绘制。

### [胸口拔刀姿态](../../assets/source/poses/雷电影/雷电影_胸口拔刀.png)

参考顺序为 `雷电影_愿力已满.png`、`04_ref_raiden_splash.jpg`、`02_ref_chest_sword_draw.jpg`。透明背景。

```text
Asset type: ONE isolated full body chibi game sprite, transparent PNG. Use image 1 as EXACT existing character design and art style. Reference 2 and 3 are ONLY for the special sword DRAWING choreography. Illustrate this very same Raiden Ei at the dramatic instant of drawing a divine katana from a magical violet seal hovering over her CLOSED kimono at her sternum. She is facing almost front, slight three quarters toward the RIGHT. Show a unique new pose: one hand raised above her head tightly gripping the dark purple and gold sword HANDLE at the top, its round guard below that high hand. The SINGLE glowing violet blade goes DOWNWARD from there, in front of her face a bit to viewer's left, disappearing into the small electric white-violet core on her upper chest. Her second hand is extended horizontally under the luminous seal, fingers open and poised. The sword is half drawn. No ordinary sword held tip-up, no second sword, no scabbard. It is a magical summoning ritual, completely uninjured. Face serene but intense, bright lavender luminous eyes. Crisp stylized anime chibi, identical soft face big head to body ratio, identical purple braided hair and gold-and-violet flower hair ornament, fully clothed costume and boots as image 1, flowing sleeves, braid stirred toward viewer's left, elegantly planted feet. Dark violet outer ink, careful cel shadows, polished golden trim, fine white edge lights and tiny violet sparks tightly wrapped to the drawn blade only, clear readable silhouette at 100px. Every part including sword grip, hair and both feet inside image with generous clear margins. Just the hero on perfectly clear transparent background. NO framing device, NO text or UI, NO halo behind the body, no ground shadow, no logos, no floating objects. Center ONE full character, square image.
```

### [拔刀特写](../../assets/raiden-cutin.webp)

参考顺序为 `02_ref_chest_sword_draw.jpg`、`04_ref_raiden_splash.jpg`。不透明背景。

```text
Create a stunning wide 16:9 original anime cinematic cut-in illustration for Raiden Ei's ultimate, using the user's 2 references for this adult warrior's exact design, costume, sword and action. Clean polished 2D gacha RPG anime key art, extraordinarily intricate light, sharp hand-inked cel shading, saturated violet rim light and indigo shadows. Wide landscape full-bleed close-up. No UI, words, subtitles, icons, signatures, brands, watermark or black bars. New dramatic composition. She fills the frame from waist upward. Dead calm commanding gaze, luminous lavender eyes, purple bangs and braid, violet flower gold hairpin, beauty mark under eye, intact ornate closed kimono, red neck ribbon, purple insignia and gold trim. Capture the moment a divine katana emerges upward out of a small dazzling violet lightning seal over her clothed sternum, blade edge narrowly between her raised arm and her face, CLEAR space around her eyes. Her raised hand above the head grips the dark patterned hilt with gold diamond wrap and an ornate round guard just BELOW her fist, blade pointing DOWN into a magical light source at chest level. No sword above the hilt. Other hand open horizontal in ritual gesture just under that light. Face at x~53%,y~44%; bright seal at x~49%,y~74%. Show the hilt clearly at top and the hand at bottom. Billowing sleeves and long dark violet braid soar to left. Violet lightning forks across a vast deep near-black midnight purple void with a few lilac petals in the far outer thirds. Brilliant focused white highlights on the very thin glowing violet blade, lightning crackling from the spell core on fabric, avoid overexposure. Character uninjured, mystical invocation only, dignified fully dressed and nonsexual. Keep corners and sides dark and atmospheric for a cinematic fade. Beautiful intentional original framing rendered like an expensive anime movie closeup.
```

### [雷眼斩痕](../../assets/raiden-eye.webp)

参考顺序为 `03_ref_electro_eye_slash.jpg`。不透明背景。

```text
Single beautiful edge to edge wide 16:9 ink and lightning special-effect plate, an adaptation of this supplied reference for a game. Blackest midnight indigo void, a single spectacular BRUSHSTROKE shaped like an elongated eye across the center; exactly one stylized WHITE threefold rotational Mitsudomoe mark (three white comma shapes making one circular crest) inside the dark purple center. Use the same crest shape as reference. The final silhouette of that eye is much wider than tall, from far left edge to far right, on a very slight diagonal from lower left to upper right, its two long thin pointed corners cutting all the way to frame edges. Expressive sharp layers of violet and white Japanese dry brush, jet black tattered sumi ink, fine white hot electric filament tracing each edge, a few blue-violet particles like scattered distant stars. Deep almost black ink above and below. White symbol center precisely at the center of the canvas. Graphic extremely high contrast, luminous anime effect on DARK backdrop, very clean. Absolutely NO player controls, NO text, no letters, no subtitles, no UI, NO watermarks, no human iris, no people or characters, no additional symbols. The entire frame is only a blade slash in darkness.
```

<a id="kokomi"></a>
## 珊瑚宫心海 · 3-9

参考图为用户上传的《珊瑚宫心海_立绘.png》。使用内置 imagegen 生成透明九宫格，朝右，逐行依次为待机、警戒、起手、普攻、收势、召唤、治疗、受击、退场。动作帧见[原画目录](../../assets/source/poses/珊瑚宫心海/)，[静态双帧](../../assets/runtime/units/kokomi.png)取待机和普攻，裁切为 [20,20,303,399] 和 [520,20,439,382]。

```text
Use case: style-transfer. Create ONE transparent PNG character animation sprite sheet asset, square canvas, 3 columns x 3 rows equal cells, exactly nine full-body isolated poses of the SAME chibi Kokomi based closely on the user's illustrated reference. Image 1 defines her hairstyle, fin ornaments, white navy and lavender dress, coral pink twin flowing hair tails with pale blue ends, violet eyes and white stockings. All poses for side-scrolling tower defense facing RIGHT 3/4, consistent petite 2.3 heads tall, large head and short legs, elegant chibi proportions, crisp dark indigo ink silhouette, detailed professional anime cel shading, readable at tiny 90px. Each sprite must be self-contained and completely separated with transparent space on all sides and NO overlapping hair. Each occupies 78% of cell height, horizontally centered inside its own cell, feet at equal baseline within cells, all hair & shoes in frame. Strict reading order:
top row: 1 relaxed idle hands by sides serene, 2 alert stance one hand up to chest looking right, 3 windup drawing both hands back holding tiny glowing water pearl;
middle row: 4 attacking lean to RIGHT, straight outstretched hand with small aqua fish at palm, 5 recovery arms back dress trailing, 6 summoning both arms raised overhead looking up;
bottom row: 7 healing hands together at heart mint glint smiling eyes closed, 8 hurt leaning back grimace shoulders hunched, 9 graceful retreat bow with eyes closed and dress billowing.
Remove background ocean, remove large swirls, remove all scenic props. No jellyfish, no weapons, no ground shadows, no scenery, no text or borders, no grid lines, absolutely clear transparent background. Do not crop.
```


## 第四章 · 须弥

- [角色参考与提示词](../design/sumeru/heroes/美术提示词.md)　9 名角色向右出招，各 3 帧。[卡片图集](../../assets/runtime/sumeru/heroes.webp) 按关卡顺序每行 3 名，使用第 1 帧。
- [怪物参考与场景提示词](../design/sumeru/enemies/美术提示词.md)　[敌人图集](../../assets/runtime/sumeru/enemies.webp) 每行 2 只，每只左常态、右出招，朝左。依次为赤鹫、毒蝎、飞蛇、角鳄、牙兽、炽沙叙事人、灵风猎手、魔岩役使、叶轮舞者、浮游草、浮游风、浮游水、伸缩风、伸缩火、伸缩雷、伸缩岩。
- 每个图格 340 × 300，裁切范围见 `scene.js` 的 `islandArt`。战场背景使用[雨林](../../assets/runtime/sumeru/forest.webp)与[沙漠](../../assets/runtime/sumeru/desert.webp)，格线、技能预警与单位由游戏绘制。

## 第五章 · 芙宁娜的孤心沙龙

[透明全身动作图集](../../assets/runtime/fontaine/salon-members.png) 由内置 ImageGen 生成。参考图为用户提供的「海薇玛夫人.png」「乌瑟勋爵.png」「谢贝蕾妲小姐.png」。从上到下分别为海马、章鱼、螃蟹，从左到右为待机、蓄力、出手。默认朝右，目标在左侧时水平翻转。原图 1254 × 1254，裁切见 `fontainefx.js` 中的 `salonArt`。水箭、水鞭、浪花和脚下计时由 Canvas 另绘。

```text
Create one square transparent GAME SPRITE SHEET bitmap, exactly 3 columns by 3 rows, exactly NINE fully isolated beautiful chibi full-body character sprites, no scene. Use the three provided images as character design references. Reconstruct complete silhouettes from these cropped images. Each cell is an equal square. All sprites face RIGHT in dynamic three-quarter side view, striking clear silhouettes, with 10 percent transparent padding on all sides of each sprite. No other visual elements. No cropped edges or neighboring sprites touching. No lettering, grid lines, cards, frames, circles, bubbles, water effects, backgrounds, props, ground shadows, badges, halos or borders. Transparent around the figures. The art should be exquisitely polished cute fantasy action RPG cel shaded illustrations with strong dark indigo outline, elegant luminous white edge accents, saturated lapis and azure shading, pale icy aqua and pearl details. Bold simple shapes at tiny scale. Maintain EXACTLY the same costume and anatomy per row but animate a gesture across three columns.
TOP ROW = three poses of reference 1 the graceful small magical seahorse with curled spiral tail and prominent tube snout looking right, closed eye with elegant navy lashes, blue lady bonnet with feather, navy capelet, cream shell brooch. No human body. At left hover upright gently curled tail. Middle wind up by coiling tightly and raising snout. Right stretched forwards and blowing a kiss towards right, long extended tubular snout, streamlined tail, fins trailing.
MIDDLE ROW = three poses of reference 2 the elegant small blue moustached octopus wearing a huge ornate flared royal blue top hat with pale curled emblem and cyan diamond pin on right brim, stern white eyes, white curled moustache and blue flowing tentacles. Left is hovering hat almost upright with tentacles dangling and curled. Middle hat tipped back, tentacles wound to left. Right hat tipped forward, leading long tentacle extended to RIGHT like a whip across his cell. All hat tips fully visible.
BOTTOM ROW = three poses of reference 3 the sweet but strong blue crab with two tall white stalk eyes with blue eyelids, shiny detailed domed deep blue shell, a pearl white frilly scallop bib and a big very dark navy butterfly bow at center, two oversized icy blue pincer claws with dark blue tips, tiny walking legs. Left standing with both claws apart. Middle raising both pincers HIGH over head to strike. Right crouched slamming both pincers forward and DOWN, legs spread. Each row has only its own species, all characters fit completely inside their cells. Center each sprite in its own tile.
```

### 须弥 · 多莉

参考用户提供的《多莉_立绘.png》。透明画布上从左到右为待机、擦灯、产石，均面向右侧。分帧对齐到 768 × 512，待机帧兼作选队及图鉴头像。

Adapt the provided Dori illustration into ONE production game sprite sheet in a very wide landscape 3:1 format. Exactly THREE separate equal-sized full-body 2-head-tall chibi sprites of the SAME character, arranged side by side in ONE horizontal row, each centered in its own square cell with transparent space between them. True alpha transparent background. All feet aligned on a common baseline, faces slightly to the RIGHT. No text, no grid, no panels, no scenery, no ground shadows, no sparkles outside the silhouettes, nothing cropped. Lovely high-end chibi anime RPG tactical battle art with crisp deep indigo outlines, bright pink curls, oversized violet merchant cap with a gold-framed blue diamond and large purple feather, tiny red diamond glasses low on nose, bright gold eyes, cheeky smile, billowing white sleeves, gold bracelets, dark violet full-length fitted tunic covering torso, lavender harem pants and little curled boots. Keep her outfit modest, whimsical and age appropriate. Keep each pose clear when read at 90 pixels tall. Each sprite has visible feet, standing on solid ground. LEFT sprite: confident idle stance, one hand on hip, other hand cradling an ornate small purple and gold magic oil lamp. MIDDLE sprite: leaning forward, BOTH hands rubbing the ornate golden lamp held at chest level, mischievous wink, small pink curl of mist rises from spout. RIGHT sprite: celebrating with joyous open smile and one arm raised, presenting the lamp forward to the RIGHT, a little grinning pink violet jinni with gold cone hat emerges from the lamp on the right, holding one glowing four-pointed icy blue and pink gem. Keep the jinni small and near the right sprite, attached by a pink tail, within the rightmost square. Preserve all three poses separately and leave ample clear space in between.

### 枫丹 · 潮汐与发条

使用内置 ImageGen，参考用户提供的 15 张同名敌人原图。详见[分组、输入顺序与完整提示词](../design/fontaine/enemies/美术提示词.md)。[战斗图集](../../assets/runtime/fontaine/enemies.webp)每行两种，每种按行进、出招排列，单帧 340 × 300，向左显示。远景、棋盘和栏杆合在一张[枫丹露台](../../assets/runtime/fontaine/terrace.png)内。

## 那维莱特 · 潮水啊，我已归来！

依据用户提供的 3.24 秒录屏与现有待机、起手两张 Q 版原画，用内置图像生成工具绘制正面透明动作条。战斗图集第二行从左到右为敛目、启眸、归潮。三张图以杖底对齐 (384, 467)，水柱和聚光由战斗画布绘制。[完整提示词](../design/fontaine/heroes/美术提示词.md#潮水啊我已归来)

## 6-1 纳塔

内置 imagegen 使用用户提供的纳塔九张立绘作为身份和服装参考，沿用珊瑚宫心海待机的 Q 版比例。分三次生成透明动作表，每次按下列顺序取三行。每行从左到右，玛薇卡一行保留额外的独立站姿。其余行各三帧，均朝右。按图格裁切、统一脚底锚点，登记到角色动作清单，卡片使用 natlan/heroes.png，战场使用 combat/ 下同 ID 的 WebP。

Make a SQUARE transparent RGBA sprite atlas. Exactly 9 isolated full-body chibi sprites on a strict regular THREE ROW by THREE COLUMN grid, no lines, NO text, no floor, no shadows, no backdrop, no extra objects. Equal squares with ample clear gutters. Each row is ONE character in three distinct poses. Images 1,2,3 are the user supplied identities in ROW order, preserve hair, outfit colors and key props, omit all splash backgrounds. Image 4 is only our game's STYLE reference: match its polished anime 2-head-tall chibi proportions, large faces, tiny bodies, gem eyes, crisp dark contours and detailed cel shading. All characters face towards screen RIGHT, 3/4 view; keep all feet, hair and weapons inside their own square, centered on 1/6, 1/2, 5/6 of both axes. Never touch adjacent sprites. Actions from left to right:

Kinich dark blue tousled hair green headband, black top turquoise pants. Standing ready / lifting hand with tiny black lime pixel dragon Ajaw by his shoulder / pointing right with pixel dragon open mouthed ready to breathe.

Kachina blonde ponytail animal ear gold miner helmet. Standing smiling / riding her yellow cone drill machine with arms up / crouched slamming down riding that same drill.

Mualani tan skin white braids blue streak. Standing smiling / balancing on blue cartoon shark surfboard facing RIGHT / leaning forward speeding on same grinning shark.

Xilonen blonde leopard ears and tail. Standing on roller skates / headphones hand at ear with gold DJ turntable / mixing music scratching record with other hand raised.

Mavuika long blazing red hair black biker suit sunglasses. Standing summoning golden solar ring / riding compact red motorcycle facing RIGHT / airborne diving fist down, fiery flowing hair.

Ororon navy hair black bat ear hood blue scarf. Standing ready / gathering purple ball of electricity / throwing purple orb right.

Citlali long pink hair, purple indigo shaman robes. Standing / cradling little purple star pillow plush / casting icy magic with outstretched hands and plush.

Iansan dark brown skin silver high twin tails skull headpiece orange black sportswear. Standing fists clenched / low crouch / jumping fist pump cheering.

Chasca red hair, feathered black cowboy hat. Standing / sitting on large red gold flying rifle barrel to RIGHT / bracing and firing the same large rifle right with muzzle flash.

### natlan/canyon.webp

Wide 16:9 polished painterly landscape background for an original cheerful fantasy tower defense game, anime cel shaded, warm sunset orange sunlight with saturated turquoise shadows, atmospheric perspective. High oblique nearly top-down view of a HUGE smooth flat sunlit muted pale ochre clay training pitch with sparse subtle faded organic brushwork filling center 80% width and all lower 75% height. NO objects anywhere across this empty field. At the very top (upper 20% only) a spectacular distant lush red sandstone canyon with turquoise waterfalls, baobabs, terraced grassy cliffs, little round tribal village of colorful tents, a distant volcano rising behind a sunset sky, thin streamers. Very edges framed with a few bold tribal painted turquoise and orange geometric stone totems, green palm leaves and red flowers. Strong sense of depth, clean, beautifully detailed borders, middle stays completely open, calm, low contrast for game board overlay. No people, no characters, no text, no UI, no grid, no labels, no lines.

### 玛薇卡

参考用户提供的《转圈.mov》《恭听太阳的轰鸣.mov》。保留压车追击、金红色轮迹、太阳纹、跃起与落地冲击。固定棋盘俯视，空中蓄势阶段通过地面标记、阴影和角色周围的日轮表现高度。使用 natlanfx.js 绘制，不嵌入录像。

### 玛薇卡骑车持剑修订

内置 imagegen 根据用户的玛薇卡立绘、录像中约 0.76 至 1.36 秒的金色放射状剑格和项目 Q 版姿态，先绘制武器参考，再以原驰轮车和武器参考合成四张骑行持剑动作。只有骑车持剑版进入战斗。透明动作表按左上、右上、左下、右下依次为驰轮、冲天、烈日、坠日。动作 PNG 位于 玛薇卡/，图集为 combat/mavuika.webp。最后一帧的锚点是剑尖。

武器参考提示词

Make ONE square 2 by 2 transparent PNG sprite sheet. Use the supplied red-haired Mavuika reference and chibi game sprites. Four DISTINCT new action poses of the SAME heroine performing a GREAT SWORD finishing move, each in its own quadrant. Preserve the chibi big head, long wild flowing red to golden flame hair, orange eyes, black biker suit, gloves and gold details, sharp cel shading and crisp dark outline, no glasses. All 4 full body, face screen RIGHT, 3/4 side view. Each holds ONE clearly visible huge broad blazing claymore sword in BOTH hands: black blade with bright glowing gold edges and a red center stripe, eight-pointed spiky gold solar crossguard. Make the SWORD nearly her entire body length, easy to see. NO punching, NO bike. Top left: crouched backstep, knees bent, holding greatsword low in front of her toward right. Top right: launching diagonally upward to the RIGHT, legs trailing behind and greatsword raised diagonally to upper right. Bottom left: hovering at apex with knees bent hair bright golden and flowing behind, raising greatsword overhead ready to plunge. Bottom right: descending in a powerful downwards plunge, both hands gripping greatsword, long broad blade pointing straight DOWN to ground below feet, hair flying up. Four isolated cutouts, centered at 25% and 75% of width and height, wide transparent gutters separating each quadrant. Keep entire hair and weapon INSIDE each cell, leave clear margins, no cropping. No text, no grid, no background, no shadows, no effects outside silhouettes.

骑车持剑提示词

Create one SQUARE 2x2 RGBA transparent GAME SPRITE SHEET. Exactly FOUR SEPARATE cutouts of the SAME chibi red-haired motorcycle rider, each on her own red motorcycle and brandishing a HUGE golden-edged BLACK AND RED BROADSWORD in one hand. Image 1 is the exact motorcycle, character and chibi style to preserve. Image 2 supplies the weapon ONLY and actions, do not draw any dismounted characters. MOST IMPORTANT: IN EVERY QUADRANT INCLUDE BOTH THE COMPLETE RED MOTORCYCLE AND THE SWORD HELD BY THE RIDER. Rider in black biker suit, long red flame hair, bright orange eyes, compact red sportbike two fiery wheels. All face RIGHT. Oversized sword with spiky solar crossguard and bright gold edge. Bold readable silhouette, crisp dark outline, detailed cel shading. TOP LEFT: rider sitting on level bike facing RIGHT holding the sword diagonally forward, ready. TOP RIGHT: blazing rider still astride bike doing a wheelie, front wheel up launching upward to RIGHT and rider holding sword upward. BOTTOM LEFT: midair on airborne motorcycle with shining gold hair raising sword overhead ready to strike, both wheels visible. BOTTOM RIGHT: still seated on red motorcycle diving down toward RIGHT, sword plunging DOWN in front of bike, tip below front wheel, hair flowing upward. Use 4 equal cells with generous empty margins, isolate each centered at 25% and 75% across and down. No text or lines. No grid, no cropping, no shadows, no ground, no large vfx, no particles. Transparent alpha background.

### 玛薇卡驰轮拖剑修订

用户指出驰轮帧应是拖着剑而不是举起剑。以仓库内已有驰轮帧为底图做编辑，只改持剑姿态：剑臂后伸下压，宽刃斜指地面后方，剑尖与车轮落在同一地线，在车后刮出扇形金橙火星；剑身沿用坠日帧的黑刃红纹金边与八角金护手。保留红色摩托、朝右构图、Q 版比例、深色轮廓与透明背景，无地面与投影。生成后按背景抠图流程补透明通道，等比缩放到 768×512，按车身与地线对齐原帧（整体右移 5 像素、上移 3 像素），清单中 bounds 记为 [68,129,496,341]，出手点记为剑尖 [142,458]。

拖剑修订提示词

Picture 1 is the base art to edit. Picture 2 shows the same greatsword she carries.

Change only how she holds the sword in Picture 1: instead of raising the greatsword forward and up, she now DRAGS it along the ground. Her sword arm reaches back and down behind her, the broad blade angled down toward the ground behind the motorcycle, the tip scraping the ground on the same ground line as the wheels, at the lower-left of the frame, throwing a small fan of orange-gold sparks and embers off the tip. Build the sword with exactly the weapon design from Picture 2: broad black blade with a red center stripe, bright glowing gold edges, spiky eight-pointed gold solar crossguard.

Keep the rest of Picture 1 unchanged: the same red motorcycle facing right with its two fiery wheels, the same rider and outfit, the same camera angle, the same scale, and the same placement of rider and bike inside the frame, the same polished chibi anime proportions, crisp dark contour lines, layered cel shading and a fully transparent background with no floor and no cast shadow. The sword may extend into the empty lower-left area of the frame; rider, bike, sword, hair and sparks all stay inside the frame.

### 纳塔怪物 · 6-1 至 6-9

沿用本地 Starwatch/assets/natlan/enemies.webp，现行路径为 `assets/runtime/natlan/enemies.webp`，SHA-256 为 `d16671757b9c31e2d74aa71fe49646e78e0e5d011bbd3e39cc66c56882cf9296`。以下为原制作记录。


按用户提供的 17 张「纳塔/怪物」同名立绘，用内置 imagegen 分六批转为透明双列 Q 版动作图。每行同一对象，左列向左行进，右列向左突击、挥武器或展翼。保留大灵的浮空冠饰、翼刃与各自的元素色，勇士的头饰和特色武器，龙的角、翼、背甲和尾部轮廓。统一深色外轮廓、分层明暗、完整武器，不带星空、地面、倒影、文字或格线。

按独立轮廓裁切并缩放到 296×244 以内，打包为 `runtime/natlan/enemies.webp`，1800×1488，每格 300×248。从左到右、从上到下，每两个格一组，依次为焚燃、溯流、窟岩、雳震、凛冽、摔跤客、荡风斥候、削羽人、控念师、碎晶打者、穿浪之梭、突角龙、绒翼龙、鳍游龙、匿叶龙、暝视龙、嵴锋龙。末两格留空。卡片、情报和图鉴共用第一帧。攻击范围、元素免疫、冲刺路线和蓄力读秒由战场绘制。

### 钟离天星 2D 陨石贴图

`assets/runtime/effects/zhongli-meteor.png`（512×512 透明 PNG）。参考用户提供的鲁班锁造型「天星」实物图，去除金属挂链、文字徽章、倒影与背景后，由内置 imagegen 转为纯 2D 赛璐璐游戏道具原画，再经边缘泛洪绿幕抠图与去色溢处理居中打包。忠实保留三轴正交穿插的黑曜石厚方梁、L/Z 形阶梯状白金缝光、矩形琥珀金晶窗及璃月几何回纹刻槽；由 `scene.js` 预加载，`effects.js` 的 `ZhongliMeteor` 模块以纯 2D 缩放与轻倾角绘制出场旋涡、坠落尾焰与撞击裂解。

### 丝柯克 · 6-9

内置 imagegen 以用户提供的「丝柯克_立绘.png」为造型参考，参考茜特菈莉待机的 Q 版比例。透明 2×2 图按左上、右上、左下、右下依次为右向待机、前冲霜斩、闭眼汲取、腾空举剑寂灭。保留银白长发、晶蝶发饰、玫红眼、蓝白衣裙及靛蓝晶剑。按独立轮廓切片，统一至 768×512，脚底锚点 [384,467]。卡片与图鉴用 assets/runtime/natlan/skirk.png，战斗用 assets/combat/skirk.webp。参考用户提供的「群星寂灭.mov」中彗星、交错斩线和裂面崩解的动作，在棋盘上以程序绘制星轨、五道裂痕和飞散晶片。


### 纳塔深渊魔物
`assets/runtime/natlan/abyss.png` 按用户提供的《深邃摹结株》《深邃拟覆叶》立绘，用 imagegen 生成透明双行战斗图。上排保留四枚蓝眼与尖叶，下排保留羽翼和青色球芯。左列悬浮行进，右列向左突刺，切片与锚点见 rules.js。

<a id="trio"></a>
### 枫火霜宴 · 测试关
参考用户提供的三张「角色名_立绘.png」，统一朝右、约两头身、深色勾线与赛璐璐分色。爱可菲沿用首版九宫格中排的待机、起手和普攻，保留蓝带厨帽与冰刃。新版透明六宫格上排为班尼特叉腰、俯身蓄势、笑着竖拇指，下排为枫原万叶压身拔刀、腾空举剑和跪地下落斩。按脚底对齐到 (384,467)，原画保存于 assets/source/poses/角色名/。点赞徽记、风眼、染色枫叶和剑落冲击由战斗事件绘制。
