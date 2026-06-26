# OnTheLoop Agent Skill

This repository packages a platform-agnostic agent skill for conversational public-transit assistance.

Use this repo when you want an AI agent to answer questions like "when is the next Blue Line from UIC-Halsted?" or "remind me before my weekday commute" while leaving the actual chat channel up to the host app.

The skill teaches an AI agent how to:

- answer live transit timing questions
- resolve natural-language places like "UIC Student Center"
- plan a route using live arrivals, walking time, and service context
- create, update, and cancel proactive commute reminders
- send responses through whatever platform the user chooses later

It intentionally does not depend on iMessage, Telegram, SMS, or any single chat platform. Those are delivery channels. The skill defines the agent behavior and the tool contracts that a host app should provide.

## What This Repo Is

This repo is the skill layer: prompts, workflow rules, tool contracts, timer policy, and tests that describe how an agent should behave.

It is not a full production backend by itself. To run the skill against real transit data, a host app or MCP server must provide the runtime tools in `references/tool-contracts.md` and keep API keys in its own environment.

## How The Whole Flow Works

```mermaid
flowchart TD
  User["User on any channel"] --> Channel["Chat platform adapter"]
  Channel --> Agent["Transit Journey Agent"]
  Agent --> Skill["ontheloop-agent skill"]
  Skill --> Intent["Understand intent and missing details"]
  Intent --> Tools["Runtime tools"]
  Tools --> Places["Place and stop resolver"]
  Tools --> Arrivals["Live transit arrivals"]
  Tools --> Routing["Walking/transit route estimate"]
  Tools --> Timers["Reminder/timer store"]
  Places --> Agent
  Arrivals --> Agent
  Routing --> Agent
  Timers --> Agent
  Agent --> Response["Practical journey advice"]
  Response --> Channel
  Channel --> User
```

## Example Interaction

User:

```text
hey ai agent. when is the next blue line from uic halsted station im near uic student centre rn
```

Agent flow:

1. Detects intent: `next_departure`.
2. Resolves "UIC student centre" to a real place or current user context.
3. Resolves "UIC-Halsted" as the CTA Blue Line station.
4. Checks live CTA arrivals.
5. Estimates walking time from UIC Student Center to UIC-Halsted.
6. Replies with a recommendation, not just raw data.

Example response:

```text
As of 8:42 PM, Blue Line from UIC-Halsted toward O'Hare is due in 5, 13, and 22 min.
You're about a 7 min walk from UIC Student Center, so the 5 min train is tight. Leave now and aim for the 13 min train.
```

If direction is ambiguous, the agent asks one short follow-up:

```text
Toward O'Hare or Forest Park?
```

## Proactive Timer Flow

User:

```text
remind me every weekday at 8:20 before my commute
```

Agent flow:

1. Resolves what "my commute" means from saved context.
2. If needed, asks for route, origin, destination, or direction.
3. Confirms the recurring reminder.
4. Creates a timer through the host app's scheduling tool.
5. When the timer fires, the host app calls the same transit tools.
6. Agent sends a concise recommendation through the user's preferred channel.

Example timer message:

```text
Blue Line from UIC-Halsted toward O'Hare: 6, 14, 23 min. Normal service. From UIC Student Center, leave in the next 3 min to comfortably catch the 14 min train.
```

## Repo Layout

```text
.
├── .env.example
├── SKILL.md
├── agents/
│   └── openai.yaml
├── scripts/
│   ├── demo-agent.mjs
│   ├── live-cta-smoke.mjs
│   └── test-on-the-loop.mjs
└── references/
    ├── conversation-workflow.md
    ├── timer-policy.md
    └── tool-contracts.md
```

## What Each File Does

`SKILL.md` is the main agent skill. Its metadata tells an agent when to load this skill, and its body gives the core workflow.

`references/conversation-workflow.md` describes how to classify user intent, resolve missing details, and write useful responses.

`references/tool-contracts.md` defines the runtime tools the host app should expose, such as `resolve_place`, `get_arrivals`, `estimate_route`, and `create_commute_timer`.

`references/timer-policy.md` defines how proactive reminders should be created, confirmed, updated, executed, and cancelled.

`agents/openai.yaml` contains UI metadata for agent environments that support skill discovery.

`scripts/demo-agent.mjs` is a chat-style live demo for the UIC-Halsted Blue Line use case.

`scripts/test-on-the-loop.mjs` is a local mock harness that checks the skill package and simulates representative agent flows without requiring live transit API keys.

`scripts/live-cta-smoke.mjs` checks the skill against a running OnTheLoop API and live CTA-backed routes.

`.env.example` documents the environment variables a host app can use without including real secrets.

## Runtime Requirements

This repo is only the skill layer. A production agent also needs a host app or MCP server that implements the tools described in `references/tool-contracts.md`.

At minimum, the runtime should provide:

- `resolve_place`
- `find_nearby_stops`
- `resolve_station_or_stop`
- `get_arrivals`
- `estimate_route`
- `get_user_context`
- `create_commute_timer`
- `update_commute_timer`
- `cancel_commute_timer`
- `send_message`

The skill should never contain API keys, messaging credentials, or provider secrets. Keep those in the host app's environment or secret store.

