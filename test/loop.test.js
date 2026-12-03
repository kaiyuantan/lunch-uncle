import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseArgs,
  extractAssistantMessage,
  limitToolCalls,
  toolContent,
  capReply,
  configErrorReply,
} from "../src/loop.js";

test("parseArgs parses objects and tolerates bad input", () => {
  assert.deepEqual(parseArgs('{"a":1}'), { a: 1 });
  assert.deepEqual(parseArgs(""), {});
  assert.deepEqual(parseArgs(undefined), {});
  assert.deepEqual(parseArgs("not json"), {});
});

test("parseArgs returns {} for non-object JSON", () => {
  for (const raw of ["null", "5", '"hi"', "[1,2]", "true"]) {
    assert.deepEqual(parseArgs(raw), {});
  }
});

test("extractAssistantMessage returns the message or throws", () => {
  const msg = { role: "assistant", content: "hi" };
  assert.equal(extractAssistantMessage({ choices: [{ message: msg }] }), msg);
  for (const bad of [null, {}, { choices: [] }, { choices: [{}] }, { choices: null }]) {
    assert.throws(() => extractAssistantMessage(bad), /no choices/);
  }
});

test("limitToolCalls caps calls without mutating the input", () => {
  const calls = [1, 2, 3, 4, 5].map((n) => ({ id: String(n) }));
  const msg = { role: "assistant", tool_calls: calls };
  const limited = limitToolCalls(msg, 3);
  assert.equal(limited.tool_calls.length, 3);
  assert.equal(msg.tool_calls.length, 5);
  assert.equal(limitToolCalls(msg, 5), msg);
  const none = { role: "assistant", content: "x" };
  assert.equal(limitToolCalls(none), none);
});

test("toolContent passes strings, stringifies objects, wraps errors", () => {
  assert.equal(toolContent("ok"), "ok");
  assert.equal(toolContent({ a: 1 }), '{"a":1}');
  assert.equal(toolContent(undefined), "null");
  assert.deepEqual(JSON.parse(toolContent(null, new Error("boom"))), { error: "boom" });
  assert.deepEqual(JSON.parse(toolContent(null, "bad")), { error: "bad" });
});

test("capReply uses the final message, else the too-many-tries text", () => {
  assert.equal(capReply({ content: "  Go Tekka lah  " }), "Go Tekka lah");
  assert.match(capReply({ content: "" }), /too many times/);
  assert.match(capReply(null), /too many times/);
});

test("configErrorReply only triggers when the Places key is missing", () => {
  assert.match(configErrorReply({}), /GOOGLE_PLACES_API_KEY/);
  assert.match(configErrorReply(undefined), /GOOGLE_PLACES_API_KEY/);
  assert.equal(configErrorReply({ GOOGLE_PLACES_API_KEY: "k" }), null);
});
