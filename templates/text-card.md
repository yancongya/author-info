# 纯文本名片

> 用法：聊天或纯文本场景。只输出有值的字段。

---

{{name}}{{#name_en_en}} ({{name_en}}){{/name_en_en}}
{{bio_zh}}
Email: {{email}}
{{#location_line}}Location: {{location_zh}}
{{/location_line}}{{#company_line}}Company: {{company}}
{{/company_line}}
Links:
{{#links}}- {{display_name}}: {{url}}
{{/links}}
{{#donate_any}}Support:
{{#donate_url}}- {{display_name}}: {{url}}
{{/donate_url}}{{/donate_any}}
