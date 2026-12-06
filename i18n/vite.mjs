// Vite 插件：在构建时翻译界面，不改应用源码。
// 目录是扁平 JSON：{"源文本": "译文"}。
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createPlugin, parserPlugins } from "./visitor.mjs";

const VIRTUAL = "virtual:sb-i18n";
const RESOLVED = "\0" + VIRTUAL;
const RUNTIME = path.join(path.dirname(fileURLToPath(import.meta.url)), "runtime.mjs");

export function loadBabel(cwd = process.cwd()) {
  // Babel 取自应用的 node_modules：vendor/sbuiSDK 自己不带依赖。
  return createRequire(path.join(cwd, "package.json"))("@babel/core");
}

/**
 * @param {object} options
 * @param {Record<string, string>} options.catalogs 语言 -> JSON 路径（相对 cwd）
 * @param {string} [options.sourceLocale] 源码文本的语言，不需要目录，默认 "ru"
 * @param {string} [options.defaultLocale] 第一次访问时使用的语言，默认 "zh-CN"
 * @param {string[]} [options.locales] 可选语言及其在菜单中的顺序，默认：默认语言、有目录的语言、源语言
 * @param {Record<string, string>} [options.localeNames] 菜单里的语言名称，默认取 Intl.DisplayNames
 * @param {string} [options.defaultTimeZone]
 */
export default function sbI18n(options) {
  const cwd = process.cwd();
  const babel = loadBabel(cwd);
  const catalogPaths = Object.fromEntries(
    Object.entries(options.catalogs).map(([loc, p]) => [loc, path.resolve(cwd, p)]),
  );
  const sourceLocale = options.sourceLocale ?? "ru";
  const defaultLocale = options.defaultLocale ?? "zh-CN";
  const locales = options.locales ?? [...new Set([defaultLocale, ...Object.keys(options.catalogs), sourceLocale])];
  const localeNames = options.localeNames;
  const defaultTimeZone = options.defaultTimeZone ?? "Asia/Shanghai";

  let catalogs = {};
  let known = new Set();
  const reload = () => {
    catalogs = Object.fromEntries(
      Object.entries(catalogPaths).map(([loc, p]) => [loc, JSON.parse(fs.readFileSync(p, "utf-8"))]),
    );
    known = new Set(Object.values(catalogs).flatMap((c) => Object.keys(c)));
  };
  reload();

  const plugin = createPlugin({ mode: "transform", hasKey: (k) => known.has(k) });

  return {
    name: "sb-i18n",
    enforce: "pre",
    resolveId(id) {
      return id === VIRTUAL ? RESOLVED : null;
    },
    load(id) {
      if (id !== RESOLVED) return null;
      return [
        `import * as rt from ${JSON.stringify(RUNTIME)};`,
        `rt.init(${JSON.stringify({ defaultLocale, locales, defaultTimeZone, catalogs, ...(localeNames ? { localeNames } : {}) })});`,
        "export const __sbT = rt.t;",
        "export const __sbLS = rt.ls;",
        "export const { getLocale, getLocales, localeName, setLocale, getTimeZone, setTimeZone, intlTag, matchLocale, formatDate, formatDateTime, formatTime } = rt;",
      ].join("\n");
    },
    async transform(code, id) {
      if (id.startsWith("\0") || id.includes("/node_modules/")) return null;
      const file = id.split("?")[0];
      if (!/\.[cm]?[jt]sx?$/.test(file) || file === RUNTIME) return null;
      const res = await babel.transformAsync(code, {
        filename: file,
        babelrc: false,
        configFile: false,
        sourceMaps: true,
        parserOpts: { plugins: parserPlugins(file) },
        plugins: [plugin],
        generatorOpts: { jsescOption: { minimal: true } },
      });
      return res ? { code: res.code, map: res.map } : null;
    },
    configureServer(server) {
      for (const p of Object.values(catalogPaths)) server.watcher.add(p);
      server.watcher.on("change", (file) => {
        if (!Object.values(catalogPaths).includes(path.resolve(file))) return;
        reload();
        const mod = server.moduleGraph.getModuleById(RESOLVED);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.moduleGraph.invalidateAll();
        server.ws.send({ type: "full-reload" });
      });
    },
  };
}
