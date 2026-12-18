# ReqSense

[![CI](https://github.com/nod3zer0/reqsense/actions/workflows/ci.yml/badge.svg)](https://github.com/nod3zer0/reqsense/actions/workflows/ci.yml)

SvelteKit 5 application that uses any OpenAI-compatible LLM endpoint to assist
with software requirements engineering tasks across the IEEE 29148 lifecycle.

ReqSense was originally developed as a team project for **PV258 Software
Requirements Engineering** at Masaryk University (Spring 2026) by
**Matěj Šmida**, **David Skřeček**, and **René Češka**.

## Features

Eight operations, each available over either a single requirement (typed text)
or a batch (uploaded `.txt` / `.md` / `.pdf` document or pasted multi-line
text):

| Operation | Single | Batch | What it does |
|---|:-:|:-:|---|
| **Analyze** | ✅ | ✅ | Quality score (0–100) with ambiguity issues, consistency and traceability feedback, and a suggested rewrite below a configurable threshold |
| **Generate** | ✅ | ✅ | Derive formal IEEE 29148 requirements (FR-01, FR-02, …) from informal stakeholder input |
| **Test cases** | ✅ | ✅ | Gherkin (Given/When/Then) scenarios — happy path plus a mandatory failure scenario per requirement |
| **Classify** | ✅ | ✅ | FR vs NFR with ISO/IEC 25010 subcategories (Performance, Security, Usability, …) |
| **EARS check** | ✅ | ✅ | Detect the EARS notation pattern, compliance verdict, and a suggested rewrite |
| **Contradictions** | — | ✅ | Surface logical conflicts between requirements in a document |
| **MoSCoW** | — | ✅ | Prioritize requirements as Must / Should / Could / Won't with justification |
| **Estimation** | — | ✅ | Fibonacci story points (1, 2, 3, 5, 8, 13, 21) with rationale |

The three batch-only operations are inherently comparative — they need a set
of requirements to be meaningful.

Additional capabilities:

- **Batch dashboard** — score distribution histogram, pass/fail rate against
  the rewrite threshold, issue counts by category, and a priority-fixes list
  (Chart.js).
- **Export** — every result table can be exported as JSON or Markdown.
- **PDF ingestion** — batch input accepts PDF files (parsed client-side-free
  via `pdfjs-dist` on the server).
- **Robust upstream handling** — endpoint-URL normalization, request
  timeouts, a single retry on transient (5xx/timeout) failures, and distinct
  error pages for timeouts, over-long documents, and upstream failures.
- **Schema normalization** — LLM output is defensively parsed and normalized
  (fenced-JSON extraction, score clamping, enum validation), so malformed
  model responses degrade gracefully instead of crashing.

## Screenshots

All screenshots were captured from the real application running the
production build against the local mock LLM endpoint with the sample
requirements shown in the images (no real API involved).

| | |
|---|---|
| ![Single-text analyze result](docs/screenshots/02-single-analyze-result.png) | ![Batch analysis dashboard](docs/screenshots/06-batch-analyze-dashboard.png) |
| ![Generated requirements](docs/screenshots/03-single-generate-result.png) | ![Batch MoSCoW prioritization](docs/screenshots/08-batch-moscow.png) |
| ![FR/NFR classification](docs/screenshots/04-single-classify-result.png) | ![Batch effort estimation](docs/screenshots/09-batch-estimation.png) |
| ![EARS compliance](docs/screenshots/05-single-ears-result.png) | ![Batch requirements list](docs/screenshots/07-batch-analyze-list.png) |

The empty form: ![Analyze form](docs/screenshots/01-single-analyze-form.png)

## Architecture

```
Browser (Svelte 5, Tailwind CSS 4)
  ├── /            Single-text page: 5 operations, one form, per-operation result views
  └── /batch       Batch page: file upload or pasted text, dashboard + list views
        │  progressive enhancement via SvelteKit form actions (use:enhance)
        ▼
SvelteKit server (+page.server.ts actions)
  ├── src/lib/server/prompts.ts   One system prompt per operation (JSON-only contracts)
  └── src/lib/server/ai.ts        Endpoint config, URL normalization,
                                  fetch + timeout + one transient retry,
                                  defensive JSON parsing and result normalization
        │  POST {model, messages, temperature: 0.2, response_format?}
        ▼
Any OpenAI-compatible Chat Completions endpoint
    (OpenAI, CERIT-SC, vLLM, LM Studio, Ollama, scripts/mock-llm.mjs, …)
```

Key design points:

- **No vendor SDK** — the server speaks plain HTTP to the Chat Completions
  API, so any compatible endpoint works.
- **Per-request config** — `getAnalyzerConfig()` reads environment variables
  on every request, so configuration can change without a rebuild.
- **Server-only prompts** — all prompts live under `src/lib/server/` and are
  never shipped to the client.
- **Output normalization** — every operation validates the model's JSON
  (clamped scores, whitelisted enums, string coercion) before it reaches the
  UI.

## Getting started

Requirements: Node.js 22+ and npm.

```bash
git clone https://github.com/nod3zer0/reqsense.git
cd reqsense
npm install
cp .env.example .env   # then edit .env
npm run dev            # http://localhost:5173
```

### Configuration

ReqSense reads an OpenAI-compatible Chat Completions endpoint from the
environment. Both naming schemes are supported; `CERIT_SC_*` takes precedence
over `OPENAI_*`:

| Variable | Meaning |
|---|---|
| `CERIT_SC_API_URL` / `OPENAI_API_URL` | Endpoint base URL, `…/v1`, or a full `…/v1/chat/completions` path (all normalized automatically) |
| `CERIT_SC_API_KEY` / `OPENAI_API_KEY` | Bearer token sent as `Authorization` |
| `CERIT_SC_MODEL` / `OPENAI_MODEL` | Model name (default: `gpt-4o-mini`) |
| `REWRITE_THRESHOLD` | Score below which a rewrite suggestion is highlighted (default: 65) |

`.env` files are git-ignored; `.env.example` is the committable template.

### Running without any real backend

A dependency-free mock of the Chat Completions API ships with the repository.
It echoes your own submitted text back with canned, clearly-labelled responses
— no network calls, no API keys, no third-party data:

```bash
node scripts/mock-llm.mjs 8899
# then in .env:
#   OPENAI_API_URL=http://127.0.0.1:8899
#   OPENAI_API_KEY=mock-key
#   OPENAI_MODEL=mock-model
npm run dev
```

### Production build and deployment

The project uses `@sveltejs/adapter-node`, so the build output is a
self-contained Node server:

```bash
npm run build
PORT=3000 HOST=0.0.0.0 \
OPENAI_API_URL=https://your-endpoint/v1 \
OPENAI_API_KEY=… \
OPENAI_MODEL=gpt-4o-mini \
node build/index.js
```

The server respects the standard adapter-node environment variables
(`PORT`, `HOST`, `ORIGIN`, `PROTOCOL_HEADER`, `HOST_HEADER`,
`BODY_SIZE_LIMIT`); see the [SvelteKit adapter-node
docs](https://svelte.dev/docs/kit/adapter-node#Environment-variables) for
reverse-proxy notes.

## Privacy, cost, and rate limits

- **What leaves your machine:** the requirement text you submit is sent to
  the configured LLM endpoint together with the operation's system prompt.
  No analytics, telemetry, or third-party calls exist anywhere in the app.
- **Self-hosting option:** point `OPENAI_API_URL` at a local model server
  (Ollama, LM Studio, vLLM) or at the bundled mock — then requirement text
  never leaves your host.
- **Cost:** every operation is one chat completion (temperature 0.2,
  optional `max_tokens` cap of 16 000 for test-case generation). Batch
  analysis of a whole document is a single request, not one per requirement;
  cost therefore scales with document size, not requirement count.
- **Rate limits:** the server performs at most one retry per request, and
  only for transient failures (5xx responses or timeouts). There is no
  automatic backoff loop, so a rate-limited endpoint (429) surfaces as a
  clear error rather than a retry storm. Timeouts range from 45 s
  (single-text analyze) to 180 s (batch test cases) and produce a
  user-readable 504 page.
- **Data retention:** ReqSense stores nothing — no database, no logs of
  submitted text, no session state beyond SvelteKit form payloads. What the
  upstream endpoint retains is governed by that provider's policy.

## Development

```bash
npm run dev          # dev server with HMR
npm run check        # svelte-check typecheck
npm run lint         # prettier --check + eslint
npm run format       # prettier --write
npm test             # vitest (server + client projects)
```

### Tests

The test suite runs entirely offline against an in-process mock of the
Chat Completions endpoint (`TEST=true` disables SvelteKit's client/server
module guard so server actions can be exercised directly):

- `src/lib/server/__tests__/ai.test.ts` — endpoint-URL normalization,
  fenced-JSON parsing, result normalization (score clamping, enum mapping,
  placeholder text), environment-based config resolution, request shape
  (headers, body, model), retry behavior (retries on 5xx/timeout, never on
  4xx), and truncation (`finish_reason: length`) handling.
- `src/routes/actions.integration.test.ts` — runs the real SvelteKit server
  actions (all eight operations) against the in-process mock endpoint,
  including batch aggregation (scores, ambiguity counts), validation errors
  for empty input, and line-numbered list parsing.
- `src/lib/__tests__/export.test.ts` — JSON/Markdown export formatting,
  Markdown table escaping, and MoSCoW grouping order.

```bash
npm test             # all three files, 43 tests
```

CI (GitHub Actions) runs `npm run check`, `npm run lint`, `npm test`, and
`npm run build` on every push and pull request — see
`.github/workflows/ci.yml`.

### Regenerating the screenshots

```bash
node scripts/mock-llm.mjs 8899 &
npm run build
PORT=4175 OPENAI_API_URL=http://127.0.0.1:8899 OPENAI_API_KEY=mock-key \
  OPENAI_MODEL=mock-model node build/index.js &
node scripts/capture-screenshots.mjs   # writes docs/screenshots/*.png
```

## Limitations

- Analysis quality depends entirely on the configured model; results are
  advisory, not a substitute for human review.
- Batch operations send the whole document in one request — very large
  documents can exceed the model's context or output limit (surfaced as a
  413-style error asking you to split the document).
- The rewrite threshold is a UI highlighting aid, not a hard quality gate.
- PDF text extraction is plain text-layer extraction; scanned PDFs without a
  text layer yield no content.

## Documentation

- [`docs/final-summary-report.md`](docs/final-summary-report.md) — final
  project report (public sections; the evaluation of other teams' corpora was
  removed before publication).
- [`docs/reqsense-self-analysis.md`](docs/reqsense-self-analysis.md) — the
  result of running ReqSense on its own SRS (110 requirements).
- [`docs/adr/0001-publication.md`](docs/adr/0001-publication.md) — publication
  decisions: history cleanup, licensing, and rename of the project.

## Authors and attribution

- **Matěj Šmida** — batch processing pipeline, classification, test-case
  generation, refactoring of the analysis core, and the review of existing
  RE platforms.
- **David Skřeček** — requirement analysis/generation/classification logic
  and prompts, dashboard and tabular results views, EARS checks,
  contradiction detection, MoSCoW prioritization, effort estimation, rewrite
  suggestions, and export functionality.
- **René Češka** — project skeleton and application shell, integration with
  the OpenAI-compatible API (environment-based endpoint/key/model
  configuration, endpoint-URL normalization, request timeout, JSON parsing of
  responses), the environment template, and the final documentation and
  report.

## License

[AGPL-3.0-only](LICENSE) — GNU Affero General Public License v3.0.
Copyright (C) 2026 Matěj Šmida, David Skřeček, René Češka.

This program is free software: you can redistribute it and/or modify it under
the terms of the GNU Affero General Public License as published by the Free
Software Foundation, version 3 only. The license applies to the SvelteKit
server and client code; if you offer ReqSense as a hosted service, you must
make the modified source available to your users (section 13 of the license).
