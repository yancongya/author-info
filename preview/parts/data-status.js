/**
 * AuthorInfoParts.dataStatus — 预览用数据状态面板（可选，宿主站点不必挂）
 * 只列出 manifest.datasets 声明的文件；渲染期派生的 cardResolved 等不冒充数据文件。
 */
(function (global) {
  "use strict";
  var P = (global.AuthorInfoParts = global.AuthorInfoParts || {});

  P.dataStatus = {
    name: "data-status",
    render: function (el, ctx) {
      var data = ctx.data || {};
      var manifest = ctx.manifest || {};
      var datasets = manifest.datasets || {};
      var keys = Object.keys(datasets);
      if (!keys.length) {
        keys = Object.keys(data).filter(function (key) {
          return key !== "cardResolved";
        });
      }

      var rows = keys.map(function (key) {
        var obj = data[key] || {};
        var desc = datasets[key];
        var file = typeof desc === "string" ? desc : (desc && desc.path) || key + ".json";
        var updated = obj.last_updated || "—";
        var ok = obj && Object.keys(obj).length > 0;
        return (
          "<li><span class=\"" +
          (ok ? "ok" : "bad") +
          '">' +
          (ok ? "OK" : "!") +
          "</span><span><code>" +
          ctx.escapeHtml(file) +
          "</code> · last_updated " +
          ctx.escapeHtml(updated) +
          "</span></li>"
        );
      });

      var projectCount = Object.keys((data.projects && data.projects.projects) || {}).length;
      var loadedContent = 0;
      Object.keys((data.projects && data.projects.projects) || {}).forEach(function (key) {
        var item = data.projects.projects[key] || {};
        var count = Object.keys(item.content_i18n || {}).length;
        if (count) loadedContent += count;
      });
      var cycle = (data.cardResolved && data.cardResolved.cycle) || [];
      var resolvedRefs = cycle.filter(function (item) {
        return !!item.copy;
      }).length;

      el.innerHTML =
        '<div class="ai-status-summary">' +
        "<span><strong>" +
        keys.length +
        "</strong> datasets</span>" +
        "<span><strong>" +
        projectCount +
        "</strong> projects</span>" +
        "<span><strong>" +
        loadedContent +
        "</strong> content files</span>" +
        "<span><strong>" +
        resolvedRefs +
        "/" +
        cycle.length +
        "</strong> cycle refs resolved</span>" +
        (manifest.version ? "<span>manifest <strong>v" + ctx.escapeHtml(manifest.version) + "</strong></span>" : "") +
        "</div>" +
        '<ul class="ai-status">' +
        rows.join("") +
        "</ul>" +
        "<style>" +
        ".ai-status-summary{display:flex;flex-wrap:wrap;gap:.4rem 1.1rem;margin:0 0 .8rem;font:600 .78rem/1.4 var(--ai-sans,system-ui,sans-serif);color:var(--ai-muted,#5c574f)}" +
        ".ai-status-summary strong{color:var(--ai-ink,#1c1b19)}" +
        ".ai-status{list-style:none;margin:0;padding:0;display:grid;gap:.4rem;font-family:var(--ai-sans,system-ui,sans-serif);font-size:.9rem}" +
        ".ai-status li{display:flex;gap:.6rem;align-items:baseline}" +
        ".ai-status code{font-family:var(--ai-mono,ui-monospace,monospace);font-size:.92em}" +
        ".ai-status .ok{color:#2f6b3a;font-weight:600}.ai-status .bad{color:#a33b2b;font-weight:600}" +
        "</style>";
    },
  };
})(typeof window !== "undefined" ? window : this);
