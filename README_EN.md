# Author Info Skill

Agent Skill for storing and retrieving author information: name, bio, contact, social links, projects, donate methods, and privacy / terms copy.

[![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

---

## Design Principles

**The manifest is the entry point; JSON holds facts, Markdown holds long-form content, specs are the output contract, blueprints are optional structure, visuals follow the host project.**

- `manifest.json`: single entry point for datasets, long-form content, specs, blueprints, components, and preview views;
- `data/*.json`: author facts and bindings (`@ref` / `link_ref` / `donate_ref`), maintained in one place;
- `data/content/*.md`: bio, project descriptions, legal copy;
- `specs/*.md`: what each output must contain, plus semantics and acceptance criteria;
- `blueprints/*.md`: optional block/slot references without visuals;
- `components/`: **admission-based reusable interactive components** — only UI whose behavior is too complex to capture in prose; currently the navbar author-info popover.

There are **no fixed footer, author-card, legal-modal, or Markdown templates**. Those outputs are generated from `specs/` so one visual template does not constrain every site. `blueprints/` only describes structure, never colors, fonts, or CSS. Read `specs/components.md` before adding an interactive component.

### Why no fixed templates

A fixed footer or card template locks colors, typography, spacing, and DOM structure together; adopting it into another project means fighting its styles first. This skill fixes **information and constraints**, not **layout**:

- What a footer must contain, how it is labeled, how to verify it → `specs/footer.md` (structure: `blueprints/footer.md`)
- What an author dossier must include → `specs/author-card.md` (structure: `blueprints/author-card.md`)
- Field order for README / plain text / donate → the matching spec
- The interactive card stays a reusable component because its interaction and design are specific (admission rules: `specs/components.md`)

---

## Features

- Query author basics, social links, and projects
- Generate README author sections, landing-page footers, plain-text cards, donate blocks, and full author dossiers from specs
- Generate privacy / terms dialogs from specs
- Reuse admitted interactive components (currently the navbar author card)
- Admit new reusable interactive components via `specs/components.md`
- Guide updates to the data files (email, links, QR codes, etc.)

---

## Layout

```text
.                            # repo root = skill root (SKILL.md lives here)
├── SKILL.md                 # triggers + workflow
├── manifest.json            # entry point: datasets / content / specs / blueprints / components
├── data/                    # canonical JSON
│   ├── profile.json / site.json / links.json / donate.json
│   ├── projects.json        # index: link_ref + content
│   ├── card.json / legal.json
│   ├── schemas/             # per-dataset JSON Schema (shared defs in common.json)
│   ├── content/             # long-form Markdown (projects/*.md, legal/*.md reserved)
│   └── resources/           # avatar & payment QR images
├── specs/                   # output contracts: required info / semantics / a11y / acceptance
│   ├── components.md        # component admission rules
│   ├── footer.md
│   ├── author-card.md
│   ├── interactive-card.md
│   ├── legal-modals.md
│   ├── readme-author.md
│   ├── text-card.md
│   └── donate-block.md
├── blueprints/              # structure only: blocks / slots / required fields
├── components/
│   ├── README.md            # component registry + how to add one
│   └── interactive-card/    # current admitted component (navbar About Me popover)
├── locales/                 # zh-CN.json / en-US.json
├── preview/                 # local preview console (dev-only, not distributed)
│   ├── lib/                 # SDK layers: core / refs / content / texts / api
│   └── parts/               # preview panels
├── webui/                   # local data studio (dev-only, not distributed)
│   ├── lib/                 # HTTP wrapper + dataset meta / path helpers
│   └── preview-frame.html   # live preview iframe reusing preview/
├── scripts/                 # checks, tests, local server
│   └── lib/                 # schema validator, data rules, structure checks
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
| `site.json` | brand / product / domain / site contacts / tagline |
| `links.json` | GitHub, Bilibili, Xiaohongshu, etc. |
| `donate.json` | Alipay, WeChat, Afdian, etc. |
| `projects.json` | featured project index; long copy in `content/projects/*.md` |
| `card.json` | interactive card copy / cycle accounts / email segments (use `@ref`) |
| `legal.json` | privacy policy / terms of service copy |
| `resources/` | avatar and QR images |

Rules:

- Use **English snake_case** keys; put UI labels in `display_name`
- Do **not** duplicate the same URL across files; use `@ref` / `link_ref` / `donate_ref` to point at the canonical source
- No placeholders such as `your-username`; disable or delete unused donate methods
- Bump `last_updated` after edits

See `data/schemas/` for field details and `components/interactive-card/card.schema.json` for card config.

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

On Windows the user home is usually `C:\Users\<you>\`. Some hosts also scan `%APPDATA%` config folders — follow that host's docs.

Image paths in JSON (e.g. `data/resources/avatar.webp`) resolve **relative to the skill root** (the folder that contains `SKILL.md`).

### 4. Use

Examples:

- "Get my author info"
- "What's the author's GitHub?"
- "Add an author section and donate block to the README"
- "Generate a landing-page contact module"
- "Design a footer that matches my site"
- "Generate a full author card"
- "How can I support the author?"
- "Update my Alipay QR code"

| User says | Agent does |
|-----------|------------|
| Get author basics | read `profile.json`, follow `specs/text-card.md` |
| Author GitHub? | read `links.json`, return that link |
| README author + donate | data + `specs/readme-author.md`, generate Markdown |
| Landing contact module | data + `specs/footer.md`, design for the site |
| Design a new footer | only `specs/footer.md` + data, follow the host design system |
| How to donate | read `donate.json`, list `enabled: true` only |
| Full author intro | data + `specs/author-card.md` |
| Add a behavior-heavy reusable component | read `specs/components.md`, then create `components/<name>/` + `specs/<name>.md` |
| Update Alipay QR | edit `donate.json` + replace image |
| Author projects? | read `projects.json` |

---

## Output Contracts (specs)

| Contract | Output | Key constraints |
|----------|--------|-----------------|
| `components.md` | Component admission (meta) | behavior-heavy only; visual-only stays generated |
| `footer.md` | Site footer | brand / explore / legal & contact / donate / copyright; contrast, mobile, keyboard |
| `author-card.md` | Author dossier | identity / bio / facts / links / projects / donate / source |
| `interactive-card.md` | Navbar About Me popover | interaction, copy feedback, Esc, touch, a11y |
| `legal-modals.md` | Privacy / terms | native dialog, focus, scrolling, real copy |
| `readme-author.md` | README author section | field order, image paths, enabled donate only |
| `text-card.md` | Plain-text card | only non-empty fields |
| `donate-block.md` | Donate block | enabled + priority, scannable QR |

Every spec includes an acceptance checklist; run it after generating web output.

---

## Checks

`npm run check` is the executable gate; run it after editing `data/`, `specs/`, or `components/`:

| Command | What it checks |
|---------|----------------|
| `npm run check:structure` | required files, JSON parsing, image paths, watermarks, doc paths, component folders |
| `npm run check:data` | schema types / required fields, dates, URLs, unique priorities, donate usability, card copy sync |
| `npm run check:specs` | each contract has a title and acceptance checklist, is indexed, and SKILL references resolve |

```bash
npm run check
```

---

## Reusable components

`components/` is admission-based: it only holds components whose interaction or behavior is too complex to capture in prose; rules live in `specs/components.md`. Currently registered: `interactive-card` (navbar "About Me" card: hover expand, email-segment underlines, icon copy actions, social cycle, WeChat QR overlay).

```js
AuthorInfoCard.mount('#about-me-btn', config, {
  mode: 'popover',
  base: '/author-info/',
  assetBase: '/author-info/components/interactive-card/assets/',
  lang: 'zh'
});
```

`config` comes from `data/card.json`. See `components/interactive-card/README.md` for integration, and `specs/interactive-card.md` for acceptance.

To add an interactive component: pass the admission criteria in `specs/components.md`, then follow `components/README.md` to create the folder, spec, and registry entry; `npm run check` validates the structure.

---

## Preview & editing

The local preview console lives in `preview/` and the data studio in `webui/`. Both are maintainer-only tools for inspecting / editing `data/` — **not output templates, and not distributed with the skill**.

```bash
python scripts/serve.py 8099
# preview http://127.0.0.1:8099/preview/index.html
# edit    http://127.0.0.1:8099/webui/index.html
```

The preview has overview, interactive card, author dossier, footer, text, README, and data-status panels, with zh / EN and dark / light toggles. Panels read `data/*.json` live; the SDK layers live in `preview/lib/` and panels in `preview/parts/` — both are preview-only and should not be copied into host projects.

The studio loads every dataset from `manifest.datasets` and edits the preview canvas directly: double-click text to change it, click the avatar / QR codes to replace images, then save back to `data/*.json`. Use the raw-JSON drawer for adding or removing entries. Saving can run `node scripts/validate-data.mjs`. The write API only accepts local origins and manifest-declared files. See `webui/README.md`.

The component example still lives at `components/interactive-card/interactive-card.html`.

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
