module.exports=async(req,res)=>{
res.setHeader('Cache-Control','no-store');
if(req.method!=='POST')return res.status(405).end();
const key=process.env.BURDO_SUPABASE_SERVICE_KEY?.trim();if(!key)return res.status(503).end();
try{const u=await fetch('https://gljiuytpqhcmpihngnxy.supabase.co/auth/v1/user',{headers:{apikey:key,Authorization:req.headers.authorization||''}});if(!u.ok||(await u.json()).id!=='cca7bdb7-0f83-4185-8a44-8fb54109419e')return res.status(403).end();
if(req.body?.confirm!=='PUBLICAR BURDO')return res.status(400).end();
const {runApproved}=await import('../../creative-engine/approved-worker.mjs');return res.json(await runApproved());
}catch{return res.status(502).json({error:'No se completó la ejecución; revisar registros antes de reintentar'});}
};