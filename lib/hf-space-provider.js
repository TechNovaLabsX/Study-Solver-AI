'use strict';

// Vercel SERVER ONLY. Never import this module into a browser bundle.
const MODEL_ID = 'Qwen/Qwen2.5-1.5B-Instruct';
const MAX_REQUEST_BYTES = 12288;
const MAX_RESPONSE_BYTES = 20000;
const KEY = /^[A-Za-z0-9_-]{32,128}$/;
const PLATFORM_KEY = /^hf_[A-Za-z0-9]{10,200}$/;
const BAD_CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]|\p{Cs}/u;

class StudySpaceError extends Error {
  constructor(code) {
    super('Study model unavailable.');
    this.name = 'StudySpaceError';
    this.code = code;
  }
}

function configuredOrigin(value) {
  if (typeof value !== 'string' || !/^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.hf\.space$/.test(value)) return null;
  return value;
}
function cleanText(value, cap) {
  if (typeof value !== 'string' || value.length > cap * 2) throw new StudySpaceError('bad_input');
  const clean = value.trim().normalize('NFC');
  if (!clean || [...clean].length > cap || BAD_CONTROL.test(clean)) throw new StudySpaceError('bad_input');
  return clean;
}
function codePoints(value, cap) { return [...value].slice(0, cap).join(''); }
function packet(messages, grounding, outputTokens) {
  if (!Array.isArray(messages) || messages.length !== 2 || !Array.isArray(grounding) ||
      !Number.isInteger(outputTokens) || outputTokens < 16 || outputTokens > 160) throw new StudySpaceError('bad_input');
  const input = messages.map((m, i) => {
    const role = i === 0 ? 'system' : 'user';
    if (!m || m.role !== role) throw new StudySpaceError('bad_input');
    return { role, content: cleanText(m.content, i === 0 ? 1600 : 600) };
  });
  const references = grounding.slice(0, 3).map(row => {
    if (!row || typeof row.title !== 'string' || typeof row.excerpt !== 'string') throw new StudySpaceError('bad_input');
    return {
      title: cleanText(codePoints(row.title, 120), 120),
      excerpt: cleanText(codePoints(row.excerpt, 650), 650),
    };
  });
  const result = JSON.stringify({ messages: input, grounding: references, max_tokens: outputTokens });
  if (Buffer.byteLength(result, 'utf8') > MAX_REQUEST_BYTES) throw new StudySpaceError('bad_input');
  return result;
}
async function boundedResponse(response) {
  if (!response.body || !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) {
    throw new StudySpaceError('bad_response');
  }
  const declared = response.headers.get('content-length');
  if (declared && (!/^\d{1,8}$/.test(declared) || Number(declared) > MAX_RESPONSE_BYTES)) throw new StudySpaceError('bad_response');
  const reader = response.body.getReader(), decoder = new TextDecoder('utf-8', { fatal: true });
  let body = '', size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_RESPONSE_BYTES) throw new StudySpaceError('bad_response');
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } finally {
    try { await reader.cancel(); } catch {}
    reader.releaseLock();
  }
  const parsed = JSON.parse(body);
  if (parsed?.model !== MODEL_ID) throw new StudySpaceError('bad_response');
  try { return cleanText(parsed.answer, 2400); } catch { throw new StudySpaceError('bad_response'); }
}

/** Only call after the site route verifies the human-facing pilot code and origin.
 * Grounding rows must come from server-side approved knowledge, never browser JSON.
 * Returns plain text; throws a StudySpaceError with a non-sensitive categorical code.
 */
async function getStudySpaceAnswer({
  messages, grounding = [], outputTokens = 128, env = process.env, fetchImpl = globalThis.fetch, timeoutMs = 18000,
} = {}) {
  const base = configuredOrigin(env.STUDY_SPACE_ORIGIN);
  const shared = env.STUDY_SPACE_SHARED_SECRET;
  const platform = env.STUDY_SPACE_PLATFORM_TOKEN;
  if (!base || typeof shared !== 'string' || !KEY.test(shared) ||
      (platform !== undefined && platform !== '' && (typeof platform !== 'string' || !PLATFORM_KEY.test(platform))) ||
      typeof fetchImpl !== 'function') throw new StudySpaceError('not_configured');
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 19000) throw new StudySpaceError('bad_input');
  const body = packet(messages, grounding, outputTokens);
  const signal = AbortSignal.timeout(timeoutMs);
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Study-Space-Key': shared };
  // Optional Hugging Face access for a private Space is independent of the app's shared secret.
  if (platform) headers.Authorization = 'Bearer ' + platform;
  try {
    const response = await fetchImpl(base + '/v1/study-answer', { method: 'POST', redirect: 'error', signal, headers, body });
    if (!response.ok) {
      try { await response.body?.cancel(); } catch {}
      const code = response.status === 429 ? 'busy' : response.status === 413 ? 'bad_input' : 'upstream_unavailable';
      throw new StudySpaceError(code);
    }
    return await boundedResponse(response);
  } catch (error) {
    if (signal.aborted) throw new StudySpaceError('timeout');
    if (error instanceof StudySpaceError) throw error;
    throw new StudySpaceError('upstream_unavailable');
  }
}

module.exports = { getStudySpaceAnswer, StudySpaceError, MODEL_ID };
