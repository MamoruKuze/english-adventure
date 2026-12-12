# 英语冒险岛通用课程模板规范

- **模板版本：CT-1.6.2**
- **更新日期：2026-12-12（Asia/Shanghai）**
- **实现基线：V1.19内容修复；视觉仍为V1.18，含课程首页隐藏“小猫的小屋”。**
- **适用范围：P35及后续新增课程。**
- **状态：文档已汇总；存在待确认的实现差异，见第0.2节，不代表全部最新要求已通过业务验收。**

本文件是项目中**唯一的课程模板规范依据**。`AGENTS.md`负责强制引用；`courses/TEMPLATE.md`只保留迁移索引；`courses/COURSE_TEMPLATE.html`是可执行入口，不是第二份规范。历史设计稿、旧版页面及各版本测试记录是证据，不得用于恢复已废弃方案。

最新用户明确确认的要求优先于本文件。后续已确认的公共设计、交互、数据或发布流程调整，必须同步更新本文件、变更记录和相应验收项。遇到本文件与代码不一致，必须报告；**不得据此自动改业务、重置数据或擅自发布**。

## 0. 核对口径、证据与待确认差异

### 0.1 文档中的两种记录

- **目标规则**：本次用户指令及此前最终确认的行为；新增课程必须以此验收。
- **实现事实**：从当前文件、CSS层叠后的实际计算值或本地浏览器观察得到。若未达到目标，明确列入下表，不能把现状当成目标已完成。
- 数值按`base.css → theme.css → phrase.css → tool.css`的实际加载顺序及选择器优先级核对，**不能只抄CSS中较早出现的黄底按钮或其他已被覆盖的值**。
- CT-1.0.0整理时仅改文档；CT-1.1.0按用户明确给出的10句标准完成P35内容修复，增加必要的进度/草稿迁移和空时间支持。视觉、识别规则、阈值与奖励常量未改，不发布。

### 0.2 代码与目标的差异（本次均未修复）

| 编号 | 最新要求/口径 | 当前实现与证据 | 后续需确认的动作 |
|---|---|---|---|
| D01 | 题目按原顺序推进，不因历史记录跳过 | `openStage(s)`默认定位首个未完成题；`下一题`则始终`idx+1`，不会跳过已完成的下一题。隔离浏览器中已完成第1、2、4题时，模块入口到第3题，下一题到第4题 | “不跳题”是否也要求模块入口固定第1题？确认后才能改变续学入口；下一题排序本身已符合 |
| D02 | 正式页面不显示独立评分数字 | `render()`仍渲染`${result}%`；浏览器实测可见`100% ⭐⭐⭐`，没有“文本匹配评分”标题 | 确认后只调整反馈展示；保留内部80%判定，不把金币或完成数量误当评分一起删除 |
| D03 | red toy专项容错不得导致漏toy或错误颜色也通过 | 转换本身只修复`redtoy/retoy/re toy`；但最终通关仍只检查整体分数。实测长句`I have a red toy boat.`的错色`I have a blue toy boat.`和漏词`I have a red boat.`均为83，可通过；短语`a red toy boat`对应两种错误均75 | 需确认是否增加red/toy关键内容门禁，以及与80%整体门槛的优先级。不得擅自扩大或收紧成熟识别规则 |
| D04 | 奖励配置与公共逻辑分离 | 课程内容已在JSON中，但`rewards=[15,20,8]`及家具价格仍在公共`course.js`常量里；`course.json`不读取`rewards`字段 | 需另行确认字段化改造；不能在示例中添加一个实际不生效的奖励字段并声称已支持 |
| D05 | 不使用浏览器TTS作为备用 | 正式短语按钮与词块只调用Jenny MP3，无失败回退；但公共`speak()`非短语分支仍留有`SpeechSynthesisUtterance`代码，当前视频模块没有调用它的示范音按钮 | 若要求公共源码也完全移除该遗留分支，应单独确认清理；不得将它接入任何新课程 |

额外口径说明：

1. **“黄色星星我来读”当前是蓝色按钮底＋黄色星星＋红色麦克风**，与最后三张设计稿一致；不是整颗按钮黄底。第1节按实际蓝底数值记录。若意指改回整底黄色，需用户明确确认，不由文档整理者代选。
2. 全文普通句通过后显示1000ms反馈，再自动推进。直接题号选择仍可进入其他句子，作为保留的练习入口。
3. 历史`done`会继续满足全文下一题门禁，即使本次尚未重读；失败重读也不会删除既有完成记录。若要求每轮都重新验证后推进，需明确确认，不能清空历史记录来绕过决策。
4. P35公共视频已于2026-12-12导入用户校准数据，9段为`calibrated`，第1句保留`pending`及12.00–16.00秒原值。10段具体范围以`courses/P35/video-config.json`为准，不得复制到其他课文。

**发布门禁**：现有基线回归通过≠D01–D05已满足。涉及这些差异的新课程或公共业务修改，必须先获得相应确认，再实现、测试；本规范不会自动授权修复或发布。

## 1. 全局视觉规范：最终有效数值

### 1.1 公共素材与样式来源

| 用途 | 实际路径/实现 |
|---|---|
| 基础兼容样式 | `assets/course-ui/base.css` |
| 当前主题及响应式参数 | `assets/course-ui/theme.css` |
| 短语专项布局 | `assets/phrase-trainer/phrase.css` |
| 课程校准浮层样式 | `assets/video-calibration/tool.css` |
| 公共按钮、SVG图标、星星反馈、分段进度 | `assets/course-ui/components.js` |
| 无字教室背景 | `assets/images/phrase-classroom-v2.webp`，1600×900，16:9 |
| 本地圆润英文字体 | `assets/fonts/nunito-variable.ttf`；许可`assets/fonts/Nunito-OFL.txt` |
| P35原始教学视频 | `assets/videos/p35-original.mp4`，原样提取、未转码 |

教室图保留桌面、书本、绿植、黑板、黄色圆角卡片和内侧黄色虚线；图内没有固定英文、喇叭或人物。英文和喇叭由HTML/SVG叠加。**所有短语及新课程共用一张背景，不按短语生成新图。**教师画面只能来自相应原视频，不能把设计稿中的示例教师照片当视频资源。

### 1.2 全局颜色、字体与背景

| 项目 | 精确值 |
|---|---|
| CSS变量 | `--cream:#fff8e9; --ink:#254b72; --blue:#438ee8; --blue-dark:#2c6dbd; --yellow:#ffdb56; --green:#63bc75; --line:#f0dfbb` |
| 页面背景 | `radial-gradient(ellipse at 15% 0,#fffdf5 0,transparent 55%),#fff8e9`；不重复 |
| 全文背景 | `linear-gradient(#a9ddff 0,#ccefff 92px,#fff6e5 92px,#fff8eb 100%)`；不重复 |
| 页面最小高度 | `100vh`，支持时由后写的`100svh`覆盖；html最小高度`100%` |
| 英文字体栈 | `AdventureRound,'Arial Rounded MT Bold','Trebuchet MS',system-ui,sans-serif` |
| 本地字体定义 | `font-weight:200 1000; font-style:normal; font-display:swap`，TTF |
| body默认 | `margin:0; font-weight:700; color:#254b72`；当前基线默认字号16px |
| 中文释义字体 | `system-ui,sans-serif` |
| 通用段落行高 | `1.5` |
| 正确/错误文字 | `.readok:#2c9c3f`、`.readbad:#df4642`，直接作用于原句词节点 |
| 交互焦点 | `outline:3px solid #62a9f4; outline-offset:3px` |
| 普通按钮禁用 | `opacity:.48`；朗读按钮单独为`.52`、`saturate(.7)` |

颜色变量不等于每个组件的最终用色；下表组件专用值优先。禁止恢复`base.css`中已被最终主题覆盖的旧按钮图片或黄底声明。

### 1.3 屏幕断点与主布局

基础断点：**宽度≥700px**为平板；**高度≤700px且宽度≤699px**为短屏。其余为默认手机布局。数值单位未注明时为px，四边顺序均为上右下左。

| 项目 | 默认 | 短屏 | 平板 |
|---|---|---|---|
| 学习main最大宽 | 760 | 760 | 820 |
| main内边距 | `10 12 14` | `6 10 10` | `18 28` |
| 学习卡片padding | 12 | 8；短语为6 | 18 |
| 卡片margin | `8 0` | `6 0` | `8 0` |
| 卡片圆角 | 23 | 23 | 23 |
| 卡片背景/边框 | `#fffefb`、`2px solid #fff` | 相同 | 相同 |
| 卡片阴影 | `0 4px 0 #f0dfbd,0 5px 14px #ead7ae33` | 相同 | 相同 |
| 普通英文原句 | `clamp(26px,6.8vw,44px)` | 25 | 默认公式 |
| 全文当前英文 | `clamp(27px,7vw,44px)` | 24 | 默认公式 |
| 原句字重/行高 | `1000 / 1.22` | 相同 | 相同 |
| 普通释义 | `16px / 1.35; #70837f; margin:0 0 10px` | 14px、底距7px | 默认值 |
| 全文视频/进度布局 | 手机和平板为单列、gap8，进度置视频下方 | 相同 | 非触控桌面≥700px为`1.15fr .85fr`，gap18 |

优先将标题、媒体、释义、答案/词块、朗读、上下题、题号保留在一屏；不能为一屏而隐藏必要操作或缩成不可读文字。现有实测：375×667、390×740、800×1280可一屏；320×568短语完成态约573px、全文约574px，最多约6px纵向滚动。此处是已知基线边界，不宣称所有设备都零滚动。不得出现横向滚动或重叠。

### 1.4 标题、分段进度及导航

