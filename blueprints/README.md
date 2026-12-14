# 结构蓝图（Blueprints）

蓝图描述**输出的区块顺序、槽位和必填字段**，不包含颜色、字体、间距、CSS 类名或 DOM 结构。

## 与 specs 的区别

| 目录 | 作用 | 是否可违反 |
|---|---|---|
| `specs/*.md` | 输出契约：必须包含什么、语义、无障碍、验收 | 不可违反 |
| `blueprints/*.md` | 推荐结构：区块顺序、槽位、字段来源 | 可复用，也可忽略后按 spec 重新设计 |

## 使用方式

- 想快速产出结构稳定的输出：读对应 blueprint，按槽位填充数据。
- 想为宿主重新设计：只读 spec，忽略 blueprint 的版式建议。
- 任何 blueprint 都不能替代 spec 的验收清单。

## 当前蓝图

- `footer.md`：站点页脚
- `author-card.md`：作者档案卡
- `readme-author.md`：README 作者区

蓝图 front matter 约定：

```yaml
---
surface: footer          # 输出面
requires: [brand, ...]   # 必含区块
slots:                   # 槽位 -> 数据来源
  brand: { source: profile, fields: [name, bio] }
---
```
