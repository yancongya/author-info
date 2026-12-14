/**
 * author-info-sdk.js — 预览 / 开发环境的对接层入口
 *
 * 预览控制台专用；宿主项目请直接接 `components/interactive-card/`，不要把 preview/ 复制过去。
 * 依赖（按顺序）：
 *   preview/lib/core.js
 *   preview/lib/refs.js
 *   preview/lib/content.js
 *   preview/lib/texts.js
 *   preview/lib/api.js
 *
 * 快速接入：
 *   <link rel="stylesheet" href=".../interactive-card.css">
 *   <div id="site-foot"></div>
 *   <script src=".../preview/lib/core.js"></script>
 *   <script src=".../preview/lib/refs.js"></script>
 *   <script src=".../preview/lib/content.js"></script>
 *   <script src=".../preview/lib/texts.js"></script>
 *   <script src=".../preview/lib/api.js"></script>
 *   <script src=".../author-info-sdk.js"></script>
 *   <script>
 *     AuthorInfo.ready({
 *       dataBase: './data/',
 *       assetBase: './components/interactive-card/assets/',
 *       skillBase: './',
 *       lang: 'zh',
 *       theme: 'dark',
 *     }).then((api) => {
 *       api.mountFooter('#site-foot');
 *       api.mountAuthorCard('#author-card');
 *       api.mountInteractivePreview('#about-btn');
 *       api.mountLegal('#site-foot');
 *     });
 *   </script>
 *
 * 也支持声明式：
 *   <div data-author-info="footer" data-lang="zh" data-theme="dark"></div>
 *
 * 对接约定（插入其他项目时只改这些）：
 *   dataBase   — JSON 目录 URL；默认文件名由 manifest.datasets 声明，缺失时回退固定列表
 *   assetBase  — 图标资源目录（png/webp）
 *   skillBase  — avatar、二维码等 data 相对路径的解析根
 *   lang/theme — 'zh'|'en' / 'dark'|'light'
 *   on(event)  — 'ready' | 'lang' | 'theme' | 'error'
 */
(function (global) {
  "use strict";

  var L = global.AuthorInfoLib;
  if (!L || !L.createApi || !L.joinUrl) {
    throw new Error("AuthorInfo: load preview/lib/*.js before author-info-sdk.js");
  }

  var FILES = ["profile.json", "links.json", "donate.json", "projects.json", "card.json", "legal.json", "site.json"];

  function fetchJson(base, name) {
    return fetch(L.joinUrl(base, name)).then(function (res) {
      if (!res.ok) throw new Error(name + " HTTP " + res.status);
      return res.json();
    });
  }

  function loadManifest(cfg) {
    if (cfg.manifest && typeof cfg.manifest === "object") return Promise.resolve(cfg.manifest);
    if (cfg.manifest === false) return Promise.resolve(null);
    return fetchJson(cfg.skillBase, "manifest.json").catch(function () {
      return null;
    });
  }

  function datasetPath(desc) {
    return typeof desc === "string" ? desc : desc && desc.path;
  }

  function loadDatasets(cfg, manifest) {
    if (cfg.data) return Promise.resolve(cfg.data);
    if (manifest && manifest.datasets) {
      var keys = Object.keys(manifest.datasets);
      return Promise.all(
        keys.map(function (key) {
          var relPath = datasetPath(manifest.datasets[key]);
          if (!relPath) return Promise.resolve(null);
          return fetchJson(cfg.skillBase, relPath).catch(function () {
            return null;
          });
        })
      ).then(function (arr) {
        var data = {};
        keys.forEach(function (key, index) {
          data[key] = arr[index] || {};
        });
        return data;
      });
    }
    return Promise.all(
      FILES.map(function (file) {
        return fetchJson(cfg.dataBase, file).catch(function () {
          return null; // 可选文件缺失不阻断
        });
      })
    ).then(function (arr) {
      return {
        profile: arr[0] || {},
        links: arr[1] || {},
        donate: arr[2] || {},
        projects: arr[3] || {},
        card: arr[4] || {},
        legal: arr[5] || {},
        site: arr[6] || {},
      };
    });
  }

  /**
   * 加载 manifest + data/*.json，解析 @ref、项目 link_ref 与 Markdown 内容，返回 API。
   * @param {object} options
   * @param {string} options.dataBase
   * @param {string} [options.assetBase]
   * @param {string} [options.skillBase]
   * @param {'zh'|'en'} [options.lang]
   * @param {'dark'|'light'} [options.theme]
   * @param {object|false} [options.manifest]  manifest 对象 / false 关闭 manifest
   * @param {object} [options.brand]  身份覆盖
   * @param {object} [options.texts]  文案覆盖
   * @param {object} [options.data]   直接喂数据则不请求
   */
  function ready(options) {
    var cfg = Object.assign(
      {
        dataBase: "./data/",
        assetBase: "./components/interactive-card/assets/",
        skillBase: "./",
        lang: "zh",
        theme: "dark",
      },
      options || {}
    );

    return loadManifest(cfg).then(function (manifest) {
      cfg.manifest = manifest;
      return loadDatasets(cfg, manifest).then(function (data) {
        if (!data.profile || !data.profile.email) {
          console.warn("AuthorInfo: profile.json missing email");
        }
        cfg.data = data;
        L.enrichProjects(data);
        return L.loadContent(data, cfg, manifest).then(function () {
          var root = L.bindRoot(data);
          data.legal = L.resolveDeep(data.legal || {}, root);
          data.cardResolved = L.resolveCard(data.card || {}, data);
          var api = L.createApi(cfg);
          emitReady(api);
          return api;
        });
      });
    });
  }

  var readyHooks = [];
  function emitReady(api) {
    readyHooks.forEach(function (fn) {
      fn(api);
    });
    readyHooks = [];
  }

  var AuthorInfo = {
    ready: ready,
    create: L.createApi,
    /** DOMContentLoaded 后自动 hydrate data-author-info */
    auto: function (options) {
      return ready(options).then(function (api) {
        api.hydrate();
        return api;
      });
    },
  };

  global.AuthorInfo = AuthorInfo;
})(typeof window !== "undefined" ? window : this);
