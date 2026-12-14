# 长文本内容（data/content）

JSON 存事实和绑定，Markdown 存长文本。当前已迁移：

- `projects/<id>.zh.md` / `projects/<id>.en.md`：项目长描述，由 `data/projects.json` 的 `content` 字段引用。
- `legal/`：预留给隐私政策 / 服务条款正文（P1，当前仍在 `data/legal.json`）。

约定：

- 文件名与 `content` 字段一致，不带扩展名。
- 语言后缀使用 `zh` / `en`。
- 项目描述保持纯文本；如需 Markdown 格式，先在渲染器中定义允许的子集。
- 不要在这里重复写 URL、priority、status 等事实字段。
