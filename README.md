# Author Info Skill

用于存储和检索作者信息的 Agent Skill：昵称、简介、联系方式、社交链接、代表作、打赏方式。

[![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

---

## 痛点

- 写 README 需要反复复制作者联系方式
- 落地页 / 关于页要展示作者与打赏信息
- 多处粘贴容易过期、不一致

本 Skill 将作者信息集中在 `data/*.json`，Agent 按模板输出，**永远以数据文件为准**。

---

## 功能

- 查询作者基本信息、社交链接、项目作品
- 生成 README 作者区、落地页联系模块、纯文本名片、打赏区块、完整作者卡片
- 引导更新数据文件（改邮箱 / 链接 / 收款码等）

---

## 目录结构

```text
.                            # 仓库根目录 = skill 根目录（SKILL.md 就在这一层）
├── SKILL.md                 # Skill 定义（触发 + 工作流）
├── data/                    # 唯一权威数据
│   ├── profile.json         # 姓名、简介、邮箱、所在地、头像
│   ├── links.json           # 社交与主页链接（外链唯一权威源）
│   ├── donate.json          # 打赏方式（enabled + priority）
│   ├── projects.json        # 代表作列表
│   ├── card.json / legal.json / schema.json
│   └── resources/           # avatar、收款码图片
├── templates/               # 输出模板（text-card / readme-author / landing-contact / ...）
├── components/              # author-info-sdk.js / parts/ / interactive-card/
├── locales/                 # MiMo Desktop Plugins 展示文案（zh-CN / en-US）
├── demo/                    # 可选静态预览页，不参与 Skill 加载，可删
│   └── index.html / app.js / styles.css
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
| `links.json` | GitHub、B站、小红书等链接 |
| `donate.json` | 支付宝、微信、爱发电等打赏方式 |
| `projects.json` | 代表作 / 项目 |
| `card.json` | 交互作者卡文案 / 循环账号 / 邮箱分段 |
| `legal.json` | 隐私政策 / 服务条款结构化文案 |
| `resources/` | 头像、收款码图片 |

约定：

- key 使用 **英文 snake_case**，展示名放 `display_name`
- 同一 URL **不要**在多个文件双写
- 不要保留 `your-username` 之类占位符；未使用的打赏渠道直接删除或 `enabled: false`
- 修改后更新对应文件的 `last_updated`

字段细节见 `data/schema.json`。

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

> 仓库根即 skill 根：`data/`、`templates/`、`components/`、`locales/` 与 `SKILL.md` 同级；`demo/` 只是预览页，可删。

Windows 上用户目录一般在 `C:\Users\<你>\`。部分工具也可能读取 `%APPDATA%` 下的配置目录，以该工具文档为准。

安装后路径规则：JSON 里的图片路径（如 `data/resources/avatar.webp`）**相对 skill 根目录**解析，不依赖仓库外层目录名。

### 4. 开始使用

在对话里直接说：

- 「获取作者的基本信息」
- 「作者的 GitHub 是什么」
- 「在 README 里加作者区和打赏」
- 「生成落地页联系方式模块」
- 「生成完整作者介绍」
- 「如何打赏作者」
- 「更新我的支付宝二维码」

| 用户指令 | Agent 行为 |
|----------|------------|
| 获取作者基本信息 | 读 `profile.json`，输出名片 |
| 作者的 GitHub 是什么 | 读 `links.json`，给出对应链接 |
| 在 README 里加作者区和打赏 | 套 `templates/readme-author.md` |
| 生成落地页联系方式模块 | 套 `landing-contact.html`（站点页脚） |
| 如何打赏作者 | 读 `donate.json`，只列 `enabled: true` |
| 生成完整作者介绍 | 套 `templates/author-card.md`（资料档案，含项目） |
| 更新我的支付宝二维码 | 改 `donate.json` + 替换 `resources/` 图片 |
| 作者有哪些项目 | 读 `projects.json` |

---

## 交互作者卡组件

`components/interactive-card/` 是从导航栏「关于我」卡牌组件化后的可复用模块（悬停展开、邮箱分段下划线、图标复制、社交三态循环、微信码浮层）。

**插入其他项目请优先用 SDK**（页脚 / 资料卡 / 交互卡 / 法律弹窗统一挂载，支持 lang/theme/brand 注入）：

```js
AuthorInfo.ready({
  dataBase: '/author-info/data/',
  skillBase: '/author-info/',
  assetBase: '/author-info/components/interactive-card/assets/',
}).then((api) => {
  api.mountFooter('#site-foot');
  api.mountInteractiveCard('#about-btn');
});
```

接口说明见 `templates/integration-sdk.md`（示例中的 `/author-info/` 指部署到站点后的目录，可自行改名）。交互卡底层 API：

```js
AuthorInfoCard.mount('#about-me-btn', config, {
  mode: 'popover',
  base: '/author-info/',
  assetBase: '/author-info/components/interactive-card/assets/',
  lang: 'zh'
});
```

---

## 预览

静态预览页在 `demo/index.html`（作者卡片 / 联系模块示意），在仓库根目录起任意静态服务器，例如：

```bash
npx serve .
# 或
python -m http.server 8080   # 打开 http://localhost:8080/demo/
```

预览页数据来自仓库根 `data/`，便于在改 JSON 后快速看效果。右上角可切换**语言（中/英）**与**主题（深/浅）**，所有组件即时重渲染。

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
