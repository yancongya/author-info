# author-info 数据与预览改造计划（临时文档）

> 状态：已完成（P0 + P1 除法律正文迁移；P2 的 schema / 校验 / SDK 拆分已落地）
> 创建：2026-12-11
> 完成：2026-12-12
> 范围：把 author-info 从“JSON + 固定预览面板”升级为“manifest 驱动的事实层 + MD 内容层 + 可替换渲染层”。
> 说明：本文是临时迁移文档，改造完成后可删除或归档到 `docs/`。

## 1. 约束

1. **不动动效图标**：`components/interactive-card/assets/*.webp` 保持原样。
2. **不动头像**：`data/resources/avatar.webp`、`data/resources/avatar.png` 保持原样。
3. 其余资源（收款码等）本轮也默认不动，媒体优化留到独立任务。
4. 保持零构建、零运行时依赖；预览仍用静态服务器打开。
5. 保持向后兼容：旧版 `card.json` 仍可被组件直接挂载。
6. 不提交工作区里已有的其他未提交改动；本次只提交本文档和后续改造文件。

## 2. 现状问题

| 问题 | 位置 | 影响 |
|---|---|---|
| 数据入口写死 6 个文件 | `preview/author-info-sdk.js` 的 `FILES` | 新增数据文件要改代码 |
| URL 重复 | `links.json` / `projects.json` / `card.cycle` | 改一处忘一处 |
| 身份混用 | `profile` 烟囱鸭、`card` itycon、`legal` BlendProof | 预览同屏割裂 |
| 长文本在 JSON | `legal.json` 章节、项目描述、bio | 不便审阅、翻译、Markdown 预览 |
| 预览是固定展示页 | `preview/parts/*.js` 硬编码品牌与样式 | 不能按数据/契约生成预览 |
| 卡片配置不绑定数据 | `card.json` 复制 profile/links/donate | 只能手工同步 |
| 卡片扩展面有限 | 固定 4 图标、仅复制行为 | 不能加 GitHub、打开链接、事件回调 |

## 3. 目标结构

```text
author-info/
├── manifest.json                 # 唯一入口：数据、内容、spec、组件、预览视图
├── data/
│   ├── profile.json              # 作者事实
│   ├── links.json                # URL 注册表（唯一 URL 源）
│   ├── projects.json             # 项目索引：link_ref + content
│   ├── donate.json
│   ├── site.json                 # 品牌 / 产品 / 域名 / 站点联系人
│   ├── card.json                 # 展示覆盖 + @ref 绑定
│   ├── legal.json                # 法律变量 + 文档索引
│   ├── content/                  # 长文本 MD
│   │   ├── projects/*.zh.md
│   │   ├── projects/*.en.md
│   │   └── legal/*.zh.md
│   ├── schemas/                  # 可选：按文件拆 schema
│   └── resources/
├── specs/                        # 输出契约，保持
├── blueprints/                   # 结构蓝图：只有区块/槽位，无视觉
├── components/interactive-card/
│   ├── card.schema.json          # 组件公开配置契约
│   └── ...
├── preview/
│   ├── core/                     # manifest / loader / bind / schema
│   ├── adapters/                 # 每个输出面的渲染适配器
│   └── views/                    # data / specs / components / outputs / lab
└── scripts/
```

## 4. 数据模型

### 4.1 身份分层

| 层 | 文件 | 内容 |
|---|---|---|
| 作者 | `data/profile.json` | 昵称、简介、个人邮箱、所在地、技能、头像 |
| 站点/品牌 | `data/site.json` | 品牌名、域名、站点 URL、站点联系人、产品名、tagline |
| 展示覆盖 | `data/card.json` | 交互卡专用文案、邮箱分段、循环账号、标签 |

`card.json` 不再复制头像、二维码、URL、站点联系人，统一通过 `@ref` 读取。

### 4.2 绑定语法

- 字符串以 `@` 开头视为引用：`"@profile.name"`、`"@links.github.url"`。
- 对象用 `ref` 继承目标，再合并本地覆盖：

  ```json
  { "ref": "@links.github", "display": "GitHub" }
  ```

- 项目 URL 用 `link_ref` 指向 `links.json` 的 key；项目独有 URL 仍可直接写 `url`。
- 卡片循环项用 `link_ref` / `donate_ref` 指向权威 URL，`copy` 自动派生。
- 引用缺失：校验阶段报错，渲染阶段置空，不静默编造。
- 解析顺序：加载全部数据 → 解析 refs → 归一化 card → 交给渲染器/组件。

### 4.3 JSON 与 MD 分工

| 类型 | 存哪 | 示例 |
|---|---|---|
| 事实 | JSON | URL、priority、enabled、头像路径、邮箱 |
| 短文案 | JSON i18n 对象 | 名称、一句话 bio、按钮标签 |
| 长文本 | MD | 项目介绍、法律条款、详细 bio |
| 契约 | `specs/*.md` | 必含信息、无障碍、验收 |
| 结构蓝图 | `blueprints/*.md` | 区块顺序、槽位、必填字段 |

### 4.4 建议的 site.json

```json
{
  "schema_version": "3.0",
  "last_updated": "2026-12-11",
  "site_id": "itycon",
  "brand": {
    "name": "itycon",
    "domain": "itycon.cn",
    "url": "https://itycon.cn"
  },
  "product": { "name": "BlendProof" },
  "contact": {
    "email": "tycon3@itycon.cn",
    "wechat": "tycon3",
    "legal": "admin@itycon.cn"
  },
  "tagline": {
    "zh": "作者信息，一份 JSON 就够。",
    "en": "Author info, one JSON away."
  },
  "stack": "author-info skill · JSON · specs"
}
```

### 4.5 建议的 card.json v3

