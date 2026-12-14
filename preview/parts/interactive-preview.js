/**
 * AuthorInfoParts.interactivePreview — 交互作者卡预览
 * 默认只渲染一个圆形静帧触发按钮，卡片不常驻；点击才弹出，避免同屏重复。
 * 依赖 interactive-card.js 的 AuthorInfoCard
 */
(function (global) {
  "use strict";
  var P = (global.AuthorInfoParts = global.AuthorInfoParts || {});

  // 每个文档只绑一次；重渲染时旧节点会被替换，不能把监听器绑在旧闭包上。
  if (typeof document !== "undefined") {
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var open = document.querySelectorAll(".ai-ix__modal:not([hidden])");
      for (var i = 0; i < open.length; i += 1) open[i].hidden = true;
    });
  }

  P.interactivePreview = {
    name: "interactive-preview",
    render: function (el, ctx) {
      var isEn = ctx.lang === "en";
      var skins = { classic: isEn ? "Classic" : "原版", sd: isEn ? "SD Card" : "SD 卡", acid: isEn ? "Acid" : "酸性收藏卡" };
      var layouts = { auto: isEn ? "Auto" : "自动", wide: isEn ? "Landscape" : "横版", tall: isEn ? "Portrait" : "竖版" };
      var layout = "auto";
      var skin = "sd";
      var storageKey = "author-info.interactive-preview.skin";
      try {
        var saved = global.localStorage.getItem(storageKey);
        if (Object.keys(skins).indexOf(saved) !== -1) skin = saved;
        var savedLayout = global.localStorage.getItem(storageKey + ".layout");
        if (Object.keys(layouts).indexOf(savedLayout) !== -1) layout = savedLayout;
      } catch (_) {}
      var data = ctx.data || {};
      var site = data.site || {};
      var brandLabel = (site.brand && (site.brand.domain || site.brand.name)) || "author.info";
      var navItems = Object.keys((data.links && data.links.links) || {})
        .map(function (key) {
          return (data.links.links[key] || {}).display_name || key;
        })
        .slice(0, 2);
      var avatarPath =
        (data.cardResolved && data.cardResolved.avatar) ||
        (data.card && data.card.avatar) ||
        (data.profile && data.profile.avatar) ||
        "data/resources/avatar.webp";
      var fallbackPath =
        (ctx.data && ctx.data.profile && ctx.data.profile.avatar_fallback) ||
        "data/resources/avatar.png";
      var avatarSrc = ctx.resolveAsset(avatarPath);
      var fallbackSrc = ctx.resolveAsset(fallbackPath);

      el.innerHTML =
        '<div class="ai-ix">' +
        '<div class="ai-ix__controls">' +
        '<div class="ai-ix__modes" role="group" aria-label="' +
        ctx.escapeHtml(isEn ? "Trigger" : "呼出方式") +
        '">' +
        '<span class="ai-ix__label">' +
        ctx.escapeHtml(isEn ? "Trigger:" : "呼出：") +
        "</span>" +
        '<button type="button" class="ai-ix__mode is-active" data-ix-trigger="hover">' +
        ctx.escapeHtml(isEn ? "Hover" : "悬停") +
        "</button>" +
        '<button type="button" class="ai-ix__mode" data-ix-trigger="click">' +
        ctx.escapeHtml(isEn ? "Click" : "点击") +
        "</button>" +
        "</div>" +
        '<div class="ai-ix__modes" role="group" aria-label="' +
        ctx.escapeHtml(isEn ? "Display" : "展开形态") +
        '">' +
        '<span class="ai-ix__label">' +
        ctx.escapeHtml(isEn ? "Style:" : "形态：") +
        "</span>" +
        '<button type="button" class="ai-ix__mode is-active" data-ix-style="popover">' +
        ctx.escapeHtml(isEn ? "Popover" : "导航栏浮层") +
        "</button>" +
        '<button type="button" class="ai-ix__mode" data-ix-style="modal">' +
        ctx.escapeHtml(isEn ? "Center Modal" : "页面居中弹窗") +
        "</button>" +
        '<button type="button" class="ai-ix__mode" data-ix-style="inline">' +
        ctx.escapeHtml(isEn ? "Inline" : "内联常驻") +
        "</button>" +
        "</div>" +
        '<div class="ai-ix__modes" role="group" aria-label="' + (isEn ? "Card theme" : "卡片主题") + '">' +
        '<span class="ai-ix__label">' + (isEn ? "Card theme:" : "卡片主题：") + "</span>" +
        Object.keys(skins).map(function (key) {
          return '<button type="button" class="ai-ix__mode" data-ix-skin="' + key + '">' + skins[key] + "</button>";
        }).join("") +
        "</div>" +
        '<div class="ai-ix__modes" data-layout-group role="group" aria-label="' + (isEn ? "Layout" : "卡片比例") + '">' +
        '<span class="ai-ix__label">' + (isEn ? "Layout:" : "比例：") + "</span>" +
        Object.keys(layouts).map(function (key) {
          return '<button type="button" class="ai-ix__mode" data-ix-layout="' + key + '">' + layouts[key] + "</button>";
        }).join("") +
        "</div>" +
        "</div>" +
        '<div class="ai-ix__navbar">' +
        '<span class="ai-ix__brand">' +
        ctx.escapeHtml(brandLabel) +
        "</span>" +
        '<span class="ai-ix__navlinks">' +
        navItems
          .map(function (item) {
            return "<span>" + ctx.escapeHtml(item) + "</span>";
          })
          .join("") +
        "</span>" +
        '<button type="button" class="ai-ix__btn" id="ai-about-btn" aria-label="' +
        ctx.escapeHtml(isEn ? "About Author" : "关于作者") +
        '">' +
        '<img src="' +
        ctx.escapeHtml(avatarSrc) +
        '" data-fallback="' +
        ctx.escapeHtml(fallbackSrc) +
        '" width="40" height="40" alt="" draggable="false">' +
        "</button>" +
        "</div>" +
        '<div class="ai-ix__inline-host" id="ai-inline-host" hidden></div>' +
        '<div class="ai-ix__modal" id="ai-ix-modal" hidden role="dialog" aria-modal="true" aria-label="' +
        ctx.escapeHtml(isEn ? "About Author" : "关于作者") +
        '">' +
        '<div class="ai-ix__modal-box" id="ai-ix-modal-box"></div>' +
        "</div>" +
        "</div>" +
        "<style>" +
        ".ai-ix{display:grid;gap:.85rem}" +
        ".ai-ix__controls{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center}" +
        ".ai-ix__modes{display:flex;flex-wrap:wrap;align-items:center;gap:6px}" +
        ".ai-ix__label{font-size:12px;color:var(--ai-muted,#5c574f)}" +
        ".ai-ix__mode{font:inherit;font-size:12px;padding:4px 10px;border-radius:999px;border:1px solid var(--ai-line,rgba(128,128,128,.25));background:transparent;color:var(--ai-muted,#5c574f);cursor:pointer;transition:all .15s ease}" +
        ".ai-ix__mode.is-active{background:var(--ai-accent-soft,rgba(108,92,231,.16));border-color:var(--ai-accent,#6c5ce7);color:var(--ai-ink,#1c1b19)}" +
        ".ai-ix__navbar{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:10px 14px;border-radius:12px;border:1px solid var(--ai-line,rgba(128,128,128,.22));background:var(--ai-panel,#fff)}" +
        ".ai-ix__brand{font-weight:650;font-size:.92rem;color:var(--ai-ink,#1c1b19)}" +
        ".ai-ix__navlinks{display:flex;gap:1rem;margin-left:auto;font-size:.85rem;color:var(--ai-muted,#5c574f)}" +
        ".ai-ix__btn{width:40px;height:40px;padding:0;border:2px solid var(--ai-line,rgba(128,128,128,.25));border-radius:50%;background:var(--ai-bg,#f6f4f0);box-shadow:0 3px 10px rgba(0,0,0,.12);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;transition:transform .2s cubic-bezier(.2,.8,.2,1),border-color .2s ease,box-shadow .2s ease}" +
        ".ai-ix__btn:hover{transform:translateY(-1px) scale(1.05);border-color:var(--ai-accent,#6c5ce7);box-shadow:0 5px 16px rgba(108,92,231,.28)}" +
        ".ai-ix__btn:active{transform:scale(.96)}" +
        ".ai-ix__btn:focus-visible{outline:2px solid var(--ai-accent,#6c5ce7);outline-offset:3px}" +
        ".ai-ix__btn img{width:100%;height:100%;object-fit:cover;border-radius:50%;pointer-events:none;display:block}" +
        ".ai-ix__inline-host{padding-top:4px}" +
        ".ai-ix__modal{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.55);backdrop-filter:blur(4px)}" +
        ".ai-ix__modal[hidden],.ai-ix__navbar[hidden],.ai-ix__modes[hidden]{display:none}" +
        "@media(max-width:640px){.ai-ix__navlinks{display:none}}" +
        "</style>";

      var img = el.querySelector("#ai-about-btn img");
      if (img) {
        img.addEventListener("error", function () {
          var fb = img.getAttribute("data-fallback");
          if (fb && img.getAttribute("src") !== fb) img.src = fb;
        });
      }

      if (!global.AuthorInfoCard || !global.AuthorInfoCard.mount) return;
      var activeApi = null;
      var triggerMode = "hover";
      var styleMode = "popover";
      var btn = el.querySelector("#ai-about-btn");
      var inlineHost = el.querySelector("#ai-inline-host");
      var navbar = el.querySelector(".ai-ix__navbar");
      var modal = el.querySelector("#ai-ix-modal");
      var modalBox = el.querySelector("#ai-ix-modal-box");

      function openModal() {
        modal.hidden = false;
      }
      function closeModal() {
        modal.hidden = true;
      }
      function onEnter() {
        if (styleMode === "modal") openModal();
      }
      function onClickBtn() {
        if (styleMode === "modal") openModal();
      }

      modal.addEventListener("click", function (e) {
        if (e.target === modal) closeModal();
      });

      function applySkin() {
        if (activeApi) {
          activeApi.setLayout(skin, layout);
        }
        el.querySelector("[data-layout-group]").hidden = skin === "classic";
        el.querySelectorAll("[data-ix-layout]").forEach(function (tab) {
          var on = tab.dataset.ixLayout === layout;
          tab.classList.toggle("is-active", on);
          tab.setAttribute("aria-pressed", String(on));
        });
        el.querySelectorAll("[data-ix-skin]").forEach(function (tab) {
          var selected = tab.getAttribute("data-ix-skin") === skin;
          tab.classList.toggle("is-active", selected);
          tab.setAttribute("aria-pressed", String(selected));
        });
      }
      el.querySelectorAll("[data-ix-layout]").forEach(function (tab) {
        tab.addEventListener("click", function () {
          layout = tab.dataset.ixLayout;
          applySkin();
          try { global.localStorage.setItem(storageKey + ".layout", layout); } catch (_) {}
        });
      });
      el.querySelectorAll("[data-ix-skin]").forEach(function (tab) {
        tab.addEventListener("click", function () {
          skin = tab.getAttribute("data-ix-skin");
          applySkin();
          try { global.localStorage.setItem(storageKey, skin); } catch (_) {}
        });
      });

      function mountCurrent() {
        if (activeApi && activeApi.destroy) activeApi.destroy();
        activeApi = null;
        btn.removeEventListener("mouseenter", onEnter);
        btn.removeEventListener("click", onClickBtn);
        closeModal();

        inlineHost.hidden = styleMode !== "inline";
        navbar.hidden = styleMode === "inline";

        var target =
          styleMode === "inline"
            ? inlineHost
            : styleMode === "modal"
              ? modalBox
              : btn;

        try {
          activeApi = global.AuthorInfoCard.mount(
            target,
            ctx.data.cardResolved || ctx.data.card || {},
            {
              mode: styleMode === "popover" ? "popover" : "inline",
              hover: triggerMode === "hover",
              centered: styleMode === "modal",
              base: ctx.skillBase,
              assetBase: ctx.assetBase,
              lang: ctx.lang,
              dark: ctx.theme === "dark",
              data: ctx.data,
            }
          );
          applySkin();
          if (styleMode === "modal") {
            if (triggerMode === "hover") {
              btn.addEventListener("mouseenter", onEnter);
            } else {
              btn.addEventListener("click", onClickBtn);
            }
          }
        } catch (e) {
          console.error(e);
        }
      }

      el.querySelectorAll("[data-ix-trigger]").forEach(function (tab) {
        tab.addEventListener("click", function () {
          triggerMode = tab.getAttribute("data-ix-trigger");
          el.querySelectorAll("[data-ix-trigger]").forEach(function (t) {
            t.classList.toggle("is-active", t === tab);
          });
          mountCurrent();
        });
      });

      el.querySelectorAll("[data-ix-style]").forEach(function (tab) {
        tab.addEventListener("click", function () {
          styleMode = tab.getAttribute("data-ix-style");
          el.querySelectorAll("[data-ix-style]").forEach(function (t) {
            t.classList.toggle("is-active", t === tab);
          });
          mountCurrent();
        });
      });

      mountCurrent();
    },
  };
})(typeof window !== "undefined" ? window : this);
