import { useSbuiLocale } from "../locale/Provider";
import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./LanguagePicker.css";

export interface LanguagePickerProps {
  /** 可选语言（BCP 47 标签），顺序即列表顺序。 */
  locales: string[];
  /** 当前语言。 */
  value: string;
  onChange: (locale: string) => void;
  /** 语言的显示名称，默认用该语言自己的写法（English、Русский）。 */
  getName?: (locale: string) => string;
  /** 弹出列表与按钮的对齐方向。 */
  align?: "start" | "end";
  /** 窄屏只显示图标，不显示当前语言名。 */
  compact?: boolean;
  className?: string;
}

const MOBILE_QUERY = "(max-width: 640px)";
const POPOVER_GAP = 6;
const VIEWPORT_MARGIN = 8;

function nativeName(locale: string): string {
  try {
    const name = new Intl.DisplayNames([locale], { type: "language" }).of(locale);
    return name ? name.charAt(0).toLocaleUpperCase(locale) + name.slice(1) : locale;
  } catch {
    return locale;
  }
}

function useMediaQuery(query: string): boolean {
  const get = () => typeof window !== "undefined" && window.matchMedia(query).matches;
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

const GlobeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <path d="M2 12h20" />
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
  </svg>
);

const ChevronIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

/**
 * 折叠式语言选择器：平时只占一个按钮，点开后是列表，窄屏改为底部弹出面板。
 */
export const LanguagePicker: React.FC<LanguagePickerProps> = ({
  locales,
  value,
  onChange,
  getName = nativeName,
  align = "end",
  compact = true,
  className = "",
}) => {
  const { labels } = useSbuiLocale();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const isMobile = useMediaQuery(MOBILE_QUERY);

  const items = useMemo(() => locales.map((l) => ({ locale: l, name: getName(l) })), [locales, getName]);

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }, []);

  // 打开时高亮当前语言；先隐藏，等定位完成再显示，避免闪到左上角
  const openPicker = () => {
    setActive(Math.max(0, locales.indexOf(value)));
    setPos({ opacity: 0 });
    setOpen(true);
  };

  const choose = (locale: string) => {
    close(true);
    if (locale !== value) onChange(locale);
  };

  // 弹出层挂到 body 上用 fixed 定位，避免被页眉等容器的 overflow 裁掉；
  // 下方空间不够时向上展开。
  useLayoutEffect(() => {
    if (!open || isMobile) return;
    const place = () => {
      const t = triggerRef.current?.getBoundingClientRect();
      const p = panelRef.current?.getBoundingClientRect();
      if (!t || !p) return;
      const below = window.innerHeight - t.bottom - POPOVER_GAP - VIEWPORT_MARGIN;
      const up = below < p.height && t.top > below;
      const top = up ? t.top - POPOVER_GAP - p.height : t.bottom + POPOVER_GAP;
      let left = align === "end" ? t.right - p.width : t.left;
      left = Math.min(Math.max(VIEWPORT_MARGIN, left), window.innerWidth - p.width - VIEWPORT_MARGIN);
      setPos({ top: Math.max(VIEWPORT_MARGIN, top), left });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, isMobile, align, items.length]);

  useEffect(() => {
    if (open) panelRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!panelRef.current?.contains(target) && !triggerRef.current?.contains(target)) close(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, close]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!items.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((a) => (a + step + items.length) % items.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = items[active];
      if (item) choose(item.locale);
    } else if (e.key === "Tab") {
      close(false);
    }
  };

  const current = getName(value);

  const list = (
    <>
      <ul id={listId} className="sbui-lang-list" role="listbox" aria-label={labels.language}>
        {items.map((item, i) => (
          <li
            key={item.locale}
            role="option"
            data-index={i}
            lang={item.locale}
            aria-selected={item.locale === value}
            className={`sbui-lang-option${i === active ? " is-active" : ""}${item.locale === value ? " is-selected" : ""}`}
            onMouseEnter={() => setActive(i)}
            onClick={() => choose(item.locale)}
          >
            <span className="sbui-lang-name">{item.name}</span>
            {item.locale === value && (
              <svg className="sbui-lang-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
          </li>
        ))}
      </ul>
    </>
  );

  const panel = isMobile ? (
    <div className="sbui-lang-sheet-backdrop" onMouseDown={() => close(false)}>
      <div
        ref={panelRef}
        className="sbui-lang-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={labels.language}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="sbui-lang-sheet-handle" aria-hidden="true" />
        <div className="sbui-lang-sheet-title">{labels.language}</div>
        {list}
      </div>
    </div>
  ) : (
    <div ref={panelRef} className="sbui-lang-popover" style={pos} tabIndex={-1} onKeyDown={onKeyDown}>
      {list}
    </div>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`sbui-lang-trigger${compact ? " is-compact" : ""}${open ? " is-open" : ""} ${className}`}
        aria-haspopup={isMobile ? "dialog" : "listbox"}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${labels.language}: ${current}`}
        title={current}
        onClick={() => {
          if (open) close(false);
          else openPicker();
        }}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            openPicker();
          }
        }}
      >
        <GlobeIcon />
        <span className="sbui-lang-current" lang={value}>
          {current}
        </span>
        <span className="sbui-lang-chevron">
          <ChevronIcon />
        </span>
      </button>
      {open && typeof document !== "undefined" && createPortal(panel, document.body)}
    </>
  );
};

export default LanguagePicker;
