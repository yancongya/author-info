# 导航栏交互作者卡内容契约

> 适用：导航栏「关于我」入口、悬浮名片、内联作者卡。
> **首个准入组件**：`components/interactive-card/`；组件准入规则见 `specs/components.md`。数据：`data/card.json`（`identity` / `copy` / `wechat_qrcode` 用 `@ref` 引用 `profile` / `site` / `donate`；配置契约见 `card.schema.json`）。

## 必含信息

| 元素 | 内容 |
|------|------|
| 触发入口 | **圆形静帧按钮**（静态图，不缩放位移），带可读名称（如「关于作者」）；**默认不弹出**，点击才展开面板 |
| 卡片主体 | 头像、作者名、简介 |
| 联系方式 | 微信、邮箱、网站，各自可复制 |
| 社交循环 | 书本图标循环小红书 / B站 / 爱发电，复制当前链接 |
| 微信码 | 点击微信后显示收款码浮层 |
| 反馈 | 复制成功 / 失败有可见提示 |

## 交互规则

- 桌面 hover 展开，键盘 focus 同样展开；触屏点击展开。
- 点击遮罩或按 Esc 关闭；关闭后焦点回到触发入口。
- 复制优先用 `navigator.clipboard`，失败时回退并提示，不静默失败。
- 循环社交的 URL 以解析后的 `copy` 为准；权威 URL 放在 `links.json` / `donate.json`，用 `link_ref` / `donate_ref` 派生，不要双写。
- 配置中的 `@ref` 必须在渲染前解析；缺失引用不静默编造，校验阶段报错。
- 动效尊重 `prefers-reduced-motion`。

## 语义与无障碍

- 触发入口优先用 `<button>`；用 `<img>` 时由 `mount` 自动补 `role="button"`、`tabindex="0"`、`aria-expanded` 与 Enter / Space 支持。
- 四个图标必须是原生 `<button type="button">`，可 Tab 聚焦、可 Enter / Space 触发，且有 `aria-label`；纯图标不依赖 hover 才能获得信息。
- 可聚焦元素必须有可见的 `:focus-visible` 焦点环；图标聚焦与鼠标悬停触发同一套高亮。
- 复制结果通过 `aria-live="polite"` 播报，不只靠视觉变色。
- 焦点顺序自然；弹层不困住焦点，Esc 可退出。
- 触控目标 ≥ 44×44 CSS px；深色 / 浅色主题对比达标。

## 动效与性能

- 不使用 `transition: all`，只过渡明确列出的属性。
- 形变动画的两态都必须是可插值的显式值：禁止 `auto` ↔ 具体值（`auto` 不可插值，会让 0.5s 动画变成硬跳）。
- 布局属性动画要限制重排范围（卡片加 `contain`）。
- 图标 `.webp` 悬停动图必须预加载成功后再切换；加载失败回退 `.png`，资源彻底缺失时隐藏图片，**任何情况下不得出现破图**。
- `prefers-reduced-motion: reduce` 必须同时关闭过渡、闪光与缩放。

## 主题与组件化（接入其他项目）

- 所有选择器挂在 `.aic-root` 下，类名统一 `aic-` 前缀，不得污染宿主页面。
- 颜色、圆角、字号、时长、层级全部走 `--aic-*` 自定义属性，禁止散落硬编码色值。
- 主题三态：`.is-dark` / `.is-light` / 无类名跟随 `prefers-color-scheme`，并同步 `color-scheme`。
- `mount()` 返回实例，至少提供 `open / close / toggle / isOpen / setTheme / destroy`。
- `destroy()` 必须解绑全部监听（含 `document` / `window` 上的）、移除 DOM、还原 trigger 上由组件添加的 ARIA 属性。
- 同页多实例 id 不冲突（实例自带序号前缀）。
- 零依赖、零构建；交付物只有 css + js + assets + `card.schema.json`。
- `mount(target, config, { data })` 传入数据根时自动 `resolve` + `normalize`；旧版 config 不做处理也能直接挂载。

## 响应式

- 小屏卡片宽度不超过视口，不遮住导航关键操作。
- 微信码浮层不超出视口，可滚动；popover 贴边时水平夹取、下方放不下时向上翻转。
- 横屏 / 320px 宽度下无横向滚动，摘要文字省略号截断而非溢出。
- `hover: none` 设备禁用图标大幅放大。

## 验收清单

- [ ] hover、focus、触屏三种方式都能打开
- [ ] **默认状态不显示任何卡片**，只有圆形触发按钮
- [ ] 触发按钮为圆形、静态图，hover 无缩放位移
- [ ] 打开后同屏只出现一张卡片，不与常驻卡重复
- [ ] Esc、遮罩点击都能关闭，焦点回到入口；关闭后立即可点页面其他控件
- [ ] Tab 能走到 trigger 与四个图标，焦点环清晰，回车 / 空格可触发
- [ ] 微信 / 邮箱 / 网站 / 社交链接都能复制，有视觉反馈且读屏器能听到
- [ ] 循环账号顺序与 `card.json` 一致
- [ ] 深色、浅色、跟随系统三种主题显示正常
- [ ] 320px 宽度无横向滚动，长邮箱 / 长简介不溢出
- [ ] 断网或图标资源缺失时不出现破图
- [ ] `destroy()` 后重新 `mount()` 无报错、无重复 id、无残留监听
- [ ] 不依赖 hover 才能读到关键信息
- [ ] `prefers-reduced-motion` 下动画全部关闭
