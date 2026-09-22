# 打赏区块

> 用法：只输出 `donate.json` 中 `enabled: true` 的项，按 `priority` 升序。有 `qrcode` 的并排展示，只有 `url` 的用链接。

---

## 请作者喝杯咖啡

{{#donate_pair}}| {{left_name}} | {{right_name}} |
|:--:|:--:|
| ![{{left_name}}]({{left_qrcode}}) | ![{{right_name}}]({{right_qrcode}}) |

{{/donate_pair}}{{#donate_url}}- [{{display_name}}]({{url}}){{note_suffix}}
{{/donate_url}}
