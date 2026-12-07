/** Locales the architecture supports. Only `en` ships at launch. */
export const locales = [
  { code: "en", name: "English", dir: "ltr", enabled: true, currency: "eur" },
  { code: "it", name: "Italiano", dir: "ltr", enabled: false, currency: "eur" },
  { code: "es", name: "Español", dir: "ltr", enabled: false, currency: "eur" },
  { code: "fr", name: "Français", dir: "ltr", enabled: false, currency: "eur" },
  { code: "de", name: "Deutsch", dir: "ltr", enabled: false, currency: "eur" },
  { code: "pt", name: "Português", dir: "ltr", enabled: false, currency: "eur" },
  { code: "he", name: "עברית", dir: "rtl", enabled: false, currency: "ils" },
] as const;

export type LocaleCode = (typeof locales)[number]["code"];
export const defaultLocale: LocaleCode = "en";
export const enabledLocales = locales.filter((l) => l.enabled);

export function localeDir(code: string): "ltr" | "rtl" {
  return locales.find((l) => l.code === code)?.dir ?? "ltr";
}
