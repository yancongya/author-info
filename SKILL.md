---
name: author-info
description: 获取并输出作者个人信息（昵称、简介、邮箱、所在地、头像）、社交链接、代表作与打赏/赞助方式，并按 specs 内容契约生成 README 作者区、纯文本名片、落地页页脚、作者档案、打赏区块、隐私政策/服务条款等输出；组件目录采用准入制，当前准入组件是导航栏作者信息交互弹窗（About Me 悬浮卡），新的交互性复用组件按 specs/components.md 接纳。当用户询问作者是谁、作者信息、联系方式、邮箱、GitHub、B站、小红书、博客、作者有哪些项目/作品、如何打赏、如何赞助、如何支持作者、打赏二维码、爱发电，或需要在 README 作者区、文档署名、落地页联系方式、关于页、程序关于对话框中插入作者 bio、作者介绍、作者卡片、完整作者介绍，或需要导航栏作者信息卡牌、关于我悬浮卡片、交互式作者名片、navbar author card、about-me panel，或需要隐私政策、服务条款、legal modal 时使用。覆盖场景包括：获取作者基本信息、查作者 GitHub/社交链接、生成 README 作者区、生成落地页联系模块、生成打赏区块、生成纯文本名片、生成完整作者卡片、嵌入 interactive-card 交互组件、新增可复用交互组件、生成隐私政策与服务条款、更新/修改作者信息或打赏方式或头像。
---

# author-info

从本 skill 的 `manifest.json` 找到数据、内容、契约与组件入口，读 `data/*.json` 的事实与 `data/content/*.md` 的长文本，先读 `specs/` 的对应契约，再按目标项目现场生成输出。

**可复用交互组件**放在 `components/`（准入制，当前为 `interactive-card/`）。页脚、作者档案、README、纯文本、打赏、法律弹窗都不提供固定视觉模板；只做静态皮肤的也不进组件。`blueprints/` 只给区块与槽位，不给视觉。

## 入口与数据（权威来源）

| 路径 | 职责 |
|------|------|
| `manifest.json` | **唯一入口**：数据集、长文本模板、specs、blueprints、组件、预览视图 |
| `data/profile.json` | 作者事实：姓名、简介、邮箱、所在地、公司、头像 |
| `data/site.json` | 站点 / 品牌 / 产品上下文：品牌名、域名、站点联系人、tagline |
| `data/links.json` | 社交与主页链接（URL 权威源） |
| `data/donate.json` | 打赏/赞助方式（含开关与优先级） |
| `data/projects.json` | 代表作索引：`link_ref` 指向 `links.json`，`content` 指向 Markdown |
| `data/card.json` | 交互作者卡配置：`identity` / `copy` 用 `@ref` 引用其他数据 |
| `data/legal.json` | 隐私政策 / 服务条款结构化文案；产品名与联系人用 `@ref` |
| `data/content/` | 长文本 Markdown：`projects/<id>.<lang>.md`、预留 `legal/<doc>.<lang>.md` |
| `data/schemas/` | 按数据集拆分的 JSON Schema；`common.json` 存共享定义 |
| `data/resources/` | 头像、收款码等图片 |
| `locales/` | Skill 自身的多语言展示元数据（`zh-CN.json` / `en-US.json`） |
| `specs/` | **输出契约**：必含信息、语义、无障碍、验收标准；不规定视觉 |
| `blueprints/` | **结构蓝图**：区块顺序、槽位、必填字段；不含视觉 |
| `specs/components.md` | **组件准入契约**：何时允许新增可复用交互组件 |
| `components/` | **准入制可复用交互组件**（当前：`interactive-card/`） |
| `components/README.md` | 组件登记表与新增步骤 |
| `components/interactive-card/` | 导航栏 About Me 交互弹窗 |

### 数据绑定

