# P35 内容修复 V1.19 · 定向验收

日期：2026-12-12。仅本地修改，未提交、推送 GitHub 或发布腾讯云 EdgeOne。

## 本次修改文件

- courses/P35/course.json、index.html：10句正文、14短语、稳定ID和迁移元数据，版本V1.19。
- courses/P35/video-config.json：保留原7段，按10句顺序共享引用，新增3段空时间。
- assets/course-ui/bootstrap.js：原始备份及一次性旧进度迁移。
- assets/course-ui/course.js：只为未设时间增加停播提示，不改拼图、识别或阈值。
- assets/video-calibration/tool.js：按主课文/稳定ID显示，兼容空时间及旧题号草稿迁移。
- scripts/import_video_calibration.py：完整10段导入、pending空值及首次设置范围输出。
- assets/audio/jenny-en-us/manifest.json及7份新MP3：四个短语、love/and/pencil。
- COURSE_TEMPLATE.md：CT-1.1.0完整性检查、完整文本先确认、共享课文源、迁移约定和当前完整配置。
- 本验收记录。

## 内容与资源

- 按用户核对的标准录入10句，顺序严格为：
  1. I have a blue toy car.
  2. I have a red toy boat.
  3. I have my toys.
  4. It's time to play.
  5. I love my car and boat.
  6. I have my book.
  7. I have a blue pencil.
  8. I have my homework.
  9. It's time to work.
  10. I put my toys away.
- 中文逐句按用户文本，末句更新为“我把玩具收起来。”。
- 短语保留原10项；my toys原本已存在，不重复。新增I love、my car and boat、a blue pencil、put my toys away，共14项。
- 新增4份短语MP3和3份去重词MP3（love、and、pencil），复用29份旧音频。总库36份：14短语、22单词。
- 固定Jenny / -15% / +0Hz / +0% / MP3，未切换音色或引入浏览器TTS回退。

## 时间轴及稳定ID

| 新题号 | 英文 | sentenceId | clipId | 公共时间 |
|---|---|---|---|---|
| 1 | I have a blue toy car. | p35-sentence-001 | p35-clip-001-take-1 | 12–16 |
| 2 | I have a red toy boat. | p35-sentence-002 | p35-clip-002-take-1 | 16–20 |
| 3 | I have my toys. | p35-sentence-008 | p35-clip-008-take-1 | null / null，待校准 |
| 4 | It's time to play. | p35-sentence-003 | p35-clip-003-take-1 | 22–24 |
| 5 | I love my car and boat. | p35-sentence-009 | p35-clip-009-take-1 | null / null，待校准 |
| 6 | I have my book. | p35-sentence-004 | p35-clip-004-take-1 | 35–39 |
| 7 | I have a blue pencil. | p35-sentence-010 | p35-clip-010-take-1 | null / null，待校准 |
| 8 | I have my homework. | p35-sentence-005 | p35-clip-005-take-1 | 42–46 |
| 9 | It's time to work. | p35-sentence-006 | p35-clip-006-take-1 | 46–48 |
| 10 | I put my toys away. | p35-sentence-007 | p35-clip-007-take-1 | 48.4–52.08 |

旧7段的ID、时间和状态均保持原值。两模块的clipId引用顺序完全相同。全部10段的制作状态仍为pending，其中新增3段没有句子边界，不编造时间；正常播放遇空时间会停止并提示待校准。

course.json的sentences/sentenceIds为唯一课文数据；两学习模块使用同一数组，校准面板按稳定ID读取这份英文。video-config.json内的text保留为导出及校验快照。

## 迁移测试

- 旧句索引到新句索引：0→0、1→1、2→3、3→5、4→7、5→8、6→9，应用到stage1和stage2的done/weak。
- Chrome隔离上下文预置旧24项全通过、weak、其他字段和家具，升级后仍完成24项、收入346，spent75、余额271保持；不把旧完成状态错误授予新3/5/7题。
- 原始JSON备份与输入逐字节一致；重复刷新不再次映射。短语旧0…9索引不动；其他课程key不变。
- 稳定ID草稿优先，不被旧sN草稿覆盖。旧s2迁到旧play片段（新第4题），不是新第3句。原p35-clips-v1原样保留；pN旧短语时间不迁入视频校准。
- 正式模式忽略全部本地校准草稿，仍读取公共时间。

## 实际 Chrome 验证

- 两模块逐项核对全部10个英文、中文和题号；全文侧栏10句，底部10题。
- 14道短语导航；新增4道完整短语自动MP3播放、词块拼接、重复点读不增加奖励、拼完启用朗读按钮通过。
- 新3/5/7句为空时间，进入及等待后不播放错误片段；已有play片段仍从22秒正常播放。
- 校准面板显示10题；新句空输入可打开、恢复、校验；共享草稿跨模块显示正确。
- 实际复制及下载完整10段JSON，三个未设时间保持null；导入器在隔离项目副本接收10段、保留pending空值、合并已保存段。
- 隔离副本将一条新句设为测试范围后，导入输出“待校准→测试范围”，其他两条仍为空；该测试范围没有写入真实P35配置。
- 浏览器无新增JavaScript或资源错误。

## 验证边界

未人工试听全部新增音频，未录入真人麦克风，也未新增或估算真实视频边界。识别算法、80%阈值、视觉及通关交互没有修改；不重复全站或无关课程测试。新增三句的视频播放须待真实校准完成后验收。

本地：http://127.0.0.1:8035/courses/P35/

校准：http://127.0.0.1:8035/courses/P35/?calibrate=1
