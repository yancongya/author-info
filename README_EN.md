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
skills/author-info/
├── SKILL.md                 # triggers + workflow
├── locales/                 # MiMo Desktop Plugins copy
│   ├── zh-CN.json
│   └── en-US.json
├── data/
│   ├── profile.json         # name, bio, email, location, avatar
│   ├── links.json           # social / product links (canonical URLs)
│   ├── donate.json          # donate methods (enabled + priority)
│   ├── projects.json        # featured projects
│   ├── schema.json          # field docs / validation notes
│   └── resources/           # avatar & payment QR images
└── templates/
    ├── text-card.md
    ├── readme-author.md
    ├── donate-block.md
    ├── landing-contact.html
    └── author-card.md
```

---

## Usage Guide

### 1. Get the skill

- Clone / fork this repo, or copy only `skills/author-info/`
- Optional: link it with a skills installer such as [skills-npm](https://github.com/antfu/skills-npm) if that tool supports it

### 2. Edit your info

Edit `skills/author-info/data/`:

| File | What to change |
|------|----------------|
| `profile.json` | name, bio, email, location, company, avatar |
| `links.json` | GitHub, Bilibili, Xiaohongshu, etc. |
| `donate.json` | Alipay, WeChat, Afdian, etc. |
| `projects.json` | featured projects |
| `resources/` | avatar and QR images |

Rules:

- Use **English snake_case** keys; put UI labels in `display_name`
- Do **not** duplicate the same URL across files
- No placeholders such as `your-username`; disable or delete unused donate methods
- Bump `last_updated` after edits

See `data/schema.json` for field details.

### 3. Install

Copy the **`author-info` folder** (not the whole repo) into a skills path; keep the directory name `author-info`:

| Host | Location (example) |
|------|--------------------|
| Claude Code (user) | `~/.claude/skills/author-info/` |
| Claude Code (project) | `<project>/.claude/skills/author-info/` |
| Cursor (user) | `~/.cursor/skills/author-info/` |
| Cursor (project) | `<project>/.cursor/skills/author-info/` |
| MiMo Desktop (user) | `~/.config/mimocode/skills/author-info/` |
| MiMo Desktop (project) | `<project>/.mimocode/skills/author-info/` |
| Windsurf / others | that host's skills directory + `author-info/` |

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
| Landing contact module | fill `templates/landing-contact.html` |
| How to donate | read `donate.json`, list `enabled: true` only |
| Full author intro | fill `templates/author-card.md` |
| Update Alipay QR | edit `donate.json` + replace image |
| Author projects? | read `projects.json` |

---

## Preview

A static demo lives at repo-root `index.html` (author card / contact module). Serve the folder with any static server:

```bash
npx serve .
# or
python -m http.server 8080
```

The demo loads `skills/author-info/data/` so you can sanity-check JSON edits.

---

## Current author (sample data)

Canonical values live in `skills/author-info/data/`. Configured now:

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
