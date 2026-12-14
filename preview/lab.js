/**
 * 实验室控制台 — 只负责「颜色 / 尺寸 / 动效」测试状态。
 * 状态写进 location.hash，便于分享复现；通过 postMessage 同步到 iframe 视口。
 * 板块渲染仍在 ./parts/*.js，本文件不碰它们。
 */
(function () {
  "use strict";

  var DEFAULTS = {
    accent: "#6c5ce7",
    theme: "dark", // light | dark | auto  —— 只作用于组件卡片
    device: "auto", // 320 | 375 | 414 | 768 | 1024 | auto
    w: 340,
    h: 196,
    force: false,
    motion: true,
    lang: "zh",
  };

  var state = Object.assign({}, DEFAULTS);
  var frame = document.getElementById("lab-frame");
  var viewport = document.getElementById("lab-viewport");
  var ruler = document.getElementById("lab-ruler");
  var readout = document.getElementById("lab-readout");
  var panel = document.getElementById("lab");
  var toggle = document.getElementById("lab-toggle");
  var frameReady = false;
  var pendingState = null;

  var $ = function (id) {
    return document.getElementById(id);
  };

  /* ---------- 颜色工具 ---------- */
  function normalizeHex(v) {
    if (!v) return null;
    var s = String(v).trim().toLowerCase().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/.test(s)) s = s.replace(/./g, function (c) { return c + c; });
    return /^[0-9a-f]{6}$/.test(s) ? "#" + s : null;
  }

  function mix(base, accent, t) {
    function rgb(h) {
      return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    }
    var a = rgb(accent);
    var b = rgb(base);
    var out = a.map(function (v, i) {
      return Math.round(b[i] * (1 - t) + v * t);
    });
    return (
      "#" +
      out
        .map(function (v) {
          return v.toString(16).padStart(2, "0");
        })
        .join("")
    );
  }

  function consoleTheme() {
    return document.body.classList.contains("theme-light") ? "light" : "dark";
  }

  /* ---------- 配置读写 ---------- */
  function encode() {
    var q = new URLSearchParams();
    q.set("accent", state.accent.replace("#", ""));
    q.set("theme", state.theme);
    q.set("device", state.device);
    q.set("w", state.w);
    q.set("h", state.h);
    if (state.force) q.set("force", "1");
    if (!state.motion) q.set("motion", "0");
    q.set("lang", state.lang);
    return q.toString();
  }

  function decode() {
    var hash = location.hash.replace(/^#/, "");
    if (!hash) return false;
    var q = new URLSearchParams(hash);
    var accent = normalizeHex(q.get("accent"));
    if (accent) state.accent = accent;
    if (["light", "dark", "auto"].indexOf(q.get("theme")) >= 0) state.theme = q.get("theme");
    if (["320", "375", "414", "768", "1024", "auto"].indexOf(q.get("device")) >= 0) {
      state.device = q.get("device");
    }
    var w = parseInt(q.get("w"), 10);
    var h = parseInt(q.get("h"), 10);
    if (w >= 240 && w <= 520) state.w = w;
    if (h >= 150 && h <= 340) state.h = h;
    state.force = q.get("force") === "1";
    state.motion = q.get("motion") !== "0";
    if (q.get("lang")) state.lang = q.get("lang") === "en" ? "en" : "zh";
    return true;
  }

  function writeHash() {
    var next = "#" + encode();
    if (location.hash !== next) history.replaceState(null, "", next);
  }

  /* ---------- 应用 ---------- */
  function applyConsoleAccent() {
    var root = document.documentElement;
    var soft = mix(consoleTheme() === "light" ? "#ffffff" : "#1a1a1a", state.accent, 0.16);
    root.style.setProperty("--accent", state.accent);
    root.style.setProperty("--accent-soft", soft);
  }

  function applyDevice() {
    if (!viewport) return;
    var px = state.device === "auto" ? null : parseInt(state.device, 10);
    viewport.style.width = px ? px + "px" : "";
    viewport.classList.toggle("is-fixed", !!px);
    if (ruler) ruler.textContent = px ? px + "px 视口" : "自适应视口";
  }

  function applyLocalCards() {
    // 页面内已挂载的卡片跟随实验室状态（设备宽度只作用于 iframe 真视口）
    document.querySelectorAll(".aic-root").forEach(function (root) {
      root.style.setProperty("--aic-primary", state.accent);
      root.classList.toggle("is-dark", state.theme === "dark");
      root.classList.toggle("is-light", state.theme === "light");
      var card = root.querySelector(".aic-card");
      if (!card) return;
      if (state.force) {
        card.style.setProperty("--aic-card-width", state.w + "px", "important");
        card.style.setProperty("--aic-card-height", state.h + "px", "important");
      } else {
        card.style.removeProperty("--aic-card-width");
        card.style.removeProperty("--aic-card-height");
      }
    });
  }

  function applyMotion() {
    document.documentElement.classList.toggle("lab-no-motion", !state.motion);
  }

  function postToFrame() {
    // stage = 控制台自身主题，决定 iframe 舞台底色；
    // state.theme 只决定卡片主题，两者分开，避免舞台跟着卡片变色
    var payload = currentPayload();
    if (frameReady && frame && frame.contentWindow) {
      frame.contentWindow.postMessage(payload, "*");
    } else {
      pendingState = payload;
    }
  }

  function buildFrameSrc() {
    return "lab-frame.html?" + encode();
  }

  function currentPayload() {
    return { type: "lab", state: Object.assign({}, state, { stage: consoleTheme() }) };
  }

  function refreshFrameSrc() {
    if (!frame) return;
    var next = buildFrameSrc();
    // src 没变就走实时消息；变了才重载，重载后由 lab-ready 再推一次当前状态
    if (frame.getAttribute("src") === next) {
      postToFrame();
      return;
    }
    frameReady = false;
    pendingState = currentPayload();
    frame.setAttribute("src", next);
  }

  function updateReadout() {
    if (!readout) return;
    readout.textContent =
      "accent " +
      state.accent +
      " · 卡片主题 " +
      state.theme +
      " · 视口 " +
      (state.device === "auto" ? "自适应" : state.device + "px") +
      " · 卡片 " +
      state.w +
      "×" +
      state.h +
      "px" +
      (state.force ? "（强制）" : "（跟随组件）") +
      " · 动效 " +
      (state.motion ? "开" : "关");
  }

  function syncControls() {
    var colorInput = $("lab-color");
    if (colorInput) colorInput.value = state.accent;
    var colorOut = $("lab-color-out");
    if (colorOut) colorOut.textContent = state.accent;

    document.querySelectorAll("[data-card-theme]").forEach(function (b) {
      var on = b.getAttribute("data-card-theme") === state.theme;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("[data-device]").forEach(function (b) {
      var on = b.getAttribute("data-device") === state.device;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("[data-motion]").forEach(function (b) {
      var on = (b.getAttribute("data-motion") === "on") === state.motion;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });

    var w = $("lab-w");
    var h = $("lab-h");
    var force = $("lab-force");
    if (w) w.value = state.w;
    if (h) h.value = state.h;
    if (force) force.checked = state.force;
    var wo = $("lab-w-out");
    var ho = $("lab-h-out");
    if (wo) wo.textContent = state.w + "px";
    if (ho) ho.textContent = state.h + "px";
  }

  function applyAll(opts) {
    opts = opts || {};
    applyConsoleAccent();
    applyDevice();
    applyMotion();
    applyLocalCards();
    updateReadout();
    syncControls();
    if (opts.frame === "src") refreshFrameSrc();
    else postToFrame();
    if (opts.hash !== false) writeHash();
  }

  /* ---------- 交互 ---------- */
  function bind() {
    if (!panel) return;

    if (toggle) {
      toggle.addEventListener("click", function () {
        setOpen(panel.hasAttribute("hidden"));
      });
    }

    var colorInput = $("lab-color");
    if (colorInput) {
      colorInput.addEventListener("input", function () {
        var v = normalizeHex(colorInput.value);
        if (v) {
          state.accent = v;
          applyAll({ hash: false });
        }
      });
      colorInput.addEventListener("change", function () {
        applyAll();
      });
    }

    document.querySelectorAll("[data-card-theme]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.theme = b.getAttribute("data-card-theme");
        applyAll();
      });
    });

    document.querySelectorAll("[data-device]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.device = b.getAttribute("data-device");
        // 只改 iframe 元素宽度即可触发内部媒体查询，不必重载
        applyAll();
      });
    });

    document.querySelectorAll("[data-motion]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.motion = b.getAttribute("data-motion") === "on";
        applyAll();
      });
    });

    var w = $("lab-w");
    var h = $("lab-h");
    var force = $("lab-force");

    if (w) {
      w.addEventListener("input", function () {
        state.w = parseInt(w.value, 10);
        applyAll({ hash: false });
      });
      w.addEventListener("change", function () {
        applyAll();
      });
    }
    if (h) {
      h.addEventListener("input", function () {
        state.h = parseInt(h.value, 10);
        applyAll({ hash: false });
      });
      h.addEventListener("change", function () {
        applyAll();
      });
    }
    if (force) {
      force.addEventListener("change", function () {
        state.force = force.checked;
        applyAll();
      });
    }

    var copy = $("lab-copy");
    if (copy) {
      copy.addEventListener("click", function () {
        var url = location.origin + location.pathname + location.hash;
        var done = function () {
          var old = copy.textContent;
          copy.textContent = "已复制";
          setTimeout(function () {
            copy.textContent = old;
          }, 1400);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done).catch(function () {
            window.prompt("复制这个链接：", url);
          });
        } else {
          window.prompt("复制这个链接：", url);
        }
      });
    }

    var reset = $("lab-reset");
    if (reset) {
      reset.addEventListener("click", function () {
        state = Object.assign({}, DEFAULTS);
        applyAll({ frame: "src" });
      });
    }

    window.addEventListener("message", function (e) {
      var d = e.data;
      if (!d || d.type !== "lab-ready") return;
      frameReady = true;
      // 无论有没有排队，都把「当前」状态推一次，保证 stage / 语言等同步
      var payload = pendingState || currentPayload();
      if (frame && frame.contentWindow) frame.contentWindow.postMessage(payload, "*");
      pendingState = null;
    });
  }

  /** 设备框与「交互卡」面板会各显示一张卡，展开实验室时让后者让位，避免同屏重复 */
  function setPanelYield(open) {
    var slot = document.querySelector('[data-tab-panel="interactive"] .lab-frame');
    var hint = document.querySelector('[data-tab-panel="interactive"] .hint');
    if (!slot || !hint) return;
    if (!hint.dataset.original) hint.dataset.original = hint.textContent;
    slot.hidden = open;
    hint.textContent = open
      ? "卡片预览已上移到上方实验室设备框（在那里改颜色与尺寸）。"
      : hint.dataset.original;
  }

  function setOpen(open) {
    if (!panel || !toggle) return;
    panel.toggleAttribute("hidden", !open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.classList.toggle("is-active", open);
    setPanelYield(open);
    if (open) applyAll({ frame: "src" });
  }

  function isOpen() {
    return panel && !panel.hasAttribute("hidden");
  }

  /* ---------- 启动 ---------- */
  function init() {
    if (!panel) return;
    decode();
    bind();
    // 默认收起；只有 URL 带 hash（分享的测试配置）才自动展开
    if (decode_has_hash()) setOpen(true);
    else setPanelYield(false);
    applyAll({ hash: false, frame: isOpen() ? "src" : undefined });
  }

  function decode_has_hash() {
    return !!location.hash;
  }

  // app.js 在语言 / 控制台主题变化后调用，让实验室重新同步
  window.__lab = {
    sync: function () {
      applyAll({ hash: false });
    },
    setLang: function (lang) {
      var next = lang === "en" ? "en" : "zh";
      if (next === state.lang) return;
      state.lang = next;
      applyAll();
    },
    state: function () {
      return Object.assign({}, state);
    },
    open: setOpen,
    isOpen: isOpen,
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
