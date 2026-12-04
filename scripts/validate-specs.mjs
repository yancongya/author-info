#!/usr/bin/env node
/**
 * specs/ 结构校验：
 *   1. 每份契约都有 H1 标题
 *   2. 每份契约都有「## 验收清单」且至少一条 - [ ]
 *   3. 每份契约都在 specs/README.md 的索引里登记
 *   4. SKILL.md 引用的 specs/*.md 必须存在
 *
 * 用法：node scripts/validate-specs.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const SPECS_DIR = path.join(ROOT, "specs");
const rel = (file) => path.relative(ROOT, file).replace(/\\/g, "/");
const read = (file) => fs.readFileSync(file, "utf8");

export function run() {
  const errors = [];
  const warnings = [];
  const specFiles = fs.readdirSync(SPECS_DIR).filter((name) => name.endsWith(".md"));
  const indexPath = path.join(SPECS_DIR, "README.md");
  const index = fs.existsSync(indexPath) ? read(indexPath) : "";

  for (const name of specFiles) {
    if (name === "README.md") continue;
    const file = path.join(SPECS_DIR, name);
    const text = read(file);

    if (!/^#\s+\S/m.test(text)) {
      errors.push(`${rel(file)}: 缺少 H1 标题`);
    }
    if (!/^##\s+验收清单\s*$/m.test(text)) {
      errors.push(`${rel(file)}: 缺少「## 验收清单」`);
    }
    const boxes = text.match(/^- \[ \]/gm) || [];
    if (boxes.length === 0) {
      errors.push(`${rel(file)}: 验收清单为空（至少一条 - [ ]）`);
    }
    if (!index.includes(`\`${name}\``)) {
      errors.push(`${rel(file)}: 未在 specs/README.md 登记`);
    }
  }

  // 索引里列的契约必须存在
  for (const match of index.matchAll(/`([a-z0-9-]+\.md)`/g)) {
    const name = match[1];
    if (name === "README.md") continue;
    if (!fs.existsSync(path.join(SPECS_DIR, name))) {
      errors.push(`specs/README.md: 索引中的 ${name} 不存在`);
    }
  }

  // SKILL.md 引用的契约必须存在
  const skillPath = path.join(ROOT, "SKILL.md");
  if (fs.existsSync(skillPath)) {
    const skill = read(skillPath);
    for (const match of skill.matchAll(/`specs\/([a-z0-9-]+\.md)`/g)) {
      if (!fs.existsSync(path.join(SPECS_DIR, match[1]))) {
        errors.push(`SKILL.md: 引用的 specs/${match[1]} 不存在`);
      }
    }
  } else {
    errors.push("缺少 SKILL.md");
  }

  // 组件目录必须有对应 spec（与 check.mjs 呼应，单独跑本脚本时也能发现）
  const componentsDir = path.join(ROOT, "components");
  if (fs.existsSync(componentsDir)) {
    for (const entry of fs.readdirSync(componentsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      if (!fs.existsSync(path.join(SPECS_DIR, `${entry.name}.md`))) {
        errors.push(`components/${entry.name}/: 缺少 specs/${entry.name}.md`);
      }
    }
  }

  return { errors, warnings, count: specFiles.filter((name) => name !== "README.md").length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { errors, warnings, count } = run();
  for (const warning of warnings) console.warn(`WARN  ${warning}`);
  for (const error of errors) console.error(`ERROR ${error}`);
  const summary = `${count} 份契约 · ${errors.length} 个错误 · ${warnings.length} 个警告`;
  if (errors.length) {
    console.error(`\n✗ specs: ${summary}`);
    process.exit(1);
  }
  console.log(`✓ specs: ${summary}`);
}
