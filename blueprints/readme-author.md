---
surface: readme-author
requires: [heading, bio, links, projects, contact]
slots:
  heading:
    source: profile
    fields: [name, name_en]
  bio:
    source: profile.bio
  links:
    source: links
    format: markdown
    sort: priority
  projects:
    source: projects
    format: markdown
    limit: 3
  contact:
    source: profile+site
    fields: [email, domain]
---

# README 作者区结构蓝图

## 区块顺序

1. 标题：`## <昵称>`，可选英文名。
2. 简介：一到两句话，来自 `profile.bio`。
3. 链接行：Markdown 链接，按 `priority`。
4. 代表作：最多 3 个项目，项目名 + 链接。
5. 联系：邮箱或站点地址。

## 槽位说明

| 槽位 | 数据来源 | 必填 | 说明 |
|---|---|---|---|
| `heading` | `profile.name` | 是 | 不添加装饰性 emoji |
| `bio` | `profile.bio` | 是 | 纯文本，不加 HTML |
| `links` | `links.links` | 是 | 只输出有 URL 的项 |
| `projects` | `projects.projects` | 否 | 按优先级，最多 3 个 |
| `contact` | `profile.email` / `site` | 否 | 缺失省略 |

Markdown 输出契约以 `specs/readme-author.md` 为准。
