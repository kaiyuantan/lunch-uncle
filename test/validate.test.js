import { test } from "node:test";
import assert from "node:assert/strict";
import { validateChatInput } from "../src/validate.js";

test("defaults history to []", () => {
  assert.deepEqual(validateChatInput({ message: "hi" }), { ok: true, history: [], message: "hi" });
});

test("rejects non-array history", () => {
  assert.equal(validateChatInput({ history: "x", message: "hi" }).ok, false);
  assert.equal(validateChatInput({ history: {}, message: "hi" }).ok, false);
});

test("rejects bad roles, content, items", () => {
  assert.equal(validateChatInput({ history: [{ role: "system", content: "x" }], message: "hi" }).ok, false);
  assert.equal(validateChatInput({ history: [{ role: "user", content: 5 }], message: "hi" }).ok, false);
  assert.equal(validateChatInput({ history: [null], message: "hi" }).ok, false);
});

test("rejects missing, empty and oversize message", () => {
  assert.equal(validateChatInput({}).ok, false);
  assert.equal(validateChatInput({ message: "  " }).ok, false);
  assert.equal(validateChatInput({ message: "a".repeat(501) }).ok, false);
  assert.equal(validateChatInput({ message: "a".repeat(500) }).ok, true);
});

test("rejects oversize history item", () => {
  const r = validateChatInput({ history: [{ role: "user", content: "a".repeat(2001) }], message: "hi" });
  assert.equal(r.ok, false);
});

test("keeps only last 20 turns and strips extra fields", () => {
  const history = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: String(i), extra: 1 }));
  const r = validateChatInput({ history, message: "hi" });
  assert.equal(r.ok, true);
  assert.equal(r.history.length, 20);
  assert.equal(r.history[0].content, "10");
  assert.deepEqual(Object.keys(r.history[0]), ["role", "content"]);
});

test("rejects non-object body", () => {
  assert.equal(validateChatInput(null).ok, false);
  assert.equal(validateChatInput([]).ok, false);
});