## Keys And Services

The agent can run in different modes depending on which services you connect. Train and bus keys are separate; having one does not automatically enable the other.

| Service | Environment variable | Needed for | How to get it |
| --- | --- | --- | --- |
| CTA Train Tracker | `CTA_TRAIN_API_KEY` | Live CTA "L" arrivals, station predictions, route train locations | Apply on the official [CTA Train Tracker API Key Application](https://www.transitchicago.com/developers/traintrackerapply/) page. CTA assigns the key after you agree to the developer terms and request a key. The Train Tracker docs show `key` as a required query parameter for arrivals. |
| CTA Bus Tracker | `CTA_BUS_API_KEY` | Live CTA bus routes, stops, directions, predictions | Create or sign into a Bus Tracker account, then follow **My Account > Developer API** from the official [CTA Bus Tracker API](https://www.transitchicago.com/developers/bustracker/) page. |
| Google Maps Platform | `GOOGLE_MAPS_API_KEY` | Geocoding places, walking estimates, directions, richer route planning | Create a key in Google Cloud Console using the [Google Maps API key guide](https://developers.google.com/maps/documentation/javascript/get-api-key). Enable the APIs your runtime uses, usually Geocoding API, Directions API or Routes API, and Places API. Restrict the key by API and allowed backend origin or IP. |
| LLM provider | Provider-specific, such as `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `GEMINI_API_KEY` | Optional natural-language parsing, richer agent reasoning, and response generation if the host app does not already provide an agent runtime | Use whatever LLM provider your agent stack already uses. If you specifically want Gemini or Gemini Maps grounding, create or view a key in [Google AI Studio](https://ai.google.dev/gemini-api/docs/api-key). |
| Messaging provider | Provider-specific | Sending messages through iMessage, SMS, Telegram, Slack, web chat, voice, or another channel | Configure this in the host app. The skill only calls a generic `send_message` tool; it should not know provider tokens directly. |

## Minimum Useful Setups

| Goal | Keys needed |
| --- | --- |
| Answer CTA train arrival questions | `CTA_TRAIN_API_KEY` |
| Answer CTA bus arrival questions | `CTA_BUS_API_KEY` |
| Give full journey advice with walking time | `CTA_TRAIN_API_KEY` or `CTA_BUS_API_KEY`, plus `GOOGLE_MAPS_API_KEY` |
| Parse messy natural-language requests with an LLM | Transit keys, plus the LLM key your host agent already uses, such as `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `GEMINI_API_KEY` |
| Send proactive commute reminders | Transit keys, a scheduler/timer store, saved user preferences, and the user's chosen messaging channel credentials |

## Environment Setup

Copy `.env.example` into the host app's environment and fill in only the services you plan to use. Do not commit the filled-in `.env` file.

```bash
CTA_TRAIN_API_KEY=your_cta_train_tracker_key
CTA_BUS_API_KEY=your_cta_bus_tracker_key
GOOGLE_MAPS_API_KEY=your_google_maps_platform_key
LLM_PROVIDER=openai
OPENAI_API_KEY=your_openai_api_key
# ANTHROPIC_API_KEY=your_anthropic_api_key
# GEMINI_API_KEY=your_gemini_api_key
ONTHELOOP_API_BASE=http://localhost:3100
```

For local testing against the existing OnTheLoop app, add the CTA keys to that app's `.env`, restart the app, then run this repo's live smoke test.

## Testing The Skill

Run:

```bash
npm test
```

The test harness verifies:

- the skill metadata is named `ontheloop-agent`
- required references and UI metadata exist
- a next-departure question produces the expected tool sequence and recommendation
- an ambiguous direction produces a short follow-up
- a recurring commute request creates a timer only after the required context is available

This is not a live CTA integration test. It is a contract test for the agent behavior that a real runtime should implement.

To test against a running OnTheLoop API:

```bash
npm run test:live
```

Set `ONTHELOOP_API_BASE` if the app is not running on `http://localhost:3100`.

The live smoke test checks health, resolves the Blue Line UIC-Halsted station through the app's CTA lookup endpoint, tries live train arrivals, then checks a Route 157 bus stop near UIC. If the train key is missing or inactive but the bus key works, the test still proves the bus-backed path and prints that train arrivals require a valid CTA Train Tracker key. If both keys are valid, it prints both train and bus live results.

To see a chat-style live response:

```bash
npm run demo
```

The demo uses live CTA train data from the running OnTheLoop app and a simple demo walking estimate. You can override defaults with `DEMO_ROUTE_ID`, `DEMO_STATION_NAME`, `DEMO_ORIGIN_NAME`, `DEMO_DIRECTION`, and `DEMO_WALK_MINUTES`.

## Secret Safety

- Never commit real API keys, project secrets, messaging tokens, or phone credentials.
- Keep local values in `.env`, deployment secrets, or a managed secret store.
- Rotate any key that has been pasted into an issue, README, chat transcript, screenshot, or git history.
- Restrict Google keys by API and origin/IP, and set billing alerts before production use.
- Do not pass secrets into prompts. The host app should call provider APIs directly and give the agent only the result it needs.
