// 共用的 Babel 访问器："transform" 模式把界面字符串包进 __sbT()，
// 把 toLocale*String 调用换成 __sbLS()；"collect" 模式只收集键，用于检查目录。

export const CYRILLIC = /[Ѐ-ӿ]/;
const LATIN_WORD = /[A-Za-z]{2,}/;

const LOCALE_METHODS = new Set(["toLocaleString", "toLocaleDateString", "toLocaleTimeString"]);

// 作为比较、查找参数的字面量是数据，不是界面文本。
const MATCH_METHODS = new Set([
  "includes", "startsWith", "endsWith", "indexOf", "lastIndexOf", "split", "replace",
  "replaceAll", "match", "matchAll", "search", "test", "localeCompare", "has", "get",
  "set", "delete", "getItem", "setItem", "removeItem", "querySelector",
  "querySelectorAll", "addEventListener", "removeEventListener", "getElementById",
]);
const DATA_PROP_KEYS = new Set(["value", "key", "id", "code"]);
const COMPARE_OPS = new Set(["===", "!==", "==", "!=", "in", "instanceof"]);
const SKIP_JSX_ATTRS = new Set([
  "className", "class", "key", "id", "href", "src", "type", "name", "role", "htmlFor",
  "to", "method", "action", "rel", "target", "value", "defaultValue", "pattern",
  "autoComplete", "inputMode", "lang", "dir", "style", "accept",
]);
// 拉丁文本只在这些属性里、且目录中有对应键时才翻译。
const ENGLISH_JSX_ATTRS = new Set([
  "title", "placeholder", "aria-label", "label", "alt", "description", "tooltip",
]);

export function cleanJsxText(value) {
  const lines = value.split(/\r\n|\n|\r/);
  let lastNonEmpty = 0;
  for (let i = 0; i < lines.length; i++) if (/[^ \t]/.test(lines[i])) lastNonEmpty = i;
  let str = "";
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].replace(/\t/g, " ");
    if (i !== 0) line = line.replace(/^[ ]+/, "");
    if (i !== lines.length - 1) line = line.replace(/[ ]+$/, "");
    if (line) {
      if (i !== lastNonEmpty) line += " ";
      str += line;
    }
  }
  return str;
}

function propName(node) {
  if (!node) return null;
  if (node.type === "Identifier") return node.name;
  if (node.type === "StringLiteral") return node.value;
  return null;
}

function isConsoleCall(path) {
  return Boolean(
    path.findParent(
      (p) =>
        p.isCallExpression() &&
        p.node.callee.type === "MemberExpression" &&
        p.node.callee.object.type === "Identifier" &&
        p.node.callee.object.name === "console",
    ),
  );
}

function isI18nCall(path) {
  return Boolean(
    path.findParent(
      (p) => p.isCallExpression() && p.node.callee.type === "Identifier" && p.node.callee.name === "__sbT",
    ),
  );
}

// 字符串在这些位置是数据或标识符，不是给人看的文本。
function isDataContext(path) {
  const parent = path.parent;
  const key = path.parentKey;
  switch (parent.type) {
    case "ImportDeclaration":
    case "ExportNamedDeclaration":
    case "ExportAllDeclaration":
    case "ImportExpression":
    case "TSLiteralType":
    case "TSEnumMember":
    case "TSExternalModuleReference":
    case "TSImportType":
    case "SwitchCase":
      return true;
    case "ObjectProperty":
    case "ObjectMethod":
    case "ClassProperty":
    case "ClassMethod":
      if (key === "key" && !parent.computed) return true;
      if (key === "value" && DATA_PROP_KEYS.has(propName(parent.key))) return true;
      return false;
    case "MemberExpression":
    case "OptionalMemberExpression":
      return key === "property";
    case "BinaryExpression":
      return COMPARE_OPS.has(parent.operator);
    case "CallExpression":
    case "OptionalCallExpression": {
      if (key !== "arguments") return false;
      const callee = parent.callee;
      if (callee.type === "Identifier" && (callee.name === "require" || callee.name === "RegExp")) return true;
      if (callee.type === "MemberExpression" || callee.type === "OptionalMemberExpression") {
        return MATCH_METHODS.has(propName(callee.property));
      }
      return false;
    }
    case "NewExpression":
      return parent.callee.type === "Identifier" && parent.callee.name === "RegExp";
    case "JSXAttribute": {
      const n = parent.name.type === "JSXIdentifier" ? parent.name.name : `${parent.name.namespace.name}:${parent.name.name.name}`;
      return SKIP_JSX_ATTRS.has(n) || n.startsWith("data-");
    }
    default:
      return false;
  }
}

function jsxAttrName(path) {
  const parent = path.parent;
  if (parent.type !== "JSXAttribute") return null;
  return parent.name.type === "JSXIdentifier" ? parent.name.name : null;
}

