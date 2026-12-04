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
  var ICONS = ["wechat", "mail", "link", "book", "bilibili", "aifadian"];

  function pickI18n(value, lang) {
    if (value == null) return "";
    if (typeof value === "string") return value;
    return value[lang] || value.zh || value.en || "";
  }

  function normalizeBase(base) {
    if (!base) return "";
    return String(base).replace(/\/+$/, "") + "/";
  }

  function resolve(base, path) {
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
    var img = el("img", "aic-icon", {
      alt: name,
      draggable: "false",
      "data-static": assetBase + name + ".png",
      "data-animated": assetBase + name + ".webp",
      src: assetBase + name + ".png",
    });
    img.style.cursor = "pointer";
    img.style.userSelect = "none";
    return img;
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

  function mountCard(root, config, options) {
    var lang = (options.lang || (navigator.language || "zh")).toLowerCase().indexOf("zh") === 0 ? "zh" : "en";
    var base = options.base || "";
    var assetBase = normalizeBase(options.assetBase || DEFAULT_ASSET_BASE);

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
    var avatar = resolve(base, config.avatar);
    var qrSrc = resolve(base, config.wechat_qrcode);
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
    var emailText = el("span", "aic-email-text", { id: "aic-email-text" });

    var segLocal = el("span", "aic-seg aic-seg-local", { id: "aic-seg-local", text: local });
    var segAt = el("span", "aic-seg aic-seg-at", { id: "aic-seg-at", text: "@" });
    var segDomain = el("span", "aic-seg aic-seg-domain-user", {
      id: "aic-seg-domain-user",
      "data-sizer": scrollNames[0] || domainUser,
    });
    var scrollWrap = el("span", "aic-scroll-wrap");
    scrollNames.forEach(function (n) {
      scrollWrap.appendChild(el("span", "aic-scroll-item", { text: n }));
    });
    segDomain.appendChild(scrollWrap);
    var segSuffix = el("span", "aic-seg aic-seg-suffix", { id: "aic-seg-suffix", text: domainSuffix });

    var ulLocal = el("div", "aic-underline", { id: "aic-ul-local" });
    var ulFull = el("div", "aic-underline", { id: "aic-ul-full" });
    var ulDomain = el("div", "aic-underline", { id: "aic-ul-domain" });
    var ulAtUser = el("div", "aic-underline", { id: "aic-ul-at-user" });

    emailText.appendChild(segLocal);
    emailText.appendChild(segAt);
    emailText.appendChild(segDomain);
    emailText.appendChild(segSuffix);
    emailText.appendChild(ulLocal);
    emailText.appendChild(ulFull);
    emailText.appendChild(ulDomain);
    emailText.appendChild(ulAtUser);

    var labelWechat = el("span", "aic-hover-label", { id: "aic-label-wechat", text: pickI18n(labels.wechat, lang) });
    var labelMail = el("span", "aic-hover-label", { id: "aic-label-mail", text: pickI18n(labels.mail, lang) });
    var labelLink = el("span", "aic-hover-label", { id: "aic-label-link", text: pickI18n(labels.link, lang) });
    var labelCycle = el("span", "aic-hover-label", {
      id: "aic-label-cycle",
      text: pickI18n(cycle[0].label, lang),
    });
    emailText.appendChild(labelWechat);
    emailText.appendChild(labelMail);
    emailText.appendChild(labelLink);
    emailText.appendChild(labelCycle);

    email.appendChild(emailText);
    emailWrap.appendChild(email);
    content.appendChild(emailWrap);
    content.appendChild(el("p", "aic-desc", { text: desc }));

    var teaserText =
      copyCfg.email || (local && domainUser ? local + "@" + domainUser + domainSuffix : name || ownerName || "");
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

    var qr = el("img", "aic-qr", { id: "aic-qr", src: qrSrc, alt: "WeChat QR" });

    card.appendChild(owner);
    card.appendChild(profile);
    card.appendChild(bottom);
    card.appendChild(qr);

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
        positioned = true;
      } catch (e) {
        positioned = false;
      }
    }

    function ensurePosition() {
      requestAnimationFrame(function () {
        if (!positioned) {
          positionUnderlines();
          setTimeout(positionUnderlines, 50);
        }
      });
    }

    var copyTimer = null;
    function flashLabel(label, restoreText, failed) {
      if (!label) return;
      if (copyTimer) clearTimeout(copyTimer);
      label.textContent = failed
        ? "复制失败"
        : pickI18n(labels.copied, lang) || "已复制";
      label.classList.add("is-copied", "is-active");
      if (failed) label.style.color = "#e18c7b";
      copyTimer = setTimeout(function () {
        label.textContent = restoreText;
        label.classList.remove("is-copied");
        label.style.color = "";
        copyTimer = null;
      }, 900);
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
      img.src = on && a ? a : s;
    }

    function wireIcon(img, cfg) {
      function resolveCopyText() {
        if (typeof cfg.copy === "function") return cfg.copy();
        return cfg.copy;
      }
      function resolveRestore() {
        return typeof cfg.labelText === "function" ? cfg.labelText() : cfg.labelText;
      }

      img.addEventListener("mouseenter", function () {
        setIconAnimated(img, true);
        ensurePosition();
        resetFx();
        (cfg.highlight || []).forEach(function (k) {
          if (segs[k]) segs[k].classList.add("is-highlight");
        });
        (cfg.dim || []).forEach(function (k) {
          if (segs[k]) segs[k].classList.add("is-dimmed");
        });
        var firstUl = (cfg.showUnderlines || [])[0];
        (cfg.showUnderlines || []).forEach(function (k) {
          if (uls[k]) uls[k].classList.add("is-visible");
        });
        var label = cfg.label;
        if (label) {
          if (firstUl && uls[firstUl] && positioned) {
            label.style.left = uls[firstUl].offsetLeft + uls[firstUl].offsetWidth / 2 + "px";
          } else {
            label.style.left = "50%";
          }
          label.classList.add("is-active");
        }
      });
      img.addEventListener("mouseleave", function () {
        setIconAnimated(img, false);
        resetFx();
        if (cfg.onLeave) cfg.onLeave();
      });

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

      img.addEventListener("click", handleClick);
    }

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
        if (qrSrc) qr.classList.toggle("is-visible");
        // 复制当前图标对应的微信号
        helpers.doCopy(helpers.copy, helpers.restore);
      },
      onLeave: function () {
        qr.classList.remove("is-visible");
      },
    });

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
      iconCycle.setAttribute("data-static", iconBase + ".png");
      iconCycle.setAttribute("data-animated", iconBase + ".webp");
      iconCycle.src = iconBase + (animate ? ".webp" : ".png");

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

    qr.addEventListener("click", function () {
      qr.classList.remove("is-visible");
    });

    setTimeout(function () {
      ensurePosition();
    }, 300);
    window.addEventListener("resize", function () {
      positioned = false;
      ensurePosition();
    });

    return card;
  }

  function mountPopover(trigger, config, options) {
    var root = el("div", "aic-root aic-root-popover");
    if (options.dark) root.classList.add("is-dark");
    var overlay = el("div", "aic-overlay");
    var panel = el("div", "aic-panel");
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

    var card = mountCard(cardHost, config, options);
    cardHost.appendChild(card);

    function place() {
      if (!trigger) return;
      var btn = trigger.getBoundingClientRect();
      var pr = panel.getBoundingClientRect();
      var top = btn.bottom + 10;
      var left = btn.left + btn.width / 2 - pr.width / 2;
      var margin = 20;
      if (left + pr.width > window.innerWidth - margin) left = window.innerWidth - pr.width - margin;
      if (left < margin) left = margin;
      panel.style.top = top + "px";
      panel.style.left = left + "px";
    }

    function open() {
      overlay.classList.add("is-open");
      syncExpanded();
      requestAnimationFrame(place);
    }

    function close() {
      if (!overlay.classList.contains("is-open")) return;
      overlay.classList.remove("is-open");
      syncExpanded();
      if (trigger && overlay.contains(document.activeElement)) trigger.focus();
    }

    function syncExpanded() {
      if (trigger) {
        trigger.setAttribute(
          "aria-expanded",
          overlay.classList.contains("is-open") ? "true" : "false"
        );
      }
    }

    if (trigger) {
      trigger.classList.add("aic-trigger");
      if (!trigger.hasAttribute("role")) trigger.setAttribute("role", "button");
      if (!trigger.hasAttribute("tabindex")) trigger.setAttribute("tabindex", "0");
      if (!trigger.hasAttribute("aria-label")) {
        trigger.setAttribute("aria-label", options.lang === "en" ? "About the author" : "关于作者");
      }
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-expanded", "false");
      trigger.addEventListener("click", function (e) {
        e.stopPropagation();
        if (overlay.classList.contains("is-open")) close();
        else open();
      });
      trigger.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " " && e.key !== "Spacebar") return;
        e.preventDefault();
        if (overlay.classList.contains("is-open")) close();
        else open();
      });
    }

    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close();
    });
    panel.addEventListener("click", function (e) {
      e.stopPropagation();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });
    window.addEventListener("resize", function () {
      if (overlay.classList.contains("is-open")) place();
    });

    return { root: root, open: open, close: close, card: card };
  }

  function mountInline(host, config, options) {
    var root = el("div", "aic-root aic-root-inline aic-inline");
    if (options.dark) root.classList.add("is-dark");
    var card = mountCard(root, config, options);
    root.appendChild(card);
    host.appendChild(root);
    return { root: root, card: card };
  }

  var AuthorInfoCard = {
    /**
     * @param {string|Element} target  trigger (popover) or container (inline)
     * @param {object} config          see data/card.json
     * @param {object} [options]
     * @param {'popover'|'inline'} [options.mode='popover']
     * @param {string} [options.base='']           base for avatar/qrcode paths
     * @param {string} [options.assetBase='']      base for icon assets (…/assets/)
     * @param {string} [options.lang]              'zh' | 'en'
     * @param {boolean} [options.dark]
     */
    mount: function (target, config, options) {
      options = options || {};
      var mode = options.mode || "popover";
      var node = typeof target === "string" ? document.querySelector(target) : target;
      if (!node) throw new Error("AuthorInfoCard.mount: target not found");
      if (mode === "inline") return mountInline(node, config || {}, options);
      return mountPopover(node, config || {}, options);
    },
  };

  global.AuthorInfoCard = AuthorInfoCard;
})(typeof window !== "undefined" ? window : this);
