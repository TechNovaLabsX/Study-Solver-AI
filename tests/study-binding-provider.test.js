'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const {cloudflareReady,getWorkersAnswer,openWorkersStream}=require('../lib/cloudflare-provider');
const endpoint='https://study-solver-diagnostic-20261209.hemanathane35.workers.dev/v1/study-answer';
const env={STUDY_PROVIDER:'cloudflare-worker',STUDY_CF_WORKER_ENDPOINT:endpoint,STUDY_CF_WORKER_SECRET:'fixture_secret_do_not_use_at_runtime_001'};
const input={language:'ta',messages:[{role:'system',content:'Internal instructions.'},{role:'user',content:'கணிதச் சராசரி என்றால் என்ன?'}],grounding:[{title:'Mean',excerpt:'Sum divided by count.',privateNote:'do not forward'}]};
test('private binding refuses untrusted hosts and never sends Cloudflare account token',async()=>{
 assert.equal(cloudflareReady({...env,STUDY_CF_WORKER_ENDPOINT:endpoint+'?x=1'}),false);
 assert.equal(cloudflareReady({...env,STUDY_CF_WORKER_ENDPOINT:'https://study-other.workers.dev/v1/study-answer'}),false);
 const answer=await getWorkersAnswer(input,{env,fetcher:async(url,req)=>{
  assert.equal(url,endpoint);assert.equal(req.headers['x-study-worker-key'],env.STUDY_CF_WORKER_SECRET);
  assert.equal(req.headers.authorization,undefined);assert.equal(req.redirect,'error');
  assert.deepEqual(JSON.parse(req.body),{question:input.messages[1].content,language:'ta',references:[{title:'Mean',excerpt:'Sum divided by count.'}]});
  return Response.json({answer:'  சராசரி  ',model:'@cf/google/gemma-4-26b-a4b-it'});
 }});
 assert.equal(answer,'சராசரி');
});
test('rejects a response from an unexpected model and handles quota',async()=>{
 await assert.rejects(getWorkersAnswer(input,{env,fetcher:async()=>Response.json({answer:'Unexpected',model:'not-allowed'})}),/invalid/);
 await assert.rejects(getWorkersAnswer(input,{env,fetcher:async()=>new Response('n/a',{status:429})}),e=>e.code==='quota');
});
test('binding stream preserves bounded UTF-8 and accepts SSE only',async()=>{
 const stream=await openWorkersStream(input,{env,fetcher:async(url,req)=>{
  assert.equal(url,endpoint);assert.equal(req.headers.accept,'text/event-stream');assert.equal(req.headers.authorization,undefined);
  return new Response('data: {"response":"வணக்கம்"}\n\ndata: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}});
 }});
 const parts=[];for await(const s of stream)parts.push(s);assert.deepEqual(parts,['வணக்கம்']);
});
