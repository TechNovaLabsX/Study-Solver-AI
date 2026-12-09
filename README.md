# Study Solver AI

Developed by Mr E HEMANATHAN

Study from a built-in English/Tamil question library, lessons, flashcards, quiz and glossary. These functions work locally in the browser without a cloud account. The GitHub files or a static GitHub Pages preview do not execute the cloud API.

## Review branch: Cloudflare streaming pilot

The cloud form asks for explicit consent and a private pilot code. It submits just the current question and requested answer language to the site's server. Where enabled, that server uses a separate approved Supabase knowledge project and the explicitly selected inference provider. It does not send chat history or attachments. Do not submit private or confidential information; model answers can be mistaken and language quality is not guaranteed.

The Node route accepts POST only. It verifies the configured exact site origin and the pilot code before retrieval or inference. The Cloudflare staging provider uses the verified Workers Free account ID only; credentials stay in server-side environment settings. Do not copy secrets into repository files, client code, or chat. No paid model, account, quota, or plan changes are included. The separate Hugging Face Space configuration, when explicitly selected, continues to use buffered JSON, not Cloudflare streaming. There is no automatic paid or cross-provider fallback.

In staging, Cloudflare can produce incremental plain-text events; partial text is marked incomplete if delivery ends early. Sources are separately approved reference links, not model-generated citations. The current Cloudflare model ID originated in the prior staging configuration and has not been verified against this specific Free account. Do not claim live inference or promote production until the approved account, model availability, quota, sample bilingual answer quality, and staging end-to-end behavior are confirmed. Use only an approved staging host after the owner reviews the GitHub preview.

Mock tests: `node --test tests/study-stream.test.js`. These tests make no live provider requests.
