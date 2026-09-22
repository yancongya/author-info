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
          <p class="ac-eyebrow">作者档案</p>
          <h3 class="ac-hero__name">${escapeHtml(name)}${escapeHtml(nameEn)}</h3>
          <p class="ac-hero__bio">${escapeHtml(bio)}</p>
        </div>
      </header>

      <dl class="ac-facts">
        <div class="ac-facts__row"><dt>邮箱</dt><dd><a href="mailto:${escapeHtml(
          profile.email || ""
        )}">${escapeHtml(profile.email || "—")}</a></dd></div>
        <div class="ac-facts__row"><dt>所在地</dt><dd>${escapeHtml(location || "—")}</dd></div>
        ${
          profile.company
            ? `<div class="ac-facts__row"><dt>公司</dt><dd>${escapeHtml(profile.company)}</dd></div>`
            : ""
        }
      </dl>

      <section class="ac-section">
        <h4 class="ac-section__title">链接</h4>
        <ul class="ac-links">${linkRows || "<li>—</li>"}</ul>
      </section>

      <section class="ac-section">
        <h4 class="ac-section__title">代表作</h4>
        <ol class="ac-projects">${projectHtml || "<li>—</li>"}</ol>
      </section>

      <section class="ac-section ac-section--donate">
        <h4 class="ac-section__title">支持作者</h4>
        <div class="ac-donate">
          <div class="ac-donate__qr">${donateQr}</div>
          <div class="ac-donate__links">${donateUrl}</div>
        </div>
      </section>
      <footer class="ac-foot">档案来源 · profile / links / projects / donate</footer>
    `;
  }

  function renderLanding(profile, links, donate, lang, projects) {
    const name = profile.name || "";
    const bio = pickI18n(profile.bio, lang);
    const email = profile.email || "";
    const location = pickI18n(profile.location, lang);
    const linkItems = sortedByPriority(links.links || {});
    const projectItems = sortedByPriority((projects && projects.projects) || {});
    const methods = donateMethods(donate);
    const logoLetter = (name || "?").trim().charAt(0) || "?";
    const year = String(new Date().getFullYear());
    const role =
      (lang === "en" ? profile.company : profile.company) ||
      (lang === "en" ? "Author / Creator" : "作者 / 创作者");
    const status = (lang === "en" ? "Open for collab" : "开放合作");
    const openTo = location || (lang === "en" ? "Remote" : "远程协作");
    const note =
      lang === "en"
        ? "SOURCE · data/*.json  —  edit those files, not chat memory."
        : "SOURCE · data/*.json  —  改数据文件，而不是对话记录。";
    const stack = "author-info skill · JSON · templates";

    const exploreRows = []
      .concat(
        linkItems.map((l) => ({
          key: l.display_name || l.key,
          val: l.url,
          url: l.url,
          cue: "↗",
        }))
      )
      .concat(
        projectItems.map((p) => ({
          key: p.name,
          val: pickI18n(p.description, lang) || p.url,
          url: p.url,
          cue: "↗",
        }))
      )
      .map(
        (item) => `<li>
              <a class="sf-row" href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer">
                <span class="sf-row__key">${escapeHtml(item.key)}</span>
                <span class="sf-row__val">${escapeHtml(item.val)}</span>
                <span class="sf-row__cue" aria-hidden="true">${item.cue}</span>
              </a>
            </li>`
      )
      .join("");

    const legalRows = [
      `<li>
              <button type="button" class="sf-row" data-legal-open="legal-privacy">
                <span class="sf-row__key">隐私政策</span>
                <span class="sf-row__val">PRIVACY</span>
                <span class="sf-row__cue" aria-hidden="true">◇</span>
              </button>
            </li>`,
      `<li>
              <button type="button" class="sf-row" data-legal-open="legal-terms">
                <span class="sf-row__key">服务条款</span>
                <span class="sf-row__val">TERMS</span>
                <span class="sf-row__cue" aria-hidden="true">◇</span>
              </button>
            </li>`,
      `<li>
              <a class="sf-row" href="mailto:${escapeHtml(email)}">
                <span class="sf-row__key">邮箱</span>
                <span class="sf-row__val">${escapeHtml(email)}</span>
                <span class="sf-row__cue" aria-hidden="true">→</span>
              </a>
            </li>`,
    ];

    methods
      .filter((m) => m.url && !m.qrcode)
      .forEach((m) => {
        legalRows.push(
          `<li>
              <a class="sf-row" href="${escapeHtml(m.url)}" target="_blank" rel="noreferrer">
                <span class="sf-row__key">支持作者</span>
                <span class="sf-row__val">${escapeHtml(m.display_name)}</span>
                <span class="sf-row__cue" aria-hidden="true">↗</span>
              </a>
            </li>`
        );
      });

    landingEl.innerHTML = `
