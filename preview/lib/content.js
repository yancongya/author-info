/**
 * 长文本内容加载：data/content 下的 Markdown
 * 只剥离 YAML front matter，保留 Markdown 原文，交由宿主展示。
 */
(function (global) {
  "use strict";
  var L = (global.AuthorInfoLib = global.AuthorInfoLib || {});

  var textCache = Object.create(null);

  L.stripFrontMatter = function (text) {
    var value = String(text || "").trim();
    if (value.indexOf("---") !== 0) return value;
    var end = value.indexOf("\n---", 3);
    return end === -1 ? value : value.slice(end + 4).trim();
  };

  L.fetchText = function (base, relPath) {
    var url = L.joinUrl(base, relPath);
    if (Object.prototype.hasOwnProperty.call(textCache, url)) {
      return Promise.resolve(textCache[url]);
    }
    return fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error(relPath + " HTTP " + res.status);
        return res.text();
      })
      .then(L.stripFrontMatter)
      .then(function (text) {
        textCache[url] = text;
        return text;
      });
  };

  L.loadContent = function (data, cfg, manifest) {
    var template =
      (manifest && manifest.content && manifest.content.projects) || "data/content/projects/{id}.{lang}.md";
    var projects = (data.projects || {}).projects || {};
    var jobs = [];
    Object.keys(projects).forEach(function (key) {
      var item = projects[key] || {};
      if (!item.content) return;
      item.content_i18n = {};
      ["zh", "en"].forEach(function (lang) {
        var rel = template.replace("{id}", item.content).replace("{lang}", lang);
        jobs.push(
          L.fetchText(cfg.skillBase, rel)
            .then(function (text) {
              if (text) item.content_i18n[lang] = text;
            })
            .catch(function () {})
        );
      });
    });
    return Promise.all(jobs).then(function () {
      return data;
    });
  };
})(typeof window !== "undefined" ? window : this);
