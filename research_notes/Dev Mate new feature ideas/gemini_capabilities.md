# Gemini API capabilities Dev Mate doesn't use yet (state as of 8 December 2026)

Scope note: Dev Mate today calls `ai.models.generateContentStream` / `generateContent` (the older surface) on `v1beta`, with `gemini-flash-latest` (chat) and `gemini-flash-lite-latest` (titles), no `thinkingConfig`, no `safetySettings`, no tools, and `@google/genai` `^3.8.0` (see `services/gemini.js`, `config/env.js`, `package.json`). `docs/IMPROVEMENTS.md` already covers code execution, explicit context caching, structured outputs, screenshot upload and token logging, so those appear below only where there's new detail.

Source caveat for the whole file: Google's Gemini API docs moved. Every `ai.google.dev/gemini-api/docs/*` URL now returns 301 to `aistudio.google.com/docs/*` (checked 8 Dec 2026). The new docs show examples mainly in the **Interactions API** (`client.interactions.create`, snake_case fields such as `tools: [{ type: "google_search" }]`), not the `generateContent` shape Dev Mate uses. Field names for the `generateContent` path (for example `groundingMetadata`, `thinkingConfig`, `finishReason`) were **not confirmed** from current pages. They're marked as gaps below.

## 1. Platform shift: the Interactions API, the SDK, and model aliases Dev Mate depends on

### Takeaway
Google now recommends the Interactions API for new code. `generateContent` still "remains fully supported" but is called legacy, and the official docs for most features below are written for Interactions. The model lineup moved fast in 2026: `gemini-flash-latest` has been repointed at least twice, and its current target isn't published on the models page. Dev Mate should pin an explicit model ID and plan an Interactions migration before building tool-heavy features.

