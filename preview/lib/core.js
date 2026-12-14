/**
 * 预览 / SDK 的最小公共函数：URL、转义、i18n、排序、打赏过滤。
 * 经典 script，挂到 window.AuthorInfoLib；不依赖任何构建工具。
 */
(function (global) {
  "use strict";
  var L = (global.AuthorInfoLib = global.AuthorInfoLib || {});

  L.joinUrl = function (base, path) {
    if (!path) return "";
    if (/^(https?:|data:|\/)/.test(path)) return path;
    return String(base || "").replace(/\/+$/, "") + "/" + String(path).replace(/^\.\//, "");
  };

  L.escapeHtml = function (str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  };

  /** 可编辑文本的 data 属性；属性值沿用 escapeHtml（已含引号转义）。 */
  L.editAttr = function (path, opts) {
    var attrs = ' data-ai-edit="' + L.escapeHtml(path) + '"';
    if (opts && opts.multiline) attrs += ' data-ai-edit-multiline="1"';
    return attrs;
  };

  /** 可替换图片的 data 属性。 */
  L.imageAttr = function (path) {
    return ' data-ai-image="' + L.escapeHtml(path) + '"';
  };

  /** 双语对象的实际写入路径：对象 → base.<lang>，字符串 → base。 */
  L.i18nPath = function (value, base, lang) {
    return value && typeof value === "object" && !Array.isArray(value) ? base + "." + lang : base;
  };

  /** 项目名称的写入路径：引用 links 的项目改链接展示名，独占项目改自身 name。 */
  L.projectNamePath = function (item, data) {
    var links = (data && data.links && data.links.links) || {};
    var link = item && item.link_ref ? links[item.link_ref] : null;
    if (link && (!item.name || item.name === link.display_name)) {
      return "links.links." + item.link_ref + ".display_name";
    }
    return "projects.projects." + (item && item.key) + ".name";
  };

  L.pickI18n = function (value, lang) {
    if (value == null) return "";
    if (typeof value === "string") return value;
    return value[lang] || value.zh || value.en || "";
  };

  L.byPriority = function (map) {
    return Object.keys(map || {})
      .map(function (key) {
        var value = map[key] || {};
        return Object.assign({ key: key }, value);
      })
      .sort(function (a, b) {
        return (a.priority || 99) - (b.priority || 99) || String(a.key).localeCompare(String(b.key));
      });
  };

  L.enabledDonate = function (donate) {
    return L.byPriority((donate && donate.methods) || {}).filter(function (method) {
      return method.enabled !== false;
    });
  };
})(typeof window !== "undefined" ? window : this);
