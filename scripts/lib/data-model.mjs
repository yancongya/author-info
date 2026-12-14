/**
 * 数据模型纯函数：@ref 绑定、派生项目、URL / 邮箱 / 排序校验。
 * 不读写文件，方便被 validate-data 与测试复用。
 */

export function getPath(root, refPath) {
  return String(refPath || "")
    .split(".")
    .reduce((node, key) => (node == null ? undefined : node[key]), root);
}

export function resolveValue(value, root) {
  if (typeof value !== "string" || value.charAt(0) !== "@") return value;
  return getPath(root, value.slice(1));
}

export function resolveDeep(value, root) {
  if (typeof value === "string") return resolveValue(value, root);
  if (Array.isArray(value)) return value.map((item) => resolveDeep(item, root));
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, child] of Object.entries(value)) out[key] = resolveDeep(child, root);
    return out;
  }
  return value;
}

export function collectRefs(value, out = []) {
  if (typeof value === "string") {
    if (value.charAt(0) === "@") out.push(value);
  } else if (Array.isArray(value)) {
    value.forEach((item) => collectRefs(item, out));
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((child) => collectRefs(child, out));
  }
  return out;
}

export function bindRoot(docs) {
  return {
    profile: docs.profile || {},
    links: (docs.links || {}).links || {},
    projects: (docs.projects || {}).projects || {},
    donate: (docs.donate || {}).methods || {},
    site: docs.site || {},
    card: docs.card || {},
    legal: docs.legal || {},
  };
}

export function enrichCycle(cycle, root) {
  return (cycle || []).map((item) => {
    const next = { ...item };
    if (item.link_ref && root.links[item.link_ref]) {
      const link = root.links[item.link_ref];
      next.id = next.id || item.link_ref;
      next.copy = next.copy || link.url;
    }
    if (item.donate_ref && root.donate[item.donate_ref]) {
      const method = root.donate[item.donate_ref];
      next.id = next.id || item.donate_ref;
      next.copy = next.copy || method.url || method.qrcode;
    }
    return next;
  });
}

export function enrichProjects(projects, root) {
  const out = {};
  for (const [key, item] of Object.entries(projects || {})) {
    const link = item?.link_ref ? root.links[item.link_ref] : null;
    out[key] = {
      ...item,
      name: item?.name || link?.display_name,
      name_en: item?.name_en || link?.display_name,
      url: item?.url || link?.url,
    };
  }
  return out;
}

export const isHttpUrl = (value) => typeof value === "string" && /^https?:\/\/\S+$/i.test(value);
export const isEmail = (value) => typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export function urlEntries(collection, field = "url") {
  return Object.entries(collection || {})
    .map(([key, item]) => ({ key, url: item && item[field] }))
    .filter((item) => typeof item.url === "string" && item.url.length > 0);
}

export function findDuplicates(entries) {
  const seen = new Map();
  const dups = [];
  for (const { key, url } of entries) {
    if (!seen.has(url)) seen.set(url, []);
    seen.get(url).push(key);
  }
  for (const [url, keys] of seen) if (keys.length > 1) dups.push({ url, keys });
  return dups;
}

export function checkPriorities(collection, where, errors) {
  const seen = new Map();
  for (const [key, item] of Object.entries(collection || {})) {
    const priority = item && item.priority;
    if (typeof priority !== "number") continue;
    if (!seen.has(priority)) seen.set(priority, []);
    seen.get(priority).push(key);
  }
  for (const [priority, keys] of seen) {
    if (keys.length > 1) errors.push(`${where}: priority ${priority} 被重复使用（${keys.join(", ")}）`);
  }
}
