/**
 * author-info preview — loads skills/author-info/data/*.json and renders templates.
 * Paths inside JSON are resolved against the skill root (skills/author-info/).
 */
(function () {
  const DATA_BASE = "skills/author-info/data/";
  const SKILL_ROOT = "skills/author-info/";

  const statusEl = document.getElementById("data-status");
  const errorEl = document.getElementById("data-error");
  const cardEl = document.getElementById("author-card");
  const landingEl = document.getElementById("landing-contact");
  const textEl = document.getElementById("text-card");
  const readmeEl = document.getElementById("readme-md");
  const copyBtn = document.getElementById("copy-readme");

  const state = {
    lang: "zh",
    theme: "dark",
    data: null,
    mountedCards: false,
  };

  const copyBtnText = {
    zh: { idle: "复制 Markdown", done: "已复制", fail: "复制失败" },
    en: { idle: "Copy Markdown", done: "Copied", fail: "Copy failed" },
  };

  function uiT(key) {
    const map = {
      zh: {
        copied: "已复制",
        explore: "探索",
        legal: "法律与联系",
        privacy: "隐私政策",
        terms: "服务条款",
        email: "邮箱",
        support: "支持作者",
        tagline: "作者信息，一份 JSON 就够。",
        note: "信息以 data/*.json 为准 · 改数据文件，而不是对话记录。",
        stack: "author-info skill · JSON · templates",
        legalPrivacy: "隐私政策",
        legalTerms: "服务条款",
        legalClose: "关闭",
        legalContact: "如需隐私相关协助，请联系",
        legalEffective: "生效日期",
        aboutCard: "作者档案",
        links: "链接",
        projects: "项目",
        donate: "支持作者",
        factsEmail: "邮箱",
        factsLocation: "所在地",
        factsCompany: "公司",
        cardSource: "档案来源 · profile / links / projects / donate",
        landingTitle: "和",
        landingChat: "聊聊",
        railContact: "CONTACT DESK",
        getInTouch: "Get in touch",
        channels: "Channels",
        supportLabel: "Support",
        textLinks: "Links",
        textSupport: "Support",
        textEmail: "Email",
        textLocation: "Location",
        textCompany: "Company",
      },
      en: {
        copied: "Copied",
        explore: "Explore",
        legal: "Legal & contact",
        privacy: "Privacy Policy",
        terms: "Terms of Service",
        email: "Email",
        support: "Support",
        tagline: "Author info, one JSON away.",
        note: "Source of truth: data/*.json · edit those files, not chat memory.",
        stack: "author-info skill · JSON · templates",
        legalPrivacy: "Privacy Policy",
        legalTerms: "Terms of Service",
        legalClose: "Close",
        legalContact: "For privacy-related assistance, contact",
        legalEffective: "Effective",
        aboutCard: "Author dossier",
        links: "Links",
        projects: "Projects",
        donate: "Support",
        factsEmail: "Email",
        factsLocation: "Location",
        factsCompany: "Company",
        cardSource: "Sources · profile / links / projects / donate",
        landingTitle: "Chat with",
        landingChat: "",
        railContact: "CONTACT DESK",
        getInTouch: "Get in touch",
        channels: "Channels",
        supportLabel: "Support",
        textLinks: "Links",
        textSupport: "Support",
        textEmail: "Email",
        textLocation: "Location",
        textCompany: "Company",
      },
    };
    return (map[state.lang] || map.zh)[key] || "";
  }

  function pickI18n(value, lang) {
    if (value == null) return "";
    if (typeof value === "string") return value;
    return value[lang] || value.zh || value.en || "";
  }

  function resolveAsset(path) {
    if (!path) return "";
    if (/^(https?:)?\/\//.test(path) || path.startsWith("data:") || path.startsWith("/")) {
      return path;
    }
    return SKILL_ROOT + path.replace(/^\.\//, "");
  }

  function sortedByPriority(map) {
    return Object.entries(map || {})
      .map(([key, value]) => ({ key, ...value }))
      .sort((a, b) => (a.priority || 99) - (b.priority || 99) || a.key.localeCompare(b.key));
  }

  function donateMethods(donate) {
    return sortedByPriority(donate.methods || {}).filter((m) => m.enabled !== false);
  }

  async function loadJson(name) {
    const res = await fetch(DATA_BASE + name);
    if (!res.ok) throw new Error(name + " HTTP " + res.status);
    return res.json();
  }

  function setStatus(items) {
    statusEl.innerHTML = "";
    items.forEach((item) => {
      const li = document.createElement("li");
      const mark = document.createElement("span");
      mark.className = item.ok ? "ok" : "bad";
      mark.textContent = item.ok ? "OK" : "缺";
      const text = document.createElement("span");
      text.textContent = item.label + " — " + item.detail;
      li.append(mark, text);
      statusEl.append(li);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderCard(profile, links, projects, donate, lang) {
    const name = profile.name || "";
    const nameEn = profile.name_en ? ` / ${profile.name_en}` : "";
    const bio = pickI18n(profile.bio, lang);
    const location = pickI18n(profile.location, lang);
    const avatar = resolveAsset(profile.avatar || profile.avatar_fallback);
    const linkItems = sortedByPriority(links.links || {});
    const projectItems = sortedByPriority(projects.projects || {});
    const methods = donateMethods(donate);

    const linkRows = linkItems
      .map(
        (l) =>
          `<li class="ac-fact__link"><span class="ac-fact__label">${escapeHtml(
            l.display_name || l.key
          )}</span><a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
            l.url
          )}</a></li>`
      )
      .join("");

    const projectHtml = projectItems
      .map((p) => {
        const desc = pickI18n(p.description, lang);
        return `<li class="ac-project">
          <a class="ac-project__name" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
          p.name
        )}</a>
          ${desc ? `<p class="ac-project__desc">${escapeHtml(desc)}</p>` : ""}
        </li>`;
      })
      .join("");

    const qrItems = methods.filter((m) => m.qrcode);
    const urlItems = methods.filter((m) => m.url && !m.qrcode);
    const donateQr = qrItems
      .map(
        (m) =>
          `<figure class="ac-qr"><img src="${escapeHtml(resolveAsset(m.qrcode))}" alt="${escapeHtml(
            m.display_name
          )}" width="112" height="112" /><figcaption>${escapeHtml(m.display_name)}</figcaption></figure>`
      )
      .join("");
    const donateUrl = urlItems
      .map(
        (m) =>
          `<a class="ac-donate-link" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
            m.display_name
          )}</a>`
      )
      .join("");

    cardEl.innerHTML = `
      <header class="ac-hero">
        <img class="ac-hero__avatar" src="${escapeHtml(avatar)}" width="96" height="96" alt="${escapeHtml(name)}" />
        <div class="ac-hero__text">
          <p class="ac-eyebrow">${escapeHtml(uiT("aboutCard"))}</p>
          <h3 class="ac-hero__name">${escapeHtml(name)}${escapeHtml(nameEn)}</h3>
          <p class="ac-hero__bio">${escapeHtml(bio)}</p>
        </div>
      </header>

      <dl class="ac-facts">
        <div class="ac-facts__row"><dt>${escapeHtml(uiT("factsEmail"))}</dt><dd><a href="mailto:${escapeHtml(
          profile.email || ""
        )}">${escapeHtml(profile.email || "—")}</a></dd></div>
        <div class="ac-facts__row"><dt>${escapeHtml(uiT("factsLocation"))}</dt><dd>${escapeHtml(location || "—")}</dd></div>
        ${
          profile.company
            ? `<div class="ac-facts__row"><dt>${escapeHtml(uiT("factsCompany"))}</dt><dd>${escapeHtml(profile.company)}</dd></div>`
            : ""
        }
      </dl>

      <section class="ac-section">
        <h4 class="ac-section__title">${escapeHtml(uiT("links"))}</h4>
        <ul class="ac-links">${linkRows || "<li>—</li>"}</ul>
      </section>

      <section class="ac-section">
        <h4 class="ac-section__title">${escapeHtml(uiT("projects"))}</h4>
        <ol class="ac-projects">${projectHtml || "<li>—</li>"}</ol>
      </section>

      <section class="ac-section ac-section--donate">
        <h4 class="ac-section__title">${escapeHtml(uiT("donate"))}</h4>
        <div class="ac-donate">
          <div class="ac-donate__qr">${donateQr}</div>
          <div class="ac-donate__links">${donateUrl}</div>
        </div>
      </section>
      <footer class="ac-foot">${escapeHtml(uiT("cardSource"))}</footer>
    `;
  }

  function renderLanding(profile, links, donate, lang, projects, legal, theme) {
    const name = profile.name || "";
    const bio = pickI18n(profile.bio, lang);
    const email = profile.email || "";
    const linkItems = sortedByPriority(links.links || {});
    const projectItems = sortedByPriority((projects && projects.projects) || {});
    const methods = donateMethods(donate);
    const logoLetter = (name || "?").trim().charAt(0) || "?";
    const year = String(new Date().getFullYear());
    const tagline = uiT("tagline");
    const note = uiT("note");
    const stack = uiT("stack");
    const exploreTitle = uiT("explore");
    const legalTitle = uiT("legal");
    const isLight = theme === "light";

    const explore = []
      .concat(
        linkItems.map((l) => ({
          label: l.display_name || l.key,
          url: l.url,
        }))
      )
      .concat(
        projectItems.map((p) => ({
          label: p.name,
          url: p.url,
        }))
      )
      .map(
        (item) =>
          `<li><a href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer">${escapeHtml(
            item.label
          )}</a></li>`
      )
      .join("");

    const legalLinks = [
      `<li><button type="button" data-legal-open="legal-privacy">${escapeHtml(uiT("privacy"))}</button></li>`,
      `<li><button type="button" data-legal-open="legal-terms">${escapeHtml(uiT("terms"))}</button></li>`,
      `<li><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></li>`,
    ];
    methods
      .filter((m) => m.url && !m.qrcode)
      .forEach((m) => {
        legalLinks.push(
          `<li><a href="${escapeHtml(m.url)}" target="_blank" rel="noreferrer">${escapeHtml(
            m.display_name
          )}</a></li>`
        );
      });

    // light / dark tokens for site-foot
    const foot = isLight
      ? {
          bg: "#f4f3f0",
          rule: "#d8a35c",
          line: "#dcdad4",
          ink: "#191919",
          muted: "#5d5d5d",
          faint: "#8a8a8a",
          warm: "#b4580a",
        }
      : {
          bg: "#111111",
          rule: "#76501f",
          line: "#2c2c2c",
          ink: "#f0f0f0",
          muted: "#a3a3a3",
          faint: "#7a7a7a",
          warm: "#f39a35",
        };

    landingEl.innerHTML = `
<footer class="site-foot" id="contact">
  <div class="site-foot__inner">
    <div class="site-foot__top">
      <div class="sf-brand">
        <a class="sf-brand__logo" href="#contact" aria-label="${escapeHtml(name)}">
          <svg class="sf-brand__mark" viewBox="0 0 40 40" aria-hidden="true">
            <defs>
              <linearGradient id="sfMark" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#F39A35"></stop>
                <stop offset="100%" stop-color="#E87D0D"></stop>
              </linearGradient>
            </defs>
            <rect width="40" height="40" rx="10" fill="url(#sfMark)"></rect>
            <text x="20" y="26" text-anchor="middle" font-size="16" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">${escapeHtml(
              logoLetter
            )}</text>
          </svg>
          <span class="sf-brand__name">${escapeHtml(name)}</span>
        </a>
        <p class="sf-brand__desc">${escapeHtml(bio)}<br>${escapeHtml(tagline)}</p>
        <p class="sf-brand__note">${escapeHtml(note)}</p>
      </div>
      <nav class="sf-col" aria-labelledby="sf-col-explore">
        <h2 class="sf-col__title" id="sf-col-explore">${escapeHtml(exploreTitle)}</h2>
        <ul class="sf-col__list">${explore}</ul>
      </nav>
      <nav class="sf-col" aria-labelledby="sf-col-legal">
        <h2 class="sf-col__title" id="sf-col-legal">${escapeHtml(legalTitle)}</h2>
        <ul class="sf-col__list">${legalLinks.join("")}</ul>
      </nav>
    </div>
    <div class="site-foot__bottom">
      <span class="sf-copy">© ${escapeHtml(year)} ${escapeHtml(name)}. All rights reserved.</span>
      <span class="sf-stack">Built with ${escapeHtml(stack)}</span>
    </div>
  </div>
</footer>
<div class="legal-modals">${window.__legalHtml || ""}</div>
<style>
  .landing-mount .site-foot{
    --f-bg:${foot.bg};--f-rule:${foot.rule};--f-line:${foot.line};--f-ink:${foot.ink};--f-muted:${foot.muted};--f-faint:${foot.faint};
    --f-accent:#e87d0d;--f-warm:${foot.warm};--f-mono:ui-monospace,SFMono-Regular,Menlo,"Cascadia Mono",monospace;
    border-top:2px solid var(--f-rule);border-radius:0 0 12px 12px;background:var(--f-bg);color:var(--f-faint);
    font-family:var(--sans);font-size:13px;line-height:1.65;overflow:hidden;
  }
  .landing-mount .site-foot__inner{width:100%;margin:0 auto;padding:0 28px}
  .landing-mount .site-foot__top{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,.9fr) minmax(0,1fr);gap:48px 40px;padding:40px 0 36px;align-items:start}
  .landing-mount .sf-brand__logo{display:inline-flex;align-items:center;gap:10px;margin-bottom:16px;text-decoration:none;color:inherit}
  .landing-mount .sf-brand__mark{width:28px;height:28px;display:block;flex-shrink:0}
  .landing-mount .sf-brand__name{color:var(--f-ink);font-size:15px;font-weight:700;letter-spacing:-.01em}
  .landing-mount .sf-brand__desc{margin:0 0 14px;max-width:34ch;color:var(--f-muted);font-size:13.5px;line-height:1.75}
  .landing-mount .sf-brand__note{margin:0;max-width:38ch;color:var(--f-faint);font-family:var(--f-mono);font-size:11px;line-height:1.65;letter-spacing:.01em}
  .landing-mount .sf-col__title{margin:2px 0 16px;color:var(--f-ink);font-family:var(--f-mono);font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase}
  .landing-mount .sf-col__list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:11px}
  .landing-mount .sf-col a,
  .landing-mount .sf-col button{display:inline-block;border:0;background:none;padding:0;color:var(--f-muted);font:inherit;font-size:13.5px;line-height:1.45;text-align:left;text-decoration:none;cursor:pointer;transition:color .15s ease}
  .landing-mount .sf-col a:hover,
  .landing-mount .sf-col button:hover{color:var(--f-warm)}
  .landing-mount .site-foot__bottom{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 24px;padding:18px 0 22px;border-top:1px solid var(--f-line)}
  .landing-mount .sf-copy,.landing-mount .sf-stack{color:var(--f-faint);font-family:var(--f-mono);font-size:11px;letter-spacing:.03em}
  .landing-mount .legal-modal{border:1px solid ${isLight ? "#cbc9c2" : "#4a4a4a"};border-radius:4px;background:${isLight ? "#ffffff" : "#1e1e1e"};color:${isLight ? "#3d3d3d" : "#d6d6d6"};width:min(92vw,620px);padding:0;box-shadow:0 40px 90px -30px rgba(0,0,0,.35)}
  .landing-mount .legal-modal::backdrop{background:rgba(0,0,0,.4);backdrop-filter:blur(3px)}
  .landing-mount .legal-modal__head{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid ${foot.line};background:${isLight ? "#f2f1ed" : "rgba(40,40,40,.55)"}}
  .landing-mount .legal-modal__head b{color:var(--f-ink);font-size:15px}
  .landing-mount .legal-modal__close{border:1px solid ${foot.line};border-radius:2px;background:transparent;color:var(--f-muted);width:26px;height:26px;cursor:pointer;font-size:11px}
  .landing-mount .legal__body{padding:4px 18px 20px;max-height:62vh;overflow-y:auto}
  .landing-mount .legal__body h4{margin:15px 0 6px;color:var(--f-ink);font-size:13px}
  .landing-mount .legal__body p{margin:0 0 8px;color:var(--f-muted);font-size:12.5px;line-height:1.78}
  .landing-mount .legal__body a{color:var(--f-warm)}
  .landing-mount .legal__date{margin:0;padding-top:10px;color:var(--f-faint);font-family:var(--f-mono);font-size:9px;letter-spacing:.12em;text-transform:uppercase}
  @media (max-width:860px){
    .landing-mount .site-foot__top{grid-template-columns:minmax(0,1fr);gap:32px;padding:32px 0 28px}
    .landing-mount .site-foot__bottom{flex-direction:column;align-items:flex-start;gap:6px}
  }
</style>
    `;

    wireLegalModals(landingEl);
  }

  function wireLegalModals(root) {
    root.querySelectorAll("[data-legal-open]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dlg = document.getElementById(btn.getAttribute("data-legal-open"));
        if (dlg && typeof dlg.showModal === "function") dlg.showModal();
      });
    });
    root.querySelectorAll("dialog.legal-modal").forEach((dlg) => {
      dlg.querySelector(".legal-modal__close")?.addEventListener("click", () => dlg.close());
    });
  }

  function renderLegalFromData(legal, lang) {
    const L = lang || state.lang;
    const product = legal.product_name || "";
    const email = legal.contact_email || "";
    const date = legal.effective_date || "";

    function block(doc) {
      return (doc.sections || [])
        .map((s) => {
          const h = pickI18n(s.heading, L);
          const b = pickI18n(s.body, L)
            .replace(/\{\{product_name\}\}/g, escapeHtml(product))
            .replace(/\{\{contact_email\}\}/g, escapeHtml(email));
          return `<h4>${escapeHtml(h)}</h4><p>${b}</p>`;
        })
        .join("");
    }

    const privacyTitle = pickI18n(legal.privacy && legal.privacy.title, L) || uiT("privacy");
    const termsTitle = pickI18n(legal.terms && legal.terms.title, L) || uiT("terms");
    const contactLine = `${uiT("legalContact")} <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>.`;
    const closeLabel = uiT("legalClose");
    const effective = uiT("legalEffective");

    window.__legalHtml = `
      <dialog class="legal-modal" id="legal-privacy">
        <header class="legal-modal__head">
          <b>${escapeHtml(privacyTitle)}</b>
          <button type="button" class="legal-modal__close" aria-label="${escapeHtml(closeLabel)}">✕</button>
        </header>
        <div class="legal__body">
          ${block(legal.privacy || {})}
          <p>${contactLine}</p>
          <p class="legal__date">${escapeHtml(effective)}：${escapeHtml(date)}</p>
        </div>
      </dialog>
      <dialog class="legal-modal" id="legal-terms">
        <header class="legal-modal__head">
          <b>${escapeHtml(termsTitle)}</b>
          <button type="button" class="legal-modal__close" aria-label="关闭">✕</button>
        </header>
        <div class="legal__body">
          ${block(legal.terms || {})}
          <p class="legal__date">生效日期：${escapeHtml(date)}</p>
        </div>
      </dialog>
    `;
  }

  function renderTextCard(profile, links, projects, donate, lang) {
    const lines = [];
    const nameEn = profile.name_en ? ` (${profile.name_en})` : "";
    lines.push((profile.name || "") + nameEn);
    lines.push(pickI18n(profile.bio, lang));
    lines.push(uiT("textEmail") + ": " + (profile.email || ""));
    const location = pickI18n(profile.location, lang);
    if (location) lines.push(uiT("textLocation") + ": " + location);
    if (profile.company) lines.push(uiT("textCompany") + ": " + profile.company);
    lines.push("");
    lines.push(uiT("textLinks") + ":");
    sortedByPriority(links.links || {}).forEach((l) => {
      lines.push("- " + (l.display_name || l.key) + ": " + l.url);
    });
    const methods = donateMethods(donate);
    if (methods.length) {
      lines.push("");
      lines.push(uiT("textSupport") + ":");
      methods.forEach((m) => {
        if (m.url) lines.push("- " + m.display_name + ": " + m.url);
        else if (m.qrcode) lines.push("- " + m.display_name + ": [QR] " + m.qrcode);
      });
    }
    textEl.textContent = lines.join("\n");
  }

  function renderReadme(profile, links, projects, donate, lang) {
    const bio = pickI18n(profile.bio, lang);
    const location = pickI18n(profile.location, lang);
    const avatar = resolveAsset(profile.avatar || profile.avatar_fallback);
    const md = [];
    md.push("## 关于作者");
    md.push("");
    md.push(`<img src="${profile.avatar || profile.avatar_fallback}" width="120" height="120" alt="${profile.name || ""} 头像">`);
    md.push("");
    md.push(`- **昵称**: ${profile.name || ""}`);
    md.push(`- **简介**: ${bio}`);
    md.push(`- **邮箱**: ${profile.email || ""}`);
    if (location) md.push(`- **所在地**: ${location}`);
    if (profile.company) md.push(`- **公司**: ${profile.company}`);
    md.push("");
    md.push("### 链接");
    md.push("");
    sortedByPriority(links.links || {}).forEach((l) => {
      md.push(`- **${l.display_name || l.key}**: [${l.url}](${l.url})`);
    });
    md.push("");
    md.push("### 项目");
    md.push("");
    sortedByPriority(projects.projects || {}).forEach((p) => {
      const desc = pickI18n(p.description, lang);
      md.push(`- [${p.name}](${p.url})${desc ? ` — ${desc}` : ""}`);
    });
    md.push("");
    md.push("## 打赏");
    md.push("");
    const methods = donateMethods(donate);
    const withQr = methods.filter((m) => m.qrcode);
    const withUrl = methods.filter((m) => m.url && !m.qrcode);
    if (withQr.length >= 2) {
      const a = withQr[0];
      const b = withQr[1];
      md.push(`| ${a.display_name} | ${b.display_name} |`);
      md.push("|:--:|:--:|");
      md.push(`| ![${a.display_name}](${a.qrcode}) | ![${b.display_name}](${b.qrcode}) |`);
      md.push("");
    } else {
      withQr.forEach((m) => {
        md.push(`![${m.display_name}](${m.qrcode})`);
        md.push("");
      });
    }
    withUrl.forEach((m) => {
      const note = m.note ? `（${m.note}）` : "";
      md.push(`- [${m.display_name}](${m.url})${note}`);
    });
    readmeEl.textContent = md.join("\n");
  }

  function mountInteractiveCards(cardConfig, lang, theme) {
    if (!window.AuthorInfoCard || !window.AuthorInfoCard.mount) return;
    const API = window.AuthorInfoCard;
    const options = {
      base: "skills/author-info/",
      assetBase: "skills/author-info/components/interactive-card/assets/",
      lang: lang === "en" ? "en" : "zh",
      dark: theme === "dark",
    };

    try {
      const trigger = document.getElementById("about-me-btn");
      const inst = API.mount("#about-me-btn", cardConfig, Object.assign({ mode: "popover" }, options));
      if (trigger && inst && inst.root) trigger._aicRoot = inst.root;
    } catch (e) {
      console.error("popover mount failed", e);
    }

    try {
      const host = document.getElementById("inline-card-host");
      if (host) {
        host.innerHTML = "";
        API.mount(host, cardConfig, Object.assign({ mode: "inline" }, options));
      }
    } catch (e) {
      console.error("inline mount failed", e);
    }
  }

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(readmeEl.textContent);
      copyBtn.textContent = copyBtnText[state.lang].done;
      setTimeout(() => {
        updateCopyBtnLabel();
      }, 1500);
    } catch (_) {
      copyBtn.textContent = copyBtnText[state.lang].fail;
    }
  });

  function renderAll() {
    const data = state.data;
    if (!data) return;
    const lang = state.lang;
    const theme = state.theme;
    document.body.classList.toggle("theme-dark", theme === "dark");
    document.body.classList.toggle("theme-light", theme === "light");
    renderCard(data.profile, data.links, data.projects, data.donate, lang, theme);
    renderLanding(data.profile, data.links, data.donate, lang, data.projects, data.legal, theme);
    renderTextCard(data.profile, data.links, data.projects, data.donate, lang);
    renderReadme(data.profile, data.links, data.projects, data.donate, lang);
    renderLegalFromData(data.legal || {}, lang);
    // re-mount interactive card with new lang/theme
    const host = document.getElementById("inline-card-host");
    const trigger = document.getElementById("about-me-btn");
    if (host) host.innerHTML = "";
    if (trigger && trigger._aicRoot && trigger._aicRoot.parentNode) {
      trigger._aicRoot.parentNode.removeChild(trigger._aicRoot);
      trigger._aicRoot = null;
    }
    mountInteractiveCards(data.card, lang, theme);
  }

  function bindPreviewControls() {
    document.querySelectorAll("[data-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lang = btn.getAttribute("data-lang") === "en" ? "en" : "zh";
        document.querySelectorAll("[data-lang]").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        updateCopyBtnLabel();
        renderAll();
      });
    });
    document.querySelectorAll("[data-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.theme = btn.getAttribute("data-theme") === "light" ? "light" : "dark";
        document.querySelectorAll("[data-theme]").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        renderAll();
      });
    });
  }

  function updateCopyBtnLabel() {
    if (!copyBtn) return;
    copyBtn.textContent = copyBtnText[state.lang].idle;
  }

  async function main() {
    const status = [];
    bindPreviewControls();
    updateCopyBtnLabel();
    try {
      const [profile, links, donate, projects, card, legal] = await Promise.all([
        loadJson("profile.json"),
        loadJson("links.json"),
        loadJson("donate.json"),
        loadJson("projects.json"),
        loadJson("card.json"),
        loadJson("legal.json"),
      ]);
      window.__projects = projects;
      state.data = { profile, links, donate, projects, card, legal };

      const files = [
        ["profile.json", profile],
        ["links.json", links],
        ["donate.json", donate],
        ["projects.json", projects],
        ["card.json", card],
        ["legal.json", legal],
      ];
      files.forEach(([name, data]) => {
        status.push({ ok: true, label: name, detail: "已加载 · last_updated " + (data.last_updated || "—") });
      });

      const missing = [];
      if (!profile.email) missing.push("profile.email");
      if (!profile.avatar) missing.push("profile.avatar");
      if (!links.links || !Object.keys(links.links).length) missing.push("links.links");
      missing.forEach((field) => {
        status.push({ ok: false, label: field, detail: "字段为空或缺失（已跳过编造）" });
      });

      setStatus(status);
      renderAll();
      errorEl.hidden = true;
    } catch (err) {
      setStatus(status);
      errorEl.hidden = false;
      errorEl.textContent =
        "无法加载 data/*.json：" +
        err.message +
        "。请通过本地静态服务器打开本页（如 npx serve .），或检查 skills/author-info/data/ 是否完整。";
    }
  }

  main();
})();