| 组件 | 最终值 |
|---|---|
| 默认标题 | 字号`clamp(17px,4.6vw,26px)`、字重1000、行高1.1；padding`9 3 7`；圆角30；2px白边；渐变`#fff 25%,#eefaff 70%,#c7eaff`；阴影`0 3px #d5e9ed`；字色`#183b69` |
| 短屏/平板标题 | 短屏16px、padding`7 2`；平板31px |
| 标题分数字号 | 父字号`.85em`，不折行 |
| 句子标题 | 渐变`#fffef7→#fff2d0`、边框`#ffe3a3`、字色`#845025`、阴影`0 3px #f1ddb4` |
| 全文标题 | 渐变`#ffe39d→#ffca6b`、边框`#fff1ca`、字色`#7d3d1e`、阴影`0 3px #e6b96a` |
| 标题行gap/底距 | 默认10/9；短屏6/7 |
| 地图按钮 | 默认43×43、padding8、圆角17、3px白边、渐变`#fff→#e4f3ff`；短屏36×36/padding6/圆角14；平板54×54 |
| 地图图标 | SVG viewBox32×32，填色/描边`#3d91ec`；默认显示28×28 |
| 奖励角标 | 3px白边、圆角25、渐变`#fffdf1→#fff1c4`、阴影`0 3px #eddbb0`；默认19px/padding`7 10`；短屏16px/`5 7`；平板24px/`8 18` |
| 奖励角标字色 | 实际层叠为`#e2a121`（`b:last-child`规则），不能误抄较低优先级的`#6c5a32` |
| 分段进度 | 一题一段；默认高12/gap5/2px边`#fff8ed`/圆角12；短屏高10/gap4/1px边；平板高17 |
| 进度颜色 | 未完成`#efdfc6`；当前未完成渐变`#ffe47d→#ffc21e`、边`#ffedb1`；已完成渐变`#a5eb68→#5bc832`、边`#c3ee99`、白色✓ |
| 上/下一题 | ≤699px：min-width112px/min-height44px/17px/字重700/左右padding16px；行高1.25/圆角22/2px白边/阴影`0 3px #bad3ed`；≥700px最小132×50px，18px/字重700/`10 22`，保持左右分布 |
| 上/下一题底色 | 上一题`#f8fcff→#d9ebff`，下一题`#f6fbff→#d9ebff`；下一题字色`#357dbd` |
| 题号容器 | gap5、padding6、2px白边、圆角16、背景`#fffaf0`、阴影`0 3px #efdfc6`；短屏gap4/padding4 |
| 题号按钮 | 默认15px、padding`6 0`、圆角11、2px边；短屏13px/`4 0`；平板非短语20px/`8 0`；短语专项规则仍覆盖为15px/`6 0` |
| 题号状态 | 未完成渐变`#fff→#f6f7f8`/边`#e1e5e6`/字`#7c858b`；当前`#68aaf2→#418cde`/边`#5e9fdf`/白字；已完成`#e4f3d9`/边`#bfdcae`/字`#4c8350` |

分段进度与题号数量从实际题目数组生成；不把设计图中的8题/6句写死。顶部星星数量是已完成项目数，不是额外重复发奖的独立计数器。

### 1.5 统一「我来读」按钮、图标及反馈

| 项目 | 最终值 |
|---|---|
| 按钮默认尺寸 | `width:min(100%,315px); max-width:340px; height:76px` |
| 短屏 | `max-width:265px; height:58px; font-size:24px` |
| 平板 | `width:360px; max-width:400px; height:90px; font-size:34px` |
| 默认文字 | 29px、行高1、白色、字间距1px；全设备字重900、text-shadow:none、-webkit-text-stroke:0、-webkit-text-fill-color:#fff，沿用圆润字体 |
| 实际padding | **三档均为`9px 12px`**，来自base.css更高优先级的`body.play .readbar button`；不能误抄theme.css中的未胜出值 |
| 背景/边框 | `linear-gradient(165deg,#4de5fb 0%,#16b9f4 44%,#1294ed 70%,#0878e5 100%)`、3px白边、圆角46 |
| 阴影 | `0 5px 0 #56aee4,0 8px 14px #6aa9d744,inset 0 3px #acf6ff,inset 0 -5px #167ae5` |
| 内侧虚线 | inset6、2px dashed `#bceeff`、圆角继承、opacity`.85`，不可拦截点击 |
| 高光 | 54×14、left22/top9、背景`#b9f7ff70`、圆角100%、旋转-13° |
| 录制中 | 背景`linear-gradient(165deg,#65edfa,#11a6ef 60%,#177ddc)`；3px轮廓`#7bce8b`、offset3；同一按钮文案“读完了” |
| 黄星位置/尺寸 | 默认59×59、right4/top-15、旋转12°；短屏48×48、right6/top-13；平板70×70、right8/top-17 |
| 黄星SVG | viewBox100×100；填色`#ffdf56`、描边`#efa92b`宽5；高光`#fff6ab`宽5；眼/嘴`#875322`，眼半径3.5、嘴描边3；脸颊`#f4ac72`半径6×3 |
| 红麦克风 | 默认42×52；短屏34×42；平板50×60；SVG viewBox44×52，旋转13°；红色渐变`#ff9ba2→#fb5a70(45%)→#e73258`，白色描边3/4 |
| 停止图标 | 所有设备录制中不生成图标，仅居中“读完了”；录制事件不变 |
| 禁用态 | opacity`.52`、`saturate(.7)`；拼图未完成前保留按钮位置但禁止开始识别 |
| 星星粒子 | 5颗；字号27；字色`#ffc72c`；阴影`0 2px #e4a51b,0 0 5px white`；`.66s ease-out`；延迟0/22/44/66/88ms；800ms移除 |
| 粒子轨迹 | n=-2…2，x=n×30px，y=-50−abs(n)×10px，旋转n×25°；fixed/z-index500/pointer-events:none |
| 词块飞入/错误 | 飞入transform过渡`.32s ease-out`，340ms完成；错误抖动`.4s`，20%/60%=-7px、40%/80%=+7px，450ms清红；不等待音频结束 |
| 错误词块 | 背景`#ffe0d6`、字`#c75143`、边`#e99380` |
| 减少动态效果 | `prefers-reduced-motion:reduce`下粒子动画`.01s`、按钮transition:none |

“黄色星星”指当前图标，不应忽略蓝底这一最终有效样式；颜色歧义处理见0.2节。

### 1.6 短语卡片、视频框及全文侧栏

| 项目 | 最终值 |
|---|---|
| 短语背景卡 | 宽100%、aspect-ratio16/9、padding0、背景尺寸100% 100%、圆角18、底距8；短屏圆角14/底距5 |
| 动态英文 | absolute、left14%、top35%、width72%；色`#082667`；字重1000；`clamp(29px,8.5vw,58px)`；行高1.15；字距-.7px；不换行；短屏`clamp(25px,8vw,44px)` |
| 长度适配 | `PhraseAudio.fitCard()`先恢复CSS字号，再逐1px减小直到不溢出，最低20px；字体加载完成和resize后再适配 |
| 圆喇叭 | left50%/top61%、translateX(-50%)、宽13%、1:1、圆角50%、2px边`#ffdc59`；渐变`#ffe96a→#ffbd11`；内阴影`0 2px #fff2ab`、外阴影`0 2px #ed9f05` |
| 喇叭SVG | viewBox32×32、显示宽高56%、白色、声波描边3；真实button而非背景里的图形 |
| 短语释义 | 位于图片外；默认16px/色`#7c8b80`/margin`2 0 10`；短屏14px/底距6 |
| 候选词 | 默认`clamp(21px,5.5vw,32px)`、字重900、padding`8 13`、2px边`#efcd73`、圆角13、渐变`#fff6d2→#ffe5a0`、字`#315275`、阴影`0 3px #d6ae50`；短屏21px/`6 9` |
| 答案区 | 默认min-height56/padding7/2px dashed `#8bbfe5`/圆角18/底`#fffefb`；短屏min-height45/padding5 |
| 已填词 | 渐变`#e8ffdf→#d4f3cd`、2px边`#a9d9a3`、字`#28753c`、阴影`0 2px #b0d49b` |
| 空槽 | 默认高36、min-width30、底`#f7f0df`、底边3px `#e6d9b8`、圆角9；短屏高29；宽度为max(28,词长×10)px |
| 拼对提示 | 色`#5d9a30`、字重900、默认14px/行高1.3、margin`6 0 0`；短屏12px |
| 视频框 | 原片16:9/width100%/object-fit:contain；背景`#80b79b`；默认4px白边/圆角23/max-height34svh/阴影`0 4px #e6d9bf`；短屏3px边/圆角18/max-height28svh |
| 视频中央播放按钮 | 58×58、圆角50%、居中translate(-50%,-50%)；底`#ffdc57`、白色27px三角、3px边`#fff3ad`、阴影`0 4px #e6ac33`；正式视频无原生controls，仅画面/圆按钮/重播入口；校准原片有controls |
| 全文视频例外 | radius18、margin-top0、max-height:none；手机及平板：display:block/width100%/height:auto/aspect-ratio:auto/object-fit:contain，与句子卡片外缘等宽对齐；桌面保持并列 |
| 重新播放 | 默认14px、padding`3 8`、字`#4b90d7`、透明背景、无边/阴影；全文12px/行高1.15/padding`6 2` |
| 全文侧栏 | 背景`#fffefb`、3px白边、圆角20、padding8、阴影`0 4px #efdfc2`；短屏padding6/圆角15；平板padding14 |
| 侧栏标题 | `clamp(12px,3.1vw,18px)`、色`#2f5c86`、margin`2 0 7`；短屏11px/底距5；平板19px |
| 侧栏句目 | 默认字号`clamp(10px,2.7vw,17px)`、字重900/行高1.2、padding`4 3`、min-height25/圆角8、gap3；短屏10px/`3 2`/min-height21/gap2；平板16px/padding6/min-height33/gap5 |
| 侧栏状态 | 当前底/边`#d5edff`、字`#266faa`；已完成底`#f0f8e9`、字`#5d9151`；行号默认15×15、平板22×22、圆形 |

