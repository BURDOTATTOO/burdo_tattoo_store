const token=process.env.META_ACCESS_TOKEN;
const version=process.env.META_GRAPH_VERSION||'v27.0';
if(!token)throw Error('Configura META_ACCESS_TOKEN de forma privada');
if(!/^v\d+\.\d+$/.test(version))throw Error('Invalid version');
async function get(path){const r=await fetch('https://graph.facebook.com/'+version+'/'+path,{headers:{Authorization:'Bearer '+token}});const j=await r.json();if(!r.ok)throw Error('Meta error '+(j.error?.code||r.status));return j;}
const accounts=await get('me/accounts?fields=id,name,instagram_business_account&limit=100');
const page=accounts.data?.find(p=>p.name==='Burdo-Tattoo STORE');
if(!page||page.instagram_business_account?.id!=='17841402539928335')throw Error('Cuenta BURDO no verificada');
const permissions={data:[]};
let next='me/permissions?limit=100';
const seen=new Set();
while(next){
  if(seen.has(next))throw Error('Repeated permissions cursor');
  seen.add(next);
  const result=await get(next);
  permissions.data.push(...(result.data||[]));
  const cursor=result.paging?.cursors?.after;
  if(result.paging?.next&&!cursor)throw Error('Missing permissions cursor');
  next=result.paging?.next?'me/permissions?limit=100&after='+encodeURIComponent(cursor):null;
}
console.log(JSON.stringify({permissionsCount:permissions.data.length,permissionPages:seen.size}));
const granted=permissions.data.filter(p=>p.status==='granted').map(p=>p.permission);
const required=['pages_show_list','pages_manage_posts','pages_read_engagement','instagram_basic','instagram_content_publish','instagram_manage_insights'];
const postPermission=permissions.data.find(p=>p.permission==='pages_manage_posts');
const tasks=await get('me/accounts?fields=id,tasks&limit=100').then(x=>x.data.find(p=>p.id===page.id)?.tasks||[]).catch(()=>null);
console.log(JSON.stringify({facebookPostPermission:postPermission?.status||'absent',pageTasks:tasks,tokenFingerprint:(await import('node:crypto')).createHash('sha256').update(token).digest('hex').slice(0,12)},null,2));
const missing=required.filter(p=>!granted.includes(p));
console.log(JSON.stringify({page:page.name,pageId:page.id,instagramId:page.instagram_business_account.id,missing,publicationTested:false},null,2));
if(missing.length)process.exitCode=1;
