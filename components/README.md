# 可复用交互组件

这里只放**交互 / 行为复杂、值得复用**的组件，不放静态视觉模板。准入标准见 `specs/components.md`。

| 组件 | 用途 | 数据 | 契约 |
|------|------|------|------|
| `components/interactive-card/` | 导航栏 About Me 交互弹窗（首个准入组件） | `data/card.json`（`@ref` 绑定） | `specs/interactive-card.md`、`card.schema.json` |

## 什么时候新增组件

先过 `specs/components.md` 的四条准入标准。最常见的判断：

| 情况 | 做法 |
|------|------|
| 有状态、键盘 / 焦点、手势、动效时序、复制等行为 | 可以做成组件 |
| 只是某套配色、字体、间距的静态排版 | 不进组件，按 `specs/<surface>.md` 现场生成 |
| 页脚 / 作者档案 / 法律弹窗 | 不进组件，按 spec 生成 |
| 想把现成页面整块复制走 | 不进组件，只保留 spec |

## 新增步骤

1. 建 `components/<name>/`：`README.md`、`<name>.css`、`<name>.js`、`demo.html`（可选 `assets/`）。
2. 写 `specs/<name>.md`：必含信息、交互规则、无障碍、验收清单。
3. 在本文件表格和 `specs/README.md` 的契约表登记。
4. 运行 `npm run check`。

## 命名约定

- 目录用 kebab-case：`interactive-card`
- CSS 前缀取缩写：`aic-`，根类 `<prefix>-root`，其余 `<prefix>-*`
- JS 暴露单一入口（如 `AuthorInfoCard.mount`），不污染全局
- 组件配置优先来自 `data/*.json`，其次由调用方传入
