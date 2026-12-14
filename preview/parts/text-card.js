/**
 * AuthorInfoParts.textCard — 纯文本名片
 */
(function (global) {
  "use strict";
  var P = (global.AuthorInfoParts = global.AuthorInfoParts || {});

  P.textCard = {
    name: "text-card",
    render: function (el, ctx) {
      var data = ctx.data;
      var t = ctx.t;
      var pickI18n = ctx.pickI18n;
      var p = data.profile || {};
      var lines = [];
      var nameEn = p.name_en ? " (" + p.name_en + ")" : "";
      lines.push((p.name || "") + nameEn);
      lines.push(pickI18n(p.bio, ctx.lang));
      lines.push(t("factsEmail") + ": " + (p.email || ""));
      var location = pickI18n(p.location, ctx.lang);
      if (location) lines.push(t("factsLocation") + ": " + location);
      if (p.company) lines.push(t("factsCompany") + ": " + p.company);
      lines.push("");
      lines.push(t("links") + ":");
      ctx
        .byPriority((data.links || {}).links || {})
        .forEach(function (l) {
          lines.push("- " + (l.display_name || l.key) + ": " + l.url);
        });
      var methods = ctx.enabledDonate(data.donate);
      if (methods.length) {
        lines.push("");
        lines.push(t("donate") + ":");
        methods.forEach(function (m) {
          if (m.url) lines.push("- " + m.display_name + ": " + m.url);
          else if (m.qrcode) lines.push("- " + m.display_name + ": [QR] " + m.qrcode);
        });
      }

      el.innerHTML =
        '<pre class="ai-text-card">' +
        ctx.escapeHtml(lines.join("\n")) +
        "</pre>" +
        "<style>.ai-text-card{margin:0;padding:1rem;background:#1c1b19;color:#f4f0ea;border-radius:10px;font-family:ui-monospace,Menlo,monospace;font-size:.85rem;line-height:1.55;overflow-x:auto;white-space:pre-wrap;word-break:break-word}" +
        "@media(max-width:640px){.ai-text-card{padding:.75rem;font-size:.78rem;border-radius:8px}}" +
        "html[data-ai-theme=light] .ai-text-card,body.theme-light .ai-text-card{background:#1c1b19}</style>";
    },
  };
})(typeof window !== "undefined" ? window : this);
