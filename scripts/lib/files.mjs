/**
 * 仓库文件访问的最小公共层。
 * 所有脚本从这里取 ROOT / 路径 / 读取函数，避免各自重复实现。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
export const DATA_DIR = path.join(ROOT, "data");

export function rel(file) {
  return path.relative(ROOT, file).replace(/\\/g, "/");
}

export function read(file) {
  return fs.readFileSync(file, "utf8");
}

export function readJson(file) {
  return JSON.parse(read(file));
}

export function exists(relPath) {
  return fs.existsSync(path.join(ROOT, relPath));
}

export function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}
