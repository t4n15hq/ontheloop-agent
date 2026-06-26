# Tool Contracts

This skill assumes the host agent can call transit and scheduling tools. Tool names may vary by runtime; map local implementations to these contracts.

## Transit Lookup

### `resolve_place`

Input:

```json
{
  "query": "UIC Student Center",
  "near": {"lat": 41.87, "lng": -87.65},
  "timezone": "America/Chicago"
}
```

Output:

```json
{
  "name": "UIC Student Center East",
  "lat": 41.8719,
  "lng": -87.6482,
  "confidence": 0.82
}
```

Use for natural-language places, campus landmarks, addresses, and saved labels.

### `find_nearby_stops`

Input:

```json
{
  "lat": 41.8719,
  "lng": -87.6482,
  "modes": ["train", "bus"],
  "radiusMeters": 1200
}
```

Output: ranked stops/stations with ids, names, routes, distance, and walking estimate.

### `resolve_station_or_stop`

Input:

```json
{
  "query": "UIC-Halsted",
  "route": "Blue Line",
  "mode": "train"
}
```

Output: exact station/stop id, display name, supported routes, and possible directions.

### `get_arrivals`

Input:

```json
{
  "mode": "train",
  "route": "Blue Line",
  "stopId": "UIC-Halsted",
  "direction": "O'Hare",
  "limit": 3
}
```

Output:

```json
{
  "checkedAt": "2026-06-26T01:42:00Z",
  "arrivals": [
    {"destination": "O'Hare", "minutes": 5, "scheduled": false},
    {"destination": "O'Hare", "minutes": 13, "scheduled": false}
  ],
  "alerts": []
}
```

The agent must not invent arrivals if this tool fails or returns empty data.

### `estimate_route`

Input:

```json
{
  "origin": {"lat": 41.8719, "lng": -87.6482},
  "destination": "Damen Blue Line",
  "departAt": "now",
  "modes": ["walk", "transit"]
}
```

Output: walking time, transit time, transfers, recommended boarding stop, and route alternatives.

## User Context

### `get_user_context`

Returns saved places, default timezone, preferred transit modes, usual commute, accessibility preferences, and messaging platform preferences.

### `save_user_context`

Use only when the user clearly asks to remember a place or preference, or confirms a proposed saved context.

## Timers And Notifications

### `create_commute_timer`

Input:

```json
{
  "userId": "user-id",
  "name": "Morning Blue Line commute",
  "schedule": {"time": "08:20", "daysOfWeek": [1, 2, 3, 4, 5], "timezone": "America/Chicago"},
  "query": {
    "origin": "UIC Student Center",
    "route": "Blue Line",
    "station": "UIC-Halsted",
    "direction": "O'Hare"
  },
  "deliveryPreference": "user_default"
}
```

### `update_commute_timer`

Use when the user changes time, days, channel, route, or destination.

### `cancel_commute_timer`

Use when the user asks to stop, pause, or delete a proactive alert.

### `send_message`

Platform-neutral outbound response. The host runtime decides whether the destination is web chat, SMS, iMessage, Telegram, Slack, email, or another channel.

## Implementation Notes

- Tool outputs should include timestamps and timezone context.
- Store provider-specific identifiers outside the skill; do not pass API secrets through agent prompts.
- Prefer deterministic transit APIs for arrivals and maps/geocoding tools for place resolution.
- Use LLM reasoning for interpretation and explanation, not as the source of live transit facts.

