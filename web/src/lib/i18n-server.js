import { cookies } from "next/headers";
import { LANG_COOKIE, isLanguage, translator } from "./i18n";

/** The visitor's chosen language from the cookie (English by default). */
export async function getLang() {
  const store = await cookies();
  const value = store.get(LANG_COOKIE)?.value;
  return isLanguage(value) ? value : "en";
}

export async function getT() {
  const lang = await getLang();
  return { lang, t: translator(lang) };
}
