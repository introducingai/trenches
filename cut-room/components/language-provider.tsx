"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LOCALES, translatePhrase, type Locale } from "@/lib/i18n";

const STORAGE_KEY = "meme-surgery-language";

const LanguageContext = createContext<{
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (value: string) => string;
} | null>(null);

function translateTextNode(node: Text, locale: Locale, sources: WeakMap<Text, { original: string; applied: string }>) {
  const current = node.data;
  const previous = sources.get(node);
  const original = previous && current === previous.applied ? previous.original : current;
  const trimmed = original.trim();
  if (!trimmed) return;
  const translated = translatePhrase(trimmed, locale);
  const result = original.replace(trimmed, translated);
  sources.set(node, { original, applied: result });
  if (current !== result) node.data = result;
}

function translateElementAttributes(element: Element, locale: Locale, sources: WeakMap<Element, Record<string, { original: string; applied: string }>>) {
  const attributes = ["aria-label", "placeholder", "title"];
  const stored = sources.get(element) ?? {};
  for (const attribute of attributes) {
    const current = element.getAttribute(attribute);
    if (!current) continue;
    const previous = stored[attribute];
    const original = previous && previous.applied === current ? previous.original : current;
    const translated = translatePhrase(original, locale);
    stored[attribute] = { original, applied: translated };
    if (translated !== current) element.setAttribute(attribute, translated);
  }
  sources.set(element, stored);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const textSources = useRef(new WeakMap<Text, { original: string; applied: string }>());
  const attributeSources = useRef(new WeakMap<Element, Record<string, { original: string; applied: string }>>());

  useEffect(() => {
    const active = document.documentElement.dataset.language as Locale | undefined;
    if (!active || !LOCALES.some((option) => option.id === active)) return;
    const timer = window.setTimeout(() => setLocaleState(active), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.language = locale;
    document.documentElement.lang = locale;
    document.title = locale === "pt-BR" ? "Meme Surgery | Batalhas de Remix" : locale === "zh-CN" ? "Meme Surgery | 限时混搭对战" : "Meme Surgery | Timed Remix Battles";
    localStorage.setItem(STORAGE_KEY, locale);

    const translateTree = (root: Node) => {
      if (root instanceof Element && root.closest("[data-i18n-ignore]")) return;
      if (root instanceof Text) {
        const parent = root.parentElement;
        if (!parent || ["SCRIPT", "STYLE", "TEXTAREA"].includes(parent.tagName)) return;
        translateTextNode(root, locale, textSources.current);
        return;
      }
      if (root instanceof Element) translateElementAttributes(root, locale, attributeSources.current);
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        if (node instanceof Element) translateElementAttributes(node, locale, attributeSources.current);
        else if (node instanceof Text) translateTextNode(node, locale, textSources.current);
        node = walker.nextNode();
      }
    };

    translateTree(document.body);
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "characterData") translateTree(mutation.target);
        mutation.addedNodes.forEach(translateTree);
      }
    });
    observer.observe(document.body, { characterData: true, childList: true, subtree: true });
    return () => observer.disconnect();
  }, [locale]);

  const setLocale = useCallback((next: Locale) => setLocaleState(next), []);
  const value = useMemo(() => ({ locale, setLocale, t: (text: string) => translatePhrase(text, locale) }), [locale, setLocale]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale } = useLanguage();
  return (
    <div aria-label="Language" className="language-switcher flex shrink-0 items-center gap-0.5 rounded-[12px] border border-white/10 bg-black/20 p-1" data-i18n-ignore role="group">
      {LOCALES.map((option) => (
        <button
          aria-label={`Switch language to ${option.label}`}
          aria-pressed={locale === option.id}
          className={`rounded-[8px] font-black transition ${compact ? "px-1.5 py-1 text-[8px]" : "px-2 py-1.5 text-[9px]"} ${locale === option.id ? "bg-[#cb9973] text-white" : "text-white/45 hover:bg-white/5 hover:text-white"}`}
          key={option.id}
          onClick={() => setLocale(option.id)}
          title={option.label}
          type="button"
        >
          {option.short}
        </button>
      ))}
    </div>
  );
}
