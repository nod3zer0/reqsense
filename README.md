# ReqSense AI — Software Requirements Engineering Platform

SvelteKit 5 application that uses an LLM (CERIT-SC / OpenAI-compatible) to assist with software requirements engineering tasks across the IEEE 29148 lifecycle.

## What it does

Eight operations available over either a single requirement (typed text) or a batch (uploaded document or pasted multi-line text):

- **Analyze** — quality score + ambiguity / consistency / traceability detection
- **Generate** — derive formal IEEE 29148 requirements from informal stakeholder input
- **Test cases** — Gherkin (Given/When/Then) scenarios, happy path + failure
- **Classify** — FR vs NFR with ISO/IEC 25010 subcategories
- **EARS check** — detect EARS notation pattern + suggest reformulation
- **Contradictions** — surface logical conflicts between requirements (batch only)
- **MoSCoW** — prioritize as Must / Should / Could / Won't (batch only)
- **Estimation** — Fibonacci story points 1, 2, 3, 5, 8, 13, 21 (batch only)

The three batch-only operations are inherently comparative — they need a set of requirements to be meaningful.

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment variables (see "Connect to AI backend" below).

3. Start dev server:

   ```bash
   npm run dev
   ```

4. Open the local URL shown in terminal (usually http://localhost:5173).

## Connect to AI backend

The server actions expect an OpenAI-compatible Chat Completions endpoint.

Supported env vars (checked in this order):

- Endpoint: `CERIT_SC_API_URL` or `OPENAI_API_URL`
- API key: `CERIT_SC_API_KEY` or `OPENAI_API_KEY`
- Model (optional): `CERIT_SC_MODEL` or `OPENAI_MODEL` (fallback: `gpt-4o-mini`)

Create a local `.env` (gitignored):

```env
CERIT_SC_API_URL=https://your-openai-compatible-endpoint/v1/chat/completions
CERIT_SC_API_KEY=your_secret_key
CERIT_SC_MODEL=qwen3.5
```

Tracked template (safe to commit): [.env.example](.env.example).

## Project context

University project for **PV258 Software Requirements Engineering** at Masaryk University, Spring 2026.
