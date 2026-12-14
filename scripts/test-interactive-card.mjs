import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const CARD_JS = fs.readFileSync(path.join(ROOT, "components/interactive-card/interactive-card.js"), "utf8");
const CARD_CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, "data/card.json"), "utf8"));

function createMockDom() {
  const docListeners = new Map();

  function makeClassList(el) {
    const set = new Set();
    return {
      add: (...cls) => cls.forEach((c) => set.add(c)),
      remove: (...cls) => cls.forEach((c) => set.delete(c)),
      toggle: (c, force) => (force === undefined ? (set.has(c) ? (set.delete(c), false) : (set.add(c), true)) : (force ? set.add(c) : set.delete(c), force)),
      contains: (c) => set.has(c),
      toString: () => [...set].join(" "),
    };
  }

  function createElement(tag) {
    const listeners = new Map();
    const attrs = new Map();
    const el = {
      tagName: tag.toUpperCase(),
      children: [],
      style: {},
      dataset: {},
      textContent: "",
      innerHTML: "",
      parentNode: null,
      classList: null,
      set className(val) {
        this._className = val;
        String(val || "")
          .split(/\s+/)
          .filter(Boolean)
          .forEach((c) => this.classList.add(c));
      },
      get className() {
        return this.classList.toString();
      },
      setAttribute(k, v) {
        attrs.set(k, String(v));
      },
      getAttribute(k) {
        return attrs.has(k) ? attrs.get(k) : null;
      },
      hasAttribute(k) {
        return attrs.has(k);
      },
      removeAttribute(k) {
        attrs.delete(k);
      },
      appendChild(child) {
        child.parentNode = this;
        this.children.push(child);
        return child;
      },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx >= 0) {
          this.children.splice(idx, 1);
          child.parentNode = null;
        }
        return child;
      },
      remove() {
        if (this.parentNode) this.parentNode.removeChild(this);
      },
      contains(target) {
        if (target === this) return true;
        return this.children.some((c) => c.contains(target));
      },
      querySelector() {
        return null;
      },
      querySelectorAll() {
        return [];
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(fn);
      },
      removeEventListener(type, fn) {
        listeners.get(type)?.delete(fn);
      },
      dispatchEvent(evt) {
        listeners.get(evt.type)?.forEach((fn) => fn(evt));
      },
      focus() {},
      select() {},
      setSelectionRange() {},
      getBoundingClientRect() {
        return { top: 0, left: 0, right: 100, bottom: 32, width: 100, height: 32 };
      },
    };
    el.classList = makeClassList(el);
    return el;
  }

  const body = createElement("body");
  const host = createElement("div");
  host.id = "card-host";
  body.appendChild(host);

  const document = {
    body,
    documentElement: { lang: "zh-CN", clientWidth: 1280, clientHeight: 800 },
    createElement,
    querySelector: (sel) => (sel === "#card-host" ? host : null),
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      docListeners.get(type)?.delete(fn);
    },
    execCommand: () => true,
  };

  const windowObj = {
    document,
    navigator: { language: "zh-CN" },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener() {},
    removeEventListener() {},
    requestAnimationFrame: (cb) => setTimeout(cb, 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
    setTimeout,
    clearTimeout,
    Image: function () {},
  };

  return { windowObj, document, host, docListeners };
}

function loadCard(windowObj) {
  const context = vm.createContext({
    window: windowObj,
    document: windowObj.document,
    navigator: windowObj.navigator,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    setTimeout,
    clearTimeout,
    Promise,
  });
  vm.runInContext(CARD_JS, context);
  return context.window.AuthorInfoCard;
}

test("AuthorInfoCard.mount throws when target is not found", () => {
  const { windowObj } = createMockDom();
  const AuthorInfoCard = loadCard(windowObj);
  assert.throws(() => AuthorInfoCard.mount("#missing", CARD_CONFIG), /target not found/);
});

