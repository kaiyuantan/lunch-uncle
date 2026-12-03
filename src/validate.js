export const MAX_MESSAGE_CHARS = 500;
export const MAX_HISTORY_ITEM_CHARS = 2000;
export const MAX_HISTORY_TURNS = 20;
const ALLOWED_ROLES = new Set(["user", "assistant"]);

/**
 * Validate and normalise the body of a /chat request. Pure.
 * Returns {ok: true, history, message} or {ok: false, error}.
 * History is a sliding window of the last MAX_HISTORY_TURNS items.
 */
export function validateChatInput(body) {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Body must be a JSON object" };
  }

  const { message } = body;
  const rawHistory = body.history === undefined ? [] : body.history;

  if (typeof message !== "string" || message.trim() === "") {
    return { ok: false, error: "message is required" };
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    return {
      ok: false,
      error: `message must be at most ${MAX_MESSAGE_CHARS} characters`,
    };
  }

  if (!Array.isArray(rawHistory)) {
    return { ok: false, error: "history must be an array" };
  }

  const window = rawHistory.slice(-MAX_HISTORY_TURNS);
  const history = [];
  for (const item of window) {
    if (item === null || typeof item !== "object" || Array.isArray(item)) {
      return { ok: false, error: "history items must be objects" };
    }
    if (!ALLOWED_ROLES.has(item.role)) {
      return {
        ok: false,
        error: 'history item role must be "user" or "assistant"',
      };
    }
    if (typeof item.content !== "string") {
      return { ok: false, error: "history item content must be a string" };
    }
    if (item.content.length > MAX_HISTORY_ITEM_CHARS) {
      return {
        ok: false,
        error: `history item content must be at most ${MAX_HISTORY_ITEM_CHARS} characters`,
      };
    }
    history.push({ role: item.role, content: item.content });
  }

  return { ok: true, history, message };
}
