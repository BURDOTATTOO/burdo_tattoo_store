const token=process.env.META_ACCESS_TOKEN;
const version=process.env.META_GRAPH_VERSION||'v27.0';
if(!token)throw Error('Configura META_ACCESS_TOKEN de forma privada');
if(!/^v\d+\.\d+$/.test(version))throw Error('Invalid version');
async function get(path){const r=await fetch('https://graph.facebook.com/'+version+'/'+path,{headers:{Authorization:'Bearer '+token}});const j=await r.json();if(!r.ok)throw Error('Meta error '+(j.error?.code||r.status));return j;}
const accounts=await get('me/accounts?fields=id,name,instagram_business_account&limit=100');
const page=accounts.data?.find(p=>p.name==='Burdo-Tattoo STORE');
if(!page||page.instagram_business_account?.id!=='17841402539928335')throw Error('Cuenta BURDO no verificada');
const permissions=await get('me/permissions');
const granted=permissions.data.filter(p=>p.status==='granted').map(p=>p.permission);
const required=['pages_show_list','pages_manage_posts','pages_read_engagement','instagram_basic','instagram_content_publish','instagram_manage_insights'];
const missing=required.filter(p=>!granted.includes(p));
console.log(JSON.stringify({page:page.name,pageId:page.id,instagramId:page.instagram_business_account.id,missing,publicationTested:false},null,2));
if(missing.length)process.exitCode=1;
