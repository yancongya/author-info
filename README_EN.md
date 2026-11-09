# Author Info Skill

Agent Skill for storing and retrieving author information: name, bio, contact, social links, projects, and donate methods.

[![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

---

## The Problem

- Copy-pasting author contact into every README
- Landing / about pages need author + donate blocks
- Manual copies go stale and inconsistent

This skill keeps author facts in `data/*.json`. The agent renders from templates and **always reads the live JSON**.

---

## Features

- Query author basics, social links, and projects
- Emit README author section, landing contact module, plain-text card, donate block, full author card
- Guide updates to the data files (email, links, QR codes, etc.)

---

## Layout

```text
.                            # repo root = skill root (SKILL.md lives here)
├── SKILL.md                 # triggers + workflow
├── data/                    # canonical JSON (profile / links / donate / projects / card / legal / schema)
│   └── resources/           # avatar & payment QR images
├── templates/               # output templates (text-card / readme-author / landing-contact / ...)
├── components/              # author-info-sdk.js / parts/ / interactive-card/
├── locales/                 # zh-CN.json / en-US.json
├── demo/                    # optional static preview, not part of the skill payload
│   └── index.html / app.js / styles.css
└── README.md / README_EN.md / LICENSE / package.json
```

---

## Usage Guide

### 1. Get the skill

- Clone / fork this repo: **the repo root is the skill root** (it contains `SKILL.md`)
- Or link it with SkillDo `link-local` so edits propagate to every distributed Agent in real time
- Optional: link it with a skills installer such as [skills-npm](https://github.com/antfu/skills-npm) if that tool supports it

### 2. Edit your info

Edit the root `data/`:

| File | What to change |
|------|----------------|
| `profile.json` | name, bio, email, location, company, avatar |
| `links.json` | GitHub, Bilibili, Xiaohongshu, etc. |
| `donate.json` | Alipay, WeChat, Afdian, etc. |
| `projects.json` | featured projects |
| `card.json` | interactive card copy / cycle accounts / email segments |
| `legal.json` | privacy policy / terms of service copy |
| `resources/` | avatar and QR images |

Rules:

- Use **English snake_case** keys; put UI labels in `display_name`
- Do **not** duplicate the same URL across files
- No placeholders such as `your-username`; disable or delete unused donate methods
- Bump `last_updated` after edits

See `data/schema.json` for field details.

### 3. Install

The **whole repo directory is the skill root** (`SKILL.md` sits at the top level). Name that directory `author-info` and place it in a skills path:

| Host | Location (example) |
|------|--------------------|
| Claude Code (user) | `~/.claude/skills/author-info/` |
| Claude Code (project) | `<project>/.claude/skills/author-info/` |
| Cursor (user) | `~/.cursor/skills/author-info/` |
| Cursor (project) | `<project>/.cursor/skills/author-info/` |
| MiMo Desktop (user) | `~/.config/mimocode/skills/author-info/` |
| MiMo Desktop (project) | `<project>/.mimocode/skills/author-info/` |
| Windsurf / others | that host's skills directory + `author-info/` |

> The repo root is the skill root: `data/`, `templates/`, `components/`, `locales/` sit next to `SKILL.md`; `demo/` is only a preview and can be deleted.

On Windows the user home is usually `C:\Users\<you>\`. Some hosts also scan `%APPDATA%` config folders — follow that host's docs.

Image paths in JSON (e.g. `data/resources/avatar.webp`) resolve **relative to the skill root** (the folder that contains `SKILL.md`).

### 4. Use

Examples:

- "Get my author info"
- "What's the author's GitHub?"
- "Add an author section and donate block to the README"
- "Generate a landing-page contact module"
- "Generate a full author card"
- "How can I support the author?"
- "Update my Alipay QR code"

| User says | Agent does |
|-----------|------------|
| Get author basics | read `profile.json`, emit text card |
| Author GitHub? | read `links.json`, return that link |
| README author + donate | fill `templates/readme-author.md` |
| Landing contact module | fill `templates/landing-contact.html` (site footer) |
| How to donate | read `donate.json`, list `enabled: true` only |
| Full author intro | fill `templates/author-card.md` (dossier with projects) |
| Update Alipay QR | edit `donate.json` + replace image |
| Author projects? | read `projects.json` |

---

## Interactive author card

`components/interactive-card/` is the reusable navbar "About Me" card (hover expand, email-segment underlines, icon copy actions, social cycle, WeChat QR overlay).

```js
AuthorInfoCard.mount('#about-me-btn', config, {
  mode: 'popover',
  base: '/author-info/',
  assetBase: '/author-info/components/interactive-card/assets/',
  lang: 'zh'
});
```

See `data/card.json` and `templates/interactive-card-embed.md`. `demo/index.html` demos both popover and inline modes.

---

## Preview

A static demo lives at `demo/index.html` (author card / contact module). Serve the repo root with any static server:

```bash
npx serve .
# or
python -m http.server 8080   # open http://localhost:8080/demo/
```

The demo loads the root `data/` so you can sanity-check JSON edits. Top-right controls switch **language (zh/en)** and **theme (dark/light)**; all components re-render live.

---

## Current author (sample data)

Canonical values live in `data/`. Configured now:

- **Name**: 烟囱鸭
- **Bio**: An animator
- **Email**: 2655283737@qq.com
- **GitHub**: [yancongya](https://github.com/yancongya)

---

## 中文文档

见 [README.md](README.md)。

---

## License

MIT License © 2024 [Tycon](https://github.com/yancongya)
