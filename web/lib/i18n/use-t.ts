import { isLocale, useLocale } from "./locale.ts";
import type { Locale } from "./locale.ts";
import { en } from "./messages-en.ts";
import type { MessageKey } from "./messages-en.ts";
import { pl } from "./messages-pl.ts";

export type Vars = Record<string, string | number>;

export type Translate = (key: MessageKey, vars?: Vars) => string;

const TABLES: Record<Locale, Record<MessageKey, string>> = { en, pl };

export const interpolate = (text: string, vars?: Vars): string =>
  vars ? text.replaceAll(/\{(?<name>\w+)\}/gu, (match, name: string) => String(vars[name] ?? match)) : text;

export const translate = (locale: Locale, key: MessageKey, vars?: Vars): string =>
  interpolate(TABLES[locale][key], vars);

export const currentLocale = (): Locale => {
  if (typeof document === "undefined") {
    return "en";
  }
  const { lang } = document.documentElement;
  return isLocale(lang) ? lang : "en";
};

export const translateCurrent = (key: MessageKey, vars?: Vars): string => translate(currentLocale(), key, vars);

export const useT = (): Translate => {
  const { locale } = useLocale();
  return (key: MessageKey, vars?: Vars): string => translate(locale, key, vars);
};
