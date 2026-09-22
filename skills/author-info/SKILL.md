---
name: author-info
description: 获取并输出作者个人信息（昵称、简介、邮箱、所在地、头像）、社交链接、代表作与打赏/赞助方式。当用户询问作者是谁、作者信息、联系方式、邮箱、GitHub、B站、小红书、博客、作者有哪些项目/作品、如何打赏、如何赞助、如何支持作者、打赏二维码、爱发电，或需要在 README 作者区、文档署名、落地页联系方式、关于页、程序关于对话框中插入作者 bio、作者介绍、作者卡片、完整作者介绍时使用。覆盖场景包括：获取作者基本信息、查作者 GitHub/社交链接、生成 README 作者区、生成落地页联系模块、生成打赏区块、生成纯文本名片、生成完整作者卡片、更新/修改作者信息或打赏方式或头像。
---

# author-info

从本 skill 的 `data/*.json` 读取作者信息，并按模板输出。功能保持单一：**只做读取与格式化输出，以及引导用户更新数据文件**。

## 数据文件（权威来源）

| 文件 | 职责 |
|------|------|
| `data/profile.json` | 姓名、简介、邮箱、所在地、公司、头像 |
| `data/links.json` | 社交与主页链接（唯一外链权威源，禁止与 projects 双写 URL） |
| `data/donate.json` | 打赏/赞助方式（含开关与优先级） |
| `data/projects.json` | 代表作 / 项目列表 |
| `data/schema.json` | 字段定义、类型、是否必填 |
| `data/resources/` | 头像、收款码等图片 |
| `templates/` | 可直接填充的输出模板 |

## 硬性规则

1. **永远以 `data/` 下最新 JSON 为准**，禁止使用记忆、对话历史或示例里的旧数据。
2. **路径解析**：JSON 中的图片路径（如 `data/resources/avatar.webp`）相对于 **skill 根目录**（即本 `SKILL.md` 所在目录）解析。Skill 可能安装在项目 `.cursor/skills/author-info/`、`.claude/skills/author-info/`、`.mimocode/skills/author-info/`，或用户全局目录 `~/.claude/skills/author-info/`、`~/.cursor/skills/author-info/`、`~/.config/mimocode/skills/author-info/` 等位置。读取时先定位 SKILL.md 所在目录，再拼相对路径，**禁止写死绝对路径或仓库布局路径**（如 `skills/author-info/data/...`）。
3. **只输出 `enabled: true` 的打赏方式**，并按 `priority` 升序。
4. **占位符/空值**：若 URL 含 `your-`、`example.com` 等占位模式，或字段为 `null`/空，**不得编造**；跳过该项并在结果里注明「缺失」。
5. **文件缺失**：若所需 JSON 不存在，明确告知用户缺哪个文件，引导其创建，不要静默跳过。
6. **双语**：`bio`/`location`/`description` 可能是字符串或 `{zh,en}` 对象；按用户语言取值，对象缺该语言时回退 `zh`，再回退另一语言。

## 读取策略（按需加载）

| 用户意图 | 读取 |
|----------|------|
| 基本信息 / 名片 / bio | `profile.json` |
| GitHub / 社交 / 链接 | `links.json` |
| 项目 / 作品 | `projects.json` |
| 打赏 / 赞助 / 二维码 | `donate.json` |
| README 作者区 / 完整卡片 / 落地页 | 上述全部 + 对应 `templates/` |
| 校验字段含义 | `data/schema.json` |

## 输出工作流

1. 确认 skill 根目录，读取所需 JSON。
2. 选择模板或格式：
   - 纯文本名片 → `templates/text-card.md`
   - README 作者区 + 打赏 → `templates/readme-author.md`
   - 仅打赏区块 → `templates/donate-block.md`
   - 落地页联系模块（HTML）→ `templates/landing-contact.html`
   - 完整作者卡片 → `templates/author-card.md`
3. 用 JSON 中的**当前值**填充模板占位符（`{{...}}`），删掉未用到的可选块。
4. 交付时注明数据来源文件；不要在结果里保留 `{{` 占位符。

## 模板占位符约定

```
{{name}} {{name_en}} {{bio_zh}} {{bio_en}} {{email}} {{location_zh}} {{location_en}}
{{company}} {{avatar_path}} {{avatar_fallback}}
{{#links}} ... {{/links}}          <!-- 按 priority 展开链接 -->
{{#projects}} ... {{/projects}}    <!-- 按 priority 展开项目 -->
{{#donate}} ... {{/donate}}        <!-- 仅 enabled:true，按 priority -->
```

展开时：链接用 `display_name` + `url`；打赏用 `display_name` + `url` 或 `qrcode` 图片。

## 输出格式选择

| 需求 | 格式 |
|------|------|
| 聊天里快速回答 | 纯文本 / Markdown 列表 |
| README / 文档 | Markdown（表格或模板） |
| 网页 / 落地页 | HTML 片段 |
| 需要头像/收款码 | Markdown 图片嵌入或 HTML `<img>` |

图片嵌入时路径保持 skill 相对路径；若输出目标不在 skill 内，提醒用户复制 `data/resources/` 或改为绝对/自托管路径。

## 更新信息工作流

当用户说「更新作者信息 / 修改打赏方式 / 换头像 / 改邮箱 / 改链接」时：

1. **不要只记在对话里**。明确告知：需写入 `data/*.json` 才能持久生效。
2. 定位应改的文件：
   - 昵称/简介/邮箱/所在地/公司/头像 → `profile.json`
   - 社交或主页链接 → `links.json`
   - 打赏/收款码 → `donate.json` + 必要时替换 `data/resources/` 图片
   - 项目/作品 → `projects.json`
3. 给出修改后的完整 JSON 片段或直接编辑该文件（若你有写权限）。
4. 同步更新 `last_updated`（`YYYY-MM-DD`）。
5. 若同一 URL 曾在多文件出现，只保留权威处（链接 → `links.json`，打赏 → `donate.json`）。

## 完整作者卡片（一键）

用户要「完整作者介绍 / 作者卡片」时，使用 `templates/author-card.md`，包含：

- 头像
- 姓名 + 简介 + 邮箱 + 所在地
- 社交链接（`links.json`）
- 代表作（`projects.json`）
- 打赏区块（`donate.json` 中 enabled 项）

## 错误处理

| 情况 | 行为 |
|------|------|
| JSON 缺失 | 指出路径，给出最小可用示例结构 |
| JSON 解析失败 | 指出语法问题行，不猜测内容 |
| 必填字段空 | 明确列出缺失字段 |
| 图片路径不存在 | 告知缺失文件，文本部分照常输出 |
| 全部打赏方式 `enabled: false` | 输出「当前未开启打赏」 |

## 典型指令

| 用户说 | 期望行为 |
|--------|----------|
| 获取作者基本信息 | 读 `profile.json`，纯文本/Markdown |
| 作者的 GitHub 是什么 | 读 `links.json`，给出 github 链接 |
| 在 README 里加作者区和打赏 | 读全部数据，套 `readme-author.md` |
| 生成落地页联系方式模块 | 套 `landing-contact.html` |
| 如何打赏作者 | 读 `donate.json`，只列 enabled 项 |
| 生成完整作者介绍 | 套 `author-card.md` |
| 更新我的支付宝二维码 | 指导改 `donate.json` + 替换资源图 |
| 作者有哪些项目 | 读 `projects.json` |
