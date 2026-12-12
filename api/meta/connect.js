const crypto=require('node:crypto');
module.exports=(req,res)=>{
res.setHeader('Cache-Control','no-store');
if(req.method!=='GET')return res.status(405).end();
const {META_APP_ID:id,META_APP_SECRET:secret,META_REDIRECT_URI:redirect}=process.env;
if(!id||!secret||redirect!=='https://www.burdotattoo.com/api/meta/callback')return res.status(503).send('Configuración OAuth pendiente');
const nonce=crypto.randomBytes(32).toString('hex');
const state=nonce+'.'+crypto.createHmac('sha256',secret).update(nonce).digest('hex');
res.setHeader('Set-Cookie','__Host-burdo_oauth='+state+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=600');
const q=new URLSearchParams({client_id:id,redirect_uri:redirect,state,response_type:'code',auth_type:'rerequest',scope:'pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish,instagram_manage_insights'});
return res.redirect(302,'https://www.facebook.com/v27.0/dialog/oauth?'+q);
};