/**
 * 轻量 JSON Schema 2020-12 校验器。
 *
 * 只实现本仓库 schema 使用的关键字：
 *   $ref / $defs(本地与同目录外部文件) / type / enum / const
 *   oneOf / anyOf / allOf / not
 *   required / properties / patternProperties / additionalProperties
 *   items / prefixItems / minItems / maxItems / uniqueItems
 *   minLength / maxLength / pattern / minimum / maximum / exclusive*
 *   minProperties / maxProperties / format(date|email|uri|hostname)
 *
 * 不引入 ajv 等运行时依赖；外部 $ref 通过 loadSchema(file) 注入。
 */
import path from "node:path";

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function typeOf(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number" && Number.isInteger(value)) return "integer";
  return typeof value;
}

function typeMatches(expected, value) {
  const actual = typeOf(value);
  if (expected === "number") return actual === "number" || actual === "integer";
  if (expected === "integer") return actual === "integer";
  return actual === expected;
}

function decodePointerToken(token) {
  return String(token).replace(/~1/g, "/").replace(/~0/g, "~");
}

function resolvePointer(doc, pointer) {
  if (!pointer || pointer === "#" || pointer === "") return doc;
  if (!pointer.startsWith("#")) return undefined;
  const tokens = pointer
    .slice(1)
    .replace(/^\//, "")
    .split("/")
    .filter((token) => token.length > 0)
    .map(decodePointerToken);
  let node = doc;
  for (const token of tokens) {
    if (node == null) return undefined;
    node = node[token];
  }
  return node;
}

function joinPath(ptr, key) {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `${ptr}.${key}` : `${ptr}[${JSON.stringify(key)}]`;
}

function formatValue(value) {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number" || typeof value === "boolean" || value === null) return String(value);
  if (Array.isArray(value)) return "array";
  return typeOf(value);
}

function checkFormat(format, value) {
  if (typeof value !== "string") return null;
  if (format === "date") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "必须是 YYYY-MM-DD";
    const time = Date.parse(`${value}T00:00:00Z`);
    if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) return "不是有效日期";
  }
  if (format === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "不是有效邮箱";
  if (format === "uri" && !/^[a-z][a-z0-9+.-]*:/i.test(value)) return "不是有效 URI";
  if (format === "hostname" && !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/i.test(value)) {
    return "不是有效主机名";
  }
  return null;
}

/**
 * @param {{ loadSchema: (file: string) => object }} options
 */
