/**
 * @ref 绑定与派生数据：
 *   profile / site / links / donate / projects / legal → bindRoot()
 *   card 的 @ref、cycle 的 link_ref / donate_ref → resolveCard()
 *   projects 的 link_ref → enrichProjects()
 */
(function (global) {
  "use strict";
  var L = (global.AuthorInfoLib = global.AuthorInfoLib || {});

  L.getPath = function (root, refPath) {
    return String(refPath || "")
      .split(".")
      .reduce(function (node, key) {
        return node == null ? undefined : node[key];
      }, root);
  };

  L.resolveValue = function (value, root) {
    if (typeof value !== "string" || value.charAt(0) !== "@") return value;
    return L.getPath(root, value.slice(1));
  };

  L.resolveDeep = function (value, root) {
    if (typeof value === "string") return L.resolveValue(value, root);
    if (Array.isArray(value)) {
      return value.map(function (item) {
        return L.resolveDeep(item, root);
      });
    }
    if (value && typeof value === "object") {
      var out = {};
      Object.keys(value).forEach(function (key) {
        out[key] = L.resolveDeep(value[key], root);
      });
      return out;
    }
    return value;
  };

  L.bindRoot = function (data) {
    data = data || {};
    return {
      profile: data.profile || {},
      links: (data.links || {}).links || {},
      projects: (data.projects || {}).projects || {},
      donate: (data.donate || {}).methods || {},
      site: data.site || {},
      legal: data.legal || {},
      card: data.card || {},
    };
  };

  L.resolveCard = function (card, data) {
    var root = L.bindRoot(data);
    var out = L.resolveDeep(card || {}, root);
    out.cycle = (out.cycle || []).map(function (item) {
      var next = Object.assign({}, item);
      if (item.link_ref && root.links[item.link_ref]) {
        var link = root.links[item.link_ref];
        next.id = next.id || item.link_ref;
        next.copy = next.copy || link.url;
        next.display = next.display || link.display_name;
      }
      if (item.donate_ref && root.donate[item.donate_ref]) {
        var method = root.donate[item.donate_ref];
        next.id = next.id || item.donate_ref;
        next.copy = next.copy || method.url || method.qrcode;
        next.display = next.display || method.display_name;
      }
      return next;
    });
    return out;
  };

  L.enrichProjects = function (data) {
    var links = (data.links || {}).links || {};
    var projects = (data.projects || {}).projects || {};
    Object.keys(projects).forEach(function (key) {
      var item = projects[key] || {};
      if (item.link_ref && links[item.link_ref]) {
        item.name = item.name || links[item.link_ref].display_name;
        item.name_en = item.name_en || links[item.link_ref].display_name;
        item.url = item.url || links[item.link_ref].url;
      }
    });
    return data;
  };
})(typeof window !== "undefined" ? window : this);
