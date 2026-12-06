declare module "virtual:sb-i18n" {
  export function __sbT(key: string, args?: unknown[]): string
  export function __sbLS(target: unknown, method: string, args: unknown[]): string | undefined
  export function getLocale(): string
  export function getLocales(): string[]
  export function localeName(locale: string): string
  export function setLocale(locale: string): void
  export function getTimeZone(): string
  export function setTimeZone(tz: string): void
  export function intlTag(): string
  export function matchLocale(tag: string, locales: string[]): string | null
  export function formatDate(value: Date | string | number): string
  export function formatDateTime(value: Date | string | number, withSeconds?: boolean): string
  export function formatTime(value: Date | string | number, withSeconds?: boolean): string
}
