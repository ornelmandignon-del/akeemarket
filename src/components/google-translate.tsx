"use client";

import { useEffect } from "react";
import { LOCALES } from "@/lib/i18n-shared";
import { applyGoogleTranslateCookie, GOOGLE_TRANSLATE_SOURCE } from "@/lib/google-translate";

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: {
      translate?: {
        TranslateElement?: new (
          options: { pageLanguage: string; includedLanguages: string; autoDisplay: boolean },
          id: string
        ) => unknown;
      };
    };
  }
}

/**
 * Loads Google Translate for the active locale and keeps all Google UI
 * (banner, widget, tooltips, body offset) out of sight.
 */
export function GoogleTranslate({ locale }: { locale: string }) {
  useEffect(() => {
    if (locale === GOOGLE_TRANSLATE_SOURCE) {
      applyGoogleTranslateCookie(locale);
      return;
    }

    applyGoogleTranslateCookie(locale);

    // Google pushes the page down with an inline top offset; remove it as soon as it appears.
    const fixLayout = () => {
      if (document.body && document.body.style.top) {
        document.body.style.top = "0px";
      }
      document.querySelectorAll<HTMLElement>("iframe.goog-te-banner-frame, .goog-te-banner-frame").forEach((el) => {
        el.style.setProperty("display", "none", "important");
      });
    };
    fixLayout();
    const observer = new MutationObserver(fixLayout);
    observer.observe(document.body, { attributes: true, attributeFilter: ["style"], childList: true, subtree: true });

    window.googleTranslateElementInit = () => {
      if (!window.google?.translate?.TranslateElement) return;
      new window.google.translate.TranslateElement(
        {
          pageLanguage: GOOGLE_TRANSLATE_SOURCE,
          includedLanguages: LOCALES.map((l) => l.code).join(","),
          autoDisplay: false,
        },
        "google_translate_element"
      );
      fixLayout();
    };

    if (!document.getElementById("google-translate-script")) {
      const script = document.createElement("script");
      script.id = "google-translate-script";
      script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      document.body.appendChild(script);
    } else if (window.google?.translate?.TranslateElement) {
      window.googleTranslateElementInit();
    }

    return () => {
      observer.disconnect();
    };
  }, [locale]);

  return <div id="google_translate_element" aria-hidden="true" />;
}