### 1.7 首页、金币、反馈卡与校准浮层

- 首页main：最大600px、padding`36px 22px`。h1字号`clamp(29px,7vw,43px)`、色`#337ac3`、margin`12px 0`。课程入口背景`linear-gradient(#fffef8,#fff6d9)`，3px边`#f3d792`、圆角30、padding28、阴影`0 7px #e5cc92`、顶距28；入口标题29px/margin`16 0`。开始按钮18px/字重1000/padding`12 22`/顶距12/圆角18/渐变`#6aacfa→#448ee5`/2px边`#3983d1`/顶边`#a5d2ff`/阴影`0 4px #2c6cb6`。
- 课程地图：h1字号29px；普通关卡卡片2px边`#d2e6f9`、圆角24、渐变`#fff→#f3f9ff`、阴影`0 5px #c7dcef`；第二关边`#efdc9e`/阴影`#e9d39b`/渐变`#fffdf4→#fff4cb`；第三关边`#c9e5c7`/阴影`#bfdcbe`/渐变`#fff→#edf9eb`。关卡按钮全宽、margin`12px 0`、内部gap15、padding`13px 17px`；emoji字号40、padding12、2px边`#ffe1a2`、圆角19、底`#fff1c4`。标题h2基础24px、margin`8px 0`。地图总进度条高14、2px边`#d9e7d6`、圆角20、轨道`#e8eddf`，WebKit填充`#9cda8e→#63b971`。
- 页脚：12px/行高1.5、字`#87908f`、顶距20px；学习态隐藏，课程地图保留既有提示。
- 金币pill：底`#fff0ba`、2px边`#ffe08b`、阴影`0 2px #edcc7e`、字`#97631e`。课程首页小屋`#pet`保留DOM但有`hidden`，学习态再由CSS强制隐藏；不能因隐藏而删除宠物/家具存储。
- 反馈卡：默认渐变`#fff9df→#fff1b8`、2px边`#f4d97f`、圆角18；失败底`#fff0e8`/边`#f5d0b8`。默认padding`7 12`、margin`6 0 2`，标题20px/行高1.2、正文12px/行高1.4。短屏flex并排、gap8、padding`4 7`、标题16px、正文11px/行高1.25。**当前卡内百分比是D02，不能当成目标展示规范。**
- 校准遮罩：fixed/inset0/z-index1000、底`#25364a99`、padding12；宽≤420px时padding6。面板宽`min(100%,680px)`、最大高`100dvh-24px`（100vh回退）、overflow:auto、底`#fffdf5`、字`#25364a`、2px边`#e9dfcd`、圆角22、padding18、阴影`0 8px 30px #0003`、字体16px system-ui。
- 校准标题23px、英文22px/800/行高1.3；按钮14px/padding`9 11`/圆角12；输入9px内距、1px边`#c4d4ed`/圆角9；视频最大30vh/圆角12。两列字段gap16。宽≤420px改一列/gap12、面板padding12、视频最大24vh。已保存底`#dff2e1`/字`#267346`，待校准`#e8ebee`/`#526070`，当前`#ffdc62`/`#795000`/2px边`#dba92b`。

### 1.8 实际计算值示例（同一短语a blue toy car）

| 屏幕 | main padding | 朗读按钮宽×高/字 | 教室图宽×高 | 短语实际字号 |
|---|---|---|---|---|
| 390×740 | 10px 12px 14px | 315px×76px / 29px | 338px×190.125px | 33.15px |
| 375×667 | 6px 10px 10px | 265px×58px / 24px | 339px×190.688px | 30px |
| 800×1280 | 18px 28px | 360px×90px / 34px | 704px×396px | 58px |

以上是Chrome计算值，不是固定像素截图定位；实际尺寸继续由公式、容器宽度与fitCard共同决定。其他未列出的样式属性必须直接复用现有公共组件，不能自行猜数值或复制设计图位图替代交互。

## 2. 固定课程结构

| stage | 对外名称 | 运行时名称/数据 | 模块ID |
|---|---|---|---|
| 0 | 短语拼图＋朗读 | 短语拼图 / phrases | 不参与视频校准 |
| 1 | 句子冒险 | sentences | sentence-adventure |
| 2 | 全文朗读 | 全文闯关 / 同一sentences | full-text |

不得恢复独立逐词学习关卡、独立朗读考核、全文录完统一提交界面。`submitLines/lineTexts`等遗留函数没有当前UI入口，不得用它们作为新课程方案。`audio-test/`与`courses/P35/v12.html`不是标准课程模板。

总题数=`phrases.length + sentences.length × 2`；P35=14+10+10=34，所有进度、分段和完成条件从数据长度计算，不写死设计图中的8/6。

## 3. 短语拼图＋朗读

1. 读课程原始顺序的短语和中文；使用第1节统一静态背景，禁止教师视频或猫咪动画。
2. 完整英文始终由HTML显示，中文放图下方。进入题目音频就绪即播放完整短语；圆喇叭可不限次数立即重播。
3. 词块来自当前短语按空格拆分，候选顺序打乱；答案顺序必须等于原短语。不是增加独立逐词关卡。
4. 正确词立即调用对应Jenny单词MP3并飞入对应槽；显示星星粒子。错误词仅抖动/变红，不填入、不播放错误词、不扣奖励，可重新选择。
5. 已填词保持独立button，可无限点读；不改变picked状态、不重复发首奖。
6. 播放新短语或单词前，暂停上段、将进度归0、取消旧自动播放任务。快速切题不能延迟响起上一题。
7. 完整拼图正确后才启用“我来读”。识别前停止全部MP3、视频和未执行任务。
8. 正常下一题严格为`idx+1`，包含历史已完成的下一题，不基于done跳跃；进入模块的首题/续学问题见D01。
9. 词块拼对的星星是动画反馈；首次金币奖励仍以朗读达到80%为条件，不能在选词或重复点读时发金币。
10. 完成后隐藏已用完的候选区空白，保留答案槽、完成反馈、朗读和导航；不得隐藏必要操作来强凑一屏。

### 3.1 课程内容完整性强制检查（CT-1.1.0新增）

1. 新增课程必须完整核对教师原始视频的**全部字幕及朗读内容**，不能仅从截图、示例句或旧页面猜测课文。
2. 提取全部例句，严格保留原片课文顺序，逐项核对数量、缩写、标点和最后一句，不得把中间遗漏句简单追加到末尾。
3. **先生成完整课程文本供用户确认，再制作课程页面和视频片段配置。** 本次用户已明确给出P35的10句标准，视为内容确认，不重复要求确认同一文本。
4. 句子冒险、全文朗读和校准共用course.json的sentences及sentenceIds；视频配置的text是导出/校验快照，校准面板按稳定ID读取主课文，不独立维护第三份课文。
5. 不确定的文字、翻译或时间必须标为待确认/待校准，不自行推断。pending时间可成对null，此时学习播放器停止并提示待校准，校准工具可以打开原片设置范围。

## 4. 句子冒险

- 使用教师原始视频与当前句子的公共片段。等待metadata与seeked完成再播放，不从0秒误播；单次定位就绪立即自动开始，到end暂停。
- 片段停止统一复用CourseVideo.watchEnd：requestAnimationFrame逐帧检查＋20ms定时检查＋timeupdate兜底，依据video.currentTime（不按网络加载耗时计时）；结束阈值为end−min(0.04秒,片段时长/2)。40ms为初始提前停止补偿，不修改公共校准起止数据。暂停/切题/重播/开始识别时清理旧监视器；句子冒险、全文朗读与校准试听共用同一机制。真机重负载下不能保证零误差，不因单个设备慢而直接统一缩短校准范围。
- “点击重新播放”立即重新定位本题起点播放；不排队、不叠放旧任务。自动播放被限制时保留手动播放，不暴露技术报错。
- 英文原句每个单词可点击/Enter/空格无限次独立点读，使用公共Jenny MP3（-15%，冠词a用weak-article），不播放整句；用单Audio互斥播放，禁止浏览器TTS回退。沿用readtoken节点及红绿反馈，不改变课程状态。识别/等待/校准期间不点读。
- 句子readtoken使用user-select:none/-webkit-user-select:none/-webkit-touch-callout:none/touch-action:manipulation，仅拦截该模块词节点contextmenu/selectstart/dragstart；不修改其他页面选择行为或视频播放逻辑。
- 显示大号加粗英文和中文。识别按钮先停止视频、MP3、校准试听及定时器，再启动识别。
- 在原文词节点上直接红绿反馈，不另显示识别文本，不新增重试按钮。
- 保留上一题、下一题及全部题号。当前句子冒险的普通下一题允许先浏览后练习，末题完成按钮要求全关done；不得把全文门禁未经确认扩展到句子关。
- 句子必须从原始材料逐句核对；漏句属于内容缺陷，不能以设计稿题数裁剪。
- P35第10句已存在：**I put my toys away. / 我把玩具收起来。** 视频ID=`p35-original-v1`，句子ID=`p35-sentence-007`，片段ID=`p35-clip-007-take-1`，当前公共区间48.40–51.80秒。

### 4.1 已确认的视频片段结束规范

