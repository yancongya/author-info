/**
 * AuthorInfoParts.authorCard — 作者资料档案卡
 * mount(el, ctx)  ctx: { data, lang, theme, skillBase, t, escapeHtml, pickI18n, byPriority, enabledDonate, resolveAsset }
 */
(function (global) {
  "use strict";
  var P = (global.AuthorInfoParts = global.AuthorInfoParts || {});

  P.authorCard = {
    name: "author-card",
    render: function (el, ctx) {
      var data = ctx.data;
      var t = ctx.t;
      var escapeHtml = ctx.escapeHtml;
      var pickI18n = ctx.pickI18n;
      var resolveAsset = ctx.resolveAsset;
      var editAttr = ctx.editAttr;
      var imageAttr = ctx.imageAttr;
      var links = ctx.byPriority((data.links || {}).links || {});
      var projects = ctx.byPriority((data.projects || {}).projects || {});
      var donate = ctx.enabledDonate(data.donate);
      var p = data.profile || {};
      var name = p.name || "";
      var bio = pickI18n(p.bio, ctx.lang);
      var location = pickI18n(p.location, ctx.lang);
      var avatar = resolveAsset(p.avatar || p.avatar_fallback || "");
      var bioPath = ctx.i18nPath(p.bio, "profile.bio");
      var locationPath = ctx.i18nPath(p.location, "profile.location");

      var linkRows = links
        .map(function (l) {
          var base = "links.links." + l.key;
          return (
            '<li class="ac-fact__link"><span class="ac-fact__label"' +
            editAttr(base + ".display_name") +
            ">" +
            escapeHtml(l.display_name || l.key) +
            '</span><a href="' +
            escapeHtml(l.url) +
            '" target="_blank" rel="noreferrer"><span' +
            editAttr(base + ".url") +
            ">" +
            escapeHtml(l.url) +
            "</span></a></li>"
          );
        })
        .join("");

      var projectHtml = projects
        .map(function (item) {
          var desc = pickI18n(item.content_i18n || item.description, ctx.lang);
          var namePath = ctx.projectNamePath(item);
          var descPath =
            !item.content_i18n && item.description != null
              ? ctx.i18nPath(item.description, "projects.projects." + item.key + ".description")
              : "";
          return (
            '<li class="ac-project"><a class="ac-project__name" href="' +
            escapeHtml(item.url) +
            '" target="_blank" rel="noreferrer"><span' +
            editAttr(namePath) +
            ">" +
            escapeHtml(item.name) +
            "</span></a>" +
            (desc
              ? '<p class="ac-project__desc"' +
                (descPath ? editAttr(descPath, { multiline: true }) : "") +
                ">" +
                escapeHtml(desc) +
                "</p>"
              : "") +
            "</li>"
          );
        })
        .join("");

      var donateQr = donate
        .filter(function (m) {
          return m.qrcode;
        })
        .map(function (m) {
          var base = "donate.methods." + m.key;
          return (
            '<figure class="ac-qr"><img src="' +
            escapeHtml(resolveAsset(m.qrcode)) +
            '" alt="' +
            escapeHtml(m.display_name) +
            '" width="112" height="112"' +
            imageAttr(base + ".qrcode") +
            '><figcaption' +
            editAttr(base + ".display_name") +
            ">" +
            escapeHtml(m.display_name) +
            "</figcaption></figure>"
          );
        })
        .join("");

      var donateUrl = donate
        .filter(function (m) {
          return m.url && !m.qrcode;
        })
        .map(function (m) {
          return (
            '<a class="ac-donate-link" href="' +
            escapeHtml(m.url) +
            '" target="_blank" rel="noreferrer"><span' +
            editAttr("donate.methods." + m.key + ".display_name") +
            ">" +
            escapeHtml(m.display_name) +
            "</span></a>"
          );
        })
        .join("");

      el.innerHTML =
        '<article class="author-card ac-root" data-ai-surface="card">' +
        '<header class="ac-hero"><img class="ac-hero__avatar" src="' +
        escapeHtml(avatar) +
        '" width="96" height="96" alt="' +
        escapeHtml(name) +
        '"' +
        imageAttr("profile.avatar") +
        '><div class="ac-hero__text"><p class="ac-eyebrow">' +
        escapeHtml(t("aboutCard")) +
        '</p><h3 class="ac-hero__name"><span' +
        editAttr("profile.name") +
        ">" +
        escapeHtml(name) +
        "</span>" +
        (p.name_en
          ? ' / <span' + editAttr("profile.name_en") + ">" + escapeHtml(p.name_en) + "</span>"
          : "") +
        '</h3><p class="ac-hero__bio"><span' +
        editAttr(bioPath, { multiline: true }) +
        ">" +
        escapeHtml(bio) +
        "</span></p></div></header>" +
        '<dl class="ac-facts">' +
        '<div class="ac-facts__row"><dt>' +
        escapeHtml(t("factsEmail")) +
        '</dt><dd><a href="mailto:' +
        escapeHtml(p.email || "") +
        '"><span' +
        editAttr("profile.email") +
        ">" +
        escapeHtml(p.email || "—") +
        "</span></a></dd></div>" +
        '<div class="ac-facts__row"><dt>' +
        escapeHtml(t("factsLocation")) +
        "</dt><dd><span" +
        editAttr(locationPath) +
        ">" +
        escapeHtml(location || "—") +
        "</span></dd></div>" +
        (p.company
          ? '<div class="ac-facts__row"><dt>' +
            escapeHtml(t("factsCompany")) +
            "</dt><dd><span" +
            editAttr("profile.company") +
            ">" +
            escapeHtml(p.company) +
            "</span></dd></div>"
          : "") +
        "</dl>" +
        '<section class="ac-section"><h4 class="ac-section__title">' +
        escapeHtml(t("links")) +
        '</h4><ul class="ac-links">' +
        (linkRows || "<li>—</li>") +
        "</ul></section>" +
        '<section class="ac-section"><h4 class="ac-section__title">' +
        escapeHtml(t("projects")) +
        '</h4><ol class="ac-projects">' +
        (projectHtml || "<li>—</li>") +
        "</ol></section>" +
        '<section class="ac-section ac-section--donate"><h4 class="ac-section__title">' +
        escapeHtml(t("donate")) +
        '</h4><div class="ac-donate"><div class="ac-donate__qr">' +
        donateQr +
        '</div><div class="ac-donate__links">' +
        donateUrl +
        "</div></div></section>" +
        '<footer class="ac-foot">' +
        escapeHtml(t("cardSource")) +
        "</footer></article>" +
        P.authorCard.style;
    },
    style: [
      "<style>",
      ".ac-root{display:grid;gap:1.15rem;border:1px solid var(--ai-line,#e2ddd4);border-radius:16px;padding:1.25rem 1.35rem 1rem;background:var(--ai-panel,#fff);font-family:var(--ai-sans,system-ui,sans-serif);color:var(--ai-ink,#1c1b19)}",
      ".ac-hero{display:flex;gap:1rem;align-items:center;padding-bottom:1rem;border-bottom:1px solid var(--ai-line,#e2ddd4)}",
      ".ac-hero__avatar{width:96px;height:96px;border-radius:18px;object-fit:cover;background:var(--ai-bg,#f6f4f0);border:1px solid var(--ai-line,#e2ddd4);box-shadow:4px 4px 0 var(--ai-accent-soft,#f3e2d7)}",
      ".ac-eyebrow{margin:0 0 .2rem;font-size:.72rem;letter-spacing:.12em;text-transform:uppercase;color:var(--ai-accent,#c45c26);font-weight:650}",
      ".ac-hero__name{margin:0 0 .3rem;font-size:1.35rem}",
      ".ac-hero__bio{margin:0;color:var(--ai-muted,#5c574f)}",
      ".ac-facts{margin:0;display:grid;gap:.45rem}",
      ".ac-facts__row{display:grid;grid-template-columns:4.5rem 1fr;gap:.75rem;font-size:.95rem}",
      ".ac-facts__row dt{color:var(--ai-muted,#5c574f);font-size:.82rem;text-transform:uppercase;letter-spacing:.04em;padding-top:.15rem}",
      ".ac-facts__row dd{margin:0}.ac-facts__row a{color:var(--ai-accent,#c45c26)}",
      ".ac-section__title{margin:0 0 .55rem;font-size:.78rem;letter-spacing:.1em;text-transform:uppercase;color:var(--ai-muted,#5c574f);font-weight:650}",
      ".ac-links{list-style:none;margin:0;padding:0;display:grid;gap:.35rem}",
      ".ac-fact__link{display:grid;grid-template-columns:6.5rem 1fr;gap:.5rem;font-size:.92rem}",
      ".ac-fact__label{color:var(--ai-muted,#5c574f)}",
      ".ac-fact__link a{color:inherit;text-decoration:none;word-break:break-all}",
      ".ac-projects{margin:0;padding-left:1.15rem;display:grid;gap:.65rem}",
      ".ac-project__name{font-weight:650;text-decoration:none;color:inherit}",
      ".ac-project__desc{margin:.15rem 0 0;color:var(--ai-muted,#5c574f);font-size:.9rem}",
      ".ac-donate{display:flex;flex-wrap:wrap;gap:1rem 1.25rem;align-items:flex-start}",
      ".ac-donate__qr{display:flex;flex-wrap:wrap;gap:.85rem}",
      ".ac-qr{margin:0;text-align:center}.ac-qr img{width:112px;height:112px;object-fit:cover;border-radius:10px;border:1px solid var(--ai-line,#e2ddd4)}",
      ".ac-qr figcaption{margin-top:.3rem;font-size:.82rem;color:var(--ai-muted,#5c574f)}",
      ".ac-donate__links{display:flex;flex-direction:column;gap:.35rem}",
      ".ac-donate-link{color:var(--ai-accent,#c45c26);text-decoration:none;font-weight:550}",
      ".ac-foot{margin-top:.25rem;padding-top:.75rem;border-top:1px dashed var(--ai-line,#e2ddd4);font-size:.75rem;color:var(--ai-muted,#5c574f)}",
      "@media(max-width:640px){",
      ".ac-root{padding:1rem;border-radius:12px;gap:1rem}",
      ".ac-hero{flex-direction:column;align-items:flex-start;gap:.75rem}",
      ".ac-hero__avatar{width:72px;height:72px;border-radius:14px}",
      ".ac-hero__name{font-size:1.15rem}",
      ".ac-facts__row{grid-template-columns:1fr;gap:.15rem}",
      ".ac-fact__link{grid-template-columns:1fr;gap:.15rem}",
      ".ac-fact__link a{font-size:.85rem}",
      ".ac-projects{padding-left:1rem}",
      ".ac-qr img{width:96px;height:96px}",
      "}",
      "</style>",
    ].join(""),
  };
})(typeof window !== "undefined" ? window : this);
