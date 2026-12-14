# 本地预览控制台（dev-only）

> 仅供维护者在本地检查 `data/*.json` 的渲染效果。
> **不是输出模板，不随 skill 分发，也不进入 `components/` 准入。**
> 真正交付给宿主项目的输出仍然按 `specs/` 现场生成。
> 想直接在浏览器里改数据并实时预览，用 `../webui/README.md` 的编辑台。

## 启动

在仓库根目录：

```bash
python scripts/serve.py        # 禁用缓存，默认 8099
python scripts/serve.py 8100   # 指定端口
# 或
python -m http.server 8099 --bind 127.0.0.1
```

打开：

```text
http://127.0.0.1:8099/preview/index.html
```

预览通过 `manifest.json` 发现数据集，不再维护固定文件列表；长文本按 `manifest.content` 模板加载 `data/content/projects/*.md`。SDK 按职责拆在 `lib/`：`core`（URL / 转义 / i18n）、`refs`（`@ref` 绑定）、`content`（Markdown）、`texts`（默认文案）、`api`（挂载编排）。

## 面板

| Tab | 内容 |
|-----|------|
| 总览 | 全部面板依次展示 |
| 交互卡 | 只有一个**圆形触发按钮**，默认不弹出；点击才展开卡片 |
| 资料档案 | 完整作者档案（身份 / 链接 / 项目 / 打赏） |
| 站点页脚 | 品牌 / 探索 / 法律与联系 / 版权 |
| 文本 | 纯文本名片 |
| README | README 作者区 Markdown 源 + 复制按钮 |
| 状态 | manifest 声明的数据集、项目内容文件数、cycle 引用解析情况与 `last_updated` |

顶部可切换中 / EN、深 / 浅；设计 Tab 预留给未来的预览版本。

## 实验室（颜色 / 尺寸测试台）

顶栏右侧的**圆形滑杆图标**是开关，默认**收起**；只有 URL 带 hash（分享的测试配置）才自动展开。所有配置写进 `location.hash`，可直接分享复现。

| 分组 | 控件 | 作用 |
|------|------|------|
| 强调色 | 自由取色器（无预设色板约束） | 同时改控制台 `--accent` / `--accent-soft` 与组件 `--aic-primary` |
| 卡片主题 | 浅 / 深 / 自动 | 单独控制**组件卡片**；顶栏的深浅只换控制台自身 |
| 设备宽度 | 320 / 375 / 414 / 768 / 1024 / 自适应 | 改 iframe 视口宽度，`@media` 断点**真实触发** |
| 卡片尺寸 | 宽 / 高滑杆 + 强制尺寸开关 | 关＝跟随组件自适应；开＝用 `!important` 覆盖 `--aic-card-width/height` |
| 动效 | 开 / 关 | 「关」等价于 `prefers-reduced-motion: reduce` |
| 其他 | 复制配置链接 / 重置 | 分享当前测试状态 / 恢复默认 |

舞台底色跟随**控制台**主题，卡片颜色跟随**卡片主题**，两者分开，方便对比同一张卡在不同宿主背景下的表现。

### 文件

| 文件 | 职责 |
|------|------|
| `lib/` | SDK 分层：`core` / `refs` / `content` / `texts` / `api` |
| `parts/` | 各预览板块的渲染函数 |
| `author-info-sdk.js` | 入口：manifest 加载、数据集加载、`AuthorInfo.ready` |
| `lab.js` | 控制台侧：读写 hash、同步控件、`postMessage` 推状态 |
| `lab-frame.html` | iframe 内的设备视口：挂载卡片、应用颜色 / 尺寸 / 动效 |
| `index.html` | 只声明控件与槽位 |

### 注意

- **实验室展开时，「交互卡」面板的卡片会隐藏**（hint 会提示），避免与设备框里的卡同屏重复；收起实验室即恢复。
- iframe 视口才是真实视口，改「设备宽度」会触发组件的 480px 断点；页面内那两张卡只跟随颜色与尺寸，不触发断点。
- 只改 hash 不会重跑脚本（同文档导航）；要验证「配置链接还原」需真正刷新页面。
- 复制链接依赖 `navigator.clipboard`，无权限时回退到 `window.prompt`。

## 边界

- 面板数据全部来自 `../data/`，改完数据刷新页面即可。
- `lib/`、`parts/` 与 `author-info-sdk.js` 只服务这个控制台，**不是可复用组件**，不要复制到宿主站点。
- 组件自身的接入示例见 `../components/interactive-card/interactive-card.html`。
- 验收与输出要求以 `specs/` 为准，不以本控制台的视觉为准。
