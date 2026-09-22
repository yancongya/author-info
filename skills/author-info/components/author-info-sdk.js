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
      // 覆盖文案 / 槽位（插入其他项目时可替换品牌信息）
      texts: cfg.texts || {},
      brand: cfg.brand || {},
    };
    var listeners = { ready: [], lang: [], theme: [], error: [], render: [] };
    var mounts = []; // { el, render }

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

    function footTokens() {
      return opts.theme === "light"
        ? {
            bg: "#f4f3f0",
            rule: "#d8a35c",
            line: "#dcdad4",
            ink: "#191919",
            muted: "#5d5d5d",
            faint: "#8a8a8a",
            warm: "#b4580a",
            modalBg: "#ffffff",
            modalInk: "#3d3d3d",
            headBg: "#f2f1ed",
          }
        : {
            bg: "#111111",
            rule: "#76501f",
            line: "#2c2c2c",
            ink: "#f0f0f0",
            muted: "#a3a3a3",
            faint: "#7a7a7a",
            warm: "#f39a35",
            modalBg: "#1e1e1e",
            modalInk: "#d6d6d6",
            headBg: "rgba(40,40,40,.55)",
          };
    }

    function legalHtml() {
      var legal = data.legal || {};
      var b = brand();
      var product = legal.product_name || b.name;
      var email = legal.contact_email || b.email;
      var date = legal.effective_date || "";

      function block(doc) {
        return (doc.sections || [])
          .map(function (s) {
            var h = pickI18n(s.heading, opts.lang);
            var body = pickI18n(s.body, opts.lang)
              .replace(/\{\{product_name\}\}/g, escapeHtml(product))
              .replace(/\{\{contact_email\}\}/g, escapeHtml(email));
            return "<h4>" + escapeHtml(h) + "</h4><p>" + body + "</p>";
          })
          .join("");
      }

      var tok = footTokens();
      return (
        '<div class="ai-legal">' +
        '<dialog class="legal-modal" id="legal-privacy">' +
        '<header class="legal-modal__head"><b>' +
        escapeHtml(pickI18n((legal.privacy || {}).title, opts.lang) || t("privacy")) +
        '</b><button type="button" class="legal-modal__close" aria-label="' +
        escapeHtml(t("legalClose")) +
        '">✕</button></header>' +
        '<div class="legal__body">' +
        block(legal.privacy || {}) +
        "<p>" +
        t("legalContact") +
        ' <a href="mailto:' +
        escapeHtml(email) +
        '">' +
        escapeHtml(email) +
        "</a>.</p>" +
        '<p class="legal__date">' +
        escapeHtml(t("legalEffective")) +
        "：" +
        escapeHtml(date) +
        "</p></div></dialog>" +
        '<dialog class="legal-modal" id="legal-terms">' +
        '<header class="legal-modal__head"><b>' +
        escapeHtml(pickI18n((legal.terms || {}).title, opts.lang) || t("terms")) +
        '</b><button type="button" class="legal-modal__close" aria-label="' +
        escapeHtml(t("legalClose")) +
        '">✕</button></header>' +
        '<div class="legal__body">' +
        block(legal.terms || {}) +
        '<p class="legal__date">' +
        escapeHtml(t("legalEffective")) +
        "：" +
        escapeHtml(date) +
        "</p></div></dialog></div>" +
        "<style>.legal-modal{border:1px solid " +
        tok.line +
        ";border-radius:4px;background:" +
        tok.modalBg +
        ";color:" +
        tok.modalInk +
        ";width:min(92vw,620px);padding:0}" +
        ".legal-modal::backdrop{background:rgba(0,0,0,.45);backdrop-filter:blur(3px)}" +
        ".legal-modal__head{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid " +
        tok.line +
        ";background:" +
        tok.headBg +
        "}" +
        ".legal-modal__head b{color:" +
        tok.ink +
        ";font-size:15px}" +
        ".legal-modal__close{border:1px solid " +
        tok.line +
        ";border-radius:2px;background:transparent;color:" +
        tok.muted +
        ";width:26px;height:26px;cursor:pointer}" +
        ".legal__body{padding:4px 18px 20px;max-height:62vh;overflow-y:auto}" +
        ".legal__body h4{margin:15px 0 6px;color:" +
        tok.ink +
        ";font-size:13px}" +
        ".legal__body p{margin:0 0 8px;color:" +
        tok.muted +
        ";font-size:12.5px;line-height:1.78}" +
        ".legal__body a{color:" +
        tok.warm +
        "}" +
        ".legal__date{margin:0;padding-top:10px;color:" +
        tok.faint +
        ";font-family:ui-monospace,Menlo,monospace;font-size:10px}</style>"
      );
    }

    function wireLegal(root) {
      root.querySelectorAll("[data-legal-open]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-legal-open");
          var dlg = document.getElementById(id);
          if (dlg && dlg.showModal) dlg.showModal();
        });
      });
      root.querySelectorAll("dialog.legal-modal").forEach(function (dlg) {
        var close = dlg.querySelector(".legal-modal__close");
        if (close) close.addEventListener("click", function () {
          dlg.close();
        });
      });
    }

    function renderFooter(el) {
      var b = brand();
      var tok = footTokens();
      var year = String(new Date().getFullYear());
      var links = byPriority((data.links || {}).links || {});
      var projects = byPriority((data.projects || {}).projects || {});
      var donate = enabledDonate(data.donate);

      var explore = links
        .concat(projects)
        .map(function (item) {
          var label = item.display_name || item.name || item.key;
          return (
            '<li><a href="' +
            escapeHtml(item.url) +
            '" target="_blank" rel="noreferrer">' +
            escapeHtml(label) +
            "</a></li>"
          );
        })
        .join("");

      var legal = [
        '<li><button type="button" data-legal-open="legal-privacy">' +
          escapeHtml(t("privacy")) +
          "</button></li>",
        '<li><button type="button" data-legal-open="legal-terms">' +
          escapeHtml(t("terms")) +
          "</button></li>",
        '<li><a href="mailto:' + escapeHtml(b.email) + '">' + escapeHtml(b.email) + "</a></li>",
      ];
      donate
        .filter(function (m) {
          return m.url && !m.qrcode;
        })
        .forEach(function (m) {
          legal.push(
            '<li><a href="' +
              escapeHtml(m.url) +
              '" target="_blank" rel="noreferrer">' +
              escapeHtml(m.display_name) +
              "</a></li>"
          );
        });

      el.innerHTML =
        '<footer class="site-foot ai-foot" id="contact">' +
        '<div class="site-foot__inner"><div class="site-foot__top">' +
        '<div class="sf-brand"><a class="sf-brand__logo" href="#contact" aria-label="' +
        escapeHtml(b.name) +
        '"><svg class="sf-brand__mark" viewBox="0 0 40 40" aria-hidden="true">' +
        '<rect width="40" height="40" rx="10" fill="' +
        (opts.theme === "light" ? "#C5630B" : "#E87D0D") +
        '"></rect>' +
        '<text x="20" y="26" text-anchor="middle" font-size="16" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">' +
        escapeHtml(b.logoLetter) +
        "</text></svg>" +
        '<span class="sf-brand__name">' +
        escapeHtml(b.name) +
        "</span></a>" +
        '<p class="sf-brand__desc">' +
        escapeHtml(b.bio) +
        "<br>" +
        escapeHtml(b.tagline) +
        "</p>" +
        '<p class="sf-brand__note">' +
        escapeHtml(b.note) +
        "</p></div>" +
        '<nav class="sf-col"><h2 class="sf-col__title">' +
        escapeHtml(t("explore")) +
        '</h2><ul class="sf-col__list">' +
        explore +
        "</ul></nav>" +
        '<nav class="sf-col"><h2 class="sf-col__title">' +
        escapeHtml(t("legal")) +
        '</h2><ul class="sf-col__list">' +
        legal.join("") +
        "</ul></nav></div>" +
        '<div class="site-foot__bottom"><span class="sf-copy">© ' +
        escapeHtml(year) +
        " " +
        escapeHtml(b.name) +
        '. All rights reserved.</span><span class="sf-stack">Built with ' +
        escapeHtml(b.stack) +
        "</span></div></div></footer>" +
        legalHtml() +
        "<style>.ai-foot{--f-bg:" +
        tok.bg +
        ";--f-rule:" +
        tok.rule +
        ";--f-line:" +
        tok.line +
        ";--f-ink:" +
        tok.ink +
        ";--f-muted:" +
        tok.muted +
        ";--f-faint:" +
        tok.faint +
        ";--f-warm:" +
        tok.warm +
        ";--f-mono:ui-monospace,Menlo,monospace;border-top:2px solid var(--f-rule);background:var(--f-bg);color:var(--f-faint);font-family:system-ui,-apple-system,'Segoe UI','PingFang SC',sans-serif;font-size:13px;line-height:1.65}" +
        ".ai-foot .site-foot__inner{width:min(1160px,calc(100% - 48px));margin:0 auto}" +
        ".ai-foot .site-foot__top{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,.9fr) minmax(0,1fr);gap:48px 40px;padding:48px 0 40px;align-items:start}" +
        ".ai-foot .sf-brand__logo{display:inline-flex;align-items:center;gap:10px;margin-bottom:16px;text-decoration:none;color:inherit}" +
        ".ai-foot .sf-brand__mark{width:28px;height:28px;display:block}" +
        ".ai-foot .sf-brand__name{color:var(--f-ink);font-size:15px;font-weight:700}" +
        ".ai-foot .sf-brand__desc{margin:0 0 14px;max-width:34ch;color:var(--f-muted);font-size:13.5px;line-height:1.75}" +
        ".ai-foot .sf-brand__note{margin:0;max-width:38ch;color:var(--f-faint);font-family:var(--f-mono);font-size:11px}" +
        ".ai-foot .sf-col__title{margin:2px 0 16px;color:var(--f-ink);font-family:var(--f-mono);font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase}" +
        ".ai-foot .sf-col__list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:11px}" +
        ".ai-foot .sf-col a,.ai-foot .sf-col button{border:0;background:none;padding:0;color:var(--f-muted);font:inherit;font-size:13.5px;text-align:left;text-decoration:none;cursor:pointer;transition:color .15s ease}" +
        ".ai-foot .sf-col a:hover,.ai-foot .sf-col button:hover{color:var(--f-warm)}" +
        ".ai-foot .site-foot__bottom{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 24px;padding:18px 0 28px;border-top:1px solid var(--f-line)}" +
        ".ai-foot .sf-copy,.ai-foot .sf-stack{color:var(--f-faint);font-family:var(--f-mono);font-size:11px}" +
        "@media(max-width:860px){.ai-foot .site-foot__top{grid-template-columns:1fr;gap:32px}.ai-foot .site-foot__bottom{flex-direction:column;align-items:flex-start}}</style>";

      wireLegal(el);
    }

    function renderAuthorCard(el) {
      var b = brand();
      var links = byPriority((data.links || {}).links || {});
      var projects = byPriority((data.projects || {}).projects || {});
      var donate = enabledDonate(data.donate);

      var linkRows = links
        .map(function (l) {
          return (
            '<li class="ac-fact__link"><span class="ac-fact__label">' +
            escapeHtml(l.display_name || l.key) +
            '</span><a href="' +
            escapeHtml(l.url) +
            '" target="_blank" rel="noreferrer">' +
            escapeHtml(l.url) +
            "</a></li>"
          );
        })
        .join("");

      var projectHtml = projects
        .map(function (p) {
          var desc = pickI18n(p.description, opts.lang);
          return (
            '<li class="ac-project"><a class="ac-project__name" href="' +
            escapeHtml(p.url) +
            '" target="_blank" rel="noreferrer">' +
            escapeHtml(p.name) +
            "</a>" +
            (desc ? '<p class="ac-project__desc">' + escapeHtml(desc) + "</p>" : "") +
            "</li>"
          );
        })
        .join("");

      var donateHtml = donate
        .map(function (m) {
          if (m.qrcode) {
            return (
              '<figure class="ac-qr"><img src="' +
              escapeHtml(resolveAsset(m.qrcode)) +
              '" alt="' +
              escapeHtml(m.display_name) +
              '" width="112" height="112"><figcaption>' +
              escapeHtml(m.display_name) +
              "</figcaption></figure>"
            );
          }
          return (
            '<a class="ac-donate-link" href="' +
            escapeHtml(m.url || "#") +
            '" target="_blank" rel="noreferrer">' +
            escapeHtml(m.display_name) +
            "</a>"
          );
        })
        .join("");

      el.innerHTML =
        '<article class="author-card ac-root">' +
        '<header class="ac-hero"><img class="ac-hero__avatar" src="' +
        escapeHtml(b.avatar) +
        '" width="96" height="96" alt="' +
        escapeHtml(b.name) +
        '"><div class="ac-hero__text"><p class="ac-eyebrow">' +
        escapeHtml(t("aboutCard")) +
        '</p><h3 class="ac-hero__name">' +
        escapeHtml(b.name) +
        '</h3><p class="ac-hero__bio">' +
        escapeHtml(b.bio) +
        "</p></div></header>" +
        '<dl class="ac-facts">' +
        '<div class="ac-facts__row"><dt>' +
        escapeHtml(t("factsEmail")) +
        "</dt><dd><a href=\"mailto:" +
        escapeHtml(b.email) +
        '">' +
        escapeHtml(b.email) +
        "</a></dd></div>" +
        '<div class="ac-facts__row"><dt>' +
        escapeHtml(t("factsLocation")) +
        "</dt><dd>" +
        escapeHtml(b.location || "—") +
        "</dd></div>" +
        (b.company
          ? '<div class="ac-facts__row"><dt>' +
            escapeHtml(t("factsCompany")) +
            "</dt><dd>" +
            escapeHtml(b.company) +
            "</dd></div>"
          : "") +
        "</dl>" +
        '<section class="ac-section"><h4 class="ac-section__title">' +
        escapeHtml(t("links")) +
        '</h4><ul class="ac-links">' +
        linkRows +
        "</ul></section>" +
        '<section class="ac-section"><h4 class="ac-section__title">' +
        escapeHtml(t("projects")) +
        '</h4><ol class="ac-projects">' +
        projectHtml +
        "</ol></section>" +
        '<section class="ac-section"><h4 class="ac-section__title">' +
        escapeHtml(t("donate")) +
        '</h4><div class="ac-donate">' +
        donateHtml +
        "</div></section>" +
        '<footer class="ac-foot">' +
        escapeHtml(t("cardSource")) +
        "</footer></article>";
    }

    function mount(target, renderFn) {
      var el = typeof target === "string" ? document.querySelector(target) : target;
      if (!el) throw new Error("AuthorInfo: mount target not found: " + target);
      var entry = { el: el, render: renderFn };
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

    var api = {
      /** 当前配置快照 */
      config: function () {
        return Object.assign({}, opts, { data: data });
      },
      data: function () {
        return data;
      },
      /** 语言 / 主题 */
      setLang: function (lang) {
        opts.lang = lang === "en" ? "en" : "zh";
        rerenderAll();
        emit("lang", opts.lang);
        return api;
      },
      setTheme: function (theme) {
        opts.theme = theme === "light" ? "light" : "dark";
        rerenderAll();
        emit("theme", opts.theme);
        return api;
      },
      /** 覆盖品牌槽位（插入其他项目时替换显示身份） */
      setBrand: function (patch) {
        opts.brand = Object.assign({}, opts.brand, patch || {});
        rerenderAll();
        return api;
      },
      /** 覆盖文案 */
      setTexts: function (patch) {
        opts.texts = Object.assign({}, opts.texts, patch || {});
        rerenderAll();
        return api;
      },
      on: on,
      /** 挂载点 */
      mountFooter: function (target) {
        return mount(target, renderFooter);
      },
      mountAuthorCard: function (target) {
        return mount(target, renderAuthorCard);
      },
      mountLegal: function (target) {
        return mount(target, function (el) {
          el.insertAdjacentHTML("beforeend", legalHtml());
          wireLegal(el);
        });
      },
      mountInteractiveCard: function (target, mode) {
        if (!global.AuthorInfoCard || !global.AuthorInfoCard.mount) {
          throw new Error("AuthorInfo: load interactive-card.js first");
        }
        var el = typeof target === "string" ? document.querySelector(target) : target;
        if (!el) throw new Error("AuthorInfo: interactive target not found");
        var inst = global.AuthorInfoCard.mount(el, data.card || {}, {
          mode: mode || "popover",
          base: opts.skillBase,
          assetBase: opts.assetBase,
          lang: opts.lang,
          dark: opts.theme === "dark",
        });
        return inst;
      },
      destroy: function () {
        mounts.forEach(function (m) {
          m.el.innerHTML = "";
        });
        mounts = [];
      },
    };

    // 声明式：扫 data-author-info
    api.hydrate = function (root) {
      (root || document)
        .querySelectorAll("[data-author-info]")
        .forEach(function (node) {
          var kind = node.getAttribute("data-author-info");
          if (node.getAttribute("data-lang")) api.setLang(node.getAttribute("data-lang"));
          if (node.getAttribute("data-theme")) api.setTheme(node.getAttribute("data-theme"));
          if (kind === "footer") api.mountFooter(node);
          else if (kind === "card" || kind === "author-card") api.mountAuthorCard(node);
          else if (kind === "legal") api.mountLegal(node);
        });
      return api;
    };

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
