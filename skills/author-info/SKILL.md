---
name: author-info
description: 获取并输出作者个人信息（昵称、简介、邮箱、所在地、头像）、社交链接、代表作与打赏/赞助方式，并提供可复用的导航栏交互作者卡组件（About Me 悬浮卡）以及隐私政策/服务条款合规模板。当用户询问作者是谁、作者信息、联系方式、邮箱、GitHub、B站、小红书、博客、作者有哪些项目/作品、如何打赏、如何赞助、如何支持作者、打赏二维码、爱发电，或需要在 README 作者区、文档署名、落地页联系方式、关于页、程序关于对话框中插入作者 bio、作者介绍、作者卡片、完整作者介绍，或需要导航栏作者信息卡牌、关于我悬浮卡片、交互式作者名片、navbar author card、about-me panel 等可复用前端组件，或需要隐私政策、服务条款、legal modal 时使用。覆盖场景包括：获取作者基本信息、查作者 GitHub/社交链接、生成 README 作者区、生成落地页联系模块、生成打赏区块、生成纯文本名片、生成完整作者卡片、嵌入 interactive-card 交互组件、生成隐私政策与服务条款、更新/修改作者信息或打赏方式或头像。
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
| `data/card.json` | 导航栏交互作者卡（interactive-card）专用配置 |
| `data/legal.json` | 隐私政策 / 服务条款结构化文案（可参数化） |
| `data/schema.json` | 字段定义、类型、是否必填 |
| `data/resources/` | 头像、收款码等图片 |
| `templates/` | 可直接填充的输出模板 |
| `components/interactive-card/` | 可复用前端组件：导航栏 About Me 交互卡 |
| `components/author-info-sdk.js` | **统一对接 SDK**（插入其他项目用这个） |
| `components/parts/*` | **原子组件**（每板块一文件，见 `templates/component-rules.md`） |
| `templates/integration-sdk.md` | 对接接口说明（参数 / 槽位 / 后端注入） |
| `templates/component-rules.md` | **强制**：新板块必须原子化/组件化的规范 |

## 硬性规则

1. **永远以 `data/` 下最新 JSON 为准**，禁止使用记忆、对话历史或示例里的旧数据。
2. **路径解析**：JSON 中的图片路径（如 `data/resources/avatar.webp`）相对于 **skill 根目录**（即本 `SKILL.md` 所在目录）解析。Skill 可能安装在项目 `.cursor/skills/author-info/`、`.claude/skills/author-info/`、`.mimocode/skills/author-info/`，或用户全局目录 `~/.claude/skills/author-info/`、`~/.cursor/skills/author-info/`、`~/.config/mimocode/skills/author-info/` 等位置。读取时先定位 SKILL.md 所在目录，再拼相对路径，**禁止写死绝对路径或仓库布局路径**（如 `skills/author-info/data/...`）。
3. **只输出 `enabled: true` 的打赏方式**，并按 `priority` 升序。
4. **占位符/空值**：若 URL 含 `your-`、`example.com` 等占位模式，或字段为 `null`/空，**不得编造**；跳过该项并在结果里注明「缺失」。
5. **文件缺失**：若所需 JSON 不存在，明确告知用户缺哪个文件，引导其创建，不要静默跳过。
6. **双语**：`bio`/`location`/`description` 可能是字符串或 `{zh,en}` 对象；按用户语言取值，对象缺该语言时回退 `zh`，再回退另一语言。
7. **UI/板块必须原子化组件化（强制）**：任何新界面板块、任何升级都新建 `components/parts/<name>.js` 导出 `AuthorInfoParts.<name>`，由 `AuthorInfo.compose()` / `mountXxx` 挂载；**禁止**在 `index.html` 或 `app.js` 内联板块渲染。细则见 `templates/component-rules.md`。

## 读取策略（按需加载）

| 用户意图 | 读取 |
|----------|------|
| 基本信息 / 名片 / bio | `profile.json` |
| GitHub / 社交 / 链接 | `links.json` |
| 项目 / 作品 | `projects.json` |
| 打赏 / 赞助 / 二维码 | `donate.json` |
| README 作者区 / 完整卡片 / 落地页 | 上述全部 + 对应 `templates/` |
| 导航栏交互作者卡 / About Me 悬浮卡 | `data/card.json` + `components/interactive-card/` |
| 隐私政策 / 服务条款 / 法律弹窗 | `data/legal.json` + `templates/legal-modals.html` |
| 校验字段含义 | `data/schema.json` |
| 预览页切语言/主题 | 仓库根 `index.html` 右上角控制；组件支持 `lang` + light/dark |

## 输出工作流

1. 确认 skill 根目录，读取所需 JSON。
2. 选择模板或格式：
   - 纯文本名片 → `templates/text-card.md`（聊天/纯文本）
   - README 作者区 + 打赏 → `templates/readme-author.md`（文档署名区）
   - 仅打赏区块 → `templates/donate-block.md`
   - 完整作者卡片 → `templates/author-card.md`（**资料档案**：身份/链接/项目/打赏全量，适合 About/Profile）
   - 落地页联系模块（HTML）→ `templates/landing-contact.html`（**站点页脚**：品牌栏 + 探索 + 法律与联系 + 版权条；**不做 hero/console 区块**）
