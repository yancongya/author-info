/**
 * 把 manifest 的 datasets / schemas 装配成可校验的注册表。
 * 只认识 manifest 声明的数据集；额外的 data/*.json 由 validate-data 单独提示。
 */
import path from "node:path";
import { ROOT, readJson } from "./files.mjs";
import { createValidator } from "./json-schema.mjs";

export function loadManifest(file = path.join(ROOT, "manifest.json")) {
  return readJson(file);
}

export function createSchemaRegistry(manifest) {
  const cache = new Map();

  function loadSchema(file) {
    const abs = path.resolve(file);
    if (cache.has(abs)) return cache.get(abs);
    const doc = readJson(abs);
    cache.set(abs, doc);
    return doc;
  }

  const validator = createValidator({ loadSchema });
  const entries = new Map();
  const schemaMap = (manifest && manifest.schemas && manifest.schemas.datasets) || {};

  for (const [key, relPath] of Object.entries(schemaMap)) {
    const file = path.join(ROOT, relPath);
    entries.set(key, { key, file, schema: loadSchema(file) });
  }

  return {
    entries,
    loadSchema,
    validate(key, doc) {
      const entry = entries.get(key);
      if (!entry) return [`manifest.schemas.datasets 中没有 ${key} 的契约`];
      return validator.validate(entry.schema, doc, entry.file);
    },
  };
}
