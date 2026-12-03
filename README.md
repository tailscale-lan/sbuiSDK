# sbuiSDK

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7+-blue.svg)](https://www.typescriptlang.org/)

UI component library and Server-Driven UI (SDUI) renderer built for the [**SaviorBill**](https://github.com/tailscale-lan/SaviorBill) ecosystem (`adminui` and [`SBPersonalAccountClient`](https://github.com/tailscale-lan/SBPersonalAccountClient)).

---

## Included Modules

- **Liquid Vector QR (`QRCode`):** SVG QR renderer with rounded capsule modules, squircle finder patterns, optional central logo plate, custom image/vector logos, and multiple styles (`liquid`, `rounded`, `classic`).
- **Form Controls (`DateTimePicker`, `Select`, `Input`, `Number`, `Toggle`):** date/time picker with presets and time mode, custom popover select with option descriptions, and dynamic form inputs.
- **Server-Driven UI (`SchemaRenderer`, `ManifestLivePreview`):** declarative recursive renderer for JSON/Lua UI manifests (`card`, `row`, `column`, `grid`, `text`, `badge`, `alert`, `qr`, `datepicker`, `select`, `input`, `password`, `number`, `toggle`, `button`, `dialog`, `divider`, `space`) driven directly by backend service manifests.
- **Layout, Typography & Dialog Primitives:** composable containers (`Row`, `Column`, `Card`, `Grid`, `Divider`, `Space`), `Dialog` (with `createPortal` and scroll-lock), and typography (`Text`, `Badge`) with CSS-variable theming.

---

## Usage in SaviorBill Workspace

`sbuiSDK` is wired into both SaviorBill repositories (`SaviorBill/vendor/sbuiSDK` and `SBPersonalAccountClient/vendor/sbuiSDK`) as a git submodule so Vite/TypeScript resolve it directly from source without private registries or extra build steps.

When cloning host repositories, fetch submodules recursively:

```bash
git clone --recurse-submodules https://github.com/tailscale-lan/SaviorBill.git
```

### Example: Liquid QR Code

```tsx
import { QRCode } from "@unvislate/sbui-sdk";

export function SubscriptionQR({ url }: { url: string }) {
  return (
    <QRCode
      value={url}
      size={220}
      plateRadius={24}
      logo="UNVIDark"
      qrStyle="liquid"
      theme="brand"
    />
  );
}
```

### Example: Server-Driven UI Manifest

```tsx
import { SchemaRenderer, type SchemaNode } from "@unvislate/sbui-sdk";

const manifest: SchemaNode = {
  type: "card",
  header: "VPN Pro",
  children: [
    { type: "badge", variant: "default", content: "Active" },
    { type: "qr", value: "https://example.com/vpn-sub", qrStyle: "liquid", logo: "UNVIDark" },
  ],
};

export function ServiceView({ formData }: { formData: Record<string, unknown> }) {
  return <SchemaRenderer node={manifest} formData={formData} />;
}
```

### Localization

Built-in component texts (dialog close button, select and date picker placeholders, date picker labels and presets, copy/reveal buttons) come from a locale dictionary. Supported locales are `zh-CN` (default) and `ru`. Month and weekday names are produced by `Intl.DateTimeFormat` for the active locale; weeks always start on Monday.

```tsx
import { SbuiLocaleProvider } from "@unvislate/sbui-sdk";

<SbuiLocaleProvider locale="ru">
  <App />
</SbuiLocaleProvider>
```

Without a provider components render in `zh-CN`. Explicit `placeholder` props still take precedence over the dictionary.

---

## Development

```bash
npm ci
npm run typecheck
npm run build
```

---

## License

Licensed under the **Apache License 2.0** — see [`LICENSE`](LICENSE).

Copyright © 2026 [UNVISLATE](https://github.com/UNVISLATE)
