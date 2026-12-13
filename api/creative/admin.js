const base='https://gljiuytpqhcmpihngnxy.supabase.co';
const admin='cca7bdb7-0f83-4185-8a44-8fb54109419e';
module.exports=async(req,res)=>{
res.setHeader('Cache-Control','no-store');
const key=process.env.BURDO_SUPABASE_SERVICE_KEY?.trim();
if(!key)return res.status(503).json({error:'Configuración pendiente'});
const headers={apikey:key,...(key.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+key}),'Content-Type':'application/json'};
try{
if(req.method==='POST'&&req.body?.action==='login'){
const r=await fetch(base+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email:req.body.email,password:req.body.password})});
const j=await r.json();if(!r.ok||j.user?.id!==admin)return res.status(401).json({error:'Acceso denegado'});
return res.json({access_token:j.access_token});
}
const token=req.headers.authorization;if(!/^Bearer [A-Za-z0-9._-]+$/.test(token||''))return res.status(401).end();
const u=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:token}});
if(!u.ok||(await u.json()).id!==admin)return res.status(403).end();
if(req.method==='GET'&&req.query?.campaign==='today'){
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const start=new Date(day+'T00:00:00-05:00'),end=new Date(start.getTime()+86400000);
const r=await fetch(base+'/rest/v1/burdo_approved_creatives?select=id,scheduled_at,status,facebook_id,instagram_id,cleaned_at,paths&scheduled_at=gte.'+encodeURIComponent(start.toISOString())+'&scheduled_at=lt.'+encodeURIComponent(end.toISOString())+'&order=scheduled_at.asc',{headers});if(!r.ok)throw Error();const rows=await r.json();for(const j of rows){j.previews=[];if(!j.cleaned_at)for(const p of j.paths||[]){if(!new RegExp('^'+j.id+'/[1-3]\\.jpg
const r=await fetch(base+'/rest/v1/burdo_publication_queue?select=id,scheduled_at,payload,status&order=scheduled_at.desc&limit=30',{headers});
if(!r.ok)throw Error();return res.json(await r.json());
}
if(req.method==='POST'&&req.body?.action==='simulate'){
const {dailyCalendar}=await import('../../creative-engine/calendar.mjs');
let plans;try{plans=dailyCalendar(req.body.date,req.body.items)}catch{return res.status(400).json({error:'Calendario o imágenes inválidos'})}
const r=await fetch(base+'/rest/v1/burdo_publication_queue',{method:'POST',headers:{...headers,Prefer:'return=minimal'},body:JSON.stringify(plans.map(p=>({scheduled_at:p.scheduledAt,payload:p,status:'simulated'})))});
if(!r.ok)return res.status(r.status===409?409:502).json({error:'No se guardó el calendario; verifica si ya existe'});
return res.json({saved:3,published:false});
}
return res.status(405).end();
}catch{return res.status(502).json({error:'Operación no completada'});}
};).test(p))continue;const q=await fetch(base+'/storage/v1/object/sign/burdo-creative-temp/'+p,{method:'POST',headers,body:JSON.stringify({expiresIn:600})});if(q.ok){const v=await q.json();if(v.signedURL?.startsWith('/object/sign/'))j.previews.push(base+'/storage/v1'+v.signedURL);}}delete j.paths;}return res.json(rows);
}
if(req.method==='GET'){
const r=await fetch(base+'/rest/v1/burdo_publication_queue?select=id,scheduled_at,payload,status&order=scheduled_at.desc&limit=30',{headers});
if(!r.ok)throw Error();return res.json(await r.json());
}
if(req.method==='POST'&&req.body?.action==='simulate'){
const {dailyCalendar}=await import('../../creative-engine/calendar.mjs');
let plans;try{plans=dailyCalendar(req.body.date,req.body.items)}catch{return res.status(400).json({error:'Calendario o imágenes inválidos'})}
const r=await fetch(base+'/rest/v1/burdo_publication_queue',{method:'POST',headers:{...headers,Prefer:'return=minimal'},body:JSON.stringify(plans.map(p=>({scheduled_at:p.scheduledAt,payload:p,status:'simulated'})))});
if(!r.ok)return res.status(r.status===409?409:502).json({error:'No se guardó el calendario; verifica si ya existe'});
return res.json({saved:3,published:false});
}
return res.status(405).end();
}catch{return res.status(502).json({error:'Operación no completada'});}
};