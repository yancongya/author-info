# 组件对接接口（author-info-sdk）

任意项目插入作者页脚 / 资料卡 / 交互卡 / 法律弹窗时，走这层 API，不要抄模板 HTML。

## 组件化结构

```text
components/
├── author-info-sdk.js          # 门面：ready / compose / setLang / setTheme
├── parts/                      # 各板块独立组件（可单独引用）
│   ├── author-card.js          # AuthorInfoParts.authorCard
│   ├── landing-footer.js       # AuthorInfoParts.landingFooter
│   ├── text-card.js            # AuthorInfoParts.textCard
│   ├── readme-author.js        # AuthorInfoParts.readmeAuthor
│   ├── legal-modals.js         # AuthorInfoParts.legalModals
│   ├── data-status.js          # AuthorInfoParts.dataStatus（预览用）
│   └── interactive-preview.js  # AuthorInfoParts.interactivePreview
└── interactive-card/           # 导航栏交互卡底层组件
```

宿主 `index.html` **只放槽位**，由 SDK 拼装：

```html
<div data-ai-slot="card"></div>
<div data-ai-slot="footer"></div>
<script src="parts/legal-modals.js"></script>
<script src="parts/author-card.js"></script>
<script src="parts/landing-footer.js"></script>
<script src="author-info-sdk.js"></script>
<script>
  AuthorInfo.ready({ dataBase: '/data/', skillBase: '/skills/author-info/' })
    .then((api) => api.compose({
      card: "[data-ai-slot='card']",
      footer: "[data-ai-slot='footer']",
    }));
</script>
```

## 组件化结构

```text
components/
├── author-info-sdk.js          # 门面：ready / compose / setLang / setTheme
├── parts/                      # 各板块独立组件（可单独引用）
│   ├── author-card.js          # AuthorInfoParts.authorCard
│   ├── landing-footer.js       # AuthorInfoParts.landingFooter
│   ├── text-card.js            # AuthorInfoParts.textCard
│   ├── readme-author.js        # AuthorInfoParts.readmeAuthor
│   ├── legal-modals.js         # AuthorInfoParts.legalModals
│   ├── data-status.js          # AuthorInfoParts.dataStatus（预览用）
│   └── interactive-preview.js  # AuthorInfoParts.interactivePreview
└── interactive-card/           # 导航栏交互卡底层组件
```

**新板块规范**：见 `component-rules.md` —— 一板块一文件、只导出 `AuthorInfoParts.*`、index 仅槽位、禁止内联渲染。

宿主 `index.html` **只放槽位**，由 SDK 拼装：

```text
skills/author-info/
├── data/*.json                 # 数据源（可换成自己的接口，见 ready({ data })）
├── components/
│   ├── author-info-sdk.js
│   ├── parts/*.js
│   └── interactive-card/
└── templates/                  # 静态参考；运行时以 parts + SDK 为准
```

## 2. 最小接入（页脚）

```html
<div id="site-foot"></div>
<script src="/path/to/author-info-sdk.js"></script>
<script>
  AuthorInfo.ready({
    dataBase: '/skills/author-info/data/',
    skillBase: '/skills/author-info/',
    lang: 'zh',          // 'zh' | 'en'
    theme: 'dark',       // 'dark' | 'light'
  }).then((api) => {
    api.mountFooter('#site-foot');
  });
</script>
```

## 3. 全量挂载

```html
<link rel="stylesheet" href="/path/to/interactive-card/interactive-card.css" />
<button id="about-btn" type="button">关于</button>
<div id="author-card"></div>
<div id="site-foot"></div>

<script src="/path/to/interactive-card/interactive-card.js"></script>
<script src="/path/to/author-info-sdk.js"></script>
<script>
  AuthorInfo.ready({
    dataBase: '/skills/author-info/data/',
    assetBase: '/skills/author-info/components/interactive-card/assets/',
    skillBase: '/skills/author-info/',
  }).then((api) => {
    api.mountAuthorCard('#author-card');
    api.mountFooter('#site-foot');
    api.mountInteractiveCard('#about-btn', 'popover'); // 或 'inline'
    // 页脚内已含法律弹窗；单独调用：api.mountLegal('#site-foot')
  });
</script>
```

## 4. 声明式（无调用挂载）

```html
<div data-author-info="footer" data-lang="zh" data-theme="dark"></div>
<div data-author-info="card"></div>
<script src="author-info-sdk.js"></script>
<script>AuthorInfo.auto({ dataBase: '/skills/author-info/data/', skillBase: '/skills/author-info/' });</script>
```

## 5. 对接参数（插入其他项目时只改这些）

| 参数 | 说明 |
|------|------|
| `dataBase` | JSON 目录。固定文件名：`profile.json` `links.json` `donate.json` `projects.json` `card.json` `legal.json` |
| `skillBase` | `profile.avatar` / `donate.qrcode` 等相对路径的解析根 |
| `assetBase` | 交互卡图标目录（png/webp） |
| `lang` / `theme` | `zh\|en` / `dark\|light` |
| `brand` | 身份覆盖：`{ name, email, bio, avatar, tagline, note, stack }`，适合一个站点只展示项目品牌 |
| `texts` | 文案覆盖：`{ explore, legal, privacy, terms, ... }` |
| `data` | 直接注入数据对象，跳过 fetch（后端 CMS / 配置中心） |

## 6. 运行时 API

```js
api.setLang('en')
api.setTheme('light')
api.setBrand({ name: 'BlendProof', tagline: '3D 审稿链接' })
api.setTexts({ legal: 'Legal' })
api.compose({ card: '#a', footer: '#b', text: '#c', readme: '#d', status: '#e', interactive: '#f' })
api.mount(el, 'authorCard')     // 任意已注册 part
api.on('ready' | 'lang' | 'theme' | 'render' | 'error', (payload) => {})
api.config()   // 当前配置快照
api.destroy()  // 清空已挂载节点
```

## 7. 槽位约定

- **页脚**：品牌栏（logo 字母 + 名称 + bio + tagline + note）/ 探索列表 / 法律与联系 / 版权条  
- **作者卡**：头像 + 资料表 + 链接 + 项目 + 打赏  
- **法律**：`#legal-privacy` / `#legal-terms`，按钮用 `data-legal-open="legal-privacy"`  
- **交互卡**：`AuthorInfoCard.mount`（SDK 内部转发），配置来自 `card.json`

## 8. 与后端对接

若站点有自己的接口，不必放 JSON 文件：

```js
const data = await fetch('/api/author-info').then(r => r.json())
AuthorInfo.ready({ data, skillBase: '/assets/author/' }).then(api => api.mountFooter('#site-foot'))
```

`data` 形状与 `data/*.json` 合并结果一致：

```js
{ profile, links, donate, projects, card, legal }
```
