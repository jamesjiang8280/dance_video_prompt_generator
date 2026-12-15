# 热舞提示词工坊 · Hot Dance Prompt Studio

一个完全离线、本地运行的 Web 前端：用 7 个选项卡，从 `hot-dance-prompt` skill 的动作、造型、舞台、镜头和平台库中选择，最后生成可直接复制的中英文提示词。

![结果页预览](preview-result.png)

## 运行

不需要安装、不需要构建、不需要联网。

- 直接双击 `index.html`
- 或双击 `start.bat`（Windows）

现代 Chrome / Edge / Firefox 均可。所有状态保存在浏览器 `localStorage`，刷新后仍在。

## 功能

- **7 步引导流程**：目标 → 气质 → 造型 → 舞台 → 镜头 → 动作 → 提示词。
- **视频 / 静态写真两种模式**：视频输出动作时间码；静态写真输出一个明确的舞蹈姿势。
- **平台适配**：Seedance、Kling、Hailuo / H3、Sora、Veo、Runway、Wan / Vidu、SD 1.5 / SDXL、Flux、Midjourney。
- **参考关系**：无参考图、首帧、尾帧、首尾帧、角色参考、多参考图；图片模型保留角色参考模式。
- **H3 模式**：T2VA、I2VA（首帧）、L2VA（尾帧）、FL2VA（首尾帧）、Ref2VA（角色参考 / 多参考图）。
- **多参考图**：人物、服装、场景、风格四个固定角色，可单独启用；未启用的角色继续使用造型和舞台选择。
- **参考图本地预览**：支持首帧、尾帧、首尾帧、角色参考和多参考图的多个本地槽位，不上传、不分析。
- **锁定与约束**：首帧/尾帧/首尾帧会锁定造型、场景、光线和构图；不可见动作、首帧坐姿不允许的站姿动作、需椅子但未选椅子舞的动作会自动禁用。
- **导演模板**：10 个一键组合，自动设置舞种、时长、BPM 和动作链。
- **中英双语结果**：按目标平台标记推荐语言；SD 单独输出 negative prompt，H3 输出 base 固定字段或 Ref2VA 六段字段，Midjourney 写入 `--ar` / `--style raw` / `--no`。
- **复制 / 下载 TXT**。
- **成人边界**：所有提示词以成年女性为主体；性感来自造型、眼神、律动与镜头，不写露骨、儿童化或非自愿内容。

## H3 参考模式

![H3 参考关系与多参考图界面](preview-h3-references.png)

| 选项 | H3 模式 | 说明 |
|---|---|---|
| 无参考图 | T2VA | 纯文字生成 |
| 参考图作首帧 | I2VA | 使用 `<Picture 1>` 作为开头 |
| 参考图作尾帧 | L2VA | 使用 `<Picture 1>` 作为结尾 |
| 参考图作首尾帧 | FL2VA | 使用 `Picture 1` / `Picture 2` 固定两端 |
| 参考图作角色参考 | Ref2VA | 单张人物参考，输出六段字段 |
| 多参考图 | Ref2VA | 人物 / 服装 / 场景 / 风格，可按角色启用 |

多参考图的 Picture 编号按启用顺序重排；例如只启用“服装、场景”时，它们会分别变成 `<Picture 1>` 和 `<Picture 2>`。刷新页面后图片预览会清空，需要重新选择。

## 数据规模

| 库 | 数量 |
|---|---:|
| 平台 | 10 |
| 舞种 | 8 |
| 辣度 / 表情 | 3 / 8 |
| 服装 / 发型 / 妆容 | 10 / 7 / 6 |
| 场景 / 灯光 / 色调 | 9 / 9 / 7 |
| 景别 / 机位 / 运镜 | 4 / 5 / 7 |
| 动作 | 35 |
| 静态姿势 / 起始姿态 | 12 / 7 |
| 导演模板 | 10 |
| 参考模式 / 多参考角色 | 7 / 4 |

## 文件结构

```text
hot-dance-prompt-builder/
├─ index.html                 界面结构
├─ start.bat                  Windows 一键打开
├─ preview-target.png         首页预览
├─ preview-result.png         结果页预览
├─ preview-h3-references.png  H3 参考关系与多参考图界面
├─ README.md
└─ assets/
   ├─ data.js                 所有选项库数据
   ├─ prompt-engine.js        平台格式化与提示词生成
   ├─ app.js                  交互、渲染、复制、下载
   └─ styles.css              视觉样式
```

## 修改自己的库

- **加动作 / 姿势 / 服装 / 场景**：编辑 `assets/data.js` 对应数组。每个选项都遵循固定字段，例如动作需要 `id` / `name` / `nameEn` / `desc` / `region` / `need` / `posture` / `chair` / `diff` / `phraseZh` / `phraseEn`。
- **改平台格式**：编辑 `assets/data.js` 的 `platforms`，以及 `assets/prompt-engine.js` 中的 `build*` 函数。
- **改动作时间码分配**：`assets/prompt-engine.js` 的 `timelineSegments()`。
- **改界面**：`assets/styles.css` 与 `assets/app.js`。

## 验证

- Node 回归：4,176 组「平台 × 参考模式 × 景别 × 舞种 × 时长」生成测试，0 失败。
- Chrome 无头交互测试：视频/静态切换、平台切换、动作上限、景别过滤、H3 首帧/尾帧/首尾帧/角色参考/多参考图、多参考角色重排、上传预览、角色参考解锁、椅子舞、localStorage，全部通过，控制台 0 异常。
- 移动端 390px 设备模拟：无横向溢出，步骤标签自动居中。

## 来源与边界

选项与提示词结构提炼自 `hot-dance-prompt` skill 的 5 个参考库（动作、造型舞台、平台模板、完整示例、来源记录）。本工具只生成提示词，不生成图片或视频，也不保证任何模型的具体生成结果；请使用自己拥有或已获授权的参考图，并在发布 AI 生成内容时遵守目标平台规则。
