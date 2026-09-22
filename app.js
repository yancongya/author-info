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
    const linkItems = sortedByPriority(links.links || {});
    const projectItems = sortedByPriority((projects && projects.projects) || {});
    const methods = donateMethods(donate);
    const logoLetter = (name || "?").trim().charAt(0) || "?";
    const year = String(new Date().getFullYear());
    const role = profile.company || (lang === "en" ? "Author" : "作者");
    const tagline = lang === "en" ? "Author info, one JSON away." : "作者信息，一份 JSON 就够。";
    const note =
      lang === "en"
        ? "Sourced from data/*.json · update those files, not chat memory."
        : "信息以 data/*.json 为准 · 改数据文件，而不是对话记录。";
    const stack = "author-info skill · JSON · templates";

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
          `<a class="foot-link" href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer"><span>${escapeHtml(
            item.label
          )}</span><i aria-hidden="true">↗</i></a>`
      )
      .join("");

    const contactLinks = [
      `<button type="button" class="foot-link" data-legal-open="legal-privacy">隐私政策</button>`,
      `<button type="button" class="foot-link" data-legal-open="legal-terms">服务条款</button>`,
      `<a class="foot-link" href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`,
    ];
    methods
      .filter((m) => m.url && !m.qrcode)
      .forEach((m) => {
        contactLinks.push(
          `<a class="foot-link" href="${escapeHtml(m.url)}" target="_blank" rel="noreferrer"><span>${escapeHtml(
            m.display_name
          )}</span><i aria-hidden="true">↗</i></a>`
        );
      });

    const qrOnly = methods.filter((m) => m.qrcode && !m.url)[0];
    const supportNote = qrOnly
      ? `<p class="foot-support">扫码支持 · ${escapeHtml(qrOnly.display_name)}</p>`
      : "";

    landingEl.innerHTML = `
<footer class="site-foot" id="contact">
  <div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand">
        <div class="foot-brand__head">
          <span class="foot-logo" aria-hidden="true">
            <svg class="foot-logo__mark" viewBox="0 0 32 32">
              <defs>
                <linearGradient id="footMark" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#F39A35"></stop>
                  <stop offset="100%" stop-color="#E87D0D"></stop>
                </linearGradient>
              </defs>
              <rect x="1.5" y="1.5" width="29" height="29" rx="8" fill="url(#footMark)"></rect>
              <text x="16" y="21" text-anchor="middle" font-size="14" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">${escapeHtml(
                logoLetter
              )}</text>
            </svg>
          </span>
          <div class="foot-brand__title">
            <strong>${escapeHtml(name)}</strong>
            <span class="foot-brand__role">${escapeHtml(role)}</span>
          </div>
        </div>
        <p class="foot-brand__lead">${escapeHtml(bio)}<br>${escapeHtml(tagline)}</p>
        <p class="foot-dim">${escapeHtml(note)}</p>
      </div>
      <nav class="foot-col" aria-label="探索">
        <b>探索</b>
        <div class="foot-col__list">${explore}</div>
      </nav>
      <nav class="foot-col" aria-label="法律与联系">
        <b>法律与联系</b>
        <div class="foot-col__list">${contactLinks.join("")}</div>
        ${supportNote}
      </nav>
    </div>
    <div class="foot-bar">
      <span>© ${escapeHtml(year)} ${escapeHtml(name)}. All rights reserved.</span>
      <span class="mono">Built with ${escapeHtml(stack)}</span>
    </div>
  </div>
</footer>
<div class="legal-modals">${window.__legalHtml || ""}</div>
<style>
  .landing-mount .site-foot{
    --bp-band-deep:#101010;--bp-border:#2a2a2a;--bp-accent:#e87d0d;--bp-accent-warm:#f39a35;
    --bp-accent-edge:#76501f;--bp-ink-bright:#f3f3f3;--bp-muted:#a8a8a8;--bp-faint:#6f6f6f;
    --bp-mono:ui-monospace,SFMono-Regular,Menlo,"Cascadia Mono",monospace;
    padding:42px 0 28px;border-top:2px solid var(--bp-accent-edge);border-radius:0 0 12px 12px;
    background:radial-gradient(ellipse 55% 70% at 8% 0%, rgba(232,125,13,.07), transparent 55%), #101010;
    color:var(--bp-faint);font-family:var(--sans);font-size:13px;line-height:1.7;
  }
  .landing-mount .site-foot .wrap{width:100%;margin-inline:auto;padding:0 22px}
  .landing-mount .site-foot p{margin:0 0 10px}
  .landing-mount .foot-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,.9fr) minmax(0,1fr);gap:48px 40px;padding:8px 0 28px;align-items:start}
  .landing-mount .foot-brand__head{display:flex;align-items:center;gap:12px;margin-bottom:16px}
  .landing-mount .foot-logo{display:inline-grid;place-items:center}
  .landing-mount .foot-logo__mark{width:36px;height:36px;display:block;filter:drop-shadow(0 6px 14px rgba(232,125,13,.25))}
  .landing-mount .foot-brand__title{display:flex;flex-direction:column;gap:2px;min-width:0}
  .landing-mount .foot-brand__title strong{color:var(--bp-ink-bright);font-size:16px;font-weight:700;letter-spacing:-.01em;line-height:1.2}
  .landing-mount .foot-brand__role{color:var(--bp-accent-warm);font-family:var(--bp-mono);font-size:10px;letter-spacing:.12em;text-transform:uppercase}
  .landing-mount .foot-brand__lead{margin:0 0 12px;max-width:36ch;color:var(--bp-muted);font-size:13.5px;line-height:1.75}
  .landing-mount .foot-dim{margin:0;padding-left:12px;border-left:2px solid var(--bp-accent-edge);color:var(--bp-faint);font-size:12px;line-height:1.65;max-width:40ch}
  .landing-mount .foot-col{display:flex;flex-direction:column;gap:12px;min-width:0}
  .landing-mount .foot-col>b{color:var(--bp-ink-bright);font-family:var(--bp-mono);font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase}
  .landing-mount .foot-col__list{display:flex;flex-direction:column;gap:2px}
  .landing-mount .foot-link{display:inline-flex;align-items:center;justify-content:space-between;gap:12px;width:100%;max-width:18rem;border:0;border-radius:4px;background:transparent;padding:7px 8px;margin:0 -8px;color:var(--bp-muted);font:inherit;font-size:13.5px;text-align:left;text-decoration:none;cursor:pointer;transition:color .15s ease,background-color .15s ease}
  .landing-mount .foot-link i{font-style:normal;font-family:var(--bp-mono);font-size:11px;color:var(--bp-faint);opacity:.55;transition:color .15s ease,opacity .15s ease,transform .15s ease}
  .landing-mount .foot-link:hover{color:var(--bp-ink-bright);background:rgba(232,125,13,.06)}
  .landing-mount .foot-link:hover i{color:var(--bp-accent-warm);opacity:1;transform:translate(1px,-1px)}
  .landing-mount .foot-support{margin:4px 0 0;color:var(--bp-faint);font-family:var(--bp-mono);font-size:11px}
  .landing-mount .foot-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:18px 0 8px;border-top:1px solid var(--bp-border);color:var(--bp-faint);font-size:12.5px}
  .landing-mount .foot-bar .mono{font-family:var(--bp-mono);font-size:11.5px;letter-spacing:.02em}
  .landing-mount .legal-modal{border:1px solid #4a4a4a;border-radius:4px;background:#1e1e1e;color:#d6d6d6;width:min(92vw,620px);padding:0;box-shadow:0 40px 90px -30px rgba(0,0,0,.6)}
  .landing-mount .legal-modal::backdrop{background:rgba(0,0,0,.55);backdrop-filter:blur(3px)}
  .landing-mount .legal-modal__head{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #2e2e2e;background:rgba(40,40,40,.55)}
  .landing-mount .legal-modal__head b{color:#f0f0f0;font-size:15px}
  .landing-mount .legal-modal__close{border:1px solid #3a3a3a;border-radius:2px;background:transparent;color:#a4a4a4;width:26px;height:26px;cursor:pointer;font-size:11px}
  .landing-mount .legal-modal__close:hover{color:#f0f0f0;border-color:#4a4a4a}
  .landing-mount .legal__body{padding:4px 18px 20px;max-height:62vh;overflow-y:auto}
  .landing-mount .legal__body h4{margin:15px 0 6px;color:#f0f0f0;font-size:13px;font-weight:600}
  .landing-mount .legal__body p{margin:0 0 8px;color:#a4a4a4;font-size:12.5px;line-height:1.78}
  .landing-mount .legal__body a{color:#f39a35}
  .landing-mount .legal__date{margin:0;padding-top:10px;color:#858585;font-family:var(--bp-mono);font-size:9px;letter-spacing:.12em;text-transform:uppercase}
  @media (max-width:860px){
    .landing-mount .foot-grid{grid-template-columns:minmax(0,1fr);gap:28px;padding:4px 0 22px}
    .landing-mount .foot-link{max-width:none}
    .landing-mount .foot-bar{flex-direction:column;align-items:flex-start;gap:6px}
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