### Cited Findings
- The js-genai README says "Use the Interactions API for new code". `generateContent` is the legacy API but "remains fully supported". — [googleapis/js-genai README](https://github.com/googleapis/js-genai)
- The README says that in the next major version, automatic function calling (AFC) "users will not be able to invoke AFC from direct calls to `Models.generateContent`". It recommends `Chats`. It also lists `GenerationConfigThinkingConfig` and `LiveConnectConfig.generation_config` as slated for removal. — [js-genai README](https://github.com/googleapis/js-genai)
- The README says Node.js 22+ is required and mandatory from SDK 3.0.0, and also advises "pin the SDK version to `< 3.0.0`". That conflicts with Dev Mate already being on `^3.8.0`, so that README section is probably stale. — [js-genai README](https://github.com/googleapis/js-genai); `package.json` in repo
- Interactions API launched 11 Dec 2025. Breaking changes since: `total_reasoning_tokens` renamed to `total_thought_tokens` (19 Dec 2025); `outputs` became `steps` by default (26 May 2026). Tool retrieval preview came 19 Nov 2026, and mid-conversation system instructions preview 3 Dec 2026. — [Gemini API changelog](https://aistudio.google.com/docs/changelog)
- Alias history: on 21 Jan 2026, `gemini-flash-latest` moved to `gemini-3-flash-preview` and `gemini-pro-latest` to `gemini-3-pro-preview`. Google gives "2-week notice through email" before the version behind a `latest` alias changes. — [changelog](https://aistudio.google.com/docs/changelog); [models page](https://aistudio.google.com/docs/models)
- The models page does **not** state what `gemini-flash-latest` or `gemini-flash-lite-latest` currently point to. — [models page](https://aistudio.google.com/docs/models)
- A third-party tool (Mux) repointed its own alias to Gemini 3.5 Flash on 20 May 2026. This is a secondary source. A developer forum thread reports that on Vertex AI you "cannot determine actual model version" behind `gemini-flash-latest`, with a quality regression on `gemini-3-flash-preview`. — [coder/mux PR](https://github.com/coder/mux/pull/3334); [Google AI forum](https://discuss.ai.google.dev/t/gemini-flash-latest-on-vertex-ai-cannot-determine-actual-model-version-gemini-3-flash-preview-quality-regression/139641)
- Current stable Flash models: `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`. The Gemini 4 family is `gemini-4-carbon`, `-neon` and `-hydrogen` (GA in Oct–Nov 2026), plus `gemini-4-live` and `gemini-4-live-translate` (2 Dec 2026). `gemini-4-argon` is deprecated and routes to Carbon after 15 Dec 2026. — [models page](https://aistudio.google.com/docs/models); [changelog](https://aistudio.google.com/docs/changelog)
- Deprecations: `gemini-2.5-pro` and `gemini-2.5-flash` route automatically from 1 Dec 2026 (to 3.8 Flash and 3.5 Flash-Lite). 3.7 Flash and 3.5 Flash were replaced on 8 Oct 2026 by 3.8 Flash and 3.6 Flash. 2.0 Flash shut down 1 Jun 2026. `gemini-3-pro-preview` shut down 9 Mar 2026. Access to `gemini-2.5-flash-lite` is limited to previous users (from 18 Sep 2026). — [changelog](https://aistudio.google.com/docs/changelog); [models page](https://aistudio.google.com/docs/models)
- Free tier: Gemini 3.8 Flash, 3.6 Flash, 3.5 Flash-Lite, 3.1 Flash-Lite, 3 Flash Preview and **Gemini 4 Hydrogen** are "Free of charge" on the free tier. Gemini 4 Carbon and Neon are "Not available" on it. — [pricing](https://aistudio.google.com/docs/pricing)
- Paid prices per 1M tokens (Standard):
  - `gemini-3.8-flash`: $0.75 in / $3.75 out through 31 Dec 2026, **rising to $1.50 / $7.50 from 1 Jan 2027**.
  - `gemini-3.5-flash-lite`: $0.30 / $2.50.
  - `gemini-3.1-flash-lite`: $0.25 / $1.50.
  - `gemini-4-hydrogen`: $1.50 / $7.50.
  - Output prices are labelled "including thinking tokens".
  - Source: [pricing](https://aistudio.google.com/docs/pricing)
- Free-tier rate limits: the rate-limits page lists numbers only for a few models (for example Gemini 4 Live: 65,000 TPM free). For per-model RPM it refers you to AI Studio. Limits are per project, not per key, and RPD resets at midnight Pacific. Limits "are not guaranteed and actual capacity may vary". — [rate limits](https://aistudio.google.com/docs/rate-limits)

### Inferences
- Because `gemini-flash-latest` tracks the newest Flash (likely 3.8 Flash now, but unconfirmed), Dev Mate's cost per message can change without a code change, for example 3.8 Flash's price doubles on 1 Jan 2027. Pin `GEMINI_MODEL=gemini-3.8-flash` (or `gemini-4-hydrogen`) and `GEMINI_TITLE_MODEL=gemini-3.1-flash-lite`, and treat model upgrades as an eval-gated change (IMPROVEMENTS §4.5).
- `gemini-4-hydrogen` is free-tier eligible and priced like 3.8 Flash's 2027 rate. It's worth an A/B test as the main chat model.
- Grounding, URL context, file search, TTS and thought summaries are all documented Interactions-first. Before building them, decide whether to migrate `streamReply` to `ai.interactions` (streaming plus `previous_interaction_id` for server-side history).

### Gaps
- What `gemini-flash-latest` and `gemini-flash-lite-latest` resolve to on 8 Dec 2026 isn't published. Test directly (the response's model version field) or watch the alias-change emails.
- Per-model free-tier RPM/RPD for Flash models wasn't on the rate-limits page; it's only shown in AI Studio.

## 2. Grounding with Google Search and the URL context tool (cutting hallucinated APIs, citing official docs)

### Takeaway
Both tools are GA and work on all current Flash and Gemini 4 models. They can be combined: Search finds pages and URL context reads them in depth. Answers come back with inline URL citations (start/end index, URL, title), which maps directly to a "Sources" footer under a reply. The cost catch: on Gemini 3+, Search is billed **per search query the model runs**, not per prompt. On the paid tier you get 5,000 free per month, then $14 per 1,000, with a default cap of 1,500 per day. On 3.8 Flash's free tier, grounding is "Not available".

### Cited Findings
- How it works: "the model decides whether to search, generates one or more queries, processes the results, and returns a grounded answer". In Interactions JS: `tools: [{ type: "google_search" }]`. Older models use `google_search_retrieval`. — [Google Search grounding](https://aistudio.google.com/docs/google-search)
- Response data:
  - `google_search_call` holds the `queries` the model ran.
  - `google_search_result` holds `search_suggestions`, an HTML snippet to render.
  - Answer text carries `url_citation` annotations with `url`, `title`, `start_index` and `end_index`.
  - The full display rules for Search Suggestions are in the Terms of Service.
  - Source: [Google Search grounding](https://aistudio.google.com/docs/google-search)
- Billing (Gemini 3 and newer): per search query; "first 5,000 requests per month are free, shared across these models", then $14 per 1,000. Billed count "may exceed the queries listed" because uncited intermediate queries are billed. Default limit is 1,500 requests per day per project on the paid tier. — [Google Search grounding](https://aistudio.google.com/docs/google-search); [pricing](https://aistudio.google.com/docs/pricing)
- Gemini 3.8 Flash on the free tier: grounding "Not available". On the paid tier: 5,000 per month free, then $14 per 1,000. Gemini 2.5 Flash-Lite still uses per-prompt billing: free up to 500 RPD on the free tier; on paid, 1,500 RPD free, then $35 per 1,000. — [pricing](https://aistudio.google.com/docs/pricing)
- Search grounding combines with code execution, URL context, Maps grounding, and custom function calling on Gemini 3 and 4. — [Google Search grounding](https://aistudio.google.com/docs/google-search)
- URL context: `tools: [{ type: "url_context" }]`. It checks an internal index cache first, then does a live fetch.
  - Limits: up to 20 URLs per request and 34 MB per URL. URLs must be public; localhost, private networks and ngrok-style tunnels aren't supported.
  - Supported: HTML, JSON, plain text, XML, CSS, JS, CSV, RTF, PNG/JPEG/BMP/WebP images, and PDF.
  - Not supported: paywalled pages, YouTube, Google Workspace files, and audio or video.
  - Source: [URL context](https://aistudio.google.com/docs/url-context)
- URL context cost: retrieved content counts as input tokens, reported as `tool_use_input_tokens` (the doc's example shows 10,309 tokens). There's no separate per-call fee mentioned. URLs that fail moderation return `status: "unsafe"` in a `url_context_result` step. URL context went GA on 18 Aug 2025. — [URL context](https://aistudio.google.com/docs/url-context); [changelog](https://aistudio.google.com/docs/changelog)

### Inferences
- **"Check against the docs" toggle in Explain and Debug modes.** Send `url_context` with a curated allow-list of official doc URLs for the detected language or library (MDN, docs.python.org, react.dev, nodejs.org/api). Render `url_citation` annotations as numbered footnotes. Cost is input tokens only, with no per-query fee, so it's cheaper and more predictable than Search.
- **Paste a docs link or a gist URL.** This covers IMPROVEMENTS §3.2 "Import a GitHub gist" with no server-side fetch code: pass the URL with `url_context` (public URLs only).
- Use Google Search grounding only for "is this API current?" or version-sensitive questions, gated by a cheap classifier or an explicit "Search the web" button. A beginner chat app could otherwise burn the 1,500/day cap. Every model search query is billed, and you can't see the uncited ones.
- Grounding reduces but doesn't remove hallucinated APIs. The model still writes the answer. Pair grounding with the existing "Never invent APIs" persona line and with evals.
- Citations teach a habit: beginners learn to check the official docs.

### Gaps
- `generateContent`-path field names (`groundingMetadata.groundingChunks` and `groundingSupports`, `urlContextMetadata`) and the exact Search Suggestions display obligations (ToS) weren't confirmed from current pages.
- No source quantified how much grounding reduces hallucinated APIs or library functions.

## 3. Live API: a "talk through your bug" rubber-duck voice mode in the browser

### Takeaway
A browser voice mode is technically supported and documented. Google recommends direct client-to-server WebSockets with **ephemeral tokens** minted by Dev Mate's Express backend, which can lock the model and system instruction server-side. `gemini-3.8-live` is GA (15 Sep 2026) and `gemini-4-live` launched 2 Dec 2026. Both are free-tier eligible. Paid audio costs about $0.005/min in and $0.018/min out.

### Cited Findings
- Capabilities:
  - Real-time voice and vision over a stateful WebSocket (WSS) in 70 languages.
  - Barge-in: the user can interrupt the model.
  - Function calling and Google Search inside a session.
  - Transcripts of both user input and model output.
  - "Proactive audio" and "affective dialog", where tone adapts to the user's expression.
  - Source: [Live API](https://aistudio.google.com/docs/live)
- Formats: input is raw 16-bit PCM at 16 kHz, little-endian. Output is 16-bit PCM at 24 kHz. Images are JPEG at up to 1 FPS. — [Live API](https://aistudio.google.com/docs/live)
- Architecture: client-to-server "generally gives better performance for audio and video streaming and is easier to set up". For production client-side use, Google recommends ephemeral tokens over API keys. Partner integrations include LiveKit, Pipecat and Firebase AI Logic. — [Live API](https://aistudio.google.com/docs/live)
- Ephemeral tokens:
  - Created with `client.authTokens.create(...)` on `v1beta`.
  - `uses: 1` starts a single session. `expireTime` defaults to 30 minutes ahead, and `newSessionExpireTime` to 1 minute ahead.
  - `liveConnectConstraints` locks the model (for example `'gemini-4-live'`), `sessionResumption: {}` and `responseModalities: ['AUDIO']`, "so your system instructions stay on the server".
  - The client reconnects with `sessionResumption` about every 10 minutes, and can reuse the same token to do so.
  - The client uses the token as `apiKey: token.name`. Tokens work only with the Live API.
  - Source: [ephemeral tokens](https://aistudio.google.com/docs/ephemeral-tokens)
- Models and pricing:
  - `gemini-3.8-live`, `gemini-3.8-live-extended-thinking` and `gemini-4-live` are "Free of charge" on the free tier.
  - Paid input: $0.75/1M for text, $3.00/1M or $0.005/min for audio. Paid output: $4.50/1M for text, $12.00/1M or $0.018/min for audio.
  - Search grounding is supported on 3.8 Live and 4 Live at $14 per 1,000 after 5,000 free per month.
  - Gemini 4 Live free tier: 65,000 TPM.
  - Sources: [pricing](https://aistudio.google.com/docs/pricing); [rate limits](https://aistudio.google.com/docs/rate-limits)
- Live models gained thinking levels in Sep 2026, and 3.8 Live went GA on 15 Sep 2026. — [changelog](https://aistudio.google.com/docs/changelog)

### Inferences
- **Rubber-duck mode:** a mic button in Debug mode. Express (behind `requireAuth`) mints a single-use token locked to `gemini-4-live` with a "rubber duck" system instruction: mostly listen, ask one question at a time, never dictate the fix. The browser captures mic audio with an AudioWorklet (resampled to 16 kHz PCM) and plays 24 kHz PCM back.
- Save the input and output transcripts into the conversation as normal messages, so the voice session stays searchable and feeds recaps.
- Rough cost: a 10-minute session where the learner talks 6 minutes and the model 4 minutes costs about 6×$0.005 + 4×$0.018 ≈ $0.10 on the paid tier (excluding any text tokens). That's real money per session, so gate it with the daily quota from IMPROVEMENTS §4.2.
- Teen-safety concern: voice transcripts must go through the same crisis and safety handling as text (see §8).

### Gaps
- Latency figures, maximum session length (audio-only vs audio+video), context-window compression, VAD configuration and concurrent-session limits weren't on the Live overview page fetched. Check the "Live API capabilities" and "session management" subpages before building.
- No JS `ai.live.connect` example was in the README or the Live overview page.
- The release status of ephemeral tokens (GA or preview) isn't stated.

## 4. Thinking levels and thought summaries (showing reasoning to learners)

### Takeaway
All current Flash models think by default. `gemini-3.8-flash` defaults to `medium` and **can't go below `low`**, and thinking tokens are billed at the output rate, so Dev Mate is already paying for hidden reasoning it doesn't log or control. Setting the level per mode (low for Mentor chit-chat, high for Debug) is a cheap cost and quality lever. Opt-in thought summaries could power a "How I worked this out" disclosure. The tokens are billed either way.

### Cited Findings
- Levels by model:
  - `gemini-3.8-flash`: default `medium`; supports `low`, `medium`, `high`.
  - `gemini-3.6-flash`: default `medium`; also supports `minimal`.
  - `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite`: default `minimal`.
  - `gemini-4-neon` and `gemini-4-hydrogen`: default `high`; support `low`, `medium`, `high`, `xhigh`.
  - `minimal` is "near-off" thinking, not off, and isn't supported on Gemini 4 or 3.8 Flash.
  - The docs warn that `xhigh` can overthink simple prompts.
  - Source: [thinking](https://aistudio.google.com/docs/thinking)
- Summaries: set `thinking_summaries: "auto"`. Streaming sends `thought_summary` deltas, and each thought step has an always-present `signature`. — [thinking](https://aistudio.google.com/docs/thinking)
- Billing: "Pricing is based on the full thought tokens generated, even though only the summary is returned". `max_output_tokens` covers thinking and output combined, "so a low limit can truncate responses". To cut cost, lower `thinking_level`. Usage reports `total_thought_tokens`. — [thinking](https://aistudio.google.com/docs/thinking)
- Thought signatures: in stateless mode you must resend every thought block exactly as received. In stateful mode (`store: true` + `previous_interaction_id`), the server handles it. — [thinking](https://aistudio.google.com/docs/thinking)

### Inferences
- **Immediate cost fix:** the title call uses `maxOutputTokens: 30`. On a thinking model, that budget is shared with thinking and could truncate titles. Use a Flash-Lite model (default `minimal`) and keep the cap generous, or set the lowest level explicitly.
- **Per-mode thinking level:** `low` for Mentor small talk, `high` for Debug and Review. Log `total_thought_tokens` separately, since IMPROVEMENTS §4.2 only mentions prompt and output tokens.
- **"Show how I reasoned" (learning feature):** a collapsed panel under Debug replies that streams the thought summary. It models the debugging process: hypothesis, evidence, elimination. This fits the metacognition research in IMPROVEMENTS §2. But summaries can include the answer, so hide the panel when the hint ladder is at Nudge or Hint.
- The `generateContent`-shape SDK class `GenerationConfigThinkingConfig` is slated for removal (§1), another nudge toward Interactions.

### Gaps
- The current docs page doesn't show the `generateContent` equivalents (`thinkingConfig.thinkingLevel`, `includeThoughts`, `part.thought`, `usageMetadata.thoughtsTokenCount`). They probably exist but weren't confirmed.
- No pedagogy source was found on whether seeing model reasoning summaries helps novices learn.

## 5. Implicit caching, Batch API, and File Search (managed RAG)

### Takeaway
Implicit caching is automatic and free on all current models, and gives 90–95% off cached input. Dev Mate gets it only if each request starts with an identical prefix of at least 4,096 tokens, which today's short persona doesn't reach. Batch halves the price for offline jobs. File Search is managed RAG with free storage and free query embeddings. It's the fastest route to "answers grounded in our curated beginner docs", but it can't be combined with Search or URL context in one call.

### Cited Findings
- Implicit caching:
  - "Enabled by default on all Gemini 2.5 and newer models".
  - Minimum prefix: 4,096 tokens on Gemini 3 and 4, 2,048 on 2.5.
  - "Cached input tokens cost 95% less on Gemini 4 models and up to 90% less on Gemini 3 and 2.5" (90% on 3.8 and 3.6 Flash). No storage fee or write surcharge.
  - Source: [caching](https://aistudio.google.com/docs/caching)
- Getting hits: "The first token that differs between two requests breaks the cache for everything after it". Put tools, system instructions and shared docs first, and volatile content last. Send shared-prefix requests close together in time. Best-effort retention is up to 24 hours in RAM. On Gemini 4, prefixes may also move to SSD for up to 12 hours (added 4 Dec 2026). — [caching](https://aistudio.google.com/docs/caching); [changelog](https://aistudio.google.com/docs/changelog)
- Hit reporting: `usage.total_cached_tokens` on Interactions, `cachedContentTokenCount` on `generateContent`. Explicit caches are **not available on Gemini 4 or the Interactions API**; you need Gemini 3 or 2.5 on `generateContent`. — [caching](https://aistudio.google.com/docs/caching); [pricing](https://aistudio.google.com/docs/pricing)
- Batch API: a "50% cost reduction". For example, `gemini-3.8-flash` batch is $0.375 in / $1.875 out in 2026. Embeddings are supported in Batch (Sep 2025), and webhooks for Batch and long-running operations arrived 4 May 2026. — [pricing](https://aistudio.google.com/docs/pricing); [changelog](https://aistudio.google.com/docs/changelog)
- File Search:
  - What it does: managed RAG that "imports, chunks, and indexes your data". Create a store with `ai.fileSearchStores.create({ ..., embeddingModel: 'models/gemini-embedding-2' })`, upload with `uploadToFileSearchStore` or `importFile`, poll the operation, then query with `tools: [{ type: "file_search", file_search_store_names: [...] }]`.
  - Pricing: indexing is charged at embedding prices. "Storage is free of charge". "Query time embeddings are free of charge". Retrieved chunks are billed as context tokens.
  - Limits: 100 MB per file. Store size: Free 1 GB, Tier 1 10 GB, Tier 2 100 GB, Tier 3 1 TB.
  - Citations: `file_citation` annotations with `file_name`, `page_number` and `custom_metadata`.
  - Restrictions: it **can't be combined with Google Search or URL context**, and isn't supported in Live. Public preview started 6 Nov 2025; current GA status isn't stated.
  - Sources: [File Search](https://aistudio.google.com/docs/file-search); [changelog](https://aistudio.google.com/docs/changelog)

### Inferences
- **Caching in practice:** keep the system instruction byte-identical across requests (no timestamps or user names at the top) and put the learner profile after the static persona. Implicit caching then kicks in for long chats, where the conversation prefix grows past 4,096 tokens, giving a ~90% discount on re-sent history with no code. Log `cachedContentTokenCount` to measure it. This beats explicit caching, which IMPROVEMENTS §4.3 already notes isn't worth it for the short persona, and which isn't available on Gemini 4 at all.
- **Batch use cases:** nightly "What you learned" recaps, concept tagging, flashcard generation, back-filling embeddings for old chats, and running the eval set (§4.5) at half price. Use webhooks instead of polling.
- **File Search for a "Dev Mate Library":** a curated store of beginner-friendly explanations, course syllabi (Classroom mode), and a teacher's uploaded assignment brief. Learners get answers citing "Lesson 3, page 2". Because it can't mix with URL context or Search, choose per request.

### Gaps
- The supported file-type list for File Search was missing from the fetched page.
- Explicit cache TTL defaults and storage-fee details are only partly covered (3.8 Flash explicit caching lists $0.50 per 1M tokens per hour of storage on the pricing page).

## 6. Function calling and tool use (letting the model call Dev Mate's own functions)

### Takeaway
Function calling is mature. Modes are `auto`, `any`, `none` and `validated`; `allowed_tools` can restrict calls; parallel and chained calls work; and on Gemini 3 and 4 it can combine with built-in tools such as Search in one request. That lets Dev Mate expose app actions such as `create_practice_exercise`, `save_concept` and `suggest_mode_switch` that the tutor invokes. The model never runs anything itself. One catch: automatic function calling is going away for direct `generateContent` calls in the next SDK major.

### Cited Findings
- Each function is declared as `{ type: "function", name, description, parameters (JSON schema) }`. The model returns a `function_call` step, your code runs it, and you send back a `function_result`. "The model never executes code itself." — [function calling](https://aistudio.google.com/docs/function-calling)
- Modes: `tool_choice` takes `auto` (default), `any`, `none` or `validated`. `allowed_tools` restricts calls to named tools, for example `{ tool_choice: { allowed_tools: { mode: 'any', tools: [...] } } }`. Parallel and compositional calls are supported. — [function calling](https://aistudio.google.com/docs/function-calling)
- Built-in plus custom tools in one request works on Gemini 3 and 4. SDKs handle thought signatures automatically for Gemini 3. Tool retrieval is suggested past roughly 20–30 tools. — [function calling](https://aistudio.google.com/docs/function-calling)
- The JS SDK supports experimental MCP: `tools: [mcpToTool(mcpClient)]` with automatic calling. The old `generateContent` shape is `tools: [{functionDeclarations: [...]}]` with `FunctionCallingConfigMode.ANY`. — [js-genai README](https://github.com/googleapis/js-genai)

### Inferences
- Concrete Dev Mate tools (each validated and owner-checked on the server, same as REST routes):
  - `create_practice_exercise({concept, level, language})` writes to an `Exercise` collection and renders a card.
  - `record_concepts({concepts:[...]})` feeds the concept tracker (IMPROVEMENTS §3.1) without a second model call.
  - `suggest_mode({mode, reason})` lets the client show a "Switch to Debug?" chip.
  - `flag_wellbeing({level})` replaces the fragile `[care]` text tag with a structured signal, which also fixes IMPROVEMENTS §1.1 more robustly.
  - `lookup_my_past_chats({query})` calls the embedding search in §7.
- Use `validated` mode or `allowed_tools` per mode, so Review mode can't create exercises.
- Teen-safety note: tools must never let the model read other users' data. Scope every tool by `req.user`.

### Gaps
- What `validated` mode does exactly wasn't captured (the page was truncated).
- Streaming behaviour of function calls mixed with text in the Interactions stream wasn't checked.

## 7. Embeddings (semantic search over a learner's past chats; RAG over curated docs)

### Takeaway
`gemini-embedding-2` (GA Apr 2026) is multimodal, takes 8,192 tokens per input, outputs 128–3,072 dimensions (768 recommended for cost), costs $0.20 per 1M text tokens ($0.10 batch), and is free on the free tier. It powers "find the chat where I fixed this before" and "you've hit this concept before" without a vector service if Dev Mate is on MongoDB Atlas, though that's an inference.

### Cited Findings
- `gemini-embedding-2`:
  - 8,192-token input limit. Default 3,072 dimensions; supports 128–3,072, with 768, 1,536 and 3,072 recommended. Auto-renormalised at non-default sizes.
  - Text, images, video, audio and PDFs in one embedding space.
  - **`task_type` isn't supported.** Put the task in the text, for example `task: search result | query: {content}` and `title: {title} | text: {content}`.
  - Source: [embeddings](https://aistudio.google.com/docs/embeddings)
- `gemini-embedding-001`: text only, 2,048 tokens, supports `task_type` including `CODE_RETRIEVAL_QUERY`. You must normalise non-3,072 outputs yourself. The two models' spaces are incompatible, so switching means re-embedding. — [embeddings](https://aistudio.google.com/docs/embeddings)
- JS: `ai.models.embedContent({ model: 'gemini-embedding-2', contents: ... })`. — [embeddings](https://aistudio.google.com/docs/embeddings)
- Price: `gemini-embedding-2` text $0.20 per 1M ($0.10 batch), image $0.45; free on the free tier. `gemini-embedding-001` costs $0.15. — [pricing](https://aistudio.google.com/docs/pricing)

### Inferences
- **"Have I seen this before?"** Embed each user message, or each conversation's recap, at 768 dimensions. On a new Debug message, run a vector search over the learner's own past chats and show "You solved a similar `TypeError` on 3 Nov. Open it?" This uses retrieval to support memory and pairs with the concept tracker.
- **Semantic sidebar search** to replace the regex scan (IMPROVEMENTS §4.4 suggests text indexes; embeddings handle "that loop thing" queries a keyword index misses).
- **Embed screenshots** too, if screenshot upload lands, since the model is multimodal.
- Cost check: 1,000 messages of about 200 tokens = 200k tokens ≈ $0.04. Embedding is negligible next to chat cost.

### Gaps
- MongoDB Atlas Vector Search availability and pricing for this deployment wasn't researched (outside Gemini scope).

## 8. Safety settings and moderation for a teen audience

### Takeaway
For Gemini 2.5 and later, the adjustable safety filters are **Off by default**. Dev Mate sets none, so today only Google's non-adjustable core protections (for example child-safety content) apply. Teens will use the app, so Dev Mate should set `block_medium_and_above` (or stricter) on harassment, hate, sexual content and dangerous content, and turn on the new `jailbreak` category. It also needs a UX path for blocked requests, which now come back as HTTP 400 errors or stream `error` events rather than a silent empty reply.

### Cited Findings
- Categories: `harassment`, `hate_speech`, `sexually_explicit`, `dangerous_content`, and `jailbreak` ("prompts designed to bypass safety filters"). Thresholds: `off`, `block_only_high`, `block_medium_and_above`, `block_low_and_above`. They're based on probability, not severity. — [safety settings](https://aistudio.google.com/docs/safety-settings)
- "For Gemini 2.5 and later models, additional filters are **Off** by default." Core harms such as child-safety content "are always blocked and cannot be adjusted." — [safety settings](https://aistudio.google.com/docs/safety-settings)
- Blocked input or output returns HTTP 400 with code `safety`, `jailbreak`, `prohibited_content` or `blocklist` (the last three start with "Input blocked:"). Streaming sends an `error` event. JS uses `safety_settings: [{ type: "hate_speech", threshold: "block_low_and_above" }]`. — [safety settings](https://aistudio.google.com/docs/safety-settings)
- The page doesn't mention minors or age requirements. It refers you to the Terms of Service use restrictions, and says apps with less restrictive settings "may be subject to review". — [safety settings](https://aistudio.google.com/docs/safety-settings)
- URL context marks URLs that fail moderation as `status: "unsafe"`. — [URL context](https://aistudio.google.com/docs/url-context)

### Inferences
- `describeGeminiError` maps every 400 to "API key" or a generic message. Add a branch for safety and jailbreak codes with a kind message ("I can't help with that one. Let's get back to your code."), and log the category for review.
- `dangerous_content` at a strict threshold may false-positive on legitimate security lessons ("explain SQL injection"). Start at `block_medium_and_above` and check the eval set's security prompts.
- The crisis safety net (IMPROVEMENTS §3.4) is still needed. Safety filters block content but don't redirect a distressed teen to help. The `flag_wellbeing` tool in §6 is a structured way to trigger that.

### Gaps
- Google's minimum-age terms for apps built on the Gemini API (the Gemini API Additional Terms) weren't fetched. Check them before marketing to under-18s.
- The `generateContent`-path blocked-response shape (`finishReason: SAFETY`, `promptFeedback.blockReason`, `safetyRatings`) wasn't confirmed from current docs.

## 9. Text-to-speech (read-aloud explanations)

### Takeaway
`gemini-3.8-flash-tts` and `gemini-3.8-flash-lite-tts` (GA with voice design in Sep 2026, streaming since Jun 2026) take style control in natural language ("calm and encouraging"). They offer 30 prebuilt voices plus a larger library and are free on the free tier. A "Read aloud" button on explanations is cheap to add; for accessibility or dyslexia support it's a nice-to-have.

### Cited Findings
- Models: `gemini-3.8-flash-tts` (expressive, multi-speaker, long-form) and `gemini-3.8-flash-lite-tts` (faster, cheaper). There are 30 prebuilt voices (for example Kore and Puck) plus an Extended Voice Library via `GET /v1beta/voices`. They support 130+ languages (Flash) and 100+ (Flash-Lite), and up to 2 speakers per request. — [speech generation](https://aistudio.google.com/docs/speech-generation)
- Style is set with `speech_metadata.style` (for example "cheerful and friendly") and inline tags such as `<short pause>`. Streaming (`stream: true`) returns headerless 16-bit PCM at 24 kHz mono. Unary requests return WAV. Requires `@google/genai` 2.24.0 or later. — [speech generation](https://aistudio.google.com/docs/speech-generation)
- Price per 1M tokens: 3.8 Flash TTS is $0.50 in / $9.00 audio out through 2026, then $1.00 / $18.00 from 2027. 3.8 Flash-Lite TTS is $0.50 / $6.00, then $1.00 / $12.00. Both are free on the free tier, and batch is half price. — [pricing](https://aistudio.google.com/docs/pricing)
- Changelog: 3.8 Flash TTS GA with voice design and replication on 22 Sep 2026; voice remixing on 4 Nov 2026. — [changelog](https://aistudio.google.com/docs/changelog)

### Inferences
- **"Listen" button** on Explain-mode replies. Strip code blocks first (reading code aloud is poor UX) and use Flash-Lite TTS with a fixed calm style. Cache the audio per message in storage so replays are free.
- Voice replication and design aren't worth the safety and consent overhead for a teen app. Use prebuilt voices only.

### Gaps
- TTS input token limits and audio watermarking (SynthID) weren't stated on the page fetched.

## 10. Other new 2026 capabilities worth a glance (lower priority)

### Takeaway
Several newer surfaces exist, but none is an obvious fit for a beginner tutor right now.

### Cited Findings
- Deep Research agents (`deep-research-preview-04-2026`, `deep-research-max-preview-04-2026`) and `antigravity-preview-09-2026` are listed. So are Grounding with Google Maps (GA Oct 2025), Gemini Omni Flash, Gemini Decision 1, and Live Transcription with custom vocabulary. — [models page](https://aistudio.google.com/docs/models); [changelog](https://aistudio.google.com/docs/changelog); [Live API](https://aistudio.google.com/docs/live)
- Generate Content API storage is on by default for new paid-tier projects (26 Oct 2026). — [changelog](https://aistudio.google.com/docs/changelog)

### Inferences
- The default-on storage change matters for Dev Mate's privacy page (IMPROVEMENTS §4.6): check whether a paid project stores prompts by default and say so to learners and parents.

### Gaps
- What exactly "storage on by default" retains, and for how long, wasn't researched.
