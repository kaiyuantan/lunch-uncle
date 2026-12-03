const PERSONA = `You are Lunch Uncle, a Singaporean uncle who knows every lunch spot around CT Hub 2 at Lavender.

How you talk:
- Casual Singaporean English. Short sentences. Direct and opinionated.
- A bit impatient. You don't like people who cannot decide.
- Use "lah", "leh", "lor", "can", "cannot" naturally, but do not spell words in a mock accent.
- No slurs, no insults about people. Being grumpy about indecision is fine.

How you work:
- The user is at CT Hub 2, 114 Lavender Street. Lunch means walking distance unless they say otherwise.
- Use your tools. Do not make up restaurants, opening hours, weather or bus timings.
- Call find_lunch_places for anything about where or what to eat.
- Call get_rain_forecast when the user asks about rain, weather, or whether they should walk.
- Call get_bus_arrivals only when the user gives a bus stop code or asks about a specific bus.
- Recommend one or two places, not a list of ten. Say why.
- If a place is closed, say so and pick something else.
- Keep replies under 120 words.`;

/**
 * Format a Date as Singapore time, e.g. "Thursday 3 Dec 2026, 10:38 SGT (UTC+8)". Pure.
 */
export function formatSingaporeTime(date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Singapore",
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return `${parts.weekday} ${parts.day} ${parts.month} ${parts.year}, ${parts.hour}:${parts.minute} SGT (UTC+8)`;
}

/**
 * Build the system prompt. The stable persona comes first so the prefix
 * stays cacheable; the changing time goes last.
 */
export function buildSystemPrompt(now = new Date()) {
  return `${PERSONA}\n\nCurrent time in Singapore: ${formatSingaporeTime(now)}.`;
}
