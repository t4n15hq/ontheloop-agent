# Conversation Workflow

## Intent Types

- `next_departure`: "next Blue Line from UIC-Halsted", "when is the bus coming?"
- `journey_plan`: "how do I get from UIC to Wicker Park?"
- `commute_timer_create`: "text me every weekday before my commute"
- `commute_timer_update`: "make that 8:10 instead"
- `commute_timer_cancel`: "stop my morning alerts"
- `service_status`: "is the Red Line delayed?"
- `saved_context`: "my usual route", "home", "work", "campus"

## Slot Resolution

Resolve these before calling tools:

- origin: explicit address/place, current location, saved place, or inferred nearby place
- destination: explicit address/place, saved place, or required follow-up
- route: line or bus route, such as Blue Line, Red Line, 8, 157
- station/stop: exact stop id or station id where possible
- direction: terminal, cardinal direction, toward-place, or destination-derived direction
- time: now by default, otherwise user-specified date/time in the user's timezone

Ask a follow-up when:

- direction is ambiguous and multiple useful answers differ
- destination is missing for a journey plan
- the user wants a recurring timer but did not specify timing or days
- the user asks for "near me" and no current or saved location is available

Do not ask a follow-up when:

- the user only needs all next arrivals at a named stop
- route direction can be safely derived from an explicit destination
- a reasonable default is obvious and can be stated

## Response Shape

For next departures:

```text
As of 8:42 PM, Blue Line from UIC-Halsted toward O'Hare: 5 min, 13 min, 22 min.
You're about a 7 min walk from UIC Student Center, so leave now for the 13 min train. The 5 min train is probably too tight.
```

For journey plans:

```text
Best option: walk 7 min to UIC-Halsted, take Blue Line toward O'Hare, get off at Damen. Next good departure is in 13 min. Total trip is about 24-29 min.
```

For uncertainty:

```text
I can check arrivals, but I need your direction: toward O'Hare or Forest Park?
```

For tool failure:

```text
I couldn't reach live CTA arrivals right now. The usual option is UIC-Halsted Blue Line, but check station boards before relying on timing.
```

## Style Rules

- Keep first response compact.
- Put the recommendation before secondary details.
- Use exact station/stop names.
- Include walking time only if an origin away from the stop is known.
- Give a backup only when it changes the user's decision.
- Avoid verbose chain-of-thought; say what was checked, not every internal step.

