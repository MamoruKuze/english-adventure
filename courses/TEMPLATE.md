# 后续课程通用模板约定 · 短语模块 V1.16

## 公共资源（新课程直接复用，无需重新确认）

- 背景：`assets/images/phrase-classroom.webp`。所有短语共用，不单独制作短语插画或视频；无人物、固定文字或播放按钮。英文与中文由 HTML 动态渲染，英文居中、深蓝、加粗并自动适配字号，播放按钮独立实现。
- 样式：`assets/phrase-trainer/phrase.css`，仅作用于 `body.play.phrase`。卡片使用 `.phraseCard`，英文使用 `.word.phraseword`，中文使用 `.phrase-translation`，播放按钮使用 `.phraseListen`。
- 播放器：`assets/phrase-trainer/audio.js`，在课程主脚本之前加载；内部相对于脚本 URL 定位音频库，支持 GitHub Pages 子路径。课程资源链接使用相对路径。
- 音频库：`assets/audio/jenny-en-us/`，映射表为 `manifest.json`。完整短语在 `phrases` 中，单词在 `words` 中，具体 MP3 和生成参数在 `clips` 中。
- 固定 Edge TTS 参数：`en-US-JennyNeural`、`rate=-15%`、`pitch=+0Hz`、`volume=+0%`，输出 MP3；不得改用其他音色或浏览器默认语音。
- 单独冠词 `a` 使用已确认的弱读输入 `uh`，映射为 `words.a.contexts['weak-article']`，避免字母名称音。完整短语保留原文，不替换其中的 a。
- `words[单词].default` 为默认音频，`contexts[语境标识]` 支持指向独立音频，保留同词不同语境的映射能力。相同文本与参数使用稳定标识及英文文件名，优先复用。

## 自动生成缺失音频

优先使用现有独立虚拟环境。本机当前命令：

```sh
/tmp/english-tts-preview/bin/python scripts/generate_phrase_audio.py --course courses/P35/index.html
```

若临时环境不存在，可创建独立 Python 虚拟环境并安装 `edge-tts`，不改变其他项目环境。脚本读取课程实际 `const phrases=[...]` 数据或 JSON 短语数组，不编造或删改内容。每个资源最多尝试两次；仍失败则列出失败项目并退出，不更换音色或调用浏览器语音。脚本按内容和参数生成稳定文件名，记录 SHA-256；再次运行只生成缺失或损坏资源，保留其他课程映射。

## 接入及交互

P35 是可运行的接入范例，新课程复用同一播放器与样式：

```html
<link rel="stylesheet" href="../../assets/phrase-trainer/phrase.css">
<script src="../../assets/phrase-trainer/audio.js"></script>
```

- 进入或切换短语题目，在渲染完成后调用 `PhraseAudio.schedule(完整短语)`，延迟 1 秒播放；拼词引起的重绘不重新安排。
- 离题、切题、开始语音识别前调用 `PhraseAudio.stop()`，取消定时任务、停止音频并重置进度。
- 完整短语按钮调用 `PhraseAudio.playPhrase(原文)`；正确单词与已填入单词调用 `PhraseAudio.playWord(单词, 可选语境)`。所有播放共用一个音频元素，取消旧任务和旧音频，不叠音。
- 自动播放被限制时安静失败，保留清晰的手动按钮，不影响答题。首次主动点击后，在浏览器允许的情况下继续后续自动播放，不绕过浏览器策略。
- 渲染后调用 `PhraseAudio.fitCard(英文元素)`，按实际宽度适配字号，避免不合理换行、横向溢出或遮挡。
- 保留顶部课程与进度、答案槽、候选词、黄色可爱星星「我来读」、上一题/下一题和题号导航；手机竖屏尽量一屏完成。
- 选对单词沿用飞入动画并立即播放对应 MP3，保留已有星星及正确反馈，不增加等待或猫咪动画。
- 选错单词只抖动、短暂变红，不填入、不播放错误词、不扣奖励，允许立即重选。
- 已填入单词及完整短语均可无限重复点读，不改变拼词状态或重复增加奖励。
- 保留原有跟读识别、逐词红绿反馈、首次奖励和通关机制；不改变课程入口、导航或学习记录格式。
- 不清除或迁移已有学习记录、金币、家具、视频校准数据。
- 句子冒险和全文跟读继续使用原始教学视频，原播放与校准逻辑不因短语升级而改变。

## 公共背景生成记录

使用内置 imagegen 工具生成。此次消息未附参考图，因此按文字要求制作，未声称还原未收到的图片。核心提示词：温暖柔和的儿童英语教室氛围，几乎铺满画面的空白浅黄色圆角卡片，柔和日光和纸张质感，中央 75% 留白；无人物、动物、玩具、短语插画、文字、字母、数字、播放按钮、界面控件或水印。最终素材转为 WebP 保存于上述公共路径。

实际生成提示词（内置工具，非 CLI）：

> Use case: stylized-concept. Asset type: shared background image for a children's English phrase-learning card in a mobile web app. Create a clean, warm, gentle illustrated classroom atmosphere, a pale buttery yellow rounded rectangular blank card occupying almost the entire image with very generous empty central space for HTML text. Soft warm daylight, subtle cream and honey tones, very low visual contrast, cozy and refined, lightly textured paper with subtle rounded edges and gentle depth. Wide landscape 3:2 composition. No people, no teachers, no animals, no toys, no phrase-specific illustrations, no symbols, no English or any text, no letters, no numbers, no play buttons, no user interface controls, no watermark. The background must stay quiet and keep dark navy dynamic text clear over the central 75 percent. Generate a finished reusable background asset, not a screenshot of an app.
