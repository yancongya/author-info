/**
 * AuthorInfoParts.legalModals — 隐私政策 / 服务条款弹窗
 * 用法：html(ctx) 输出节点；wire(root) 绑定 data-legal-open
 */
(function (global) {
  "use strict";
  var P = (global.AuthorInfoParts = global.AuthorInfoParts || {});

  P.legalModals = {
    name: "legal-modals",
    html: function (ctx) {
      var data = ctx.data;
      var t = ctx.t;
      var escapeHtml = ctx.escapeHtml;
      var pickI18n = ctx.pickI18n;
      var legal = data.legal || {};
      var p = data.profile || {};
      var product = legal.product_name || p.name || "";
      var email = legal.contact_email || p.email || "";
      var date = legal.effective_date || "";
      var light = ctx.theme === "light";
      var line = light ? "#dcdad4" : "#2c2c2c";
      var modalBg = light ? "#ffffff" : "#1e1e1e";
      var modalInk = light ? "#3d3d3d" : "#d6d6d6";
      var ink = light ? "#191919" : "#f0f0f0";
      var muted = light ? "#5d5d5d" : "#a3a3a3";
      var faint = light ? "#8a8a8a" : "#7a7a7a";
      var warm = light ? "#b4580a" : "#f39a35";
      var headBg = light ? "#f2f1ed" : "rgba(40,40,40,.55)";

      function block(doc) {
        return (doc.sections || [])
          .map(function (s) {
            var h = pickI18n(s.heading, ctx.lang);
            var body = pickI18n(s.body, ctx.lang)
              .replace(/\{\{product_name\}\}/g, escapeHtml(product))
              .replace(/\{\{contact_email\}\}/g, escapeHtml(email));
            return "<h4>" + escapeHtml(h) + "</h4><p>" + body + "</p>";
          })
          .join("");
      }

      return (
        '<div class="ai-legal">' +
        '<dialog class="legal-modal" id="legal-privacy">' +
        '<header class="legal-modal__head"><b>' +
        escapeHtml(pickI18n((legal.privacy || {}).title, ctx.lang) || t("privacy")) +
        '</b><button type="button" class="legal-modal__close" aria-label="' +
        escapeHtml(t("legalClose")) +
        '">✕</button></header><div class="legal__body">' +
        block(legal.privacy || {}) +
        "<p>" +
        t("legalContact") +
        ' <a href="mailto:' +
        escapeHtml(email) +
        '">' +
        escapeHtml(email) +
        "</a>.</p>" +
        '<p class="legal__date">' +
        escapeHtml(t("legalEffective")) +
        "：" +
        escapeHtml(date) +
        "</p></div></dialog>" +
        '<dialog class="legal-modal" id="legal-terms">' +
        '<header class="legal-modal__head"><b>' +
        escapeHtml(pickI18n((legal.terms || {}).title, ctx.lang) || t("terms")) +
        '</b><button type="button" class="legal-modal__close" aria-label="' +
        escapeHtml(t("legalClose")) +
        '">✕</button></header><div class="legal__body">' +
        block(legal.terms || {}) +
        '<p class="legal__date">' +
        escapeHtml(t("legalEffective")) +
        "：" +
        escapeHtml(date) +
        "</p></div></dialog></div>" +
        "<style>.legal-modal{border:1px solid " +
        line +
        ";border-radius:4px;background:" +
        modalBg +
        ";color:" +
        modalInk +
        ";width:min(92vw,620px);padding:0}" +
        ".legal-modal::backdrop{background:rgba(0,0,0,.45);backdrop-filter:blur(3px)}" +
        ".legal-modal__head{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid " +
        line +
        ";background:" +
        headBg +
        "}" +
        ".legal-modal__head b{color:" +
        ink +
        ";font-size:15px}" +
        ".legal-modal__close{border:1px solid " +
        line +
        ";border-radius:2px;background:transparent;color:" +
        muted +
        ";width:26px;height:26px;cursor:pointer}" +
        ".legal__body{padding:4px 18px 20px;max-height:62vh;overflow-y:auto}" +
        ".legal__body h4{margin:15px 0 6px;color:" +
        ink +
        ";font-size:13px}" +
        ".legal__body p{margin:0 0 8px;color:" +
        muted +
        ";font-size:12.5px;line-height:1.78}" +
        ".legal__body a{color:" +
        warm +
        "}" +
        ".legal__date{margin:0;padding-top:10px;color:" +
        faint +
        ";font-family:ui-monospace,Menlo,monospace;font-size:10px}" +
        "@media(max-width:640px){.legal-modal{width:calc(100vw - 24px)}.legal-modal__head{padding:12px 14px}.legal-modal__close{width:44px;height:44px;font-size:14px}.legal__body{padding:4px 14px 18px;max-height:70vh}}" +
        "</style>"
      );
    },
    wire: function (root) {
      root.querySelectorAll("[data-legal-open]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var dlg = document.getElementById(btn.getAttribute("data-legal-open"));
          if (dlg && dlg.showModal) dlg.showModal();
        });
      });
      root.querySelectorAll("dialog.legal-modal").forEach(function (dlg) {
        var close = dlg.querySelector(".legal-modal__close");
        if (close)
          close.addEventListener("click", function () {
            dlg.close();
          });
      });
    },
  };
})(typeof window !== "undefined" ? window : this);
