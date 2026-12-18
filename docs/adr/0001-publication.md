# ADR 0001: Publication cleanup and licensing decisions

- Status: Accepted
- Date: 2026-12-18
- Context: preparation of the PV258 course project for a public release as
  **ReqSense**

## Context

ReqSense was developed as a team project for the PV258 *Software Requirements
Engineering* course at Masaryk University. The private GitLab repository
contains, besides the application itself:

1. evaluation artifacts produced by running ReqSense over **other student
   teams' requirement corpora** (two SRS documents provided by other teams for
   course evaluation purposes),
2. the final course report quoting and summarising those corpora,
3. course-specific scaffolding (`AGENTS.md`, scratch scripts, Vitest example
   stubs).

The repository is being published under the name ReqSense. All team
contributors (Matěj Šmida, David Skřeček, René Češka) approved the public
migration and the choice of license.

## Decisions

### 1. License: GNU AGPL-3.0

The project had no license before. We chose **AGPL-3.0-only** because:

- ReqSense is a server-rendered web application (SvelteKit); AGPL closes the
  SaaS loophole so that anyone offering a hosted, modified version must share
  the source.
- The team wants derivative work and reuse to remain free software.

The existing course-era repository had no license header anywhere, so no
third-party code licensing is affected. A full copy of the AGPL-3.0 text is
committed as [`LICENSE`](../../LICENSE), and `package.json` declares
`"license": "AGPL-3.0-only"`.

### 2. Removal of third-party material from the entire history

The following paths were removed from **every commit** of the public history
(not merely from `HEAD`) using `git filter-repo`:

- `docs/analysis_results/REMOVED/` — another team's
  requirement corpus and the analysis produced from it.
- `docs/analysis_results/REMOVED/` — another team's
  requirement corpus and the analysis produced from it.
- `docs/final-summary-report.pdf` — binary rendering of the report containing
  the removed sections.
- `docs/statistics.json` — generated statistics derived from the removed
  corpora.
- `AGENTS.md` — course scaffolding (assistant tooling notes).
- `scratch/replace.cjs` — one-off codemod script.
- `src/lib/index.ts`, `src/lib/vitest-examples/` — Svelte template stubs
  never used by the application.

The final report (`docs/final-summary-report.md`) and the statistics script
(`docs/analyze_results.py`) were **rewritten in place across the whole
history** (blob-level replacement): the sections evaluating other teams'
corpora were excised; the retained report describes the platform, the IEEE
29148 analysis framework, the self-analysis of ReqSense's own SRS, and the
discussion of AI strengths and limitations. The only analysis corpus retained
is `docs/reqsense-self-analysis.md`, produced from the team's own
specification and containing no third-party material.

Rationale: course material owned by other students must not be republished,
and a history that still contains it (reachable via old commit hashes) would
defeat the cleanup.

### 3. Rename of misleading commit message

The commit originally titled *"added conections to school API"* was renamed
to *"feat: connect to configurable OpenAI-compatible API"* in the rewritten
history: the integration was never school-specific, it targets any
OpenAI-compatible Chat Completions endpoint.

### 4. Production adapter and reproducible local backend

`@sveltejs/adapter-auto` was replaced with `@sveltejs/adapter-node`, so
`npm run build` produces a self-contained Node server (`node build/index.js`)
that runs anywhere without a platform-specific adapter. A mock
OpenAI-compatible endpoint (`scripts/mock-llm.mjs`) and an in-process mock
used by the integration tests make local development, testing, and UI
screenshots possible without any real LLM backend, API key, or cost.

### 5. Naming

The project is published as **ReqSense** (npm package name updated from the
course code `pv258`). The course origin is documented in the README for
attribution, not as a package identity.

## Consequences

- The public repository's history is clean of other teams' coursework; a
  content scan over every commit is part of the release checklist.
- License obligations for derived or hosted versions follow AGPL-3.0.
- The old GitLab project remains the private original; this repository is the
  published, sanitized mirror.