export function templateKey(quasis) {
  return quasis.map((q, i) => (i === 0 ? "" : `{${i - 1}}`) + (q.value.cooked ?? q.value.raw)).join("");
}

/**
 * @param {object} opts
 * @param {"transform"|"collect"} opts.mode
 * @param {(key: string) => boolean} [opts.hasKey] 是否有译文（用于拉丁文本）
 * @param {(entry: {key: string, kind: string, line: number}) => void} [opts.onKey]
 */
export function createPlugin(opts) {
  const { mode, hasKey = () => false, onKey = () => {} } = opts;
  const transform = mode === "transform";

  return ({ types: t }) => {
    const call = (key, args) =>
      t.callExpression(t.identifier("__sbT"), args ? [t.stringLiteral(key), t.arrayExpression(args)] : [t.stringLiteral(key)]);

    return {
      name: "sb-i18n",
      visitor: {
        Program: {
          exit(path, state) {
            if (!transform || !state.sbUsed) return;
            path.unshiftContainer(
              "body",
              t.importDeclaration(
                [
                  t.importSpecifier(t.identifier("__sbT"), t.identifier("__sbT")),
                  t.importSpecifier(t.identifier("__sbLS"), t.identifier("__sbLS")),
                ],
                t.stringLiteral("virtual:sb-i18n"),
              ),
            );
          },
        },

        StringLiteral(path, state) {
          const value = path.node.value;
          const cyr = CYRILLIC.test(value);
          const attr = jsxAttrName(path);
          const english = !cyr && attr !== null && ENGLISH_JSX_ATTRS.has(attr) && LATIN_WORD.test(value);
          if (!cyr && !english) return;
          if (isDataContext(path) || isConsoleCall(path) || isI18nCall(path)) return;
          const key = value;
          if (cyr) onKey({ key, kind: "string", line: path.node.loc?.start.line ?? 0 });
          else onKey({ key, kind: "english", line: path.node.loc?.start.line ?? 0 });
          if (!transform || (!cyr && !hasKey(key))) return;
          state.sbUsed = true;
          const expr = call(key);
          if (path.parent.type === "JSXAttribute") path.replaceWith(t.jsxExpressionContainer(expr));
          else path.replaceWith(expr);
          path.skip();
        },

        TemplateLiteral(path, state) {
          const quasis = path.node.quasis;
          if (!quasis.some((q) => CYRILLIC.test(q.value.cooked ?? q.value.raw))) return;
          if (path.parent.type === "TaggedTemplateExpression") return;
          if (isDataContext(path) || isConsoleCall(path) || isI18nCall(path)) return;
          const key = templateKey(quasis);
          onKey({ key, kind: "template", line: path.node.loc?.start.line ?? 0 });
          if (!transform) return;
          state.sbUsed = true;
          const exprs = path.node.expressions;
          path.replaceWith(exprs.length ? call(key, exprs) : call(key));
          path.skip();
        },

        JSXText(path, state) {
          const rendered = cleanJsxText(path.node.value);
          const key = rendered.trim();
          if (!key) return;
          const cyr = CYRILLIC.test(key);
          if (!cyr && !LATIN_WORD.test(key)) return;
          onKey({ key, kind: cyr ? "jsx" : "english", line: path.node.loc?.start.line ?? 0 });
          if (!transform || (!cyr && !hasKey(key))) return;
          state.sbUsed = true;
          const lead = rendered.match(/^\s*/)[0];
          const trail = rendered.slice(lead.length + key.length);
          let expr = call(key);
          if (lead) expr = t.binaryExpression("+", t.stringLiteral(lead), expr);
          if (trail) expr = t.binaryExpression("+", expr, t.stringLiteral(trail));
          path.replaceWith(t.jsxExpressionContainer(expr));
          path.skip();
        },

        "CallExpression|OptionalCallExpression"(path, state) {
          if (!transform) return;
          const callee = path.node.callee;
          if (callee.type !== "MemberExpression" && callee.type !== "OptionalMemberExpression") return;
          if (callee.computed || callee.property.type !== "Identifier") return;
          if (!LOCALE_METHODS.has(callee.property.name)) return;
          if (callee.object.type === "Super") return;
          state.sbUsed = true;
          path.replaceWith(
            t.callExpression(t.identifier("__sbLS"), [
              callee.object,
              t.stringLiteral(callee.property.name),
              t.arrayExpression(path.node.arguments),
            ]),
          );
        },
      },
    };
  };
}

export function parserPlugins(filename) {
  return /\.[cm]?tsx?$/.test(filename)
    ? /x$/.test(filename) ? ["typescript", "jsx"] : ["typescript"]
    : ["jsx"];
}
