// 翻译运行时：当前语言的目录，以及统一的日期格式
// （按配置的时区显示为 YYYY-MM-DD / YYYY-MM-DD HH:mm）和数字格式。

const LS_LOCALE = "sb.locale";
const LS_TZ = "sb.timezone";
const COOKIE_LOCALE = "sb_locale";

let config = { defaultLocale: "zh-CN", locales: ["zh-CN", "en", "ru"], catalogs: {}, localeNames: { "zh-CN": "简体中文" }, defaultTimeZone: "Asia/Shanghai" };
let locale = "zh-CN";
let timeZone = "Asia/Shanghai";
let catalog = null;
let dtf = null;

function readStorage(key) {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    // 浏览器隐私模式：值只保留到页面刷新
  }
}

function syncCookie() {
  if (typeof document === "undefined") return;
  // 后端按这个 cookie 决定错误信息和邮件的语言。
  document.cookie = `${COOKIE_LOCALE}=${encodeURIComponent(locale)}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.lang = locale;
}

// 在 locales 里找与 tag 匹配的语言：先比完整标签，再比主语言（zh-SG → zh-CN）。
export function matchLocale(tag, locales) {
  if (!tag) return null;
  const lower = String(tag).toLowerCase();
  const exact = locales.find((l) => l.toLowerCase() === lower);
  if (exact) return exact;
  const lang = lower.split("-")[0];
  return locales.find((l) => l.toLowerCase().split("-")[0] === lang) ?? null;
}

function browserLocale() {
  const langs = globalThis.navigator?.languages ?? [globalThis.navigator?.language];
  for (const tag of langs) {
    const hit = matchLocale(tag, config.locales);
    if (hit) return hit;
  }
  return null;
}

export function init(cfg) {
  config = { ...config, ...cfg };
  const stored = readStorage(LS_LOCALE);
  // 用户选过的语言优先；第一次访问时按浏览器语言选，都不匹配再用默认语言。
  locale = (stored && config.locales.includes(stored) ? stored : null) ?? browserLocale() ?? config.defaultLocale;
  catalog = config.catalogs[locale] ?? null;
  timeZone = readStorage(LS_TZ) || config.defaultTimeZone;
  dtf = null;
  syncCookie();
}

export function t(key, args) {
  let s = catalog && Object.prototype.hasOwnProperty.call(catalog, key) ? catalog[key] : key;
  if (args) s = s.replace(/\{(\d+)\}/g, (m, i) => (Number(i) < args.length ? String(args[Number(i)]) : m));
  return s;
}

export function getLocale() {
  return locale;
}

export function getLocales() {
  return config.locales.slice();
}

// 语言名称总是用该语言自己的写法显示（“English”“Русский”），不参与翻译。
export function localeName(l) {
  if (config.localeNames[l]) return config.localeNames[l];
  try {
    const name = new Intl.DisplayNames([l], { type: "language" }).of(l);
    return name ? name.charAt(0).toLocaleUpperCase(l) + name.slice(1) : l;
  } catch {
    return l;
  }
}

export function setLocale(next) {
  if (!config.locales.includes(next) || next === locale) return;
  writeStorage(LS_LOCALE, next);
  locale = next;
  syncCookie();
  // 模块里的字符串在导入时就已求值，切换语言后直接刷新页面最可靠。
  globalThis.location?.reload();
}

export function getTimeZone() {
  return timeZone;
}

export function setTimeZone(tz) {
  if (!tz || tz === timeZone) return;
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: tz });
  } catch {
    return;
  }
  timeZone = tz;
  dtf = null;
  writeStorage(LS_TZ, tz);
}

export function intlTag() {
  return locale;
}

function parts(date) {
  dtf ??= new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const p = {};
  for (const x of dtf.formatToParts(date)) p[x.type] = x.value;
  return p;
}

export function formatDate(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const p = parts(d);
  return `${p.year}-${p.month}-${p.day}`;
}

export function formatDateTime(value, withSeconds = false) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const p = parts(d);
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}${withSeconds ? `:${p.second}` : ""}`;
}

export function formatTime(value, withSeconds = false) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const p = parts(d);
  return `${p.hour}:${p.minute}${withSeconds ? `:${p.second}` : ""}`;
}

// 替换源码里的 x.toLocaleString/DateString/TimeString(...) 调用。
export function ls(target, method, args) {
  if (target === null || target === undefined) return undefined;
  if (target instanceof Date) {
    if (Number.isNaN(target.getTime())) return "Invalid Date";
    const o = args[1] ?? {};
    const hasDate = Boolean(o.year || o.month || o.day || o.weekday || o.dateStyle);
    const hasTime = Boolean(o.hour || o.minute || o.second || o.timeStyle);
    let kind = method === "toLocaleDateString" ? "date" : method === "toLocaleTimeString" ? "time" : "datetime";
    if (method === "toLocaleString" && (hasDate || hasTime)) kind = hasDate && hasTime ? "datetime" : hasDate ? "date" : "time";
    // 与 Intl 一致：toLocaleDateString 传了 hour/minute 时也显示时间。
    if (method === "toLocaleDateString" && hasTime) kind = "datetime";
    const sec = Boolean(o.second);
    if (kind === "date") return formatDate(target);
    if (kind === "time") return formatTime(target, sec);
    return formatDateTime(target, sec);
  }
  if (typeof target === "number" || typeof target === "bigint" || target instanceof Number) {
    return target.toLocaleString(intlTag(), args[1]);
  }
  return target[method](...args);
}
