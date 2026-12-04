#!/usr/bin/env node
/**
 * data/ 校验：
 *   1. 按文件名匹配 schema.json 的分支，校验类型 / 必填 / 枚举 / 范围
 *   2. last_updated 必须是合法的 YYYY-MM-DD
 *   3. URL 必须是 http(s)，priority 不能重复
 *   4. 打赏 enabled 项至少要有 url 或 qrcode
 *   5. card.cycle 的 URL 必须能在 links.json / donate.json 找到（防止失同步）
 *   6. links / donate 内不能重复 URL；links 与 projects 允许各保留一次
 *
 * 用法：node scripts/validate-data.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const DATA_DIR = path.join(ROOT, "data");
const schema = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "schema.json"), "utf8"));
const branches = new Map((schema.oneOf || []).map((b) => [b.title, b]));

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const rel = (file) => path.relative(ROOT, file).replace(/\\/g, "/");

function typeOf(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number" && Number.isInteger(value)) return "integer";
  return typeof value;
}

function typeMatches(expected, value) {
  const actual = typeOf(value);
  if (expected === "number") return actual === "number" || actual === "integer";
  return actual === expected;
}

function resolveRef(ref) {
  if (typeof ref !== "string" || !ref.startsWith("#/")) return null;
  return ref
    .slice(2)
    .split("/")
    .reduce((node, key) => (node == null ? null : node[key]), schema);
}

function validateNode(node, value, ptr, out) {
  if (!node || typeof node !== "object") return;

  if (node.$ref) {
    const target = resolveRef(node.$ref);
    if (!target) {
      out.push(`${ptr}: 无法解析 $ref ${node.$ref}`);
      return;
    }
    validateNode(target, value, ptr, out);
    return;
  }

  if (node.oneOf) {
    const results = node.oneOf.map((sub) => {
      const inner = [];
      validateNode(sub, value, ptr, inner);
      return inner;
    });
    const passing = results.filter((r) => r.length === 0).length;
    if (passing === 0) {
      // 取错误最少的分支，避免把多个分支的错误全部堆出来
      const best = results.reduce((a, b) => (a.length <= b.length ? a : b));
      out.push(...best);
    } else if (passing > 1) {
      out.push(`${ptr}: 同一个值匹配了多个 oneOf 分支`);
    }
    return;
  }

  if (Array.isArray(node.type)) {
    if (!node.type.some((t) => typeMatches(t, value))) {
      out.push(`${ptr}: 期望 ${node.type.join(" | ")}，实际 ${typeOf(value)}`);
      return;
    }
  } else if (node.type && !typeMatches(node.type, value)) {
    out.push(`${ptr}: 期望 ${node.type}，实际 ${typeOf(value)}`);
    return;
  }

  if (Array.isArray(node.enum) && !node.enum.includes(value)) {
    out.push(`${ptr}: 值 ${JSON.stringify(value)} 不在允许范围`);
  }

  if (typeof value === "string" && node.minLength != null && value.length < node.minLength) {
    out.push(`${ptr}: 长度不能小于 ${node.minLength}`);
  }

  if (typeof value === "number" && node.minimum != null && value < node.minimum) {
    out.push(`${ptr}: 不能小于 ${node.minimum}`);
  }

  if (Array.isArray(value)) {
    if (node.items && typeof node.items === "object") {
      value.forEach((item, i) => validateNode(node.items, item, `${ptr}[${i}]`, out));
    }
    return;
  }

  if (value && typeof value === "object") {
    for (const key of node.required || []) {
      if (!has(value, key)) out.push(`${ptr}.${key}: 缺少必填字段`);
    }
    if (node.minProperties != null && Object.keys(value).length < node.minProperties) {
      out.push(`${ptr}: 至少需要 ${node.minProperties} 个字段`);
    }
    for (const [key, child] of Object.entries(value)) {
      if (node.properties && has(node.properties, key)) {
        validateNode(node.properties[key], child, `${ptr}.${key}`, out);
      } else if (node.additionalProperties === false) {
        out.push(`${ptr}.${key}: 不允许的字段`);
      } else if (node.additionalProperties && typeof node.additionalProperties === "object") {
        validateNode(node.additionalProperties, child, `${ptr}.${key}`, out);
      }
    }
  }
}

/** 校验一个文档对应该文件名的 schema 分支，返回错误字符串数组。 */
export function validateDocument(fileName, doc) {
  const branch = branches.get(fileName);
  if (!branch) return [`schema.json 中没有 ${fileName} 的契约分支`];
  const out = [];
  validateNode(branch, doc, "$", out);
  return out;
}

function checkDate(value, where, errors) {
  if (value == null) return;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    errors.push(`${where}: last_updated 必须是 YYYY-MM-DD`);
    return;
  }
  const time = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) {
    errors.push(`${where}: ${value} 不是有效日期`);
  }
}

const isHttpUrl = (value) => typeof value === "string" && /^https?:\/\/\S+$/i.test(value);
const isEmail = (value) => typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

function urlEntries(collection, field = "url") {
  return Object.entries(collection || {})
    .map(([key, item]) => ({ key, url: item && item[field] }))
    .filter((item) => typeof item.url === "string" && item.url.length > 0);
}

