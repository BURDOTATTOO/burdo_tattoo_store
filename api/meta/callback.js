const crypto=require('node:crypto');
module.exports=async(req,res)=>{
res.setHeader('Cache-Control','no-store');
res.setHeader('Referrer-Policy','no-referrer');
if(req.method!=='GET')return res.status(405).end();
const id=process.env.META_APP_ID?.trim(),secret=process.env.META_APP_SECRET?.trim(),redirect=process.env.META_REDIRECT_URI?.trim();
if(!id||!secret||redirect!=='https://www.burdotattoo.com/api/meta/callback')return res.status(503).json({error:'Configuración pendiente'});
const state=req.query.state;
const cookie=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('__Host-burdo_oauth='))?.split('=')[1];
res.setHeader('Set-Cookie','__Host-burdo_oauth=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0');
if(typeof state!=='string'||state!==cookie||! /^[a-f0-9]{64}\.[a-f0-9]{64}$/.test(state))return res.status(400).json({error:'Estado OAuth inválido'});
const [nonce,sig]=state.split('.');
if(!crypto.timingSafeEqual(Buffer.from(sig,'hex'),crypto.createHmac('sha256',process.env.META_APP_SECRET).update(nonce).digest()))return res.status(400).json({error:'Estado OAuth inválido'});
if(typeof req.query.code!=='string')return res.status(400).json({error:'Autorización no completada'});
try{
const base='https://graph.facebook.com/v27.0/';
const check=await fetch(base+'oauth/access_token?'+new URLSearchParams({client_id:id,client_secret:secret,grant_type:'client_credentials'}),{cache:'no-store'});
const checked=await check.json();
if(!check.ok||!checked.access_token)return res.status(400).json({error:'Validación independiente de aplicación rechazada',appIdMatches:id==='1139383799090521',secretFormatValid:/^[a-f0-9]{32}$/i.test(secret),secretHadWhitespace:secret!==process.env.META_APP_SECRET,code:checked.error?.code,subcode:checked.error?.error_subcode,trace:checked.error?.fbtrace_id});
const q=new URLSearchParams({client_id:id,client_secret:secret,redirect_uri:redirect,code:req.query.code});
const exchange=await fetch(base+'oauth/access_token?'+q,{cache:'no-store'});
const data=await exchange.json();
if(!exchange.ok||!data.access_token)return res.status(400).json({error:'Intercambio OAuth rechazado',code:data.error?.code,subcode:data.error?.error_subcode,type:data.error?.type,trace:data.error?.fbtrace_id,transient:data.error?.is_transient,diagnostic: data.error?.message ? String(data.error.message).replace(/https?:\/\/\S+/g,'[URL]').replace(/[A-Za-z0-9_=-]{24,}/g,'[redacted]').slice(0,300) : 'Sin detalle de Meta'});
const get=async(path,token)=>{const r=await fetch(base+path,{headers:{Authorization:'Bearer '+token},cache:'no-store'});const j=await r.json();if(!r.ok)throw new Error('Meta '+(j.error?.code||r.status));return j;};
const user=await get('me?fields=id',data.access_token);
if(user.id!=='10246475474997625')return res.status(403).json({error:'Usuario no autorizado'});
const permissions=[];let cursor;const seen=new Set();
do{const p=await get('me/permissions?limit=100'+(cursor?'&after='+encodeURIComponent(cursor):''),data.access_token);permissions.push(...(p.data||[]));cursor=p.paging?.next?p.paging?.cursors?.after:null;if(cursor&&seen.has(cursor))throw new Error('Paginación inválida');if(cursor)seen.add(cursor);}while(cursor);
const accounts=await get('me/accounts?fields=id,name,access_token,tasks,instagram_business_account&limit=100',data.access_token);
const page=accounts.data?.find(p=>p.id==='887346924745190');
const identity=page?.access_token?await get('me?fields=id,name',page.access_token):null;
const required=['pages_show_list','pages_read_engagement','pages_manage_posts','instagram_basic','instagram_content_publish','instagram_manage_insights'];
const missing=required.filter(x=>!permissions.some(p=>p.permission===x&&p.status==='granted'));
const verified=identity?.id==='887346924745190'&&page?.instagram_business_account?.id==='17841402539928335'&&missing.length===0&&page?.tasks?.includes('CREATE_CONTENT');
if(!verified)return res.status(403).json({error:'Identidad o permisos incompletos',missing,tokenStored:false});
const dbKey=process.env.BURDO_SUPABASE_SERVICE_KEY?.trim();
const vaultKey=process.env.BURDO_VAULT_KEY?.trim();
if(!dbKey||!vaultKey)return res.status(503).json({error:'Configuración privada de almacenamiento pendiente',tokenStored:false});
const {seal}=await import('../../creative-engine/token-vault.mjs');
const encrypted=seal({pageToken:page.access_token,pageId:page.id,instagramId:page.instagram_business_account.id},vaultKey);
const stored=await fetch('https://gljiuytpqhcmpihngnxy.supabase.co/rest/v1/burdo_meta_tokens?on_conflict=account_id',{method:'POST',headers:{apikey:dbKey,...(dbKey.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+dbKey}),'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({account_id:page.id,encrypted_token:{version:1,ciphertext:encrypted},updated_at:new Date().toISOString()})});
if(!stored.ok){const detail=await stored.json().catch(()=>({}));const code=typeof detail.code==='string'&&/^[A-Z0-9_]{1,20}$/.test(detail.code)?detail.code:null;return res.status(502).json({error:'Almacenamiento rechazado',databaseStatus:stored.status,databaseCode:code,tokenStored:false});}
return res.status(200).json({pageIdentityVerified:true,instagramVerified:true,missing:[],createContent:true,publicationTested:false,tokenStored:true});
}catch(e){return res.status(502).json({error:'No se completó la verificación de Meta'});}
};