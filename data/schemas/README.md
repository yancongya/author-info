# 数据 schema

每个数据集一份 JSON Schema，按 `manifest.schemas.datasets` 注册；`common.json` 存放跨文件复用的定义。

```text
data/schemas/
├── common.json      # $defs：i18n_text / priority / status / enabled_flag
├── profile.json
├── links.json
├── donate.json
├── projects.json
├── site.json
├── card.json
└── legal.json
```

## 约定

- 使用 JSON Schema 2020-12；共享定义走 `common.json#/$defs/<name>`。
- 数据集文件名与 schema 文件名一一对应，key 由 `manifest.schemas.datasets` 显式声明。
- 新数据集：先在 `manifest.datasets` 声明数据文件，再在 `manifest.schemas.datasets` 声明 schema，最后补 `data/schemas/<key>.json`。
- 校验入口：`npm run check:data`。校验器在 `scripts/lib/json-schema.mjs`，只实现本仓库用到的关键字；足够严格，也不引入运行时依赖。

## 与组件契约的区别

- `data/schemas/*`：作者数据文件的字段契约，服务校验与 agent 读取。
- `components/interactive-card/card.schema.json`：组件公开配置契约，服务宿主项目接入；它允许 `data/card.json` 的 v3 与旧版字段。
