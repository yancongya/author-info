# 数据编辑台（本地 WebUI，dev-only）

> 在预览画布上直接改文字、换头像，保存写回 `data/*.json`。
> **仅供维护者在本地使用，不随 skill 分发，也不进入 `components/` 准入。**
> 真正交付给宿主项目的输出仍然按 `specs/` 现场生成。

## 启动

在仓库根目录：

```bash
python scripts/serve.py        # 默认 8099
python scripts/serve.py 8100   # 指定端口
```

打开：

```text
http://127.0.0.1:8099/webui/index.html
```

必须通过本地服务器访问：编辑台要读 `manifest.json`、写文件、跑校验，`file://` 直接打开会被浏览器拦截。

## 能做什么

| 区域 | 功能 |
|------|------|
| 画布文字 | 编辑模式下双击任意文字就地修改，`Enter` 提交、`Esc` 取消、失焦自动提交 |
| 画布图片 | 单击头像 / 二维码选择本地图片（PNG / JPEG / WebP / GIF，≤6MB），上传到 `data/resources/` 并替换路径 |
| 字段联动 | 同一字段出现在多处（链接列表 / 项目名 / 页脚）时，提交后同步刷新 |
| 视图切换 | 顶部切换卡片 / 交互卡 / 页脚 / 文本 / README，中 / EN、深 / 浅 |
| 保存 / 校验 | 保存全部未保存数据集，自动更新 `last_updated`；调 `node scripts/validate-data.mjs` 并贴出结果 |
| 原始 JSON | 右上角抽屉，用于增删条目、改类型、隐藏字段；下拉框可直接切到任一数据集 |

快捷键：`Ctrl/Cmd + S` 保存；`Esc` 关闭 JSON 抽屉或取消当前编辑；有未保存改动时关闭页面会提示。顶部状态会列出未保存的数据集名称。

交互卡、法律条文这类结构化配置不在画布上就地编辑，用右上角「原始 JSON」抽屉里的数据集下拉框打开。

## 实时预览怎么工作

`webui/preview-frame.html` 复用 `preview/lib/` 与 `preview/parts/`，但不读磁盘上的旧数据：

1. 编辑台把当前内存中的全部数据集通过 `postMessage` 推给 iframe；
2. 桥接脚本 `preview-bridge.js` 深拷贝数据，解析 `@ref` / `link_ref`，补全项目长文本；
3. 视图和语言 / 主题不变时只调 `setData` 重渲染，切换视图才重新挂载。

`preview/parts/*.js` 给可编辑文本标 `data-ai-edit="<JSON 路径>"`，给可替换图片标 `data-ai-image`；桥接脚本据此知道每个文字 / 图片对应哪份数据的哪个字段，这也是宿主预览不需要改代码就能保持只读的原因——只有 WebUI 会打开编辑模式。

所以画布上双击改一个字，数据立刻进内存，画布就是保存后的样子，不需要先保存再刷新。

## 保存接口与边界

`scripts/serve.py` 在静态服务之外加了三个 POST 接口：

| 接口 | 行为 |
|------|------|
| `POST /api/save` | 接收 `{path, content}`；只允许 `manifest.datasets` 声明的 `data/*.json`，校验 JSON 且顶层必须是对象，UTF-8 原子写入（临时文件 + `os.replace`） |
| `POST /api/validate` | 子进程运行 `node scripts/validate-data.mjs`，返回退出码与输出 |
| `POST /api/upload` | 接收 `{path, dataUrl}`；只允许头像 / 二维码字段，解码后写入 `data/resources/`，返回新路径 |

安全约定：

- 只接受本机来源（`Origin` 的 host 为 `127.0.0.1` / `localhost` / `::1`，无 `Origin` 的 CLI 调用放行）；
- 保存路径必须落在 `data/` 下且在 manifest 白名单内，`..`、绝对路径、非 `.json` 一律拒绝；
- 保存请求体上限 2MB，上传请求体上限 12MB，图片本身上限 6MB；
- 上传只认 `profile.avatar` / `profile.avatar_fallback` / `*.qrcode` / `*.wechat_qrcode` 这类字段，文件名由服务器生成；
- 服务只绑定 `127.0.0.1`，不要改成 `0.0.0.0` 暴露到局域网。

这些接口只用于本地维护，不是站点后端；部署站点时不要带上 `serve.py` 的写接口。

## 文件

| 文件 | 职责 |
|------|------|
| `index.html` | 单画布骨架：顶部视图 / 模式工具栏 + 实时预览，外加原始 JSON 抽屉 |
| `webui.css` | 编辑台主题、布局与滚动条 |
| `app.js` | 状态机：加载、脏标记、就地编辑消息、图片上传、保存、校验、预览调度 |
| `lib/api.js` | manifest / 数据集读取，`/api/save`、`/api/validate` 调用 |
| `lib/editor.js` | 数据集元信息、JSON 路径读写、计数与日期等纯函数 |
| `preview-frame.html` | 预览 iframe：加载 `preview/lib`、`preview/parts` 与交互卡组件 |
| `preview-bridge.js` | 接收 `postMessage`、解析引用、挂载视图，处理文字 / 图片就地编辑 |
| `frame.css` | 预览 iframe 的主题变量、舞台样式与编辑态提示 |

## 注意

- 编辑台只写 `data/*.json`，不改 `data/content/*.md`；长文本请直接编辑 Markdown。
- 删除字段、改类型属于结构调整，保存前先跑一次校验；预览能渲染不代表 schema 通过。
- 改完不保存直接刷新的，浏览器会弹确认；确认后丢弃内存中的改动，磁盘文件不变。
- 预览里的交互卡与真实组件同源，但宿主页面样式仍可能有差异，最终以组件 demo 与 `specs/` 验收为准。
- 预览 iframe 与编辑台同源，`postMessage` 目前用 `*`；如需收紧可改成固定 origin，但本地换端口时要同步。