- 问题记录：P35第3、4、9句曾在正式访问时带出下一句开头的“I”。校准试听逐帧检查、正式学习仅依赖timeupdate，造成两种模式停止行为不一致；历史观测正式播放约晚停0.25秒。不得直接归因为上传视频整体时间轴平移。
- 后续课程必须复用公共`CourseVideo.watchEnd`，句子冒险、全文朗读与校准试听共用结束监视器，禁止退回仅依赖timeupdate或另写独立暂停逻辑。
- 固定实现基线：requestAnimationFrame逐帧检查＋20ms定时检查＋timeupdate兜底，按媒体currentTime判断；默认提前0.04秒，补偿上限为片段时长的一半。保留真实校准start/end，不把补偿写回课程数据，不统一平移开始时间。
- 切题、重播、暂停及开始识别时必须清理旧监视器；不改变视频资源、学习进度、奖励与朗读识别。
- 内容验收须同时关注句尾完整与不带出下一句，特别留意相邻句开头紧接“I”的片段；校准试听与正式模式应一致。40ms不是所有设备零误差的保证，出现新偏差先区分真实边界错误与停止延迟，再调整。
- 线上确认：2026-12-12，用户明确反馈“线上已修复”；对应提交`0022aa720887f172010c2056f09a301e0c52ebe1`。这是用户实际体验确认，不补记为自动化真机测试通过。

## 5. 全文朗读（全文闯关）

- 使用同一原始视频、同一完整句子数组，每次只展示、播放和验证当前一句。
- 一句朗读结束立即计算结果和词级反馈，不采用全部录完后统一提交。
- 正常流程：当前句通过→保存并展示1000ms反馈→自动下一句，不自动启动麦克风。失败不自动推进，末句当次通过且全部句子已完成，立即庆祝，不叠加普通等待或奖励。切题、退出或重读取消旧任务，重复识别回调只处理一次。当前未通过且没有历史done时，下一题禁用。
- 全部句子完成后才允许完成本关。`pass()`也核对全关done，不能只靠按钮状态防止提前完成。
- 保留全文进度、上一题和题号练习入口。宽≤699px、主指针粗略或宽≤1440px且存在粗略指针时将进度置视频下方，fullList为repeat(2,minmax(0,1fr))等宽双列、gap3px，按DOM顺序从左到右、从上到下排列；原文字样式及状态不变。其余桌面保持侧栏。直接选题与正常下一题是不同入口；是否限制直接跳题或每轮重验，需另行确认，不在新增课时擅改。
- 与句子关通过同一videoId、sentenceId及实际clipId共享片段。不能复制一套独立时间轴或仅凭相同英文猜测共享关系。

- 全文成功弹窗居中，宽min(80vw,320px,94svh)，比例1:1。金色放射背景、无文字SVG奖杯、星星礼花，标题“闯关成功！”，下方分两行“太棒了！”和“你完成了全文朗读！”。右上角圆形×热区44px，点击或3000ms到时共用一次关闭和通关流程。

## 6. 标准发音与公共音频库

| 参数 | 固定值 |
|---|---|
| 服务/Voice | Edge TTS / en-US-JennyNeural |
| Rate | -15% |
| Pitch | +0Hz |
| Volume | +0% |
| 输出 | MP3；当前资产解码为24kHz、单声道、48kb/s，不在浏览器再调速 |
| 单独a | 显示文本a；生成输入uh；语境weak-article；不使用字母A名称音 |
| 完整短语中的a | 保留原文a，自然连读，不替换成uh |

- 每个完整短语、每个候选/已填可点击单词都必须能映射到MP3；候选与已填共用同一文件，不重复生成。
- 库位于`assets/audio/jenny-en-us/`，唯一映射`manifest.json`。`phrases[text]→clipId`，`words[text].default/contexts[context]→clipId`，`clips[clipId]→file/settings/spokenText/bytes/sha256`。
- 按完全相同的文本及参数复用，保留大小写、缩写和标点。文件名为英文slug加生成签名SHA-256前12位；相同词的语境发音可保留独立clipId。
- 播放器只有一个Audio元素，generation失效旧回调；每次新播放先stop。手动点击取消等待中的自动播放，无限重播不影响学习状态。
- 浏览器拒绝自动播放时安静失败，按钮仍可用；首次点击后只在浏览器允许时恢复后续自动播放，不绕过策略。
- 正式短语路径不能回退浏览器TTS；遗留源码分支见D05。`speechSynthesis.cancel()`作为清理旧声音不等于备用发音。
- 生成脚本`python scripts/generate_phrase_audio.py --course courses/<ID>/course.json`读取实际数据，兼容新HTML入口，最多2次尝试/项、超时60秒、并发3、重试间隔1秒。失败输出清单并停止，不换音色。
- 使用已有独立Python虚拟环境，缺少时才在独立环境按`scripts/requirements-audio.txt`安装`edge-tts==7.4.2`；不污染其他项目，不重复安装无关工具。
- P35当前36个唯一文件：14短语＋22单词，候选和已填反复复用。参数/解码/哈希核验不等于人工听感鉴定；a必须单独试听确认，不可把文档检查写成已听过。

## 7. 语音识别与反馈

总首页检测使用 assets/course-ui/check.js 和 check.css，仅在总首页显示。用 Jenny 示范 a red toy boat，点击我来读才启动浏览器识别。检测结果及时间保存在独立键 adventure:voice-check:v1，报告仅供弹窗查看和主动复制，不保存录音、识别文本或诊断详情，不写入学习进度及奖励。验收需覆盖通过、错色、网络、无声音、权限、接口缺失、关闭中止、复制及刷新恢复。区分模拟回调与真机识别。仅有临时识别时标明文本来源、未评分和结束方式，不以临时文本判定通过。

- 课程和总首页共同复用`assets/course-ui/speech.js`中的识别配置、候选选择、匹配和通过标准，不新建第二套识别或替换服务。
- 能力：`window.SpeechRecognition || window.webkitSpeechRecognition`，`lang='en-US'`、`continuous=false`、`interimResults=true`、`maxAlternatives=5`。
- 每个结果段最多保留5候选组合，按目标匹配度排序；内部组合路径最多20条。这里20是组合beam上限，不是向浏览器索取20个候选。
- 文本归一化转小写，it's/it’s展开为it is，去除非字母标点、按空白切词；通关用词级编辑距离：`max(0, round(100 × (1-distance/目标词数))) ≥ 80`。
- 专项仅在目标含相邻red toy时启用：redtoy/retoy→red、toy；re后紧跟toy时仅把re修成red，保留实际toy。不得泛化至blue、green或其他词，不补造缺失toy，不把错误颜色改红。最终83%漏词/错色漏洞见D03，不能声称已有关键内容门禁。
- 正确词在原文绿色#2c9c3f；错误/遗漏红色#df4642；缩写归一化的多个token归属原始同一可见词节点。
- 目标：不显示额外识别文本、“文本匹配评分”标题或独立评分数字。当前数字仍可见，见D02；内部打分不因隐藏展示而取消。
- 识别启动前停止所有媒体和自动播放；busy/recording时保留现有防重复操作约束；识别结束立即验证当前句。
- 不引入MediaRecorder、录音文件、人工家长通过按钮或新上传端点。浏览器识别可能在线处理，保留既有授权提示；不能把“不保存录音文件”误写为“语音永不联网”。
- 正式页面没有开发秒数、调试面板或专项容错说明；识别失败提示仍是给用户的简短操作反馈。

## 8. 课程视频校准

1. URL添加`?calibrate=1`；已有查询参数则`&calibrate=1`。它只控制显示，不是身份认证。正式模式入口隐藏，只读取公共配置，不加载本地制作草稿覆盖时间。
2. 复用`assets/video-calibration/tool.js/tool.css`，通过当前course.json的videoConfig接入。短语不参与，制作模式暂停学习自动播放、识别和通关动作。
3. 页内浮层展示课程、模块、题号、英文、原片、当前时间、起止和时长；支持手动两位小数、±0.1及±0.5秒、当前位置设起/终点、试听、保存、恢复公共设置、上/下一题和题号。
4. 合法性为有限数值且`0 ≤ start < end ≤ 视频总时长`。试听从起点播至终点停，可反复调整；无效值不能保存。不得使用prompt/alert/confirm或新窗口。
5. 草稿key：`course-video-calibration:v1:<courseId>:<videoId>:<videoSHA256>`；对象内再按clipId保存start/end/status/updatedAt。与学习存储分离，保存本题后刷新、关闭浏览器后再次访问可继续；不同课程、视频、片段互不覆盖。
6. 只导出已保存草稿＋未改动公共值；未保存输入不算持久化。恢复原始设置恢复当前公共配置，需再点保存才写草稿。
7. 当前黄色、已保存绿色、未校准灰色；按去重片段计算进度。P35共10段，不是两关各10合计20次校准。制作状态不改变学生done。
8. 导出`<courseId>-video-calibration.json`，含schemaVersion、courseId/name、videos、modules、完整clips。每段含videoId、sentenceId、clipId、英文、模块、start/end、status、updatedAt；pending保留原值。不得包含done、weak、识别文本或录音。
9. 下载之外支持复制JSON；剪贴板受限时展示可选中文本框，不伪报复制成功。
10. `scripts/import_video_calibration.py`先校验全部身份、模块引用、原文、起止、时间戳、源路径及真实视频SHA-256，只合并calibrated段，保留pending、其他课程与其他字段，原子写入对应公共配置并打印变化。`--dry-run`不写文件。
11. 浏览器保存不等于服务器已更新。导出→Codex导入→本地测试→用户确认→正式发布后，全体访问者才使用新公共值。
12. 旧`p35-clips-v1`保持原值。P35在校准模式通过明确的旧clipId顺序、视频ID/SHA迁入稳定ID草稿，仅补缺、不覆盖已有草稿；正常模式始终忽略草稿。新句无真实时间轴时start/end成对为null、status=pending，不自动播放，不用0或估算值冒充句子边界。校准面板仍可自由查看原片并设置真实范围；calibrated必须是合法数字区间。

## 9. 课程配置、字段类型与完整示例

