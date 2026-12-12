const token=process.env.META_ACCESS_TOKEN;
const version=process.env.META_GRAPH_VERSION||'v27.0';
if(!token)throw Error('Configura META_ACCESS_TOKEN de forma privada');
if(!/^v\d+\.\d+$/.test(version))throw Error('Invalid version');
async function get(path, credential=token){const r=await fetch('https://graph.facebook.com/'+version+'/'+path,{headers:{Authorization:'Bearer '+credential}});const j=await r.json();if(!r.ok)throw Error('Meta error '+(j.error?.code||r.status));return j;}
const accounts=await get('me/accounts?fields=id,name,instagram_business_account,access_token,tasks&limit=100');
const page=accounts.data?.find(p=>p.id==='887346924745190'&&p.name==='Burdo-Tattoo STORE');
if(!page||page.instagram_business_account?.id!=='17841402539928335')throw Error('Cuenta BURDO no verificada');
if(!page.access_token)throw Error('Meta no devolvio token de pagina');
const identity=await get('me?fields=id,name',page.access_token);
if(identity.id!==page.id||identity.name!==page.name)throw Error('Identidad del token de pagina incorrecta');
console.log(JSON.stringify({pageTokenObtained:true,pageTokenIdentityVerified:true,pageTokenPageId:identity.id,pageTokenPageName:identity.name},null,2));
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
const tasks=page.tasks||[];
console.log(JSON.stringify({facebookPostPermission:postPermission?.status||'absent',pageTasks:tasks,tokenFingerprint:(await import('node:crypto')).createHash('sha256').update(token).digest('hex').slice(0,12)},null,2));
const missing=required.filter(p=>!granted.includes(p));
console.log(JSON.stringify({page:page.name,pageId:page.id,instagramId:page.instagram_business_account.id,missing,publicationTested:false},null,2));
const pageRead=await get(page.id+'?fields=id,name',page.access_token).then(x=>x.id===page.id).catch(()=>false);
console.log(JSON.stringify({pageTokenReadVerified:pageRead,facebookScopeGranted:granted.includes('pages_manage_posts'),pageCreateContentTask:tasks.includes('CREATE_CONTENT'),publicationTested:false},null,2));
if(missing.length||!pageRead||!tasks.includes('CREATE_CONTENT'))process.exitCode=1;
