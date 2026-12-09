'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const app=require('../api/study-chat');
const origin='https://study.example.invalid';const access='A'.repeat(34), secret='B'.repeat(36);
const db='https://mdkzcidhpyhgjdlyulwe.supabase.co';
const env={STUDY_ALLOWED_ORIGIN:origin,STUDY_PILOT_ACCESS_TOKEN:access,STUDY_SPACE_ORIGIN:'https://staging-study.hf.space',STUDY_SPACE_SHARED_SECRET:secret,STUDY_KNOWLEDGE_URL:db,STUDY_KNOWLEDGE_PUBLISHABLE_KEY:'sb_publishable_testing123'};
const fixture={title:'Binary search',excerpt:'A sorted array is split in half.',source_title:'Reference entry',source_url:'https://xlinux.nist.gov/dads/HTML/binarySearch.html',language:'en'};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
function ping(req={}){
 let output; const res={setHeader(){},end(s){output=JSON.parse(s)}};
 return app({method:'POST',headers:{origin,authorization:'Bearer '+access,'content-type':'application/json'},body:{question:'Explain binary search',language:'en'},...req},res).then(()=>[res.statusCode,output]);
}
test('fail closed, then ground only with the verified knowledge project',async()=>{
 const orig=globalThis.fetch, keys=Object.keys(env), old=Object.fromEntries(keys.map(k=>[k,process.env[k]]));let requests=[];
 try{
  Object.assign(process.env,env);globalThis.fetch=async(url,opt)=>{requests.push(String(url));if(String(url).startsWith(db)){
   const p=JSON.parse(opt.body);assert.ok(!JSON.stringify(p).includes('Explain binary search'));return json([fixture]);
  }
  assert.equal(String(url),'https://staging-study.hf.space/v1/study-answer');
  const body=JSON.parse(opt.body);assert.equal(body.messages[1].content,'Explain binary search');assert.equal(body.grounding[0].title,'Binary search');assert.equal(body.grounding[0].source_url,undefined);assert.equal(opt.headers['X-Study-Space-Key'],secret);
  return json({answer:'Use the middle of a sorted list.',model:'Qwen/Qwen2.5-1.5B-Instruct'});};
  assert.equal((await ping({method:'GET'}))[0],405);
  assert.equal((await ping({headers:{origin:'https://another.example.invalid'}}))[0],403);
  assert.equal((await ping({body:{question:'',language:'en'}}))[0],400);
  assert.equal(requests.length,0);
  const response=await ping();assert.equal(response[0],200);assert.equal(response[1].references[0].url,fixture.source_url);assert.equal(requests.length,2);
  process.env.STUDY_SPACE_ORIGIN='https://not-a-space.example.invalid';assert.equal((await ping())[0],503);assert.equal(requests.length,2);
 }finally{globalThis.fetch=orig;for(const k of keys)if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}
});
