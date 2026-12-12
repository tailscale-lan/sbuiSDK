import { localizeNode } from "../locale/messages";
import { useSbuiLocale } from "../locale/Provider";
import React from "react";
import type { SchemaNode } from "../../types/schema";
import { QRCode } from "../qr";
import { DateTimePicker } from "../datepicker/DateTimePicker";
import { Row, Column, Card } from "../layout";
import { Text, Badge } from "../typography";
import { Select } from "../form/Select";
import { Dialog } from "../dialog";

export interface SchemaRendererProps {
  node: SchemaNode;
  formData?: Record<string, unknown>;
  onFormChange?: (field: string, value: unknown) => void;
  onAction?: (action: string, payload?: unknown) => void;
}

const CopyFieldComponent: React.FC<{
  id?: string;
  label?: string;
  value: string;
  secret?: boolean;
  className?: string;
  style?: React.CSSProperties;
}> = ({ label, value, secret = false, className, style }) => {
  const { labels } = useSbuiLocale();
  const [copied, setCopied] = React.useState(false);
  const [revealed, setRevealed] = React.useState(!secret);

  const handleCopy = () => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={`sbui-copy-field ${className || ""}`.trim()}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        width: "100%",
        ...style,
      }}
    >
      {label && (
        <span
          style={{
            fontSize: "12px",
            fontWeight: 500,
            color: "var(--sbui-fg-muted, #a1a1aa)",
          }}
        >
          {label}
        </span>
      )}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          background: "var(--sbui-bg-input, rgba(255, 255, 255, 0.04))",
          border: "1px solid var(--sbui-border, rgba(255, 255, 255, 0.12))",
          borderRadius: "8px",
          padding: "6px 10px",
          overflow: "hidden",
        }}
      >
        <code
          style={{
            flex: 1,
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontFamily: "var(--sbui-font-mono, monospace)",
            fontSize: "12px",
            color: "var(--sbui-fg, #e4e4e7)",
          }}
        >
          {revealed ? value : "••••••••••••••••••••••••••••"}
        </code>
        <div style={{ display: "flex", alignItems: "center", gap: "4px", flexShrink: 0 }}>
          {secret && (
            <button
              type="button"
              onClick={() => setRevealed(!revealed)}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "4px",
                color: "var(--sbui-fg-muted, #a1a1aa)",
                display: "flex",
                alignItems: "center",
              }}
              title={revealed ? labels.hide : labels.show}
            >
              {revealed ? (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              background: copied ? "rgba(16, 185, 129, 0.15)" : "rgba(255, 255, 255, 0.08)",
              border: copied ? "1px solid rgba(16, 185, 129, 0.4)" : "1px solid rgba(255, 255, 255, 0.12)",
              color: copied ? "#10b981" : "var(--sbui-fg, #e4e4e7)",
              borderRadius: "6px",
              padding: "4px 8px",
              fontSize: "11px",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            {copied ? (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            ) : (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            )}
            <span>{copied ? labels.copied : labels.copy}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const SchemaDialogRenderer: React.FC<SchemaRendererProps & { node: Extract<SchemaNode, { type: "dialog" }> }> = ({
  node,
  formData,
  onFormChange,
  onAction,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);

  const handleAction = (action: string, payload?: unknown) => {
    if (action === "close" || action === "close_dialog") {
      setIsOpen(false);
    }
    onAction?.(action, payload);
  };

  return (
    <>
      {node.trigger && (
        <div onClick={() => setIsOpen(true)} style={{ display: "inline-block" }}>
          <SchemaRenderer
            node={node.trigger}
            formData={formData}
            onFormChange={onFormChange}
            onAction={(action, payload) => {
              if (action === "open" || action === "open_dialog" || (payload as any)?.dialogId === node.dialogId) {
                setIsOpen(true);
              } else {
                handleAction(action, payload);
              }
            }}
          />
        </div>
      )}
      <Dialog
        open={isOpen}
        onClose={() => setIsOpen(false)}
        title={node.title}
        description={node.description}
        className={node.className}
        footer={
          node.actions && node.actions.length > 0 ? (
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              {node.actions.map((act, idx) => (
                <SchemaRenderer
                  key={act.id || idx}
                  node={act}
                  formData={formData}
                  onFormChange={onFormChange}
                  onAction={handleAction}
                />
              ))}
            </div>
          ) : undefined
        }
      >
        {(node.children || []).map((child, idx) => (
          <SchemaRenderer
            key={child.id || idx}
            node={child}
            formData={formData}
            onFormChange={onFormChange}
            onAction={handleAction}
          />
        ))}
      </Dialog>
    </>
  );
};

export const SchemaRenderer: React.FC<SchemaRendererProps> = ({
  node,
  formData = {},
  onFormChange,
  onAction,
}) => {
  const { locale } = useSbuiLocale();
  if (!node || typeof node !== "object") return null;
  node = localizeNode(node, locale);

  // 1. Evaluate depends_on condition
  if (node.depends_on) {
    const parentVal = formData[node.depends_on.field];
    if (node.depends_on.equals !== undefined && String(parentVal ?? "") !== String(node.depends_on.equals)) {
      return null;
    }
    if (node.depends_on.in !== undefined && !node.depends_on.in.some((item) => String(item) === String(parentVal))) {
      return null;
    }
  }

  // 2. Render matching component
  switch (node.type) {
    case "row":
      return (
        <Row
          gap={node.gap}
          align={node.align}
          justify={node.justify}
          wrap={node.wrap}
          className={node.className}
          style={node.style}
        >
          {(node.children || []).map((child, idx) => (
            <SchemaRenderer
              key={child.id || idx}
              node={child}
              formData={formData}
              onFormChange={onFormChange}
              onAction={onAction}
            />
          ))}
        </Row>
      );

    case "column":
      return (
        <Column
          gap={node.gap}
          align={node.align}
          justify={node.justify}
          className={node.className}
          style={node.style}
        >
          {(node.children || []).map((child, idx) => (
            <SchemaRenderer
              key={child.id || idx}
              node={child}
              formData={formData}
              onFormChange={onFormChange}
              onAction={onAction}
            />
          ))}
        </Column>
      );

    case "card":
      return (
        <Card
          header={node.header}
          footer={
            node.footer ? (
              <SchemaRenderer
                node={node.footer}
                formData={formData}
                onFormChange={onFormChange}
                onAction={onAction}
              />
            ) : undefined
          }
          padding={node.padding}
          variant={node.variant}
          className={node.className}
          style={node.style}
        >
          {(node.children || []).map((child, idx) => (
            <SchemaRenderer
              key={child.id || idx}
              node={child}
              formData={formData}
              onFormChange={onFormChange}
              onAction={onAction}
            />
          ))}
        </Card>
      );

    case "grid": {
      const gridCols =
        typeof node.columns === "number"
          ? `repeat(${node.columns}, minmax(0, 1fr))`
          : node.columns || "repeat(2, minmax(0, 1fr))";
      const gapVal = typeof node.gap === "number" ? `${node.gap}px` : node.gap || "12px";
      return (
        <div
          className={`sbui-grid ${node.className || ""}`.trim()}
          style={{ display: "grid", gridTemplateColumns: gridCols, gap: gapVal, ...node.style }}
        >
          {(node.children || []).map((child, idx) => (
            <SchemaRenderer
              key={child.id || idx}
              node={child}
              formData={formData}
              onFormChange={onFormChange}
              onAction={onAction}
            />
          ))}
        </div>
      );
    }

    case "divider":
      return (
        <div
          className={`sbui-divider ${node.orientation || "horizontal"} ${node.className || ""}`.trim()}
          style={node.style}
        />
      );

    case "space": {
      const sizeVal = typeof node.size === "number" ? `${node.size}px` : node.size || "16px";
      return <div style={{ height: sizeVal, width: sizeVal }} />;
    }

    case "text":
      return (
        <Text
          content={node.content}
          variant={node.variant}
          align={node.align}
          bold={node.bold}
          color={node.color}
          className={node.className}
          style={node.style}
        />
      );

    case "badge":
      return (
        <Badge
          content={node.content}
          variant={node.variant}
          size={node.size}
          className={node.className}
          style={node.style}
        />
      );

    case "alert":
      return (
        <div
          className={`sbui-alert sbui-alert-${(node as any).variant || "info"} ${node.className || ""}`.trim()}
          style={{
            padding: "12px 14px",
            borderRadius: "10px",
            fontSize: "13px",
            lineHeight: "1.4",
            background: "rgba(0, 144, 128, 0.08)",
            border: "1px solid rgba(0, 144, 128, 0.3)",
            color: "#e4e4e7",
            ...node.style,
          }}
        >
          {(node as any).content || (node as any).title}
        </div>
      );

    case "qr":
      return (
        <QRCode
          value={node.value}
          size={node.size}
          logo={node.logo}
          logoSize={node.logoSize}
          plateRadius={node.plateRadius}
          qrStyle={node.qrStyle}
          errorCorrection={node.errorCorrection}
          color={node.color}
          backgroundColor={node.backgroundColor}
          className={node.className}
          style={node.style}
        />
      );

    case "datepicker":
      return (
        <DateTimePicker
          value={(formData[node.name] as string) || (node.defaultValue as string)}
          onChange={(val) => onFormChange?.(node.name, val)}
          label={node.label}
          mode={node.mode as "date" | "time" | "datetime"}
          minDate={node.minDate ? new Date(node.minDate) : undefined}
          maxDate={node.maxDate ? new Date(node.maxDate) : undefined}
          showPresets={node.showPresets}
          className={node.className}
          style={node.style}
        />
      );

    case "input":
    case "password": {
      const fieldVal = (formData[node.name] as string) ?? node.defaultValue ?? "";
      return (
        <div className={`sbui-input-group ${node.className || ""}`.trim()} style={{ display: "flex", flexDirection: "column", gap: "6px", width: "100%", ...node.style }}>
          {node.label && (
            <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--sbui-fg-muted, #a1a1aa)" }}>
              {node.label}
              {node.required && <span style={{ color: "#ef4444", marginLeft: "4px" }}>*</span>}
            </label>
          )}
          <input
            type={node.type === "password" ? "password" : "text"}
            value={fieldVal}
            placeholder={node.placeholder}
            onChange={(e) => onFormChange?.(node.name, e.target.value)}
            style={{
              padding: "9px 12px",
              fontSize: "13px",
              borderRadius: "10px",
              background: "var(--sbui-card-bg, #141417)",
              border: "1px solid var(--sbui-border, #27272a)",
              color: "var(--sbui-fg, #f4f4f5)",
              outline: "none",
              transition: "border-color 0.15s ease",
            }}
          />
          {node.help && <span style={{ fontSize: "11px", color: "var(--sbui-fg-subtle, #71717a)" }}>{node.help}</span>}
        </div>
      );
    }

    case "number": {
      const numVal = (formData[(node as any).name] as string | number) ?? (node as any).defaultValue ?? "";
      return (
        <div className={`sbui-input-group ${node.className || ""}`.trim()} style={{ display: "flex", flexDirection: "column", gap: "6px", width: "100%", ...node.style }}>
          {(node as any).label && (
            <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--sbui-fg-muted, #a1a1aa)" }}>
              {(node as any).label}
              {(node as any).required && <span style={{ color: "#ef4444", marginLeft: "4px" }}>*</span>}
            </label>
          )}
          <input
            type="number"
            value={numVal}
            min={(node as any).min}
            max={(node as any).max}
            step={(node as any).step}
            placeholder={(node as any).placeholder}
            onChange={(e) => onFormChange?.((node as any).name, e.target.value ? Number(e.target.value) : "")}
            style={{
              padding: "9px 12px",
              fontSize: "13px",
              borderRadius: "10px",
              background: "var(--sbui-card-bg, #141417)",
              border: "1px solid var(--sbui-border, #27272a)",
              color: "var(--sbui-fg, #f4f4f5)",
              outline: "none",
            }}
          />
          {(node as any).help && <span style={{ fontSize: "11px", color: "var(--sbui-fg-subtle, #71717a)" }}>{(node as any).help}</span>}
        </div>
      );
    }

    case "toggle": {
      const isChecked = Boolean(formData[node.name] ?? node.default ?? false);
      return (
        <div className={`sbui-toggle-group ${node.className || ""}`.trim()} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", ...node.style }}>
          <div>
            {node.label && <div style={{ fontSize: "13px", fontWeight: 500, color: "var(--sbui-fg, #f4f4f5)" }}>{node.label}</div>}
            {node.help && <div style={{ fontSize: "11px", color: "var(--sbui-fg-subtle, #71717a)" }}>{node.help}</div>}
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isChecked}
            onClick={() => onFormChange?.(node.name, !isChecked)}
            style={{
              width: "40px",
              height: "22px",
              borderRadius: "9999px",
              background: isChecked ? "var(--sbui-primary, #009080)" : "var(--sbui-surface-elevated, #27272a)",
              border: "none",
              position: "relative",
              cursor: "pointer",
              transition: "background 0.2s ease",
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: "16px",
                height: "16px",
                borderRadius: "50%",
                background: "#ffffff",
                position: "absolute",
                top: "3px",
                left: isChecked ? "21px" : "3px",
                transition: "left 0.2s ease",
              }}
            />
          </button>
        </div>
      );
    }

    case "checkbox": {
      const isChecked = Boolean(formData[node.name] ?? node.default ?? false);
      return (
        <div
          className={`sbui-checkbox-group ${node.className || ""}`.trim()}
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "10px",
            cursor: "pointer",
            userSelect: "none",
            ...node.style,
          }}
          onClick={() => onFormChange?.(node.name, !isChecked)}
        >
          <div
            role="checkbox"
            aria-checked={isChecked}
            style={{
              width: "18px",
              height: "18px",
              marginTop: "2px",
              borderRadius: "4px",
              border: `1.5px solid ${isChecked ? "var(--sbui-primary, #009080)" : "var(--sbui-border, #3f3f46)"}`,
              background: isChecked ? "var(--sbui-primary, #009080)" : "var(--sbui-surface-elevated, #18181b)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.15s ease",
              flexShrink: 0,
            }}
          >
            {isChecked && (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
          </div>
          <div style={{ flex: 1 }}>
            {node.label && (
              <div style={{ fontSize: "13px", fontWeight: 500, color: "var(--sbui-fg, #f4f4f5)", lineHeight: "1.4" }}>
                {node.label}
              </div>
            )}
            {node.help && (
              <div style={{ fontSize: "11px", color: "var(--sbui-fg-subtle, #71717a)", marginTop: "2px", lineHeight: "1.3" }}>
                {node.help}
              </div>
            )}
          </div>
        </div>
      );
    }

    case "select": {
      const selectVal = String(formData[node.name] ?? node.default ?? "");
      const opts = (node.options || []).map((o) => ({
        value: String(o.value),
        label: o.label,
        description: o.description,
      }));
      return (
        <Select
          options={opts}
          value={selectVal}
          onChange={(val) => onFormChange?.(node.name, val)}
          label={node.label}
          placeholder={node.placeholder}
          className={node.className}
          style={node.style}
        />
      );
    }

    case "button":
      return (
        <button
          type="button"
          className={`sbui-btn variant-${node.variant || "primary"} ${node.className || ""}`.trim()}
          style={node.style}
          onClick={() => onAction?.(node.action || "submit", { url: node.url, dialogId: node.dialogId })}
        >
          {node.label}
        </button>
      );

    case "action_button": {
      const actionKey = String((node as any).action_key || "").trim();
      if (!/^custom\.[a-z][a-z0-9_]{1,31}$/.test(actionKey)) {
        return null;
      }
      return (
        <button
          type="button"
          disabled={Boolean((node as any).disabled)}
          className={`sbui-btn variant-${node.variant || "default"} ${node.className || ""}`.trim()}
          style={node.style}
          onClick={() => onAction?.(actionKey, { type: "service_action", action_key: actionKey })}
        >
          {node.label || actionKey}
        </button>
      );
    }

    case "copy_field":
    case "key":
    case "secret": {
      const nodeProps = ((node as any).props as Record<string, unknown> | undefined) || {};
      const rawVal = (node as any).value ?? (node as any).content ?? nodeProps.value ?? nodeProps.content ?? "";
      const val = String(rawVal || (node as any).placeholder || "https://demo-vless.saviorbill.com/sub/demo_client_vless_token_12345");
      const lbl = (node as any).label ?? (nodeProps.label as string | undefined);
      const isSecret = node.type === "secret" || Boolean((node as any).secret || nodeProps.secret);
      return (
        <CopyFieldComponent
          id={node.id}
          label={lbl}
          value={val}
          secret={isSecret}
          className={node.className}
          style={node.style}
        />
      );
    }

    case "dialog":
      return (
        <SchemaDialogRenderer
          node={node}
          formData={formData}
          onFormChange={onFormChange}
          onAction={onAction}
        />
      );

    default:
      return null;
  }
};

function interpolatePreview(node: any, ctx: Record<string, any>, locale: string): any {
  if (!node || typeof node !== "object") return node;
  const clone = { ...localizeNode(node, locale) };
  const strKeys = ["content", "value", "url", "label", "header", "footer", "logo", "title", "description"];
  for (const k of strKeys) {
    if (typeof clone[k] === "string") {
      clone[k] = clone[k].replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_m: string, expr: string) => {
        const parts = expr.split(".");
        let cur: any = ctx;
        for (const p of parts) {
          if (cur && typeof cur === "object" && p in cur) cur = cur[p];
          else {
            cur = undefined;
            break;
          }
        }
        if (cur !== undefined && cur !== null && String(cur).trim() !== "") {
          return String(cur);
        }
        if (expr.includes("subscription_url") || expr.includes("url")) {
          return "https://demo-vless.saviorbill.com/sub/demo_client_vless_token_12345";
        }
        if (expr.includes("key")) return "DEMO-KEY-1234-5678";
        if (expr.includes("username") || expr.includes("user")) return "sb_demo_user";
        return `[${expr}]`;
      });
    }
  }
  if (clone.props && typeof clone.props === "object") {
    clone.props = interpolatePreview(clone.props, ctx, locale);
  }
  if (Array.isArray(clone.children)) {
    clone.children = clone.children.map((ch: any) => interpolatePreview(ch, ctx, locale));
  }
  return clone;
}

