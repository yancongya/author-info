#!/usr/bin/env node
/**
 * data/ 校验入口：
 *   1. 按 manifest.schemas.datasets 加载每份 JSON Schema，校验类型 / 必填 / 枚举 / 范围
 *   2. last_updated 必须是合法的 YYYY-MM-DD
 *   3. @ref / link_ref / content / URL / priority 等跨文件规则
 *
 * 实现拆分：
 *   scripts/lib/json-schema.mjs     — 轻量 JSON Schema 校验器
 *   scripts/lib/schema-registry.mjs — manifest → schema 注册表
 *   scripts/lib/data-model.mjs      — @ref / 派生 / URL 等纯函数
 *   scripts/lib/data-rules.mjs      — 数据语义规则
 *
 * 用法：node scripts/validate-data.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { DATA_DIR, ROOT, readJson } from "./lib/files.mjs";
import { createSchemaRegistry, loadManifest } from "./lib/schema-registry.mjs";
import { checkDate, runDataRules } from "./lib/data-rules.mjs";

function datasetPath(desc) {
  return typeof desc === "string" ? desc : desc && desc.path;
}

export function run() {
  const errors = [];
  const warnings = [];
  const docs = {};
  const paths = {};

  let manifest;
  let registry;
  try {
    manifest = loadManifest();
    registry = createSchemaRegistry(manifest);
  } catch (err) {
    return { errors: [`schema / manifest 装配失败: ${err.message}`], warnings, count: 0 };
  }

  const datasets = Object.entries(manifest.datasets || {});
  for (const [key, desc] of datasets) {
    const relPath = datasetPath(desc);
    if (!relPath) {
      errors.push(`manifest.datasets.${key}: 缺少 path`);
      continue;
    }
    paths[key] = relPath;
    const file = path.join(ROOT, relPath);
    let doc;
    try {
      doc = readJson(file);
    } catch (err) {
      errors.push(`${relPath}: JSON 解析失败 — ${err.message}`);
      continue;
    }
    docs[key] = doc;
    for (const message of registry.validate(key, doc)) {
      errors.push(`${relPath}${message}`);
    }
    checkDate(doc.last_updated, relPath, errors);
  }

  // 顶层 data/*.json 必须登记；schema 在子目录，不会被这里扫到。
  const declared = new Set(Object.values(paths));
  if (fs.existsSync(DATA_DIR)) {
    for (const name of fs.readdirSync(DATA_DIR).filter((item) => item.endsWith(".json"))) {
      const relPath = `data/${name}`;
      if (!declared.has(relPath)) warnings.push(`${relPath}: 未在 manifest.datasets 中声明`);
    }
  }

  const rules = runDataRules(docs, paths);
  errors.push(...rules.errors);
  warnings.push(...rules.warnings);

  return { errors, warnings, count: datasets.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { errors, warnings, count } = run();
  for (const warning of warnings) console.warn(`WARN  ${warning}`);
  for (const error of errors) console.error(`ERROR ${error}`);
  const summary = `${count} 个数据文件 · ${errors.length} 个错误 · ${warnings.length} 个警告`;
  if (errors.length) {
    console.error(`\n✗ data: ${summary}`);
    process.exit(1);
  }
  console.log(`✓ data: ${summary}`);
}