export function createValidator({ loadSchema } = {}) {
  if (typeof loadSchema !== "function") {
    throw new Error("createValidator 需要 loadSchema(file)");
  }

  const refStack = new Set();

  function resolveRef(ref, baseFile) {
    if (typeof ref !== "string") return null;
    const hash = ref.indexOf("#");
    const filePart = hash === -1 ? ref : ref.slice(0, hash);
    const pointer = hash === -1 ? "#" : `#${ref.slice(hash + 1)}`;
    let file = baseFile;
    let root;
    try {
      if (filePart) {
        file = path.resolve(path.dirname(baseFile), filePart);
        root = loadSchema(file);
      } else {
        root = loadSchema(baseFile);
      }
    } catch {
      return null;
    }
    const target = resolvePointer(root, pointer);
    if (target === undefined) return null;
    return { schema: target, file, pointer };
  }

  function visit(node, value, ptr, baseFile, errors) {
    if (node === true || node === undefined) return;
    if (node === false) {
      errors.push(`${ptr}: 不允许任何值`);
      return;
    }
    if (!isPlainObject(node)) return;

    if (node.$ref) {
      const resolved = resolveRef(node.$ref, baseFile);
      if (!resolved) {
        errors.push(`${ptr}: 无法解析 $ref ${node.$ref}`);
      } else {
        const key = `${resolved.file}#${resolved.pointer}`;
        if (!refStack.has(key)) {
          refStack.add(key);
          visit(resolved.schema, value, ptr, resolved.file, errors);
          refStack.delete(key);
        }
      }
    }

    if (Array.isArray(node.oneOf)) {
      const results = node.oneOf.map((sub) => {
        const out = [];
        visit(sub, value, ptr, baseFile, out);
        return out;
      });
      const passing = results.filter((result) => result.length === 0).length;
      if (passing === 0) {
        const best = results.reduce((a, b) => (a.length <= b.length ? a : b));
        errors.push(...best);
      } else if (passing > 1) {
        errors.push(`${ptr}: 同一个值匹配了多个 oneOf 分支`);
      }
    }

    if (Array.isArray(node.anyOf)) {
      const results = node.anyOf.map((sub) => {
        const out = [];
        visit(sub, value, ptr, baseFile, out);
        return out;
      });
      if (!results.some((result) => result.length === 0)) {
        const best = results.reduce((a, b) => (a.length <= b.length ? a : b));
        errors.push(...best);
      }
    }

    if (Array.isArray(node.allOf)) {
      for (const sub of node.allOf) visit(sub, value, ptr, baseFile, errors);
    }

    if (node.not) {
      const out = [];
      visit(node.not, value, ptr, baseFile, out);
      if (out.length === 0) errors.push(`${ptr}: 命中了 not 禁止的契约`);
    }

    if (node.type) {
      const expected = Array.isArray(node.type) ? node.type : [node.type];
      if (!expected.some((type) => typeMatches(type, value))) {
        errors.push(`${ptr}: 期望 ${expected.join(" | ")}，实际 ${typeOf(value)}`);
        return;
      }
    }

    if (Array.isArray(node.enum) && !node.enum.some((item) => Object.is(item, value))) {
      errors.push(`${ptr}: 值 ${formatValue(value)} 不在允许范围（${node.enum.map(formatValue).join(", ")}）`);
    }

    if (Object.prototype.hasOwnProperty.call(node, "const") && !Object.is(node.const, value)) {
      errors.push(`${ptr}: 期望固定值 ${formatValue(node.const)}`);
    }

    if (typeof value === "string") {
      if (node.minLength != null && value.length < node.minLength) {
        errors.push(`${ptr}: 长度不能小于 ${node.minLength}`);
      }
      if (node.maxLength != null && value.length > node.maxLength) {
        errors.push(`${ptr}: 长度不能大于 ${node.maxLength}`);
      }
      if (node.pattern) {
        try {
          if (!new RegExp(node.pattern).test(value)) errors.push(`${ptr}: 不匹配 ${node.pattern}`);
        } catch {
          errors.push(`${ptr}: schema 中的 pattern 无效`);
        }
      }
      const formatError = node.format ? checkFormat(node.format, value) : null;
      if (formatError) errors.push(`${ptr}: ${formatError}`);
    }

    if (typeof value === "number") {
      if (node.minimum != null && value < node.minimum) errors.push(`${ptr}: 不能小于 ${node.minimum}`);
      if (node.maximum != null && value > node.maximum) errors.push(`${ptr}: 不能大于 ${node.maximum}`);
      if (node.exclusiveMinimum != null) {
        const limit = node.exclusiveMinimum === true ? node.minimum : node.exclusiveMinimum;
        if (typeof limit === "number" && value <= limit) errors.push(`${ptr}: 必须大于 ${limit}`);
      }
      if (node.exclusiveMaximum != null) {
        const limit = node.exclusiveMaximum === true ? node.maximum : node.exclusiveMaximum;
        if (typeof limit === "number" && value >= limit) errors.push(`${ptr}: 必须小于 ${limit}`);
      }
      if (typeof node.multipleOf === "number" && node.multipleOf > 0) {
        const quotient = value / node.multipleOf;
        if (Math.abs(quotient - Math.round(quotient)) > 1e-9) {
          errors.push(`${ptr}: 必须是 ${node.multipleOf} 的倍数`);
        }
      }
    }

    if (Array.isArray(value)) {
      if (node.minItems != null && value.length < node.minItems) errors.push(`${ptr}: 至少需要 ${node.minItems} 项`);
      if (node.maxItems != null && value.length > node.maxItems) errors.push(`${ptr}: 最多允许 ${node.maxItems} 项`);
      if (node.uniqueItems) {
        const seen = new Set();
        for (const item of value) {
          const key = JSON.stringify(item);
          if (seen.has(key)) {
            errors.push(`${ptr}: 数组项不能重复（${key}）`);
            break;
          }
          seen.add(key);
        }
      }
      if (Array.isArray(node.prefixItems)) {
        node.prefixItems.forEach((sub, index) => {
          if (index < value.length) visit(sub, value[index], `${ptr}[${index}]`, baseFile, errors);
        });
      }
      if (node.items && isPlainObject(node.items)) {
        const start = Array.isArray(node.prefixItems) ? node.prefixItems.length : 0;
        value.slice(start).forEach((item, index) => {
          visit(node.items, item, `${ptr}[${index + start}]`, baseFile, errors);
        });
      }
    }

    if (isPlainObject(value)) {
      for (const key of node.required || []) {
        if (!Object.prototype.hasOwnProperty.call(value, key)) {
          errors.push(`${ptr}.${key}: 缺少必填字段`);
        }
      }
      const keys = Object.keys(value);
      if (node.minProperties != null && keys.length < node.minProperties) {
        errors.push(`${ptr}: 至少需要 ${node.minProperties} 个字段`);
      }
      if (node.maxProperties != null && keys.length > node.maxProperties) {
        errors.push(`${ptr}: 最多允许 ${node.maxProperties} 个字段`);
      }

      const properties = node.properties || {};
      const patterns = Object.entries(node.patternProperties || {});
      for (const [key, child] of Object.entries(value)) {
        const childPtr = joinPath(ptr, key);
        if (Object.prototype.hasOwnProperty.call(properties, key)) {
          visit(properties[key], child, childPtr, baseFile, errors);
          continue;
        }
        let covered = false;
        for (const [pattern, sub] of patterns) {
          let matched = false;
          try {
            matched = new RegExp(pattern).test(key);
          } catch {
            errors.push(`${childPtr}: schema 中的 patternProperties 无效`);
          }
          if (matched) {
            covered = true;
            visit(sub, child, childPtr, baseFile, errors);
          }
        }
        if (covered) continue;
        if (node.additionalProperties === false) {
          errors.push(`${childPtr}: 不允许的字段`);
        } else if (isPlainObject(node.additionalProperties)) {
          visit(node.additionalProperties, child, childPtr, baseFile, errors);
        }
      }
    }
  }

  return {
    validate(schema, value, baseFile = "") {
      const errors = [];
      refStack.clear();
      visit(schema, value, "$", baseFile, errors);
      return errors;
    },
  };
}
