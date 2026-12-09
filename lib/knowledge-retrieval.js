'use strict';
// Server-only helper for a separate Study Solver project. Never use a service key.
// Questions are processed locally for topic extraction; only curated terms leave
// this process for Supabase. The approved-note catalog is intentionally small.
const topics=[
 {aliases:['binary search','binary searching','இருமத் தேடல்','இரும தேடல்','பைனரி சர்ச்','பைனரி தேடல்'],en:['binary search'],ta:['இருமத் தேடல்','binary search']},
 {aliases:['arithmetic mean','mean','average','கணிதச் சராசரி','சராசரி','சராசரியை'],en:['arithmetic mean','average'],ta:['சராசரி','arithmetic mean']},
 {aliases:['water cycle','evaporation','condensation','precipitation','நீர்ச் சுழற்சி','நீர் சுழற்சி','நீர்சுழற்சி','ஆவியாதல்','திரவமாதல்','மழைப்பொழிவு'],en:['water cycle'],ta:['நீர்ச் சுழற்சி','water cycle']}
];
const knownSourceHosts=new Set(['xlinux.nist.gov','www.itl.nist.gov','www.usgs.gov']);
function searchTokens(value,language){
 if(typeof value!=='string'||!value.trim())return [];
 const text=value.slice(0,1600).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
 const whole=' '+text+' ';
 return [...new Set(topics.filter(x=>x.aliases.some(a=>whole.includes(' '+a+' '))).flatMap(x=>x[language]??[]))].slice(0,8);
}
function endpoint(value){
 if(typeof value!=='string'||!/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/.test(value))return null;
 return new URL('/rest/v1/rpc/study_search_knowledge', value);
}
function displayText(value,max){
 return typeof value==='string'?value.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,max):'';
}
function sourceLink(value){
 if(typeof value!=='string'||value.length>498)return null;
 try{
  const u=new URL(value);
  return u.protocol==='https:'&&knownSourceHosts.has(u.hostname)&&!u.username&&!u.password&&!u.port?u.href:null;
 }catch{return null;}
}
function cleanSources(payload,language){
 if(!Array.isArray(payload))return null;
 const result=[],seen=new Set();
 for(const row of payload.slice(0,4)){
  if(!row||row.language!==language)continue;
  const title=displayText(row.title,180),excerpt=displayText(row.excerpt,720),sourceTitle=displayText(row.source_title,200),sourceUrl=sourceLink(row.source_url);
  const key=title+'|'+sourceUrl;
  if(title&&excerpt&&sourceTitle&&sourceUrl&&!seen.has(key)){
   seen.add(key);result.push({title,excerpt,sourceTitle,sourceUrl,language});
  }
 }
 return result;
}
async function readJson(response){
 const limit=24000;
 if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')??''))throw Error('Unexpected type');
 const declared=Number(response.headers.get('content-length'));
 if(Number.isFinite(declared)&&declared>limit)throw Error('Oversize body');
 const reader=response.body?.getReader();
 if(!reader)throw Error('Missing body');
 let size=0,buffer='';const decoder=new TextDecoder('utf-8',{fatal:true});
 try{
  for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;
   if(size>limit){void reader.cancel().catch(()=>{});throw Error('Oversize body');}
   buffer+=decoder.decode(value,{stream:true});}
  return JSON.parse(buffer+decoder.decode());
 }finally{reader.releaseLock();}
}
async function retrieveApprovedKnowledge({query,language,supabaseUrl,apiKey,fetchImpl=globalThis.fetch,timeoutMs=1700}={}){
 const result=(status,sources=[])=>({status,sources});
 const desired=language==='ta'||language==='en'?language:/\p{Script=Tamil}/u.test(typeof query==='string'?query.slice(0,1600):'')?'ta':'en';
 const terms=searchTokens(query,desired);
 if(!terms.length)return result('no_match');
 const url=endpoint(supabaseUrl);
 if(!url||typeof apiKey!=='string'||!/^sb_publishable_[A-Za-z0-9_-]{8,150}$/.test(apiKey)||typeof fetchImpl!=='function')return result('unavailable');
 const limit=Number.isFinite(timeoutMs)?Math.min(5000,Math.max(100,timeoutMs)):1700;
 const controller=new AbortController();
 let timer;
 try{
  const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Timeout'));},limit);});
  const request=(async()=>{
   const response=await fetchImpl(url,{
    method:'POST',redirect:'error',cache:'no-store',signal:controller.signal,
    headers:{apikey:apiKey,'content-type':'application/json',accept:'application/json'},
    body:JSON.stringify({p_terms:terms,p_language:desired,p_limit:4})
   });
   if(!response.ok)throw Error('Knowledge retrieval unavailable');
   const payload=await readJson(response);
   const sources=cleanSources(payload,desired);
   if(sources===null)throw Error('Invalid knowledge response');
   return sources.length?result('ok',sources):result('no_match');
  })();
  return await Promise.race([request,deadline]);
 }catch{return result('unavailable');}
 finally{clearTimeout(timer);}
}
module.exports={retrieveApprovedKnowledge};