- 字符串以 `@` 开头表示引用，例如 `@profile.name`、`@site.contact.email`、`@donate.wechat.qrcode`。
- `projects.*.link_ref` 指向 `links.json` 的 key；`url` / `name` 可省略。
- `card.cycle[]` 可用 `link_ref` / `donate_ref` 派生复制内容，不要双写 URL。
- 引用必须能解析；`npm run check` 会报错。组件挂载时传 `options.data` 自动解析。


### 输出契约索引

| 用户要什么 | 读哪份 spec |
|------------|-------------|
| 站点页脚 / 落地页联系模块 | `specs/footer.md` |
| 作者档案 / About / Profile | `specs/author-card.md` |
| 导航栏作者信息交互弹窗 | `specs/interactive-card.md` |
| 隐私政策 / 服务条款弹窗 | `specs/legal-modals.md` |
| README 作者区 | `specs/readme-author.md` |
| 纯文本名片 | `specs/text-card.md` |
| 打赏区块 | `specs/donate-block.md` |

## 硬性规则

1. **永远以 `data/` 下最新 JSON 为准**，禁止使用记忆、对话历史或示例里的旧数据。
2. **路径解析**：JSON 中的图片路径（如 `data/resources/avatar.webp`）相对于 **skill 根目录**（即本 `SKILL.md` 所在目录）解析。Skill 可能安装在项目 `.cursor/skills/author-info/`、`.claude/skills/author-info/`、`.agents/skills/author-info/`、`.mimocode/skills/author-info/`，或用户全局目录 `~/.claude/skills/author-info/`、`~/.cursor/skills/author-info/`、`~/.agents/skills/author-info/`、`~/.config/mimocode/skills/author-info/` 等位置。读取时先定位 SKILL.md 所在目录，再拼相对路径，**禁止写死绝对路径或依赖仓库外层目录**。
3. **只输出 `enabled: true` 的打赏方式**，并按 `priority` 升序。
4. **占位符/空值**：若 URL 含 `your-`、`example.com` 等占位模式，或字段为 `null`/空，**不得编造**；跳过该项并在结果里注明「缺失」。
5. **文件缺失**：若所需 JSON 不存在，明确告知用户缺哪个文件，引导其创建，不要静默跳过。
6. **双语**：`bio`/`location`/`description` 可能是字符串或 `{zh,en}` 对象；按用户语言取值，对象缺该语言时回退 `zh`，再回退另一语言。
7. **网页输出默认现场设计（强制）**：页脚、作者档案、法律弹窗等网页输出，先读 `specs/` + `data/`，再按宿主设计系统生成；**禁止**套用固定页脚/卡片/弹窗模板，也禁止把某一套配色、字体、间距当成默认答案。
8. **组件准入**：`components/` 只放交互 / 状态 / 无障碍复杂到 spec 描述不清的组件；每个组件必须有 `README.md`、可运行 demo、`specs/<name>.md`，并在 `components/README.md` 登记。纯视觉排版不进组件。
9. **不要重新引入 `templates/` 或 `patterns/`**：固定输出模板和皮肤不再维护；交互卡等准入组件是唯一例外，新增前先读 `specs/components.md`。

## 读取策略（按需加载）

