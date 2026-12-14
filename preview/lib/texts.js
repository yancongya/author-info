/**
 * 预览默认文案。宿主可用 texts 覆盖；数据中的 tagline / stack 优先。
 */
(function (global) {
  "use strict";
  var L = (global.AuthorInfoLib = global.AuthorInfoLib || {});

  var MAP = {
    zh: {
      explore: "探索",
      legal: "法律与联系",
      privacy: "隐私政策",
      terms: "服务条款",
      tagline: "作者信息，一份 JSON 就够。",
      note: "信息以 data/*.json 为准 · 改数据文件，而不是对话记录。",
      stack: "author-info skill · JSON · templates",
      legalContact: "如需隐私相关协助，请联系",
      legalClose: "关闭",
      legalEffective: "生效日期",
      aboutCard: "作者档案",
      links: "链接",
      projects: "项目",
      donate: "支持作者",
      factsEmail: "邮箱",
      factsLocation: "所在地",
      factsCompany: "公司",
      cardSource: "档案来源 · profile / links / projects / donate",
      copied: "已复制",
    },
    en: {
      explore: "Explore",
      legal: "Legal & contact",
      privacy: "Privacy Policy",
      terms: "Terms of Service",
      tagline: "Author info, one JSON away.",
      note: "Source of truth: data/*.json · edit those files, not chat memory.",
      stack: "author-info skill · JSON · templates",
      legalContact: "For privacy-related assistance, contact",
      legalClose: "Close",
      legalEffective: "Effective",
      aboutCard: "Author dossier",
      links: "Links",
      projects: "Projects",
      donate: "Support",
      factsEmail: "Email",
      factsLocation: "Location",
      factsCompany: "Company",
      cardSource: "Sources · profile / links / projects / donate",
      copied: "Copied",
    },
  };

  L.T = function (lang, key) {
    return (MAP[lang] || MAP.zh)[key] || "";
  };
})(typeof window !== "undefined" ? window : this);
