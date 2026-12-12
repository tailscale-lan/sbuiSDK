import type { NodeTranslations } from "../components/locale/messages";
export type ComponentType =
  // Layout Primitives
  | "row"
  | "column"
  | "card"
  | "grid"
  | "divider"
  | "space"
  // Typography & Status
  | "text"
  | "badge"
  | "alert"
  // Specialized Widgets
  | "qr"
  | "copy_field"
  | "key"
  | "secret"
  | "markdown"
  | "datepicker"
  // Form Controls
  | "input"
  | "password"
  | "toggle"
  | "checkbox"
  | "select"
  | "number"
  | "button"
  | "action_button"
  // Interactive Containers
  | "dialog";

export interface BaseNode {
  i18n?: NodeTranslations;
  type: ComponentType;
  id?: string;
  className?: string;
  style?: Record<string, string | number>;
  depends_on?: {
    field: string;
    equals?: unknown;
    in?: unknown[];
  };
}

// Layout Nodes
export interface RowNode extends BaseNode {
  type: "row";
  gap?: number | string;
  align?: "start" | "center" | "end" | "stretch";
  justify?: "start" | "center" | "end" | "between" | "around";
  wrap?: boolean;
  children: SchemaNode[];
}

export interface ColumnNode extends BaseNode {
  type: "column";
  gap?: number | string;
  align?: "start" | "center" | "end" | "stretch";
  justify?: "start" | "center" | "end" | "between";
  children: SchemaNode[];
}

export interface CardNode extends BaseNode {
  type: "card";
  variant?: "default" | "elevated" | "outline" | "ghost";
  padding?: number | string;
  header?: string;
  footer?: SchemaNode;
  children: SchemaNode[];
}

export interface GridNode extends BaseNode {
  type: "grid";
  columns?: number | string;
  gap?: number | string;
  children: SchemaNode[];
}

export interface DividerNode extends BaseNode {
  type: "divider";
  spacing?: number | string;
  orientation?: "horizontal" | "vertical";
}

export interface SpaceNode extends BaseNode {
  type: "space";
  size?: number | string;
}

// Typography Nodes
export interface TextNode extends BaseNode {
  type: "text";
  content: string;
  variant?: "h1" | "h2" | "h3" | "h4" | "body" | "caption" | "code" | "muted";
  align?: "left" | "center" | "right";
  bold?: boolean;
  color?: string;
}

export interface BadgeNode extends BaseNode {
  type: "badge";
  content: string;
  variant?: "primary" | "success" | "warning" | "danger" | "neutral";
  size?: "sm" | "md";
}

export interface AlertNode extends BaseNode {
  type: "alert";
  content?: string;
  title?: string;
  variant?: "info" | "warning" | "error" | "success";
}

export interface NumberNode extends BaseNode {
  type: "number";
  name: string;
  label?: string;
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number;
  placeholder?: string;
  help?: string;
  required?: boolean;
}

// QR Widget Node
export interface QRNode extends BaseNode {
  type: "qr";
  value: string;
  size?: number;
  logo?: "UNVI" | "UNVIDark" | "UNVILight" | string;
  logoSize?: number;
  plateRadius?: number;
  qrStyle?: "liquid" | "rounded" | "classic";
  errorCorrection?: "L" | "M" | "Q" | "H";
  color?: string;
  backgroundColor?: string;
}

// DatePicker Node
export interface DatePickerNode extends BaseNode {
  type: "datepicker";
  name: string;
  label?: string;
  mode?: "date" | "time" | "datetime" | "range";
  minDate?: string;
  maxDate?: string;
  defaultValue?: string | [string, string];
  showPresets?: boolean;
  required?: boolean;
  help?: string;
}

// Form Control Nodes
export interface InputNode extends BaseNode {
  type: "input" | "password";
  name: string;
  label?: string;
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
  help?: string;
  validation?: {
    regex?: string;
    regex_error?: string;
    min_length?: number;
    max_length?: number;
  };
}

export interface ToggleNode extends BaseNode {
  type: "toggle";
  name: string;
  label?: string;
  default?: boolean;
  help?: string;
}

export interface CheckboxNode extends BaseNode {
  type: "checkbox";
  name: string;
  label?: string;
  default?: boolean;
  help?: string;
}

export interface SelectOption {
  i18n?: NodeTranslations;
  value: string | number;
  label: string;
  description?: string;
}

export interface SelectNode extends BaseNode {
  type: "select";
  name: string;
  label?: string;
  options: SelectOption[];
  default?: string | number;
  placeholder?: string;
  help?: string;
}

export interface ButtonNode extends BaseNode {
  type: "button";
  label: string;
  variant?: "primary" | "secondary" | "danger" | "ghost" | "outline";
  action?: "submit" | "reset" | "link" | "dialog_open";
  url?: string;
  dialogId?: string;
}

export interface ActionButtonNode extends BaseNode {
  type: "action_button";
  action_key: string;
  label?: string;
  variant?: "default" | "primary" | "danger";
  disabled?: boolean;
}

// Dialog Node
export interface DialogNode extends BaseNode {
  type: "dialog";
  dialogId: string;
  title: string;
  description?: string;
  trigger?: SchemaNode;
  children: SchemaNode[];
  actions?: SchemaNode[];
}

// CopyField Widget Node
export interface CopyFieldNode extends BaseNode {
  type: "copy_field" | "key" | "secret";
  value?: string;
  label?: string;
  secret?: boolean;
  placeholder?: string;
}

export type SchemaNode =
  | RowNode
  | ColumnNode
  | CardNode
  | GridNode
  | DividerNode
  | SpaceNode
  | TextNode
  | BadgeNode
  | AlertNode
  | QRNode
  | CopyFieldNode
  | DatePickerNode
  | InputNode
  | NumberNode
  | ToggleNode
  | CheckboxNode
  | SelectNode
  | ButtonNode
  | ActionButtonNode
  | DialogNode;

export interface RootManifestSchema {
  version: "1.0";
  title?: string;
  layout: SchemaNode;
}
