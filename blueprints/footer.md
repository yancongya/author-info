---
surface: footer
requires: [brand, explore, legal, donate, copyright]
slots:
  brand:
    source: profile
    fields: [name, bio, avatar]
    fallback: site.tagline
  explore:
    source: links+projects
    sort: priority
    exclude_categories: []
  legal:
    source: legal+site
    actions: [privacy, terms, email]
  donate:
    source: donate
    filter: enabled
    qrcode: false
  copyright:
    runtime: year
---

# 页脚结构蓝图

## 区块顺序

1. 品牌栏：作者名 / 项目名 + 一句话简介或 tagline。
2. 探索栏：社交链接 + 代表作，按 `priority` 升序。
3. 法律与联系栏：隐私政策、服务条款、邮箱。
4. 打赏栏：只列 `enabled: true` 的方式；二维码不放进页脚。
5. 版权条：`© <当前年份> <名称>. All rights reserved.`

## 槽位说明

| 槽位 | 数据来源 | 必填 | 说明 |
|---|---|---|---|
| `brand.name` | `profile.name` / `site.brand.name` | 是 | 展示名 |
| `brand.bio` | `profile.bio` / `site.tagline` | 是 | 一句话介绍 |
| `explore` | `links` + `projects` | 是 | 去重，按优先级 |
| `legal` | `legal` + `site.contact.email` | 是 | 弹窗或链接 |
| `donate` | `donate.methods` | 否 | 仅启用项 |
| `copyright` | 运行时年份 + 名称 | 是 | 不写死年份 |

视觉、布局、断点由宿主决定，验收以 `specs/footer.md` 为准。