### 9.1 数据分层

| 数据 | 实际归属 | 新增课时是否可改 |
|---|---|---|
| ID、名称、版本、短语/中文、句子/中文 | `courses/<ID>/course.json` | 可以，仅当前课程 |
| 教师视频地址/身份/总时长 | 该课`video-config.json`的videos及静态视频文件 | 可以，保留身份与哈希一致 |
| 句子ID、片段ID、时间、模块关联 | 该课`video-config.json`的clips/modules | 可以，经校准与校验 |
| 短语/词音频地址和语境 | 公共`assets/audio/jenny-en-us/manifest.json` | 通过生成脚本增量追加、复用，不手工覆盖别课映射 |
| 学习进度、首次奖励状态 | 各课程独立localStorage | 不写公共JSON、不导出、不清空 |
| 奖励/家具价格 | 当前仍在公共course.js常量 | 新课不得自行改公共常量；字段化见D04 |
| 公共UI、识别、播放逻辑 | `assets/`公共文件 | 不作为逐课可变配置 |

### 9.2 course.json字段（当前真实支持）

| 字段 | 类型 | 必填 | 约束 |
|---|---|---|---|
| courseId | string | 是 | 非空，制作规范要求`[A-Za-z0-9_-]+`以兼容导入器；必须与视频配置相同。大小写形式一旦采用保持稳定，存储键使用小写 |
| courseName | string | 是（制作规范） | 原课程名称，不擅自编造 |
| version | string | 是（制作规范） | 当前业务版本如V1.18；与本文CT版本区分 |
| videoConfig | string | 是 | 相对当前course.json的路径，如./video-config.json |
| phrases | array<[string,string,string?]> | 是 | 非空，依次英文、中文、可选emoji；数组顺序即学习顺序 |
| sentences | array<[string,string,string?]> | 是 | 非空，完整英文、中文、可选emoji；句子关与全文共用；对应模块clip引用数量须相同 |
| 每行emoji | string | 否 | 展示元数据，不生成独立插画或关卡 |
| sentenceIds | array<string> | 新课及本次P35必填 | 与sentences一一对应的稳定ID；两个视频模块和校准面板通过它读取同一课文 |
| progressMigration | object | 仅已发布课程改顺序时可选 | id、fromSentenceIds、toSentenceIds；迁移一次、保留原始备份；新课禁止复制P35迁移字段 |
| legacyCalibrationMigration | object | 仅有旧题号草稿时可选 | id、storageKey、videoId、videoSha256、fromClipIds；仅校准模式补缺迁入，不覆盖稳定草稿 |
| rewards/storage/audioUrl等其他字段 | 未实现 | 不得冒充支持 | 当前加载器不把这些字段作为可覆盖业务配置；不能添加后声称生效 |

以下完整示例直接来自当前P35，包含全部14个短语和10句课文，不是删减的结构片段：

```json
{
  "courseId": "P35",
  "courseName": "Listen and chant",
  "version": "V1.19",
  "videoConfig": "./video-config.json",
  "phrases": [
    [
      "I have",
      "我有",
      "🤲"
    ],
    [
      "a blue toy car",
      "一辆蓝色的玩具汽车",
      "🚙"
    ],
    [
      "a red toy boat",
      "一艘红色的玩具船",
      "⛵"
    ],
    [
      "my book",
      "我的书",
      "📕"
    ],
    [
      "my homework",
      "我的家庭作业",
      "📝"
    ],
    [
      "It's time to",
      "到……的时间了",
      "⏰"
    ],
    [
      "time to play",
      "玩耍时间",
      "🪁"
    ],
    [
      "time to work",
      "学习时间",
      "✏️"
    ],
    [
      "my toys",
      "我的玩具",
      "🧸"
    ],
    [
      "put away",
      "收拾好",
      "🧺"
    ],
    [
      "I love",
      "我喜欢",
      "💛"
    ],
    [
      "my car and boat",
      "我的汽车和小船",
      "🚙"
    ],
    [
      "a blue pencil",
      "一支蓝色的铅笔",
      "✏️"
    ],
    [
      "put my toys away",
      "把我的玩具收起来",
      "🧺"
    ]
  ],
  "sentences": [
    [
      "I have a blue toy car.",
      "我有一辆蓝色的玩具汽车。",
      "🚙"
    ],
    [
      "I have a red toy boat.",
      "我有一艘红色的玩具船。",
      "⛵"
    ],
    [
      "I have my toys.",
      "我有我的玩具。",
      "🧸"
    ],
    [
      "It's time to play.",
      "该玩耍了。",
      "🪁"
    ],
    [
      "I love my car and boat.",
      "我喜欢我的汽车和小船。",
      "💛"
    ],
    [
      "I have my book.",
      "我有我的书。",
      "📕"
    ],
    [
      "I have a blue pencil.",
      "我有一支蓝色的铅笔。",
      "✏️"
    ],
    [
      "I have my homework.",
      "我有我的家庭作业。",
      "📝"
    ],
    [
      "It's time to work.",
      "该学习了。",
      "✏️"
    ],
    [
      "I put my toys away.",
      "我把玩具收起来。",
      "🧺"
    ]
  ],
  "sentenceIds": [
    "p35-sentence-001",
    "p35-sentence-002",
    "p35-sentence-008",
    "p35-sentence-003",
    "p35-sentence-009",
    "p35-sentence-004",
    "p35-sentence-010",
    "p35-sentence-005",
    "p35-sentence-006",
    "p35-sentence-007"
  ],
  "progressMigration": {
    "id": "p35-ten-sentences-v1",
    "fromSentenceIds": [
      "p35-sentence-001",
      "p35-sentence-002",
      "p35-sentence-003",
      "p35-sentence-004",
      "p35-sentence-005",
      "p35-sentence-006",
      "p35-sentence-007"
    ],
    "toSentenceIds": [
      "p35-sentence-001",
      "p35-sentence-002",
      "p35-sentence-008",
      "p35-sentence-003",
      "p35-sentence-009",
      "p35-sentence-004",
      "p35-sentence-010",
      "p35-sentence-005",
      "p35-sentence-006",
      "p35-sentence-007"
    ]
  },
  "legacyCalibrationMigration": {
    "id": "p35-index-clips-to-stable-v1",
    "storageKey": "p35-clips-v1",
    "videoId": "p35-original-v1",
    "videoSha256": "4e276fc8e1030642bb334d795f6923614f642bf896cdf366eaa1287a15617680",
    "fromClipIds": [
      "p35-clip-001-take-1",
      "p35-clip-002-take-1",
      "p35-clip-003-take-1",
      "p35-clip-004-take-1",
      "p35-clip-005-take-1",
      "p35-clip-006-take-1",
      "p35-clip-007-take-1"
    ]
  }
}
```

### 9.3 公共视频配置类型

| 字段 | 类型/必填性 | 规则 |
|---|---|---|
| schemaVersion | number，必填 | 1 |
| courseId/courseName | string，必填 | 课程身份/制作显示名称 |
| videos | array<object>，必填 | 原视频资源清单 |
| videoId/src/sha256 | string，必填 | 稳定ID、相对video-config.json路径、64位SHA-256 |
| videos[].duration | number，必填 | 实际总时长，有限且>0 |
| modules | object，必填 | sentence-adventure和full-text映射至有序clipId数组 |
| clips | array<object>，必填 | 按实际出现分片，不以题号充当身份 |
| clipId/sentenceId/videoId/text | string，必填 | 片段唯一、句子稳定、所属视频、完整英文 |
| clips[].modules | array<string>，必填 | 所属训练模块，与modules引用一致 |
| start/end | number或null，必填 | 已设置范围为0≤start<end≤duration；仅pending可成对null，不能单端null；calibrated不可null，NaN/Infinity非法 |
| status | string，必填 | pending或calibrated |
| updatedAt | string或null，必填 | calibrated为含时区ISO时间；pending可null |

相同句子多次出现时，sentenceId可以相同，但clipId必须区分take/实际出现；同一实际片段跨模块使用相同clipId。稳定身份与顺序是两个维度。

P35完整公共配置示例（2026-12-12导入校准：9段calibrated，第1句保留pending）：

