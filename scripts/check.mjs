#!/usr/bin/env node
/**
 * author-info 结构校验。
 * 只做静态检查，不联网：
 *   1. JSON 可解析
 *   2. 必需文件存在
 *   3. data 中引用的图片存在
 *   4. 没有 "AI生成" 水印
 *   5. data 中没有占位符
 *   6. SKILL.md / README 中反引号里的仓库路径存在
 *   7. 交互卡示例页的本地 href/src 存在
 *
 * 用法：npm run check
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const errors = [];
const warnings = [];

const TEXT_EXT = new Set([".md", ".html", ".css", ".js", ".json", ".svg", ".txt", ".yml", ".yaml"]);
const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg)$/i;

function rel(file) {
  return path.relative(ROOT, file).replace(/\\/g, "/");
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function read(file) {
  return fs.readFileSync(file, "utf8");
}

function exists(relPath) {
  return fs.existsSync(path.join(ROOT, relPath));
}

const files = walk(ROOT);

// 1. JSON
for (const file of files.filter((f) => f.endsWith(".json"))) {
  try {
    JSON.parse(read(file));
  } catch (err) {
    errors.push(`JSON 解析失败: ${rel(file)} — ${err.message}`);
  }
}

// 2. 必需文件
const REQUIRED = [
  "SKILL.md",
  "README.md",
  "README_EN.md",
  "data/profile.json",
  "data/links.json",
  "data/donate.json",
  "data/projects.json",
  "data/card.json",
  "data/legal.json",
  "data/schema.json",
  "specs/README.md",
  "specs/components.md",
  "specs/footer.md",
  "specs/author-card.md",
  "specs/interactive-card.md",
  "specs/legal-modals.md",
  "specs/readme-author.md",
  "specs/text-card.md",
  "specs/donate-block.md",
  "components/README.md",
  "components/interactive-card/interactive-card.css",
  "components/interactive-card/interactive-card.js",
  "components/interactive-card/interactive-card.html",
  "components/interactive-card/README.md",
];
for (const item of REQUIRED) {
  if (!exists(item)) errors.push(`缺少必需文件: ${item}`);
}

// 2b. 可复用组件：每个组件必须有 README、demo、对应 spec，并在目录登记
const COMPONENTS_DIR = path.join(ROOT, "components");
const COMPONENT_CATALOG = exists("components/README.md") ? read(path.join(ROOT, "components/README.md")) : "";
if (fs.existsSync(COMPONENTS_DIR)) {
  for (const entry of fs.readdirSync(COMPONENTS_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const name = entry.name;
    const dir = path.join(COMPONENTS_DIR, name);
    const inner = fs.readdirSync(dir);
    if (!inner.includes("README.md")) errors.push(`组件缺少 README: components/${name}/README.md`);
    if (!inner.some((f) => f.endsWith(".html"))) errors.push(`组件缺少可运行 demo: components/${name}/*.html`);
    if (!exists(`specs/${name}.md`)) errors.push(`组件缺少契约: specs/${name}.md`);
    if (!COMPONENT_CATALOG.includes(`components/${name}/`)) {
      errors.push(`组件未登记: components/README.md 中没有 components/${name}/`);
    }
  }
}

// 2c. 禁止重新引入固定模板目录
for (const banned of ["templates", "patterns"]) {
  if (fs.existsSync(path.join(ROOT, banned))) {
    errors.push(`不要重新引入 ${banned}/：固定输出模板已移除，交互组件请走 components/ + specs/`);
  }
}

// 3. data 中引用的图片
const DATA_DIR = path.join(ROOT, "data");
function collectStrings(value, out = []) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => collectStrings(v, out));
  return out;
}
for (const file of files.filter((f) => f.startsWith(DATA_DIR) && f.endsWith(".json"))) {
  let json;
  try {
    json = JSON.parse(read(file));
  } catch {
    continue;
  }
  for (const value of collectStrings(json)) {
    if (!IMAGE_EXT.test(value) || /^(https?:|data:)/.test(value)) continue;
    // 只检查“像路径”的字符串，跳过说明文字
    if (!/^[A-Za-z0-9._/@-]+$/.test(value)) continue;
    const target = path.resolve(ROOT, value);
    if (!fs.existsSync(target)) errors.push(`图片不存在: ${rel(file)} → ${value}`);
  }
}

// 4. 水印
for (const file of files.filter((f) => TEXT_EXT.has(path.extname(f).toLowerCase()))) {
  const text = read(file);
  if (text.includes("AI生成") || text.includes("data-aigc-mark")) {
    errors.push(`发现 AI 水印: ${rel(file)}`);
  }
}

// 5. data 中的占位符
for (const file of files.filter((f) => f.startsWith(DATA_DIR) && f.endsWith(".json"))) {
  const text = read(file);
  if (/your-(username|name|email)|example\.com/i.test(text)) {
    errors.push(`data 中发现占位符: ${rel(file)}`);
  }
}

// 6. SKILL.md / README / 组件文档中的仓库路径
const componentDocs = fs.existsSync(COMPONENTS_DIR)
  ? fs
      .readdirSync(COMPONENTS_DIR, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => `components/${e.name}/README.md`)
      .filter(exists)
  : [];
const PATH_DOCS = [
  "SKILL.md",
  "README.md",
  "README_EN.md",
  "specs/README.md",
  "specs/components.md",
  "components/README.md",
  ...componentDocs,
];
const PATH_PREFIX = /^(data|specs|components|locales)\//;
for (const doc of PATH_DOCS) {
  if (!exists(doc)) continue;
  const text = read(path.join(ROOT, doc));
  const re = /`([^`\n]+)`/g;
  let match;
  while ((match = re.exec(text))) {
    let candidate = match[1].trim();
    candidate = candidate.replace(/[，。；、）)]+$/, "");
    if (!PATH_PREFIX.test(candidate)) continue;
    if (/[*<>{}]/.test(candidate)) continue;
    if (!exists(candidate)) warnings.push(`文档引用的路径不存在: ${doc} → ${candidate}`);
  }
}

// 7. 组件 demo 的本地引用
const componentDemos = fs.existsSync(COMPONENTS_DIR)
  ? fs
      .readdirSync(COMPONENTS_DIR, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .flatMap((e) =>
        fs
          .readdirSync(path.join(COMPONENTS_DIR, e.name))
          .filter((f) => f.endsWith(".html"))
          .map((f) => path.join(COMPONENTS_DIR, e.name, f))
      )
  : [];
for (const demo of componentDemos) {
  const text = read(demo);
  const re = /(?:src|href)="([^"]+)"/g;
  let match;
  while ((match = re.exec(text))) {
    const url = match[1].trim();
    if (!url || /^(https?:|data:|#|mailto:|\/\/)/.test(url)) continue;
    const target = path.resolve(path.dirname(demo), url.split("?")[0].split("#")[0]);
    if (!fs.existsSync(target)) errors.push(`示例页引用不存在: ${rel(demo)} → ${url}`);
  }
}

// 输出
for (const warning of warnings) console.warn(`WARN  ${warning}`);
for (const error of errors) console.error(`ERROR ${error}`);

const summary = `${files.length} 个文件 · ${errors.length} 个错误 · ${warnings.length} 个警告`;
if (errors.length) {
  console.error(`\n✗ ${summary}`);
  process.exit(1);
}
console.log(`✓ ${summary}`);
