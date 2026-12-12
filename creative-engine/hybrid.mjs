import sharp from 'sharp';
import {readFile,writeFile,mkdir,readdir,rename,access} from 'node:fs/promises';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
const root=resolve(import.meta.dirname,'..'), base=resolve(root,'creative-engine');
const config={authorizedPhotos:JSON.parse(process.env.BURDO_AUTHORIZED_PHOTOS||await readFile(resolve(base,'local-config.json'),'utf8').then(x=>JSON.stringify(JSON.parse(x).authorizedPhotos))),ollamaModel:''};
const catalog=JSON.parse(await readFile(resolve(base,'portfolio.json'),'utf8'));
const photos=catalog.filter(p=>config.authorizedPhotos.includes(p));
if(photos.length<9)throw Error('Autoriza al menos 9 fotografías en local-config.json');
const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
const day=parts.year+'-'+parts.month+'-'+parts.day, season=parts.month==='12'?'navidad':parts.month==='10'?'halloween':parts.month==='02'?'amor':'original';
const dir=resolve(process.env.BURDO_PRIVATE_DIR||process.env.RUNNER_TEMP||resolve(root,'..','burdo-private'),'drafts'), out=resolve(dir,day);
await mkdir(dir,{recursive:true});
try{await access(out);console.log('Ya generado hoy');process.exit(0)}catch(e){if(e.code!=='ENOENT')throw e}
const counts={};for(const d of await readdir(dir)){if(!/^\d{4}-\d{2}-\d{2}$/.test(d))continue;try{const m=JSON.parse(await readFile(resolve(dir,d,'manifest.json'),'utf8'));for(const p of m.photos)counts[p]=(counts[p]||0)+1}catch{}}
const selected=photos.map(p=>({p,s:(counts[p]||0)+Math.random()})).sort((a,b)=>a.s-b.s).slice(0,9).map(x=>x.p);
const tmp=out+'-'+randomUUID();await mkdir(tmp);
const logo=await sharp(resolve(root,'chroma/logo-white.png')).resize(220,100,{fit:'inside'}).png().toBuffer(), lm=await sharp(logo).metadata();
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const drafts=[];
for(let i=0;i<9;i++){
 const original=await sharp(resolve(root,selected[i])).rotate().resize(980,850,{fit:'inside',withoutEnlargement:true}).png().toBuffer(), m=await sharp(original).metadata();
 let title=['REGÁLATE ARTE','TU HISTORIA EN TU PIEL','AGENDA TU CITA'][i%3], analysis=null;
 if(config.ollamaModel){try{const r=await fetch('http://127.0.0.1:11434/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:config.ollamaModel,prompt:'Describe este tatuaje sin identificar a la persona. Devuelve JSON con style y title (máximo 30 caracteres, sin ofertas). Temporada: '+season,images:[(await sharp(original).resize(512,512,{fit:'inside'}).jpeg().toBuffer()).toString('base64')],format:'json',stream:false}),signal:AbortSignal.timeout(180000)});if(!r.ok)throw Error('Ollama '+r.status);analysis=JSON.parse((await r.json()).response);if(typeof analysis.title==='string')title=analysis.title.slice(0,30)}catch(e){console.warn('Visión local no disponible:',e.message)}}
 const hue=season==='navidad'?345:season==='halloween'?15:season==='amor'?330:210;
 const dots=Array.from({length:70},()=>'<circle cx="'+Math.random()*1080+'" cy="'+Math.random()*1350+'" r="'+(1+Math.random()*5)+'" fill="white" opacity=".25"/>').join('');
 const svg=Buffer.from('<svg width="1080" height="1350"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="hsl('+hue+',45%,18%)"/><stop offset="1" stop-color="#080808"/></linearGradient></defs><rect width="1080" height="1350" fill="url(#g)"/>'+ (season==='navidad'?dots:'')+'<rect x="30" y="145" width="1020" height="880" rx="18" fill="#111" stroke="#b89b70" stroke-width="2"/><text x="540" y="1090" text-anchor="middle" fill="white" font-size="43" font-family="sans-serif" font-weight="bold">'+esc(title)+'</text><text x="540" y="1160" text-anchor="middle" fill="white" font-size="30">MEDELLÍN · CON CITA PREVIA</text><text x="540" y="1220" text-anchor="middle" fill="white" font-size="30">BURDOTATTOO.COM</text></svg>');
 const file='carousel-'+(Math.floor(i/3)+1)+'-'+(i%3+1)+'.png';
 const assets=await readdir(resolve(base,'backgrounds',season)).catch(()=>[]);
 const available=assets.filter(x=>/\.(png|jpg|jpeg|webp|svg)$/i.test(x));
 const backdrop=available.length?await sharp(resolve(base,'backgrounds',season,available[i%available.length])).resize(1080,1350,{fit:'cover'}).png().toBuffer():null;
 const layer=backdrop?await sharp(backdrop).composite([{input:Buffer.from(svg.toString().replace(/<rect width="1080" height="1350" fill="url\(#g\)"\/>/,'<rect width="1080" height="1350" fill="#000" opacity=".18"/>'))}]).png().toBuffer():svg;
 await sharp(layer).composite([{input:original,left:Math.floor((1080-m.width)/2),top:160+Math.floor((850-m.height)/2)},{input:logo,left:Math.floor((1080-lm.width)/2),top:25}]).png().toFile(resolve(tmp,file));
 drafts.push({file,photo:selected[i],analysis,status:'pending_approval'});
}
await writeFile(resolve(tmp,'manifest.json'),JSON.stringify({day,season,photos:selected,publishing:false,drafts,caption_es:'Agenda tu tatuaje personalizado en BURDO TATTOO, Medellín.',caption_en:'Book your custom tattoo at BURDO TATTOO, Medellín.'},null,2));
await rename(tmp,out);console.log(out);
