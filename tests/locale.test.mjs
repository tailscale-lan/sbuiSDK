import test from "node:test";
import assert from "node:assert/strict";
import { localizeNode, messages } from "../src/components/locale/messages.ts";

test("component catalogs have the same non-empty keys", () => {
  for (const labels of Object.values(messages)) {
    assert.deepEqual(Object.keys(labels).sort(), Object.keys(messages.ru).sort());
    assert.ok(Object.values(labels).every(value => value.trim()));
  }
});

test("only presentation fields change and the source stays intact", () => {
  const node = { label: "Original", value: "USD", i18n: {
    label: { en: "Pay", zh: "支付" }, value: { zh: "changed" }, action: { zh: "bad" }
  }};
  assert.deepEqual(localizeNode(node, "zh-CN"), {label: "支付", value: "USD"});
  assert.equal(localizeNode(node, "de").label, "Pay");
  assert.equal(node.label, "Original");
});

test("option labels change without changing selected values or prices", () => {
  const option = { value: "month", price_delta: 7, label: "Month", i18n: {
    label: { "zh-CN": "月" }, value: { "zh-CN": "year" }
  }};
  const node = { type: "select", options: [option] };
  assert.deepEqual(localizeNode(node, "zh-CN").options, [{value: "month", price_delta: 7, label: "月"}]);
  assert.equal(node.options[0].label, "Month");
});

test("content is translated on text nodes but preserved on copy widgets", () => {
  const node = { content: "original", label: "Token", i18n: {
    label: { "zh-CN": "令牌" }, content: { "zh-CN": "内容" }
  }};
  assert.equal(localizeNode({ ...node, type: "text" }, "zh-CN").content, "内容");
  for (const type of ["key", "secret", "copy_field", "qr"]) {
    const result = localizeNode({ ...node, type }, "zh-CN");
    assert.equal(result.label, "令牌");
    assert.equal(result.content, "original");
  }
});
