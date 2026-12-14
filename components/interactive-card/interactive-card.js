/**
 * Author Info interactive card (navbar "About Me" card).
 * Usage:
 *   AuthorInfoCard.mount('#about-me-btn', config, { mode: 'popover' });
 *   AuthorInfoCard.mount('#card-host', config, { mode: 'inline' });
 *
 * config shape is documented in data/card.json
 * Paths in config are resolved against options.base (default: '').
 * Icon assets live in components/interactive-card/assets/ (options.assetBase).
 */
(function (global) {
  "use strict";

  var DEFAULT_ASSET_BASE = "";
  // 悬停动画（.webp）按需预加载：加载成功前保持静态图，失败则回退，绝不出现破图
  var animatedCache = Object.create(null);
  // 每个实例一个前缀，保证同页多实例时 id 不冲突
  var instanceSeq = 0;

  /** 统一登记监听器，destroy() 时一次性解绑，避免 SPA 反复挂载泄漏 */
  function createBinder() {
    var list = [];
    return {
      on: function (target, type, fn, opts) {
        target.addEventListener(type, fn, opts);
        list.push([target, type, fn, opts]);
      },
      off: function () {
        for (var i = 0; i < list.length; i++) {
          list[i][0].removeEventListener(list[i][1], list[i][2], list[i][3]);
        }
        list.length = 0;
      },
    };
  }

  function pickI18n(value, lang) {
    if (value == null) return "";
    if (typeof value === "string") return value;
    return value[lang] || value.zh || value.en || "";
  }

  /** 读取 @ref 路径，例如 links.xiaohongshu.url */
  function getPath(root, path) {
    return String(path || "")
      .split(".")
      .reduce(function (node, key) {
        return node == null ? undefined : node[key];
      }, root);
  }

  /** 单个字符串引用：以 @ 开头才解析，避免误伤普通文案 */
  function resolveValue(value, root) {
    if (typeof value !== "string" || value.charAt(0) !== "@") return value;
    return getPath(root, value.slice(1));
  }

  function resolveDeep(value, root) {
    if (typeof value === "string") return resolveValue(value, root);
    if (Array.isArray(value)) {
      return value.map(function (item) {
        return resolveDeep(item, root);
      });
    }
    if (value && typeof value === "object") {
      var out = {};
      Object.keys(value).forEach(function (key) {
        out[key] = resolveDeep(value[key], root);
      });
      return out;
    }
    return value;
  }

  /** 把 data/*.json 归一到绑定根：去掉 links/methods/projects 外层包装 */
  function bindRoot(data) {
    data = data || {};
    return {
      profile: data.profile || {},
      links: (data.links || {}).links || {},
      projects: (data.projects || {}).projects || {},
      donate: (data.donate || {}).methods || {},
      site: data.site || {},
      legal: data.legal || {},
      card: data.card || {},
    };
  }

  /**
   * 解析 card 里的 @ref，并把 cycle 的 link_ref / donate_ref 展开成 copy。
   * 返回新对象，不修改入参。
   */
  function resolve(config, data) {
    var root = bindRoot(data);
    var out = resolveDeep(config || {}, root);
    out.cycle = (out.cycle || []).map(function (item) {
      var next = Object.assign({}, item);
      if (item.link_ref && root.links[item.link_ref]) {
        var link = root.links[item.link_ref];
        next.id = next.id || item.link_ref;
        next.copy = next.copy || link.url;
        next.display = next.display || link.display_name;
      }
      if (item.donate_ref && root.donate[item.donate_ref]) {
        var method = root.donate[item.donate_ref];
        next.id = next.id || item.donate_ref;
        next.copy = next.copy || method.url || method.qrcode;
        next.display = next.display || method.display_name;
      }
      return next;
    });
    return out;
  }

  /** v3 identity -> 现有渲染结构；同时兼容旧 owner_name/description/copy */
  function normalize(config) {
    var out = Object.assign({}, config || {});
    var identity = out.identity || {};
    out.owner_name = out.owner_name || identity.name || "";
    out.description = out.description || identity.description || "";
    out.avatar = out.avatar || identity.avatar || "";
    out.copy = Object.assign({}, out.copy || {});
    out.cycle = (out.cycle || []).map(function (item, index) {
      return {
        id: item.id || String(index),
        icon: item.icon || "book",
        label: item.label,
        display: item.display || "",
        copy: item.copy || "",
      };
    });
    return out;
  }

  function normalizeBase(base) {
    if (!base) return "";
    return String(base).replace(/\/+$/, "") + "/";
  }

  function resolvePath(base, path) {
    if (!path) return normalizeBase(base);
    if (/^(https?:|data:|\/)/.test(path)) return path;
    return normalizeBase(base) + String(path).replace(/^\.\//, "");
  }

  function el(tag, className, attrs) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "text") node.textContent = attrs[k];
        else if (k === "html") node.innerHTML = attrs[k];
        else if (attrs[k] != null) node.setAttribute(k, attrs[k]);
      });
    }
    return node;
  }

  function buildIcon(name, assetBase) {
    var img = el("img", "aic-icon-img", {
      alt: "",
      "aria-hidden": "true",
      draggable: "false",
      "data-static": assetBase + name + ".png",
      "data-animated": assetBase + name + ".webp",
      src: assetBase + name + ".png",
    });
    // 兜底：任何一张图加载失败都退回静态图；静态图也没有就隐藏，绝不露出破图
    img.addEventListener("error", function () {
      var s = img.getAttribute("data-static");
      var cur = img.getAttribute("src");
      if (s && cur !== s) {
        img.src = s;
      } else {
        img.classList.add("is-missing");
      }
    });

    // 用 <button> 承载：天生可 Tab 聚焦、Enter/Space 触发、能吃 :focus-visible
    var btn = el("button", "aic-icon", {
      type: "button",
      "data-icon": name,
      "aria-label": name,
    });
    btn.appendChild(img);
    return btn;
  }

  function copyText(text) {
    var value = String(text == null ? "" : text);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(value).catch(function () {
        return legacyCopy(value);
      });
    }
    return legacyCopy(value);
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      try {
        var ta = el("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.setAttribute("aria-hidden", "true");
        ta.style.position = "fixed";
        ta.style.top = "0";
        ta.style.left = "0";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) resolve(text);
        else reject(new Error("execCommand copy failed"));
      } catch (e) {
        reject(e);
      }
    });
  }

  function mountCard(root, config, options, binder) {
    var lang = (options.lang || (navigator.language || "zh")).toLowerCase().indexOf("zh") === 0 ? "zh" : "en";
    var base = options.base || "";
    var assetBase = normalizeBase(options.assetBase || DEFAULT_ASSET_BASE);
    var uid = "aic" + (++instanceSeq);
    var features = options.features || {};
    var showQr = features.qrcode !== false;
    var showUnderlineFx = features.underlines !== false;

    var ed = config.email_display || {};
    var local = ed.local || "";
    var domainUser = ed.domain_user || "";
    var domainSuffix = ed.domain_suffix || "";
    var scrollNames = ed.scroll_names && ed.scroll_names.length ? ed.scroll_names.slice() : [domainUser];
    var labels = config.labels || {};
    var cycle = (config.cycle || []).map(function (item, idx) {
      return {
        id: item.id || String(idx),
        icon: item.icon || "book",
        label: item.label,
        display: item.display || "",
        copy: item.copy || "",
      };
    });
    if (!cycle.length) cycle = [{ id: "none", icon: "book", label: labels.wechat, display: "", copy: "" }];

    var copyCfg = config.copy || {};
    var avatar = resolvePath(base, config.avatar);
    var qrSrc = resolvePath(base, config.wechat_qrcode);
    var desc = pickI18n(config.description, lang);
    var ownerName = config.owner_name || "";

    var card = el("div", "aic-card");
    var owner = el("span", "aic-owner-name", { text: ownerName });
    var profile = el("div", "aic-profile");
    profile.appendChild(el("img", null, { src: avatar, alt: ownerName || "avatar" }));

    var bottom = el("div", "aic-bottom");
    var content = el("div", "aic-content");
    var emailWrap = el("div", "aic-email-wrap");
    var email = el("div", "aic-email");
    var emailText = el("span", "aic-email-text", { id: uid + "-email-text" });

    var segLocal = el("span", "aic-seg aic-seg-local", { id: uid + "-seg-local", text: local });
    var segAt = el("span", "aic-seg aic-seg-at", { id: uid + "-seg-at", text: "@" });
    var segDomain = el("span", "aic-seg aic-seg-domain-user", {
      id: uid + "-seg-domain-user",
      "data-sizer": scrollNames[0] || domainUser,
    });
    var scrollWrap = el("span", "aic-scroll-wrap");
    scrollNames.forEach(function (n) {
      scrollWrap.appendChild(el("span", "aic-scroll-item", { text: n }));
    });
    segDomain.appendChild(scrollWrap);
    var segSuffix = el("span", "aic-seg aic-seg-suffix", { id: uid + "-seg-suffix", text: domainSuffix });

    var ulLocal = el("div", "aic-underline", { id: uid + "-ul-local" });
    var ulFull = el("div", "aic-underline", { id: uid + "-ul-full" });
    var ulDomain = el("div", "aic-underline", { id: uid + "-ul-domain" });
    var ulAtUser = el("div", "aic-underline", { id: uid + "-ul-at-user" });

    emailText.appendChild(segLocal);
    emailText.appendChild(segAt);
    emailText.appendChild(segDomain);
    emailText.appendChild(segSuffix);
    emailText.appendChild(ulLocal);
    emailText.appendChild(ulFull);
    emailText.appendChild(ulDomain);
    emailText.appendChild(ulAtUser);

    var labelWechat = el("span", "aic-hover-label", { id: uid + "-label-wechat", text: pickI18n(labels.wechat, lang) });
    var labelMail = el("span", "aic-hover-label", { id: uid + "-label-mail", text: pickI18n(labels.mail, lang) });
    var labelLink = el("span", "aic-hover-label", { id: uid + "-label-link", text: pickI18n(labels.link, lang) });
    var labelCycle = el("span", "aic-hover-label", {
      id: uid + "-label-cycle",
      text: pickI18n(cycle[0].label, lang),
    });
    emailText.appendChild(labelWechat);
    emailText.appendChild(labelMail);
    emailText.appendChild(labelLink);
    emailText.appendChild(labelCycle);

    // 复制结果播报给读屏器（视觉上隐藏）
    var live = el("div", "aic-sr-only", {
      "aria-live": "polite",
      "aria-atomic": "true",
      id: uid + "-live",
    });

    email.appendChild(emailText);
    emailWrap.appendChild(email);
    content.appendChild(emailWrap);
    content.appendChild(el("p", "aic-desc", { text: desc }));

    var teaserText =
      copyCfg.email || (local && domainUser ? local + "@" + domainUser + domainSuffix : ownerName || "");
    var teaser = el("div", "aic-teaser", {
      text: teaserText,
      title: teaserText,
    });

    var bottomBar = el("div", "aic-bottom-bar");
    var icons = el("div", "aic-icons");
    var iconWechat = buildIcon("wechat", assetBase);
    var iconMail = buildIcon("mail", assetBase);
    var iconLink = buildIcon("link", assetBase);
    var iconCycle = buildIcon(cycle[0].icon || "book", assetBase);
    icons.appendChild(iconWechat);
    icons.appendChild(iconMail);
    icons.appendChild(iconLink);
    icons.appendChild(iconCycle);
    bottomBar.appendChild(icons);

    bottom.appendChild(content);
    bottom.appendChild(teaser);
    bottom.appendChild(bottomBar);

    var qr = showQr && qrSrc
      ? el("img", "aic-qr", { id: uid + "-qr", src: qrSrc, alt: "WeChat QR" })
      : null;

    card.appendChild(owner);
    card.appendChild(profile);
    card.appendChild(bottom);
    if (qr) card.appendChild(qr);
    card.appendChild(live);
    var plate = el("div", "aic-plate", { "aria-hidden": "true" });
    plate.appendChild(el("span", "aic-serial", { text: "MOTION  /  01" }));
    plate.appendChild(el("span", "aic-grip"));
    card.appendChild(plate);

    // --- interaction ---
    var segs = {
      local: segLocal,
      at: segAt,
      domainUser: segDomain,
      suffix: segSuffix,
    };
    var uls = {
      local: ulLocal,
      full: ulFull,
      domain: ulDomain,
      atUser: ulAtUser,
    };
    var allLabels = [labelWechat, labelMail, labelLink, labelCycle];
    var positioned = false;

    function resetFx() {
      content.classList.remove("has-icon-label");
      [segLocal, segAt, segDomain, segSuffix].forEach(function (n) {
        n.classList.remove("is-highlight", "is-dimmed");
      });
      [ulLocal, ulFull, ulDomain, ulAtUser].forEach(function (n) {
        n.classList.remove("is-visible");
      });
      allLabels.forEach(function (n) {
        n.classList.remove("is-active");
      });
    }

    function positionUnderlines() {
      try {
        ulLocal.style.left = segLocal.offsetLeft + "px";
        ulLocal.style.width = segLocal.offsetWidth + "px";
        ulFull.style.left = "0px";
        ulFull.style.width = emailText.offsetWidth + "px";
        ulDomain.style.left = segDomain.offsetLeft + "px";
        ulDomain.style.width = segDomain.offsetWidth + segSuffix.offsetWidth + "px";
        ulAtUser.style.left = segAt.offsetLeft + "px";
        ulAtUser.style.width = segAt.offsetWidth + segDomain.offsetWidth + "px";
        positioned = emailText.offsetWidth > 0;
      } catch (e) {
        positioned = false;
      }
    }

    var copyTimers = new WeakMap();
    function announce(text) {
      if (live) live.textContent = text;
    }
    function flashLabel(label, restoreText, failed) {
      if (!label) return;
      var msg = failed
        ? pickI18n(labels.copy_failed, lang) || (lang === "en" ? "Copy failed" : "复制失败")
        : pickI18n(labels.copied, lang) || (lang === "en" ? "Copied" : "已复制");
      announce(msg);
      if (!label.classList.contains("is-active")) return;
      clearTimeout(copyTimers.get(label));
      label.textContent = msg;
      label.classList.add("is-copied", "is-active");
      if (failed) label.classList.add("is-failed");
      copyTimers.set(label, setTimeout(function () {
        label.textContent = restoreText;
        label.classList.remove("is-copied", "is-failed");
        copyTimers.delete(label);
      }, 900));
    }

    function doCopy(text, label, restoreText) {
      var value = typeof text === "function" ? text() : text;
      if (value == null || value === "") {
        flashLabel(label, restoreText, true);
        return;
      }
      copyText(value)
        .then(function () {
          flashLabel(label, restoreText, false);
        })
        .catch(function (err) {
          console.warn("AuthorInfoCard copy failed:", err);
          flashLabel(label, restoreText, true);
        });
    }

    function setIconAnimated(img, on) {
      var s = img.getAttribute("data-static");
      var a = img.getAttribute("data-animated");
      img.setAttribute("data-hover", on ? "1" : "0");

      if (!on || !a) {
        img.src = s;
        return;
      }

      var cached = animatedCache[a];
      if (!cached) {
        cached = animatedCache[a] = new Image();
        cached.src = a;
      }

      // 已加载完：成功切动画，失败保持静态
      if (cached.complete) {
        img.src = cached.naturalWidth > 0 ? a : s;
        return;
      }

      // 还在加载：先保持静态图，避免 src 指向未就绪的地址而破图
      img.src = s;
      cached.addEventListener(
        "load",
        function () {
          if (img.getAttribute("data-hover") === "1" && cached.naturalWidth > 0) img.src = a;
        },
        { once: true }
      );
      cached.addEventListener(
        "error",
        function () {
          if (img.getAttribute("data-hover") === "1") img.src = s;
        },
        { once: true }
      );
    }

    function wireIcon(btn, cfg) {
      var img = btn.querySelector("img") || btn;

      function resolveCopyText() {
        if (typeof cfg.copy === "function") return cfg.copy();
        return cfg.copy;
      }
      function resolveRestore() {
        return typeof cfg.labelText === "function" ? cfg.labelText() : cfg.labelText;
      }

      // 键盘聚焦与鼠标悬停走同一套高亮，保证无鼠标也能看懂每个图标的作用
      function activate() {
        setIconAnimated(img, true);
        resetFx();
        // A hidden modal has zero text width. Measure after opening, before drawing.
        positionUnderlines();
        (cfg.highlight || []).forEach(function (k) {
          if (segs[k]) segs[k].classList.add("is-highlight");
        });
        (cfg.dim || []).forEach(function (k) {
          if (segs[k]) segs[k].classList.add("is-dimmed");
        });
        var firstUl = (cfg.showUnderlines || [])[0];
        if (showUnderlineFx) {
          (cfg.showUnderlines || []).forEach(function (k) {
            if (uls[k]) uls[k].classList.add("is-visible");
          });
        }
        var label = cfg.label;
        if (label) {
          content.classList.add("has-icon-label");
          if (firstUl && uls[firstUl] && positioned) {
            label.style.left = uls[firstUl].offsetLeft + uls[firstUl].offsetWidth / 2 + "px";
          } else {
            label.style.left = "50%";
          }
          label.classList.add("is-active");
        }
      }

      function deactivate() {
        setIconAnimated(img, false);
        resetFx();
        if (cfg.onLeave) cfg.onLeave();
      }

      btn.addEventListener("mouseenter", activate);
      btn.addEventListener("focus", activate);
      btn.addEventListener("mouseleave", deactivate);
      btn.addEventListener("blur", deactivate);

      function handleClick(ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (cfg.onClick) {
          cfg.onClick(ev, {
            copy: resolveCopyText(),
            restore: resolveRestore(),
            doCopy: function (text, restore) {
              doCopy(text, cfg.label, restore || resolveRestore());
            },
          });
          return;
        }
        doCopy(resolveCopyText(), cfg.label, resolveRestore());
      }

      btn.addEventListener("click", handleClick);
    }

    iconWechat.setAttribute("aria-label", pickI18n(labels.wechat, lang));
    wireIcon(iconWechat, {
      label: labelWechat,
      highlight: ["local"],
      dim: ["at", "domainUser", "suffix"],
      showUnderlines: ["local"],
      copy: function () {
        return copyCfg.wechat_id || local;
      },
      labelText: function () {
        return pickI18n(labels.wechat, lang);
      },
      onClick: function (ev, helpers) {
        if (qr) qr.classList.toggle("is-visible");
        // 复制当前图标对应的微信号
        helpers.doCopy(helpers.copy, helpers.restore);
      },
      onLeave: function () {
        if (qr) qr.classList.remove("is-visible");
      },
    });

    iconMail.setAttribute("aria-label", pickI18n(labels.mail, lang));
    wireIcon(iconMail, {
      label: labelMail,
      highlight: ["local", "at", "domainUser", "suffix"],
      dim: [],
      showUnderlines: ["full"],
      copy: function () {
        return copyCfg.email || local + "@" + domainUser + domainSuffix;
      },
      labelText: function () {
        return pickI18n(labels.mail, lang);
      },
    });

    iconLink.setAttribute("aria-label", pickI18n(labels.link, lang));
    wireIcon(iconLink, {
      label: labelLink,
      highlight: ["domainUser", "suffix"],
      dim: ["local", "at"],
      showUnderlines: ["domain"],
      copy: function () {
        return copyCfg.website || domainUser + domainSuffix;
      },
      labelText: function () {
        return pickI18n(labels.link, lang);
      },
    });

    var cycleIndex = 0;

    function applyCycle(index, animate) {
      cycleIndex = ((index % cycle.length) + cycle.length) % cycle.length;
      var item = cycle[cycleIndex];
      var iconBase = assetBase + (item.icon || "book");
      var cycleImg = iconCycle.querySelector("img");
      cycleImg.setAttribute("data-static", iconBase + ".png");
      cycleImg.setAttribute("data-animated", iconBase + ".webp");
      cycleImg.src = iconBase + (animate ? ".webp" : ".png");
      iconCycle.setAttribute("aria-label", pickI18n(item.label, lang));

      var text = item.display || scrollNames[0] || "";
      var items = segDomain.querySelectorAll(".aic-scroll-item");
      if (animate) segDomain.classList.add("is-scroll-up");
      items.forEach(function (node) {
        node.textContent = text;
      });
      labelCycle.textContent = pickI18n(item.label, lang);
      setTimeout(function () {
        segDomain.classList.remove("is-scroll-up");
      }, 200);
    }

    iconCycle.setAttribute("aria-label", pickI18n(cycle[0].label, lang));
    wireIcon(iconCycle, {
      label: labelCycle,
      highlight: ["at", "domainUser"],
      dim: ["local", "suffix"],
      showUnderlines: ["atUser"],
      copy: function () {
        return cycle[cycleIndex].copy;
      },
      labelText: function () {
        return pickI18n(cycle[cycleIndex].label, lang);
      },
      onClick: function (ev, helpers) {
        // 先复制「当前」图标对应文本，再切换到下一账号
        helpers.doCopy(helpers.copy, helpers.restore);
        applyCycle(cycleIndex + 1, true);
      },
      onLeave: function () {
        segDomain.classList.remove("is-scroll-up");
      },
    });

    if (qr) {
      qr.addEventListener("click", function () {
        qr.classList.remove("is-visible");
      });
    }

    binder.on(window, "resize", function () {
      if (content.classList.contains("has-icon-label")) positionUnderlines();
    });

    return card;
  }

  /** dark=true 强制深色，false 强制浅色，undefined 跟随系统 */
  function applyTheme(root, dark) {
    root.classList.toggle("is-dark", dark === true);
    root.classList.toggle("is-light", dark === false);
  }

  function mountPopover(trigger, config, options) {
    var binder = createBinder();
    var root = el("div", "aic-root aic-root-popover");
    applyTheme(root, options.dark);
    var overlay = el("div", "aic-overlay");
    var panel = el("div", "aic-panel");
    var hoverTimer;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "false");
    panel.setAttribute(
      "aria-label",
      (options.lang === "en" ? "About " : "关于 ") + (config.owner_name || "")
    );
    var cardHost = el("div", "aic-card-host");
    panel.appendChild(cardHost);
    overlay.appendChild(panel);
    root.appendChild(overlay);
    document.body.appendChild(root);

    var card = mountCard(cardHost, config, options, binder);
    cardHost.appendChild(card);

    function isOpen() {
      return overlay.classList.contains("is-open");
    }

    function place() {
      if (!trigger) return;
      var btn = trigger.getBoundingClientRect();
      if (root.dataset.skin) {
        var space = Math.max(window.innerHeight - btn.bottom, btn.top) - 24;
        updateOrientation(root, window.innerWidth - 38, space);
        panel.style.setProperty("--sd-available", Math.max(1, space * (root.dataset.layout === "wide" ? 1.6 : 0.75)) + "px");
      }
      var pr = panel.getBoundingClientRect();
      var top = btn.bottom + 10;
      // 下方放不下就翻到上方
      if (top + pr.height > window.innerHeight - 12 && btn.top - pr.height - 10 > 12) {
        top = btn.top - pr.height - 10;
      }
      var left = btn.left + btn.width / 2 - pr.width / 2;
      var margin = 12;
      if (left + pr.width > window.innerWidth - margin) left = window.innerWidth - pr.width - margin;
      if (left < margin) left = margin;
      panel.style.top = Math.max(margin, top) + "px";
      panel.classList.toggle("aic-above", top < btn.top);
      panel.style.left = left + "px";
    }

    function open() {
      clearTimeout(hoverTimer);
      if (isOpen()) return;
      overlay.classList.add("is-open");
      syncExpanded();
      if (root.dataset.skin) place();
      requestAnimationFrame(place);
    }

    function close() {
      clearTimeout(hoverTimer);
      if (!isOpen()) return;
      overlay.classList.remove("is-open");
      syncExpanded();
      if (trigger && overlay.contains(document.activeElement)) trigger.focus();
    }

    function syncExpanded() {
      if (trigger) trigger.setAttribute("aria-expanded", isOpen() ? "true" : "false");
    }

    var triggerRoleSet = false;
    var triggerTabindexSet = false;
    var triggerLabelSet = false;

    if (trigger) {
      if (options.hover) {
        root.classList.add("aic-hover");
        function deferClose() {
          clearTimeout(hoverTimer);
          hoverTimer = setTimeout(function () {
            if (!panel.contains(document.activeElement)) close();
          }, 200);
        }
        binder.on(trigger, "mouseenter", open);
        binder.on(trigger, "mouseleave", deferClose);
        binder.on(panel, "mouseenter", function () { clearTimeout(hoverTimer); });
        binder.on(panel, "mouseleave", deferClose);
        binder.on(panel, "focusout", function () {
          if (!panel.matches(":hover") && !trigger.matches(":hover")) deferClose();
        });
        binder.on(document, "click", function (event) {
          if (!trigger.contains(event.target) && !panel.contains(event.target)) close();
        }, true);
      }
      trigger.classList.add("aic-trigger");
      if (!trigger.hasAttribute("role")) {
        trigger.setAttribute("role", "button");
        triggerRoleSet = true;
      }
      if (!trigger.hasAttribute("tabindex")) {
        trigger.setAttribute("tabindex", "0");
        triggerTabindexSet = true;
      }
      if (!trigger.hasAttribute("aria-label")) {
        trigger.setAttribute("aria-label", options.lang === "en" ? "About the author" : "关于作者");
        triggerLabelSet = true;
      }
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-expanded", "false");

      binder.on(trigger, "click", function (e) {
        e.stopPropagation();
        if (isOpen()) close();
        else open();
      });
      binder.on(trigger, "keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " " && e.key !== "Spacebar") return;
        e.preventDefault();
        if (isOpen()) close();
        else open();
      });
    }

    binder.on(overlay, "click", function (e) {
      if (e.target === overlay) close();
    });
    binder.on(panel, "click", function (e) {
      e.stopPropagation();
    });
    binder.on(document, "keydown", function (e) {
      if (e.key === "Escape") close();
    });
    binder.on(window, "resize", function () {
      if (isOpen()) place();
    });

    return {
      mode: "popover",
      refreshLayout: function () { if (isOpen()) place(); },
      root: root,
      card: card,
      open: open,
      close: close,
      toggle: function () {
        if (isOpen()) close();
        else open();
      },
      isOpen: isOpen,
      setTheme: function (dark) {
        applyTheme(root, dark);
      },
      destroy: function () {
        close();
        binder.off();
        if (trigger) {
          trigger.classList.remove("aic-trigger");
          trigger.removeAttribute("aria-haspopup");
          trigger.removeAttribute("aria-expanded");
          if (triggerRoleSet) trigger.removeAttribute("role");
          if (triggerTabindexSet) trigger.removeAttribute("tabindex");
          if (triggerLabelSet) trigger.removeAttribute("aria-label");
        }
        if (root.parentNode) root.parentNode.removeChild(root);
      },
    };
  }

  function mountInline(host, config, options) {
    var binder = createBinder();
    var root = el("div", "aic-root aic-root-inline aic-inline");
    applyTheme(root, options.dark);
    var card = mountCard(root, config, options, binder);
    root.appendChild(card);
    host.appendChild(root);

    return {
      mode: "inline",
      root: root,
      card: card,
      open: function () {},
      close: function () {},
      toggle: function () {},
      isOpen: function () {
        return true;
      },
      setTheme: function (dark) {
        applyTheme(root, dark);
      },
      destroy: function () {
        binder.off();
        if (root.parentNode) root.parentNode.removeChild(root);
      },
    };
  }

  function updateOrientation(root, width, height) {
    var choice = root.dataset.preference;
    var wide = choice === "wide" || (choice === "auto" &&
      (width >= 480 || (width >= 320 && height < 340)));
    var next = wide ? "wide" : "tall";
    if (root.dataset.layout !== next) root.dataset.layout = next;
  }

  function responsiveCard(api, host, options) {
    var root = api.root;
    var destroy = api.destroy;
    var observer;
    function refresh() {
      if (!root.dataset.skin) return;
      if (api.mode === "popover") {
        updateOrientation(root, window.innerWidth - 38, window.innerHeight - 40);
        return api.refreshLayout();
      }
      var width = options.centered ? window.innerWidth - 40 : host.clientWidth;
      updateOrientation(root, width, window.innerHeight - 40);
    }
    api.setLayout = function (skin, layout) {
      if (["sd", "acid"].indexOf(skin) < 0) {
        delete root.dataset.skin;
        delete root.dataset.layout;
        delete root.dataset.preference;
        if (api.refreshLayout) api.refreshLayout();
        return;
      }
      root.dataset.skin = skin;
      root.dataset.preference = layout || "auto";
      refresh();
    };
    if (api.mode === "inline") {
      window.addEventListener("resize", refresh);
      if (!options.centered && typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(refresh);
        observer.observe(host);
      }
    }
    api.destroy = function () {
      if (observer) observer.disconnect();
      window.removeEventListener("resize", refresh);
      destroy();
    };
    api.setLayout(options.skin, options.layout);
    return api;
  }

  var AuthorInfoCard = {
    version: "3.2.0",
    /** 解析 card 配置里的 @ref / link_ref / donate_ref；需要 data: { profile, links, donate, site, ... } */
    resolve: resolve,
    /** 把 v3 identity 配置归一化为现有渲染结构 */
    normalize: normalize,
    /** 绑定根：{ profile, links, projects, donate, site, legal, card } */
    bindRoot: bindRoot,
    /**
     * 挂载一张作者卡。
     *
     * @param {string|Element} target  popover 模式传触发元素，inline 模式传容器
     * @param {object} config          见 data/card.json（旧版或 v3）
     * @param {object} [options]
     * @param {'popover'|'inline'} [options.mode='popover']
     * @param {string}  [options.base='']        avatar / qrcode 路径基准
     * @param {string}  [options.assetBase='']   图标资源基准（…/assets/）
     * @param {'zh'|'en'} [options.lang]         文案语言，缺省跟浏览器
     * @param {boolean} [options.dark]           初始深色
     * @param {object}  [options.features]       开关：{ qrcode?:boolean, underlines?:boolean }
     * @param {object}  [options.data]           数据根；传入后自动解析 config 的 @ref
     *
     * @returns {{mode:string, root:HTMLElement, card:HTMLElement,
     *   open:Function, close:Function, toggle:Function, isOpen:Function,
     *   setTheme:Function, destroy:Function}}
     */
    mount: function (target, config, options) {
      options = options || {};
      var mode = options.mode || "popover";
      var node = typeof target === "string" ? document.querySelector(target) : target;
      if (!node) throw new Error("AuthorInfoCard.mount: target not found");
      var bound = options.data ? resolve(config || {}, options.data) : config || {};
      var normalized = normalize(bound);
      var instance = mode === "inline" ? mountInline(node, normalized, options) : mountPopover(node, normalized, options);
      return responsiveCard(instance, node, options);
    },
  };

  if (typeof module === "object" && module && typeof module.exports === "object") {
    module.exports = AuthorInfoCard;
  }
  global.AuthorInfoCard = AuthorInfoCard;
})(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : this);
