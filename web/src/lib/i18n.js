import strings from "../../public/i18n/strings.json";

export const LANGUAGES = [
  { code: "en", label: "English", native: "English" },
  { code: "si", label: "Sinhala", native: "සිංහල" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
];
export const LANG_COOKIE = "aw-lang";

export const isLanguage = (code) => LANGUAGES.some((language) => language.code === code);

/** Full dictionary for a language, falling back to English for any missing key. */
export function dictionary(lang) {
  return { ...strings.en, ...(strings[lang] || {}) };
}

export function format(template, vars = {}) {
  return String(template).replace(/\{(\w+)\}/g, (_, name) => (vars[name] ?? `{${name}}`));
}

export function translator(lang) {
  const dict = dictionary(lang);
  return (key, vars) => format(dict[key] ?? key, vars);
}
