import type { Plugin } from "vite"

export interface SbI18nOptions {
  /** локаль -> путь к JSON-каталогу (относительно cwd) */
  catalogs: Record<string, string>
  defaultLocale?: string
  locales?: string[]
  defaultTimeZone?: string
}

export default function sbI18n(options: SbI18nOptions): Plugin
export function loadBabel(cwd?: string): unknown
