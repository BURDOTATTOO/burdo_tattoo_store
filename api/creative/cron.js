const {timingSafeEqual}=require('node:crypto');
module.exports=async(req,res)=>{
res.setHeader('Cache-Control','no-store');
if(req.method!=='POST')return res.status(405).end();
const key=process.env.BURDO_SUPABASE_SERVICE_KEY?.trim();if(!key)return res.status(503).end();
try{const supplied=req.headers['x-burdo-cron'];if(typeof supplied!=='string'||! /^[a-f0-9]{64}$/.test(supplied))return res.status(403).end();
const r=await fetch('https://gljiuytpqhcmpihngnxy.supabase.co/rest/v1/rpc/burdo_cron_secret',{method:'POST',headers:{apikey:key,...(key.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+key}),'Content-Type':'application/json'},body:'{}'});if(!r.ok)return res.status(503).end();
const expected=await r.json();if(typeof expected!=='string'||expected.length!==64||!timingSafeEqual(Buffer.from(expected),Buffer.from(supplied)))return res.status(403).end();
if(req.body?.probe===true)return res.json({authenticated:true,published:false});
const {runApproved}=await import('../../creative-engine/approved-worker.mjs');return res.json(await runApproved());
}catch{return res.status(502).json({error:'Scheduled execution failed'});}
};