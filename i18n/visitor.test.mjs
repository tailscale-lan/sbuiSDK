import { test } from "node:test";
import assert from "node:assert/strict";
import { createPlugin } from "./visitor.mjs";
import { loadBabel } from "./vite.mjs";

const babel = loadBabel();

function run(code, hasKey = () => false) {
  return babel.transformSync(code, {
    filename: "x.tsx",
    babelrc: false,
    configFile: false,
    parserOpts: { plugins: ["typescript", "jsx"] },
    generatorOpts: { jsescOption: { minimal: true } },
    plugins: [createPlugin({ mode: "transform", hasKey })],
  }).code;
}

test("wraps UI strings, templates and JSX text", () => {
  const out = run('const a = "Привет"; const b = `Заказ #${id}`; const c = <p title="Подсказка">Текст {n} шт.</p>;');
  assert.match(out, /__sbT\("Привет"\)/);
  assert.match(out, /__sbT\("Заказ #\{0\}", \[id\]\)/);
  assert.match(out, /title=\{__sbT\("Подсказка"\)\}/);
  assert.match(out, /__sbT\("Текст"\)/);
  assert.match(out, /__sbT\("шт."\)/);
  assert.match(out, /^import \{ __sbT, __sbLS \} from "virtual:sb-i18n";/);
});

test("leaves data strings alone", () => {
  const out = run('if (s === "активна") {} switch (k) { case "раз": break } s.includes("ошибка"); const o = { value: "знач", "ключ": 1 }; console.log("лог"); type T = "тип";');
  assert.doesNotMatch(out, /__sbT/);
});

test("translates latin UI text only when present in the catalog", () => {
  const out = run('const c = <div placeholder="Search"><b>Save</b><i>Other</i></div>;', (k) => k === "Save");
  assert.match(out, /__sbT\("Save"\)/);
  assert.doesNotMatch(out, /__sbT\("Other"\)/);
  assert.doesNotMatch(out, /__sbT\("Search"\)/);
});

test("routes toLocale*String through __sbLS", () => {
  const out = run('const s = d?.toLocaleDateString("ru-RU");');
  assert.match(out, /__sbLS\(d, "toLocaleDateString", \["ru-RU"\]\)/);
});

test("runtime formats dates in the configured zone", async () => {
  const rt = await import("./runtime.mjs");
  rt.init({ locales: ["zh-CN", "ru"], catalogs: { "zh-CN": { "Привет {0}": "你好 {0}" } } });
  assert.equal(rt.t("Привет {0}", ["мир"]), "你好 мир");
  const d = new Date("2026-12-05T05:27:09Z");
  assert.equal(rt.ls(d, "toLocaleString", []), "2026-12-05 13:27");
  assert.equal(rt.ls(d, "toLocaleDateString", ["ru-RU", { month: "short" }]), "2026-12-05");
  assert.equal(rt.ls(d, "toLocaleTimeString", []), "13:27");
  assert.equal(rt.ls(d, "toLocaleDateString", ["ru-RU", { day: "2-digit", hour: "2-digit", minute: "2-digit" }]), "2026-12-05 13:27");
  assert.equal(rt.ls(1234.5, "toLocaleString", []), "1,234.5");
});

test("matches browser languages to configured locales", async () => {
  const rt = await import("./runtime.mjs");
  const locales = ["zh-CN", "en", "ru"];
  assert.equal(rt.matchLocale("ru-RU", locales), "ru");
  assert.equal(rt.matchLocale("zh-SG", locales), "zh-CN");
  assert.equal(rt.matchLocale("EN", locales), "en");
  assert.equal(rt.matchLocale("ja-JP", locales), null);
  assert.equal(rt.localeName("zh-CN"), "简体中文");
  assert.equal(rt.localeName("en"), "English");
});
