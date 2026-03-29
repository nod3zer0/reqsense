# AI-based Software Requirements Engineering Platform

SvelteKit 5 app for analyzing software requirements against IEEE 29148-style quality criteria:

- Ambiguity
- Consistency
- Traceability

The frontend submits requirement text to a server action, which calls an OpenAI-compatible backend (for example CERIT-SC) and returns structured analysis.

## Run locally

1. Install dependencies:

	 ```bash
	 npm install
	 ```

2. Configure environment variables (see "Connect to AI backend" below).

3. Start development server:

	 ```bash
	 npm run dev
	 ```

4. Open the local URL shown in terminal (usually http://localhost:5173).

## Useful scripts

- `npm run dev` — start dev server
- `npm run build` — production build
- `npm run preview` — preview production build
- `npm run check` — Svelte type checks
- `npm run lint` — lint + format checks
- `npm run test` — run tests

## Project structure (what is where)

- [src/routes/+layout.svelte](src/routes/+layout.svelte)
	App shell (navigation/header + page container).

- [src/routes/+page.svelte](src/routes/+page.svelte)
	Main analyzer dashboard UI (textarea, analyze button, loading/result states).

- [src/routes/+page.server.ts](src/routes/+page.server.ts)
	Server action `analyze` that calls AI endpoint and normalizes JSON response.

- [src/app.css](src/app.css)
	Tailwind CSS import.

- [vite.config.ts](vite.config.ts)
	Vite config with SvelteKit + Tailwind plugin.

## Connect to AI backend

The server action expects an OpenAI-compatible Chat Completions endpoint.

Supported env vars (checked in this order):

- Endpoint: `CERIT_SC_API_URL` or `OPENAI_API_URL`
- API key: `CERIT_SC_API_KEY` or `OPENAI_API_KEY`
- Model (optional): `CERIT_SC_MODEL` or `OPENAI_MODEL` (fallback: `gpt-4o-mini`)
- System prompt (optional): `CERIT_SC_SYSTEM_PROMPT`

Create a local `.env.local` file in project root (git-ignored):

```env
CERIT_SC_API_URL=https://your-openai-compatible-endpoint/v1/chat/completions
CERIT_SC_API_KEY=your_secret_key
CERIT_SC_MODEL=gpt-4o-mini
CERIT_SC_SYSTEM_PROMPT=You are a professional Requirements Engineer...
```

Tracked template (safe to commit): [.env.example](.env.example)

### Expected backend behavior

The server sends:

- a fixed system prompt requiring IEEE-style analysis
- the user requirement text as the user message

The backend should return JSON with:

- `score` (0-100)
- `ambiguities` (string array)
- `consistency` (string)
- `traceability` (string)

If your provider wraps JSON in markdown code fences, the server already handles it.
