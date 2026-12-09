'use strict';

const { createHash, timingSafeEqual } = require('node:crypto');
const ROUTER = 'https://router.huggingface.co/v1/chat/completions';
const MAX_BODY = 4096;
const MAX_PROVIDER_BODY = 65536;
const QUESTION_LENGTH = 600;
const TIMEOUT_MS = 9000;
const PILOT_FORMAT = /^[A-Za-z0-9_-]{32,128}$/;
const MODEL_FORMAT = /^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*(?::[A-Za-z0-9][A-Za-z0-9_.-]*)?$/;
const LANGUAGES = Object.freeze({ en: 'English', ta: 'Tamil', auto: 'the main language of the question if you can answer reliably, otherwise indicate the limitation' });

function fail(res, status, error) { return send(res, status, { error }); }
function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  res.end(JSON.stringify(data));
}

function originValue(raw) {
  try { const u = new URL(raw); return u.protocol === 'https:' && u.origin === raw ? u.origin : null; }
  catch { return null; }
}
function digest(value) { return createHash('sha256').update(value, 'utf8').digest(); }
function validAccess(value, expected) {
  if (typeof value !== 'string' || value.length > 135 || !value.startsWith('Bearer ')) return false;
  const supplied = value.slice(7);
  return PILOT_FORMAT.test(supplied) && timingSafeEqual(digest(supplied), digest(expected));
}
function bodyLengthsAllowed(value) {
  return value === undefined || (typeof value === 'string' && /^\d{1,8}$/.test(value) && Number(value) <= MAX_BODY);
}
async function getBody(req) {
  if (Buffer.isBuffer(req.body)) {
    if (req.body.length > MAX_BODY) throw new Error('length');
    return JSON.parse(req.body.toString('utf8'));
  }
  if (typeof req.body === 'string') {
    if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY) throw new Error('length');
    return JSON.parse(req.body);
  }
  if (req.body !== undefined) return req.body;
  const parts = [];
  let size = 0;
  for await (const part of req) {
    const buf = Buffer.isBuffer(part) ? part : Buffer.from(part);
    size += buf.length;
    if (size > MAX_BODY) throw new Error('length');
    parts.push(buf);
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
}
function parseQuestion(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const keys = Object.keys(payload);
  if (keys.length !== 2 || !keys.every(k => k === 'question' || k === 'language')) return null;
  if (typeof payload.question !== 'string' || payload.question.length > 1200 ||
    typeof payload.language !== 'string' || !Object.hasOwn(LANGUAGES, payload.language)) return null;
  if (Buffer.byteLength(JSON.stringify(payload), 'utf8') > MAX_BODY) return null;
  const question = payload.question.trim().normalize('NFC');
  if (!question || [...question].length > QUESTION_LENGTH || Buffer.byteLength(question, 'utf8') > 2400 ||
      /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]|\p{Cs}/u.test(question)) return null;
  return { question, language: payload.language };
}

async function readAnswer(upstream) {
  const contentType = upstream.headers.get('content-type') || '';
  if (!/^application\/json\b/i.test(contentType)) throw new Error('format');
  const declaredLength = upstream.headers.get('content-length');
  if (declaredLength && (!/^\d{1,8}$/.test(declaredLength) || Number(declaredLength) > MAX_PROVIDER_BODY)) throw new Error('length');
  if (!upstream.body) throw new Error('missing');
  const reader = upstream.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let count = 0, raw = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      count += value.byteLength;
      if (count > MAX_PROVIDER_BODY) throw new Error('length');
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } finally {
    try { await reader.cancel(); } catch {}
    reader.releaseLock();
  }
  const content = JSON.parse(raw)?.choices?.[0]?.message?.content;
  if (typeof content !== 'string') throw new Error('format');
  const clean = content.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/gu, '').trim();
  if (!clean) throw new Error('empty');
  return [...clean].slice(0, 3200).join('');
}

module.exports = async function studyChat(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return fail(res, 405, 'Only POST is supported.');
  }
  const hf = process.env.HF_TOKEN || '';
  const model = process.env.HF_MODEL || '';
  const access = process.env.STUDY_PILOT_ACCESS_TOKEN || '';
  const origin = originValue(process.env.STUDY_ALLOWED_ORIGIN || '');
  if (!/^hf_[A-Za-z0-9]{10,200}$/.test(hf) || model.length > 160 || !MODEL_FORMAT.test(model) || !PILOT_FORMAT.test(access) || !origin) {
    return fail(res, 503, 'Cloud pilot is not configured. Local study tools are still available.');
  }
  if (req.headers.origin !== origin || !validAccess(req.headers.authorization, access)) {
    return fail(res, 403, 'Cloud pilot access denied.');
  }
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '') ||
      (req.headers['content-encoding'] && req.headers['content-encoding'] !== 'identity')) {
    return fail(res, 415, 'Use an uncompressed JSON request.');
  }
  if (!bodyLengthsAllowed(req.headers['content-length'])) return fail(res, 413, 'Question payload is too large.');
  let input;
  try { input = parseQuestion(await getBody(req)); }
  catch (err) {
    if (err?.message === 'length') return fail(res, 413, 'Question payload is too large.');
    return fail(res, 400, 'Invalid question payload.');
  }
  if (!input) return fail(res, 400, 'Enter a supported language option and a question of 1 to 600 characters.');
  const system = 'You are a study tutor for students. Offer a concise explanation, a small safe example when useful, and relevant limits. Answer in ' +
    LANGUAGES[input.language] + '. Do not claim to have verified facts with sources you did not consult. ' +
    'If unsure or unable to use the chosen language reliably, say so. Decline requests outside safe educational scope, including wrongdoing, exploit development, violence, and harmful biological procedures. Do not provide sensitive personal data or professional medical, legal, or financial advice.';
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    const upstream = await fetch(ROUTER, {
      method: 'POST', redirect: 'error', signal,
      headers: { Authorization: 'Bearer ' + hf, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ model, messages: [{ role: 'system', content: system }, { role: 'user', content: input.question }],
        max_tokens: 350, stream: false })
    });
    if (!upstream.ok) {
      try { await upstream.body?.cancel(); } catch {}
      return fail(res, upstream.status === 429 || upstream.status === 503 ? 503 : 502, 'Cloud answer unavailable. Try the local study tools.');
    }
    return send(res, 200, { answer: await readAnswer(upstream) });
  } catch {
    return fail(res, signal.aborted ? 504 : 502, 'Cloud answer unavailable. Try the local study tools.');
  }
};