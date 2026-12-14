/**
 * 预览壳 — 只负责拼装组件 + 语言/主题控件。
 * 各板块渲染逻辑在 ./parts/*.js
 */
(function () {
  "use strict";

  const copyBtn = document.getElementById("copy-readme");
  const errorEl = document.getElementById("data-error");

  function updateCopyLabel(lang) {
    if (!copyBtn) return;
    copyBtn.textContent = lang === "en" ? "Copy Markdown" : "复制 Markdown";
  }

  function bindControls(api) {
    document.querySelectorAll("[data-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lang = btn.getAttribute("data-lang") === "en" ? "en" : "zh";
        document.querySelectorAll("[data-lang]").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        updateCopyLabel(lang);
        api.setLang(lang);
        if (window.__lab) window.__lab.setLang(lang);
      });
    });

    document.querySelectorAll("[data-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const theme = btn.getAttribute("data-theme") === "light" ? "light" : "dark";
        document.querySelectorAll("[data-theme]").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        document.body.classList.toggle("theme-dark", theme === "dark");
        document.body.classList.toggle("theme-light", theme === "light");
        api.setTheme(theme);
        // 控制台主题变了，强调色的柔和底色要跟着重算
        if (window.__lab) window.__lab.sync();
      });
    });

    bindPreviewTabs();
    bindDesignTabs();
  }

  /** 板块 Tab：all=总览，其余只显示对应 panel */
  function bindPreviewTabs() {
    const buttons = document.querySelectorAll("[data-tab]");
    const panels = document.querySelectorAll("[data-tab-panel]");
    if (!buttons.length) return;

    function apply(tab) {
      buttons.forEach((b) => {
        const on = b.getAttribute("data-tab") === tab;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      panels.forEach((p) => {
        const id = p.getAttribute("data-tab-panel");
        const visible = tab === "all" ? true : id === tab;
        p.classList.toggle("is-hidden", !visible);
      });
    }

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => apply(btn.getAttribute("data-tab")));
    });
    apply("all");
  }

  /**
   * 设计版本 Tab：data-design="a|b|…" 预留多套设计。
   * body/html 上 data-preview-design，CSS/组件可据此分支。
   */
  function bindDesignTabs() {
    const buttons = document.querySelectorAll("[data-design]");
    if (!buttons.length) return;

    function apply(design) {
      buttons.forEach((b) => {
        const on = b.getAttribute("data-design") === design;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      document.documentElement.setAttribute("data-preview-design", design);
      document.body.setAttribute("data-preview-design", design);
    }

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => apply(btn.getAttribute("data-design")));
    });
    apply("a");
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const pre = document.querySelector("#readme-source pre") || document.querySelector(".ai-readme-md");
      const text = pre ? pre.textContent : "";
      try {
        await navigator.clipboard.writeText(text);
        copyBtn.textContent = "已复制 / Copied";
        setTimeout(() => updateCopyLabel(window.__aiApi ? window.__aiApi.config().lang : "zh"), 1500);
      } catch (_) {
        copyBtn.textContent = "复制失败 / Failed";
      }
    });
  }

  document.body.classList.add("theme-dark");

  window.AuthorInfo.ready({
    dataBase: "../data/",
    skillBase: "../",
    assetBase: "../components/interactive-card/assets/",
    lang: "zh",
    theme: "dark",
  })
    .then((api) => {
      window.__aiApi = api;
      // index.html 只声明槽位，这里一次 compose
      api.compose({
        status: "[data-ai-slot='status']",
        interactive: "[data-ai-slot='interactive']",
        card: "[data-ai-slot='card']",
        footer: "[data-ai-slot='footer']",
        text: "[data-ai-slot='text']",
        readme: "[data-ai-slot='readme']",
      });
      bindControls(api);
      updateCopyLabel(api.config().lang);
    })
    .catch((err) => {
      console.error(err);
      if (errorEl) {
        errorEl.hidden = false;
        errorEl.textContent =
          "组件加载失败：" + err.message + "。请用本地静态服务器打开，并确认 preview/lib/*.js 与 preview/parts/*.js 可访问。";
      }
    });
})();
