import { useCallback, useEffect } from "react";
import { create } from "zustand";
import { tl } from "./tl";

// English text is the key: t("Save") → "I-save" in Tagalog, and any text without a translation stays in English.
// Keys with {} are patterns for text with values in it ("Edit {}" matches "Edit Farm"; see tl.js).
export const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "tl", label: "Tagalog" },
];
const DICTIONARIES = { tl };
const STORAGE_KEY = "agricentral.language";

const read = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "tl" ? "tl" : "en";
  } catch {
    return "en";
  }
};

export const useLanguageStore = create((set) => ({
  language: read(),
  setLanguage: (language) => {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Private mode: the choice lasts for this visit only.
    }
    set({ language });
  },
}));

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const patternCache = new Map();
// Longest fixed text first, so "Select {}…" wins over "Select {}".
const patternsFor = (language) => {
  if (!patternCache.has(language)) {
    const dict = DICTIONARIES[language];
    patternCache.set(
      language,
      Object.keys(dict)
        .filter((k) => k.includes("{}"))
        .sort((a, b) => b.replace(/\{\}/g, "").length - a.replace(/\{\}/g, "").length)
        .map((k) => ({ re: new RegExp(`^${k.split("{}").map(escapeRegex).join("(.*?)")}$`, "s"), out: dict[k] })),
    );
  }
  return patternCache.get(language);
};

// A value inside a pattern ("approved", "farmers") is translated when the dictionary has it in any case.
const translateWord = (dict, word) => {
  if (word in dict) return dict[word];
  const capitalized = word.charAt(0).toUpperCase() + word.slice(1);
  if (word !== capitalized && capitalized in dict) return dict[capitalized].toLowerCase();
  return word;
};

const lookup = (language, key) => {
  const dict = DICTIONARIES[language];
  if (!dict || !/[A-Za-z]/.test(key)) return key;
  if (key in dict) return dict[key];
  if (key.length > 400) return key;
  for (const { re, out } of patternsFor(language)) {
    const match = key.match(re);
    if (!match) continue;
    const values = match.slice(1).map((v) => translateWord(dict, v));
    let next = 0;
    return out.replace(/\{(\d*)\}/g, (_, n) => values[n ? Number(n) - 1 : next++] ?? "");
  }
  return key;
};

// Non-strings (numbers, JSX) pass through, so shared components can call t() on any label or child.
// Surrounding spaces are kept (" Add Farm" next to an icon).
export const translate = (language, text) => {
  if (typeof text !== "string" || language === "en") return text;
  const key = text.trim();
  const translated = lookup(language, key);
  return translated === key ? text : text.replace(key, () => translated);
};

/** Translates each string child (e.g. `[<Plus />, " Add Farm"]`); other children are kept. */
export const translateChildren = (t, children) =>
  Array.isArray(children) ? children.map((c) => (typeof c === "string" && c.trim() ? c.replace(c.trim(), () => t(c.trim())) : c)) : t(children);

/** `const t = useT(); t("Farms")` */
export function useT() {
  const language = useLanguageStore((s) => s.language);
  return useCallback((text) => translate(language, text), [language]);
}

// Page text that isn't passed through t() is translated where it is shown: text and these attributes are
// rewritten in place (never replaced), so React keeps working. The English is remembered, so switching back
// restores it. Mark user content with translate="no" to keep it as typed.
const ATTRIBUTES = ["placeholder", "title", "aria-label", "alt"];
const SKIP = "script,style,textarea,code,pre,[translate='no'],[contenteditable='true'],.mapboxgl-map";
const shown = new WeakMap(); // text node or attribute holder → { en, value } last written

const skipped = (element) => !element || element.closest(SKIP);

function applyText(node, language) {
  const memory = shown.get(node);
  const current = node.nodeValue;
  const en = memory && current === memory.value ? memory.en : current; // React may have set new English text
  const value = translate(language, en);
  if (value !== current) node.nodeValue = value;
  if (value !== en || memory) shown.set(node, { en, value });
}

function applyAttributes(element, language) {
  for (const name of ATTRIBUTES) {
    const current = element.getAttribute(name);
    if (current === null) continue;
    const memories = shown.get(element) ?? {};
    const memory = memories[name];
    const en = memory && current === memory.value ? memory.en : current;
    const value = translate(language, en);
    if (value !== current) element.setAttribute(name, value);
    if (value !== en || memory) shown.set(element, { ...memories, [name]: { en, value } });
  }
}

function applyTree(root, language) {
  if (root.nodeType === Node.TEXT_NODE) {
    if (!skipped(root.parentElement)) applyText(root, language);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE || skipped(root)) return;
  applyAttributes(root, language);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (node) =>
      node.nodeType === Node.ELEMENT_NODE && node.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) applyText(node, language);
    else applyAttributes(node, language);
  }
}

/** Mount once at the app root: keeps the whole page in the chosen language. */
export function useDocumentLanguage() {
  const language = useLanguageStore((s) => s.language);
  useEffect(() => {
    document.documentElement.lang = language;
    applyTree(document.body, language);
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "childList") m.addedNodes.forEach((node) => applyTree(node, language));
        else if (m.type === "characterData") {
          if (!skipped(m.target.parentElement)) applyText(m.target, language);
        } else if (!skipped(m.target)) applyAttributes(m.target, language);
      }
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRIBUTES,
    });
    return () => observer.disconnect();
  }, [language]);
}
