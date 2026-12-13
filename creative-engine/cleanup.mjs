export const BUCKET='burdo-creative-temp';
export async function cleanupPublished({id,paths,facebookId,instagramId,approved}, {verify,remove,record}){
if(!approved||!facebookId||!instagramId)return {deleted:false,reason:'pending'};
if(!/^[0-9a-f-]{36}$/i.test(id)||!Array.isArray(paths)||paths.length!==3||new Set(paths).size!==3||paths.some(p=>!new RegExp('^'+id+'/[1-3]\\.jpg$').test(p)))throw Error('Invalid temporary paths');
if(!await verify('facebook',facebookId)||!await verify('instagram',instagramId))return {deleted:false,reason:'unverified'};
await remove(BUCKET,paths);
await record(id,{cleanedAt:new Date().toISOString(),facebookId,instagramId});
return {deleted:true};
}