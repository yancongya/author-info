# Author Info Skill

用于存储和检索作者信息的 Agent Skill：昵称、简介、联系方式、社交链接、代表作、打赏方式，以及隐私政策 / 服务条款。

[![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

---

## 设计原则

**manifest 是入口，JSON 存事实，MD 存长文本，specs 是输出约束，blueprints 是可选结构，视觉跟随宿主项目。**

- `manifest.json`：统一声明数据集、长文本、specs、blueprints、组件与预览视图；
- `data/*.json`：作者事实与绑定（`@ref` / `link_ref` / `donate_ref`），只在这里维护；
- `data/content/*.md`：bio、项目介绍、法律条款等长文本；
- `specs/*.md`：每种输出必须包含什么、语义与验收标准；
- `blueprints/*.md`：可选的区块与槽位参考，不含视觉；
- `components/`：**准入制可复用交互组件**——只收交互 / 状态复杂、值得复用的 UI，目前是导航栏作者信息交互弹窗。

除此之外，仓库**不提供固定的页脚、作者档案卡、法律弹窗或 Markdown 模板**。这些输出按 `specs/` 现场生成，避免一套模板约束所有站点设计。`blueprints/` 只给结构，不给配色、字体或 CSS；新增交互组件前先看 `specs/components.md`。

### 为什么没有固定模板

固定页脚 / 卡片模板会把配色、字体、间距、DOM 结构一起锁死，插进不同项目还要先和宿主样式打架。这个 skill 固定的是**信息与规范**，不是**版式**：

- 页脚必须有哪些信息、如何标注、如何验收 → `specs/footer.md`（结构参考 `blueprints/footer.md`）
- 作者档案必须包含什么 → `specs/author-card.md`（结构参考 `blueprints/author-card.md`）
- README / 纯文本 / 打赏的字段顺序 → 对应 spec
- 交互卡因为交互复杂、设计特殊，保留为可复用组件（准入规则见 `specs/components.md`）

---

## 功能

- 查询作者基本信息、社交链接、项目作品
- 按 spec 生成 README 作者区、落地页页脚、纯文本名片、打赏区块、完整作者档案
- 按 spec 生成隐私政策 / 服务条款弹窗
- 复用准入的交互组件（当前：导航栏作者卡）
- 按 `specs/components.md` 接纳新的可复用交互组件
- 引导更新数据文件（改邮箱 / 链接 / 收款码等）

---

## 目录结构

```text
.                            # 仓库根目录 = skill 根目录（SKILL.md 就在这一层）
├── SKILL.md                 # Skill 定义（触发 + 工作流）
├── manifest.json            # 唯一入口：数据集 / 内容 / specs / blueprints / 组件
├── data/                    # 唯一权威数据
│   ├── profile.json         # 作者事实：姓名、简介、邮箱、所在地、头像
│   ├── site.json            # 站点 / 品牌 / 产品上下文
│   ├── links.json           # 社交与主页链接（外链唯一权威源）
│   ├── donate.json          # 打赏方式（enabled + priority）
│   ├── projects.json        # 代表作索引：link_ref + content
│   ├── card.json / legal.json
│   ├── schemas/            # 按数据集拆分的 JSON Schema（common.json 存共享定义）
│   ├── content/             # 长文本 Markdown（projects/*.md，预留 legal/*.md）
│   └── resources/           # avatar、收款码图片
├── specs/                   # 输出契约：必含信息 / 语义 / 无障碍 / 验收
│   ├── components.md        # 组件准入：什么样的交互组件可以复用
│   ├── footer.md
│   ├── author-card.md
│   ├── interactive-card.md
│   ├── legal-modals.md
│   ├── readme-author.md
│   ├── text-card.md
│   └── donate-block.md
├── blueprints/              # 结构蓝图：区块 / 槽位 / 必填字段，不含视觉
├── components/
│   ├── README.md            # 组件登记表与新增步骤
│   └── interactive-card/    # 当前准入组件（导航栏 About Me 弹窗）
├── locales/                 # MiMo Desktop Plugins 展示文案（zh-CN / en-US）
├── preview/                 # 本地预览控制台（dev-only，不分发）
│   ├── lib/                 # SDK 分层：core / refs / content / texts / api
│   └── parts/               # 各预览板块
├── webui/                   # 本地数据编辑台（dev-only，不分发）
│   ├── lib/                 # HTTP 封装 + 数据集元信息 / 路径读写
│   └── preview-frame.html   # 复用 preview 的实时预览 iframe
├── scripts/                 # 校验、测试、本地服务器
│   └── lib/                 # schema 校验器、数据规则、结构检查
└── README.md / README_EN.md / LICENSE / package.json
```

---

## 使用指南

### 1. 获取本 Skill

- **克隆 / Fork 本仓库即可**：仓库根目录就是 skill 根目录，直接包含 `SKILL.md`
- 也可用 SkillDo `link-local` 把本仓库链接为实时源，改动即时同步到所有已分发的 Agent
- 可选：用 [skills-npm](https://github.com/antfu/skills-npm) 之类工具做目录链接（以该工具实际支持为准）

### 2. 修改作者信息

编辑仓库根目录下的 `data/`：

| 文件 | 改什么 |
|------|--------|
| `profile.json` | 昵称、简介、邮箱、所在地、公司、头像 |
| `site.json` | 品牌 / 产品 / 域名 / 站点联系人 / tagline |
| `links.json` | GitHub、B站、小红书等链接 |
| `donate.json` | 支付宝、微信、爱发电等打赏方式 |
| `projects.json` | 代表作索引；长描述在 `content/projects/*.md` |
| `card.json` | 交互作者卡文案 / 循环账号 / 邮箱分段（用 `@ref` 引用） |
| `legal.json` | 隐私政策 / 服务条款结构化文案 |
| `resources/` | 头像、收款码图片 |

约定：

- key 使用 **英文 snake_case**，展示名放 `display_name`
- 同一 URL **不要**在多个文件双写；用 `@ref` / `link_ref` / `donate_ref` 指向权威处
- 不要保留 `your-username` 之类占位符；未使用的打赏渠道直接删除或 `enabled: false`
- 修改后更新对应文件的 `last_updated`

字段细节见 `data/schemas/`，交互卡配置见 `components/interactive-card/card.schema.json`。

### 3. 安装到 Agent / IDE

**整个仓库目录就是 skill 根目录**（`SKILL.md` 位于仓库根）。把仓库目录命名为 `author-info` 后整体放到 skills 扫描路径下即可：

| 环境 | 位置（示例） |
|------|----------------|
| Claude Code（用户） | `~/.claude/skills/author-info/` |
| Claude Code（项目） | `<project>/.claude/skills/author-info/` |
| Cursor（用户） | `~/.cursor/skills/author-info/` |
| Cursor（项目） | `<project>/.cursor/skills/author-info/` |
| MiMo Desktop（用户） | `~/.config/mimocode/skills/author-info/` |
| MiMo Desktop（项目） | `<project>/.mimocode/skills/author-info/` |
| Windsurf / 其他 | 该工具的 skills 目录下的 `author-info/` |

Windows 上用户目录一般在 `C:\Users\<你>\`。部分工具也可能读取 `%APPDATA%` 下的配置目录，以该工具文档为准。

安装后路径规则：JSON 里的图片路径（如 `data/resources/avatar.webp`）**相对 skill 根目录**解析，不依赖仓库外层目录名。

### 4. 开始使用

在对话里直接说：

- 「获取作者的基本信息」
- 「作者的 GitHub 是什么」
- 「在 README 里加作者区和打赏」
- 「生成落地页联系方式模块」
- 「设计一个页脚，跟我的站点风格一致」
- 「生成完整作者介绍」
- 「如何打赏作者」
- 「更新我的支付宝二维码」

| 用户指令 | Agent 行为 |
|----------|------------|
| 获取作者基本信息 | 读 `profile.json`，按 `specs/text-card.md` 输出 |
| 作者的 GitHub 是什么 | 读 `links.json`，给出对应链接 |
| 在 README 里加作者区和打赏 | 读数据 + `specs/readme-author.md`，生成 Markdown |
| 生成落地页联系方式模块 | 读数据 + `specs/footer.md`，按站点设计生成 |
| 设计一个新的页脚 | 只读 `specs/footer.md` + 数据，按宿主设计系统生成 |
| 如何打赏作者 | 读 `donate.json`，只列 `enabled: true` |
| 生成完整作者介绍 | 读数据 + `specs/author-card.md`，生成档案 |
| 更新我的支付宝二维码 | 改 `donate.json` + 替换 `resources/` 图片 |
| 作者有哪些项目 | 读 `projects.json` |

---

## 输出契约（specs）

| 契约 | 适用输出 | 关键约束 |
|------|----------|----------|
| `components.md` | 组件准入（元契约） | 只收行为复杂的组件；纯视觉走现场生成 |
| `footer.md` | 站点页脚 | 品牌 / 探索 / 法律与联系 / 打赏 / 版权；深浅色对比、移动端、键盘 |
| `author-card.md` | 作者档案 | 身份 / 简介 / 资料表 / 链接 / 项目 / 打赏 / 来源 |
| `interactive-card.md` | 导航栏 About Me 弹窗 | 交互、复制反馈、Esc、触屏、无障碍 |
| `legal-modals.md` | 隐私政策 / 服务条款 | 原生 dialog、焦点、滚动、真实文案 |
| `readme-author.md` | README 作者区 | 字段顺序、图片路径、只列启用的打赏 |
| `text-card.md` | 纯文本名片 | 只输出有值字段 |
| `donate-block.md` | 打赏区块 | enabled + priority，二维码可扫 |

每份 spec 都带验收清单；网页输出完成后按清单自查。

---

## 校验

`npm run check` 是可执行门禁，改完 `data/`、`specs/` 或 `components/` 后必须跑：

| 命令 | 检查内容 |
|------|----------|
| `npm run check:structure` | 必需文件、JSON 解析、图片路径、水印、文档路径、组件目录 |
| `npm run check:data` | schema 类型 / 必填、日期、URL、priority 唯一、打赏可用性、交互卡 copy 同步 |
| `npm run check:specs` | 每份契约有标题与验收清单、已在索引登记、SKILL 引用有效 |

```bash
npm run check
```

---

## 可复用组件

`components/` 采用准入制：只放交互 / 行为复杂、值得复用的组件，规则见 `specs/components.md`。目前登记了 `interactive-card`（源自导航栏「关于我」卡牌：悬停展开、邮箱分段下划线、图标复制、社交三态循环、微信码浮层）。

```js
AuthorInfoCard.mount('#about-me-btn', config, {
  mode: 'popover',
  base: '/author-info/',
  assetBase: '/author-info/components/interactive-card/assets/',
  lang: 'zh'
});
```

`config` 来自 `data/card.json`。完整说明见 `components/interactive-card/README.md`，交互验收见 `specs/interactive-card.md`。

要新增交互组件：先过 `specs/components.md` 的准入标准，再按 `components/README.md` 建目录、写 spec、登记，`npm run check` 会自动校验组件是否齐全。

---

## 预览与编辑

本地预览控制台在 `preview/`，数据编辑台在 `webui/`，两者都只用于维护者检查 / 修改 `data/`，**不是输出模板，也不随 skill 分发**。

```bash
python scripts/serve.py 8099
# 预览 http://127.0.0.1:8099/preview/index.html
# 编辑 http://127.0.0.1:8099/webui/index.html
```

预览包含总览、交互卡、资料档案、页脚、文本、README、数据状态七个面板，可切换中 / EN、深 / 浅。面板从 `data/*.json` 现场读取；SDK 分层在 `preview/lib/`，板块在 `preview/parts/`，两者都是预览专用代码，不要复制到宿主项目。

编辑台按 `manifest.datasets` 加载全部数据集，在预览画布上直接双击文字改内容、单击头像 / 二维码换图，保存直接写回 `data/*.json`；增删条目等结构调整用右上角原始 JSON 抽屉。保存后可调用 `node scripts/validate-data.mjs` 校验。写接口只接受本机来源和 manifest 白名单内的文件，只用于本地维护。详见 `webui/README.md`。

组件自身的示例页仍在 `components/interactive-card/interactive-card.html`。

---

## 当前作者（示例数据）

以 `data/` 中 JSON 为准。当前配置：

- **昵称**: 烟囱鸭
- **简介**: 一个做动画的
- **邮箱**: 2655283737@qq.com
- **GitHub**: [yancongya](https://github.com/yancongya)

---

## English Version

See [README_EN.md](README_EN.md).

---

## License

MIT License © 2024 [Tycon](https://github.com/yancongya)