test("AuthorInfoCard inline mode mounts, switches theme, and cleans up on destroy", () => {
  const { windowObj, host } = createMockDom();
  const AuthorInfoCard = loadCard(windowObj);

  const api = AuthorInfoCard.mount(host, CARD_CONFIG, { mode: "inline", lang: "zh", dark: false });
  assert.equal(api.mode, "inline");
  assert.equal(api.isOpen(), true);
  assert.ok(host.children.length > 0);

  assert.doesNotThrow(() => api.setTheme(true));
  assert.doesNotThrow(() => api.setTheme(false));

  api.destroy();
  assert.equal(host.children.length, 0);
});

test("AuthorInfoCard popover mode toggles open/close and removes document listeners on destroy", () => {
  const { windowObj, host, docListeners } = createMockDom();
  const AuthorInfoCard = loadCard(windowObj);

  const api = AuthorInfoCard.mount(host, CARD_CONFIG, { mode: "popover", lang: "en" });
  assert.equal(api.mode, "popover");
  assert.equal(api.isOpen(), false);

  api.open();
  assert.equal(api.isOpen(), true);

  api.close();
  assert.equal(api.isOpen(), false);

  api.toggle();
  assert.equal(api.isOpen(), true);

  api.destroy();
  for (const set of docListeners.values()) {
    assert.equal(set.size, 0);
  }
});

const DATA = {
  profile: { avatar: "data/resources/avatar.webp" },
  site: {
    brand: { name: "itycon", domain: "itycon.cn" },
    contact: { email: "tycon3@itycon.cn", wechat: "tycon3" },
  },
  donate: { methods: { wechat: { qrcode: "data/resources/wechat-qrcode.jpg" } } },
  links: {
    links: {
      bilibili: { url: "https://space.bilibili.com/1/", display_name: "B站" },
      xiaohongshu: { url: "https://xhslink.com/x", display_name: "小红书" },
    },
  },
};

function findAll(node, pred, out = []) {
  if (pred(node)) out.push(node);
  for (const child of node.children || []) findAll(child, pred, out);
  return out;
}

test("AuthorInfoCard.resolve resolves @ref and link_ref without mutating the input", () => {
  const { windowObj } = createMockDom();
  const AuthorInfoCard = loadCard(windowObj);

  const before = JSON.stringify(CARD_CONFIG);
  const resolved = AuthorInfoCard.resolve(CARD_CONFIG, DATA);

  assert.equal(resolved.identity.name, "itycon");
  assert.equal(resolved.identity.avatar, "data/resources/avatar.webp");
  assert.equal(resolved.copy.email, "tycon3@itycon.cn");
  assert.equal(resolved.wechat_qrcode, "data/resources/wechat-qrcode.jpg");
  const bilibili = resolved.cycle.find((item) => item.id === "bilibili");
  assert.equal(bilibili.copy, "https://space.bilibili.com/1/");
  assert.equal(bilibili.display, "烟囱鸭");
  assert.equal(JSON.stringify(CARD_CONFIG), before);

  const normalized = AuthorInfoCard.normalize(resolved);
  assert.equal(normalized.owner_name, "itycon");
  assert.equal(normalized.avatar, "data/resources/avatar.webp");
});

test("AuthorInfoCard.mount with data renders resolved identity and avatar", () => {
  const { windowObj, host } = createMockDom();
  const AuthorInfoCard = loadCard(windowObj);

  const api = AuthorInfoCard.mount(host, CARD_CONFIG, {
    mode: "inline",
    base: "/",
    lang: "zh",
    data: DATA,
  });

  assert.equal(api.mode, "inline");
  const images = findAll(api.card, (node) => node.tagName === "IMG");
  assert.ok(images.length > 0, "card should render an avatar image");
  assert.equal(images[0].getAttribute("src"), "/data/resources/avatar.webp");
  assert.equal(images[0].getAttribute("alt"), "itycon");

  api.destroy();
});