3. 用 JSON 中的**当前值**填充模板占位符（`{{...}}`），删掉未用到的可选块。
4. 交付时注明数据来源文件；不要在结果里保留 `{{` 占位符。
5. 若用户要**网页导航栏交互作者卡**，不要重写 UI：直接复用 `components/interactive-card/`（见下节）。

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
| 网页 / 落地页 contact 转化条 | HTML 片段 | **`landing-contact`** |
| 独立 About / Profile / 作者档案 | Markdown 资料卡 | **`author-card`** |
| 需要头像/收款码 | Markdown 图片嵌入或 HTML `<img>` | 对应模板 |

**author-card vs landing-contact**：前者是「作者档案」（信息全、可独立成页，含项目，暖纸质感资料表）；后者是「站点页脚」（品牌 / 探索 / 法律与联系 / 版权条，挂在落地页底部）。不要混用，也不要把页脚做成 hero 区块。

图片嵌入时路径保持 skill 相对路径；若输出目标不在 skill 内，提醒用户复制 `data/resources/` 或改为绝对/自托管路径。

## 交互作者卡组件（components/interactive-card）

来源：image-compression 项目导航栏「关于我」卡牌。已组件化，可直接嵌入任意站点。

| 文件 | 用途 |
|------|------|
| `components/interactive-card/interactive-card.css` | 样式（作用域 `.aic-*`，避免污染） |
| `components/interactive-card/interactive-card.js` | 行为 API：`AuthorInfoCard.mount` |
| `components/interactive-card/interactive-card.html` | 集成示例（注释版） |
| `components/interactive-card/assets/` | 图标（png 静态 / webp 悬停动画）与微信码 |
| `data/card.json` | 文案、邮箱分段、循环账号等配置 |

**能力**：悬停展开名片、邮箱分段高亮 + 下划线、四图标（微信/邮箱/网站/循环社交）悬停标签与点击复制、微信收款码浮层、B站/小红书/爱发电循环切换、名称闪光。

### 接入步骤

1. 拷贝 `components/interactive-card/` 到目标站点（或引用 skill 内路径）。
2. 引入 CSS/JS，准备 trigger 或内联容器。
3. 读取 `data/card.json`（或按站点改一份），调用：

```js
AuthorInfoCard.mount('#about-me-btn', config, {
  mode: 'popover',          // 或 'inline'
  base: 'skills/author-info/',  // avatar / wechat_qrcode 相对路径基准
  assetBase: 'skills/author-info/components/interactive-card/assets/',
  lang: 'zh',               // 或 'en'
  dark: false               // true 启用暗色卡
});
```

4. 文案与复制内容一律以 `data/card.json` 为准；社交循环项对应 `links.json` / `donate.json` URL 时不要双写，card.json 的 `copy` 填最终要复制的字符串。

### 与数据文件的关系

- `owner_name` / `description`：展示名与简介（也可回退 `profile.json` 的 `name` / `bio`）
- `email_display`：邮箱**装饰分段**（local + domain_user + suffix）；完整邮箱用 `copy.email`（可回退 `profile.json.email`）
- `cycle[]`：书本图标三态循环（小红书 / B站 / 爱发电），URL 权威源仍是 `links.json` / `donate.json`
- `wechat_qrcode`：回退 `donate.json` 中 wechat 的 `qrcode`

## 更新信息工作流

当用户说「更新作者信息 / 修改打赏方式 / 换头像 / 改邮箱 / 改链接」时：

1. **不要只记在对话里**。明确告知：需写入 `data/*.json` 才能持久生效。
2. 定位应改的文件：
   - 昵称/简介/邮箱/所在地/公司/头像 → `profile.json`
   - 社交或主页链接 → `links.json`
   - 打赏/收款码 → `donate.json` + 必要时替换 `data/resources/` 图片
   - 项目/作品 → `projects.json`
   - 交互卡文案/微信号/循环账号/邮箱分段 → `card.json`
   - 隐私政策 / 服务条款 → `legal.json`
3. 给出修改后的完整 JSON 片段或直接编辑该文件（若你有写权限）。
4. 同步更新 `last_updated`（`YYYY-MM-DD`）。
5. 若同一 URL 曾在多文件出现，只保留权威处（链接 → `links.json`，打赏 → `donate.json`）。

## 完整作者卡片（资料档案）

用户要「完整作者介绍 / 作者卡片 / 作者档案」时，使用 `templates/author-card.md`：

- 资料表：头像、昵称、简介、邮箱、所在地、公司
- 链接（`links.json`）
- **代表作**（`projects.json`，含简介）
- 打赏区块（`donate.json` 中 enabled 项）

落地页只要联系转化时，**不要用这套**，改用 `landing-contact.html`。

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
| 生成落地页联系方式模块 / 页尾联系条 | 套 `landing-contact.html`（站点页脚，含隐私/条款入口） |
| 生成隐私政策 / 服务条款 | 套 `legal-modals.html`，文案以 `legal.json` 为准 |
| 如何打赏作者 | 读 `donate.json`，只列 enabled 项 |
| 生成完整作者介绍 / 作者档案 | 套 `author-card.md`（含项目与打赏） |
| 把导航栏作者卡嵌到我的网页 | 复用 `components/interactive-card/` + `card.json` |
| 把作者页脚/卡片嵌到其他项目 | 用 `components/author-info-sdk.js`（见 `templates/integration-sdk.md`） |
| 更新我的支付宝二维码 | 指导改 `donate.json` + 替换资源图 |
| 作者有哪些项目 | 读 `projects.json` |
