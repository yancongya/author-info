/**
 * 数据语义规则：日期、@ref、项目 link_ref / content、URL 与 priority 一致性。
 * 字段类型 / 必填 / 枚举由 data/schemas/*.json 负责，这里只做跨文件与业务约束。
 */
import fs from "node:fs";
import path from "node:path";
import { ROOT, rel } from "./files.mjs";
import {
  bindRoot,
  checkPriorities,
  collectRefs,
  enrichCycle,
  enrichProjects,
  findDuplicates,
  getPath,
  isEmail,
  isHttpUrl,
  resolveDeep,
  urlEntries,
} from "./data-model.mjs";

export function checkDate(value, where, errors) {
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

function pathOf(key, paths) {
  return paths[key] || `data/${key}.json`;
}

export function runDataRules(docs, datasetPaths = {}) {
  const errors = [];
  const warnings = [];
  const root = bindRoot(docs);
  const { profile, links, donate, site, card, legal } = root;
  const projects = enrichProjects(root.projects, root);
  const cardResolved = resolveDeep(card, root);
  cardResolved.cycle = enrichCycle(cardResolved.cycle, root);
  const legalResolved = resolveDeep(legal, root);

  if (!docs.site) errors.push("缺少 data/site.json（品牌 / 产品 / 站点联系人）");

  // @ref 必须能解析
  for (const [key, doc] of [
    ["card", card],
    ["legal", legal],
  ]) {
    for (const ref of collectRefs(doc)) {
      if (getPath(root, ref.slice(1)) === undefined) {
        errors.push(`${pathOf(key, datasetPaths)}: 引用无法解析 ${ref}`);
      }
    }
  }

  // 邮箱
  if (profile.email != null && !isEmail(profile.email)) {
    errors.push(`${pathOf("profile", datasetPaths)}: email 格式无效（${profile.email}）`);
  }
  if (site.contact?.email != null && !isEmail(site.contact.email)) {
    errors.push(`${pathOf("site", datasetPaths)}: contact.email 格式无效（${site.contact.email}）`);
  }
  if (site.contact?.legal != null && !isEmail(site.contact.legal)) {
    errors.push(`${pathOf("site", datasetPaths)}: contact.legal 格式无效（${site.contact.legal}）`);
  }
  if (legalResolved.contact_email != null && !isEmail(legalResolved.contact_email)) {
    errors.push(`${pathOf("legal", datasetPaths)}: contact_email 格式无效（${legalResolved.contact_email}）`);
  }
  if (cardResolved.copy?.email != null && !isEmail(cardResolved.copy.email)) {
    errors.push(`${pathOf("card", datasetPaths)}: copy.email 格式无效（${cardResolved.copy.email}）`);
  }

  // URL 协议
  for (const [key, item] of Object.entries(links)) {
    if (item?.url != null && !isHttpUrl(item.url)) {
      errors.push(`${pathOf("links", datasetPaths)}: ${key}.url 必须是 http(s) 地址`);
    }
  }
  if (site.brand?.url != null && !isHttpUrl(site.brand.url)) {
    errors.push(`${pathOf("site", datasetPaths)}: brand.url 必须是 http(s) 地址`);
  }
  for (const [key, item] of Object.entries(projects)) {
    if (item?.url != null && !isHttpUrl(item.url)) {
      errors.push(`${pathOf("projects", datasetPaths)}: ${key}.url 必须是 http(s) 地址`);
    }
    if (!item?.url && !item?.link_ref) {
      errors.push(`${pathOf("projects", datasetPaths)}: ${key} 必须提供 url 或 link_ref`);
    }
    if (item?.link_ref && !Object.prototype.hasOwnProperty.call(links, item.link_ref)) {
      errors.push(
        `${pathOf("projects", datasetPaths)}: ${key}.link_ref "${item.link_ref}" 在 links.json 中不存在`
      );
    }
    if (item?.content) {
      for (const lang of ["zh", "en"]) {
        const file = path.join(ROOT, "data/content/projects", `${item.content}.${lang}.md`);
        if (!fs.existsSync(file)) {
          warnings.push(`${pathOf("projects", datasetPaths)}: ${key} 缺少内容文件 ${rel(file)}`);
        }
      }
    }
  }
  for (const [key, item] of Object.entries(donate)) {
    if (item?.url != null && !isHttpUrl(item.url)) {
      errors.push(`${pathOf("donate", datasetPaths)}: ${key}.url 必须是 http(s) 地址`);
    }
    if (item?.enabled === true && !item.url && !item.qrcode) {
      errors.push(`${pathOf("donate", datasetPaths)}: ${key} 已启用，但既没有 url 也没有 qrcode`);
    }
  }

  // URL 重复：links / projects / donate 内部；links 与 donate 之间
  const linkEntries = urlEntries(links);
  const projectEntries = urlEntries(projects);
  const donateEntries = urlEntries(donate);

  for (const dup of findDuplicates(linkEntries)) {
    errors.push(`${pathOf("links", datasetPaths)}: URL 重复（${dup.keys.join(", ")}）→ ${dup.url}`);
  }
  for (const dup of findDuplicates(projectEntries)) {
    errors.push(`${pathOf("projects", datasetPaths)}: URL 重复（${dup.keys.join(", ")}）→ ${dup.url}`);
  }
  for (const dup of findDuplicates(donateEntries)) {
    errors.push(`${pathOf("donate", datasetPaths)}: URL 重复（${dup.keys.join(", ")}）→ ${dup.url}`);
  }
  const donateUrlSet = new Set(donateEntries.map((item) => item.url));
  for (const entry of linkEntries) {
    if (donateUrlSet.has(entry.url)) {
      errors.push(`跨文件 URL 重复: links.${entry.key} 与 donate.json 指向同一地址 ${entry.url}`);
    }
  }

  // priority 唯一
  checkPriorities(links, pathOf("links", datasetPaths), errors);
  checkPriorities(projects, pathOf("projects", datasetPaths), errors);
  checkPriorities(donate, pathOf("donate", datasetPaths), errors);

  // 交互卡 copy 与源同步（cycle 已由 link_ref / donate_ref 展开）
  const knownUrls = new Set([...linkEntries, ...donateEntries].map((item) => item.url));
  for (const [i, item] of (cardResolved.cycle || []).entries()) {
    const copy = item?.copy;
    if (!isHttpUrl(copy)) continue;
    if (!knownUrls.has(copy)) {
      errors.push(
        `${pathOf("card", datasetPaths)}: cycle[${i}] (${item.id || "?"}) 的 copy 地址在 links.json / donate.json 中找不到，可能已失同步 → ${copy}`
      );
    }
  }

  // cycle.id 最好能对应 links / donate 的 key
  for (const [i, item] of (cardResolved.cycle || []).entries()) {
    const id = item?.id;
    if (!id) continue;
    if (!Object.prototype.hasOwnProperty.call(links, id) && !Object.prototype.hasOwnProperty.call(donate, id)) {
      warnings.push(`${pathOf("card", datasetPaths)}: cycle[${i}] 的 id "${id}" 在 links.json / donate.json 中没有对应项`);
    }
  }

  // card.avatar / card.wechat_qrcode 与权威源一致性提示（比较解析后的值）
  if (cardResolved.avatar && profile.avatar && cardResolved.avatar !== profile.avatar) {
    warnings.push(`${pathOf("card", datasetPaths)}: avatar (${cardResolved.avatar}) 与 profile.json (${profile.avatar}) 不一致`);
  }
  if (cardResolved.wechat_qrcode && donate.wechat?.qrcode && cardResolved.wechat_qrcode !== donate.wechat.qrcode) {
    warnings.push(
      `${pathOf("card", datasetPaths)}: wechat_qrcode (${cardResolved.wechat_qrcode}) 与 donate.json (${donate.wechat.qrcode}) 不一致`
    );
  }

  return { errors, warnings };
}