```json
{
  "schemaVersion": 1,
  "courseId": "P35",
  "courseName": "P35 · Listen and chant",
  "videos": [
    {
      "videoId": "p35-original-v1",
      "src": "../../assets/videos/p35-original.mp4",
      "sha256": "4e276fc8e1030642bb334d795f6923614f642bf896cdf366eaa1287a15617680",
      "duration": 57.051429
    }
  ],
  "modules": {
    "sentence-adventure": [
      "p35-clip-001-take-1",
      "p35-clip-002-take-1",
      "p35-clip-008-take-1",
      "p35-clip-003-take-1",
      "p35-clip-009-take-1",
      "p35-clip-004-take-1",
      "p35-clip-010-take-1",
      "p35-clip-005-take-1",
      "p35-clip-006-take-1",
      "p35-clip-007-take-1"
    ],
    "full-text": [
      "p35-clip-001-take-1",
      "p35-clip-002-take-1",
      "p35-clip-008-take-1",
      "p35-clip-003-take-1",
      "p35-clip-009-take-1",
      "p35-clip-004-take-1",
      "p35-clip-010-take-1",
      "p35-clip-005-take-1",
      "p35-clip-006-take-1",
      "p35-clip-007-take-1"
    ]
  },
  "clips": [
    {
      "clipId": "p35-clip-001-take-1",
      "sentenceId": "p35-sentence-001",
      "videoId": "p35-original-v1",
      "text": "I have a blue toy car.",
      "modules": [
        "sentence-adventure",
        "full-text"
      ],
      "start": 12,
      "end": 16,
      "status": "pending",
      "updatedAt": null
    },
    {
      "clipId": "p35-clip-002-take-1",
      "sentenceId": "p35-sentence-002",
      "videoId": "p35-original-v1",
      "text": "I have a red toy boat.",
      "modules": [
        "sentence-adventure",
        "full-text"
      ],
      "start": 16,
      "end": 19.7,
      "status": "calibrated",
      "updatedAt": "2026-12-11T15:25:35.999Z"
    },
    {
      "clipId": "p35-clip-008-take-1",
      "sentenceId": "p35-sentence-008",
      "videoId": "p35-original-v1",
      "text": "I have my toys.",
      "modules": [
        "sentence-adventure",
        "full-text"
      ],
      "start": 20.5,
      "end": 22.4,
      "status": "calibrated",
      "updatedAt": "2026-12-11T16:33:00.081Z"
    },
    {
      "clipId": "p35-clip-003-take-1",
      "sentenceId": "p35-sentence-003",
      "videoId": "p35-original-v1",
      "text": "It's time to play.",
      "modules": [
        "sentence-adventure",
        "full-text"
      ],
      "start": 22.5,
      "end": 24.5,
      "status": "calibrated",
      "updatedAt": "2026-12-11T15:26:20.806Z"
    },
    {
      "clipId": "p35-clip-009-take-1",
      "sentenceId": "p35-sentence-009",
      "videoId": "p35-original-v1",
      "text": "I love my car and boat.",
      "modules": [
        "sentence-adventure",
        "full-text"
      ],
      "start": 24.5,
      "end": 27.7,
      "status": "calibrated",
      "updatedAt": "2026-12-11T16:12:49.669Z"
    },
    {
      "clipId": "p35-clip-004-take-1",
      "sentenceId": "p35-sentence-004",
      "videoId": "p35-original-v1",
      "text": "I have my book.",
      "modules": [
        "sentence-adventure",
        "full-text"
      ],
      "start": 35,
      "end": 37.3,
      "status": "calibrated",
      "updatedAt": "2026-12-11T15:27:03.482Z"
    },
    {
      "clipId": "p35-clip-010-take-1",
      "sentenceId": "p35-sentence-010",
      "videoId": "p35-original-v1",
      "text": "I have a blue pencil.",
      "modules": [
        "sentence-adventure",
        "full-text"
      ],
      "start": 38,
      "end": 41.6,
      "status": "calibrated",
      "updatedAt": "2026-12-11T16:13:32.802Z"
    },
    {
      "clipId": "p35-clip-005-take-1",
      "sentenceId": "p35-sentence-005",
      "videoId": "p35-original-v1",
      "text": "I have my homework.",
      "modules": [
        "sentence-adventure",
        "full-text"
      ],
      "start": 42.5,
      "end": 45.1,
      "status": "calibrated",
      "updatedAt": "2026-12-11T16:13:57.623Z"
    },
    {
      "clipId": "p35-clip-006-take-1",
      "sentenceId": "p35-sentence-006",
      "videoId": "p35-original-v1",
      "text": "It's time to work.",
      "modules": [
        "sentence-adventure",
        "full-text"
      ],
      "start": 46.6,
      "end": 48.6,
      "status": "calibrated",
      "updatedAt": "2026-12-11T16:14:05.436Z"
    },
    {
      "clipId": "p35-clip-007-take-1",
      "sentenceId": "p35-sentence-007",
      "videoId": "p35-original-v1",
      "text": "I put my toys away.",
      "modules": [
        "sentence-adventure",
        "full-text"
      ],
      "start": 48.4,
      "end": 51.8,
      "status": "calibrated",
      "updatedAt": "2026-12-11T15:52:57.910Z"
    }
  ]
}
```

P35原片SHA-256：`4e276fc8e1030642bb334d795f6923614f642bf896cdf366eaa1287a15617680`。它是资源身份，不是时间轴已校准证书。

### 9.4 公共音频映射类型与实际地址

manifest顶层包含schema=1、固定settings、phrases、words、clips。phrases值为字符串clipId；words值为`{default:string,contexts:object<string,string>}`；clips值包含`text:string,spokenText:string,settings:object,file:string,bytes:number,sha256:string`。settings固定voice/rate/pitch/volume四个字符串。

全部文件路径为`assets/audio/jenny-en-us/<以下文件名>`；播放器相对于自身脚本定位此库，兼容GitHub Pages的`/english-adventure/`子路径，禁止写成本机绝对地址或错误的站点根路径。

| 完整短语 | MP3文件名 |
|---|---|
| I have | `i-have-b6d1b3a098cc.mp3` |
| a blue toy car | `a-blue-toy-car-92c3ff8c5fe8.mp3` |
| a red toy boat | `a-red-toy-boat-f05b37d9c9be.mp3` |
| my book | `my-book-48a6e7d3187e.mp3` |
| my homework | `my-homework-a729c72bfc51.mp3` |
| It's time to | `it-s-time-to-8e6dde63b539.mp3` |
| time to play | `time-to-play-a701523245e2.mp3` |
| time to work | `time-to-work-df4ccf5e124d.mp3` |
| my toys | `my-toys-af69991cd9b6.mp3` |
| put away | `put-away-ba1d01959efd.mp3` |
| I love | `i-love-1b832b47e623.mp3` |
| my car and boat | `my-car-and-boat-16632df63754.mp3` |
| a blue pencil | `a-blue-pencil-f999b7d1f16c.mp3` |
| put my toys away | `put-my-toys-away-838f0a66e28e.mp3` |

| 单词 | MP3文件名 | 实际生成输入 |
|---|---|---|
| I | `i-8f3e43a0c2cb.mp3` | I |
| have | `have-f6b6bc1cd6d7.mp3` | have |
| a | `a-b50fb1562ba7.mp3` | uh |
| blue | `blue-08f35b0eed85.mp3` | blue |
| toy | `toy-f4694cc9671a.mp3` | toy |
| car | `car-8f27791a97cb.mp3` | car |
| red | `red-65522259a909.mp3` | red |
| boat | `boat-c1b429f907eb.mp3` | boat |
| my | `my-bbaa07a36401.mp3` | my |
| book | `book-67d35cbbdc4b.mp3` | book |
| homework | `homework-db7eeb73e4d3.mp3` | homework |
| It's | `it-s-9979253a1000.mp3` | It's |
| time | `time-fa66c6cedaee.mp3` | time |
| to | `to-14d2526a1d34.mp3` | to |
| play | `play-31304222cd8b.mp3` | play |
| work | `work-3874739778e2.mp3` | work |
| toys | `toys-98688de85f90.mp3` | toys |
| put | `put-87daa1db0c8b.mp3` | put |
| away | `away-c0590278e287.mp3` | away |
| love | `love-c0a93b1d607a.mp3` | love |
| and | `and-90a484cb9d97.mp3` | and |
| pencil | `pencil-31dfbcb8c66a.mp3` | pencil |

单独a的当前映射：

```json
{
  "a": {
    "default": "a-b50fb1562ba7",
    "contexts": {
      "weak-article": "a-b50fb1562ba7"
    }
  }
}
```

完整库与36条clip元数据直接复用现有manifest，不在每课复制一份。

### 9.5 学习进度类型（私有，不属于发布配置）

- 学习key：`<courseId.toLowerCase()>-adventure-v3`。P35为`p35-adventure-v3`。
- 结构：`{done:Record<'stage:index','auto'>,weak:Record<'stage:index',true>,perLine?:boolean}`。当前写入完成值为auto，历史已存在truthy完成值仍按已有逻辑兼容。
- stage与index均从0起；P35末句在两视频模块分别对应`1:9`、`2:9`。IDs用于视频关联，现有学习key仍按稳定索引，不得混淆或未经迁移重排。
- 宠物key：`<courseId.toLowerCase()>-pet-v1`；结构`{owned:string[],spent:number}`，默认`[]/0`。
- 例子仅说明结构，不允许脚本用示例覆盖真实存储：

```json
{
  "done": {"0:0": "auto", "1:9": "auto", "2:9": "auto"},
  "weak": {"1:2": true},
  "perLine": true
}
```

### 9.6 P35十句修复的迁移约定

- 原有7个sentenceId、clipId、视频ID及原时间值不变，只重排模块引用；新第3/5/7句分别分配sentence-008/009/010，而不是给旧句重编号。
- 原七句索引（0起）到新索引映射：`0→0, 1→1, 2→3, 3→5, 4→7, 5→8, 6→9`，对stage1和stage2的done/weak同时生效。短语原10项不重排，新增4项追加。
- 首次加载在运行时读学习存储前迁移；保留其他字段；写入`_courseMigrations["p35-ten-sentences-v1"]=true`后不重复迁移。原始JSON备份在`p35-adventure-v3:backup:p35-ten-sentences-v1`，不覆盖已有备份。
- 新浏览器从空记录加迁移标记，不授予旧题完成状态。家具、spent、其他课程key均不改。非法存储或映射冲突不会通过清空记录来修复。
- 旧p35-clips-v1的s0…s6使用旧clipId顺序迁移，只在校准模式、且videoId/SHA与声明一致时补入缺失的稳定草稿。p开头的旧短语时间不参与；原key保留，已有稳定草稿优先，迁移有独立一次性标记。
- 旧24项全通过的用户迁移后仍完成24项，收入346金币不变；新题需另行学习。新增全部完成后才可达到34项、490金币，不提前发新增奖励。

## 10. 学习进度、奖励与宠物保留

| 项目 | 当前确定值/算法 |
|---|---|
| 短语首通奖励 | 15金币/题 |
| 句子首通奖励 | 20金币/题 |
| 全文首通奖励 | 8金币/句 |
| P35满进度 | 34项；14×15+10×20+10×8=490金币总收入 |
| 家具 | rug小地毯30；plant绿植45；bed猫窝60 |
| 金币收入 | 按各模块有效done数量×对应奖励求和，不以重复点击累加 |
| 可用余额 | max(0,金币收入−petState.spent) |
| 购买条件 | 有该家具ID、未拥有、余额≥价格；购买一次追加owned并累加spent |
| 星星显示 | 已完成项目数；P35上限34；选词粒子不是持久奖励 |

