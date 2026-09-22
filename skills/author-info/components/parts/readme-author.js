/**
 * AuthorInfoParts.readmeAuthor — README 作者区 Markdown 源
 */
(function (global) {
  "use strict";
  var P = (global.AuthorInfoParts = global.AuthorInfoParts || {});

  P.readmeAuthor = {
    name: "readme-author",
    render: function (el, ctx) {
      var data = ctx.data;
      var t = ctx.t;
      var pickI18n = ctx.pickI18n;
      var p = data.profile || {};
      var bio = pickI18n(p.bio, ctx.lang);
      var location = pickI18n(p.location, ctx.lang);
      var md = [];
      md.push("## " + t("aboutCard"));
      md.push("");
      md.push(
        '<img src="' + (p.avatar || p.avatar_fallback || "") + '" width="120" height="120" alt="' + (p.name || "") + '">'
      );
      md.push("");
      md.push("- **" + t("aboutCard") + "**: " + (p.name || ""));
      md.push("- **" + t("links") + "**: " + bio);
      md.push("- **" + t("factsEmail") + "**: " + (p.email || ""));
      if (location) md.push("- **" + t("factsLocation") + "**: " + location);
      if (p.company) md.push("- **" + t("factsCompany") + "**: " + p.company);
      md.push("");
      md.push("### " + t("links"));
      md.push("");
      ctx
        .byPriority((data.links || {}).links || {})
        .forEach(function (l) {
          md.push("- **" + (l.display_name || l.key) + "**: [" + l.url + "](" + l.url + ")");
        });
      md.push("");
      md.push("### " + t("projects"));
      md.push("");
      ctx
        .byPriority((data.projects || {}).projects || {})
        .forEach(function (item) {
          var desc = pickI18n(item.description, ctx.lang);
          md.push("- [" + item.name + "](" + item.url + ")" + (desc ? " — " + desc : ""));
        });
      md.push("");
      md.push("## " + t("donate"));
      md.push("");
      var methods = ctx.enabledDonate(data.donate);
      var withQr = methods.filter(function (m) {
        return m.qrcode;
      });
      var withUrl = methods.filter(function (m) {
        return m.url && !m.qrcode;
      });
      if (withQr.length >= 2) {
        var a = withQr[0];
        var b = withQr[1];
        md.push("| " + a.display_name + " | " + b.display_name + " |");
        md.push("|:--:|:--:|");
        md.push(
          "| ![" + a.display_name + "](" + a.qrcode + ") | ![" + b.display_name + "](" + b.qrcode + ") |"
        );
        md.push("");
      } else {
        withQr.forEach(function (m) {
          md.push("![" + m.display_name + "](" + m.qrcode + ")");
          md.push("");
        });
      }
      withUrl.forEach(function (m) {
        var note = m.note ? "（" + m.note + "）" : "";
        md.push("- [" + m.display_name + "](" + m.url + ")" + note);
      });

      el.innerHTML =
        '<pre class="ai-readme-md">' +
        ctx.escapeHtml(md.join("\n")) +
        "</pre>" +
        "<style>.ai-readme-md{margin:0;padding:1rem;background:#1c1b19;color:#f4f0ea;border-radius:10px;font-family:ui-monospace,Menlo,monospace;font-size:.85rem;line-height:1.55;overflow-x:auto;white-space:pre-wrap;word-break:break-word}" +
        "@media(max-width:640px){.ai-readme-md{padding:.75rem;font-size:.78rem;border-radius:8px}}</style>";
    },
    text: function (ctx) {
      var host = document.createElement("div");
      P.readmeAuthor.render(host, ctx);
      var pre = host.querySelector("pre");
      return pre ? pre.textContent : "";
    },
  };
})(typeof window !== "undefined" ? window : this);
