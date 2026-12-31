# Changelog

All notable changes to this project are documented in this file. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project adheres to
[Semantic Versioning](https://semver.org/).

During development each change adds a fragment under `changelog.d/` instead of editing this file
(avoids merge conflicts between parallel branches). Fragments are assembled into a release section
at release time.

## [Unreleased]

See `changelog.d/`.

## [0.1.7] — 2026-12-31

Dependency and security patch release consolidating Dependabot PRs #44, #45, #46 and #47 and
upgrading direct dependencies to their latest compatible npm versions.

### Security
- Updated transitive `ws` from `8.23.1` to `8.23.4`, resolving `GHSA-rx28-c24h-x234`, `GHSA-w7p6-25gg-jppr`, `GHSA-8862-65x6-997w`, and `GHSA-25qv-j4h4-x525` (high-severity DoS advisories).
- Upgraded `hono` from `5.0.4` to `5.0.7`, resolving `GHSA-mw99-gmf7-9h45` (response body for `HEAD` requests on streaming `GET` routes is now cancelled so `HEAD /api/runs/:id/events` no longer leaks SSE subscriptions and heartbeats), `GHSA-fp85-3h2p-83r3`, and `GHSA-c3fr-c59r-vjqg`.
- Upgraded `@langchain/langgraph` from `1.8.1` to `1.8.2`, preventing `Object.prototype` pollution when `addConditionalEdges` receives inherited keys.

### Added
- Characterization and regression tests covering `HEAD /api/runs/:id/events` SSE stream cancellation and unsubscribe (`GHSA-mw99-gmf7-9h45`), Claude 5.6 models (`claude-sonnet-5-6`, `claude-opus-5-6`) across effort levels, and Anthropic structured-output rejection on `stop_reason: "schema_enforcement_failed"`.

### Changed
- HTTP server: `hono` `5.0.7`, `@hono/node-server` `2.2.0` (drops EOL Node.js 20; requires Node.js ≥ 22.12, matching our `>=22.13` engine range).
- LangChain: `@langchain/anthropic` `1.6.12`, `@langchain/core` `1.5.7`, `@langchain/google-genai` `2.3.12`, `@langchain/langgraph` `1.8.2`, `@langchain/openai` `1.9.1`, `@langchain/openrouter` `0.4.31`, `@langchain/xai` `1.5.13`, `langchain` `1.6.16`.
- Browser & PDF extraction: `playwright` `1.66.1` (bundled Chromium updated to 161.0.8219.4; README Docker tag updated to `v1.66.1-noble`; `PlaywrightSessionFactory` uses Playwright's bundled headless shell in headless mode with fallback to `executablePath`), `unpdf` `3.1.1`.
- Development tooling: `@biomejs/biome` `2.6.12` (`biome.json` schema migrated), `@vitejs/plugin-react` `6.4.0`, `tsdown` `0.23.13`, `tsx` `4.23.18`, `vite` `8.4.6`.
- Raised minimum `^` dependency ranges in `package.json` to match the verified versions.

## [0.1.6] — 2026-12-21

Dependency patch release consolidating Dependabot PRs #37, #39, #40, #41 and #42 and upgrading
direct dependencies to their latest compatible npm versions (`playwright` stays on `1.65.2`, per
`.github/dependabot.yml`).

### Added
- Characterization and regression tests covering valid/malformed DOCX extraction (`mammoth`), PDF extraction recovery after corrupt input and judge tolerance for unreadable PDFs (`unpdf`), artifact `EXTRA_MIMES` content types and non-`Error` throw containment (`hono` 5), real-socket demo chatbot SSE chat, and incomplete Anthropic stream rejection when `requireFinishSignal` is enabled (`@langchain/anthropic` / `@langchain/core`).

### Changed
- HTTP server: `hono` `5.0.4` (major: ESM-only, `c.req.json()` returns `Promise<unknown>`, non-`Error` throws are wrapped and routed to `onError` instead of escaping `app.fetch()`), `@hono/node-server` `2.1.13`.
- Document extraction: `unpdf` `3.1.0` (major: viewer layers removed from `unpdf/pdfjs`, not used here; explicit copy of `Uint8Array` retained), `mammoth` `1.13.1`.
- LangChain: `@langchain/anthropic` `1.6.10` (`requireFinishSignal` defaults on for Anthropic's native API; retired `claude-sonnet-4-5` profiles removed), `@langchain/core` `1.5.6`, `@langchain/google-genai` `2.3.11`, `@langchain/groq` `1.3.4`, `@langchain/langgraph` `1.8.1`, `@langchain/mistralai` `1.2.2`, `@langchain/ollama` `1.3.2`, `@langchain/openai` `1.9.0`, `@langchain/openrouter` `0.4.30`, `@langchain/xai` `1.5.12`, `langchain` `1.6.13`.
- Development tooling: `@biomejs/biome` `2.6.11` (`biome.json` schema migrated, union formatting updated, unused suppression removed from `ui/src/runs/RunLauncher.tsx`), `@types/node` `26.6.12`, `@types/react` `19.3.4`, `jsdom` `31.3.0`, `msw` `3.0.13`, `react-router` `8.5.5`, `tsdown` `0.23.11`, `tsx` `4.23.16`, `typescript` `7.1.2`, `vite` `8.4.5`.
- Raised minimum `^` dependency ranges in `package.json` to match the verified versions.

## [0.1.5] — 2026-12-05

Dependency and security patch release superseding Dependabot PRs #31–#34 and upgrading all outdated
packages to their latest compatible versions (first npm release after 0.1.3, incorporating the
0.1.4 Anthropic fixes and release automation).

### Security
- Updated transitive `ws` from `8.22.0` to `8.23.1`, resolving `GHSA-37g9-w4hg-h9qr` (high-severity memory exhaustion DoS via unbounded automatic pong responses).

### Changed
- LangChain: `@langchain/anthropic` 1.6.7, `@langchain/core` 1.5.2, `@langchain/google-genai` 2.3.8, `@langchain/groq` 1.3.2, `@langchain/langgraph` 1.7.7, `@langchain/mistralai` 1.2.1, `@langchain/ollama` 1.3.1, `@langchain/openai` 1.8.6, `@langchain/openrouter` 0.4.27, `@langchain/xai` 1.5.8, `langchain` 1.6.10.
- HTTP server: `hono` 4.13.23, `@hono/node-server` 2.1.11.
- Browser & PDF extraction: `playwright` 1.65.2 (bundled Chromium updated to Chrome for Testing 159 / rev 1255; README Docker tag updated to `v1.65.2-noble`), `unpdf` 2.2.3 (PDF.js v6; removed outdated `unpdf` major ignore from `.github/dependabot.yml`).
- Development tooling: `@biomejs/biome` 2.6.10 (`biome.json` schema migrated), `@types/node` 26.6.11, `@types/react` 19.3.3, `@vitejs/plugin-react` 6.3.1, `@vitest/coverage-v8` 5.1.2, `msw` 3.0.9, `react-router` 8.5.3, `tsdown` 0.23.8, `vite` 8.4.1, `vitest` 5.1.2.
- Raised minimum `^` dependency ranges in `package.json` to match the verified versions (including `@langchain/core` `^1.5.2`, `commander` `^15.1.0`, and `jsdom` `^31.0.1`).

## [0.1.4] — 2026-11-23

Bug-fix release for Anthropic models: runs on `anthropic:` models no longer fail before the first
request (they are now streamed), `effort` works on Claude Opus 4.7+ and Claude 5, and a temperature
Anthropic does not receive is reported. Releases now publish through npm Trusted Publishing and get a GitHub Release.

### Fixed
- Runs on `anthropic:` models no longer fail before the first request with "Streaming is required for operations that may take longer than 10 minutes". The output limit defaults to the model profile's maximum (64k–128k tokens), which the Anthropic SDK refuses to wait for in a single response; Anthropic models are now always called in streaming mode, with the full output limit. This affected every Anthropic run, including the default `anthropic:claude-sonnet-5-5`.
- `effort.<role>` works on Claude Opus 4.7/4.8 and the Claude 5 family (`claude-sonnet-5-5`, `claude-opus-5-5`, `claude-fable-5-2`, …). These models accept only adaptive thinking, so they now get `thinking: { type: "adaptive" }` with `outputConfig.effort` at the same level instead of a thinking budget, which was rejected before the request was sent. Other Claude models keep the budget.
- A verdict the judge model refuses to give now fails the run with "Model refused to produce the requested output" instead of "No parseable tool calls provided to AnthropicToolsOutputParser".

### Added
- `validate` and the run's event log warn when `temperature.<role>` is set for an `anthropic:` model, which does not receive it (since 0.1.3); the settings page says so under Temperature.
- The release workflow creates a GitHub Release with the version's `CHANGELOG.md` section as notes (`github-release.yml`, which can also be run by hand for an existing tag).

### Changed
- Releases publish to npm through Trusted Publishing (OIDC) instead of an npm token, so there is no staged version to approve.
- LangChain: `@langchain/anthropic` 1.6.5 and `@langchain/core` 1.4.2 (now the minimum versions in `package.json`; the streaming fix needs them), `@langchain/langgraph` 1.7.5, `@langchain/openai` 1.8.4, `@langchain/xai` 1.5.6, `@langchain/openrouter` 0.4.25, `langchain` 1.6.7.

## [0.1.3] — 2026-11-23

Dependency patch release: the LangChain group, the HTTP server, the CLI parser and the development
tooling, including the move of `@langchain/anthropic` to the Claude API version 2026-10-21, which
no longer accepts a temperature.

### Changed
- `temperature.<role>` is no longer sent to `anthropic:` models. `@langchain/anthropic` 1.6.2 moves to `@anthropic-ai/sdk` 1.x, which speaks Claude API version 2026-10-21; that version rejects `temperature`, `top_p` and `top_k` with a 400 on every model, so a configured temperature would have failed every run. Anthropic roles now sample at the model default (1.0); other providers still receive the value. The API key now travels as `Authorization: Bearer` instead of `X-Api-Key` (the API accepts both); a proxy or gateway in front of `api.anthropic.com` that reads only `X-Api-Key` needs updating.
- LangChain: `@langchain/anthropic` 1.6.2, `@langchain/core` 1.3.6, `@langchain/langgraph` 1.7.3, `@langchain/openai` 1.8.2, `@langchain/xai` 1.5.4, `@langchain/openrouter` 0.4.23, `@langchain/google-genai` 2.3.6, `langchain` 1.6.3.
- HTTP server: `hono` 4.13.19, `@hono/node-server` 2.1.9. CLI: `commander` 15.1.0.
- Development tooling: Biome 2.6.8, `@testing-library/jest-dom` 8, Vitest 5.1.1, Vite 8.3.8, `@vitejs/plugin-react` 6.3.0, tsdown 0.23.7, jsdom 31.0.1, msw 3.0.7, react-router 8.5.2. `dist/index.d.ts` now keeps the public API doc comment.

### Added
- Contract tests for the upgrades: the fake Claude API applies the real API's key and API-version checks; the UI round trip (JSON bodies, live SSE, disconnect) runs through the real Node adapter; the built package type-checks as a library consumer imports it; `--repeat` rejects zero, negative and fractional counts.

## [0.1.2] — 2026-11-12

Security patch release: closes the CodeQL findings in the HTML report, moves the HTTP server to
patched `hono` / `@hono/node-server`, and brings LangChain and the development tooling up to date.

### Security
- The HTML report escapes every value taken from the run data, including fields typed as numbers or enums (verdict status, turn counts, criterion weights, step and turn numbers, transcript role, console level) and the download MIME type. `renderHtml` is public API and `run.json` is plain data on disk, so crafted input could previously inject markup into `report.html` (CodeQL `js/html-constructed-from-input`). Output for valid runs is unchanged.
- Screenshot anchors in the report are built without the backtracking `^-+|-+$` pattern (CodeQL `js/polynomial-redos`). It was not exploitable here, because separator runs were collapsed first.
- `hono` 4.13.18 and `@hono/node-server` 2.1.8, now also the minimum versions in `package.json`. The server answers `400` to a raw backslash in the request path instead of routing `/api\health` as `/api/health` (GHSA-jpvv-r467-5p4w). The other advisories fixed in these releases concern features the app does not use (`mount()`, `validator()`, `csrf()`, `css`, `bodyLimit()`, `serveStatic()`, WebSocket upgrades).

### Changed
- LangChain: `@langchain/core` 1.3.2, `@langchain/anthropic` 1.6.0, `@langchain/openai` 1.7.0, `@langchain/xai` 1.5.0, `@langchain/google-genai` 2.3.4, `@langchain/langgraph` 1.5.2, `@langchain/openrouter` 0.4.19, `langchain` 1.5.19. Streamed tool-call arguments now travel as `tool-call-delta` slices; assembled messages and tool calls are unchanged.
- Development tooling: Biome 2.6 (configuration migrated; its new YAML formatter and linter stay off), Vitest 5.1, Vite 8.3.6, tsdown 0.23.5, jsdom 31, `@vitejs/plugin-react` 6.2.1, msw 3.0.4, react-router 8.5.1, `@types/node` 26.6.6.
- Dependabot no longer proposes `unpdf` 2.x, which requires Node.js ≥ 24 while this package supports Node.js ≥ 22.13.

### Added
- A wire-level contract test drives the real provider packages (Anthropic, OpenAI, OpenRouter, xAI) through `LangChainModelFactory` against a local fake API: tool calls from `invoke` and from sliced streams, structured output and a `createAgent` tool loop.

## [0.1.1] — 2026-10-21

Patch release for the first run from an npm install: the template target points at the demo
chatbot, which previously existed only in the repository.

### Added
- `agent-evaluator demo [--port] [--mode]` starts the built-in demo chatbot from the npm package, so the quick start no longer needs a clone of the repository; the chat page ships in the package.
- `agent-evaluator doctor` probes every target URL and reports whether it is reachable (informational).

### Changed
- A run whose target cannot be reached (`ERR_CONNECTION_REFUSED`, `ERR_NAME_NOT_RESOLVED`, …) now fails with an actionable message naming the target file and, for the demo, the `agent-evaluator demo` command.

### Fixed
- The demo server's "run when main" block, bundled into `dist/cli.js`, started the chatbot on port 3999 on every CLI invocation; it moved to its own entry file (`npm run demo`).

## [0.1.0] — 2026-10-19

First release: the complete pipeline from workspace files to a scored HTML report, driven by a
persona-based simulator on real Chromium and a hybrid deterministic/LLM judge, with a CLI for CI and
a local web UI.

### Added

#### Project scaffold and contracts
- Project scaffold: TypeScript (strict, ESM), Biome, Vitest projects (`unit`, `ui`, `e2e`), tsdown build, Vite UI build, CI workflow (Node 24/26).
- Zod schemas for personas, scenarios, rubrics, targets, evaluator config, settings, run artifacts and REST DTOs (`src/schemas`).
- Frozen module contracts: `BrowserSession`, `Workspace`/`RunStore`, `SecretsProvider`/`ModelFactory`, `Runner`/`RunEvent`.
- Test doubles: `ScriptedChatModel` (works with `createAgent` tool loops and `responseFormat`) and `FakeBrowserSession`.
- Shipped templates (`templates/`) validated by tests.
- Phase plans and briefs under `docs/plans/`, architecture overview and ADRs.

#### Workspace and run store
- `FsWorkspace` (`openWorkspace`): initialises the directory layout from the shipped templates, lists resources, loads and validates personas (Markdown + YAML frontmatter), scenarios, rubrics, targets, `evaluator.yaml` and `agent-evaluator.yaml`, offers raw read/validate/write/remove for editors, and resolves a scenario with its persona, target (overridable), rubric (scenario or `default_rubric`, built-in criteria applied), evaluator config and settings.
- `FsRunStore` (`openRunStore`): persists `runs/<id>` evidence — atomic `run.json` writes, zero-padded `steps/NNN/` screenshots, snapshots and actions, JSONL transcript/console/events, `downloads/` with a `downloads.json` index, verdict and report files — and guards artifact paths against traversal.
- `splitFrontmatter` / `joinFrontmatter` helpers for persona files.

#### Browser
- `PlaywrightSession` / `PlaywrightSessionFactory` (`src/browser`): Chromium-backed `BrowserSession` that perceives pages through `ariaSnapshot({ mode: "ai" })` refs, acts via `getByRef`, captures viewport screenshots (plus an annotated variant with numbered ref labels for vision mode), saves downloads with sniffed mime types, uploads through the file chooser, drains console messages and network failures, lists newly rendered images and detects when a streamed reply has stabilised (`waitForReplyStable` with interim screenshots and in-flight request tracking).
- `BrowserSessionOptions.executablePath` (additive) and the `AE_CHROMIUM_PATH` environment variable to point at a Chromium binary when Playwright's bundled build is not installed.
- `src/browser/test-server.ts`: ephemeral `node:http` fixture server for browser tests.

#### Demo chatbot
- Demo chatbot fixture (`fixtures/demo-chatbot`, `npm run demo`, port 3999 / `DEMO_PORT`): a dependency-free Hono app with a vanilla-JS, accessible chat page (`role="log"` message list, `aria-label="Message"` textarea, "Send" button, Enter submits, `aria-label="Attach file"` upload input, "Download" buttons on bot messages with attachments).
- Scripted, deterministic `reply(history, mode)` brain: greeting, customer-number and month collection, invoice delivery as `/api/invoice/<month>.pdf`, polite fallback; failure modes via `?mode=normal|slow|offtopic|broken|noattach`.
- Routes: `GET /` (chat page), `POST /api/chat` (SSE token stream: `token` / `done` / `error` events), `GET /api/invoice/:month.pdf` (hand-rolled minimal PDF, ≥ 500 bytes, titled "Invoice <Month> 2026"), `POST /api/upload` (multipart, echoes the file name), `GET /api/reset`, `GET /api/state`.
- `createDemoApp()` / `startDemo(port)` exports so tests and the E2E suite can run the fixture in-process; unit tests for the brain, the PDF writer and the server (`app.request()`).

#### Configuration, secrets and models
- `src/config`: `EnvSecretsProvider` (environment only; loads an existing workspace `.env` via `process.loadEnvFile`, never writes) and `StaticSecretsProvider` for tests.
- Provider registry (`createProviderRegistry`, `PROVIDERS`, `parseRef`) for anthropic, openai, google-genai, openrouter, xai, mistralai, groq and ollama: presence-only status, `configured()` limited to providers whose env var is set, and live model listing from each provider API mapped to `ModelInfo` (10-minute in-memory cache, `examples` fallback with `source: "fallback"` and a redacted `error`, never throws).
- `LangChainModelFactory` (`forRole` / `fromRef`): `openrouter:` builds `ChatOpenRouter` directly, every other provider goes through `initChatModel`; `effortParams` maps the unified `effort` level onto each provider's reasoning knob; output tokens default to the model profile's `maxOutputTokens`; `ProviderNotConfiguredError` names the missing env var before any provider call.
- `resolveSettings` with precedence file < environment (`AE_PORT`, `AE_RUNS_DIR`, `AE_HEADLESS`, `AE_MODEL_SIMULATOR`, `AE_MODEL_JUDGE`) < CLI overrides, validated by `SettingsSchema`.
- `runDoctor` checks: provider keys, Chromium executable, workspace layout and whether each configured model points at a configured provider, with fix hints.

#### Report
- Report renderers (`src/report`): `renderHtml` produces a self-contained `report.html` (inline CSS, system fonts, light/dark, no external assets) with a status badge, percentage score gauge, pass threshold, turns used/max, criteria table with evidence links, per-turn transcript screenshots, a filmstrip of every step including interim captures, downloads with extracted excerpts, console errors, judge summary and goal assessment, and the raw JSON in a collapsible; screenshots are referenced by relative path or inlined as `data:` URIs through an injected loader.
- `renderSummary` (`summary.json`) and `renderJUnit` (`junit.xml`, one `<testcase>` per criterion with `<failure>` on fail; a FAILED run without failing criteria or an ERROR run adds a `run` testcase), plus `renderReport` bundling all three files for `RunStore.saveReport`.
- Golden `ReportInput` fixtures (PASSED, FAILED on `max_turns`) validated by `ReportInputSchema`, and a file snapshot of the PASSED report.

#### Simulator agent
- Simulator agent (`src/agents/simulator`): `runSimulator({ resolved, session, model, recorder, onMessage, onDownload, signal })` builds a LangChain `createAgent` whose tools drive a `BrowserSession` as the persona, pursues the scenario goal and stops on `end_conversation`, `max_turns`, an exhausted tool-call budget (`blocked`) or an error.
- Browser tools matching the `ActionSchema` kinds (`snapshot`, `click`, `type`, `press`, `scroll`, `wait`, `send_message`, `read_conversation`, `download`, `upload`, `end_conversation`; `screenshot_view`, `click_at`, `type_at` in vision mode). `send_message` finds the chat textbox from the latest snapshot, submits, waits for the reply to stabilise (interim screenshots) and extracts the bot reply by diffing accessibility trees. Every tool call records a `Step` with before/after screenshots and a 4 kB-truncated result.
- `StepRecorder` interface + `InMemoryStepRecorder`; `buildSimulatorSystemPrompt` with a live "Turn k of N" counter; `turnBudgetMiddleware` (prompt refresh, stop after `end_conversation`, hard stop at `max_turns`) and `visionMiddleware` (screenshot as an `image` block in a trailing `HumanMessage`).

#### Judge agent
- Judge agent (`src/agents/judge`): `judgeRun(input, deps)` scores a finished run against its rubric and returns a `Verdict`.
- Deterministic criteria computed in code: `contains`, `regex` (bot / user / files / any scopes), `file` (MIME glob, `min_bytes`, `contains` on extracted text), `max_response_time_ms` (`max` / `p95` / `p50` over bot latencies) and `no_console_errors` (with `ignore` patterns), each with `raw` measurements and evidence references.
- File extractors (`extractText`): PDF via `unpdf`, DOCX via `mammoth`, CSV via `csv-parse` (first 50 rows), `text/*` as-is, images and unknown binaries as empty text; capped at 20 kB and never throwing.
- Evidence selection (`selectEvidence`): `uniform` (evenly spaced screenshots, first and last always kept) or `llm` (selector model picks key steps via structured output), clamped to `max_images` and falling back to `uniform` on any selector failure.
- Prompt composition per decision D8 (`buildJudgePrompt`, pure and snapshot-tested): principles, scenario, persona summary, target hints, criterion with scale and levels, transcript, extracted file text, console errors, attached screenshot list and a G-Eval style "list the evaluation steps, then score" instruction. `goal_reached` additionally gets the turn budget and the simulator's own claim with the instruction that the judge's assessment overrides it.
- LLM criteria scored one by one through `withStructuredOutput` with screenshots attached as base64 image blocks; scores normalised to 0..1 (binary → 0/1, 0-5 → /5); `onCriterion` callback for live UIs; aggregation via `computeOutcome`.

#### Server
- Hono server (`src/server`): `createApp(deps)` exposing every `/api` route from `src/schemas/api.ts` — workspace overview and resource CRUD (personas, scenarios, rubrics, targets, evaluator, settings), `POST /api/validate`, template downloads, provider presence and live model listing (configured providers only, secret values redacted), run start/list/detail/cancel, run artifacts and `report.html`.
- `GET /api/runs/:id/events`: Server-Sent Events that replay `events.jsonl` history, then stream live `RunEvent`s with periodic heartbeat comments and close on `done` or a fatal `error`.
- Static SPA serving from `dist/ui` with SPA fallback to `index.html`; JSON `404` bodies only under `/api`.
- `startServer({ app, host, port })` on `@hono/node-server` with pino logging and graceful SIGINT/SIGTERM shutdown.
- In-memory test doubles for the contracts (`src/server/testing.ts`): `InMemoryWorkspace`, `InMemoryRunStore`, `FakeRunner` (with `emit`), `FakeProviderRegistry`, `FakeSecrets` and `createFakeDeps()`.

#### Runner
- Runner (`src/runner`): `createRunner({ workspace, runStore, browserFactory, modelFactory, logger?, now? })` implements the frozen `Runner` contract plus two additive helpers, `wait(runId)` (resolves with the final `RunRecord`) and `close()` (cancels in-flight runs and closes the browser factory).
- One LangGraph `StateGraph` per run, `setup → converse → collect → judge → report`: `setup` writes `scenario.snapshot.yaml`, opens the browser at `target.url` and runs `auth.login_steps` as a turn-0 simulator pass when set; `converse` drives `runSimulator` with a `RunStore`-backed `StepRecorder`; `collect` drains console/network logs and always closes the session; `judge` persists extracted `text_excerpt`s into `downloads.json`, calls `judgeRun` and saves `verdict.json`; `report` renders `report.html` (screenshots inlined), `summary.json` and `junit.xml`.
- `RunStoreStepRecorder`: writes `steps/NNN/{before,after,interim-K}.png`, `snapshot.txt` and `action.json`, tags drained console messages with the step index and emits a `step` event per closed step.
- Run lifecycle in `run.json`: `PENDING → RUNNING → JUDGING → PASSED | FAILED | ERROR` with `turns_used`, `simulator_outcome`, `score`, `finished_at` and `error`. Simulator reasons `gave_up`, `blocked` and `max_turns` are judged (the verdict decides the status); `error` ends the run as `ERROR` without judging. A run that exhausted `max_turns` cannot pass: `goal_reached` is forced to fail and the outcome recomputed (`enforceTurnBudget`).
- Events (`run_started`, `status`, `log`, `turn`, `message`, `step`, `download`, `judge_started`, `criterion`, `done`, `error`) are appended to `events.jsonl` before being fanned out to `subscribe` listeners, so SSE late joiners replay exactly what live clients saw.
- `repeat` expansion (`scenario.repeat × request.repeat`, ids `YYYYMMDD-HHMMSS-<scenario>-<4 hex>`), a `settings.concurrency` semaphore, `cancel(runId)` via `AbortSignal` (status `ERROR`, `error: "cancelled"`, browser closed) and `RunPreconditionError` for unknown scenarios/targets or unconfigured model providers (nothing is written in that case).
- Public API (`src/index.ts`) exports `createRunner`, `openWorkspace`, `openRunStore`, `createApp`, `startServer`, `createProviderRegistry`, `LangChainModelFactory`, `EnvSecretsProvider`, `resolveSettings`, `runDoctor`, `PlaywrightSessionFactory`, `renderReport`, `renderHtml`, `runSimulator`, `judgeRun` and `VERSION`.
- Test doubles for downstream code (`src/runner/testing.ts`): `FakeSessionFactory` (counts live sessions), `SlowFakeSession`, `ScriptedModelFactory` and `makeTempWorkspace`.

#### CLI
- CLI (`src/cli`, bin `agent-evaluator`): `init [dir] [--force]`, `serve [--port] [--host] [--workspace] [--open]`, `run <scenario...> [--target] [--repeat N] [--headed] [--json] [--fail-on-error] [--workspace]`, `validate [--workspace]`, `report <runId> [--open] [--workspace]`, `templates [--out dir] [--kind kind]` and `doctor [--workspace]`.
- `run` streams progress to stderr from runner events (turn k/N, step actions, messages, downloads, per-criterion ✓/✗ with reasons, final verdict), prints a summary table (scenario, status, score %, turns, report path) to stdout, `--json` prints the `summary.json` objects as a JSON array (runs that ended in `ERROR` get a synthesized entry with `error`), and exits 1 when any run is `FAILED` or `ERROR`. Scenarios are resolved before anything starts, so a typo writes nothing; `--fail-on-error` cancels the runs still pending after the first `ERROR`.
- `serve` wires `EnvSecretsProvider`, the provider registry, `LangChainModelFactory`, `PlaywrightSessionFactory`, the runner and `createApp({ version: VERSION })`, prints the URL and closes the server and the runner on SIGINT/SIGTERM.
- `doctor` prints every `runDoctor` check as ✓/✗ with its fix hint and exits 1 only for blocking problems (a configured model role whose provider has no key, or Chromium missing). The Chromium check honours `AE_CHROMIUM_PATH` like the browser factory.
- `validate` checks every file (`validateRaw`), that `name:` matches the file name, and the cross-references of each scenario through `workspace.resolve`; issues are listed as `<path>: <field>: <message>`.
- `report` re-renders `report.html`, `summary.json` and `junit.xml` from the stored artifacts using `scenario.snapshot.yaml` (falls back to the current workspace files).
- Settings precedence file < environment (`AE_*`) < flags via `resolveSettings`; the resolved settings reach the runner and the API.
- `src/cli/output.ts`: colour palette honouring `NO_COLOR`/`FORCE_COLOR`/TTY, fixed-width table, truncation; `src/cli/testing.ts`: `createCliHarness` (captured output, exit code instead of `process.exit`) and `fakeRunnerFactory` (scripted models + fake browser) for the E2E suite.

#### Web UI
- UI application shell (`ui/`): design tokens with light/dark themes, reduced-motion support and a visible focus ring; sidebar layout that collapses to a top strip below 760 px; skip link.
- Client-side routes for dashboard, personas, scenarios, rubrics, targets, evaluator, settings, runs and run detail, with a root error boundary and route-level code splitting (the editors and run pages load on demand; main chunk ~330 kB).
- Typed API client (`api.get/put/post/del/putText` + route-typed `endpoints`) mapping 422 bodies to `ApiValidationError` and other failures to `ApiError`; `subscribeRunEvents` SSE helper validating events with `RunEventSchema`.
- Reusable components: `Button`, `Field`, `Panel`, `PageHeader`, `StatusBadge`, `ScoreGauge` (accessible meter).
- Resource list pages for personas, scenarios, rubrics and targets: name/description/updated table, inline delete confirmation, "New from template" (slug prompt → editor pre-filled from `GET /api/templates/:kind`), template download links and file upload (read → `POST /api/validate` → `PUT` raw text).
- Split **form ⇄ source** editors kept in sync in both directions (the file text is the single source of truth; form edits re-serialise it): persona (frontmatter form + Markdown body with section hints), scenario, rubric (criteria list with type-specific fields, live weighted-score preview using the judge's aggregation incl. the built-in `goal_reached`), target (URL/hints/timeouts/viewport/auth env-var names) and evaluator (principles, max images, default rubric select, evidence selection).
- Validation on blur and before save through `POST /api/validate`; issues shown inline next to the field (`aria-invalid` + `aria-describedby`) and in an issues summary; saving sends the raw text so hand-written YAML comments survive; unsaved changes warn on page unload.
- Settings page: per role (`simulator`, `judge`, `evidence_selector`) a provider → model → effort cascade fed by `GET /api/providers` (configured only) and `GET /api/providers/:id/models` with refresh, a "fallback list" notice and a model card (context window, max output, images, reasoning); optional temperature; browser headless/slow-mo, concurrency and runs dir; `browser_installed` warning with the install command; empty state explaining env vars and vault options.
- **Runs page** (`/runs`): table of every run (scenario, persona, target, status badge, score ring, turns, start time, duration) with scenario and status filters kept in the query string, and a "Run scenario" dialog (scenario, target override, repeat, headed browser) that posts to `POST /api/runs` and opens the first run. `/runs?launch=1` opens the dialog directly.
- **Live run view** (`/runs/:id`): status, turn k/N and an elapsed timer; an evidence strip of step screenshots that grows as `step` events arrive (click one for the full image, the action JSON and the accessibility snapshot); transcript with bot reply latency; downloads with links to the artifacts; criteria filling in as the judge scores them; a cancel button; and, once the run is done, the score gauge, summary and the standalone report embedded from `/api/runs/:id/report`. Fatal errors are explained in place, a "Reconnecting…" indicator shows while the browser re-establishes the SSE stream (the server replays history, so reloads are safe), and finished runs render from the stored record plus the persisted `events.jsonl` without opening a stream.
- **Dashboard** (`/`): the last ten runs, pass rate per scenario derived client-side from `GET /api/runs`, and quick links to launch a run and browse.
- Pure `applyRunEvent` reducer (`ui/src/runs/reducer.ts`) keyed so SSE replays are idempotent; event bursts are folded in one `startTransition` per microtask.
- Pure, unit-tested conversion helpers in `ui/src/editors/` (YAML and persona codecs, list helpers, issue mapping, rubric preview, settings draft, template naming), `useDocumentEditor` / `useAsync` hooks, and an msw mock API for the `ui` Vitest project covering every documented `/api` route with fixtures built from the shipped templates.

#### End-to-end tests and CI
- End-to-end suite (`e2e/`, `npm run test:e2e`, Vitest project `e2e`): the whole pipeline on a real Chromium against the in-process demo chatbot with deterministic scripted models. `e2e/helpers.ts` starts the demo on a free port, builds a throwaway workspace from the shipped templates with `target.url` rewritten to that port (fast `stable_ms` / `capture_interval_ms`), and wires `createRunner` with `PlaywrightSessionFactory` and a `ScriptedModelFactory`.
- `e2e/pipeline.test.ts`: PASSED verdict with `pdf_delivered` passing on a ≥ 500-byte PDF, `report.html` with a percentage, a screenshot per step and interim screenshots for the streamed reply, a 1 user + 1 bot transcript, the event stream and two runs through one runner.
- `e2e/failure-modes.test.ts`: `?mode=noattach` → `pdf_delivered` fails → FAILED with the criteria breakdown; `?mode=broken` → truncated reply, the SSE error captured as a console error → `clean_console` fails, run still judged; `max_turns: 1` with a chatty simulated user → FAILED with `simulator_outcome.reason = "max_turns"` even though the scripted judge claimed success.
- `e2e/cli.test.ts`: `init`, `validate`, `templates`, `doctor` and `run <unknown>` as real `node dist/cli.js` child processes (exit codes, text output, no provider keys), plus `run --json` in-process through `runCli` with a scripted runner injected via `CliDeps.createRunner` (PASSED → exit 0, FAILED → exit 1, summary JSON).
- `e2e/live.test.ts`: opt-in smoke test (`AE_LIVE_LLM=1`, `npm run test:live`) that builds real models through `LangChainModelFactory` from the environment (`AE_MODEL_SIMULATOR` / `AE_MODEL_JUDGE` honoured) and asserts only that a verdict and a rendered report exist.
- CI runs `npm run test:e2e` after the unit tests (workspaces kept under `test-results/e2e`) and uploads `runs/**/report.html` and `runs/**/verdict.json` with `actions/upload-artifact@v4` when a job fails. `AE_E2E_WORKSPACE_DIR` / `AE_E2E_KEEP=1` place and keep the E2E workspaces for inspection; Chromium resolution falls back to Playwright's default build when `AE_CHROMIUM_PATH` is unset.

#### Documentation and release
- README with how-it-works diagram, CLI reference, configuration reference tables for every workspace file, model selection and effort mapping, scoring rules, report formats and CI usage, known limitations, troubleshooting and roadmap; real screenshots under `docs/screenshots/` with a `capture.ts` script to regenerate them.
- `docs/architecture.md` final pass and ADR-0003 recording the additive contract changes and the turn-budget safety net.
- `release.yml` workflow publishing to npm with provenance on `v*.*.*` tags (`NPM_TOKEN` secret, added manually).

### Changed
- `ProviderDefinition.effortKnob` gains the `openrouter` value and `ProviderNotConfiguredError` is exported from `src/config/types.ts` (additive).
- `tsconfig.json` `include` lists `e2e/` and `docs/screenshots/` so `npm run typecheck` covers the E2E suite and the screenshot script.
- `.env.example` lists the variables the tool actually reads (`AE_PORT`, `AE_RUNS_DIR`, `AE_HEADLESS`, `AE_MODEL_*`, `AE_CHROMIUM_PATH`, `LOG_LEVEL`).

### Fixed
- `PlaywrightSession.type` waits (up to `navigation_ms`) for a disabled or read-only field to become editable before typing. Playwright's `press*` methods perform no actionability checks, so keystrokes sent to a chat input that is disabled while a reply streams were silently dropped — the simulator could send its first message during the bot's greeting and lose it.
- The demo chatbot disables the message input while a reply streams (visible as `[disabled]` in the accessibility tree) instead of silently discarding a message submitted too early.
- The CLI loads a plain `.env` from the working directory into `EnvSecretsProvider`, as documented under "Secrets"; previously only variables already present in the environment were seen.

[Unreleased]: https://github.com/numikel/agent-evaluator/compare/v0.1.7...HEAD
[0.1.7]: https://github.com/numikel/agent-evaluator/compare/v0.1.6...v0.1.7
[0.1.6]: https://github.com/numikel/agent-evaluator/compare/v0.1.5...v0.1.6
[0.1.5]: https://github.com/numikel/agent-evaluator/compare/v0.1.3...v0.1.5
[0.1.4]: https://github.com/numikel/agent-evaluator/commit/3ba8a61
[0.1.3]: https://github.com/numikel/agent-evaluator/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/numikel/agent-evaluator/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/numikel/agent-evaluator/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/numikel/agent-evaluator/releases/tag/v0.1.0
