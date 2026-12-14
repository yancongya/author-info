/**
 * 结构类静态检查：JSON 可解析、必需文件、manifest 路径、组件准入、
 * 禁止目录、分发包、data 图片、水印、占位符。
 */
import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, ROOT, exists, read, rel, walk } from "./files.mjs";

const TEXT_EXT = new Set([".md", ".html", ".css", ".js", ".json", ".svg", ".txt", ".yml", ".yaml"]);
const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg)$/i;

const REQUIRED = [
  "SKILL.md",
  "README.md",
  "README_EN.md",
  "manifest.json",
  "data/profile.json",
  "data/links.json",
  "data/donate.json",
  "data/projects.json",
  "data/site.json",
  "data/card.json",
  "data/legal.json",
  "data/schemas/README.md",
  "data/schemas/common.json",
  "data/content/README.md",
  "specs/README.md",
  "specs/components.md",
  "specs/footer.md",
  "specs/author-card.md",
  "specs/interactive-card.md",
  "specs/legal-modals.md",
  "specs/readme-author.md",
  "specs/text-card.md",
  "specs/donate-block.md",
  "blueprints/README.md",
  "blueprints/footer.md",
  "blueprints/author-card.md",
  "blueprints/readme-author.md",
  "components/README.md",
  "components/interactive-card/interactive-card.css",
  "components/interactive-card/interactive-card.js",
  "components/interactive-card/interactive-card.html",
  "components/interactive-card/README.md",
  "components/interactive-card/card.schema.json",
  "preview/index.html",
  "preview/README.md",
  "preview/lab.js",
  "preview/lab-frame.html",
  "webui/index.html",
  "webui/README.md",
  "webui/webui.css",
  "webui/app.js",
  "webui/lib/api.js",
  "webui/lib/editor.js",
  "webui/preview-frame.html",
  "webui/preview-bridge.js",
  "webui/frame.css",
];

function checkJson(files, errors) {
  for (const file of files.filter((item) => item.endsWith(".json"))) {
    try {
      JSON.parse(read(file));
    } catch (err) {
      errors.push(`JSON 解析失败: ${rel(file)} — ${err.message}`);
    }
  }
}

function checkRequired(errors) {
  for (const item of REQUIRED) {
    if (!exists(item)) errors.push(`缺少必需文件: ${item}`);
  }
}

function readManifest(errors) {
  if (!exists("manifest.json")) return null;
  try {
    return JSON.parse(read(path.join(ROOT, "manifest.json")));
  } catch (err) {
    errors.push(`manifest.json 解析失败: ${err.message}`);
    return null;
  }
}

function checkManifest(manifest, errors, warnings) {
  if (!manifest) return;
  const groups = ["datasets", "specs", "blueprints"];
  for (const group of groups) {
    for (const [key, value] of Object.entries(manifest[group] || {})) {
      const relPath = typeof value === "string" ? value : value && value.path;
      if (!relPath || /[{}]/.test(relPath)) continue;
      if (!exists(relPath)) errors.push(`manifest.${group}.${key} 指向的文件不存在: ${relPath}`);
    }
  }

  const schemas = manifest.schemas || {};
  if (schemas.common && !exists(schemas.common)) {
    errors.push(`manifest.schemas.common 不存在: ${schemas.common}`);
  }
  for (const [key, relPath] of Object.entries(schemas.datasets || {})) {
    if (!relPath || /[{}]/.test(relPath)) continue;
    if (!exists(relPath)) errors.push(`manifest.schemas.datasets.${key} 不存在: ${relPath}`);
  }
  for (const key of Object.keys(manifest.datasets || {})) {
    if (!schemas.datasets || !schemas.datasets[key]) {
      errors.push(`manifest.schemas.datasets 缺少数据集 ${key} 的 schema`);
    }
  }
  for (const key of Object.keys(schemas.datasets || {})) {
    if (!manifest.datasets || !manifest.datasets[key]) {
      warnings.push(`manifest.schemas.datasets.${key} 没有对应的 datasets 声明`);
    }
  }

  for (const [key, item] of Object.entries(manifest.components || {})) {
    for (const field of ["entry", "style", "demo", "schema", "spec"]) {
      const relPath = item && item[field];
      if (relPath && !exists(relPath)) errors.push(`manifest.components.${key}.${field} 不存在: ${relPath}`);
    }
  }
}

