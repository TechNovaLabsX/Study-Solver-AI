'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const studyChat = require('../api/study-chat.js');
const validEnv = {
  HF_TOKEN: 'hf_mocktest01234567890',
  HF_MODEL: 'example/model:provider',
  STUDY_PILOT_ACCESS_TOKEN: 'MockPilotTokenNoRealCredentials012345',
  STUDY_ALLOWED_ORIGIN: 'https://study.example.test',
};
const envNames = Object.keys(validEnv);
const save = () => Object.fromEntries(envNames.map(k => [k, process.env[k]]));
const restore = snapshot => envNames.forEach(k => snapshot[k] === undefined ? delete process.env[k] : process.env[k] = snapshot[k]);
function validRequest() {
 return { method: 'POST', headers: {
  origin: validEnv.STUDY_ALLOWED_ORIGIN, authorization: 'Bearer ' + validEnv.STUDY_PILOT_ACCESS_TOKEN,
  'content-type': 'application/json',
 }, body: { question: 'இருமத் தேடல் என்றால் என்ன?', language: 'ta' } };
}
function provider(text = 'A bounded result.') {
 return new Response(JSON.stringify({choices:[{message:{content:text}}]}), {headers:{'content-type':'application/json'}});
}
function request(req=validRequest()) {
 const headers = {};
 const res = { statusCode: null, setHeader(n,v) { headers[n.toLowerCase()]=v; }, end(body) { this.body=JSON.parse(body); } };
 return studyChat(req,res).then(()=>({status:res.statusCode, body:res.body, headers}));
}
test('Study pilot route: mocked provider only', async t=>{
 const before=save(), originalFetch=global.fetch, originalTimeout=AbortSignal.timeout;
 try {
 const calls=[];
 Object.assign(process.env,validEnv);
 global.fetch = async (...args)=>{calls.push(args);return provider('இது ஒரு விளக்கம். <b>text only</b>');};
 const untouched = () => assert.equal(calls.length,0);
 await t.test('fails closed with a missing secret', async()=>{delete process.env.HF_TOKEN;assert.equal((await request()).status,503);process.env.HF_TOKEN=validEnv.HF_TOKEN;untouched();});
 await t.test('rejects invalid configured origin', async()=>{process.env.STUDY_ALLOWED_ORIGIN='https://example.test/path';assert.equal((await request()).status,503);process.env.STUDY_ALLOWED_ORIGIN=validEnv.STUDY_ALLOWED_ORIGIN;untouched();});
 await t.test('POST only', async()=>{const r=validRequest();r.method='GET';const out=await request(r);assert.equal(out.status,405);assert.equal(out.headers.allow,'POST');untouched();});
 await t.test('rejects unauthorized code or missing/wrong origin', async()=>{const r=validRequest();r.headers.authorization='Bearer '+ 'A'.repeat(34);assert.equal((await request(r)).status,403);const s=validRequest();delete s.headers.origin;assert.equal((await request(s)).status,403);s.headers.origin='https://not-approved.example.test';assert.equal((await request(s)).status,403);untouched();});
 await t.test('rejects unsupported payload media/encoding', async()=>{const r=validRequest();r.headers['content-type']='text/plain';assert.equal((await request(r)).status,415);r.headers['content-type']='application/json';r.headers['content-encoding']='gzip';assert.equal((await request(r)).status,415);untouched();});
 await t.test('rejects oversized and malformed bodies', async()=>{const r=validRequest();r.headers['content-length']='4097';assert.equal((await request(r)).status,413);delete r.headers['content-length'];r.body='z'.repeat(4097);assert.equal((await request(r)).status,413);r.body='not JSON';assert.equal((await request(r)).status,400);untouched();});
 await t.test('rejects history, unsupported locale, controls and oversized Unicode', async()=>{const r=validRequest();r.body.transcript=['previous'];assert.equal((await request(r)).status,400);r.body={question:'مرحبا',language:'invalid'};assert.equal((await request(r)).status,400);r.body={question:'a\u202eb',language:'en'};assert.equal((await request(r)).status,400);r.body={question:'🙂'.repeat(601),language:'auto'};assert.equal((await request(r)).status,400);untouched();});
 await t.test('sends a validated Tamil question to the fixed provider and uses no-store plain output',async()=>{const s=await request();assert.equal(s.status,200);assert.match(s.headers['cache-control'], /no-store/);assert.match(s.headers['content-type'],/^application\/json/);assert.deepEqual(s.body,{answer:'இது ஒரு விளக்கம். <b>text only</b>'});assert.equal(calls.length,1);const [url,options]=calls.pop();assert.equal(url,'https://router.huggingface.co/v1/chat/completions');assert.equal(options.redirect,'error');assert.equal(options.headers.Authorization,'Bearer '+validEnv.HF_TOKEN);assert.ok(!JSON.stringify(options).includes(validEnv.STUDY_PILOT_ACCESS_TOKEN));const payload=JSON.parse(options.body);assert.deepEqual(payload.messages[1],{role:'user',content:validRequest().body.question});assert.equal(payload.messages.length,2);assert.match(payload.messages[0].content,/Tamil/);assert.equal(payload.max_tokens,350);});
 await t.test('sanitizes upstream rejection, invalid JSON and overlarge response',async()=>{global.fetch=async()=>new Response('internal api details',{status:429});const s=await request();assert.equal(s.status,503);assert.ok(!JSON.stringify(s).includes('internal api details'));global.fetch=async()=>new Response('not JSON',{headers:{'content-type':'application/json'}});assert.equal((await request()).status,502);global.fetch=async()=>provider('z'.repeat(66000));assert.equal((await request()).status,502);});
 await t.test('strips control characters and bounds provider answer',async()=>{global.fetch=async()=>provider('\u0001starts '+ 'x'.repeat(5000));const s=await request();assert.equal(s.status,200);assert.equal([...s.body.answer].length,3200);assert.ok(s.body.answer.startsWith('starts '));});
 await t.test('times out without revealing provider or credentials',async()=>{AbortSignal.timeout=()=>AbortSignal.abort();global.fetch=async()=>{throw Error('mock timeout internals');};const s=await request();assert.equal(s.status,504);assert.ok(!JSON.stringify(s).includes('mock timeout internals'));});
 } finally { global.fetch=originalFetch;AbortSignal.timeout=originalTimeout;restore(before); }
});