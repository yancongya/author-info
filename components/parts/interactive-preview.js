/**
 * AuthorInfoParts.interactivePreview — 交互作者卡预览（弹层 trigger + 内联）
 * 依赖 interactive-card.js 的 AuthorInfoCard
 */
(function (global) {
  "use strict";
  var P = (global.AuthorInfoParts = global.AuthorInfoParts || {});

  P.interactivePreview = {
    name: "interactive-preview",
    render: function (el, ctx) {
      el.innerHTML =
        '<div class="ai-ix">' +
        '<div class="ai-ix__bar"><button type="button" class="ai-ix__btn" id="ai-about-btn"><img src="' +
        ctx.escapeHtml(ctx.assetBase + "book.png") +
        '" width="32" height="32" alt=""></button><span class="ai-ix__hint">' +
        ctx.escapeHtml(ctx.lang === "en" ? "Click to open popover card" : "点击打开弹层卡") +
        "</span></div>" +
        '<div class="ai-ix__inline" id="ai-inline-card"></div></div>' +
        "<style>.ai-ix__bar{display:flex;align-items:center;gap:.75rem;margin-bottom:1rem}" +
        ".ai-ix__btn{width:40px;height:40px;border:1px solid var(--ai-line,#e2ddd4);border-radius:10px;background:var(--ai-bg,#f6f4f0);padding:4px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}" +
        ".ai-ix__btn img{width:32px;height:32px;object-fit:cover;border-radius:6px}" +
        ".ai-ix__hint{color:var(--ai-muted,#5c574f);font-size:.9rem}" +
        ".ai-ix__inline{min-height:220px;display:flex;justify-content:center;align-items:center;padding:.5rem 0 1rem}" +
        "@media(max-width:640px){.ai-ix__inline{min-height:210px;padding:0 0 .5rem;overflow-x:hidden}.ai-ix__btn{width:44px;height:44px}.ai-ix__hint{font-size:.8rem}}</style>";

      if (!global.AuthorInfoCard || !global.AuthorInfoCard.mount) return;
      var opts = {
        mode: "popover",
        base: ctx.skillBase,
        assetBase: ctx.assetBase,
        lang: ctx.lang,
        dark: ctx.theme === "dark",
      };
      try {
        global.AuthorInfoCard.mount("#ai-about-btn", ctx.data.card || {}, opts);
      } catch (e) {
        console.error(e);
      }
      try {
        global.AuthorInfoCard.mount("#ai-inline-card", ctx.data.card || {}, {
          mode: "inline",
          base: ctx.skillBase,
          assetBase: ctx.assetBase,
          lang: ctx.lang,
          dark: ctx.theme === "dark",
        });
      } catch (e) {
        console.error(e);
      }
    },
  };
})(typeof window !== "undefined" ? window : this);