```json
{
  "schema_version": "3.0",
  "identity": {
    "name": "@site.brand.name",
    "description": {
      "zh": "一个喜欢捣鼓的动效设计师",
      "en": "A motion designer who loves to tinker"
    },
    "avatar": "@profile.avatar"
  },
  "email_display": {
    "local": "tycon3",
    "domain_user": "itycon",
    "domain_suffix": ".cn",
    "scroll_names": ["itycon", "烟囱鸭"]
  },
  "copy": {
    "wechat_id": "@site.contact.wechat",
    "email": "@site.contact.email",
    "website": "@site.brand.domain"
  },
  "wechat_qrcode": "@donate.wechat.qrcode",
  "cycle": [
    { "link_ref": "xiaohongshu", "icon": "book", "display": "烟囱鸭" },
    { "link_ref": "bilibili", "icon": "bilibili", "display": "烟囱鸭" },
    { "donate_ref": "afdian", "icon": "aifadian", "display": "itycon" }
  ],
  "labels": {
    "wechat": { "zh": "微信号", "en": "WeChat" },
    "mail": { "zh": "邮箱", "en": "Email" },
    "link": { "zh": "网站", "en": "Website" },
    "copied": { "zh": "已复制", "en": "Copied" },
    "copy_failed": { "zh": "复制失败", "en": "Copy failed" }
  }
}
```

组件侧新增：

- `AuthorInfoCard.resolve(config, data)`：解析 `@ref`、`link_ref`、`donate_ref`。
- `AuthorInfoCard.normalize(config)`：把 v3 归一化为现有渲染结构。
- `mount(target, config, { data })`：内部自动 resolve + normalize。
- 旧字段 `owner_name` / `description` / `copy` / `cycle[].copy` 继续可用。

## 5. 蓝图层

`blueprints/*.md` 只描述结构和槽位，不写颜色、字体、CSS 类名。

```md
---
surface: footer
requires: [brand, explore, legal, donate, copyright]
slots:
  brand: { source: profile, fields: [name, bio] }
  explore: { source: links+projects, sort: priority }
  legal: { source: legal }
  copyright: { runtime: year }
---
```

Agent 可以复用蓝图快速产出，也可以只读 `specs/` 重新设计。

## 6. WebUI 目标

| 视图 | 内容 |
|---|---|
| 数据 | JSON 树/表格、字段编辑、引用解析、校验错误、资源缺失 |
| 契约 | 渲染 `specs/*.md` + 验收清单 |
| 蓝图 | 选择 blueprint，查看槽位与必填字段 |
| 组件 | 交互卡 playground：config、labels、cycle、token、尺寸 |
| 输出 | 选 surface + lang/theme，预览 HTML/Markdown，复制/导出 |
| 实验室 | 保留现有颜色/尺寸/动效/设备宽度 |
| 资产 | 被引用图片、尺寸、体积、缺失、可压缩建议 |

本轮先做“数据状态增强 + manifest 驱动加载”。目前已落地其中的**数据编辑 + 实时预览 + 校验**：`webui/` 编辑台按 `manifest.datasets` 加载 JSON，在预览画布上直接改文字 / 换图，原始 JSON 处理结构，`postMessage` 驱动实时预览，保存写回并跑 `validate-data` 校验；契约、蓝图、组件 playground、输出与资产视图仍留到下一阶段。

## 7. 实施阶段

### P0：数据入口与绑定（已完成）

- [x] 新增 `manifest.json`
- [x] 新增 `data/site.json`
- [x] `card.json` 改为 v3（`@ref` + `link_ref` / `donate_ref`）
- [x] 组件新增 `resolve` / `normalize`，旧配置兼容
- [x] `projects.json` 用 `link_ref` + `content`
- [x] SDK 按 manifest 加载，解析 refs / 加载 MD 内容
- [x] 校验脚本支持 manifest、site、refs
- [x] 交互卡 demo 改为加载并解析真实数据

### P1：内容与预览（已完成，法律正文延后）

- [x] `data/content/projects/*.md` 承接项目长描述
- [ ] `data/content/legal/*.md` 承接法律正文（延后，目录与 README 已预留）
- [x] `blueprints/` 三份结构蓝图
- [x] `components/interactive-card/card.schema.json`
- [x] 预览增加数据/引用状态
- [x] `SKILL.md` / README 精简，改为按 manifest + specs 导航

### P2：后续

- [x] 按文件拆 `data/schemas/*.json`（`common.json` 存共享定义）
- [x] 内置轻量 schema 校验器（`scripts/lib/json-schema.mjs`，不引入依赖）
- [x] 校验 / 结构检查脚本按职责拆分到 `scripts/lib/`
- [x] 预览 SDK 按职责拆分到 `preview/lib/`（core / refs / content / texts / api）
- [ ] 接入完整 JSON Schema 校验器（如 ajv，可选，非当前验收项）
- [x] 数据编辑台 `webui/`（画布就地编辑 + 图片替换 + JSON + 实时预览 + 保存 / 校验）
- [ ] 交互卡 `contacts[]` 任意增删、`action: open/copy/qr/custom`、事件回调、slots
- [ ] 多站点/多产品上下文切换
- [ ] 媒体优化（**排除动效图标和头像**）

## 8. 验收

```bash
npm run check
npm test
```

- 结构、数据、spec 校验 0 错误。
- `preview/index.html` 在静态服务器下能加载，交互卡正常展开。
- 旧版 `card.json` 仍能直接挂载。
- 动效图标与头像的二进制内容未改变。

## 9. 回滚

- 删除 `manifest.json`、`data/site.json`、`data/content/`、`blueprints/`，恢复旧版 `card.json` / `projects.json` / `legal.json` 即可。
- 组件 `resolve` / `normalize` 为增量能力，不改变旧调用方式。
