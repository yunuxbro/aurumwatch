"use client";

import { createContext, useContext, useMemo } from "react";
import { format } from "@/lib/i18n";

const I18nContext = createContext({ lang: "en", t: (key) => key });

/** Gives client components the server-chosen language and its dictionary. */
export default function I18nProvider({ lang, dict, children }) {
  const value = useMemo(() => ({ lang, t: (key, vars) => format(dict[key] ?? key, vars) }), [lang, dict]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useT = () => useContext(I18nContext);