function findDuplicates(entries) {
  const seen = new Map();
  const dups = [];
  for (const { key, url } of entries) {
    if (!seen.has(url)) seen.set(url, []);
    seen.get(url).push(key);
  }
  for (const [url, keys] of seen) if (keys.length > 1) dups.push({ url, keys });
  return dups;
}

function checkPriorities(collection, where, errors) {
  const seen = new Map();
  for (const [key, item] of Object.entries(collection || {})) {
    const p = item && item.priority;
    if (typeof p !== "number") continue;
    if (!seen.has(p)) seen.set(p, []);
    seen.get(p).push(key);
  }
  for (const [p, keys] of seen) {
    if (keys.length > 1) errors.push(`${where}: priority ${p} 被重复使用（${keys.join(", ")}）`);
  }
}

export function run() {
  const errors = [];
  const warnings = [];
  const docs = {};

  const dataFiles = fs
    .readdirSync(DATA_DIR)
    .filter((name) => name.endsWith(".json") && name !== "schema.json");

  for (const name of dataFiles) {
    const file = path.join(DATA_DIR, name);
    let doc;
    try {
      doc = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (err) {
      errors.push(`data/${name}: JSON 解析失败 — ${err.message}`);
      continue;
    }
    docs[name] = doc;
    for (const message of validateDocument(name, doc)) {
      errors.push(`data/${name}${message}`);
    }
    checkDate(doc.last_updated, `data/${name}`, errors);
  }

  const profile = docs["profile.json"] || {};
  const links = docs["links.json"]?.links || {};
  const donate = docs["donate.json"]?.methods || {};
  const projects = docs["projects.json"]?.projects || {};
  const card = docs["card.json"] || {};
  const legal = docs["legal.json"] || {};

  // 邮箱
  if (profile.email != null && !isEmail(profile.email)) {
    errors.push(`data/profile.json: email 格式无效（${profile.email}）`);
  }
  if (legal.contact_email != null && !isEmail(legal.contact_email)) {
    errors.push(`data/legal.json: contact_email 格式无效（${legal.contact_email}）`);
  }
  if (card.copy?.email != null && !isEmail(card.copy.email)) {
    errors.push(`data/card.json: copy.email 格式无效（${card.copy.email}）`);
  }

  // URL 协议
  for (const [key, item] of Object.entries(links)) {
    if (item?.url != null && !isHttpUrl(item.url)) {
      errors.push(`data/links.json: ${key}.url 必须是 http(s) 地址`);
    }
  }
  for (const [key, item] of Object.entries(projects)) {
    if (item?.url != null && !isHttpUrl(item.url)) {
      errors.push(`data/projects.json: ${key}.url 必须是 http(s) 地址`);
    }
  }
  for (const [key, item] of Object.entries(donate)) {
    if (item?.url != null && !isHttpUrl(item.url)) {
      errors.push(`data/donate.json: ${key}.url 必须是 http(s) 地址`);
    }
    if (item?.enabled === true && !item.url && !item.qrcode) {
      errors.push(`data/donate.json: ${key} 已启用，但既没有 url 也没有 qrcode`);
    }
  }

  // URL 重复：links / projects / donate 内部；links 与 donate 之间
  const linkEntries = urlEntries(links);
  const projectEntries = urlEntries(projects);
  const donateEntries = urlEntries(donate);

  for (const dup of findDuplicates(linkEntries)) {
    errors.push(`data/links.json: URL 重复（${dup.keys.join(", ")}）→ ${dup.url}`);
  }
  for (const dup of findDuplicates(projectEntries)) {
    errors.push(`data/projects.json: URL 重复（${dup.keys.join(", ")}）→ ${dup.url}`);
  }
  for (const dup of findDuplicates(donateEntries)) {
    errors.push(`data/donate.json: URL 重复（${dup.keys.join(", ")}）→ ${dup.url}`);
  }
  const donateUrlSet = new Set(donateEntries.map((item) => item.url));
  for (const entry of linkEntries) {
    if (donateUrlSet.has(entry.url)) {
      errors.push(`跨文件 URL 重复: links.${entry.key} 与 donate.json 指向同一地址 ${entry.url}`);
    }
  }

  // priority 唯一
  checkPriorities(links, "data/links.json", errors);
  checkPriorities(projects, "data/projects.json", errors);
  checkPriorities(donate, "data/donate.json", errors);

  // 交互卡 copy 与源同步
  const knownUrls = new Set([...linkEntries, ...donateEntries].map((item) => item.url));
  for (const [i, item] of (card.cycle || []).entries()) {
    const copy = item?.copy;
    if (!isHttpUrl(copy)) continue; // 允许未来复制非 URL 文本
    if (!knownUrls.has(copy)) {
      errors.push(
        `data/card.json: cycle[${i}] (${item.id || "?"}) 的 copy 地址在 links.json / donate.json 中找不到，可能已失同步 → ${copy}`
      );
    }
  }

  // cycle.id 最好能对应 links / donate 的 key
  for (const [i, item] of (card.cycle || []).entries()) {
    const id = item?.id;
    if (!id) continue;
    if (!has(links, id) && !has(donate, id)) {
      warnings.push(`data/card.json: cycle[${i}] 的 id "${id}" 在 links.json / donate.json 中没有对应项`);
    }
  }

  return { errors, warnings, count: dataFiles.length };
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
