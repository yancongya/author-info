---
surface: author-card
requires: [identity, bio, meta, links, projects, donate, source]
slots:
  identity:
    source: profile
    fields: [avatar, name, name_en]
  bio:
    source: profile.bio
  meta:
    source: profile
    fields: [email, location, company]
  links:
    source: links
    sort: priority
  projects:
    source: projects
    content: data/content/projects/{id}.{lang}.md
    sort: priority
  donate:
    source: donate
    filter: enabled
    qrcode: true
  source:
    literal: data/*.json
---

# 作者档案卡结构蓝图

## 区块顺序

1. 身份区：头像 + 昵称 + 可选英文名。
2. 简介区：一句话 bio。
3. 资料区：邮箱、所在地、公司（有值才显示）。
4. 链接区：社交与主页，按 `priority`。
5. 代表作区：项目名 + 链接 + 简介（优先读 `content_i18n`）。
6. 打赏区：启用项；二维码并排。
7. 来源行：标注数据来源文件。

## 槽位说明

| 槽位 | 数据来源 | 必填 | 说明 |
|---|---|---|---|
| `identity.avatar` | `profile.avatar` | 否 | 有则显示，必须有 alt |
| `identity.name` | `profile.name` | 是 | 不编造 |
| `bio` | `profile.bio` | 是 | 缺失时整块省略 |
| `meta` | `profile.email/location/company` | 部分 | 缺失整行删除 |
| `links` | `links.links` | 是 | 按优先级 |
| `projects` | `projects.projects` + Markdown | 否 | `link_ref` 指向权威 URL |
| `donate` | `donate.methods` | 否 | 仅启用项 |
| `source` | 固定文案 | 是 | 便于回溯 |

视觉与响应式按宿主设计系统生成，验收以 `specs/author-card.md` 为准。
