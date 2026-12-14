/**
 * WebUI 预览桥：接收编辑台发来的内存数据，解析 @ref / link_ref，
 * 复用 preview/lib 与 preview/parts 渲染，不读磁盘上的旧数据。
 *
 * 同时承担「所见即所得」编辑：
 *   - [data-ai-edit]  点击就地编辑，失焦 / Enter 提交
 *   - [data-ai-image] 点击换图，上传到 data/resources 后回传新路径
 */
(function () {
  "use strict";

  var L = window.AuthorInfoLib;
  var stage = document.getElementById("stage");
  var errorBox = document.getElementById("frame-error");
  var current = { api: null, view: null, lang: null, theme: null, manifest: null };
  var editing = null;

  function post(message) {
    if (window.parent && window.parent !== window) window.parent.postMessage(message, "*");
  }

  function fail(err) {
    console.error(err);
    if (errorBox) {
      errorBox.hidden = false;
      errorBox.textContent = "预览渲染失败：" + (err && err.message ? err.message : err);
    }
  }

  function prepare(input) {
    var data = JSON.parse(JSON.stringify(input || {}));
    var root = L.bindRoot(data);
    data.legal = L.resolveDeep(data.legal || {}, root);
    data.cardResolved = L.resolveCard(data.card || {}, data);
    L.enrichProjects(data);
    return data;
  }

  function mount(api, view) {
    if (view === "interactive") api.mountInteractivePreview(stage);
    else if (view === "footer") api.mountFooter(stage);
    else if (view === "text") api.mountTextCard(stage);
    else if (view === "readme") api.mountReadme(stage);
    else api.mountAuthorCard(stage);
  }

  // ---------- 就地编辑 ----------

  function editingMode() {
    return document.body.classList.contains("is-editing");
  }

  function normalizeValue(el) {
    var text = String(el.innerText || "")
      .replace(/\u00a0/g, " ")
      .replace(/\r\n?/g, "\n");
    if (!el.hasAttribute("data-ai-edit-multiline")) {
      text = text.replace(/\s*\n+\s*/g, " ");
    }
    return text.replace(/^\s+|\s+$/g, "");
  }

  function updateLink(el, path, value) {
    var link = el.closest ? el.closest("a") : null;
    if (!link) return;
    if (path.slice(-6) === ".email") link.setAttribute("href", "mailto:" + value);
    else if (path.slice(-4) === ".url") link.setAttribute("href", value);
  }

  /** 同一字段可能在多处出现（链接列表 / 项目名 / 页脚），提交后全部同步。 */
  function syncPath(path, value) {
    var selector = '[data-ai-edit="' + path + '"]';
    var nodes = document.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i += 1) {
      nodes[i].textContent = value;
      updateLink(nodes[i], path, value);
    }
    var images = document.querySelectorAll('[data-ai-image="' + path + '"]');
    for (var j = 0; j < images.length; j += 1) {
      images[j].src = L.joinUrl("../", value);
    }
  }

  function caretAt(el, x, y) {
    if (document.caretRangeFromPoint) {
      var range = document.caretRangeFromPoint(x, y);
      if (range && el.contains(range.startContainer)) {
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        return;
      }
    }
    var fallback = document.createRange();
    fallback.selectNodeContents(el);
    fallback.collapse(false);
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(fallback);
  }

  function finishEdit(restore) {
    if (!editing) return;
    var edit = editing;
    editing = null;
    edit.el.removeAttribute("contenteditable");
    edit.el.classList.remove("ai-editing");
    edit.el.removeEventListener("blur", edit.onBlur);
    edit.el.removeEventListener("keydown", edit.onKeyDown);
    edit.el.removeEventListener("paste", edit.onPaste);

    if (restore) {
      edit.el.textContent = edit.original;
      return;
    }
    var value = normalizeValue(edit.el);
    if (value === edit.original) return;
    syncPath(edit.path, value);
    post({ type: "author-info:edit-commit", path: edit.path, value: value });
  }

  function commitEdit() {
    finishEdit(false);
  }

  function cancelEdit() {
    finishEdit(true);
  }

  function startEdit(el, x, y) {
    if (editing && editing.el === el) {
      caretAt(el, x, y);
      return;
    }
    commitEdit();

    var edit = {
      el: el,
      path: el.getAttribute("data-ai-edit"),
      original: el.innerText,
    };

    edit.onBlur = function () {
      commitEdit();
    };
    edit.onKeyDown = function (event) {
      if (event.key === "Escape") {
        event.preventDefault();
        cancelEdit();
        return;
      }
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        commitEdit();
      }
    };
    edit.onPaste = function (event) {
      event.preventDefault();
      var text = (event.clipboardData || window.clipboardData).getData("text/plain");
      text = text.replace(/\r\n?/g, "\n");
      if (!el.hasAttribute("data-ai-edit-multiline")) text = text.replace(/\s*\n+\s*/g, " ");
      document.execCommand("insertText", false, text);
    };

    editing = edit;
    el.setAttribute("contenteditable", "true");
    el.classList.add("ai-editing");
    el.addEventListener("blur", edit.onBlur);
    el.addEventListener("keydown", edit.onKeyDown);
    el.addEventListener("paste", edit.onPaste);
    el.focus();
    caretAt(el, x, y);
    post({ type: "author-info:edit-focus", path: edit.path });
  }

  // ---------- 图片替换 ----------

  function pickImage(img) {
    var path = img.getAttribute("data-ai-image");
    var input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/webp,image/gif";
    input.style.display = "none";
    document.body.appendChild(input);

    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      input.remove();
      if (!file) return;
      if (file.size > 6 * 1024 * 1024) {
        post({ type: "author-info:preview-error", message: "图片超过 6MB" });
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        fetch("../api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: path, dataUrl: reader.result, name: file.name }),
        })
          .then(function (res) {
            return res.json();
          })
          .then(function (data) {
            if (!data.ok) throw new Error(data.error || "上传失败");
            syncPath(path, data.path);
            flash(img);
            post({ type: "author-info:image-commit", path: path, value: data.path });
          })
          .catch(function (err) {
            post({ type: "author-info:preview-error", message: err.message });
          });
      };
      reader.readAsDataURL(file);
    });

    input.click();
  }

  // ---------- 定位 / 高亮 ----------

  function flash(el) {
    el.classList.remove("ai-flash");
    void el.offsetWidth;
    el.classList.add("ai-flash");
    setTimeout(function () {
      el.classList.remove("ai-flash");
    }, 1400);
  }

  // ---------- 渲染 ----------

  function render(message) {
    if (!L) {
      fail(new Error("preview/lib 未加载"));
      return;
    }
    commitEdit();

    var view = message.view || "card";
    var lang = message.lang === "en" ? "en" : "zh";
    var theme = message.theme === "light" ? "light" : "dark";
    current.manifest = message.manifest || current.manifest;

    document.body.classList.toggle("is-editing", message.mode !== "preview");
    document.body.classList.toggle("theme-dark", theme === "dark");
    document.body.classList.toggle("theme-light", theme === "light");
    document.body.setAttribute("data-view", view);
    document.documentElement.setAttribute("data-ai-theme", theme);
    if (errorBox) errorBox.hidden = true;

    var data;
    try {
      data = prepare(message.data);
    } catch (err) {
      fail(err);
      return;
    }

    var cfg = {
      data: data,
      manifest: current.manifest,
      skillBase: "../",
      assetBase: "../components/interactive-card/assets/",
      lang: lang,
      theme: theme,
    };

    L.loadContent(data, cfg, current.manifest)
      .then(function () {
        if (
          current.api &&
          current.view === view &&
          current.lang === lang &&
          current.theme === theme
        ) {
          current.api.setData(data);
        } else {
          if (current.api) current.api.destroy();
          stage.innerHTML = "";
          current.api = L.createApi(cfg);
          mount(current.api, view);
          current.view = view;
          current.lang = lang;
          current.theme = theme;
        }
        post({ type: "author-info:preview-rendered", view: view });
      })
      .catch(fail);
  }

  document.addEventListener(
    "click",
    function (event) {
      if (!editingMode()) return;
      var image = event.target.closest && event.target.closest("[data-ai-image]");
      if (image) {
        event.preventDefault();
        event.stopPropagation();
        pickImage(image);
        return;
      }
      var editable = event.target.closest && event.target.closest("[data-ai-edit]");
      if (!editable) return;
      // 正在编辑同一个字段：让浏览器自己放光标
      if (editing && editing.el === editable) return;
      // 编辑模式下单击可编辑文字不跳转，等双击进入编辑
      var link = editable.closest("a");
      if (link) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true
  );

  document.addEventListener(
    "dblclick",
    function (event) {
      if (!editingMode()) return;
      var editable = event.target.closest && event.target.closest("[data-ai-edit]");
      if (!editable) return;
      event.preventDefault();
      event.stopPropagation();
      startEdit(editable, event.clientX, event.clientY);
    },
    true
  );

  window.addEventListener("message", function (event) {
    if (event.source !== window.parent) return;
    if (!event.data) return;
    if (event.data.type === "author-info:render") {
      render(event.data);
    } else if (event.data.type === "author-info:ping") {
      post({ type: "author-info:preview-ready" });
    } else if (event.data.type === "author-info:set-mode") {
      commitEdit();
      document.body.classList.toggle("is-editing", event.data.mode !== "preview");
    }
  });

  post({ type: "author-info:preview-ready" });
})();
