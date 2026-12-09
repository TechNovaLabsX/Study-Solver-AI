'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {retrieveApprovedKnowledge}=require('../lib/knowledge-retrieval.js');
const env={supabaseUrl:'https://abcdefghijklmnopqrst.supabase.co',apiKey:'sb_publishable_demo_12345678'};
const note={title:'Binary search',excerpt:'Find an item in sorted data.',source_title:'NIST DADS',source_url:'https://xlinux.nist.gov/dads/HTML/binarySearch.html',language:'en'};
const reply=x=>Response.json(x);
test('fixed POST endpoint and curated terms only',async()=>{
 const response=await retrieveApprovedKnowledge({...env,query:'My name is Example; explain binary search. email user@example.invalid',fetchImpl:async(url,opts)=>{
  assert.equal(String(url),'https://abcdefghijklmnopqrst.supabase.co/rest/v1/rpc/study_search_knowledge');
  assert.equal(opts.method,'POST');assert.equal(opts.redirect,'error');assert.equal(opts.headers.apikey,env.apiKey);assert.equal(opts.headers.authorization,undefined);
  assert.deepEqual(JSON.parse(opts.body),{p_terms:['binary search'],p_language:'en',p_limit:4});
  return reply([note]);
 }});
 assert.equal(response.status,'ok');assert.equal(response.sources[0].sourceTitle,'NIST DADS');
});
test('Tamil auto-detection and alias conversion',async()=>{
 const response=await retrieveApprovedKnowledge({...env,query:'நீர் சுழற்சி பற்றி சொல்லுங்கள்',fetchImpl:async(_,opts)=>{
  assert.deepEqual(JSON.parse(opts.body),{p_terms:['நீர்ச் சுழற்சி','water cycle'],p_language:'ta',p_limit:4});
  return reply([{...note,language:'ta',title:'நீர்ச் சுழற்சி'}]);
 }});
 assert.equal(response.sources[0].language,'ta');
});
test('unknown topic stays local',async()=>{
 const response=await retrieveApprovedKnowledge({...env,query:'Tell me about an unsupported topic',fetchImpl:()=>assert.fail('Unexpected request')});
 assert.deepEqual(response,{status:'no_match',sources:[]});
});
test('invalid origins and privileged credentials fail closed',async()=>{
 for(const override of [{supabaseUrl:'https://example.invalid'},{supabaseUrl:env.supabaseUrl+'/bad'},{supabaseUrl:env.supabaseUrl+'?q=1'},{apiKey:'sb_secret_different'}]){
  const r=await retrieveApprovedKnowledge({...env,...override,query:'average',fetchImpl:()=>assert.fail('Unexpected request')});
  assert.equal(r.status,'unavailable');
 }
});
test('reject invalid source schemes, authorities, languages and duplicates',async()=>{
 const rows=[{...note,source_url:'http://xlinux.nist.gov/item'},{...note,source_url:'https://example.invalid/item'},{...note,language:'ta'},note,note];
 const r=await retrieveApprovedKnowledge({...env,query:'binary search',fetchImpl:()=>reply(rows.slice(0,4).concat(note))});
 assert.equal(r.status,'ok');assert.equal(r.sources.length,1);
});
test('no results, bad types, HTTP failures and oversized responses',async()=>{
 const run=fetchImpl=>retrieveApprovedKnowledge({...env,query:'average',fetchImpl});
 assert.equal((await run(()=>reply([]))).status,'no_match');
 assert.equal((await run(()=>reply({}))).status,'unavailable');
 assert.equal((await run(()=>new Response('no',{status:429}))).status,'unavailable');
 assert.equal((await run(()=>reply([{...note,excerpt:'a'.repeat(25000)}]))).status,'unavailable');
});
test('upstream timeout returns a soft failure',async()=>{
 const r=await retrieveApprovedKnowledge({...env,query:'average',timeoutMs:100,fetchImpl:()=>new Promise(()=>{})});
 assert.deepEqual(r,{status:'unavailable',sources:[]});
});