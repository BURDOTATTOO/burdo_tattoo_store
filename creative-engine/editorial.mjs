// Procedural editorial art direction; source photo and logo are never recolored.
const palettes=[['#10191d','#174d50','#a8e6d8'],['#180e20','#65304f','#ffc5a8'],['#111727','#354c82','#b8d4ff'],['#191512','#725238','#f2cf92'],['#101b15','#325c42','#d5e9ae'],['#200e16','#822d45','#f6c5b4']];
export function editorial(c,im,logo,i,date,eternal){
const x=c.getContext('2d'),w=c.width,h=c.height,k=Math.floor(i/3),n=i%3;
const [base,mid,accent]=palettes[(Math.floor(Math.random()*palettes.length))];
const mode=i%3, flip=Math.random()>.5;
const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,base);g.addColorStop(.55,mid);g.addColorStop(1,base);x.fillStyle=g;x.fillRect(0,0,w,h);
x.save();x.globalAlpha=.24;x.fillStyle=accent;
if(mode===0){x.beginPath();x.moveTo(w*.55,0);x.lineTo(w,0);x.lineTo(w,h*.78);x.lineTo(w*.25,h);x.closePath();x.fill();}
else if(mode===1){for(let j=0;j<5;j++){x.strokeStyle=accent;x.lineWidth=2+j*2;x.beginPath();x.arc(flip?0:w,h*.42,260+j*85,0,Math.PI*2);x.stroke();}}
else{for(let j=0;j<7;j++){x.save();x.translate(w*.8,h*.1);x.rotate(-.55);x.fillRect(j*48,-200,12,h*1.5);x.restore();}}
x.restore();
const glow=x.createRadialGradient(w*.7,h*.35,0,w*.7,h*.35,w*.65);glow.addColorStop(0,accent+'38');glow.addColorStop(1,base+'00');x.fillStyle=glow;x.fillRect(0,0,w,h);
const top=185,bottom=1100,margin=mode===2?24:40;
const scale=Math.min((w-2*margin)/im.width,(bottom-top)/im.height),iw=im.width*scale,ih=im.height*scale,px=mode===2?(flip?margin:w-margin-iw):(w-iw)/2,py=top+(bottom-top-ih)/2;
x.save();x.shadowColor='#0009';x.shadowBlur=30;x.drawImage(im,px,py,iw,ih);x.restore();
const logoMax=mode===1?190:240,ls=Math.min(logoMax/logo.width,95/logo.height),lw=logo.width*ls,lh=logo.height*ls;
const lx=mode===0?48:mode===1?(w-lw)/2:w-48-lw;
x.drawImage(logo,lx,36,lw,lh);
if(eternal){const es=Math.min(190/eternal.width,78/eternal.height),ew=eternal.width*es,eh=eternal.height*es;const ex=mode===2?48:w-48-ew,ey=36+(95-eh)/2;x.drawImage(eternal,ex,ey,ew,eh);}
const titles=[['ARTE EN TU PIEL','TU HISTORIA','DISEÑO ORIGINAL'],['HECHO PARA TI','IDENTIDAD PROPIA','ARTE QUE PERMANECE'],['TU PRÓXIMO TATUAJE','HAZLO INOLVIDABLE','AGENDA TU CITA']];
const christmas=date.slice(5,7)==='12';
const title=christmas&&i===0?'REGÁLATE ARTE':titles[k][n];
x.textAlign=mode===0?'left':'center';const tx=mode===0?48:w/2;
x.fillStyle=accent;x.font='600 23px sans-serif';x.fillText(christmas?'DICIEMBRE / MEDELLÍN':'MEDELLÍN / COLOMBIA',tx,mode===1?165:170,w-96);
const footer=x.createLinearGradient(0,1100,0,h);footer.addColorStop(0,base+'00');footer.addColorStop(.3,base);footer.addColorStop(1,base);x.fillStyle=footer;x.fillRect(0,1100,w,250);x.fillStyle=accent;x.fillRect(48,1120,90,5);
x.fillStyle='#fff';x.font=mode===1?'bold 57px Georgia':'bold 55px sans-serif';x.fillText(title,tx,1190,w-96);
x.fillStyle=accent;x.font='25px sans-serif';x.fillText('TATUAJES PERSONALIZADOS · CON CITA PREVIA',tx,1240,w-96);
x.fillStyle='#fff';x.font='600 28px sans-serif';x.fillText('BURDOTATTOO.COM',tx,1295,w-96);
}
