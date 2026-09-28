/**
 * author-info-sdk.js — 可插拔对接层
 * 目标：任意项目一行挂载作者页脚 / 资料卡 / 交互卡 / 法律弹窗。
 *
 * 快速接入：
 *   <link rel="stylesheet" href=".../interactive-card.css">
 *   <div id="site-foot"></div>
 *   <script src=".../interactive-card.js"></script>
 *   <script src=".../author-info-sdk.js"></script>
 *   <script>
 *     AuthorInfo.ready({
 *       dataBase: '/skills/author-info/data/',      // profile/links/donate/projects/card/legal.json
 *       assetBase: '/skills/author-info/components/interactive-card/assets/',
 *       skillBase: '/skills/author-info/',
 *       lang: 'zh',
 *       theme: 'dark',
 *     }).then((api) => {
 *       api.mountFooter('#site-foot');
 *       api.mountAuthorCard('#author-card');        // 可选
 *       api.mountInteractiveCard('#about-btn');     // 可选
 *       api.mountLegal('#site-foot');               // 与页脚法律入口配合
 *     });
 *   </script>
 *
 * 也支持声明式：
 *   <div data-author-info="footer" data-lang="zh" data-theme="dark"></div>
 *
 * 对接约定（插入其他项目时只改这些）：
 *   dataBase   — JSON 目录 URL，文件名固定 profile.json / links.json / donate.json / projects.json / card.json / legal.json
 *   assetBase  — 图标资源目录（png/webp）
 *   skillBase  — avatar、二维码等 data 相对路径的解析根
 *   lang/theme — 'zh'|'en' / 'dark'|'light'
 *   on(event)  — 'ready' | 'lang' | 'theme' | 'error'
 */
