/**
 * AuthorInfoParts.landingFooter — 站点页脚（品牌 / 探索 / 法律与联系 / 版权）
 * 依赖：AuthorInfoParts.legalModals（可选，若未加载则不含弹窗）
 */
(function (global) {
  "use strict";
  var P = (global.AuthorInfoParts = global.AuthorInfoParts || {});

  function tokens(theme) {
    return theme === "light"
      ? {
          bg: "#f4f3f0",
          rule: "#d8a35c",
          line: "#dcdad4",
          ink: "#191919",
          muted: "#5d5d5d",
          faint: "#8a8a8a",
          warm: "#b4580a",
          accent: "#c5630b",
        }
      : {
          bg: "#111111",
          rule: "#76501f",
          line: "#2c2c2c",
          ink: "#f0f0f0",
          muted: "#a3a3a3",
          faint: "#7a7a7a",
          warm: "#f39a35",
          accent: "#e87d0d",
        };
  }

  P.landingFooter = {
    name: "landing-footer",
    render: function (el, ctx) {
      var data = ctx.data;
      var t = ctx.t;
      var escapeHtml = ctx.escapeHtml;
      var pickI18n = ctx.pickI18n;
      var editAttr = ctx.editAttr;
      var tok = tokens(ctx.theme);
      var p = data.profile || {};
      var site = data.site || {};
      var name = p.name || "";
      var bio = pickI18n(p.bio, ctx.lang);
      var tagline = pickI18n(site.tagline, ctx.lang) || t("tagline");
      var stack = site.stack || t("stack");
      var email = p.email || "";
      var bioPath = ctx.i18nPath(p.bio, "profile.bio");
      var taglinePath = ctx.i18nPath(site.tagline, "site.tagline");
      var logoLetter = (name || "?").trim().charAt(0) || "?";
      var year = String(new Date().getFullYear());

      var links = ctx.byPriority((data.links || {}).links || {});
      var projects = ctx.byPriority((data.projects || {}).projects || {});
      var donate = ctx.enabledDonate(data.donate);

      var exploreSeen = {};
      var exploreItems = [];
      links.forEach(function (item) {
        exploreItems.push({ item: item, path: "links.links." + item.key + ".display_name" });
      });
      projects.forEach(function (item) {
        exploreItems.push({ item: item, path: ctx.projectNamePath(item) });
      });
      var explore = exploreItems
        .filter(function (entry) {
          var item = entry.item;
          if (!item.url || exploreSeen[item.url]) return false;
          exploreSeen[item.url] = true;
          return true;
        })
        .map(function (entry) {
          var item = entry.item;
          var label = item.display_name || item.name || item.key;
          return (
            '<li><a href="' +
            escapeHtml(item.url) +
            '" target="_blank" rel="noreferrer"><span' +
            editAttr(entry.path) +
            ">" +
            escapeHtml(label) +
            "</span></a></li>"
          );
        })
        .join("");

      var legal = [
        '<li><button type="button" data-legal-open="legal-privacy">' +
          escapeHtml(t("privacy")) +
          "</button></li>",
        '<li><button type="button" data-legal-open="legal-terms">' +
          escapeHtml(t("terms")) +
          "</button></li>",
        '<li><a href="mailto:' +
          escapeHtml(email) +
          '"><span' +
          editAttr("profile.email") +
          ">" +
          escapeHtml(email) +
          "</span></a></li>",
      ];
      donate
        .filter(function (m) {
          return m.url && !m.qrcode;
        })
        .forEach(function (m) {
          legal.push(
            '<li><a href="' +
              escapeHtml(m.url) +
              '" target="_blank" rel="noreferrer"><span' +
              editAttr("donate.methods." + m.key + ".display_name") +
              ">" +
              escapeHtml(m.display_name) +
              "</span></a></li>"
          );
        });

      var legalBlock = "";
      if (P.legalModals) {
        legalBlock = P.legalModals.html(ctx);
      }

      el.innerHTML =
        '<footer class="ai-foot site-foot" id="contact" data-ai-surface="footer">' +
        '<div class="site-foot__inner"><div class="site-foot__top">' +
        '<div class="sf-brand"><a class="sf-brand__logo" href="#contact" aria-label="' +
        escapeHtml(name) +
        '"><svg class="sf-brand__mark" viewBox="0 0 40 40" aria-hidden="true">' +
        '<rect width="40" height="40" rx="10" fill="' +
        tok.accent +
        '"></rect><text x="20" y="26" text-anchor="middle" font-size="16" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">' +
        escapeHtml(logoLetter.toUpperCase()) +
        "</text></svg>" +
        '<span class="sf-brand__name"' +
        editAttr("profile.name") +
        ">" +
        escapeHtml(name) +
        "</span></a>" +
        '<p class="sf-brand__desc"><span' +
        editAttr(bioPath, { multiline: true }) +
        ">" +
        escapeHtml(bio) +
        "</span><br><span" +
        editAttr(taglinePath) +
        ">" +
        escapeHtml(tagline) +
        "</span></p>" +
        '<p class="sf-brand__note">' +
        escapeHtml(t("note")) +
        "</p></div>" +
        '<nav class="sf-col"><h2 class="sf-col__title">' +
        escapeHtml(t("explore")) +
        '</h2><ul class="sf-col__list">' +
        explore +
        "</ul></nav>" +
        '<nav class="sf-col"><h2 class="sf-col__title">' +
        escapeHtml(t("legal")) +
        '</h2><ul class="sf-col__list">' +
        legal.join("") +
        "</ul></nav></div>" +
        '<div class="site-foot__bottom"><span class="sf-copy">© ' +
        escapeHtml(year) +
        " " +
        escapeHtml(name) +
        '. All rights reserved.</span><span class="sf-stack">Built with <span' +
        editAttr("site.stack") +
        ">" +
        escapeHtml(stack) +
        "</span></span></div></div></footer>" +
        legalBlock +
        P.landingFooter.style(tok);

      if (P.legalModals) P.legalModals.wire(el);
    },
    style: function (tok) {
      return (
        "<style>" +
        ".ai-foot{--f-bg:" +
        tok.bg +
        ";--f-rule:" +
        tok.rule +
        ";--f-line:" +
        tok.line +
        ";--f-ink:" +
        tok.ink +
        ";--f-muted:" +
        tok.muted +
        ";--f-faint:" +
        tok.faint +
        ";--f-warm:" +
        tok.warm +
        ";--f-mono:ui-monospace,Menlo,monospace;border-top:2px solid var(--f-rule);background:var(--f-bg);color:var(--f-faint);font-family:system-ui,-apple-system,'Segoe UI','PingFang SC',sans-serif;font-size:13px;line-height:1.65}" +
        ".ai-foot .site-foot__inner{width:min(1160px,calc(100% - 48px));margin:0 auto}" +
        ".ai-foot .site-foot__top{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,.9fr) minmax(0,1fr);gap:48px 40px;padding:48px 0 40px;align-items:start}" +
        ".ai-foot .sf-brand__logo{display:inline-flex;align-items:center;gap:10px;margin-bottom:16px;text-decoration:none;color:inherit}" +
        ".ai-foot .sf-brand__mark{width:28px;height:28px;display:block}" +
        ".ai-foot .sf-brand__name{color:var(--f-ink);font-size:15px;font-weight:700}" +
        ".ai-foot .sf-brand__desc{margin:0 0 14px;max-width:34ch;color:var(--f-muted);font-size:13.5px;line-height:1.75}" +
        ".ai-foot .sf-brand__note{margin:0;max-width:38ch;color:var(--f-faint);font-family:var(--f-mono);font-size:11px}" +
        ".ai-foot .sf-col__title{margin:2px 0 16px;color:var(--f-ink);font-family:var(--f-mono);font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase}" +
        ".ai-foot .sf-col__list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:11px}" +
        ".ai-foot .sf-col a,.ai-foot .sf-col button{border:0;background:none;padding:0;color:var(--f-muted);font:inherit;font-size:13.5px;text-align:left;text-decoration:none;cursor:pointer;transition:color .15s ease}" +
        ".ai-foot .sf-col a:hover,.ai-foot .sf-col button:hover{color:var(--f-warm)}" +
        ".ai-foot .site-foot__bottom{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 24px;padding:18px 0 28px;border-top:1px solid var(--f-line)}" +
        ".ai-foot .sf-copy,.ai-foot .sf-stack{color:var(--f-faint);font-family:var(--f-mono);font-size:11px}" +
        "@media(max-width:860px){.ai-foot .site-foot__top{grid-template-columns:1fr;gap:32px}.ai-foot .site-foot__bottom{flex-direction:column;align-items:flex-start}}" +
        "@media(max-width:640px){.ai-foot .site-foot__inner{width:min(100% - 32px,1160px)}.ai-foot .site-foot__top{padding:32px 0 24px;gap:28px}.ai-foot .site-foot__bottom{padding:16px 0 22px}.ai-foot .sf-col__list{gap:10px}}" +
        "@media(max-width:400px){.ai-foot .site-foot__inner{width:min(100% - 24px,1160px)}}" +
        "</style>"
      );
    },
  };
})(typeof window !== "undefined" ? window : this);
