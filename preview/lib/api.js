/**
 * AuthorInfo API：挂载 / 语言 / 主题 / 品牌覆盖 / 事件。
 * 只负责编排，渲染逻辑在 preview/parts/*.js。
 */
(function (global) {
  "use strict";
  var L = (global.AuthorInfoLib = global.AuthorInfoLib || {});

  L.createApi = function createApi(cfg) {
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
      return opts.texts[key] != null ? opts.texts[key] : L.T(opts.lang, key);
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
      return L.joinUrl(opts.skillBase, path);
    }

    function brand() {
      var p = data.profile || {};
      var site = data.site || {};
      var b = opts.brand;
      return {
        name: b.name || p.name || "",
        nameEn: b.name_en || p.name_en || "",
        bio: L.pickI18n(b.bio || p.bio, opts.lang),
        email: b.email || p.email || "",
        location: L.pickI18n(b.location || p.location, opts.lang),
        company: b.company || p.company || null,
        avatar: resolveAsset(b.avatar || p.avatar || p.avatar_fallback || ""),
        logoLetter: ((b.name || p.name || "?").trim().charAt(0) || "?").toUpperCase(),
        tagline: b.tagline || L.pickI18n(site.tagline, opts.lang) || t("tagline"),
        note: b.note || t("note"),
        stack: b.stack || site.stack || t("stack"),
      };
    }

    function ctx() {
      return {
        data: data,
        manifest: cfg.manifest || null,
        lang: opts.lang,
        theme: opts.theme,
        skillBase: opts.skillBase,
        assetBase: opts.assetBase,
        t: t,
        brand: brand(),
        escapeHtml: L.escapeHtml,
        pickI18n: L.pickI18n,
        editAttr: L.editAttr,
        imageAttr: L.imageAttr,
        i18nPath: function (value, base) {
          return L.i18nPath(value, base, opts.lang);
        },
        projectNamePath: function (item) {
          return L.projectNamePath(item, data);
        },
        byPriority: L.byPriority,
        enabledDonate: L.enabledDonate,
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
        return Object.assign({}, opts, { data: data, manifest: cfg.manifest || null });
      },
      data: function () {
        return data;
      },
      manifest: function () {
        return cfg.manifest || null;
      },
      resolve: function (value) {
        return L.resolveDeep(value, L.bindRoot(data));
      },
      cardConfig: function () {
        return data.cardResolved || data.card || {};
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
      setData: function (next) {
        data = next || {};
        rerenderAll();
        return api;
      },
      on: on,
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
  };
})(typeof window !== "undefined" ? window : this);
