# SimBot

**Discord bot for conversational AI + community automation** — built and operated in production for a content-creator server of **9,000+ members** (now **10,000+**). Hosting is currently **paused / archived** to control server & LLM API costs after real-world scale.

[![Status](https://img.shields.io/badge/status-Archived%20%2F%20Production%20Proven-orange)](#)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](https://nodejs.org/)
[![discord.js](https://img.shields.io/badge/discord.js-v14-blue)](https://discord.js.org/)
[![AI](https://img.shields.io/badge/AI-Groq%20LLM%20pipeline-purple)](#ai-pipeline--system-architecture)
[![License](https://img.shields.io/badge/license-MIT-lightgrey)](LICENSE)

> Portfolio project — Computer Science / AI / Cybersecurity admissions & internship applications.

---

## Overview

SimBot is a full-featured Discord.js v14 application that combines:

- a **mention-triggered conversational AI** persona (system prompt + provider failover),
- **community tooling** (verification, tickets, suggestions, music, private voice rooms),
- an **economy / rank progression** system,
- and **moderation** workflows used daily by staff on a large public server.

It was not a toy demo: it ran continuously under real traffic, rate limits, and cost pressure until the operator chose to pause infrastructure spend.

### Key features (implemented in code)

| Area | What exists |
|------|-------------|
| **Conversational AI** | `@SimBot` ping replies, `/dinguerie`, Groq multi-model fallback, optional Gemini/OpenAI, tone modes (`/ia-mode`), pause (`/pause-ia`) |
| **AI safety & FinOps** | Per-user cooldowns, channel/role gates, silent deny outside allowed channels, mention sanitization, token budgets, multi-instance dedup (`IaPingDedup`) |
| **Moderation** | Warn / mute / kick / ban (optional public announce), sanctions list, channel lock, moderator profiles |
| **Onboarding** | Welcome verification flow (role grant/remove), ticket panels |
| **Economy** | SC / SP / LP, ranks, shop, inventory, daily/weekly/monthly rewards, loans, leaderboards, canvas profile cards |
| **Community** | Suggestions voting, giveaways, YouTube/TikTok notify hooks, repertoire panels, private voice rooms |
| **Music** | Voice playback stack (`@discordjs/voice`, play-dl / ytdl, optional Spotify API) |

---

## AI pipeline & system architecture

### Tech stack

| Layer | Choice |
|-------|--------|
| Runtime | Node.js (CommonJS) |
| Discord API | `discord.js` v14 (Gateway intents + slash commands) |
| LLM (default) | [Groq](https://console.groq.com) OpenAI-compatible API — `openai/gpt-oss-20b` → `openai/gpt-oss-120b` → Qwen fallbacks |
| Optional LLMs | Google Gemini / OpenAI.com (env-driven) |
| Persistence | Prisma + SQLite (`User`, punishments, tickets, `IaPingDedup`, bot settings, …) |
| Media / canvas | `@napi-rs/canvas` for profile & welcome cards |

### Request sequence (AI ping)

```mermaid
sequenceDiagram
  participant U as Discord user
  participant D as Discord Gateway
  participant B as SimBot (messageCreate)
  participant A as Access + Cooldown
  participant P as Provider chain
  participant L as Groq / LLM API
  participant DB as SQLite (Prisma)

  U->>D: @SimBot + message
  D->>B: MESSAGE_CREATE
  B->>DB: claim IaPingDedup slot
  B->>A: channel / role / pause check
  alt denied
    A-->>B: silent no-op
  else allowed
    A->>A: per-user cooldown?
    B->>B: build system prompt + user turn
    B->>P: runAiUserTurn()
    loop providers & model fallbacks
      P->>L: chat.completions (async fetch)
      L-->>P: text or error
    end
    B->>B: sanitize @everyone / mention tokens
    B->>D: reply (allowedMentions empty)
  end
```

**Note on “memory”:** SimBot uses a **rich system prompt + single-turn user message** (plus tone nudges and optional guild emoji appendix). It does **not** persist multi-turn chat transcripts. Dedup / tone settings are what live in the database—not a conversation history store.

---

## Engineering & cost-optimization lessons

### 1. Latency & non-blocking AI I/O

LLM calls use `fetch` inside `async` handlers. The Discord client keeps pumping Gateway events while a reply is in flight; `sendTyping()` gives UX feedback. Truncation / empty-completion heuristics retry with a higher token budget once before failing over to the next model.

### 2. Spam control & FinOps (why hosting was paused)

At ~9k members, unconstrained AI pings burn rate limits and money. SimBot enforces:

- **dedicated AI channels** (+ staff channel with role gate),
- **per-user cooldowns** (default ~8s, env-tunable),
- **token caps** on ping replies,
- **provider failover** so a dead/expensive model does not take the whole feature down.

The project was **intentionally archived** once API + host costs outweighed the benefit of keeping 24/7 inference online for a large public audience.

### 3. Safety in a public multi-thousand-user environment

- System prompt + hard appendix forbid Discord mass-pings; output is **post-sanitized**.
- Prompt-extraction / model-disclosure paths are restricted.
- Staff can `/pause-ia` instantly.
- Secrets stay in `.env` (never committed); owner bypass IDs are env-only.

---

## Project structure

```text
simbot/
├── src/
│   ├── ai/                 # Façade re-exporting the LLM + access modules
│   ├── commands/           # Slash commands (economy / fun / moderation / utility)
│   ├── events/             # Gateway listeners (messageCreate, ready, bans, …)
│   ├── handlers/           # Command & event loaders
│   ├── interactions/       # Button / select / modal routers
│   ├── services/           # Domain logic (AI, economy, tickets, music, …)
│   ├── utils/              # Shared helpers, panels, logging
│   ├── data/               # Prompts, static JSON, ID references
│   ├── config.js           # Tunables + production channel/role defaults
│   ├── deploy-commands.js  # Register slash commands with Discord
│   └── index.js            # Bot entrypoint
├── prisma/                 # Schema + migrations (SQLite)
├── assets/                 # Fonts, banners, welcome art
├── scripts/                # Ops helpers (ship, flex reset, …)
├── .env.example            # Documented env template
└── package.json
```

Host entry aliases (`index.js` / `bot.js` → `load-app.js`) exist for panels that expect a root `index.js`.

---

## Local quickstart

### Prerequisites

- Node.js **18+**
- A Discord application + bot token ([Developer Portal](https://discord.com/developers/applications))
- A Groq API key ([console.groq.com](https://console.groq.com/keys)) — or another provider if you change `IA_PROVIDER_ORDER`

### Setup

```bash
git clone <your-fork-url> SimBot
cd SimBot
npm install
cp .env.example .env
# Edit .env → DISCORD_TOKEN, DISCORD_CLIENT_ID, GROQ_API_KEY, GUILD_ID
npm run deploy:commands
npm start
```

Optional: `npm run dev` for `--watch` reloads (run migrations once via `npm start` or `npm run prisma:migrate`).

### Minimal `.env`

```env
DISCORD_TOKEN=
DISCORD_CLIENT_ID=
GUILD_ID=
DATABASE_URL="file:./dev.db"
IA_PROVIDER_ORDER=groq-gpt,groq-llama
GROQ_API_KEY=
```

Invite the bot with intents enabled: **Server Members**, **Message Content**, **presence** as needed for your features.

---

## Preview

Production UI from the live server / bot-test environment (French locale).

### Economy — `/profil` canvas

![`/profil` card — coins, SP, rank, level progress](docs/preview/01-profil.png)

### Tickets — verification & support panels

| Verification onboarding | Staff / admin tickets |
|-------------------------|------------------------|
| ![Ticket verification panel](docs/preview/02-ticket-verification.png) | ![Ticket support panel](docs/preview/03-ticket-support.png) |

### Moderation — sanctions & modlog

| `/kick` | `/ban` |
|---------|--------|
| ![Kick sanction embed](docs/preview/04-kick.png) | ![Ban sanction embed](docs/preview/05-ban.png) |

| `/deban` | `/warn` |
|----------|---------|
| ![Deban embed](docs/preview/06-deban.png) | ![Warn embed](docs/preview/07-warn.png) |

| `/mute` | `/modlog` |
|---------|-----------|
| ![Mute embed with end time](docs/preview/08-mute.png) | ![Moderation log with edit/delete actions](docs/preview/09-modlog.png) |

### Economy — recurring rewards

![Daily / weekly / monthly SC rewards](docs/preview/10-rewards.png)

---


## Status

**Archived / cost-paused.** The codebase is kept as a portfolio artifact of a production Discord + LLM system operated at multi-thousand-member scale. Contributions and forks for learning are welcome under the MIT license.

## License

[MIT](LICENSE)
