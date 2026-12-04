# 导航栏交互作者卡集成说明

> 用法：当用户要在网页导航栏 / 关于入口嵌入可交互作者卡牌时，按本文接入 `components/interactive-card/`。
> **不要从零重写这张卡**。它是第一个准入组件，规则见 `specs/components.md`。文案与复制内容读 `data/card.json`；交互与无障碍验收见 `specs/interactive-card.md`。

## 需要拷贝的文件

```text
components/interactive-card/
├── interactive-card.css
├── interactive-card.js
├── interactive-card.html   # 集成示例，可作参考不必整文件拷贝
└── assets/                 # wechat/mail/link/book/bilibili/aifadian 的 png+webp，wechat-qr.jpg
```

## HTML

```html
<link rel="stylesheet" href="path/to/interactive-card.css" />
<img id="about-me-btn" class="aic-trigger" src="path/to/assets/book.png" alt="关于我" />
<script src="path/to/interactive-card.js"></script>
```

内联模式则用容器：`<div id="card-host"></div>`。

## JS

```js
AuthorInfoCard.mount('#about-me-btn', config, {
  mode: 'popover',       // 导航栏弹层；嵌页面用 'inline'
  base: '',              // config.avatar / wechat_qrcode 的解析基准
  assetBase: 'path/to/interactive-card/assets/',
  lang: 'zh',
  dark: false
});
```

`config` 来自 `data/card.json`。若站点另有部署路径，只改 `base` / `assetBase`，不要改 JSON 里的相对路径语义（相对 skill 根）。

## 交互说明（便于二次开发）

| 行为 | 说明 |
|------|------|
| 悬停卡片 | 头像收成圆型，底部展开，显示 owner 名称（闪光） |
| 悬停图标 | 邮箱分段高亮/变暗 + 对应下划线；标签显示；图标换 webp |
| 点击微信 | 复制微信号，并切换微信收款码浮层 |
| 点击邮箱 | 复制完整邮箱 |
| 点击网站 | 复制网站域名 |
| 点击书本图标 | 复制当前账号链接，并循环 下一账号（icon/文案/滚动名） |
| 关闭弹层 | 点击遮罩或 Esc |

## 样式隔离

所有类名以 `aic-` 开头，根节点 `.aic-root`。暗色：`options.dark = true` 或给 root 加 `is-dark`。
