/**
 * AuthorInfoParts.readmeAuthor — README 作者区 Markdown 源
 */
(function (global) {
  "use strict";
  var P = (global.AuthorInfoParts = global.AuthorInfoParts || {});

  function escapeHtml(value) {
    return String(value).replace(/[&<>"]/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char];
    });
  }

  function imageUrl(src, ctx) {
    if (/^https?:\/\//i.test(src) || src.charAt(0) === "/") return src;
    if (/^(\.\.?\/|data\/)/i.test(src)) return ctx.resolveAsset(src.replace(/^\.\//, ""));
    return "";
  }

  function inlineMarkdown(value, ctx) {
    var text = escapeHtml(value);
    text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, function (_, alt, src) {
      var resolved = imageUrl(src, ctx);
      if (!resolved) return alt;
      return '<img alt="' + alt + '" src="' + escapeHtml(resolved) + '">';
    });
    text = text.replace(/\[([^\]]+)\]\(([^\s)]+)\)/g, function (_, label, href) {
      if (!/^https?:\/\//i.test(href)) return label;
      return '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + label + "</a>";
    });
    text = text.replace(/`([^`]+)`/g, "<code>$1</code>");
    text = text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/\*(.+?)\*/g, "<em>$1</em>");
    return text;
  }

  function renderHtmlImage(line, ctx) {
    var match = /^\s*<img\b([^>]*)\/?\s*>\s*$/i.exec(line);
    if (!match) return null;
    var attrs = {};
    match[1].replace(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g, function (_, key, dq, sq, bare) {
      attrs[key.toLowerCase()] = dq == null ? sq == null ? bare : sq : dq;
      return _;
    });
    var src = imageUrl(attrs.src || "", ctx);
    if (!src) return escapeHtml(line.trim());
    var alt = attrs.alt || "";
    var width = /^\d{1,4}$/.test(attrs.width || "") ? ' width="' + attrs.width + '"' : "";
    var height = /^\d{1,4}$/.test(attrs.height || "") ? ' height="' + attrs.height + '"' : "";
    return '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(alt) + '"' + width + height + '>';
  }

  function renderMarkdown(source, ctx) {
    var lines = source.split(/\r?\n/);
    var html = [];
    var list = false;
    var table = false;
    function closeBlocks() {
      if (list) html.push("</ul>"), (list = false);
      if (table) html.push("</tbody></table>"), (table = false);
    }
    for (var i = 0; i < lines.length; i += 1) {
      var line = lines[i];
      if (!line.trim()) { closeBlocks(); continue; }
      var htmlImage = renderHtmlImage(line, ctx);
      if (htmlImage) { closeBlocks(); html.push(htmlImage); continue; }
      var row = /^\s*\|(.+)\|\s*$/.exec(line);
      if (row) {
        if (/^\s*[-:| ]+\s*$/.test(row[1])) continue;
        if (!table) { closeBlocks(); html.push("<table><tbody>"); table = true; }
        var cells = row[1].split("|").map(function (cell) { return cell.trim(); });
        html.push("<tr>" + cells.map(function (cell) {
          return "<td>" + inlineMarkdown(cell, ctx) + "</td>";
        }).join("") + "</tr>");
        continue;
      }
      var heading = /^(#{1,6})\s+(.+)$/.exec(line);
      if (heading) { closeBlocks(); var level = heading[1].length; html.push("<h" + level + ">" + inlineMarkdown(heading[2], ctx) + "</h" + level + ">"); continue; }
      var item = /^\s*[-*+]\s+(.+)$/.exec(line);
      if (item) {
        if (!list) { closeBlocks(); html.push("<ul>"); list = true; }
        html.push("<li>" + inlineMarkdown(item[1], ctx) + "</li>");
        continue;
      }
      closeBlocks();
      html.push("<p>" + inlineMarkdown(line, ctx) + "</p>");
    }
    closeBlocks();
    return html.join("");
  }

  P.readmeAuthor = {
    name: "readme-author",
    render: function (el, ctx) {
      var data = ctx.data;
      var t = ctx.t;
      var pickI18n = ctx.pickI18n;
      var md = [];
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
          var desc = pickI18n(item.content_i18n || item.description, ctx.lang);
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
        '<article class="ai-readme-md">' + renderMarkdown(md.join("\n"), ctx) + "</article>" +
        "<style>.ai-readme-md{box-sizing:border-box;margin:0 auto;padding:clamp(1.25rem,4vw,3rem);max-width:1040px;background:var(--ai-panel,#fff);color:var(--ai-ink,#1c1b19);border:1px solid var(--ai-line,#e2ddd4);border-radius:18px;font:400 15px/1.75 system-ui,-apple-system,'Segoe UI',sans-serif;overflow-wrap:anywhere;box-shadow:0 12px 32px rgba(0,0,0,.08)}.ai-readme-md h2{font-size:1.55rem;line-height:1.25;margin:1.8em 0 .8em;padding-bottom:.55em;border-bottom:1px solid var(--ai-line,#e2ddd4)}.ai-readme-md h3{font-size:1.1rem;line-height:1.3;margin:1.5em 0 .6em;color:var(--ai-accent,#6c5ce7)}.ai-readme-md h2:first-child{margin-top:0}.ai-readme-md p{margin:.7em 0}.ai-readme-md ul{padding-left:1.35em}.ai-readme-md li{padding:.25em 0}.ai-readme-md li::marker{color:var(--ai-accent,#6c5ce7)}.ai-readme-md a{color:var(--ai-accent,#6c5ce7);text-decoration:none;font-weight:550}.ai-readme-md a:hover{text-decoration:underline;text-underline-offset:3px}.ai-readme-md strong{font-weight:700}.ai-readme-md code{font: .9em ui-monospace,monospace;background:var(--ai-bg,#f6f4f0);padding:.14em .38em;border-radius:5px}.ai-readme-md>img,.ai-readme-md>p>img{display:block;width:120px;height:120px;object-fit:cover;border-radius:50%;border:3px solid var(--ai-panel,#fff);box-shadow:0 0 0 2px var(--ai-accent,#6c5ce7),0 8px 18px #0002}.ai-readme-md table{border-collapse:separate;border-spacing:10px 0;margin:1em 0;width:100%}.ai-readme-md td{border:1px solid var(--ai-line,#ddd);padding:.75em;text-align:center;border-radius:10px;background:var(--ai-bg,#f6f4f0)}.ai-readme-md td img{display:block;width:min(100%,190px);height:auto;margin:0 auto}.ai-readme-md td:first-child{font-weight:650}" +
        "@media(max-width:640px){.ai-readme-md{padding:.8rem;font-size:.9rem;border-radius:10px}}</style>";
    },
    text: function (ctx) {
      var host = document.createElement("div");
      P.readmeAuthor.render(host, ctx);
      var pre = host.querySelector("pre");
      return pre ? pre.textContent : "";
    },
  };
})(typeof window !== "undefined" ? window : this);