function checkComponents(errors) {
  const dir = path.join(ROOT, "components");
  if (!fs.existsSync(dir)) return;
  const catalog = exists("components/README.md") ? read(path.join(ROOT, "components/README.md")) : "";
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const name = entry.name;
    const inner = fs.readdirSync(path.join(dir, name));
    if (!inner.includes("README.md")) errors.push(`组件缺少 README: components/${name}/README.md`);
    if (!inner.some((file) => file.endsWith(".html"))) errors.push(`组件缺少可运行 demo: components/${name}/*.html`);
    if (!exists(`specs/${name}.md`)) errors.push(`组件缺少契约: specs/${name}.md`);
    if (!catalog.includes(`components/${name}/`)) {
      errors.push(`组件未登记: components/README.md 中没有 components/${name}/`);
    }
  }
}

function checkBannedDirs(errors) {
  for (const banned of ["templates", "patterns"]) {
    if (fs.existsSync(path.join(ROOT, banned))) {
      errors.push(`不要重新引入 ${banned}/：固定输出模板已移除，交互组件请走 components/ + specs/`);
    }
  }
}

function checkPackage(errors, warnings) {
  const pkg = exists("package.json") ? JSON.parse(read(path.join(ROOT, "package.json"))) : {};
  for (const local of ["preview", "webui"]) {
    if (Array.isArray(pkg.files) && pkg.files.some((item) => item === local || item.startsWith(local + "/"))) {
      errors.push(`package.json: files 不能包含 ${local}/，本地预览 / 编辑台不随 skill 分发`);
    }
  }
  if (Array.isArray(pkg.files)) {
    for (const item of ["manifest.json", "blueprints"]) {
      if (!pkg.files.includes(item)) warnings.push(`package.json: files 建议包含 ${item}`);
    }
  }
}

function collectStrings(value, out = []) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((item) => collectStrings(item, out));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => collectStrings(item, out));
  return out;
}

function topLevelDataJson() {
  if (!fs.existsSync(DATA_DIR)) return [];
  return fs
    .readdirSync(DATA_DIR)
    .filter((name) => name.endsWith(".json"))
    .map((name) => path.join(DATA_DIR, name));
}

function checkImages(errors) {
  for (const file of topLevelDataJson()) {
    let json;
    try {
      json = JSON.parse(read(file));
    } catch {
      continue;
    }
    for (const value of collectStrings(json)) {
      if (!IMAGE_EXT.test(value) || /^(https?:|data:)/.test(value)) continue;
      if (!/^[A-Za-z0-9._/@-]+$/.test(value)) continue;
      if (!fs.existsSync(path.resolve(ROOT, value))) errors.push(`图片不存在: ${rel(file)} → ${value}`);
    }
  }
}

function checkWatermarks(files, errors) {
  for (const file of files.filter((item) => TEXT_EXT.has(path.extname(item).toLowerCase()))) {
    const text = read(file);
    if (text.includes("AI生成") || text.includes("data-aigc-mark")) {
      errors.push(`发现 AI 水印: ${rel(file)}`);
    }
  }
}

function checkPlaceholders(errors) {
  for (const file of topLevelDataJson()) {
    const text = read(file);
    if (/your-(username|name|email)|example\.com/i.test(text)) {
      errors.push(`data 中发现占位符: ${rel(file)}`);
    }
  }
}

export function runStructureChecks() {
  const errors = [];
  const warnings = [];
  const files = walk(ROOT);

  checkJson(files, errors);
  checkRequired(errors);
  const manifest = readManifest(errors);
  checkManifest(manifest, errors, warnings);
  checkComponents(errors);
  checkBannedDirs(errors);
  checkPackage(errors, warnings);
  checkImages(errors);
  checkWatermarks(files, errors);
  checkPlaceholders(errors);

  return { errors, warnings, count: files.length };
}
