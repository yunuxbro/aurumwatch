"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LANG_COOKIE, LANGUAGES } from "@/lib/i18n";
import { useT } from "./I18nProvider";

/** Persists the language for the server (cookie) and screen readers (html lang). */
function saveLanguage(code) {
  document.cookie = `${LANG_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.setAttribute("lang", code);
}

/** Compact English / සිං / த selector; stores the choice in a cookie and re-renders. */
export default function LanguageSwitcher({ variant = "compact" }) {
  const { lang, t } = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const choose = (code) => {
    saveLanguage(code);
    startTransition(() => router.refresh());
  };

  return (
    <div className={`lang-switch lang-switch-${variant}${pending ? " lang-switch-pending" : ""}`} role="group" aria-label={t("nav.language")}>
      {LANGUAGES.map((language) => (
        <button
          key={language.code}
          type="button"
          lang={language.code}
          aria-pressed={lang === language.code}
          title={language.label}
          onClick={() => choose(language.code)}
        >
          {variant === "compact" ? (language.code === "en" ? "EN" : language.code === "si" ? "සිං" : "த") : language.native}
        </button>
      ))}
    </div>
  );
}
