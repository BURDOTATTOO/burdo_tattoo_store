import {unseal} from './token-vault.mjs';
import {cleanupPublished} from './cleanup.mjs';
const base='https://gljiuytpqhcmpihngnxy.supabase.co',bucket='burdo-creative-temp',page='887346924745190',ig='17841402539928335';
export async function runApproved(){
const key=process.env.BURDO_SUPABASE_SERVICE_KEY?.trim(),vault=process.env.BURDO_VAULT_KEY?.trim();if(!key||!vault)throw Error('Missing server configuration');
const headers={apikey:key,...(key.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+key}),'Content-Type':'application/json'};
async function db(path,method='GET',body){const r=await fetch(base+path,{method,headers:{...headers,Prefer:'return=representation'},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok)throw Error('Storage or database request failed');return r.status===204?null:await r.json();}
const table='/rest/v1/burdo_approved_creatives';
const rows=await db(table+'?status=eq.approved&scheduled_at=lte.'+encodeURIComponent(new Date().toISOString())+'&order=scheduled_at.asc&limit=1');
if(!rows.length)return {processed:0};
const row=rows[0],filter='?id=eq.'+row.id;
const tokens=await db('/rest/v1/burdo_meta_tokens?account_id=eq.'+page+'&select=encrypted_token');
const token=unseal(tokens[0].encrypted_token.ciphertext,vault);if(token.pageId!==page||token.instagramId!==ig)throw Error('Account mismatch');
const claimed=await db(table+filter+'&status=eq.approved','PATCH',{status:'publishing'});if(!claimed.length)return {processed:0};
async function graph(path,params,method='POST'){const r=await fetch('https://graph.facebook.com/v27.0/'+path+(method==='GET'?'?'+new URLSearchParams(params):''),{method,headers:{Authorization:'Bearer '+token.pageToken,'Content-Type':'application/x-www-form-urlencoded'},...(method==='POST'?{body:new URLSearchParams(params)}:{})});const j=await r.json();if(!r.ok||j.error)throw Error('Meta '+path.split('/').pop()+' code '+String(j.error?.code??r.status)+' subcode '+String(j.error?.error_subcode??''));return j;}
try{
if(row.paths.length!==3||row.paths.some((p,i)=>p!==row.id+'/'+(i+1)+'.jpg'))throw Error('Invalid paths');
const urls=[];for(const p of row.paths){const s=await db('/storage/v1/object/sign/'+bucket+'/'+p,'POST',{expiresIn:3600});const u=new URL('/storage/v1'+s.signedURL,base);if(u.origin!==base)throw Error('Invalid signed URL');urls.push(u.href);}
let fb=row.facebook_id;if(!fb){const photos=[];for(const url of urls)photos.push((await graph(page+'/photos',{url,published:'false'})).id);
fb=(await graph(page+'/feed',{message:row.caption,attached_media:JSON.stringify(photos.map(media_fbid=>({media_fbid})))})).id;
if(!fb)throw Error('Missing Facebook ID');await db(table+filter,'PATCH',{facebook_id:fb});}
const children=[];for(const image_url of urls)children.push((await graph(ig+'/media',{image_url,is_carousel_item:'true'})).id);
const parent=(await graph(ig+'/media',{media_type:'CAROUSEL',children:children.join(','),caption:row.caption})).id;
let ready=false;for(let i=0;i<8;i++){const s=await graph(parent,{fields:'status_code'},'GET');if(s.status_code==='FINISHED'){ready=true;break;}if(['ERROR','EXPIRED'].includes(s.status_code))break;await new Promise(r=>setTimeout(r,2000));}if(!ready)throw Error('Instagram container not ready');
const instagram=(await graph(ig+'/media_publish',{creation_id:parent})).id;if(!instagram)throw Error('Missing Instagram ID');await db(table+filter,'PATCH',{instagram_id:instagram,status:'published'});
await cleanupPublished({id:row.id,paths:row.paths,facebookId:fb,instagramId:instagram,approved:true},{verify:async(platform,id)=>(await graph(id,{fields:'id'},'GET')).id===id,remove:async(b,paths)=>db('/storage/v1/object/'+b,'DELETE',{prefixes:paths}),record:async(id)=>db(table+'?id=eq.'+id,'PATCH',{cleaned_at:new Date().toISOString()})});
return {processed:1,facebookId:fb,instagramId:instagram};
}catch(e){console.error('BURDO publication',row.id,e.message);await db(table+filter+'&status=eq.publishing','PATCH',{status:'failed'});return {processed:0,reviewRequired:true};}
}