import {plan,PAGE,IG} from './publication-plan.mjs';
export async function publishCarousel({images,caption,slot,token,confirm,platform},transport=fetch){
if(confirm!=='PUBLICAR BURDO'||!['facebook','instagram'].includes(platform))throw Error('Confirmación requerida');
plan({images,caption,slot});if(!token)throw Error('Token requerido');
const graph='https://graph.facebook.com/v27.0/';
async function call(path,params,method='POST'){const r=await transport(graph+path+(method==='GET'?'?'+new URLSearchParams(params):''),{method,headers:{Authorization:'Bearer '+token,...(method==='POST'?{'Content-Type':'application/x-www-form-urlencoded'}:{})},...(method==='POST'?{body:new URLSearchParams(params)}:{})});const j=await r.json();if(!r.ok||j.error)throw Error('Meta rechazó '+path+' ('+String(j.error?.code||r.status)+')');return j}
if(platform==='facebook'){const ids=[];for(const url of images)ids.push((await call(PAGE+'/photos',{url,published:'false'})).id);return await call(PAGE+'/feed',{message:caption,attached_media:JSON.stringify(ids.map(media_fbid=>({media_fbid})))});}
const ids=[];for(const image_url of images)ids.push((await call(IG+'/media',{image_url,is_carousel_item:'true'})).id);
const parent=await call(IG+'/media',{media_type:'CAROUSEL',children:ids.join(','),caption});
for(let i=0;i<5;i++){const s=await call(parent.id,{fields:'status_code'},'GET');if(s.status_code==='FINISHED')return await call(IG+'/media_publish',{creation_id:parent.id});if(['ERROR','EXPIRED'].includes(s.status_code))break;await new Promise(r=>setTimeout(r,2000));}throw Error('Contenedor no listo; revisar en Meta antes de reintentar');
}