/**
 * ManifestLivePreview: Interactive preview container for Server-Driven UI manifests.
 * Accepts either:
 * - A full ScriptManifest object ({ client_order_form, settings_form, view_layout, layout, ... })
 * - A SchemaNode tree
 * - A JSON string
 */
export const ManifestLivePreview: React.FC<{
  manifest: unknown;
  previewType?: "client_order_form" | "settings_form" | "layout" | "view_layout";
  className?: string;
}> = ({ manifest, previewType = "client_order_form", className = "" }) => {
  const { labels, locale } = useSbuiLocale();
  const [formData, setFormData] = React.useState<Record<string, unknown>>({});

  const parsed = React.useMemo(() => {
    if (!manifest) return null;
    if (typeof manifest === "string") {
      try {
        return JSON.parse(manifest);
      } catch {
        return null;
      }
    }
    return manifest as Record<string, any>;
  }, [manifest]);

  if (!parsed || (typeof parsed === "object" && Object.keys(parsed).length === 0)) {
    return (
      <div style={{ padding: "20px", textAlign: "center", color: "var(--sbui-fg-muted, #a1a1aa)", fontSize: "13px" }}>
        {labels.empty}
      </div>
    );
  }

  // If previewType is view_layout
  if (previewType === "view_layout") {
    const viewNode = parsed.view_layout || parsed.view_manifest || parsed.view_form || parsed.service_view;
    if (viewNode && typeof viewNode === "object") {
      const mockContext = {
        public: {
          subscription_url: "https://demo-vless.saviorbill.com/sub/demo_client_vless_token_12345",
          username: "sb_demo_user",
          key: "DEMO-KEY-1234-5678",
        },
        public_data: {
          subscription_url: "https://demo-vless.saviorbill.com/sub/demo_client_vless_token_12345",
          username: "sb_demo_user",
          key: "DEMO-KEY-1234-5678",
        },
        subscription_url: "https://demo-vless.saviorbill.com/sub/demo_client_vless_token_12345",
        username: "sb_demo_user",
        key: "DEMO-KEY-1234-5678",
      };
      const interpolated = interpolatePreview(viewNode, mockContext, locale);
      return (
        <div className={`sbui-live-preview ${className}`} style={{ padding: "4px" }}>
          <SchemaRenderer
            node={interpolated}
            formData={formData}
            onFormChange={(k, v) => setFormData((prev) => ({ ...prev, [k]: v }))}
          />
        </div>
      );
    }
  }

  // If node has 'type' property directly, render it as SchemaNode
  if (parsed.type && typeof parsed.type === "string") {
    return (
      <div className={`sbui-live-preview ${className}`} style={{ padding: "8px" }}>
        <SchemaRenderer
          node={parsed as SchemaNode}
          formData={formData}
          onFormChange={(k, v) => setFormData((prev) => ({ ...prev, [k]: v }))}
        />
      </div>
    );
  }

  // If manifest has layout
  if (parsed.layout && typeof parsed.layout === "object") {
    return (
      <div className={`sbui-live-preview ${className}`} style={{ padding: "8px" }}>
        <SchemaRenderer
          node={parsed.layout}
          formData={formData}
          onFormChange={(k, v) => setFormData((prev) => ({ ...prev, [k]: v }))}
        />
      </div>
    );
  }

  // If manifest defines form fields (client_order_form or settings_form)
  const fields =
    previewType === "settings_form"
      ? parsed.settings_form
      : previewType === "client_order_form"
      ? (parsed.client_order_form || parsed.order_form)
      : (parsed.client_order_form || parsed.order_form || parsed.settings_form);

  if (Array.isArray(fields) && fields.length > 0) {
    return (
      <div className={`sbui-live-preview ${className}`} style={{ display: "flex", flexDirection: "column", gap: "14px", padding: "8px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {fields.map((field: any, idx: number) => {
            const f = localizeNode(field, locale);
            const fieldNode: any = {
              id: f.id || `f_${idx}`,
              name: f.id,
              label: f.label || f.id,
              placeholder: f.placeholder,
              help: f.description,
              required: f.required,
              defaultValue: f.default,
              depends_on: f.depends_on,
            };

            if (f.type === "select") {
              fieldNode.type = "select";
              fieldNode.options = (f.options || []).map((o: any) => ({
                value: o.value,
                label: o.label + (o.price_delta ? ` (+${o.price_delta})` : ""),
              }));
            } else if (f.type === "toggle") {
              fieldNode.type = "toggle";
            } else if (f.type === "checkbox") {
              fieldNode.type = "checkbox";
            } else if (f.type === "number" || f.type === "range") {
              fieldNode.type = "number";
              fieldNode.min = f.min;
              fieldNode.max = f.max;
              fieldNode.step = f.step;
            } else if (f.type === "datetime") {
              fieldNode.type = "datepicker";
            } else {
              fieldNode.type = f.type === "password" ? "password" : "input";
            }

            return (
              <SchemaRenderer
                key={fieldNode.id}
                node={fieldNode}
                formData={formData}
                onFormChange={(k, v) => setFormData((prev) => ({ ...prev, [k]: v }))}
              />
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "20px", textAlign: "center", color: "var(--sbui-fg-muted, #a1a1aa)", fontSize: "13px" }}>
      {previewType === "client_order_form"
        ? labels.noInput
        : labels.empty}
    </div>
  );
};

export default SchemaRenderer;
