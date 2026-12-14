/**
 * WebUI 编辑台：加载 manifest → 在预览画布上直接编辑 → 保存 / 校验。
 *
 * 编辑方式：
 *   - 文字：iframe 内 [data-ai-edit] 就地编辑，提交后按 JSON 路径写回
 *   - 图片：iframe 内 [data-ai-image] 选择文件，上传后替换路径
 *   - 结构 / 隐藏字段：右上角「原始 JSON」抽屉
 *
 * 依赖（按顺序）：
 *   webui/lib/api.js
 *   webui/lib/editor.js
 */
(function () {
  "use strict";

  var S = window.AuthorInfoStudio;
  var api = S.api;

  var state = {
    manifest: null,
    entries: [],
    entryMap: {},
    docs: {},
    baseline: {},
    selected: null,
    view: "card",
    mode: "edit",
    lang: "zh",
    theme: "dark",
    frameReady: false,
    saving: false,
    previewTimer: null,
    jsonKey: null,
    jsonInvalid: false,
  };

  var els = {
    saveState: document.getElementById("save-state"),
    save: document.getElementById("btn-save"),
    validate: document.getElementById("btn-validate"),
    jsonButton: document.getElementById("btn-json"),
    version: document.getElementById("manifest-version"),
    frame: document.getElementById("preview-frame"),
    previewStatus: document.getElementById("preview-status"),
    hint: document.getElementById("canvas-hint"),
    log: document.getElementById("log-panel"),
    logOutput: document.getElementById("log-output"),
    logStatus: document.getElementById("log-status"),
    drawer: document.getElementById("json-drawer"),
    jsonSelect: document.getElementById("json-dataset"),
    jsonView: document.getElementById("json-view"),
    jsonError: document.getElementById("json-error"),
    jsonApply: document.getElementById("json-apply"),
    jsonFormat: document.getElementById("json-format"),
  };

  // ---------- 通用 ----------

  function canonical(doc) {
    return JSON.stringify(doc, null, 2);
  }

  function parseJson(text) {
    try {
      return { ok: true, value: JSON.parse(text) };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function entryFor(key) {
    return state.entryMap[key];
  }

  function dirtyKeys() {
    return state.entries
      .map(function (entry) {
        return entry.key;
      })
      .filter(function (key) {
        return canonical(state.docs[key]) !== state.baseline[key];
      });
  }

  var toastTimer = null;
  function toast(text) {
    var node = document.getElementById("toast");
    if (!node) {
      node = document.createElement("div");
      node.id = "toast";
      node.className = "toast";
      document.body.appendChild(node);
    }
    node.textContent = text;
    node.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      node.classList.remove("is-on");
    }, 2400);
  }

  // ---------- 加载 ----------

  function load() {
    api
      .loadManifest()
      .then(function (manifest) {
        state.manifest = manifest;
        state.entries = Object.keys(manifest.datasets || {}).map(function (key) {
          var desc = manifest.datasets[key];
          var path = typeof desc === "string" ? desc : desc && desc.path;
          return { key: key, path: path };
        });
        state.entries.forEach(function (entry) {
          state.entryMap[entry.key] = entry;
        });
        return Promise.all(
          state.entries.map(function (entry) {
            return api.loadDataset(entry.path).then(function (doc) {
              state.docs[entry.key] = doc;
              state.baseline[entry.key] = canonical(doc);
            });
          })
        );
      })
      .then(function () {
        if (els.version) els.version.textContent = "manifest v" + state.manifest.version;
        state.selected = state.entries[0] ? state.entries[0].key : null;
        updateSaveState();
        schedulePreview(0);
        if (!state.frameReady) pingFrame(0);
      })
      .catch(function (err) {
        console.error(err);
        els.saveState.textContent = "加载失败";
        els.saveState.className = "save-state is-error";
        els.hint.textContent =
          "加载失败：" + err.message + "。请用 python scripts/serve.py 启动服务器，不要直接双击 HTML。";
        toast("加载失败：" + err.message);
      });
  }

  // ---------- 视图 / 模式 ----------

  function setView(view) {
    if (view === state.view) return;
    state.view = view;
    document.querySelectorAll("[data-view]").forEach(function (button) {
      button.classList.toggle("is-active", button.getAttribute("data-view") === view);
    });
    updateHint();
    schedulePreview(0);
  }

  function updateHint() {
    if (!els.hint) return;
    if (state.mode === "preview") {
      els.hint.textContent = "预览模式：链接可点击；切回「编辑」可修改文字";
      return;
    }
    if (state.view === "card" || state.view === "footer") {
      els.hint.textContent = "编辑模式：双击文字修改，单击头像 / 二维码换图";
    } else if (state.view === "interactive") {
      els.hint.textContent = "交互卡由组件渲染，配置请用「原始 JSON」";
    } else {
      els.hint.textContent = "该视图是只读预览；切到卡片 / 页脚可直接编辑";
    }
  }

  function setMode(mode) {
    state.mode = mode === "preview" ? "preview" : "edit";
    document.querySelectorAll("[data-mode]").forEach(function (button) {
      button.classList.toggle("is-active", button.getAttribute("data-mode") === state.mode);
    });
    updateHint();
    if (state.frameReady) {
      els.frame.contentWindow.postMessage({ type: "author-info:set-mode", mode: state.mode }, "*");
    }
  }

  // ---------- 预览 ----------

  var pingTimer = null;

  function pingFrame(attempt) {
    if (state.frameReady || !els.frame.contentWindow) return;
    els.frame.contentWindow.postMessage({ type: "author-info:ping" }, "*");
    if (attempt < 12) {
      clearTimeout(pingTimer);
      pingTimer = setTimeout(function () {
        pingFrame(attempt + 1);
      }, 250);
    }
  }

  function schedulePreview(delay, extra) {
    clearTimeout(state.previewTimer);
    if (els.previewStatus) {
      els.previewStatus.textContent = "同步中…";
      els.previewStatus.className = "preview-status is-busy";
    }
    state.previewTimer = setTimeout(function () {
      sendPreview(extra);
    }, delay == null ? 180 : delay);
  }

  function sendPreview(extra) {
    if (!state.frameReady || !els.frame.contentWindow) return;
    els.frame.contentWindow.postMessage(
      Object.assign(
        {
          type: "author-info:render",
          manifest: state.manifest,
          data: state.docs,
          lang: state.lang,
          theme: state.theme,
          view: state.view,
          mode: state.mode,
        },
        extra || {}
      ),
      "*"
    );
  }

  // ---------- 保存 / 校验 ----------

  function touch() {
    updateSaveState();
  }

  function updateSaveState() {
    var dirty = dirtyKeys();
    if (state.saving) {
      els.saveState.textContent = "保存中…";
      els.saveState.className = "save-state is-dirty";
    } else if (dirty.length) {
      els.saveState.textContent =
        "未保存：" +
        dirty
          .map(function (key) {
            return S.datasetMeta(key).title;
          })
          .join("、");
      els.saveState.className = "save-state is-dirty";
    } else {
      els.saveState.textContent = "已保存";
      els.saveState.className = "save-state";
    }
    els.save.disabled = state.saving || dirty.length === 0;
  }

  function applyJsonIfOpen() {
    if (els.drawer.hidden) return true;
    var key = state.jsonKey;
    var parsed = parseJson(els.jsonView.value);
    if (!parsed.ok) {
      showJsonError("JSON 无效：" + parsed.error);
      toast("原始 JSON 有错误，先修复再保存");
      return false;
    }
    if (!isPlainObject(parsed.value)) {
      showJsonError("顶层必须是对象");
      toast("原始 JSON 顶层必须是对象");
      return false;
    }
    state.docs[key] = parsed.value;
    state.jsonInvalid = false;
    touch();
    return true;
  }

  function saveAll() {
    if (state.saving) return;
    if (!applyJsonIfOpen()) return;

    var keys = dirtyKeys();
    if (!keys.length) {
      toast("没有需要保存的改动");
      return;
    }

    state.saving = true;
    updateSaveState();
    var chain = Promise.resolve();

    keys.forEach(function (key) {
      chain = chain.then(function () {
        var entry = entryFor(key);
        var doc = state.docs[key];
        if (isPlainObject(doc) && Object.prototype.hasOwnProperty.call(doc, "last_updated")) {
          doc.last_updated = S.today();
        }
        var text = canonical(doc) + "\n";
        els.saveState.textContent = "保存 " + entry.path + " …";
        return api.save(entry.path, text).then(function () {
          state.baseline[key] = canonical(state.docs[key]);
          if (state.jsonKey === key && !els.drawer.hidden) {
            els.jsonView.value = canonical(state.docs[key]);
          }
        });
      });
    });

    chain
      .then(function () {
        touch();
        toast("已保存 " + keys.length + " 个数据集");
      })
      .catch(function (err) {
        toast("保存失败：" + err.message);
      })
      .then(function () {
        state.saving = false;
        updateSaveState();
        validateNow(true);
      });
  }

  function validateNow(auto) {
    if (state.saving) return Promise.resolve();
    els.validate.disabled = true;
    els.logStatus.textContent = "校验中…";
    els.logStatus.className = "log-status";
    els.log.hidden = false;

    return api
      .validate()
      .then(function (res) {
        showLog(res, auto);
      })
      .catch(function (err) {
        showLog({ ok: false, stdout: "", stderr: err.message }, auto);
      })
      .then(function () {
        els.validate.disabled = false;
      });
  }

  function showLog(res, auto) {
    var text = [res.stdout, res.stderr].filter(Boolean).join("\n").trim();
    els.log.hidden = false;
    els.logOutput.textContent = text || (res.ok ? "校验通过，没有输出。" : "校验失败，没有输出。");
    els.logStatus.textContent = res.ok ? "校验通过" : "校验失败";
    els.logStatus.className = "log-status " + (res.ok ? "is-ok" : "is-bad");
    if (!auto) toast(res.ok ? "数据校验通过" : "数据校验失败，见右下输出");
  }

  // ---------- 原始 JSON ----------

  function openJson(key) {
    state.jsonKey = key;
    state.jsonInvalid = false;
    els.jsonSelect.innerHTML = "";
    state.entries.forEach(function (entry) {
      var option = document.createElement("option");
      option.value = entry.key;
      option.textContent = S.datasetMeta(entry.key).title + "  ·  " + entry.path;
      els.jsonSelect.appendChild(option);
    });
    els.jsonSelect.value = key;
    els.jsonView.value = canonical(state.docs[key]);
    els.jsonError.hidden = true;
    els.drawer.hidden = false;
    els.jsonView.focus();
  }

  function closeJson() {
    els.drawer.hidden = true;
    state.jsonInvalid = false;
  }

  function showJsonError(message) {
    els.jsonError.hidden = false;
    els.jsonError.textContent = message;
    els.jsonView.classList.add("is-error");
    state.jsonInvalid = true;
  }

  function clearJsonError() {
    els.jsonError.hidden = true;
    els.jsonError.textContent = "";
    els.jsonView.classList.remove("is-error");
    state.jsonInvalid = false;
  }

  function switchJsonDataset(key) {
    if (key === state.jsonKey) return;
    var draft = els.jsonView.value;
    if (draft !== canonical(state.docs[state.jsonKey]) && !confirm("放弃当前未应用的修改？")) {
      els.jsonSelect.value = state.jsonKey;
      return;
    }
    state.jsonKey = key;
    els.jsonView.value = canonical(state.docs[key]);
    clearJsonError();
  }

  function applyJson() {
    var parsed = parseJson(els.jsonView.value);
    if (!parsed.ok) {
      showJsonError("JSON 无效：" + parsed.error);
      return;
    }
    if (!isPlainObject(parsed.value)) {
      showJsonError("顶层必须是对象");
      return;
    }
    state.docs[state.jsonKey] = parsed.value;
    clearJsonError();
    touch();
    closeJson();
    schedulePreview(0);
    toast("已应用 " + entryFor(state.jsonKey).path + "，记得保存");
  }

  function formatJson() {
    var parsed = parseJson(els.jsonView.value);
    if (!parsed.ok) {
      showJsonError("JSON 无效：" + parsed.error);
      return;
    }
    els.jsonView.value = canonical(parsed.value);
    clearJsonError();
  }

  // ---------- 消息 ----------

  function onEditCommit(path, value) {
    if (!S.setPath(state.docs, path, value)) {
      toast("无法写入字段：" + path);
      return;
    }
    var key = S.datasetForPath(path);
    if (key) state.selected = key;
    touch();
  }

  function bind() {
    document.querySelectorAll("[data-view]").forEach(function (button) {
      button.addEventListener("click", function () {
        setView(button.getAttribute("data-view"));
      });
    });

    document.querySelectorAll("[data-mode]").forEach(function (button) {
      button.addEventListener("click", function () {
        setMode(button.getAttribute("data-mode"));
      });
    });

    document.querySelectorAll("[data-lang]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.lang = button.getAttribute("data-lang") === "en" ? "en" : "zh";
        document.querySelectorAll("[data-lang]").forEach(function (node) {
          node.classList.toggle("is-active", node === button);
        });
        schedulePreview(80);
      });
    });

    document.querySelectorAll("[data-theme]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.theme = button.getAttribute("data-theme") === "light" ? "light" : "dark";
        document.querySelectorAll("[data-theme]").forEach(function (node) {
          node.classList.toggle("is-active", node === button);
        });
        schedulePreview(80);
      });
    });

    els.save.addEventListener("click", saveAll);
    els.validate.addEventListener("click", function () {
      validateNow(false);
    });
    els.jsonButton.addEventListener("click", function () {
      openJson(state.selected);
    });

    document.getElementById("log-close").addEventListener("click", function () {
      els.log.hidden = true;
    });

    document.querySelectorAll("[data-json-close]").forEach(function (node) {
      node.addEventListener("click", closeJson);
    });
    document.getElementById("json-close").addEventListener("click", closeJson);
    els.jsonSelect.addEventListener("change", function () {
      switchJsonDataset(els.jsonSelect.value);
    });
    els.jsonView.addEventListener("input", function () {
      var parsed = parseJson(els.jsonView.value);
      if (!parsed.ok) {
        showJsonError("JSON 无效：" + parsed.error);
      } else {
        clearJsonError();
      }
    });
    els.jsonApply.addEventListener("click", applyJson);
    els.jsonFormat.addEventListener("click", formatJson);

    els.frame.addEventListener("load", function () {
      state.frameReady = false;
      pingFrame(0);
    });

    window.addEventListener("message", function (event) {
      if (event.source !== els.frame.contentWindow) return;
      var msg = event.data;
      if (!msg || !msg.type) return;

      if (msg.type === "author-info:preview-ready") {
        state.frameReady = true;
        clearTimeout(pingTimer);
        if (state.manifest) sendPreview();
        return;
      }

      if (msg.type === "author-info:preview-rendered") {
        els.previewStatus.textContent = "已同步";
        els.previewStatus.className = "preview-status is-ok";
        return;
      }

      if (msg.type === "author-info:edit-focus") {
        var key = S.datasetForPath(msg.path);
        if (key) state.selected = key;
        return;
      }

      if (msg.type === "author-info:edit-commit") {
        onEditCommit(msg.path, msg.value);
        return;
      }

      if (msg.type === "author-info:image-commit") {
        onEditCommit(msg.path, msg.value);
        toast("图片已替换；保存后写入 " + entryFor(S.datasetForPath(msg.path)).path);
        return;
      }

      if (msg.type === "author-info:preview-error") {
        toast("预览：" + msg.message);
      }
    });

    document.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === "s") {
        event.preventDefault();
        saveAll();
      } else if (event.key === "Escape" && !els.drawer.hidden) {
        closeJson();
      }
    });

    window.addEventListener("beforeunload", function (event) {
      if (!dirtyKeys().length) return;
      event.preventDefault();
      event.returnValue = "";
    });
  }

  bind();
  updateHint();
  updateSaveState();
  load();
})();
