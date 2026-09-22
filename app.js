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

  function renderLanding(profile, links, donate, lang) {
    const name = profile.name || "";
    const bio = pickI18n(profile.bio, lang);
    const email = profile.email || "";
    const linkItems = sortedByPriority(links.links || {});
    const methods = donateMethods(donate);

    const channels = linkItems
      .map(
        (l) =>
          `<li><a class="bp-channel" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">
            <span class="bp-channel__key">${escapeHtml(l.display_name || l.key)}</span>
            <span class="bp-channel__val">${escapeHtml(l.url)}</span>
          </a></li>`
      )
      .join("");

    const sponsorUrl = methods.filter((m) => m.url && !m.qrcode)[0];
    const sponsorQr = methods.filter((m) => m.qrcode)[0];
    let supportHtml = "";
    if (sponsorUrl) {
      supportHtml = `<a href="${escapeHtml(sponsorUrl.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
        sponsorUrl.display_name
      )} →</a>`;
    } else if (sponsorQr) {
      supportHtml = `<span class="bp-support__qr">扫码支持 · ${escapeHtml(sponsorQr.display_name)}</span>`;
    }

    landingEl.innerHTML = `
<section class="bp-contact" id="contact" aria-labelledby="bp-contact-title">
  <header class="bp-contact__chrome">
    <span class="bp-contact__dots" aria-hidden="true"><i></i><i></i><i></i></span>
    <span class="bp-contact__index">CONTACT</span>
    <span class="bp-contact__name">author-info</span>
    <em class="bp-contact__tag">LANDING BAND</em>
  </header>
  <div class="bp-contact__body">
    <div class="bp-contact__copy">
      <p class="bp-eyebrow">Get in touch</p>
      <h2 id="bp-contact-title">和 <em>${escapeHtml(name)}</em> 聊聊</h2>
      <p class="bp-lead">${escapeHtml(bio)}</p>
      <div class="bp-actions">
        <a class="bp-btn bp-btn--primary" href="mailto:${escapeHtml(email)}">发邮件</a>
        <a class="bp-btn" href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>
      </div>
    </div>
    <aside class="bp-contact__side" aria-label="社交与支持">
      <p class="bp-side__label">Channels</p>
      <ul class="bp-channels">${channels}</ul>
      ${
        supportHtml
          ? `<p class="bp-side__label">Support</p><p class="bp-support">${supportHtml}</p>`
          : ""
      }
    </aside>
  </div>
  <footer class="bp-contact__foot">
    <p class="mono">${escapeHtml(name)} · ${escapeHtml(email)}</p>
    <p class="bp-contact__note">原始工程，不出本机 · 以 data/*.json 为准</p>
  </footer>
</section>
<style>
  .bp-contact{--bp-bg-deep:#0f0f0f;--bp-bg:#151515;--bp-panel:#1e1e1e;--bp-border:#2e2e2e;--bp-border-strong:#4a4a4a;
    --bp-ink:#d6d6d6;--bp-ink-bright:#f0f0f0;--bp-muted:#a4a4a4;--bp-faint:#858585;
    --bp-accent:#e87d0d;--bp-accent-warm:#f39a35;--bp-radius:4px;
    --bp-mono:ui-monospace,SFMono-Regular,Menlo,"Cascadia Mono",monospace;
    font-family:var(--sans);color:var(--bp-ink);background:var(--bp-bg-deep);
    border:1px solid var(--bp-border);border-radius:var(--bp-radius);overflow:hidden}
  .bp-contact__chrome{display:flex;align-items:center;gap:12px;padding:11px 20px;border-bottom:1px solid var(--bp-border);background:rgba(40,40,40,.55);user-select:none}
  .bp-contact__dots{display:inline-flex;gap:4px;margin-right:4px}
  .bp-contact__dots i{width:7px;height:7px;border-radius:2px;background:#3d3d3d}
  .bp-contact__dots i:first-child{background:var(--bp-accent)}
  .bp-contact__index{color:var(--bp-accent);font-family:var(--bp-mono);font-size:10px;letter-spacing:.14em}
  .bp-contact__name{color:var(--bp-ink-bright);font-size:12.5px;font-weight:600}
  .bp-contact__tag{margin-left:auto;color:var(--bp-faint);font-family:var(--bp-mono);font-size:9px;font-style:normal;letter-spacing:.12em;text-transform:uppercase}
  .bp-contact__body{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:28px 36px;padding:32px 28px 28px}
  .bp-eyebrow{display:flex;align-items:center;gap:12px;margin:0 0 14px;color:var(--bp-faint);font-family:var(--bp-mono);font-size:10px;letter-spacing:.2em;text-transform:uppercase}
  .bp-eyebrow::before{content:"";width:22px;height:1px;background:var(--bp-accent)}
  .bp-contact h2{margin:0 0 14px;color:var(--bp-ink-bright);font-size:clamp(1.5rem,2.4vw,2rem);font-weight:700;line-height:1.22;letter-spacing:-.022em}
  .bp-contact h2 em{font-style:normal;color:var(--bp-accent)}
  .bp-lead{margin:0 0 24px;max-width:42ch;color:var(--bp-muted);font-size:15px;line-height:1.68}
  .bp-actions{display:flex;flex-wrap:wrap;gap:10px}
  .bp-btn{display:inline-flex;align-items:center;height:42px;padding:0 20px;border:1px solid var(--bp-border-strong);border-radius:var(--bp-radius);background:#1a1a1a;color:var(--bp-ink);font-size:14px;text-decoration:none;transition:background-color .18s ease,border-color .18s ease,transform .18s ease}
  .bp-btn:hover{background:#1b1b1b;border-color:#5c5c5c;transform:translateY(-1px)}
  .bp-btn--primary{border-color:var(--bp-accent);background:var(--bp-accent);color:#fff;font-weight:600}
  .bp-btn--primary:hover{background:#f08a1a;border-color:#f08a1a}
  .bp-contact__side{min-width:0;padding:18px;border:1px solid var(--bp-border);border-radius:var(--bp-radius);background:var(--bp-panel)}
  .bp-side__label{margin:0 0 12px;color:var(--bp-faint);font-family:var(--bp-mono);font-size:9px;letter-spacing:.14em;text-transform:uppercase}
  .bp-side__label+.bp-side__label,.bp-support{margin-top:18px}
  .bp-channels{list-style:none;margin:0;padding:0;display:grid;gap:1px;background:var(--bp-border);border:1px solid var(--bp-border);border-radius:var(--bp-radius);overflow:hidden}
  .bp-channel{display:grid;grid-template-columns:5.5rem minmax(0,1fr);gap:10px;align-items:baseline;padding:10px 12px;background:var(--bp-bg);color:inherit;text-decoration:none;font-family:var(--bp-mono);font-size:11px}
  .bp-channel:hover{background:#1b1b1b}
  .bp-channel__key{color:var(--bp-accent-warm)}
  .bp-channel__val{color:var(--bp-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bp-support{margin:0;font-family:var(--bp-mono);font-size:12px}
  .bp-support a{color:var(--bp-accent-warm);text-decoration:none}
  .bp-support__qr{color:var(--bp-faint)}
  .bp-contact__foot{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 16px;padding:14px 20px 18px;border-top:1px solid var(--bp-border);color:var(--bp-faint);font-size:12px}
  .bp-contact__foot .mono{margin:0;font-family:var(--bp-mono);font-size:11px}
  .bp-contact__note{margin:0}
  @media (max-width:720px){
    .bp-contact__body{grid-template-columns:1fr;padding:24px 18px}
    .bp-actions{flex-direction:column}
    .bp-btn{justify-content:center}
    .bp-contact__tag{display:none}
  }
</style>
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
      const [profile, links, donate, projects, card] = await Promise.all([
        loadJson("profile.json"),
        loadJson("links.json"),
        loadJson("donate.json"),
        loadJson("projects.json"),
        loadJson("card.json"),
      ]);

      const files = [
        ["profile.json", profile],
        ["links.json", links],
        ["donate.json", donate],
        ["projects.json", projects],
        ["card.json", card],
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
      renderLanding(profile, links, donate, lang);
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
