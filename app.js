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
    const bio = pickI18n(profile.bio, lang);
    const location = pickI18n(profile.location, lang);
    const avatar = resolveAsset(profile.avatar || profile.avatar_fallback);
    const linkItems = sortedByPriority(links.links || {});
    const projectItems = sortedByPriority(projects.projects || {});
    const methods = donateMethods(donate);

    const linkChips = linkItems
      .map(
        (l) =>
          `<a class="chip" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
            l.display_name || l.key
          )}</a>`
      )
      .join("");

    const projectHtml = projectItems
      .map((p) => {
        const desc = pickI18n(p.description, lang);
        return `<li><a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
          p.name
        )}</a>${desc ? `<p>${escapeHtml(desc)}</p>` : ""}</li>`;
      })
      .join("");

    const donateHtml = methods
      .map((m) => {
        if (m.qrcode) {
          return `<figure class="donate-item"><img src="${escapeHtml(resolveAsset(m.qrcode))}" alt="${escapeHtml(
            m.display_name
          )} 收款码" width="120" height="120" /><figcaption>${escapeHtml(m.display_name)}</figcaption></figure>`;
        }
        return `<a class="chip" href="${escapeHtml(m.url || "#")}" target="_blank" rel="noopener noreferrer">${escapeHtml(
          m.display_name
        )}</a>`;
      })
      .join("");

    cardEl.innerHTML = `
      <div class="author-card__head">
        <img class="author-card__avatar" src="${escapeHtml(avatar)}" width="88" height="88" alt="${escapeHtml(name)}" />
        <div>
          <h3 class="author-card__name">${escapeHtml(name)}</h3>
          <p class="author-card__bio">${escapeHtml(bio)}</p>
        </div>
      </div>
      <div class="author-card__meta">
        <span>邮箱：<a href="mailto:${escapeHtml(profile.email || "")}">${escapeHtml(profile.email || "—")}</a></span>
        <span>所在地：${escapeHtml(location || "—")}</span>
        ${profile.company ? `<span>公司：${escapeHtml(profile.company)}</span>` : ""}
      </div>
      <div>
        <p class="subhead">链接</p>
        <div class="chip-row">${linkChips || "<span>暂无</span>"}</div>
      </div>
      <div>
        <p class="subhead">项目</p>
        <ul class="project-list">${projectHtml || "<li>暂无</li>"}</ul>
      </div>
      <div>
        <p class="subhead">支持作者</p>
        <div class="donate-row">${donateHtml || "<span>当前未开启打赏</span>"}</div>
      </div>
    `;
  }

  function renderLanding(profile, links, donate, lang) {
    const name = profile.name || "";
    const bio = pickI18n(profile.bio, lang);
    const location = pickI18n(profile.location, lang);
    const avatar = resolveAsset(profile.avatar || profile.avatar_fallback);
    const linkItems = sortedByPriority(links.links || {});
    const methods = donateMethods(donate);

    const linkHtml = linkItems
      .map(
        (l) =>
          `<a class="author-contact__link" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
            l.display_name || l.key
          )}</a>`
      )
      .join("");

    const qrHtml = methods
      .filter((m) => m.qrcode)
      .map(
        (m) =>
          `<figure class="author-contact__qr"><img src="${escapeHtml(
            resolveAsset(m.qrcode)
          )}" width="140" height="140" alt="${escapeHtml(m.display_name)} 收款码" /><figcaption>${escapeHtml(
            m.display_name
          )}</figcaption></figure>`
      )
      .join("");

    const urlHtml = methods
      .filter((m) => m.url && !m.qrcode)
      .map(
        (m) =>
          `<li><a href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
            m.display_name
          )}</a></li>`
      )
      .join("");

    landingEl.innerHTML = `
<section class="author-contact" id="author">
  <div class="author-contact__identity">
    <img class="author-contact__avatar" src="${escapeHtml(avatar)}" width="96" height="96" alt="${escapeHtml(name)}" />
    <div class="author-contact__text">
      <h2 class="author-contact__name">${escapeHtml(name)}</h2>
      <p class="author-contact__bio">${escapeHtml(bio)}</p>
      <p class="author-contact__meta">
        <a class="author-contact__email" href="mailto:${escapeHtml(profile.email || "")}">${escapeHtml(
      profile.email || ""
    )}</a>
        <span class="author-contact__loc">${escapeHtml(location)}</span>
      </p>
    </div>
  </div>
  <nav class="author-contact__links" aria-label="作者链接">${linkHtml}</nav>
  ${
    qrHtml || urlHtml
      ? `<div class="author-contact__donate">
      <h3 class="author-contact__donate-title">支持作者</h3>
      <div class="author-contact__donate-row">${qrHtml}</div>
      <ul class="author-contact__donate-links">${urlHtml}</ul>
    </div>`
      : ""
  }
</section>
<style>
  .author-contact{font-family:var(--sans);color:var(--ink);max-width:40rem;padding:1.25rem;border:1px solid var(--line);border-radius:12px;background:var(--bg)}
  .author-contact__identity{display:flex;gap:1rem;align-items:center}
  .author-contact__avatar{border-radius:50%;object-fit:cover;background:#fff;border:1px solid var(--line)}
  .author-contact__name{margin:0 0 .25rem;font-size:1.25rem}
  .author-contact__bio{margin:0 0 .35rem;color:var(--muted)}
  .author-contact__meta{margin:0;font-size:.9rem;color:var(--muted);display:flex;flex-wrap:wrap;gap:.75rem}
  .author-contact__email{color:var(--accent)}
  .author-contact__links{display:flex;flex-wrap:wrap;gap:.5rem;margin:1rem 0}
  .author-contact__link{padding:.35rem .75rem;border:1px solid var(--line);border-radius:999px;text-decoration:none;color:inherit;font-size:.9rem;background:#fff}
  .author-contact__link:hover{border-color:var(--accent);color:var(--accent)}
  .author-contact__donate-title{margin:0 0 .5rem;font-size:1rem}
  .author-contact__donate-row{display:flex;flex-wrap:wrap;gap:1rem}
  .author-contact__qr{margin:0;text-align:center}
  .author-contact__qr img{border-radius:8px;border:1px solid var(--line);background:#fff}
  .author-contact__qr figcaption{font-size:.85rem;color:var(--muted);margin-top:.25rem}
  .author-contact__donate-links{margin:.75rem 0 0;padding-left:1.1rem}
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
