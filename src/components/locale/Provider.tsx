import { createContext, useContext, useMemo, type ReactNode } from "react";
import { messages, type SbuiMessages } from "./messages";

const LocaleContext = createContext({ locale: "ru", labels: messages.ru });

export function SbuiProvider({ locale, messages: overrides, children }: {
  locale: string;
  messages?: Partial<SbuiMessages>;
  children: ReactNode;
}) {
  const value = useMemo(() => {
    const language = locale.split("-")[0];
    const defaults = language === "zh" ? messages["zh-CN"] : language === "ru" ? messages.ru : messages.en;
    return { locale, labels: { ...defaults, ...overrides } };
  }, [locale, overrides]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export const useSbuiLocale = () => useContext(LocaleContext);
