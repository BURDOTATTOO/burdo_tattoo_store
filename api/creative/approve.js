const {randomUUID}=require('node:crypto');
const base='https://gljiuytpqhcmpihngnxy.supabase.co';
module.exports=async(req,res)=>{
res.setHeader('Cache-Control','no-store');
if(req.method!=='POST')return res.status(405).end();
const key=process.env.BURDO_SUPABASE_SERVICE_KEY?.trim();if(!key)return res.status(503).end();
const headers={apikey:key,...(key.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+key})};
try{
const u=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:req.headers.authorization||''}});
if(!u.ok||(await u.json()).id!=='cca7bdb7-0f83-4185-8a44-8fb54109419e')return res.status(403).end();
const {confirm,images,caption,scheduledAt}=req.body||{};
if(confirm!=='PUBLICAR BURDO'||!Array.isArray(images)||images.length!==3||typeof caption!=='string'||!caption.trim()||caption.length>2200||!Number.isFinite(Date.parse(scheduledAt))||Date.parse(scheduledAt)<Date.now()-60000||Date.parse(scheduledAt)>Date.now()+172800000)return res.status(400).json({error:'Aprobación inválida'});
const files=images.map(x=>typeof x==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x)?Buffer.from(x.split(',')[1],'base64'):Buffer.alloc(0));
if(files.some(b=>b.length<4||b.length>900000||b[0]!==255||b[1]!==216||b.at(-2)!==255||b.at(-1)!==217))return res.status(400).json({error:'JPEG inválido o demasiado grande'});
const id=randomUUID(),paths=files.map((_,i)=>id+'/'+(i+1)+'.jpg');
const db=base+'/rest/v1/burdo_approved_creatives';
const json={...headers,'Content-Type':'application/json'};
const row=await fetch(db,{method:'POST',headers:json,body:JSON.stringify({id,paths,caption,scheduled_at:scheduledAt,status:'uploading'})});if(!row.ok)throw Error();
try{for(let i=0;i<3;i++){const r=await fetch(base+'/storage/v1/object/burdo-creative-temp/'+paths[i],{method:'POST',headers:{...headers,'Content-Type':'image/jpeg'},body:files[i]});if(!r.ok)throw Error();}
const r=await fetch(db+'?id=eq.'+id,{method:'PATCH',headers:json,body:JSON.stringify({status:'approved'})});if(!r.ok)throw Error();
}catch(e){await fetch(base+'/storage/v1/object/burdo-creative-temp',{method:'DELETE',headers:json,body:JSON.stringify({prefixes:paths})});await fetch(db+'?id=eq.'+id,{method:'PATCH',headers:json,body:JSON.stringify({status:'failed'})});throw e;}
return res.json({id,stored:true,published:false,scheduledAt});
}catch{return res.status(502).json({error:'No se completó el almacenamiento'});}
};