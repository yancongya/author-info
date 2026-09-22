/**
 * AuthorInfoParts.dataStatus — 预览用数据状态面板（可选，宿主站点不必挂）
 */
(function (global) {
  "use strict";
  var P = (global.AuthorInfoParts = global.AuthorInfoParts || {});

  P.dataStatus = {
    name: "data-status",
    render: function (el, ctx) {
      var data = ctx.data || {};
      var rows = Object.keys(data).map(function (key) {
        var obj = data[key] || {};
        var updated = obj.last_updated || "—";
        var ok = obj && Object.keys(obj).length > 0;
        return (
          "<li><span class=\"" +
          (ok ? "ok" : "bad") +
          '">' +
          (ok ? "OK" : "缺") +
          "</span><span>" +
          ctx.escapeHtml(key + ".json — last_updated " + updated) +
          "</span></li>"
        );
      });
      el.innerHTML =
        '<ul class="ai-status">' +
        rows.join("") +
        "</ul>" +
        "<style>.ai-status{list-style:none;margin:0;padding:0;display:grid;gap:.4rem;font-family:var(--ai-sans,system-ui,sans-serif);font-size:.95rem}" +
        ".ai-status li{display:flex;gap:.6rem;align-items:baseline}" +
        ".ai-status .ok{color:#2f6b3a;font-weight:600}.ai-status .bad{color:#a33b2b;font-weight:600}</style>";
    },
  };
})(typeof window !== "undefined" ? window : this);
