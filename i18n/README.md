# sb-i18n

在构建时翻译界面，不需要改应用源码。

- `vite.mjs`：Vite 插件（`enforce: "pre"`）。含西里尔字母的字符串（字面量、
  模板字符串、JSX 文本和属性）会被包进 `__sbT()`，模板字符串变成带 `{0}`、
  `{1}` 占位的键。JSX 文本和 `title`/`placeholder`/`aria-label`/`label`/`alt`/
  `description` 属性里的拉丁文本，只有目录里有对应键时才翻译。
  `toLocaleString`/`toLocaleDateString`/`toLocaleTimeString` 调用改走
  `__sbLS()`：日期按配置的时区显示为 `YYYY-MM-DD` / `YYYY-MM-DD HH:mm`，
  数字按当前语言格式化。
- `runtime.mjs`：当前语言（`localStorage["sb.locale"]`，同时写 cookie
  `sb_locale` 给后端）、时区、日期格式。第一次访问时不看浏览器语言，
  直接用默认语言（`defaultLocale`）。
- `cli.mjs check`：在 CI 里检查目录：没有缺失的键，译文里没有西里尔字母，
  占位符一致。
- `virtual.d.ts`：`virtual:sb-i18n` 模块的类型。

作为数据的字符串（比较、`case`、对象键，`value`/`key`/`id`/`code` 字段，
`includes`/`startsWith` 等的参数，`console.*`）不翻译。

```ts
// vite.config.ts
import sbI18n from "../vendor/sbuiSDK/i18n/vite.mjs"
plugins: [
  sbI18n({
    catalogs: { "zh-CN": "locales/zh-CN.json", en: "locales/en.json" },
    // 可选：sourceLocale（默认 "ru"）、defaultLocale（默认 "zh-CN"）、
    // locales（菜单顺序）、localeNames、defaultTimeZone
  }),
  react(),
]
```

## 增加一种语言

1. 复制一份现有目录，例如 `locales/zh-CN.json` → `locales/ja.json`，把值改成译文
   （键是源文本，保持不变）。
2. 在 `vite.config.ts` 的 `catalogs` 里加上 `ja: "locales/ja.json"`；语言菜单会自动出现。
3. 在 CI 里对新目录也跑一次 `node cli.mjs check --catalog locales/ja.json --src src`。
4. 后端的语言列表由环境变量 `LOCALES` 决定，见 SaviorBill `docs/i18n.md`。
