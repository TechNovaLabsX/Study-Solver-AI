'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {publicStudyReady,dailyClientHash,claimPublicBudget}=require('../lib/study-budget');
const env={STUDY_PROVIDER:'cloudflare-worker',STUDY_ACCESS_MODE:'public-limited',STUDY_KNOWLEDGE_URL:'https://mdkzcidhpyhgjdlyulwe.supabase.co',STUDY_BUDGET_KEY:'a'.repeat(64),STUDY_BUDGET_HASH_KEY:'b'.repeat(64),STUDY_KNOWLEDGE_PUBLISHABLE_KEY:'sb_publishable_'+'x'.repeat(24)};
const now=new Date('2026-12-09T12:00:00Z');
const req={headers:{'x-vercel-forwarded-for':'192.0.2.42'}};
test('runtime configuration is strictly pinned to the study project',()=>{
 assert.equal(publicStudyReady(env),true);
 for(const alter of [{STUDY_KNOWLEDGE_URL:'https://example.invalid'},{STUDY_BUDGET_KEY:''},{STUDY_PROVIDER:'huggingface'},{STUDY_KNOWLEDGE_PUBLISHABLE_KEY:'invalid'}]) assert.equal(publicStudyReady({...env,...alter}),false);
});
test('daily counters canonicalize IPv6 and rotate at UTC midnight',()=>{
 const hash=(ip,date=now)=>dailyClientHash(ip,env.STUDY_BUDGET_HASH_KEY,date);
 assert.equal(hash('2001:db8::1'),hash('2001:0db8:0:0:0:0:0:1'));
 assert.notEqual(hash('192.0.2.42'),hash('192.0.2.42',new Date('2026-12-10T00:00:00Z')));
 assert.equal(hash('192.0.2.42, 203.0.113.4'),null);
});
test('quota request sends only pseudonymous counter to the fixed origin',async()=>{
 const got=await claimPublicBudget(req,{env,now,fetcher:async(url,options)=>{
   assert.equal(url,env.STUDY_KNOWLEDGE_URL+'/rest/v1/rpc/study_take_budget');
   assert.equal(options.redirect,'error'); assert.equal(options.method,'POST');
   const body=JSON.parse(options.body);assert.deepEqual(Object.keys(body),['p_client_hash']);
   assert.match(body.p_client_hash,/^[0-9a-f]{64}$/);assert.ok(!options.body.includes('192.0.2.42'));
   return Response.json({allowed:true});
 }});
 assert.deepEqual(got,{status:'allowed'});
});
test('missing trusted header, upstream failure, limit and malformed results fail closed',async()=>{
 const missing=await claimPublicBudget({headers:{'x-forwarded-for':'192.0.2.42'}},{env,now,fetcher:()=>{throw Error('unexpected')}});
 assert.equal(missing.status,'denied');
 for(const [body,expected] of [[{allowed:false,reason:'limited',retry_after_seconds:99999},{status:'limited',retry:86400}],[{allowed:false,reason:'unconfigured'},{status:'unavailable'}],[{allowed:'true'},{status:'unavailable'}]]){
  const v=await claimPublicBudget(req,{env,now,fetcher:()=>Response.json(body)});assert.deepEqual(v,expected);
 }
 assert.deepEqual(await claimPublicBudget(req,{env,now,fetcher:()=>{throw Error('offline')}}),{status:'unavailable'});
});
