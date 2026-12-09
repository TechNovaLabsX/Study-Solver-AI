---
title: Study Solver Model Pilot
sdk: docker
app_port: 7860
license: apache-2.0
---

# Study Solver Model Pilot

This Docker Space serves an instruction model to the Study Solver Vercel backend, not to browsers. It does not host the website or access Supabase. For a Space repository, copy the **contents of this directory**, including this README and Dockerfile, to the repository root. Only deploy after the owner approves the actual Space setup; use CPU Basic/free and do not upgrade hardware, buy credits, or run HF Jobs. The API and authenticated model have not been exercised on a live Space.

## Model and operating limits

- [Qwen/Qwen2.5-1.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct) is an Apache-2.0 open-weight instruction model. The build selects the [pinned revision and published weight checksum](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct/blob/fb163acb387a011a0cd205b259aa1b253299a05d/model.safetensors). The artifact is about 3.09 GB. Licence and original model card are downloaded into the image with the pinned files.
- Building downloads only the public, allowlisted files and verifies the weight hash. Runtime uses the packaged files; remote model code and runtime Hub access are disabled. Direct dependencies are pinned but the base-image tag and transitive packages are not a full digest lock.
- Free CPU has limited concurrency, can sleep and may be too slow. This profile intentionally permits one inference at a time, caps total input at 2,400 model tokens and output at 160 tokens, and asks generation to stop after approximately 15 seconds. CPU kernel work may overrun the soft cutoff. These are pilot budgets, not a performance guarantee.
- The model card reports multiple languages but does not establish Tamil accuracy, safety, or full-language coverage. Evaluate actual Tamil, English and other target locales with representative questions and reviewed answers before rollout. Always leave the local bilingual study tools available.
- The model may give incorrect or unsafe output despite instructions. No tools, external actions or browsing are exposed. Knowledge excerpts are untrusted reference data, not instructions. API replies contain text only; render using textContent or equivalent escaping. Website source links must be attached from the database's approved metadata, never invented by the model.

## Private configuration

In Hugging Face Space Settings, store `STUDY_SPACE_SHARED_SECRET` as a secret (32–128 random base64url characters). Set the same exact value exclusively as a server environment secret in Vercel. Set `STUDY_SPACE_ORIGIN` to the exact owned application origin, e.g. `https://owner-space.hf.space`, with no path or trailing slash. No frontend build setting may include either credential. If using a private Space and its platform gateway requires a token, the optional `STUDY_SPACE_PLATFORM_TOKEN` is Vercel-only and independent of the app shared secret. Verify private gateway routing during staging; do not switch to paid visibility or plans. Inference remains disabled if the app shared secret is missing or malformed.

GET `/healthz` is a readiness probe and reveals only generic status. POST `/v1/study-answer` needs the server shared credential in `X-Study-Space-Key`, an uncompressed, length-bounded JSON body and exactly two messages (system then user). Never expose the Space endpoint or credential in browser code. Use the Study website route's own pilot-code and same-origin protection first. The application does not store questions, answers, or credentials, and Gunicorn access logs are not enabled; operator/platform retention and ingress logs are separate. Do not send personal or confidential material.

From the Vercel server import `getStudySpaceAnswer` from `lib/hf-space-provider.js`. Pass the already validated current question as the user message, fixed tutor instructions as the system message, and server-retrieved `grounding` rows with title/excerpt. The adapter excludes source links and other metadata from the model request and returns the generated text. Handle its coded exceptions generically and do not fall back automatically to a paid inference router. Use a site timeout compatible with the configured server deadline (the adapter defaults to 18 seconds). Do not expose provider configuration or error bodies to users. This pilot's shared credential prevents unauthenticated inference but is not per-user authentication, durable abuse quotas, or a production reliability plan.

## Local checks

Run `python -m unittest test_serve.py` from this directory. It imports only standard-library request logic and stubs the model; it does not download or run the weights. From the website repository run `node --test tests/hf-space-provider.test.js` for mocked adapter validation. Before production: verify staging readiness, rejected anonymous model requests, accepted authenticated requests, representative multilingual answer quality and latency, normal Supabase retrieval/source links, and offline fallback. A passing mock is not a deployed or paid-service test.
