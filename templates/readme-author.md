# README 作者区 + 打赏

> 用法：读取 `profile.json`、`links.json`、`projects.json`、`donate.json`，替换全部 `{{...}}` 后粘贴进 README。删除用不到的可选块。

---

## 关于作者

<img src="{{avatar_path}}" width="120" height="120" alt="{{name}} 头像">

- **昵称**: {{name}}
- **简介**: {{bio_zh}}
- **邮箱**: {{email}}
- **所在地**: {{location_zh}}
{{#company_line}}- **公司**: {{company}}
{{/company_line}}
### 链接

{{#links}}- **{{display_name}}**: [{{url}}]({{url}})
{{/links}}
### 项目

{{#projects}}- [{{name}}]({{url}}) — {{description_zh}}
{{/projects}}
## 打赏

{{#donate_qrcode}}| {{display_name}} |
|:--:|
| ![{{display_name}}]({{qrcode}}) |

{{/donate_qrcode}}{{#donate_url}}- [{{display_name}}]({{url}}){{note_suffix}}
{{/donate_url}}
