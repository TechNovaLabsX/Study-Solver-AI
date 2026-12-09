'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {EventEmitter} = require('node:events');
const { openWorkersStream, workersDeltas } = require('../lib/cloudflare-provider');
const handler = require('../api/study-chat');
const BASE = 'bd73dd2fd539d9251cf1396f0531e3c1';
const TEST_ENV = {STUDY_CF_ACCOUNT_ID:BASE,STUDY_CF_API_TOKEN:'X'.repeat(45),
 STUDY_PROVIDER:'cloudflare',STUDY_PILOT_ACCESS_TOKEN:'P'.repeat(40),STUDY_ALLOWED_ORIGIN:'https://stage.test'};
const INPUT = {messages:[{content:'tutor'},{content:'What is binary search?'}],grounding:[{title:'Binary search',excerpt:'halves sorted range',sourceUrl:'https://source.test'}]};
const e = new TextEncoder();
function stream(str, step = 5) {const bin=e.encode(str);return new ReadableStream({start(c){for(let i=0;i<bin.length;i+=step)c.enqueue(bin.slice(i,i+step));c.close()}})}
async function collect(iter){const parts=[];for await(const value of iter)parts.push(value);return parts}
function fixture(s='data: {"response":"வணக்கம் "}\r\n\r\ndata: {"choices":[{"delta":{"content":"world"}}]}\n\ndata: [DONE]\n\n'){
 return new Response(stream(s),{headers:{'Content-Type':'text/event-stream; charset=utf-8'}});
}

test('Worker SSE handles UTF-8 byte boundaries, CRLF, and forwards only text',async()=>{
 const result=await openWorkersStream(INPUT,{env:TEST_ENV,fetcher:async(url,opts)=>{
  assert.match(url,new RegExp('/accounts/'+BASE+'/ai/run/'));
  assert.equal(opts.redirect,'error');
  assert.equal(opts.headers.accept,'text/event-stream');
  const data=JSON.parse(opts.body);
  assert.equal(data.stream,true);assert.equal(data.max_tokens,240);
  assert.ok(!opts.body.includes('https://source.test'));
  return fixture();
 }});
 assert.deepEqual(await collect(result),['வணக்கம் ','world']);
});

test('incorrect account and a provider quota error never fall through',async()=>{
 await assert.rejects(openWorkersStream(INPUT,{env:{...TEST_ENV,STUDY_CF_ACCOUNT_ID:'other'},fetcher:async()=>assert.fail('called provider')}),{code:'not_configured'});
 await assert.rejects(openWorkersStream(INPUT,{env:TEST_ENV,fetcher:async()=>new Response('provider secret',{status:429})}),{code:'quota'});
 await assert.rejects(openWorkersStream(INPUT,{env:TEST_ENV,fetcher:async()=>new Response('JSON',{headers:{'Content-Type':'application/json'}})}),{code:'bad_stream'});
});

test('rejects malformed, truncated and over-limit streams',async()=>{
 for(const payload of ['data: {not-json}\n\n','data: {"response":"partial"}\n\n','data: {"response":{}}\n\ndata: [DONE]\n\n',
   'data: [DONE]\n\n','data: {"response":"x","error":"private"}\n\ndata: [DONE]\n\n']){
   await assert.rejects(collect(workersDeltas(stream(payload))),{code:'bad_stream'});
 }
 await assert.rejects(collect(workersDeltas(stream('data: '+JSON.stringify({response:'a'.repeat(3201)})+'\n\ndata: [DONE]\n\n'))),{code:'limit'});
});
test('upstream reader is cancelled on abort',async()=>{
 let cancelled=false;
 const body=new ReadableStream({start(){},cancel(){cancelled=true}});
 const control=new AbortController();
 const pending=collect(workersDeltas(body,control.signal));control.abort();
 await assert.rejects(pending,{name:'AbortError'});
 assert.equal(cancelled,true);
});

function req(){return {method:'POST',headers:{origin:TEST_ENV.STUDY_ALLOWED_ORIGIN,authorization:'Bearer '+TEST_ENV.STUDY_PILOT_ACCESS_TOKEN,'content-type':'application/json',accept:'text/event-stream, application/json'},body:{question:INPUT.messages[1].content,language:'ta'}}}
class Res extends EventEmitter {
 constructor(){super();this.headers={};this.chunks=[]}
 setHeader(k,v){this.headers[k.toLowerCase()]=v}
 write(c){this.chunks.push(c);return true}
 end(c){if(c)this.chunks.push(c);this.writableEnded=true}
}
test('route rejects before retrieval; authenticated route streams original provider text and completion',async()=>{
 const saved=Object.fromEntries(Object.keys(TEST_ENV).map(k=>[k,process.env[k]])), originalFetch=global.fetch;
 try{
  Object.assign(process.env,TEST_ENV);let calls=0;
  global.fetch=async()=>{calls++;return fixture()};
  const invalid=req(), denied=new Res();invalid.headers.authorization='Bearer '+'R'.repeat(40);
  await handler(invalid,denied);assert.equal(denied.statusCode,403);assert.equal(calls,0);
  const res=new Res();await handler(req(),res);
  assert.equal(res.statusCode,200);assert.match(res.headers['content-type'],/^text\/event-stream/);
  assert.equal(calls,1);assert.equal(res.chunks.filter(x=>x.startsWith('event: delta')).length,2);
  assert.match(res.chunks.at(-1),/event: done/);
  assert.ok(!res.chunks.join('').includes(TEST_ENV.STUDY_CF_API_TOKEN));
  const partial=new Res();
  global.fetch=async()=>fixture('data: {"response":"partial"}\n\n');
  await handler(req(),partial);assert.match(partial.chunks.at(-1),/event: error/);
  assert.ok(!partial.chunks.some(x=>x.startsWith('event: done')));
 } finally{
  global.fetch=originalFetch;
  for(const[k,v]of Object.entries(saved))if(v===undefined)delete process.env[k];else process.env[k]=v;
 }
});
