'use strict';
const {createHmac}=require('node:crypto'),{isIP}=require('node:net');
const DATA_ORIGIN='https://mdkzcidhpyhgjdlyulwe.supabase.co';
const BUDGET_PATH='/rest/v1/rpc/study_take_budget';
const hex=/^[a-f0-9]{64}$/;
const pub=/^sb_publishable_[A-Za-z0-9_-]{16,180}$/;
function publicStudyReady(env=process.env){
 return env.STUDY_PROVIDER==='cloudflare-worker'&&env.STUDY_ACCESS_MODE==='public-limited'&&env.STUDY_KNOWLEDGE_URL===DATA_ORIGIN&&
 hex.test(env.STUDY_BUDGET_KEY||'')&&hex.test(env.STUDY_BUDGET_HASH_KEY||'')&&pub.test(env.STUDY_KNOWLEDGE_PUBLISHABLE_KEY||'');
}
function dailyClientHash(ip,key,now=new Date()){
 if(typeof ip!=='string'||ip.length>48||isIP(ip)===0||!hex.test(key))return null;
 const canonical=isIP(ip)===6?new URL('http://['+ip+']/').hostname:ip;
 return createHmac('sha256',key).update(now.toISOString().slice(0,10)+'\n'+canonical).digest('hex');
}
async function claimPublicBudget(req,{env=process.env,fetcher=fetch,now=new Date()}={}){
 if(!publicStudyReady(env))return {status:'unavailable'};
 const hashed=dailyClientHash(req.headers['x-vercel-forwarded-for'],env.STUDY_BUDGET_HASH_KEY,now);
 if(!hashed)return {status:'denied'};
 try {
  const res=await fetcher(DATA_ORIGIN+BUDGET_PATH,{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(3600),
   headers:{apikey:env.STUDY_KNOWLEDGE_PUBLISHABLE_KEY,'content-type':'application/json',accept:'application/json','x-study-budget-key':env.STUDY_BUDGET_KEY},
   body:JSON.stringify({p_client_hash:hashed})
  });
  if(!res.ok||!/^application\/json(?:\s*;|$)/i.test(res.headers.get('content-type')||''))return {status:'unavailable'};
  // The RPC response is fixed-size under our control; still cap bytes before parsing.
  const body=res.body?.getReader();if(!body)return {status:'unavailable'};
  let bytes=0,parts=[];
  try{
   for(;;){const {done,value}=await body.read();if(done)break;bytes+=value.length;if(bytes>4096)return {status:'unavailable'};parts.push(Buffer.from(value));}
  }finally{await body.cancel().catch(()=>{});}
  const answer=JSON.parse(Buffer.concat(parts).toString('utf8'));
  if(answer?.allowed===true)return {status:'allowed'};
  if(answer?.allowed===false&&answer.reason==='limited'&&Number.isSafeInteger(answer.retry_after_seconds))
   return {status:'limited',retry:Math.max(1,Math.min(86400,answer.retry_after_seconds))};
  return {status:'unavailable'};
 }catch{return {status:'unavailable'};}
}
module.exports={publicStudyReady,dailyClientHash,claimPublicBudget};