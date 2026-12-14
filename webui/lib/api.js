/**
 * WebUI 的 HTTP 层：加载 manifest / 数据集，保存与校验都走本地服务器。
 * 经典 script，挂到 window.AuthorInfoStudio.api；无构建、无依赖。
 */
(function (global) {
  "use strict";
  var S = (global.AuthorInfoStudio = global.AuthorInfoStudio || {});

  function fetchJson(url) {
    return fetch(url, { cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error(url + " HTTP " + res.status);
      return res.json();
    });
  }

  function postJson(url, payload) {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload || {}),
    })
      .then(function (res) {
        return res.json().catch(function () {
          return { ok: false, error: "服务器返回了非 JSON 响应（HTTP " + res.status + "）" };
        });
      })
      .then(function (data) {
        if (!data.ok) throw new Error(data.error || "请求失败");
        return data;
      });
  }

  S.api = {
    loadManifest: function () {
      return fetchJson("../manifest.json");
    },
    loadDataset: function (relPath) {
      return fetchJson("../" + String(relPath).replace(/^\.?\//, ""));
    },
    save: function (path, content) {
      return postJson("../api/save", { path: path, content: content });
    },
    validate: function () {
      return postJson("../api/validate", {});
    },
  };
})(typeof window !== "undefined" ? window : this);
