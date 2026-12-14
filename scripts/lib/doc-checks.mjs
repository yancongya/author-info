/**
 * 文档 / 示例页引用检查：
 *   - SKILL.md、README、组件文档里反引号中的仓库路径必须存在
 *   - 组件 demo、预览控制台里的本地 src/href 必须存在
 */
import fs from "node:fs";
import path from "node:path";
import { ROOT, exists, read, rel } from "./files.mjs";

function componentDocs() {
  const dir = path.join(ROOT, "components");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `components/${entry.name}/README.md`)
    .filter(exists);
}

function checkDocPaths(warnings) {
  const docs = [
    "SKILL.md",
    "README.md",
    "README_EN.md",
    "specs/README.md",
    "specs/components.md",
    "components/README.md",
    "preview/README.md",
    "webui/README.md",
    ...componentDocs(),
  ];
  const prefix = /^(data|specs|components|locales|blueprints|preview|webui)\//;
  for (const doc of docs) {
    if (!exists(doc)) continue;
    const text = read(path.join(ROOT, doc));
    const re = /`([^`\n]+)`/g;
    let match;
    while ((match = re.exec(text))) {
      let candidate = match[1].trim().replace(/[，。；、）)]+$/, "");
      if (!prefix.test(candidate)) continue;
      if (/[*<>{}]/.test(candidate)) continue;
      if (!exists(candidate)) warnings.push(`文档引用的路径不存在: ${doc} → ${candidate}`);
    }
  }
}

function demoFiles() {
  const preview = [
    "preview/index.html",
    "preview/lab-frame.html",
    "webui/index.html",
    "webui/preview-frame.html",
  ]
    .filter(exists)
    .map((item) => path.join(ROOT, item));
  const componentDir = path.join(ROOT, "components");
  if (!fs.existsSync(componentDir)) return preview;
  const components = fs
    .readdirSync(componentDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) =>
      fs
        .readdirSync(path.join(componentDir, entry.name))
        .filter((file) => file.endsWith(".html"))
        .map((file) => path.join(componentDir, entry.name, file))
    );
  return [...components, ...preview];
}

function checkDemoRefs(errors) {
  for (const demo of demoFiles()) {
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
}

export function runDocChecks() {
  const errors = [];
  const warnings = [];
  checkDocPaths(warnings);
  checkDemoRefs(errors);
  return { errors, warnings };
}
