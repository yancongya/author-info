# 导航栏交互作者卡（interactive-card）

> 用法：当用户要在网页导航栏 / 关于入口嵌入可交互作者卡牌时，按本文接入 `components/interactive-card/`。
> **不要从零重写这张卡**。它是准入组件，规则见 `specs/components.md`。
> 文案与复制内容读 `data/card.json`；交互与无障碍验收见 `specs/interactive-card.md`。

## 需要拷贝的文件

```text
components/interactive-card/
├── interactive-card.css     # 全部选择器挂在 .aic-root 下
├── interactive-card.js      # 暴露全局 AuthorInfoCard（无依赖、无构建）
├── card.schema.json         # 公开配置契约（v3 + 旧版字段）
├── interactive-card.html    # 集成示例（含实例生命周期演示），可作参考
├── README.md
└── assets/                  # wechat/mail/link/book/bilibili/aifadian 的 png+webp
```

**零依赖、零构建**：两个文件 + 一个 `assets/` 目录就是完整交付物，可直接粘进任意项目。

## 接入

```html
<link rel="stylesheet" href="path/to/interactive-card.css" />
<!-- 触发入口：圆形静帧按钮，默认不弹出，点击才展开面板 -->
<img id="about-me-btn" class="aic-trigger" src="path/to/assets/book.png" alt="关于我" />
<script src="path/to/interactive-card.js"></script>
<script>
  const card = AuthorInfoCard.mount('#about-me-btn', config, {
    mode: 'popover',          // 'popover' 导航栏弹层 | 'inline' 内嵌
    base: '',                 // config.avatar / wechat_qrcode 的解析基准
    assetBase: 'path/to/interactive-card/assets/',   // 图标资源基准，必填
    lang: 'zh',               // 缺省跟浏览器
    dark: undefined,          // true 深 | false 浅 | undefined 跟随系统
    features: { qrcode: true, underlines: true },
    data: { profile, links, donate, site }           // 传入后自动解析 @ref
  });
</script>
```

`.aic-trigger` 是 **44×44 圆形**（`border-radius: 50%`），用静态 PNG；hover 只变亮度，**不缩放不位移**。卡片默认收起，点击触发按钮才弹出，同屏只会出现一张卡。

内联模式把 target 换成容器：`<div id="card-host"></div>`，`mode: 'inline'`。

`config` 来自 `data/card.json`。若站点另有部署路径，只改 `base` / `assetBase`，不要改 JSON 里的相对路径语义（相对 skill 根）。

> ⚠️ `assetBase` 忘传会导致图标加载不到。组件会自动隐藏缺失图片、保留可聚焦按钮，但图标会看不见。

## 数据绑定与归一化

`data/card.json` 可以用 `@ref` 引用其他数据文件，避免复制事实：

```json
{
  "identity": {
    "name": "@site.brand.name",
    "avatar": "@profile.avatar"
  },
  "copy": {
    "email": "@site.contact.email",
    "wechat_id": "@site.contact.wechat"
  },
  "wechat_qrcode": "@donate.wechat.qrcode",
  "cycle": [
    { "link_ref": "bilibili", "icon": "bilibili", "display": "烟囱鸭" },
    { "donate_ref": "afdian", "icon": "aifadian", "display": "itycon" }
  ]
}
```

- `@a.b.c` 从合并后的数据根读取；路径不存在时解析为空，不静默编造。
- `cycle[].link_ref` 指向 `links.json` 的 key；`donate_ref` 指向 `donate.json.methods` 的 key。
- 挂载时传 `options.data`，组件内部调用 `resolve()` + `normalize()`；不传则按旧版普通对象处理。
- 也可以手动调用 `AuthorInfoCard.resolve(config, data)` / `AuthorInfoCard.normalize(config)`。
- 旧字段 `owner_name` / `description` / `copy` / `cycle[].copy` 继续可用。
- 配置字段与类型见 `card.schema.json`。

## 实例 API

`mount()` 返回实例，不需要碰内部 DOM：

| 成员 | 说明 |
|------|------|
| `open()` / `close()` / `toggle()` / `isOpen()` | 控制弹层（inline 模式为空操作） |
| `setTheme(true \| false \| undefined)` | 深色 / 浅色 / 跟随系统 |
| `destroy()` | 解绑所有监听、移除 DOM、还原 trigger 上的 ARIA 属性 |
| `root` / `card` / `mode` | 需要时才用的引用 |