(function (global) {
  "use strict";

  var FILES = ["profile.json", "links.json", "donate.json", "projects.json", "card.json", "legal.json"];

  function joinUrl(base, path) {
    if (!path) return "";
    if (/^(https?:|data:|\/)/.test(path)) return path;
    return String(base || "").replace(/\/+$/, "") + "/" + String(path).replace(/^\.\//, "");
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pickI18n(value, lang) {
    if (value == null) return "";
    if (typeof value === "string") return value;
    return value[lang] || value.zh || value.en || "";
  }

  function byPriority(map) {
    return Object.keys(map || {})
      .map(function (k) {
        var v = map[k] || {};
        return Object.assign({ key: k }, v);
      })
      .sort(function (a, b) {
        return (a.priority || 99) - (b.priority || 99) || String(a.key).localeCompare(String(b.key));
      });
  }

  function enabledDonate(donate) {
    return byPriority((donate && donate.methods) || {}).filter(function (m) {
      return m.enabled !== false;
    });
  }

  function T(lang, key) {
    var map = {
      zh: {
        explore: "探索",
        legal: "法律与联系",
        privacy: "隐私政策",
        terms: "服务条款",
        tagline: "作者信息，一份 JSON 就够。",
        note: "信息以 data/*.json 为准 · 改数据文件，而不是对话记录。",
        stack: "author-info skill · JSON · templates",
        legalContact: "如需隐私相关协助，请联系",
        legalClose: "关闭",
        legalEffective: "生效日期",
        aboutCard: "作者档案",
        links: "链接",
        projects: "项目",
        donate: "支持作者",
        factsEmail: "邮箱",
        factsLocation: "所在地",
        factsCompany: "公司",
        cardSource: "档案来源 · profile / links / projects / donate",
        copied: "已复制",
      },
      en: {
        explore: "Explore",
        legal: "Legal & contact",
        privacy: "Privacy Policy",
        terms: "Terms of Service",
        tagline: "Author info, one JSON away.",
        note: "Source of truth: data/*.json · edit those files, not chat memory.",
        stack: "author-info skill · JSON · templates",
        legalContact: "For privacy-related assistance, contact",
        legalClose: "Close",
        legalEffective: "Effective",
        aboutCard: "Author dossier",
        links: "Links",
        projects: "Projects",
        donate: "Support",
        factsEmail: "Email",
        factsLocation: "Location",
        factsCompany: "Company",
        cardSource: "Sources · profile / links / projects / donate",
        copied: "Copied",
      },
    };
    return (map[lang] || map.zh)[key] || "";
  }

  function createApi(cfg) {
    var data = cfg.data;
    var opts = {
      dataBase: cfg.dataBase,
      assetBase: cfg.assetBase,
      skillBase: cfg.skillBase,
      lang: cfg.lang || "zh",
      theme: cfg.theme || "dark",
      texts: cfg.texts || {},
      brand: cfg.brand || {},
    };
    var listeners = { ready: [], lang: [], theme: [], error: [], render: [] };
    var mounts = [];
    var P = global.AuthorInfoParts || {};

    function t(key) {
      return opts.texts[key] != null ? opts.texts[key] : T(opts.lang, key);
    }

    function on(evt, fn) {
      if (listeners[evt]) listeners[evt].push(fn);
      return api;
    }

    function emit(evt, payload) {
      (listeners[evt] || []).forEach(function (fn) {
        try {
          fn(payload);
        } catch (e) {
          console.error(e);
        }
      });
    }

    function resolveAsset(path) {
      return joinUrl(opts.skillBase, path);
    }

    function brand() {
      var p = data.profile || {};
      var b = opts.brand;
      return {
        name: b.name || p.name || "",
        nameEn: b.name_en || p.name_en || "",
        bio: pickI18n(b.bio || p.bio, opts.lang),
        email: b.email || p.email || "",
        location: pickI18n(b.location || p.location, opts.lang),
        company: b.company || p.company || null,
        avatar: resolveAsset(b.avatar || p.avatar || p.avatar_fallback || ""),
        logoLetter: ((b.name || p.name || "?").trim().charAt(0) || "?").toUpperCase(),
        tagline: b.tagline || t("tagline"),
        note: b.note || t("note"),
        stack: b.stack || t("stack"),
      };
    }

    function ctx() {
      return {
        data: data,
        lang: opts.lang,
        theme: opts.theme,
        skillBase: opts.skillBase,
        assetBase: opts.assetBase,
        t: t,
        brand: brand(),
        escapeHtml: escapeHtml,
        pickI18n: pickI18n,
        byPriority: byPriority,
        enabledDonate: enabledDonate,
        resolveAsset: resolveAsset,
      };
    }

    function mountPart(target, part, name) {
      var el = typeof target === "string" ? document.querySelector(target) : target;
      if (!el) throw new Error("AuthorInfo: mount target not found: " + target);
      if (!part || !part.render) throw new Error("AuthorInfo: part missing: " + name);
      var entry = {
        el: el,
        render: function (node) {
          part.render(node, ctx());
        },
      };
      mounts.push(entry);
      entry.render(el);
      return entry;
    }

    function rerenderAll() {
      mounts.forEach(function (m) {
        m.render(m.el);
      });
      emit("render", { lang: opts.lang, theme: opts.theme });
    }

    function requirePart(name) {
      var part = P[name];
      if (!part) throw new Error("AuthorInfo: load parts/" + name + ".js first");
      return part;
    }

    var api = {
      config: function () {
        return Object.assign({}, opts, { data: data });
      },
      data: function () {
        return data;
      },
      ctx: ctx,
      parts: P,
      setLang: function (lang) {
        opts.lang = lang === "en" ? "en" : "zh";
        rerenderAll();
        emit("lang", opts.lang);
        return api;
      },
      setTheme: function (theme) {
        opts.theme = theme === "light" ? "light" : "dark";
        document.documentElement.setAttribute("data-ai-theme", opts.theme);
        rerenderAll();
        emit("theme", opts.theme);
        return api;
      },
      setBrand: function (patch) {
        opts.brand = Object.assign({}, opts.brand, patch || {});
        rerenderAll();
        return api;
      },
      setTexts: function (patch) {
        opts.texts = Object.assign({}, opts.texts, patch || {});
        rerenderAll();
        return api;
      },
      on: on,
      /** 通用挂载任意已注册 part */
      mount: function (target, partName) {
        return mountPart(target, requirePart(partName), partName);
      },
      mountFooter: function (target) {
        return mountPart(target, requirePart("landingFooter"), "landingFooter");
      },
      mountAuthorCard: function (target) {
        return mountPart(target, requirePart("authorCard"), "authorCard");
      },
      mountTextCard: function (target) {
        return mountPart(target, requirePart("textCard"), "textCard");
      },
      mountReadme: function (target) {
        return mountPart(target, requirePart("readmeAuthor"), "readmeAuthor");
      },
      mountStatus: function (target) {
        return mountPart(target, requirePart("dataStatus"), "dataStatus");
      },
      mountInteractivePreview: function (target) {
        return mountPart(target, requirePart("interactivePreview"), "interactivePreview");
      },
      mountLegal: function (target) {
        return mountPart(target, requirePart("legalModals"), "legalModals");
      },
      readmeText: function () {
        if (!P.readmeAuthor) return "";
        return P.readmeAuthor.text(ctx());
      },
      /**
       * 一次挂载多个槽位：{ status:'#x', card:'#y', footer:'#z', ... }
       * 槽位名：status | interactive | card | footer | text | readme
       */
      compose: function (map) {
        var table = {
          status: api.mountStatus,
          interactive: api.mountInteractivePreview,
          card: api.mountAuthorCard,
          footer: api.mountFooter,
          text: api.mountTextCard,
          readme: api.mountReadme,
        };
        Object.keys(map || {}).forEach(function (key) {
          if (table[key]) table[key](map[key]);
        });
        return api;
      },
      destroy: function () {
        mounts.forEach(function (m) {
          m.el.innerHTML = "";
        });
        mounts = [];
      },
      hydrate: function (root) {
        var kinds = {
          footer: "landingFooter",
          card: "authorCard",
          "author-card": "authorCard",
          text: "textCard",
          readme: "readmeAuthor",
          status: "dataStatus",
          interactive: "interactivePreview",
          legal: "legalModals",
        };
        (root || document)
          .querySelectorAll("[data-author-info]")
          .forEach(function (node) {
            var kind = node.getAttribute("data-author-info");
            if (node.getAttribute("data-lang")) api.setLang(node.getAttribute("data-lang"));
            if (node.getAttribute("data-theme")) api.setTheme(node.getAttribute("data-theme"));
            var partName = kinds[kind];
            if (partName) mountPart(node, P[partName], partName);
          });
        return api;
      },
    };

    document.documentElement.setAttribute("data-ai-theme", opts.theme);
    return api;
  }

  function fetchJson(base, name) {
    return fetch(joinUrl(base, name)).then(function (res) {
      if (!res.ok) throw new Error(name + " HTTP " + res.status);
      return res.json();
    });
  }

  /**
   * 加载 data/*.json 并返回 API。
   * @param {object} options
   * @param {string} options.dataBase
   * @param {string} [options.assetBase]
   * @param {string} [options.skillBase]
   * @param {'zh'|'en'} [options.lang]
   * @param {'dark'|'light'} [options.theme]
   * @param {object} [options.brand]  身份覆盖
   * @param {object} [options.texts]  文案覆盖
   * @param {object} [options.data]   直接喂数据则不请求
   */
  function ready(options) {
    var cfg = Object.assign(
      {
        dataBase: "skills/author-info/data/",
        assetBase: "skills/author-info/components/interactive-card/assets/",
        skillBase: "skills/author-info/",
        lang: "zh",
        theme: "dark",
      },
      options || {}
    );

    var p = cfg.data
      ? Promise.resolve(cfg.data)
      : Promise.all(
          FILES.map(function (f) {
            return fetchJson(cfg.dataBase, f).catch(function () {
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
          };
        });

    return p.then(function (data) {
      if (!data.profile || !data.profile.email) {
        console.warn("AuthorInfo: profile.json missing email");
      }
      cfg.data = data;
      var api = createApi(cfg);
      emitReady(api);
      return api;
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
    create: createApi,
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