首次通过才显示首次答对及金币提示，依据写入前的done判断。首次通过写done、移除同题weak；失败写weak，不删除历史done或撤销已发首奖。重复朗读通过、重复点击词块、反复听整句都不能重复领取首次奖励。

保留金币、宠物、家具**数据和既有购买能力**，但小屋在课程首页和学习页面均已隐藏，不应借“保留系统”恢复用户刚移除的小屋。没有饥饿、生病、死亡、扣金币或其他惩罚机制，不得新增。

页面美化、公共模板提取或课程内容追加不能清空localStorage。通常追加新题；若用户核对原文后明确要求插入或重排，必须在授权范围内先备份、按稳定句子ID迁移done和weak，不能把旧题的成绩误给新插入题，也不能靠重置进度解决。P35本次已获此项授权。

奖励数值虽已完整记录，字段化尚未完成，见D04；新课不能通过改公共数组影响旧课，也不能凭空添加一个被忽略的JSON奖励字段。

## 11. 公共组件、目录与修改边界

```text
COURSE_TEMPLATE.md                  # 唯一模板规范（本文件）
AGENTS.md                           # 必须遵循规范的强制索引和开发规则
index.html                          # 现有课程入口，不擅自重定向
assets/course-ui/
  base.css / theme.css              # 公共样式；后者含最终有效覆盖
  components.js                     # readButton/speaker/home/celebrate/progress
  shell.html                        # 公共页面壳；pet隐藏但保留
  bootstrap.js                      # 读取course.json，校验视频课程ID及模块数量
  course.js                         # 原训练运行时、原视频控制、识别、学习状态
assets/phrase-trainer/
  phrase.css                        # 16:9短语专项布局
  audio.js                          # PhraseAudio单通道播放器和定时任务
assets/video-calibration/
  tool.js / tool.css                # CourseVideo公共配置/制作草稿/浮层/导出
assets/images/phrase-classroom-v2.webp
assets/audio/jenny-en-us/            # manifest.json及去重MP3
assets/fonts/                       # Nunito字体和OFL许可
assets/videos/                      # 各课原片，不转成每句重复文件
courses/COURSE_TEMPLATE.html         # 原样复制的轻量入口，不复制训练实现
courses/TEMPLATE.md                 # 仅指向根规范
courses/<ID>/
  index.html / course.json / video-config.json
scripts/
  generate_phrase_audio.py / requirements-audio.txt
  import_video_calibration.py
  preview.py                        # 固定8035，自动刷新、MP4 206 Range
```

| 功能组件 | 真实位置/入口 |
|---|---|
| 教师视频 | shell中的video/videoDock；course.js的playClip、scheduleClip、cueClip、halt；CourseVideo.setSource/range |
| 语音识别 | course.js的mic、stop、bestCandidate、contextualTokens、matchScore、wordFeedback、finishScore；没有独立Speech组件文件，不得虚构路径 |
| 学习进度/首奖 | course.js的saved、count、completed、coins、save、pass；components.js的progress只绘制 |
| 宠物/家具 | course.js的petState、balance、buy、petSave、petRender；UI已隐藏 |
| 短语播放 | assets/phrase-trainer/audio.js的PhraseAudio |
| 视频校准 | assets/video-calibration/tool.js的CourseVideo及导入脚本 |

新增课允许配置本课course.json/video-config.json、增加原始素材并通过脚本补齐公共音频、复制标准HTML入口。公共CSS/JS/shell、奖励常量、已发布课索引、既有素材与存储schema不得作为“逐课定制点”随意修改；公共变更须单独确认、回归并同步本规范。保留原资源及清晰版本，不删除旧数据换新页面。

## 12. 新增课程标准流程

1. 导入老师原始素材，确认授权任务范围；记录课程ID、名称、原片相对路径、总时长和SHA-256，不用设计图代替视频。
2. 按原片字幕及朗读完整提取短语、全部句子及顺序；列出源文与配置逐项对照，不遗漏中间句或末句。
3. 核对完整性、缩写/大小写/标点和末句，输出完整课程文本供用户确认；确认前不制作课程页面或片段配置。不确定项明确标待确认。
4. 制作中文翻译并逐项核对，不擅自改变英语内容。
5. 查询公共manifest，复用相同文本及参数；用已有独立环境生成缺失Jenny短语/词音频，单独试听a。失败有限重试后列清单，不换方案。
6. 建本课course.json，原样套用courses/COURSE_TEMPLATE.html；不能为本课复制/重写成熟训练代码。
7. 测量原片真实边界，建立稳定句子/视频/片段ID及两个模块的共享引用。未知边界标制作任务待校准，不猜测。通过制作模式试听、保存、导出、导入校准JSON。
8. 自动加载公共背景、字体、按钮和三模块布局；题数、进度、完成条件以数据长度为准。
9. 使用现有本地预览及第13节清单回归；确认未改旧课数据、不串音、无丢题。明确记录设备和模拟/真人验证边界。
10. 提供预览、修改清单、测试结果、模板版本和未解决问题，等待用户实际验收。遇D01–D05不能自行决定。
11. 仅收到“发布/上线/更新GitHub”等明确指令后，才进行必要发布前测试、Git提交、推送和Pages/指定平台部署检查；随后核对线上资源与提交并提供正式地址。不得默认发布腾讯云或GitHub。

固定本地服务：`python3 scripts/preview.py`，地址`http://127.0.0.1:8035/`。尽量保持运行，不每次改样式重启；自动刷新仅本地注入，不能写入线上课程。保持同一origin以保留浏览器进度，不使用Pages日常开发。

音频与校准命令范例：

```sh
# 已有环境优先；这里只是文档命令，不表示本次执行生成或安装
/tmp/english-tts-preview/bin/python scripts/generate_phrase_audio.py --course courses/P35/course.json
python3 scripts/import_video_calibration.py /path/to/P35-video-calibration.json --dry-run
python3 scripts/import_video_calibration.py /path/to/P35-video-calibration.json
```

## 13. 可重复执行的标准验收清单

只运行与改动相关及受影响的检查；文档改动不应反复重跑全部媒体测试。每项必须填“通过/失败/未测/待确认”、环境、输入与实际结果，不能把代码阅读当浏览器通过。

| ID | 场景/操作 | 目标断言 |
|---|---|---|
| T01 | 原文与course.json逐项对照 | 短语、中文、全部句子和末句完整，顺序一致；P35=14/10/10 |
| T02 | 三模块390×740、375×667、800×1280及320×568 | 背景、粗体、蓝底黄星按钮、圆角/阴影/进度一致；无横向溢出/遮挡；记录实际纵向高度，不虚报极小屏零滚动 |
| T03 | 课程首页、任一关 | 小屋不可见，宠物/家具存储保留；返回/上下题/题号可用 |
| T04 | 正确词、错误词 | 正确飞入+对应MP3+星星；错误红/抖、不填入/不播放错误音、不扣奖励 |
| T05 | 反复点已填词及整短语 | 可无限播放，picked、done和金币不重复变化 |
| T06 | 进入题、手动点击、快速切换、开始识别 | 就绪即自动播放；手动立即播并取消等待；单通道、旧回调失效；识别前停全部声音 |
| T07 | 浏览器真实自动播放限制 | 安静失败；按钮可手动恢复；后续仅在策略允许时自动播 |
| T08 | 五个候选：前错后对 | maxAlternatives=5；选择目标最匹配；最终反馈直接在原文 |
| T09 | I put my toys away.→I put toys away | 当前算法恰80，内部达标；不因此允许独立数字展示（D02） |
| T10 | a red toy boat→a redtoy boat/retoy boat/re toy boat | 仅专项范围修复；目标不含red toy时不扩大规则 |
| T11 | 短语错色/漏toy及长句错色/漏toy | 最新目标应拒绝错误关键内容；基线短语75、长句83，D03待决定，不能标全通过 |
| T12 | 正确、错词、漏词、空识别、拒绝麦克风 | 原文绿/红反馈；无额外识别文本、标题、数字或录音文件；数字现状见D02 |
| T13 | 视频首次、重播、切题、终点及相邻句开头 | 对应原片/正确起点；就绪即自动、手动立即；共用watchEnd/40ms补偿，句尾完整、不带出下一句，不回0、不串播；校准与正式模式一致 |
| T14 | 全文失败停留→普通句1000ms自动推进→末句全通过立即庆祝，手动关闭或3000ms自动关闭仅完成一次，缺句不庆祝，检查重复回调、手动切题和刷新后无重复首奖 | 正常门禁正确，全部通过才能结束；直接选题及历史done行为单独记录，不偷偷重置 |
| T15 | 历史已完成若干题后再进短语 | 下一题idx+1不跳；入口首题/续学实际记录并按D01处理 |
| T16 | 正常URL与?calibrate=1 | 正式入口/秒数隐藏，制作浮层可打开，制作时学习自动流程及识别关闭 |
| T17 | ±0.1/±0.5、定位、反复试听、非法时间 | 输入两位小数、获取当前位置、到终点停；负数/逆序/超总长不能保存 |
| T18 | 保存、刷新、关闭重开、切题/模块/课程 | 草稿持久、共享同片段、不同身份隔离；学习done不受影响 |
| T19 | 下载和复制校准JSON | 全片段/完整字段/状态/时间、pending保留原值、无个人数据；限制环境有复制文本回退 |
| T20 | 导入正确/错误ID、改视频字节、非法时间 | 错误拒绝且不写文件；正确仅合并calibrated；打印变化；pending及其他课不变 |
| T21 | 公共配置更新后全新浏览器 | 两视频模块使用同一公共值；旧local草稿不得覆盖正式模式；测试导入值用隔离副本或finally恢复 |
| T22 | 初次通过、重复通过、重复词点读、重读失败 | 首奖一次，金币公式正确，旧done/weak/家具兼容，不增加惩罚 |
| T23 | 仅换新课配置运行公共入口 | 同一shell/runtime正常，存储隔离，无重开发页面、无重复生成已有音频 |
| T24 | 相对资源路径、字体、视频206、控制台 | 图片/字体/36份P35音频可读、MP4可seek、无新增404/JS错误，Pages子路径可用 |
| T25 | 修改前后历史课程基线 | 既有progress键、英文/中文、时间轴、识别和入口无意外变化；涉及公共变更测试受影响历史课 |