```js
// SPA 路由切换时务必销毁，否则 document 上的 keydown / resize 会累积
const card = AuthorInfoCard.mount('#about-me-btn', config, { mode: 'popover', assetBase });
// ...
card.destroy();
```

同页可挂多张卡：每个实例的 id 自带序号前缀，不会冲突。

## 主题 token

组件在 `.aic-root` / `.aic-card` 上暴露自定义属性，宿主可覆盖换肤：

| Token | 作用 |
|-------|------|
| `--aic-primary` | 高亮色（邮箱分段、下划线、焦点环） |
| `--aic-success` / `--aic-danger` | 复制成功 / 失败提示色 |
| `--aic-text-primary` `--aic-text-secondary` `--aic-text-dimmed` `--aic-text-on-bottom` `--aic-text-desc` | 文字层级 |
| `--aic-card-bg` `--aic-card-border` `--aic-card-shadow` | 卡片面 |
| `--aic-card-width` `--aic-card-height` | 卡片尺寸（默认 340×196，窄屏由断点改为 `min(340px, 100vw - 32px)` × 188） |
| `--aic-bottom-bg` `--aic-bottom-inset` | 底栏 |
| `--aic-radius-*` | 圆角（card / bar / pill / icon / qr） |
| `--aic-fs-*` | 字号（owner / email / desc / teaser / label） |
| `--aic-duration` `--aic-duration-fast` `--aic-ease` `--aic-ease-out` | 动效时长与曲线 |
| `--aic-z-overlay` `--aic-z-qr` | 层级 |

```css
.aic-root { --aic-primary: #ff5a3c; --aic-radius-card: 20px; }
```

主题三态：`.is-dark` / `.is-light` / 无类名（跟随 `prefers-color-scheme`）。`color-scheme` 已同步设置，表单控件与滚动条会一起换色。

## 交互说明（便于二次开发）

| 行为 | 说明 |
|------|------|
| 悬停 / 聚焦卡片 | 头像收成圆形，底栏展开，owner 名称出现并闪光 |
| 悬停 / 聚焦图标 | 邮箱分段高亮或变暗 + 对应下划线；标签显示；图标换 webp 动图 |
| 点击微信 | 复制微信号，并切换微信收款码浮层 |
| 点击邮箱 | 复制完整邮箱 |
| 点击网站 | 复制网站域名 |
| 点击循环图标 | 复制当前账号链接，并循环到下一账号（icon / 文案 / 滚动名） |
| 关闭弹层 | 点击遮罩或 `Esc`，焦点回到 trigger |

**键盘**：trigger 与四个图标都是原生 `<button>` / 可聚焦元素，`Tab` 可达，`Enter` / `Space` 触发，`:focus-visible` 有 2px 焦点环；图标聚焦与鼠标悬停走同一套高亮。
**读屏**：复制结果通过 `aria-live="polite"` 播报；图标有 `aria-label`，装饰图片 `aria-hidden`。
**触屏**：`hover: none` 下禁用图标放大，靠 `:focus-within` 展开卡片。
**减弱动效**：`prefers-reduced-motion: reduce` 时关闭全部过渡与闪光动画。

## 样式隔离与性能

- 所有选择器形如 `.aic-root .aic-*`，不污染宿主；类名统一 `aic-` 前缀。
- 不用 `transition: all`，只过渡明确列出的属性。
- 底栏形变用显式 `top` + `bottom` 推导高度（`auto` 不可插值，会导致动画硬跳）。
- `.aic-card` 加 `contain: layout style`，展开时的重排被限制在卡片内。
- 图标 `.webp` 按需预加载，加载完成才切换，失败回退 `.png`，彻底缺失则隐藏图片。

## 浏览器支持

Chrome / Edge 88+、Firefox 78+、Safari 14+（用到 `:is()`、`navigator.clipboard`、`Promise`）。`clipboard` 不可用时自动降级到 `execCommand`。

## 验收

接入后按 `specs/interactive-card.md` 的清单自查；仓库内 `npm run check` 会校验本组件的文件结构与 spec 登记。
