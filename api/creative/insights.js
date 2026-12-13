module.exports=async(req,res)=>{
res.setHeader('Cache-Control','no-store');if(req.method!=='GET')return res.status(405).end();
const key=process.env.BURDO_SUPABASE_SERVICE_KEY?.trim(),vault=process.env.BURDO_VAULT_KEY?.trim(),base='https://gljiuytpqhcmpihngnxy.supabase.co';if(!key||!vault)return res.status(503).end();
try{const u=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:req.headers.authorization||''}});if(!u.ok||(await u.json()).id!=='cca7bdb7-0f83-4185-8a44-8fb54109419e')return res.status(403).end();
const headers={apikey:key,...(key.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+key})};
async function db(path){const r=await fetch(base+'/rest/v1/'+path,{headers});if(!r.ok)throw Error();return r.json()}
const {unseal}=await import('../../creative-engine/token-vault.mjs');const t=await db('burdo_meta_tokens?account_id=eq.887346924745190&select=encrypted_token');const token=unseal(t[0].encrypted_token.ciphertext,vault);
if(token.pageId!=='887346924745190'||token.instagramId!=='17841402539928335')throw Error();
const jobs=await db('burdo_approved_creatives?status=eq.published&select=id,scheduled_at,facebook_id,instagram_id&order=scheduled_at.desc&limit=30');
async function graph(id,params){const r=await fetch('https://graph.facebook.com/v27.0/'+id.split('/').map(encodeURIComponent).join('/')+'?'+new URLSearchParams(params),{headers:{Authorization:'Bearer '+token.pageToken}});const j=await r.json();return r.ok&&!j.error?j:null}
const rows=[];for(const job of jobs){for(const platform of ['facebook','instagram']){const id=job[platform+'_id'];if(!id)continue;const data=await graph(id,{fields:platform==='instagram'?'like_count,comments_count':'reactions.limit(0).summary(true),comments.limit(0).summary(true),shares'});const metrics=platform==='instagram'?await graph(id+'/insights',{metric:'reach,saved,shares'}):null;const values=Object.fromEntries((metrics?.data||[]).map(m=>[m.name,m.values?.[0]?.value]));rows.push({job:job.id,scheduledAt:job.scheduled_at,platform,ageHours:(Date.now()-Date.parse(job.scheduled_at))/3600000,likes:platform==='instagram'?data?.like_count:data?.reactions?.summary?.total_count,comments:platform==='instagram'?data?.comments_count:data?.comments?.summary?.total_count,shares:platform==='instagram'?values.shares:data?.shares?.count,saves:values.saved,reach:values.reach,available:!!data});}}
return res.json({rows,updatedAt:new Date().toISOString(),notice:'Métricas no disponibles se omiten; no equivalen a cero.'});
}catch{return res.status(502).json({error:'No se pudieron consultar las métricas'});}
};