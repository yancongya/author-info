# 完整作者卡片（资料档案）

> 用法：一键生成「作者档案」——身份、联系方式、链接、代表作、打赏全量信息。
> **适合**：README 置顶介绍、GitHub Profile、独立 About 页、文档扉页。
> **不适合**：落地页转化区（那是 `landing-contact.html`）。
> 数据以 `data/*.json` 为准；无值字段整行删除，不写「暂无」。

---

## 作者档案 · {{name}}

| | |
|:--|:--|
| **头像** | <img src="{{avatar_path}}" width="96" height="96" alt="{{name}}"> |
| **昵称** | {{name}}{{#name_en_en}} / {{name_en}}{{/name_en_en}} |
| **简介** | {{bio_zh}} |
| **邮箱** | [{{email}}](mailto:{{email}}) |
| **所在地** | {{location_zh}} |
{{#company_row}}| **公司** | {{company}} |
{{/company_row}}
### 链接

{{#links}}`{{display_name}}` · [{{url}}]({{url}})
{{/links}}
### 代表作

{{#projects}}1. **[{{name}}]({{url}})** — {{description_zh}}
{{/projects}}
### 支持作者

{{#donate_pair}}| {{left_name}} | {{right_name}} |
|:--:|:--:|
| ![{{left_name}}]({{left_qrcode}}) | ![{{right_name}}]({{right_qrcode}}) |

{{/donate_pair}}{{#donate_qrcode}}![{{display_name}}]({{qrcode}})

{{/donate_qrcode}}{{#donate_url}}- [{{display_name}}]({{url}}){{note_suffix}}
{{/donate_url}}
---
*档案来源：`data/profile.json` · `links.json` · `projects.json` · `donate.json`*
