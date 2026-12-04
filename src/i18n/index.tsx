import React, { createContext, useContext, useMemo } from "react";
import { DEFAULT_LOCALE, SBUI_MESSAGES, type SbuiLocale, type SbuiMessageKey } from "./messages";

export type { SbuiLocale, SbuiMessageKey } from "./messages";
export { DEFAULT_LOCALE as SBUI_DEFAULT_LOCALE } from "./messages";

export interface SbuiI18n {
  locale: SbuiLocale;
  t: (key: SbuiMessageKey, params?: Record<string, string | number>) => string;
}

function build(locale: SbuiLocale): SbuiI18n {
  const dict = SBUI_MESSAGES[locale];
  return {
    locale,
    t: (key, params) => {
      const text = dict[key];
      if (!params) return text;
      return text.replace(/\{(\w+)\}/g, (m, name: string) =>
        name in params ? String(params[name]) : m
      );
    },
  };
}

const SbuiI18nContext = createContext<SbuiI18n>(build(DEFAULT_LOCALE));

export const SbuiLocaleProvider: React.FC<{ locale: SbuiLocale; children: React.ReactNode }> = ({
  locale,
  children,
}) => {
  const value = useMemo(() => build(locale), [locale]);
  return <SbuiI18nContext.Provider value={value}>{children}</SbuiI18nContext.Provider>;
};

export function useSbuiI18n(): SbuiI18n {
  return useContext(SbuiI18nContext);
}
