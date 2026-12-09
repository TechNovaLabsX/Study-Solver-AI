'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {getStudySpaceAnswer,MODEL_ID}=require('../lib/hf-space-provider.js');
const config={
  STUDY_SPACE_ORIGIN:'https://pilot-owner-demo.hf.space',
  STUDY_SPACE_SHARED_SECRET:'X'.repeat(40),
  STUDY_SPACE_PLATFORM_TOKEN:'hf_sampleKeyForTests0001',
};
const messages=[{role:'system',content:'Answer in Tamil for a beginner.'},{role:'user',content:'இருமத் தேடல் என்றால் என்ன?'}];
const grounding=[{title:'Binary search',excerpt:'A sorted list is split in half.',sourceUrl:'https://source.example',language:'en'}];
const good=answer=>new Response(JSON.stringify({answer,model:MODEL_ID}),{headers:{'content-type':'application/json'}});
const fail=async(fn,code)=>assert.rejects(fn,(e)=>e.name==='StudySpaceError'&&e.code===code&&e.message==='Study model unavailable.');

test('only sends authorized structured data to the configured exact origin',async()=>{
 const result=await getStudySpaceAnswer({env:config,messages,grounding,fetchImpl:async(url,opts)=>{
  assert.equal(url,config.STUDY_SPACE_ORIGIN+'/v1/study-answer');
  assert.equal(opts.redirect,'error');
  assert.equal(opts.headers['X-Study-Space-Key'],config.STUDY_SPACE_SHARED_SECRET);
  assert.equal(opts.headers.Authorization,'Bearer '+config.STUDY_SPACE_PLATFORM_TOKEN);
  assert.deepEqual(JSON.parse(opts.body),{messages,grounding:[{title:grounding[0].title,excerpt:grounding[0].excerpt}],max_tokens:128});
  return good('பதில் <b>சாதாரண உரை</b>');
 }});
 assert.equal(result,'பதில் <b>சாதாரண உரை</b>');
});

test('fails closed without credentials or a canonical HF Space HTTPS origin',async()=>{
 for(const env of [{},{...config,STUDY_SPACE_ORIGIN:'https://pilot-owner-demo.hf.space/extra'},
  {...config,STUDY_SPACE_ORIGIN:'https://pilot-owner-demo.hf.space.example.test'},
  {...config,STUDY_SPACE_SHARED_SECRET:'weak'},{...config,STUDY_SPACE_PLATFORM_TOKEN:'invalid'}]){
  await fail(()=>getStudySpaceAnswer({env,messages,fetchImpl:async()=>assert.fail('fetch triggered')}),'not_configured');
 }
});

test('validates roles, characters, sizes, and output bounds before network',async()=>{
 for(const fields of [{messages:[{role:'assistant',content:'a'},messages[1]]},
  {messages:[messages[0],{role:'user',content:'X'.repeat(601)}]},
  {messages:[messages[0],{role:'user',content:'a\u202eb'}]},
  {outputTokens:161},{grounding:[{title:'a',excerpt:'\u0000'}]}]){
  await fail(()=>getStudySpaceAnswer({env:config,messages,fetchImpl:async()=>assert.fail('fetch triggered'),...fields}),'bad_input');
 }
});

test('maps service errors without exposing body, rejects malformed or oversized success',async()=>{
 for(const [response,code] of [[new Response('private message',{status:429}),'busy'],
  [new Response('private message',{status:413}),'bad_input'],
  [new Response('private message',{status:403}),'upstream_unavailable'],
  [new Response('unexpected',{headers:{'content-type':'text/plain'}}),'bad_response'],
  [new Response('x'.repeat(22000),{headers:{'content-type':'application/json'}}),'bad_response'],
  [good('x'.repeat(2401)),'bad_response']]){
  await fail(()=>getStudySpaceAnswer({env:config,messages,fetchImpl:async()=>response}),code);
 }
});

test('model identity is pinned and timeout errors are sanitized',async()=>{
 const wrong = () => new Response(JSON.stringify({answer:'x',model:'unexpected'}),{headers:{'content-type':'application/json'}});
 await fail(()=>getStudySpaceAnswer({env:config,messages,fetchImpl:wrong}),'bad_response');
 await fail(()=>getStudySpaceAnswer({env:config,messages,timeoutMs:1,fetchImpl:async(url,options)=>{
   await new Promise(resolve=>setTimeout(resolve,8));
   if(options.signal.aborted) throw new Error('mock internals');
   return good('wrong timing');
 }}),'timeout');
});
