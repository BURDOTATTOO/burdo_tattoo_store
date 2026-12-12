import OpenAI from 'openai';
import sharp from 'sharp';
import {readFile,mkdir,writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
const root=process.cwd();
const candidates=JSON.parse(await readFile(resolve(root,'creative-engine/portfolio.json'),'utf8'));
const authorized=JSON.parse(process.env.BURDO_AUTHORIZED_PHOTOS||'[]');
const photos=candidates.filter(p=>authorized.includes(p));
if(photos.length<9)throw Error('Authorize at least nine portfolio photos before generating.');
if(!process.env.OPENAI_API_KEY)throw Error('OPENAI_API_KEY required');
const ai=new OpenAI();
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const season=day.slice(5,7)==='12'?'Navidad':day.slice(5,7)==='10'?'Halloween':day.slice(5,7)==='02'?'San Valentín':'identidad oscura editorial';
const out=resolve(root,'creative-engine/drafts',day);
const tmp=out+'-'+randomUUID();
await mkdir(tmp,{recursive:true});
const history=JSON.parse(process.env.BURDO_RECENT_PHOTOS||'[]');
const selected=photos.map(p=>({p,score:history.filter(x=>x===p).length+Math.random()})).sort((a,b)=>a.score-b.score).slice(0,9).map(x=>x.p);
const logo=await sharp(resolve(root,'chroma/logo-white.png')).resize(210,100,{fit:'inside'}).png().toBuffer();
const drafts=[];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
for(let i=0;i<3;i++){
 const group=selected.slice(i*3,i*3+3);
 const originals=await Promise.all(group.map(p=>sharp(resolve(root,p)).rotate().resize(980,820,{fit:'inside',withoutEnlargement:true}).png().toBuffer()));
 const inputs=await Promise.all(originals.map(async b=>({type:'input_image',image_url:'data:image/jpeg;base64,'+(await sharp(b).jpeg({quality:75}).toBuffer()).toString('base64')})));
 const response=await ai.responses.create({model:process.env.BURDO_TEXT_MODEL||'gpt-4.1-mini',input:[{role:'user',content:[{type:'input_text',text:'Analyze these three original tattoo photographs for BURDO TATTOO Medellín. Season: '+season+'. Return JSON only with titles (3 short Spanish titles, max 32 characters each), backgrounds (3 distinct English prompts for decorative backgrounds only, no people, tattoos, lettering or logos), caption_es, caption_en, rationale. Do not invent offers, artists or claims. Approved promotions: '+(process.env.BURDO_PROMOTION||'none')},...inputs]}],text:{format:{type:'json_object'}}});
 const plan=JSON.parse(response.output_text);
 if(!Array.isArray(plan.titles)||plan.titles.length!==3||!Array.isArray(plan.backgrounds)||plan.backgrounds.length!==3)throw Error('Invalid creative plan');
 const files=[];
 for(let j=0;j<3;j++){
  const result=await ai.images.generate({model:process.env.BURDO_IMAGE_MODEL||'gpt-image-1',size:'1024x1536',quality:'medium',prompt:'Premium dark editorial advertising background only. '+season+'. '+String(plan.backgrounds[j]).slice(0,1200)+'. No text, no logos, no people, no tattoos. Keep center calm for an original photo overlay.'});
  const bg=await sharp(Buffer.from(result.data[0].b64_json,'base64')).resize(1080,1350,{fit:'cover'}).png().toBuffer();
  const m=await sharp(originals[j]).metadata(),lm=await sharp(logo).metadata();
  const overlay=Buffer.from('<svg width="1080" height="1350"><rect y="1010" width="1080" height="340" fill="#090909" opacity=".88"/><text x="540" y="1090" fill="white" text-anchor="middle" font-family="sans-serif" font-size="42" font-weight="bold">'+esc(String(plan.titles[j]).slice(0,32))+'</text><text x="540" y="1160" fill="white" text-anchor="middle" font-size="29">MEDELLÍN · CON CITA PREVIA</text><text x="540" y="1220" fill="white" text-anchor="middle" font-size="29">BURDOTATTOO.COM</text></svg>');
  const file='carousel-'+(i+1)+'-'+(j+1)+'.png';
  await sharp(bg).composite([{input:overlay},{input:originals[j],left:Math.floor((1080-m.width)/2),top:160+Math.floor((820-m.height)/2)},{input:logo,left:Math.floor((1080-lm.width)/2),top:25}]).png().toFile(resolve(tmp,file));
  files.push(file);
 }
 drafts.push({status:'pending_approval',photos:group,files,plan});
}
await writeFile(resolve(tmp,'manifest.json'),JSON.stringify({day,season,publishing:false,drafts},null,2));
await rename(tmp,out);
console.log('Drafts created:',out);
