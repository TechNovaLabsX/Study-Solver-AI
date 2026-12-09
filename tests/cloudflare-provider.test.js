'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {cloudflareReady,getWorkersAnswer} = require('../lib/cloudflare-provider');
const env={STUDY_CF_ACCOUNT_ID:'bd73dd2fd539d9251cf1396f0531e3c1', STUDY_CF_API_TOKEN:'mock_token_not_a_real_credential_123456'};
const input={messages:[{role:'system',content:'Explain simply.'},{role:'user',content:'சராசரி என்றால் என்ன?'}], grounding:[{title:'Mean',excerpt:'Divide sum by count.',privateNote:'private'}]};
test('blocks a different or unset Cloudflare account',async()=>{
  const wrong={...env,STUDY_CF_ACCOUNT_ID:'not_the_verified_account'};
  assert.equal(cloudflareReady(wrong),false);
  await assert.rejects(getWorkersAnswer(input,{env:wrong,fetcher:()=>assert.fail('network called')}),/not configured/);
});
test('sends only this question and approved excerpt, with capped output',async()=>{
  const answer=await getWorkersAnswer(input,{env,fetcher:async(url,o)=>{
    assert.match(url,/^https:\/\/api\.cloudflare\.com\/client\/v4\/accounts\/bd73dd2fd539d9251cf1396f0531e3c1\/ai\/run\//);
    assert.equal(o.redirect,'error');
    assert.equal(o.headers.authorization,'Bearer '+env.STUDY_CF_API_TOKEN);
    const body=JSON.parse(o.body);
    assert.equal(body.max_tokens,300);
    assert.equal(body.messages[1].content,input.messages[1].content);
    assert.match(body.messages[0].content,/Divide sum by count/);
    assert.doesNotMatch(o.body,/private|mock_token/);
    return Response.json({success:true,result:{response:'  சராசரி  '}});
  }});
  assert.equal(answer,'சராசரி');
});
test('quota error does not expose response content',async()=>{
  await assert.rejects(getWorkersAnswer(input,{env,fetcher:async()=>new Response('secret upstream content',{status:429})}),e=>e.code==='quota'&&!e.message.includes('secret'));
});
test('rejects oversized and malformed provider responses',async()=>{
  await assert.rejects(getWorkersAnswer(input,{env,fetcher:async()=>new Response('x'.repeat(32769))}),/exceeded limit/);
  await assert.rejects(getWorkersAnswer(input,{env,fetcher:async()=>Response.json({success:true,result:{response:5}})}),/invalid answer/);
});