<footer class="studio-foot" id="contact">
  <div class="studio-foot__grid" aria-hidden="true"></div>
  <div class="studio-foot__inner">
    <div class="sf-rail">
      <span class="sf-chip sf-chip--live"><i></i>CONTACT DESK</span>
      <span class="sf-chip">YEAR · ${escapeHtml(year)}</span>
      <span class="sf-chip">${escapeHtml(status)}</span>
      <span class="sf-chip sf-chip--ghost">${escapeHtml(openTo)}</span>
    </div>
    <div class="sf-main">
      <section class="sf-identity">
        <div class="sf-identity__mark" aria-hidden="true">
          <svg viewBox="0 0 64 64">
            <defs>
              <linearGradient id="sfGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#F39A35"></stop>
                <stop offset="100%" stop-color="#E87D0D"></stop>
              </linearGradient>
            </defs>
            <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#sfGrad)"></rect>
            <text x="32" y="41" text-anchor="middle" font-size="28" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">${escapeHtml(
              logoLetter
            )}</text>
          </svg>
        </div>
        <p class="sf-eyebrow">${escapeHtml(role)}</p>
        <h2 class="sf-name">${escapeHtml(name)}<span class="sf-name__rule"></span></h2>
        <p class="sf-lead">${escapeHtml(bio)}</p>
        <p class="sf-note">${escapeHtml(note)}</p>
        <a class="sf-mail" href="mailto:${escapeHtml(email)}">
          <span class="sf-mail__label">MAIL</span>
          <span class="sf-mail__addr">${escapeHtml(email)}</span>
          <span class="sf-mail__cue" aria-hidden="true">→</span>
        </a>
      </section>
      <section class="sf-desk" aria-label="联系与链接">
        <div class="sf-block">
          <header class="sf-block__head"><span class="sf-index">01</span><h3>探索</h3></header>
          <ul class="sf-rows">${exploreRows}</ul>
        </div>
        <div class="sf-block">
          <header class="sf-block__head"><span class="sf-index">02</span><h3>法律与联系</h3></header>
          <ul class="sf-rows">${legalRows.join("")}</ul>
        </div>
      </section>
    </div>
    <div class="sf-credit">
      <span>© ${escapeHtml(year)} ${escapeHtml(name)}. All rights reserved.</span>
      <span class="sf-credit__stack">Built with ${escapeHtml(stack)}</span>
    </div>
  </div>
