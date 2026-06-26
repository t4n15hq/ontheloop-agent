# Timer Policy

## When To Create A Timer

Create a timer when the user explicitly asks for future or recurring proactive messages:

- "remind me at 8:20 every weekday"
- "text me before my commute"
- "send this every morning"
- "watch the Blue Line for me at 5"

Before creating the timer, confirm any missing required field:

- route or trip
- station/stop or origin
- direction or destination, when needed
- time
- days or recurrence
- delivery preference, if the host app has no default

## Confirmation

Do not silently create recurring timers. Confirm in one concise message:

```text
Done. I'll check Blue Line arrivals from UIC-Halsted toward O'Hare every weekday at 8:20 AM and message you on your default channel.
```

For one-off reminders, confirmation is still required but can be brief.

## Timer Execution

When a timer fires:

1. Load the timer query and user context.
2. Check live arrivals and service status.
3. Estimate whether the user can make the next useful departure.
4. Send one concise recommendation.
5. Include alerts or disruptions only when relevant.

Example:

```text
Blue Line from UIC-Halsted toward O'Hare: 6, 14, 23 min. Normal service. From UIC Student Center, leave in the next 3 min to comfortably catch the 14 min train.
```

## Timer Edits

When the user says "make that 8:10" or "not Fridays", resolve the referenced timer from recent conversation or saved timers. If multiple timers match, ask which one.

## Cancellation

When the user asks to stop messages:

- cancel the matching timer if clear
- ask a follow-up if multiple timers match
- confirm cancellation after tool success

## Quiet Hours And Safety

- Respect user quiet hours, pauses, and platform delivery preferences.
- Do not send repeated messages for the same timer firing unless the user requested escalation.
- If live transit data is unavailable at timer execution, send a degraded message only if the user has opted into fallback alerts; otherwise log the failure.

