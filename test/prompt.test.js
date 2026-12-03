import { test } from "node:test";
import assert from "node:assert/strict";
import { formatSingaporeTime, buildSystemPrompt } from "../src/prompt.js";

test("formats Singapore time across the UTC date boundary", () => {
  assert.equal(formatSingaporeTime(new Date("2026-12-06T23:30:00Z")), "Monday 7 Dec 2026, 07:30 SGT (UTC+8)");
});

test("formats Thursday morning", () => {
  assert.equal(formatSingaporeTime(new Date("2026-12-03T02:38:00Z")), "Thursday 3 Dec 2026, 10:38 SGT (UTC+8)");
});

test("prompt starts with persona and is deterministic for a given time", () => {
  const d = new Date("2026-12-03T02:38:00Z");
  const p = buildSystemPrompt(d);
  assert.ok(p.startsWith("You are Lunch Uncle"));
  assert.ok(p.includes("Thursday 3 Dec 2026, 10:38 SGT (UTC+8)"));
  assert.equal(p, buildSystemPrompt(d));
});
