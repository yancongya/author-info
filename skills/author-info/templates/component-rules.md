# 原子化 / 组件化规范（强制）

> 适用于 author-info skill 及预览壳。**以后任何升级、任何新板块都必须遵守。**

## 原则

1. **一板块 = 一文件 = 一导出**  
   放在 `skills/author-info/components/parts/<name>.js`，挂到 `AuthorInfoParts.<name>`。
2. **`index.html` / 宿主页只写槽位与整合**  
   禁止在 HTML/app.js 里内联板块 DOM 与业务渲染逻辑。
3. **组件自包含**  
   每个 part 提供 `render(el, ctx)`（及可选 `html(ctx)` / `wire(root)` / `text(ctx)`），样式随组件输出，不依赖预览壳 CSS。
4. **统一上下文 `ctx`**  
   `{ data, lang, theme, skillBase, assetBase, t, brand, escapeHtml, pickI18n, byPriority, enabledDonate, resolveAsset }`  
   禁止在 part 内直接 `fetch` 或写死作者数据。
5. **对接走 SDK**  
   `AuthorInfo.ready().then(api => api.compose({ slotName: selector }))`  
   或 `api.mountXxx(el)` / `api.mount(el, 'partName')`。  
   语言/主题用 `setLang` / `setTheme` 触发全量 `rerender`，part 不自建状态机。
6. **可单独引用**  
   新 part 可被其他项目只引 `parts/<name>.js` + `author-info-sdk.js`，不必带上整个预览页。
7. **必须适配手机（强制）**  
   每个 part 样式内自带 `@media (max-width: 640px)`（必要时 400px）；多列改单列、触控目标 ≥ 40px、长 URL `word-break`、禁止横向撑破。交互卡 / 弹窗小屏单独收紧。

## 新板块清单

- [ ] 新建 `components/parts/<name>.js`（`AuthorInfoParts.<name> = { name, render }`）
- [ ] 在 `author-info-sdk.js` 增加 `mount<Name>()` 或纳入 `compose` / `hydrate` 映射
- [ ] `index.html` 只加 `<div data-ai-slot="<slot>">` 与 script 标签
- [ ] `app.js` 的 `compose({...})` 映射一行
- [ ] 更新 `templates/integration-sdk.md` 组件表
- [ ] 保持 lang/theme 可重渲染；文案走 `t()`，字段走 `ctx.data`

## 反模式（禁止）

- 在 `index.html` 写死作者信息 / 板块 HTML
- 在 `app.js` 写 `renderXxx` 拼大段 DOM
- part 内写死绝对路径或 `skills/author-info/...`
- 新板块只改预览页、不导出 `AuthorInfoParts.*`

## 预览壳约定（index.html）

- 顶栏 `.site-header--sticky` 吸顶；语言 / 主题 / **板块 Tab** / **设计 Tab** 都只放壳层。
- 板块 Tab：`[data-tab]` + `[data-tab-panel]`，逻辑在 `app.js` 的 `bindPreviewTabs`（壳层 UI，不写进 parts）。
- 多套设计：`[data-design="a|b|…"]` → `body[data-preview-design]`，新设计优先做成 `parts/*` 变体或 `data-preview-design` 分支样式，**不要**把设计稿塞回 `index.html`。

## 现有 parts

| Part | 槽位名 | mount |
|------|--------|-------|
| authorCard | `card` | `mountAuthorCard` |
| landingFooter | `footer` | `mountFooter` |
| textCard | `text` | `mountTextCard` |
| readmeAuthor | `readme` | `mountReadme` |
| legalModals | （由 footer 组合） | `mountLegal` |
| dataStatus | `status` | `mountStatus` |
| interactivePreview | `interactive` | `mountInteractivePreview` |
