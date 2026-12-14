/**
 * WebUI 的数据模型辅助：数据集元信息、路径读写、计数与日期。
 * 不生成表单 DOM；表单式的可视化已改为「直接在预览上编辑」。
 */
(function (global) {
  "use strict";
  var S = (global.AuthorInfoStudio = global.AuthorInfoStudio || {});

  var DATASETS = {
    profile: {
      title: "作者资料",
      hint: "姓名、简介、邮箱、所在地、头像",
      view: "card",
    },
    links: {
      title: "链接",
      hint: "社交与主页 URL；项目可引用这里的链接",
      view: "card",
    },
    projects: {
      title: "项目",
      hint: "代表作索引；长描述在 data/content/projects/",
      view: "card",
    },
    donate: {
      title: "打赏",
      hint: "启用的方式、优先级与二维码",
      view: "card",
    },
    site: {
      title: "站点 / 品牌",
      hint: "品牌、产品、联系人与 tagline",
      view: "footer",
    },
    card: {
      title: "交互卡",
      hint: "导航栏卡片配置；较复杂，用原始 JSON 编辑",
      view: "interactive",
    },
    legal: {
      title: "法律条文",
      hint: "隐私政策 / 服务条款的结构化内容",
      view: "footer",
    },
  };

  function isDoc(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  S.datasetMeta = function (key) {
    return DATASETS[key] || { title: key, hint: "", view: "card" };
  };

  S.datasetForPath = function (path) {
    var key = String(path || "").split(".")[0];
    return DATASETS[key] ? key : null;
  };

  S.getPath = function (root, path) {
    var parts = String(path || "").split(".");
    var node = root;
    for (var i = 0; i < parts.length; i += 1) {
      if (node == null) return undefined;
      node = node[parts[i]];
    }
    return node;
  };

  S.setPath = function (root, path, value) {
    var parts = String(path || "").split(".");
    if (!parts.length) return false;
    var node = root;
    for (var i = 0; i < parts.length - 1; i += 1) {
      var key = parts[i];
      if (node[key] == null) node[key] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      node = node[key];
    }
    node[parts[parts.length - 1]] = value;
    return true;
  };

  S.countLabel = function (key, doc) {
    if (!isDoc(doc)) return "";
    if (key === "links") return Object.keys(doc.links || {}).length + " 个链接";
    if (key === "projects") return Object.keys(doc.projects || {}).length + " 个项目";
    if (key === "donate") return Object.keys(doc.methods || {}).length + " 种方式";
    if (key === "legal") {
      var docs = Object.keys(doc).filter(function (name) {
        return ["schema_version", "last_updated", "note"].indexOf(name) === -1;
      });
      return docs.length + " 份文本";
    }
    if (key === "profile") {
      var fields = Object.keys(doc).filter(function (name) {
        return ["schema_version", "last_updated", "note"].indexOf(name) === -1;
      });
      return fields.length + " 个字段";
    }
    return "";
  };

  S.today = function () {
    var now = new Date();
    var month = String(now.getMonth() + 1).padStart(2, "0");
    var day = String(now.getDate()).padStart(2, "0");
    return now.getFullYear() + "-" + month + "-" + day;
  };
})(typeof window !== "undefined" ? window : this);
