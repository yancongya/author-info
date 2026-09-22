# 完整作者卡片

> 用法：一键生成「头像 + 基本信息 + 链接 + 项目 + 打赏」，适合 README 或独立介绍页。

---

# {{name}}

<img src="{{avatar_path}}" width="160" height="160" alt="{{name}}">

{{bio_zh}}

| | |
|---|---|
| 邮箱 | {{email}} |
| 所在地 | {{location_zh}} |
{{#company_row}}| 公司 | {{company}} |
{{/company_row}}
## 链接

{{#links}}- [{{display_name}}]({{url}})
{{/links}}
## 项目

{{#projects}}### [{{name}}]({{url}})

{{description_zh}}

{{/projects}}
## 支持作者

{{#donate_qrcode}}### {{display_name}}

![{{display_name}}]({{qrcode}})

{{/donate_qrcode}}{{#donate_url}}- [{{display_name}}]({{url}}){{note_suffix}}
{{/donate_url}}