| 用户意图 | 读取 |
|----------|------|
| 不确定有哪些数据 / 输出面 | `manifest.json` |
| 基本信息 / 名片 / bio | `profile.json`（详细 bio 可读 `data/content/bio.<lang>.md`） |
| 站点品牌 / 产品 / 域名 | `site.json` |
| GitHub / 社交 / 链接 | `links.json` |
| 项目 / 作品 | `projects.json` + `data/content/projects/*.md` |
| 打赏 / 赞助 / 二维码 | `donate.json` |
| 站点页脚 / 落地页联系模块 | 上述数据 + `specs/footer.md`（结构可参考 `blueprints/footer.md`） |
| 作者档案 / 完整作者介绍 | 上述数据 + `specs/author-card.md`（结构可参考 `blueprints/author-card.md`） |
| README 作者区 | 上述数据 + `specs/readme-author.md`（结构可参考 `blueprints/readme-author.md`） |
| 纯文本名片 | `profile.json` + `links.json` + `donate.json` + `specs/text-card.md` |
| 单独打赏区块 | `donate.json` + `specs/donate-block.md` |
| 隐私政策 / 服务条款 / 法律弹窗 | `data/legal.json` + `specs/legal-modals.md` |
| 导航栏交互作者卡 / About Me 悬浮卡 | `data/card.json` + `specs/interactive-card.md` + `components/interactive-card/` + `card.schema.json` |
| 新增 / 复用交互性强的组件 | `specs/components.md` + `components/README.md` |
| 校验字段含义 | `data/schemas/<key>.json` + `components/interactive-card/card.schema.json` |

## 输出工作流

1. 确认 skill 根目录，读取 `manifest.json` 和所需 JSON；长文本按 `manifest.content` 模板加载。
2. 选择对应的 `specs/<surface>.md`，把「必含信息」当作硬性清单；需要结构参考时再读 `blueprints/`。
3. 判断输出性质：
   - **纯文本 / Markdown**：按 spec 的字段与顺序生成，直接交付；不输出 `{{...}}`。
   - **网页（HTML/CSS/JS）**：先观察宿主项目的设计系统（CSS 变量、字体、间距、圆角、主题、组件），再现场生成结构、样式和交互。宿主没有设计系统时，给出最小可维护方案并说明 tokens。
   - **交互作者卡**：不要重写 UI，直接复用 `components/interactive-card/`，按 `specs/interactive-card.md` 验收。
   - **新增可复用交互组件**：先过 `specs/components.md` 的准入标准，再按 `components/README.md` 建目录、写 spec、登记；只做静态皮肤的不建组件。
4. 用 JSON 中的**当前值**填充内容；删除缺失字段，不写「暂无」。
5. 交付时注明数据来源文件与采用的 spec；不要在结果里保留 `{{` 占位符。
6. 网页输出完成后，按 spec 的验收清单自查（信息齐全、深浅色对比、键盘操作、手机端无溢出）。
7. 维护本仓库（改 `data/`、`specs/`、`components/`）后运行 `npm run check`：结构 + 数据 schema/一致性 + spec 完整性。

## 输出格式选择

| 需求 | 格式 | 约束 |
|------|------|------|
| 聊天里快速回答 | 纯文本 / Markdown 列表 | `specs/text-card.md` |
| README / 文档 | Markdown | `specs/readme-author.md` |
| 网页 / 落地页页脚 | HTML / CSS | `specs/footer.md`，现场设计 |
| 独立 About / Profile / 作者档案 | Markdown 或 HTML | `specs/author-card.md` |
| 仅打赏区块 | Markdown / HTML | `specs/donate-block.md` |
| 隐私政策 / 服务条款 | HTML 弹窗或 Markdown | `specs/legal-modals.md` |
| 导航栏交互作者卡 | 组件 | `components/interactive-card/` + `specs/interactive-card.md` |
| 交互性强的复用组件 | 组件 | 先读 `specs/components.md`，在 `components/` 下维护 |

**author-card vs 站点页脚**：前者是「作者档案」（信息全、可独立成页，含项目）；后者是「站点页脚」（品牌 / 探索 / 法律与联系 / 版权条，挂在落地页底部）。不要混用，也不要把页脚做成 hero 区块。

图片嵌入时路径保持 skill 相对路径；若输出目标不在 skill 内，提醒用户复制 `data/resources/` 或改为自托管路径。

## 可复用组件

`components/` 采用准入制：只放交互 / 行为复杂、值得复用的组件，规则见 `specs/components.md`。当前只有 `interactive-card`，接入细节看 `components/interactive-card/README.md`，配置契约看 `card.schema.json`。

