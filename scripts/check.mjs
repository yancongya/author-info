#!/usr/bin/env node
/**
 * author-info 结构校验入口。
 * 规则实现：
 *   scripts/lib/structure-checks.mjs — JSON / 必需文件 / manifest / 组件 / 图片 / 水印
 *   scripts/lib/doc-checks.mjs       — 文档路径 / demo 引用
 *
 * 用法：npm run check:structure
 */
import { runDocChecks } from "./lib/doc-checks.mjs";
import { runStructureChecks } from "./lib/structure-checks.mjs";

const structure = runStructureChecks();
const docs = runDocChecks();
const errors = [...structure.errors, ...docs.errors];
const warnings = [...structure.warnings, ...docs.warnings];

for (const warning of warnings) console.warn(`WARN  ${warning}`);
for (const error of errors) console.error(`ERROR ${error}`);

const summary = `${structure.count} 个文件 · ${errors.length} 个错误 · ${warnings.length} 个警告`;
if (errors.length) {
  console.error(`\n✗ ${summary}`);
  process.exit(1);
}
console.log(`✓ ${summary}`);