### 13.1 当前证据与本次文档核验

- 历史已完成的实际本地测试见`courses/P35/UI_V118_TEST_RESULTS.md`、`VIDEO_CALIBRATION_TEST_RESULTS.md`；它们是版本测试证据，不是独立模板依据。
- CT-1.0.0文档核验使用隔离Mac Chrome：当时模块10/7/7、历史金币45、校准浮层7段pending及CSS计算值均观察通过。CT-1.1.0定向核验为14/10/10，旧24项/346金币迁移不变，10句顺序、共享ID、3段空时间、10段导出/复制/导入通过，见P35/CONTENT_V119_TEST_RESULTS.md。
- 实际调用当前匹配函数测得redtoy长句100、漏toy/错色长句83、相应短语75；实际界面仍有100%数字。**这是差异证据，不是最新目标验收通过。**
- 已有语音识别回归使用模拟浏览器识别回调，不等于真人麦克风或在线服务验收；音频解码、参数与哈希检查不等于人工听感鉴定。
- Android、iOS、Safari尚未实机验证。此前内嵌浏览器工具连续两次超时，未标为通过；手机/平板尺寸均是Mac Chrome视口测试。
- CT-1.0.0用哈希清单确认只改文档；CT-1.1.0为用户授权的P35内容修复，按下述迁移和定向验收记录执行，视觉和识别函数保持原样；不执行自动提交/发布。

## 14. 模板版本与维护

| 模板版本 | 日期 | 对应实现 | 变更 | 影响 |
|---|---|---|---|---|
| CT-1.6.2 | 2026-12-12 | 安卓 Tiny.en | 跳过补零帧重复计算，释放冻结页面独立线程，支持标量回退 | 核对加载失败报告、后端、线程及模型生成耗时，待真机验证 |
| CT-1.6.1 | 2026-12-12 | 首页及全部朗读 | Tiny.en Q8，复用预热实例，支持 WASM SIMD 和条件多线程 | 验收缓存迁移、响应耗时与识别准确率，未实测 |
| CT-1.6.0 | 2026-12-12 | 首页及全部朗读 | 默认同站 Whisper Base.en Q8，原生手动选择 | 核对缓存、加载状态、静音误判和移动端性能，未实测 |
| CT-1.5.4 | 2026-12-12 | 首页与课程 | 原生识别独立启动 | 验收时确认原生模式未请求 offline.js、WASM 和模型 |
| CT-1.5.3 | 2026-12-12 | 首页与课程 | 原生优先，离线备用、下载进度与模型复用 | 四类真机待验收 |
| CT-1.5.2 | 2026-12-12 | 首页检测 | 增加可选 Vosk 本地识别 | 仅首页，课程仍用原生，未测试 |
| CT-1.5.1 | 2026-12-12 | 首页检测 | 区分临时与最终文本 | 验收临时结果不评分、最终结果优先 |
| CT-1.5.0 | 2026-12-12 | 总首页语音识别检测 | 共用识别与评分，独立诊断 | 仅总首页新增界面，验收见第7节 |
| CT-1.4.0 | 2026-12-12 | 全设备按钮与触屏布局 | T02核对平板横竖屏、桌面分屏及录制按钮；发布核对首页构建和源码提交 | 公共组件与发布脚本 |
| CT-1.3.3 | 2026-12-12 | 资源版本 | 生成内容哈希并核对正式站点 | 课程入口及动态资源，T13之外新增发布核对 |
| CT-1.3.2 | 2026-12-12 | 全文成功弹窗 | 紧凑方形、双行文案、手动关闭或3秒自动关闭 | T14，普通句仍1秒 |
| CT-1.3.1 | 2026-12-12 | 全文闯关 | 普通句反馈1000ms，末句全通过立即庆祝1000ms | T14，不增加播放等待或奖励 |
| CT-1.3.0 | 2026-12-12 | 本地调整 | 就绪即播、首次答对提示去重、全文通过后约800ms自动推进 | 三个练习模块，T06/T13/T14，未测试 |
| CT-1.2.2 | 2026-12-12 | 已发布0022aa7，用户确认线上修复 | 固化片段结束延迟原因、公共监视器及40ms补偿规范，补充相邻句验收要求 | 后续全部视频课程；本次仅文档 |
| CT-1.2.1 | 2026-12-12 | 结束边界修复，已发布0022aa7 | 学习/校准共用高频停止监视器，40ms提前补偿，保留校准数据 | 两个视频学习模块及校准试听；不改页面、识别或进度 |
| CT-1.2.0 | 2026-12-12 | V1.19后增量 | 句子逐词Jenny点读；手机按钮去描边/停止框及导航放大；全文手机全宽视频与下方双列进度 | 公共CSS与词节点事件；桌面布局、视频/识别/进度逻辑不变 |
| CT-1.1.2 | 2026-12-12 | V1.19 | 同步main触发EdgeOne Makers发布规范；主要正式域名english.hasulab.cn；保留Pages；校准状态说明纠正 | 发布流程与文档，不改业务逻辑 |
| CT-1.1.1 | 2026-12-12 | V1.19校准数据 | 导入用户提供的9段校准，公共配置示例同步；第1句保留pending | P35两个视频模块共享时间轴；未发布 |
| CT-1.1.0 | 2026-12-12 | V1.19内容修复、V1.18视觉 | P35按确认原文重排10句、短语增至14；稳定ID保留；旧进度/题号草稿迁移；pending空时间；新增完整文本先确认规范 | P35及新增课程内容流程；不改视觉、识别、阈值或奖值 |
| CT-1.0.0 | 2026-12-11 | V1.18＋隐藏课程首页小屋 | 建根目录唯一规范；汇总14类规则、最终数值、完整P35配置、音频库、流程、测试与差异；旧规范降为索引 | 后续所有课程的制作依据；业务代码本次未改 |

维护规则：

1. 后续确认的公共变更必须更新对应章节、版本/日期、变更说明及受影响验收项；不能只改代码或在旧文件追加第二套规范。
2. 数据/存储/识别/奖励等不兼容公共变更，另行列迁移、回归和历史课影响后确认；不得为满足文档擅自重写。
3. 已解决的D项保留决策日期与实施版本；未解决项不能从规范中悄悄删去或标通过。
4. 模板版本CT与课程业务版本V分开管理；纯文档整理不改变course.json版本，不形成发布承诺。
5. 新课验收前对照本文；若D项仍影响验收，清楚标注阻塞，不擅自为每个课程做不同补丁。

### 正式发布渠道（2026-12-12确认）

发布操作以根目录AGENTS.md第三节为准。先本地修改、必要测试及资源完整性检查，等待用户发布指令；收到后提交并推送main，触发腾讯云EdgeOne Makers自动部署。主要正式地址：https://english.hasulab.cn 。保留 https://mamorukuze.github.io/english-adventure/ 及其部署。不得擅改DNS、HTTPS证书、腾讯云部署配置。不得将推送成功等同于腾讯云部署成功；平台状态不可获取时明确说明，同时记录实际站点版本验证结果。

### 资源版本及缓存验收

- 正式域名首页与课程入口保持现有 Cache-Control: public, must-revalidate, max-age=0。每次部署验收入口缓存头和内容，保持重新验证，不擅改平台配置。
- 按 AGENTS.md 执行 scripts/release_assets.py。课程入口和模板以公共 CSS、JS、shell、课程 JSON 和音频清单的 SHA-256 汇总值前16位作为 v 参数。动态脚本、shell 和配置同步传递版本。该标识独立于课程业务版本和提交号。
- 不给图片、字体、MP3、视频附加每次发布的版本参数，保留已有长期缓存。替换媒体内容时使用新文件名并同步引用。
- 发布验收需核对无参数入口、带版本的实际请求与发布文件逐字节一致，检查刷新后仍加载本次版本。区分缓存命中与内容陈旧，排查设备差异先核对 CSS 视口和断点。

首页显示资源摘要前10位及真实源码提交短号。摘要包含去除版本戳的入口。预览标注本地基线，发布按 AGENTS.md 两步提交，核对首页源码编号与部署提交的父提交一致。

首页及课程默认 Whisper Tiny.en ONNX Q8 英语模型。首次加载迁移相同哈希分片并清除 Base 专用缓存。每个实例仅预热一次，在支持跨源隔离和共享内存时启用 WASM SIMD 多线程（最多 4 线程），否则使用单线程。assets/course-ui/offline.js 管理录音、加载和手动选择，whisper-worker.js 在设备本地推理，assets/offline/ 提供内容哈希分片、清单及自托管运行库。优先 SharedWorker，共用分片缓存，缺少共享能力时按页面初始化。首页后台加载，按实际字节显示进度，未就绪禁用离线朗读，允许重试。原生在线仅手动切换，本标签页记住选择，失败不切换。保留公共 80% 评分和原有专项规则。验收包括低噪、静音、自动补词、录音释放及四类真机性能。