- 挂载：`AuthorInfoCard.mount(target, config, { mode, base, assetBase, lang, dark, data })`
- 数据：传 `data` 时自动解析 `@ref` / `link_ref` / `donate_ref`，旧版 config 直接可用
- 资源：图标按 `assetBase + <icon>.png|.webp` 解析；头像与二维码走 `base`
- 验收：交互与无障碍以 `specs/interactive-card.md` 为准，不要重写 UI

## 更新信息工作流

当用户说「更新作者信息 / 修改打赏方式 / 换头像 / 改邮箱 / 改链接」时：

1. **不要只记在对话里**。明确告知：需写入 `data/*.json` 才能持久生效。
2. 定位应改的文件：
   - 昵称/简介/邮箱/所在地/公司/头像 → `profile.json`
   - 品牌 / 产品 / 域名 / 站点联系人 → `site.json`
   - 社交或主页链接 → `links.json`
   - 打赏/收款码 → `donate.json` + 必要时替换 `data/resources/` 图片
   - 项目/作品 → `projects.json`（长描述改 `data/content/projects/*.md`）
   - 交互卡文案/微信号/循环账号/邮箱分段 → `card.json`
   - 隐私政策 / 服务条款 → `legal.json`（正文后续迁 `data/content/legal/`）
3. 给出修改后的完整 JSON 片段或直接编辑该文件（若你有写权限）。在本仓库本地维护时，可用 `python scripts/serve.py` 启动 `webui/index.html` 编辑台：在预览画布上直接改文字 / 换图、原始 JSON 处理结构、保存后自动校验（dev-only，见 `webui/README.md`）。
4. 同步更新 `last_updated`（`YYYY-MM-DD`）。
5. 若同一 URL 曾在多文件出现，只保留权威处（链接 → `links.json`，打赏 → `donate.json`）。

## 错误处理

| 情况 | 行为 |
|------|------|
| JSON 缺失 | 指出路径，给出最小可用示例结构 |
| JSON 解析失败 | 指出语法问题行，不猜测内容 |
| 必填字段空 | 明确列出缺失字段 |
| 图片路径不存在 | 告知缺失文件，文本部分照常输出 |
| 全部打赏方式 `enabled: false` | 输出「当前未开启打赏」 |
| 宿主没有设计系统 | 给出最小 token 方案，说明可替换点，不硬套一套皮肤 |
| 用户要求「用现成样式」 | 仓库不再提供固定皮肤；按 spec 生成一版，并说明可调整的 tokens |

## 典型指令

| 用户说 | 期望行为 |
|--------|----------|
| 获取作者基本信息 | 读 `profile.json`，按 `specs/text-card.md` 输出 |
| 作者的 GitHub 是什么 | 读 `links.json`，给出 github 链接 |
| 在 README 里加作者区和打赏 | 读全部数据 + `specs/readme-author.md`，生成 Markdown |
| 生成落地页联系方式模块 / 页尾联系条 | 读 `specs/footer.md` + 数据，按站点设计现场生成 |
| 设计一个新的页脚（不要现成模板） | 只读 `specs/footer.md` + 数据，按宿主设计系统生成 |
| 生成隐私政策 / 服务条款 | 读 `data/legal.json` + `specs/legal-modals.md`，生成弹窗或 Markdown |
| 如何打赏作者 | 读 `donate.json`，只列 enabled 项 |
| 生成完整作者介绍 / 作者档案 | 读 `specs/author-card.md` + 数据，生成档案 |
| 把导航栏作者卡嵌到我的网页 | 复用 `components/interactive-card/` + `card.json` |
| 加一个交互性很强的复用组件 | 读 `specs/components.md`，准入后建 `components/<name>/` + `specs/<name>.md` |
| 更新我的支付宝二维码 | 指导改 `donate.json` + 替换资源图 |
| 作者有哪些项目 | 读 `projects.json` |
