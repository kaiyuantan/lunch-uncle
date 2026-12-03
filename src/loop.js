import { buildSystemPrompt } from "./prompt.js";
import { toolDefinitions, executeTool } from "./tools.js";

const LLM_BASE_URL = "https://opencode.ai/inference/go/openai/v1/chat/completions";
const LLM_MODEL = "glm-5.3-flash";

const LLM_TIMEOUT_MS = 20_000;
const MAX_ROUNDS = 8;
const MAX_TOOL_CALLS_PER_ROUND = 3;
const MAX_TOKENS = 800;

const CONFIG_ERROR_REPLY =
  "Uncle cannot search now, the place search is not set up (missing GOOGLE_PLACES_API_KEY). Tell the owner to fix lah.";
const TOO_MANY_ROUNDS_REPLY =
  "Uncle tried too many times already. Ask something simpler.";

/** Returns a config-error reply if Uncle cannot search, else null. */
export function configErrorReply(env) {
  return env?.GOOGLE_PLACES_API_KEY ? null : CONFIG_ERROR_REPLY;
}

/** Parse tool-call arguments; always returns a plain object. */
export function parseArgs(raw) {
  try {
    const parsed = JSON.parse(raw || "{}");
    return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

/** Pull the assistant message out of a chat-completions response or throw. */
export function extractAssistantMessage(data) {
  const message = data?.choices?.[0]?.message;
  if (!message || typeof message !== "object") {
    throw new Error("LLM response had no choices[0].message");
  }
  return message;
}

/**
 * Cap tool calls per round. Dropped calls are removed from the assistant
 * message itself so every remaining tool_call gets a matching tool reply.
 */
export function limitToolCalls(assistant, max = MAX_TOOL_CALLS_PER_ROUND) {
  const calls = assistant.tool_calls ?? [];
  if (calls.length <= max) return assistant;
  return { ...assistant, tool_calls: calls.slice(0, max) };
}

/** Tool message content: a string result as-is, an error as {error}. */
export function toolContent(result, err) {
  if (err) return JSON.stringify({ error: String(err?.message ?? err) });
  return typeof result === "string" ? result : JSON.stringify(result ?? null);
}

/** Reply to use after the round cap, given the (tool-less) final message. */
export function capReply(finalMessage) {
  const text =
    typeof finalMessage?.content === "string" ? finalMessage.content.trim() : "";
  return text || TOO_MANY_ROUNDS_REPLY;
}

/**
 * Run the agentic loop for one user turn and return Uncle's reply.
 *
 * history is the prior conversation as OpenAI-style {role, content} messages.
 */
export async function runLoop(history, message, env) {
  // Without the Places key Uncle cannot search, so say so clearly.
  const configError = configErrorReply(env);
  if (configError) return configError;

  const messages = [
    { role: "system", content: buildSystemPrompt() },
    ...history,
    { role: "user", content: message },
  ];

  // One session id per turn, shared by every model call in this loop run,
  // so the OpenCode Go endpoint can route and cache consistently.
  const sessionId = crypto.randomUUID();

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const assistant = limitToolCalls(
      await callModel(messages, env, sessionId),
    );
    messages.push(assistant);

    const toolCalls = assistant.tool_calls ?? [];
    if (toolCalls.length === 0) {
      return assistant.content ?? "";
    }

    for (const call of toolCalls) {
      let content;
      try {
        const args = parseArgs(call.function.arguments);
        console.log(`round ${round}: ${call.function.name}`, args);
        content = toolContent(await executeTool(call.function.name, args, env));
      } catch (err) {
        console.log(`round ${round}: ${call.function?.name} failed`, err);
        content = toolContent(null, err);
      }
      messages.push({ role: "tool", tool_call_id: call.id, content });
    }
  }

  // Cap hit: ask once more with tools off so the last round's tool results
  // still produce an answer instead of being thrown away.
  try {
    return capReply(await callModel(messages, env, sessionId, false));
  } catch (err) {
    console.log("final summary call failed", err);
    return TOO_MANY_ROUNDS_REPLY;
  }
}

async function callModel(messages, env, sessionId, withTools = true) {
  const res = await fetch(LLM_BASE_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${env.OPENCODE_API_KEY}`,
      "x-opencode-session": sessionId,
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      messages,
      max_tokens: MAX_TOKENS,
      ...(withTools ? { tools: toolDefinitions } : {}),
    }),
    signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`LLM returned ${res.status}: ${await res.text()}`);
  }

  return extractAssistantMessage(await res.json());
}
