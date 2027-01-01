<div align="center">

# ResearchX

**Autonomous AI Research Agent with Live Web Search, Full-Page Reading & Real-Time Reasoning Trace**

Built with **LangGraph**, **Google Gemini**, **Ateve Search & Fetch SDK**, **Express 5**, **React 19**, **Tailwind CSS v4**, and **Framer Motion**.

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![LangGraph](https://img.shields.io/badge/LangGraph-StateGraph-1C3C3C?style=flat-square)](https://langchain-ai.github.io/langgraph/)
[![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue?style=flat-square)](#license)

</div>

---

## Overview

**ResearchX** is a full-stack autonomous AI research assistant that searches the live web, extracts full webpages in Markdown, cross-checks information through a cyclic **LangGraph** workflow, and delivers structured, cited answers inside a modern conversational interface.

Instead of returning opaque answers, ResearchX streams its live execution steps (`llm` planning → `webSearch` → `fetch_url` → synthesis) directly to the UI via Server-Sent Events (SSE), collects deduplicated sources with snippets and favicons, and lets you inspect the live agent graph side by side with your chat.

---

## Key Features

### Autonomous Agent & Backend
- **Cyclic LangGraph ReAct Workflow** — `StateGraph` loops between the LLM (`gemini-3.5-flash-lite`) and tool calls until enough grounded evidence is gathered.
- **Live Web Search (`webSearch`)** — Powered by the **Ateve SDK**, returning titles, URLs, snippets, highlights, favicons, and publish dates with safe search enabled.
- **Full-Page Markdown Extraction (`fetch_url`)** — Fetches authoritative HTTP(S) pages and converts readable content into Markdown (safely capped at 12,000 characters).
- **Real-Time SSE Streaming (`POST /chat/stream`)** — Emits live `status`, `trace`, `sources`, `final`, and `error` events as the graph executes.
- **Standard REST Endpoint (`POST /chat`)** — Full backward-compatible JSON API with multi-turn `history`, `sources`, `trace`, and latency metadata (also used automatically as a fallback if streaming is unavailable).
- **Basic JWT Authentication** — Email/password registration and login backed by `bcryptjs` password hashing, signed `jsonwebtoken` Bearer tokens, a file-backed user store (`backend/data/users.json`), and `requireAuth` protection on `/chat` and `/chat/stream`.
- **Three Research Modes** — `quick`, `balanced`, and `deep` modes dynamically tune system instructions and LangGraph recursion limits.
- **Health Monitoring (`GET /health`)** — Reports server status, active model name, registered tools, and API key availability.

### Frontend Studio UI/UX
- **Protected Sign In / Create Account Screen** — Glassmorphic auth gate with password visibility toggle, inline validation, automatic JWT session restore via `/auth/me`, user-scoped `localStorage` threads, and a profile card with Sign Out in the sidebar.
- **Conversational Research Workspace** — Smooth glassmorphic layout with Dark (Obsidian) and Light (Warm Paper) themes persisted in `localStorage`.
- **Live Execution Trace Stepper** — Collapsible real-time timeline inside each assistant response showing search queries, hit counts, pages read, and step timings.
- **Rich Markdown & Citations** — Renders GFM tables, lists, blockquotes, syntax-styled code blocks with one-click copy, and clickable external citation links.
- **Inline Source Strip & Inspector Drawer** — Horizontal source cards beneath answers plus a right-side sliding drawer with searchable **Sources** and an interactive **Live Agent Graph** SVG visualizer.
- **Persistent Thread Management** — Create, search, pin, rename, delete, and export research sessions to Markdown (`.md`), all saved locally.
- **Command Palette (`Ctrl+K` / `⌘K`)** — Quickly jump between threads, run starter research templates, toggle themes, or open the Agent Graph.
- **Smart Composer** — Auto-expanding textarea, mode selector pills, character counter, `Enter` to send / `Shift+Enter` for newline, and `AbortController` **Stop** button during generation.
- **Voice Read-Aloud & Feedback** — Built-in Web Speech API playback, copy answer, regenerate response, and retry cards on errors.

---

## Architecture

```mermaid
flowchart LR
    U[User] --> UI["React 19 Frontend\n(Vite + Tailwind v4 + Framer Motion)"]
    UI -->|"GET /health"| API["Express 5 Server\n(backend/index.js)"]
    UI -->|"POST /chat/stream (SSE)\nor POST /chat"| API

    subgraph LG["LangGraph StateGraph (backend/graph.js)"]
        START(["__start__"]) --> LLM["llm Node\n(gemini-3.5-flash-lite)"]
        LLM -->|"shouldContinue()\ntool_calls > 0"| TOOLS["toolNode"]
        TOOLS -->|"webSearch"| SEARCH["Ateve Web Search"]
        TOOLS -->|"fetch_url"| FETCH["Ateve Page Fetch"]
        SEARCH --> LLM
        FETCH --> LLM
        LLM -->|"no tool calls"| END(["__end__"])
    end

    API --> START
    END -->|"response + sources + trace + meta"| API
    API -->|"SSE Events / JSON"| UI
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, Framer Motion, Lucide React, `react-markdown`, `remark-gfm` |
| **Backend** | Node.js (ESM), Express 5, `dotenv` |
| **AI Orchestration** | LangGraph (`@langchain/langgraph`), LangChain (`@langchain/core`, `langchain`), Zod |
| **LLM Provider** | Google Gemini via `@langchain/google` (`gemini-3.5-flash-lite`) |
| **Web Search & Fetch** | Ateve SDK (`ateve`) |
| **Tooling** | Nodemon, Oxlint |

---

## Project Structure

```text
ReaSearchX/
├── backend/
│   ├── config/
│   │   ├── ateve.js              # Ateve SDK client configuration
│   │   └── llm.js                # Google Gemini LLM configuration
│   ├── middleware/
│   │   └── auth.js               # JWT signing & requireAuth middleware
│   ├── routes/
│   │   └── auth.js               # /auth/register, /auth/login, /auth/me routes
│   ├── tools/
│   │   ├── fetchTool.js          # fetch_url LangChain tool (Markdown page reader)
│   │   └── webSearchTool.js      # webSearch LangChain tool (Ateve search)
│   ├── utils/
│   │   └── userStore.js          # File-backed JSON user store (backend/data/users.json)
│   ├── .env.example              # Environment variable template
│   ├── graph.js                  # LangGraph StateGraph definition & conditional edges
│   ├── index.js                  # Express 5 server (/health, /auth, /chat, /chat/stream)
│   ├── package.json
│   └── .env                      # Local environment variables (not committed)
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AuthScreen.jsx       # JWT Sign In / Create Account screen
│   │   │   ├── CommandPalette.jsx   # Ctrl+K / Cmd+K quick navigation modal
│   │   │   ├── Composer.jsx         # Floating prompt input & research mode switcher
│   │   │   ├── InspectorDrawer.jsx  # Sources list & live LangGraph visualizer
│   │   │   ├── MessageBubble.jsx    # Markdown renderer, code copy, source pills & actions
│   │   │   ├── ResearchOrb.jsx      # Animated orbital brand glyph
│   │   │   ├── Sidebar.jsx          # Session history, search, pinning & backend status
│   │   │   ├── TraceStepper.jsx     # Collapsible real-time agent reasoning timeline
│   │   │   └── WelcomeScreen.jsx    # Hero screen & starter research prompt cards
│   │   ├── lib/
│   │   │   ├── api.js               # REST + SSE client with automatic fallback
│   │   │   ├── constants.js         # Modes, starter prompts & formatting helpers
│   │   │   └── storage.js           # localStorage persistence (threads, theme, mode)
│   │   ├── App.jsx                  # Main application state & layout shell
│   │   ├── index.css                # Tailwind v4 setup, theme tokens & Markdown styles
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js               # Dev server & /api proxy configuration
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 22` (required by the Ateve SDK)
- **npm** `>= 10`
- A **Google Gemini API key**
- An **Ateve API key**

### 1. Clone the repository

```bash
git clone https://github.com/pratiksha-naktode/ReaSearchX.git
cd ReaSearchX
```

### 2. Configure & start the backend

```bash
cd backend
npm install
```

Create a `.env` file inside `backend/` (you can copy `backend/.env.example`):

```env
PORT=8000
GOOGLE_API_KEY=your_google_gemini_api_key
ATIVE_AI_KEY=your_ateve_api_key
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
```

> **Note:** `backend/config/ateve.js` checks `ATIVE_AI_KEY` first and also accepts `ATEVE_API_KEY` as a fallback. Generate a strong `JWT_SECRET` using `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. If `PORT` is omitted, Express defaults to `5000`.

Start the backend server:

```bash
# Development (auto-reload with nodemon)
npm run dev

# Or standard start
npm start
```

The API will run at `http://localhost:8000` (matching your `PORT`).

### 3. Configure & start the frontend

Open a new terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Vite starts on `http://localhost:5173` and automatically proxies `/api/*` requests to `http://localhost:8000`.

**Optional frontend environment variables:**

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_PROXY_TARGET` | `http://localhost:8000` | Dev proxy target inside `frontend/vite.config.js` |
| `VITE_API_URL` | `/api` | Override API base URL for production builds (e.g., `https://api.yourdomain.com`) |

---

## API Reference

### Authentication (`POST /auth/register`, `POST /auth/login`, `GET /auth/me`)

| Endpoint | Auth | Body / Header | Response |
| --- | --- | --- | --- |
| `POST /auth/register` | Public | `{ name, email, password }` | `201 { token, user }` |
| `POST /auth/login` | Public | `{ email, password }` | `200 { token, user }` |
| `GET /auth/me` | Bearer JWT | `Authorization: Bearer <token>` | `200 { user }` |

> Both `POST /chat` and `POST /chat/stream` require `Authorization: Bearer <token>`. Registered users are stored locally in `backend/data/users.json` (gitignored) with `bcryptjs` password hashes.

### `GET /health`
Returns server health, model configuration, tool names, and key presence flags.

```json
{
  "message": "healthy",
  "service": "ResearchX Agent API",
  "model": "gemini-3.5-flash-lite",
  "tools": ["webSearch", "fetch_url"],
  "hasGoogleKey": true,
  "hasAteveKey": true,
  "timestamp": "2027-01-01T00:00:00.000Z"
}
```

### `POST /chat`
Runs the full LangGraph research pipeline and returns a single JSON response.

**Request Body:**

```json
{
  "query": "Compare LangGraph and CrewAI for multi-agent workflows",
  "mode": "balanced",
  "history": [
    { "role": "user", "content": "Previous question" },
    { "role": "assistant", "content": "Previous answer" }
  ]
}
```

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `query` | `string` | Yes | The research question to answer |
| `mode` | `"quick" \| "balanced" \| "deep"` | No | Defaults to `"balanced"` |
| `history` | `Array<{ role, content }>` | No | Previous turns (up to the last 12 messages are sent) |

**Example `curl`:**

```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"query":"What is the latest stable version of React?","mode":"quick"}'
```

**Response Shape:**

```json
{
  "response": "Markdown formatted answer with [inline citations](https://example.com)",
  "sources": [
    {
      "title": "Source Title",
      "url": "https://example.com",
      "domain": "example.com",
      "displayUrl": "https://example.com",
      "snippet": "Excerpt from the search result...",
      "highlights": [],
      "favicon": "",
      "publishedAt": null,
      "score": null,
      "fetched": false
    }
  ],
  "trace": [
    { "id": "call_1", "type": "tool_call", "tool": "webSearch", "args": { "query": "..." } },
    { "id": "search_1", "type": "tool_result", "tool": "webSearch", "query": "...", "count": 10, "latencyMs": 352, "error": null }
  ],
  "meta": {
    "model": "gemini-3.5-flash-lite",
    "mode": "quick",
    "latencyMs": 4048,
    "stepCount": 2
  }
}
```

### `POST /chat/stream`
Same request body as `POST /chat`, returning `text/event-stream` (Server-Sent Events) for live UI progress updates:

| Event | Payload Summary |
| --- | --- |
| `status` | `{ node, label }` — Current graph node (`start`, `llm`, `toolNode`, `end`) |
| `trace` | Step object for LLM planning, tool calls, and tool results with timestamps |
| `sources` | `{ sources }` — Updated deduplicated source list after tool execution |
| `final` | Full `{ response, sources, trace, meta }` payload upon completion |
| `error` | `{ error }` — Formatted error message if execution fails |

---

## Research Modes

| Mode | Behavior | Recursion Limit |
| --- | --- | --- |
| **Quick** | Concise, direct summary with targeted verification | `12` |
| **Balanced** | Multi-source synthesis with structured headings and inline citations | `12` |
| **Deep** | Multi-angle search, full-page reads via `fetch_url`, cross-checked brief & tables | `18` |

---

## Available Scripts

### Backend (`cd backend`)
| Command | Description |
| --- | --- |
| `npm run dev` | Run Express server with Nodemon auto-reload |
| `npm start` | Run Express server with Node (`node index.js`) |

### Frontend (`cd frontend`)
| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server on port `5173` |
| `npm run build` | Build production bundle to `frontend/dist` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Lint frontend source with Oxlint |

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Enter` | Send research query |
| `Shift + Enter` | Insert newline in composer |
| `Ctrl + K` / `⌘ + K` | Open Command Palette |
| `Esc` | Close Command Palette |

---

## Troubleshooting

- **Frontend shows "Backend Offline"** — Make sure the backend server is running and its `PORT` matches `VITE_PROXY_TARGET` in `frontend/vite.config.js` (default `http://localhost:8000`).
- **API authentication errors** — Double-check that `GOOGLE_API_KEY` and `ATIVE_AI_KEY` (or `ATEVE_API_KEY`) are set accurately in `backend/.env`.
- **Keep secrets safe** — Never commit `backend/.env` to GitHub. Verify `.env` is listed in your `.gitignore`.

---

## Contributing

Contributions, issues, and feature suggestions are welcome!

1. Fork the repository
2. Create a feature branch (`git checkout -b feat/your-feature`)
3. Commit your changes (`git commit -m "Add your feature"`)
4. Push to the branch (`git push origin feat/your-feature`)
5. Open a Pull Request

---

## Author & License

Created by **Pratiksha Naktode** · Licensed under the **ISC License**.
