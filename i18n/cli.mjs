#!/usr/bin/env node
// 检查翻译目录：界面字符串都已翻译，译文里没有西里尔字母，
// 界面里的拉丁文本要么已翻译，要么明确保持原样（键 = 值）。
//
//   node cli.mjs check  --catalog locales/zh-CN.json [--catalog locales/en.json] --src src [--src ../vendor/sbuiSDK/src]
//   node cli.mjs missing --catalog locales/zh-CN.json --src src   # 把缺失的键以 JSON 输出到 stdout
//
// 英文目录（文件名 en 或 en-*）不要求收录界面里的拉丁文本：它们本身就是英文。
import fs from "node:fs";
import path from "node:path";
import { createPlugin, parserPlugins, CYRILLIC } from "./visitor.mjs";
import { loadBabel } from "./vite.mjs";

function parseArgs(argv) {
  const out = { cmd: argv[0], src: [], catalogs: [], prune: false };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--src") out.src.push(argv[++i]);
    else if (a === "--catalog") out.catalogs.push(argv[++i]);
    else if (a === "--prune") out.prune = true;
    else throw new Error(`unknown argument: ${a}`);
  }
  if (!out.catalogs.length || !out.src.length) throw new Error("--catalog and --src are required");
  return out;
}

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "node_modules" && e.name !== "dist") yield* walk(p);
    } else if (/\.[cm]?[jt]sx?$/.test(e.name) && !/\.d\.ts$/.test(e.name) && !/\.(test|spec)\.[jt]sx?$/.test(e.name)) {
      yield p;
    }
  }
}

export function collect(srcDirs, cwd = process.cwd()) {
  const babel = loadBabel(cwd);
  const entries = [];
  for (const dir of srcDirs) {
    for (const file of walk(path.resolve(cwd, dir))) {
      const code = fs.readFileSync(file, "utf-8");
      const rel = path.relative(cwd, file);
      babel.transformSync(code, {
        filename: file,
        babelrc: false,
        configFile: false,
        code: false,
        parserOpts: { plugins: parserPlugins(file) },
        plugins: [createPlugin({ mode: "collect", onKey: (e) => entries.push({ ...e, file: rel }) })],
      });
    }
  }
  return entries;
}

function isEnglish(catalogPath) {
  return /^en(-|$)/i.test(path.basename(catalogPath, ".json"));
}

function check(catalogPath, entries, prune) {
  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf-8"));
  const english = isEnglish(catalogPath);
  const used = new Set(entries.map((e) => e.key));
  const name = path.basename(catalogPath);

  let failed = false;
  const missing = new Map();
  for (const e of entries) {
    if (Object.prototype.hasOwnProperty.call(catalog, e.key)) continue;
    if (english && e.kind === "english") continue;
    if (!missing.has(e.key)) missing.set(e.key, e);
  }
  for (const [key, e] of missing) {
    failed = true;
    console.error(`[${name}] missing ${e.kind}: ${JSON.stringify(key)}  (${e.file}:${e.line})`);
  }
  for (const [key, value] of Object.entries(catalog)) {
    if (typeof value !== "string" || CYRILLIC.test(value)) {
      failed = true;
      console.error(`[${name}] bad translation: ${JSON.stringify(key)} -> ${JSON.stringify(value)}`);
      continue;
    }
    const want = (key.match(/\{\d+\}/g) ?? []).sort().join();
    const got = (value.match(/\{\d+\}/g) ?? []).sort().join();
    if (want !== got) {
      failed = true;
      console.error(`[${name}] placeholder mismatch: ${JSON.stringify(key)} -> ${JSON.stringify(value)}`);
    }
  }
  const unused = Object.keys(catalog).filter((k) => !used.has(k));
  if (prune && unused.length) {
    for (const k of unused) delete catalog[k];
    fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + "\n");
    console.error(`[${name}] pruned ${unused.length} unused keys`);
  } else if (unused.length) {
    console.error(`[${name}] note: ${unused.length} unused keys (run with --prune to drop)`);
  }
  console.error(`[${name}] ${used.size} strings, ${missing.size} missing`);
  return failed;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const entries = collect(args.src);

  if (args.cmd === "missing") {
    const catalogPath = path.resolve(args.catalogs[0]);
    const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf-8"));
    const english = isEnglish(catalogPath);
    const keys = new Set(
      entries
        .filter((e) => !Object.prototype.hasOwnProperty.call(catalog, e.key) && !(english && e.kind === "english"))
        .map((e) => e.key),
    );
    process.stdout.write(JSON.stringify(Object.fromEntries([...keys].map((k) => [k, ""])), null, 2) + "\n");
    return;
  }
  if (args.cmd !== "check") throw new Error(`unknown command: ${args.cmd}`);
  const failed = args.catalogs.map((c) => check(path.resolve(c), entries, args.prune)).some(Boolean);
  process.exit(failed ? 1 : 0);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(new URL(import.meta.url))) main();