</footer>
<div class="legal-modals">${window.__legalHtml || ""}</div>
<style>
  .landing-mount .studio-foot{--sf-bg:#0b0b0c;--sf-surface:#121214;--sf-line:#2a2a2e;--sf-ink:#f2f1ee;--sf-muted:#9a9690;--sf-faint:#6c6a68;--sf-accent:#e87d0d;--sf-warm:#f39a35;--sf-well:#3a2a18;--sf-mono:ui-monospace,SFMono-Regular,Menlo,"Cascadia Mono",monospace;--sf-sans:var(--sans);position:relative;isolation:isolate;padding:0;border-top:2px solid var(--sf-accent);border-radius:12px;background:var(--sf-bg);color:var(--sf-muted);font-family:var(--sf-sans);overflow:hidden}
  .landing-mount .studio-foot__grid{position:absolute;inset:0;z-index:0;background-image:linear-gradient(to right,rgba(255,255,255,.03) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.03) 1px,transparent 1px);background-size:48px 48px;mask-image:radial-gradient(ellipse 80% 70% at 50% 0%,#000 20%,transparent 75%);pointer-events:none}
  .landing-mount .studio-foot__inner{position:relative;z-index:1;width:100%;margin:0 auto;padding:28px 24px 32px}
  .landing-mount .sf-rail{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:36px}
  .landing-mount .sf-chip{display:inline-flex;align-items:center;gap:8px;height:26px;padding:0 10px;border:1px solid var(--sf-line);border-radius:999px;background:var(--sf-surface);color:var(--sf-faint);font-family:var(--sf-mono);font-size:10px;letter-spacing:.14em;text-transform:uppercase}
  .landing-mount .sf-chip--live{color:var(--sf-warm);border-color:#76501f;background:var(--sf-well)}
  .landing-mount .sf-chip--live i{width:6px;height:6px;border-radius:50%;background:#5dca6a;box-shadow:0 0 0 3px rgba(93,202,106,.15)}
  .landing-mount .sf-chip--ghost{border-style:dashed}
  .landing-mount .sf-main{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:48px 56px;align-items:start;padding-bottom:40px}
  .landing-mount .sf-identity__mark{width:56px;height:56px;margin-bottom:20px}
  .landing-mount .sf-identity__mark svg{width:56px;height:56px;display:block;filter:drop-shadow(0 10px 24px rgba(232,125,13,.28))}
  .landing-mount .sf-eyebrow{margin:0 0 10px;color:var(--sf-warm);font-family:var(--sf-mono);font-size:11px;letter-spacing:.18em;text-transform:uppercase}
  .landing-mount .sf-name{position:relative;margin:0 0 18px;color:var(--sf-ink);font-size:clamp(2rem,4vw,3.2rem);font-weight:700;letter-spacing:-.03em;line-height:1.05}
  .landing-mount .sf-name__rule{display:block;width:72px;height:3px;margin-top:14px;background:linear-gradient(90deg,var(--sf-warm),var(--sf-accent))}
  .landing-mount .sf-lead{margin:0 0 14px;max-width:34ch;color:var(--sf-muted);font-size:15px;line-height:1.7}
  .landing-mount .sf-note{margin:0 0 28px;max-width:38ch;color:var(--sf-faint);font-family:var(--sf-mono);font-size:11px;line-height:1.7;letter-spacing:.02em}
  .landing-mount .sf-mail{display:inline-grid;grid-template-columns:auto 1fr auto;align-items:center;gap:14px;min-width:min(100%,360px);padding:14px 16px;border:1px solid var(--sf-line);border-radius:10px;background:var(--sf-surface);color:inherit;text-decoration:none;transition:border-color .18s ease,transform .18s ease,background-color .18s ease}
  .landing-mount .sf-mail:hover{border-color:var(--sf-accent);background:#17140f;transform:translateY(-1px)}
  .landing-mount .sf-mail__label{color:var(--sf-warm);font-family:var(--sf-mono);font-size:10px;letter-spacing:.16em}
  .landing-mount .sf-mail__addr{color:var(--sf-ink);font-family:var(--sf-mono);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .landing-mount .sf-mail__cue{color:var(--sf-warm);font-family:var(--sf-mono);transition:transform .18s ease}
  .landing-mount .sf-mail:hover .sf-mail__cue{transform:translateX(3px)}
  .landing-mount .sf-desk{display:flex;flex-direction:column;gap:28px}
  .landing-mount .sf-block__head{display:flex;align-items:baseline;gap:12px;margin-bottom:12px}
  .landing-mount .sf-index{color:var(--sf-accent);font-family:var(--sf-mono);font-size:12px;letter-spacing:.08em}
  .landing-mount .sf-block__head h3{margin:0;color:var(--sf-ink);font-size:13px;font-weight:600;letter-spacing:.12em;text-transform:uppercase}
  .landing-mount .sf-rows{list-style:none;margin:0;padding:0;border-top:1px solid var(--sf-line)}
  .landing-mount .sf-rows li{border-bottom:1px solid var(--sf-line)}
  .landing-mount .sf-row{display:grid;grid-template-columns:minmax(6.5rem,.35fr) minmax(0,1fr) auto;gap:12px 16px;align-items:baseline;width:100%;padding:12px 10px 12px 12px;border:0;border-left:2px solid transparent;background:transparent;color:inherit;font:inherit;text-align:left;text-decoration:none;cursor:pointer;transition:background-color .15s ease,border-color .15s ease}
  .landing-mount .sf-row__key{color:var(--sf-ink);font-size:13.5px;font-weight:550}
  .landing-mount .sf-row__val{min-width:0;color:var(--sf-faint);font-family:var(--sf-mono);font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .landing-mount .sf-row__cue{color:var(--sf-faint);font-family:var(--sf-mono);font-size:12px;opacity:.5;transition:color .15s ease,opacity .15s ease,transform .15s ease}
  .landing-mount .sf-row:hover{background:rgba(232,125,13,.05);border-left-color:var(--sf-accent)}
  .landing-mount .sf-row:hover .sf-row__cue{color:var(--sf-warm);opacity:1;transform:translate(2px,-1px)}
  .landing-mount .sf-credit{display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px 20px;padding-top:18px;border-top:1px solid var(--sf-line);color:var(--sf-faint);font-family:var(--sf-mono);font-size:11px;letter-spacing:.04em}
  .landing-mount .sf-credit__stack{opacity:.85}
  .landing-mount .legal-modal{border:1px solid #4a4a4a;border-radius:4px;background:#1e1e1e;color:#d6d6d6;width:min(92vw,620px);padding:0;box-shadow:0 40px 90px -30px rgba(0,0,0,.6)}
  .landing-mount .legal-modal::backdrop{background:rgba(0,0,0,.55);backdrop-filter:blur(3px)}
  .landing-mount .legal-modal__head{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #2e2e2e;background:rgba(40,40,40,.55)}
  .landing-mount .legal-modal__head b{color:#f0f0f0;font-size:15px}
  .landing-mount .legal-modal__close{border:1px solid #3a3a3a;border-radius:2px;background:transparent;color:#a4a4a4;width:26px;height:26px;cursor:pointer;font-size:11px}
  .landing-mount .legal__body{padding:4px 18px 20px;max-height:62vh;overflow-y:auto}
  .landing-mount .legal__body h4{margin:15px 0 6px;color:#f0f0f0;font-size:13px}
  .landing-mount .legal__body p{margin:0 0 8px;color:#a4a4a4;font-size:12.5px;line-height:1.78}
  .landing-mount .legal__body a{color:#f39a35}
  .landing-mount .legal__date{margin:0;padding-top:10px;color:#858585;font-family:var(--sf-mono);font-size:9px;letter-spacing:.12em;text-transform:uppercase}
  @media (max-width:860px){
    .landing-mount .sf-main{grid-template-columns:1fr;gap:36px}
    .landing-mount .sf-row{grid-template-columns:minmax(0,1fr) auto}
    .landing-mount .sf-row__val{grid-column:1 / -1;white-space:normal}
    .landing-mount .sf-mail{min-width:0;width:100%}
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

  function renderLegalFromData(legal) {
    const product = legal.product_name || "";
    const email = legal.contact_email || "";
    const date = legal.effective_date || "";

    function block(doc) {
      return (doc.sections || [])
        .map((s) => {
          const h = pickI18n(s.heading, "zh");
          const b = pickI18n(s.body, "zh")
            .replace(/\{\{product_name\}\}/g, escapeHtml(product))
            .replace(/\{\{contact_email\}\}/g, escapeHtml(email));
          return `<h4>${escapeHtml(h)}</h4><p>${b}</p>`;
        })
        .join("");
    }

    const privacyTitle = pickI18n(legal.privacy && legal.privacy.title, "zh") || "隐私政策";
    const termsTitle = pickI18n(legal.terms && legal.terms.title, "zh") || "服务条款";
    const contactLine = `如需隐私相关协助，请联系 <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>。`;

    window.__legalHtml = `
      <dialog class="legal-modal" id="legal-privacy">
        <header class="legal-modal__head">
          <b>${escapeHtml(privacyTitle)}</b>
          <button type="button" class="legal-modal__close" aria-label="关闭">✕</button>
        </header>
        <div class="legal__body">
          ${block(legal.privacy || {})}
          <p>${contactLine}</p>
          <p class="legal__date">生效日期：${escapeHtml(date)}</p>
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
    lines.push("Email: " + (profile.email || ""));
    const location = pickI18n(profile.location, lang);
    if (location) lines.push("Location: " + location);
    if (profile.company) lines.push("Company: " + profile.company);
    lines.push("");
    lines.push("Links:");
    sortedByPriority(links.links || {}).forEach((l) => {
      lines.push("- " + (l.display_name || l.key) + ": " + l.url);
    });
    const methods = donateMethods(donate);
    if (methods.length) {
      lines.push("");
      lines.push("Support:");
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

  function mountInteractiveCards(cardConfig, lang) {
    if (typeof window.AuthorInfoCard !== "function" && !window.AuthorInfoCard) return;
    const API = window.AuthorInfoCard;
    if (!API || !API.mount) return;

    const options = {
      base: "skills/author-info/",
      assetBase: "skills/author-info/components/interactive-card/assets/",
      lang: lang === "en" ? "en" : "zh",
      dark: false,
    };

    try {
      API.mount("#about-me-btn", cardConfig, Object.assign({ mode: "popover" }, options));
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
      copyBtn.textContent = "已复制";
      setTimeout(() => {
        copyBtn.textContent = "复制 Markdown";
      }, 1500);
    } catch (_) {
      copyBtn.textContent = "复制失败";
    }
  });

  async function main() {
    const status = [];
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
      renderLegalFromData(legal || {});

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

      const lang = (navigator.language || "zh").toLowerCase().startsWith("zh") ? "zh" : "en";
      renderCard(profile, links, projects, donate, lang);
      renderLanding(profile, links, donate, lang, projects);
      renderTextCard(profile, links, projects, donate, lang);
      renderReadme(profile, links, projects, donate, lang);
      mountInteractiveCards(card, lang);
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
