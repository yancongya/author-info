# scripts/lib

校验脚本的公共层。CLI 入口保持很薄，规则与实现分开，便于复用和测试。

| 文件 | 职责 |
|------|------|
| `files.mjs` | `ROOT` / 路径 / 读取 / `walk`，供所有脚本复用 |
| `json-schema.mjs` | 轻量 JSON Schema 2020-12 校验器，支持本仓库 schema 用到的关键字与外部 `$ref` |
| `schema-registry.mjs` | 读取 `manifest.schemas.datasets`，装配数据集 → schema 的注册表 |
| `data-model.mjs` | `@ref` 解析、`bindRoot`、项目派生、URL / priority 等纯函数 |
| `data-rules.mjs` | 跨文件数据规则：日期、引用、`link_ref` / `content`、URL 重复、cycle 同步 |
| `structure-checks.mjs` | 结构检查：JSON、必需文件、manifest 路径、组件准入、图片、水印、占位符 |
| `doc-checks.mjs` | 文档路径与 demo 引用的静态检查 |

## 入口

- `scripts/check.mjs` → `structure-checks` + `doc-checks`
- `scripts/validate-data.mjs` → `schema-registry` + `data-rules`
- `scripts/validate-specs.mjs` → 契约检查
- `scripts/test-schema.mjs` → schema / 数据规则回归测试

新增检查时优先放到对应 lib 模块，入口只负责编排与输出。
