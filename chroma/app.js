'use strict';
(function(){
  const $ = id => document.getElementById(id);
  const raw = Array.isArray(window.PIGMENTS) ? window.PIGMENTS : [];
  if(raw.length !== 312){ $('results').textContent = 'No se pudo validar el catálogo de 312 pigmentos.'; return; }
  const D = raw.map((p,i) => Object.assign({},p,{
    i, f:p.cws.slice(0,-2), v:Number(p.cws.at(-2)), c:Number(p.cws.at(-1)),
    a:(Math.atan2(1690-p.xy[1],p.xy[0]-940)*180/Math.PI+360)%360
  }));
  const escape = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const hex = rgb => '#'+rgb.map(x=>Math.max(0,Math.min(255,Math.round(x*255))).toString(16).padStart(2,'0')).join('');
  const circleDistance=(a,b)=>Math.abs(((a-b+540)%360)-180);
  const modes = {
    tri:[[0,120,240],'Tríada: tres familias separadas aproximadamente 120°.'],
    comp:[[0,180],'Complementaria: familias opuestas en la rueda.'],
    ana:[[0,-30,30],'Análoga: colores vecinos de transición suave.'],
    split:[[0,150,210],'Complementaria dividida: dos vecinos del opuesto.'],
    rect:[[0,60,180,240],'Tétrada rectangular: dos parejas de opuestos.'],
    square:[[0,90,180,270],'Tétrada cuadrada: cuatro direcciones a 90°.'],
    mono:[[0],'Monocromática: distintos valores de una misma familia.'],
    double:[[0,30,60,90],'Doble análoga: cuatro matices cercanos.']
  };
  const stylePresets=[
    {title:'Neotradicional',description:'Contrastes cálidos y contornos contundentes.',names:['Ruby Red','Golden Yellow','Military Green','Pitch Black'],mode:'rect'},
    {title:'Full Color',description:'Saturación elevada y energía cromática.',names:['Bright Orange','Electric Raspberry','Bermuda Blue','Bright Yellow'],mode:'square'},
    {title:'Realismo cromático',description:'Transiciones naturales con sombras controladas.',names:['Dark Red','Light Chestnut','Plague Brown','Warm Medium Gray'],mode:'ana'},
    {title:'Anime & New School',description:'Altos contrastes, luces y gamas vibrantes.',names:['Fuchsia','Sky Blue','Lightning Yellow','Dark Purple'],mode:'tri'},
    {title:'Botánico',description:'Verdes, tierras y acentos orgánicos.',names:['Jade','Military Green','Mint Green','Golden Yellow'],mode:'ana'},
    {title:'Black & Grey',description:'Escala de valores y grises sin matiz añadido.',names:['Triple Black','Cool Dark Gray','Cool Medium Gray','Cool Light Gray'],mode:'mono'},
    {title:'Fine Line Color',description:'Paleta delicada de intensidades controladas.',names:['Dusty Rose','Baby Blue','Spearmint','Light Purple'],mode:'ana'},
    {title:'Old School',description:'Primarios intensos, tierras y negro.',names:['Ruby Red','Golden Yellow','Blue Ribbon','Lining Black'],mode:'tri'}
  ];
  let active=D.find(p=>p.name==='Dark Red') || D[0], matches=D.slice(), palette=[], highlight=new Set();
  let variant=0,panX=0,panY=0,rotation=0,tilt=.48,zoom=1,hit=[],pointerMoved=false,pointers=new Map(),presetPalette=null, saved=[];
  const canvas=$('wheel'), ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx){ $('results').textContent='Este navegador no admite Canvas 2D.';return; }
  try { saved=JSON.parse(localStorage.getItem('burdo-chroma-palettes-v2')||'[]'); if(!Array.isArray(saved))saved=[]; }catch{saved=[];}
  const tone=p=> $('under').checked && p.undertone ? p.undertone : p.rgb;
  const colorTemperature=p=>{
    if(!p.undertone)return 'missing';
    const [r,g,b]=p.undertone,delta=Math.max(r,g,b)-Math.min(r,g,b);
    if(delta<.08)return 'neutral';
    let hue=0, max=Math.max(r,g,b);
    if(max===r)hue=((g-b)/delta)%6;
    else if(max===g)hue=(b-r)/delta+2;
    else hue=(r-g)/delta+4;
    hue=(hue*60+360)%360;
    return hue>=75&&hue<=260?'cool':'warm';
  };
  const families=[...new Set(D.map(p=>p.f))].sort();
  families.forEach(f=>$('family').add(new Option(f,f)));
  for(let i=0;i<=9;i++){ $('value').add(new Option(String(i),String(i))); $('chroma').add(new Option(String(i),String(i))); }
  $('count').textContent=String(D.length);
  function score(p,target){return circleDistance(p.a,target)+Math.abs(p.v-active.v)*2.4+Math.abs(p.c-active.c)*2.4;}
  function harmonies(){
    if(presetPalette){
      palette=presetPalette.slice();highlight=new Set(artistMode?palette.map(p=>p.i):D.filter(p=>palette.some(q=>q.f===p.f)).map(p=>p.i));
      $('explain').textContent='Paleta curada para estilo de tatuaje. Selecciona un pigmento o una armonía para generar nuevas combinaciones.';
      return;
    }
    const mode=$('mode').value, [offsets,explanation]=modes[mode];
    highlight=new Set([active.i]);
    if(active.f==='K'||mode==='mono'){
      const near=D.filter(p=>p.f===active.f&&p.i!==active.i);
      palette=[active];
      for(const val of [2,5,8]){
        const options=near.slice().sort((a,b)=>Math.abs(a.v-val)-Math.abs(b.v-val)||Math.abs(a.c-active.c)-Math.abs(b.c-active.c)).filter(p=>!palette.includes(p)); const candidate=options[variant%Math.min(6,options.length)];
        if(candidate)palette.push(candidate);
      }
      D.filter(p=>p.f===active.f).forEach(p=>highlight.add(p.i));
    } else {
      palette=[active];
      const pool=D.filter(p=>p.f!=='K');
      for(const offset of offsets){
        const target=(active.a+offset+360)%360;
        if(offset!==0){
          const options=pool.slice().sort((a,b)=>score(a,target)-score(b,target)).filter(p=>!palette.includes(p)); const nearest=options[variant%Math.min(8,options.length)];
          if(nearest)palette.push(nearest);
        }
        pool.forEach(p=>{if(circleDistance(p.a,target)<=12)highlight.add(p.i);});
      }
    }
    palette=[...new Set(palette)];
    highlight=new Set(D.filter(p=>palette.some(q=>q.f===p.f)).map(p=>p.i));
    $('explain').textContent=(active.f==='K'?'Familia acromática: escala de valor sin matiz.':explanation)+' Sugerencia basada en las posiciones radiales del CWS; no es una receta de mezcla.';
  }
  function swatch(p,cls){
    return '<button type="button" class="'+cls+(p.i===active.i?' active':'')+'" data-id="'+p.i+'" aria-label="'+escape(p.name)+'; CWS '+escape(p.cws)+'; SKU '+escape(p.sku)+'"><i style="background:'+hex(tone(p))+'"></i><span><strong>'+escape(p.name)+'</strong><small>'+escape(p.cws)+' · '+escape(p.sku)+'</small></span></button>';
  }
  function render(){
    const q=$('search').value.trim().toLocaleLowerCase();
    const family=$('family').value, v=$('value').value, c=$('chroma').value, under=$('undertone').value;
    matches=D.filter(p=>(p.name+' '+p.cws+' '+p.wheel_code+' '+p.sku).toLocaleLowerCase().includes(q)
      &&(!family||p.f===family)&&(!v||p.v===Number(v))&&(!c||p.c===Number(c))
      &&(!under||(under==='available'?!!p.undertone:under==='missing'?!p.undertone:colorTemperature(p)===under)));
    $('results').textContent=matches.length+' resultados de '+D.length+' pigmentos';
    $('catalog').innerHTML=matches.length?matches.slice().sort((a,b)=>a.name.localeCompare(b.name,'es')).map(p=>swatch(p,'swatch')).join(''):'<div class="empty">No hay coincidencias. Prueba otro nombre, referencia o filtro.</div>';
    harmonies();
    $('detail').innerHTML='<div class="detailhead"><div class="sample" style="background:'+hex(tone(active))+'"></div><div><h3>'+escape(active.name)+'</h3><p>'+escape(active.cws)+' · '+escape(active.sku)+'</p><p>'+hex(tone(active)).toUpperCase()+'</p></div></div><div class="metadata"><span>Familia '+escape(active.f)+'</span><span>Valor '+active.v+'/9</span><span>Chroma '+active.c+'/9</span></div><p>Subtono: '+(active.undertone?hex(active.undertone).toUpperCase():'sin registro')+(active.wheel_code!==active.cws?' · Código de rueda: '+escape(active.wheel_code):'')+'</p>';
    $('palette').innerHTML=palette.map(p=>swatch(p,'palette-item')).join('');
    $('picker').value=hex(active.rgb); $('variant').value=String(variant); $('wheelInfo').textContent=active.name+' · '+active.cws+' · '+active.sku;
    draw();
  }
  function choose(p){ if(!p)return; artistMode=false; active=p;variant=0;presetPalette=null;render(); }
  const eternalCenterLogo=new Image();
  eternalCenterLogo.onload=()=>draw();
  eternalCenterLogo.src='/images/Eternal_Ink_Logo_Gold-Foil_Large_e8b059db-cbb1-47ff-85d1-34db374be8a2_2000x.webp';
  function draw(){
    $('axisX').value=String(((tilt*180/Math.PI+180)%360+360)%360-180); $('axisZ').value=String(((rotation*180/Math.PI+180)%360+360)%360-180); const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const dpr=Math.min(window.devicePixelRatio||1,2),pixelWidth=Math.round(w*dpr),pixelHeight=Math.round(h*dpr);
    if(canvas.width!==pixelWidth||canvas.height!==pixelHeight){canvas.width=pixelWidth;canvas.height=pixelHeight;}
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle='#080a0c';ctx.fillRect(0,0,w,h);
    const scale=Math.min(w,h)/1950*zoom,co=Math.cos(rotation),si=Math.sin(rotation),ct=Math.cos(tilt),st=Math.sin(tilt);
    function project(x,y,z=0){x-=940;y-=1690;return [w/2+panX+(x*co-y*si)*scale,h/2+panY+((x*si+y*co)*ct-z*st)*scale];}
    function poly(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.4;ctx.stroke();}}
    const visible=new Set(matches.map(p=>p.i)),filtering=matches.length!==D.length;
    const lit=p=>p===active||(filtering?visible.has(p.i):highlight.has(p.i));
    hit=[];
    const depth=(x,y,z=0)=>((x-940)*si+(y-1690)*co)*st+z*ct; const ordered=D.slice().sort((a,b)=>depth(a.xy[0],a.xy[1],(13+a.v*3)/2)-depth(b.xy[0],b.xy[1],(13+b.v*3)/2));
    for(const p of ordered){
      const selected=lit(p);
      if($('display').value==='only'&&!selected)continue;
      ctx.globalAlpha=$('display').value==='all'||selected?1:.09;
      const z=13+p.v*3,base=p.points.map(q=>project(q[0],q[1])),top=p.points.map(q=>project(q[0],q[1],z)),rgb=tone(p);
      const faces=p.points.map((q,i)=>{const j=(i+1)%top.length,r=p.points[j];return {pts:[base[i],base[j],top[j],top[i]],d:depth((q[0]+r[0])/2,(q[1]+r[1])/2,z/2)};}); faces.sort((a,b)=>a.d-b.d); for(const face of faces){poly(face.pts,hex(rgb.map(x=>x*.53)));hit.push({p,top:face.pts});} const surface=ct>=0?top:base;
      ctx.save(); if(selected&&$('display').value!=='all'){ctx.shadowColor=hex(rgb);ctx.shadowBlur=12;} poly(surface,hex(rgb),p===active?'#d8ff71':selected?'#ffffff8c':null);ctx.restore();
      hit.push({p,top:surface});
      if($('labels').checked && zoom>.66){
        const pt=project(p.xy[0],p.xy[1],ct>=0?z:0),x=pt[0],y=pt[1],fs=Math.max(2.8,scale*8);
        ctx.save();ctx.translate(x,y);ctx.rotate(0);
        ctx.fillStyle=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114>.52?'#111':'#fff';
        ctx.font=fs+'px system-ui,sans-serif';ctx.textAlign='center';
        const words=p.name.split(' '),lines=[];let line='';
        for(const word of words){if((line+' '+word).trim().length>12&&line){lines.push(line);line=word;}else line=(line+' '+word).trim();}
        if(line)lines.push(line);
        lines.push(p.cws+' / '+p.sku);
        ctx.beginPath();surface.forEach((q,i)=>i?ctx.lineTo(q[0]-x,q[1]-y):ctx.moveTo(q[0]-x,q[1]-y));ctx.closePath();ctx.clip(); if(fs<5){lines.length=0;lines.push(p.cws);} lines.slice(0,4).forEach((s,i)=>ctx.fillText(s,0,(i-Math.min(lines.length,4)/2+.5)*fs,42*scale));ctx.restore();
      }
    }
    ctx.globalAlpha=1;
    const centers=palette.map(p=>project(p.xy[0],p.xy[1],13+p.v*3)); if(centers.length>1&&!artistMode){ctx.beginPath();centers.forEach((q,i)=>i?ctx.lineTo(...q):ctx.moveTo(...q));if(centers.length>2)ctx.closePath();ctx.strokeStyle='#ffffffb0';ctx.lineWidth=1.5;ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);} const center=project(940,1690);
    if(eternalCenterLogo.complete&&eternalCenterLogo.naturalWidth){
      const ratio=eternalCenterLogo.naturalWidth/eternalCenterLogo.naturalHeight;
      const width=Math.min(250*scale,150*scale*ratio),height=width/ratio;
      ctx.drawImage(eternalCenterLogo,center[0]-width/2,center[1]-height/2,width,height);
    }else{
      ctx.fillStyle='#d5b66d';ctx.font='700 '+Math.max(10,scale*26)+'px system-ui,sans-serif';
      ctx.textAlign='center';ctx.fillText('ETERNAL INK',center[0],center[1]);
    }
  }
  ['search','family','value','chroma','undertone'].forEach(id=>$(id).addEventListener('input',render));
  $('mode').addEventListener('input',()=>{artistMode=false;variant=0;presetPalette=null;render();}); $('variant').addEventListener('input',()=>{artistMode=false;variant=Number($('variant').value);presetPalette=null;render();}); $('axisX').addEventListener('input',()=>{tilt=Number($('axisX').value)*Math.PI/180;draw();}); $('axisZ').addEventListener('input',()=>{rotation=Number($('axisZ').value)*Math.PI/180;draw();}); $('zoomIn').addEventListener('click',()=>{zoom=Math.min(6,zoom*1.25);draw();}); $('zoomOut').addEventListener('click',()=>{zoom=Math.max(.55,zoom/1.25);draw();});
  $('under').addEventListener('input',render);
  ['labels','display'].forEach(id=>$(id).addEventListener('input',draw));
  $('clear').addEventListener('click',()=>{['search','family','value','chroma','undertone'].forEach(id=>$(id).value='');render();});
  ['catalog','palette'].forEach(id=>$(id).addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)choose(D[Number(b.dataset.id)]);}));
  $('picker').addEventListener('input',e=>{
    const digits=e.target.value.match(/[a-f0-9]{2}/ig),rgb=digits.map(x=>parseInt(x,16)/255);
    const candidate=D.slice().sort((a,b)=>a.rgb.reduce((sum,x,i)=>sum+(x-rgb[i])**2,0)-b.rgb.reduce((sum,x,i)=>sum+(x-rgb[i])**2,0))[0];
    ['search','family','value','chroma','undertone'].forEach(id=>$(id).value='');choose(candidate);
  });
  $('reset').addEventListener('click',()=>{rotation=0;tilt=.48;zoom=1;panX=panY=0;draw();});
  $('top').addEventListener('click',()=>{rotation=0;tilt=0;draw();}); $('viewFace').addEventListener('change',e=>{const views={iso:[0,.48],top:[0,0],bottom:[0,Math.PI],front:[0,Math.PI/2],back:[Math.PI,Math.PI/2],left:[-Math.PI/2,Math.PI/2],right:[Math.PI/2,Math.PI/2]};if(views[e.target.value]){[rotation,tilt]=views[e.target.value];draw();}e.target.value='';});
  function zoomAt(next,x,y){const z=Math.max(.55,Math.min(8,next)),ratio=z/zoom;panX=x-canvas.clientWidth/2-(x-canvas.clientWidth/2-panX)*ratio;panY=y-canvas.clientHeight/2-(y-canvas.clientHeight/2-panY)*ratio;zoom=z;}
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{if(!pointers.size)pointerMoved=false; if(e.button!==0)pointerMoved=true;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);});
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    const old=pointers.get(e.pointerId),dx=e.clientX-old[0],dy=e.clientY-old[1];
    if(Math.abs(dx)+Math.abs(dy)>2)pointerMoved=true;
    if(pointers.size===2){const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1],before=Math.hypot(old[0]-other[0],old[1]-other[1]);if(before>0){const b=canvas.getBoundingClientRect();zoomAt(zoom*Math.hypot(e.clientX-other[0],e.clientY-other[1])/before,(old[0]+other[0])/2-b.left,(old[1]+other[1])/2-b.top);panX+=dx/2;panY+=dy/2;}pointerMoved=true;}
    else if($('panMode').checked||e.shiftKey||e.buttons===2||e.buttons===4){panX+=dx;panY+=dy;}else{rotation+=dx*.008;tilt+=dy*.008;}
    pointers.set(e.pointerId,[e.clientX,e.clientY]);draw();
  });
  canvas.addEventListener('pointerup',e=>{
    pointers.delete(e.pointerId);if(pointerMoved||pointers.size)return;
    const bounds=canvas.getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top;
    for(const item of hit.slice().reverse()){
      const top=item.top;let inside=false;
      for(let i=0,j=top.length-1;i<top.length;j=i++){
        const [a,b]=top[i],[c,d]=top[j];
        if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
      }
      if(inside){choose(item.p);break;}
    }
  });
  canvas.addEventListener('pointercancel',e=>pointers.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{e.preventDefault();const b=canvas.getBoundingClientRect();zoomAt(zoom*Math.exp(-e.deltaY*.001),e.clientX-b.left,e.clientY-b.top);draw();},{passive:false});
  canvas.addEventListener('keydown',e=>{let moved=true;if(e.shiftKey&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){panX+=e.key==='ArrowLeft'?-35:e.key==='ArrowRight'?35:0;panY+=e.key==='ArrowUp'?-35:e.key==='ArrowDown'?35:0;}else if(e.key==='ArrowLeft')rotation-=.13;else if(e.key==='ArrowRight')rotation+=.13;else if(e.key==='ArrowUp')tilt-=.13;else if(e.key==='ArrowDown')tilt+=.13;else if(e.key==='+'||e.key==='=')zoom=Math.min(6,zoom*1.15);else if(e.key==='-')zoom=Math.max(.55,zoom/1.15);else moved=false;if(moved){e.preventDefault();draw();}});
  if('ResizeObserver' in window)new ResizeObserver(draw).observe(canvas);else window.addEventListener('resize',draw);
  function persist(){try{localStorage.setItem('burdo-chroma-palettes-v2',JSON.stringify(saved));return true;}catch{return false;}}
  function showSaved(){
    $('saved').innerHTML=saved.length?saved.map((item,i)=>'<div class="savedrow"><button type="button" data-load="'+i+'">'+escape(item.name||'Paleta '+(i+1))+' · '+item.colors.length+' pigmentos</button><button type="button" data-delete="'+i+'" aria-label="Eliminar paleta '+(i+1)+'">Eliminar</button></div>').join(''):'<p class="subtle">Aún no has guardado paletas.</p>';
  }
  $('save').addEventListener('click',()=>{
    saved.unshift({name:active.name,mode:$('mode').value,id:active.i,colors:palette.map(p=>p.i),date:new Date().toISOString()});saved=saved.slice(0,50);
    $('status').textContent=persist()?'Paleta guardada en este navegador.':'Paleta temporal; no se pudo acceder al almacenamiento local.';
    showSaved();
  });
  $('saved').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.delete!==undefined){saved.splice(Number(b.dataset.delete),1);persist();showSaved();return;}
    const item=saved[Number(b.dataset.load)];
    if(item&&D[item.id]){active=D[item.id];if(modes[item.mode])$('mode').value=item.mode;presetPalette=item.colors.map(i=>D[i]).filter(Boolean);render();$('status').textContent='Paleta recuperada.';}
  });
  function exportData(){return {source:'BURDO CHROMA STUDIO · Eternal Ink CWS 2022 (digital approximation)',date:new Date().toISOString(),mode:$('mode').value,pigments:palette.map(p=>({name:p.name,cws:p.cws,sku:p.sku,wheel_code:p.wheel_code,hex:hex(p.rgb),undertone:p.undertone?hex(p.undertone):null,value:p.v,chroma:p.c}))};}
  function download(content,name,type){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
  $('copy').addEventListener('click',async()=>{
    const content=palette.map(p=>p.name+' | '+p.cws+' | '+p.sku+' | '+hex(p.rgb)).join('\n');
    try{await navigator.clipboard.writeText(content);$('status').textContent='Referencias copiadas.';}
    catch{$('status').textContent='No se pudo copiar automáticamente. Utiliza la exportación JSON o CSV.';}
  });
  $('export').addEventListener('click',()=>{download(JSON.stringify(exportData(),null,2),'BURDO_CHROMA_paleta.json','application/json');$('status').textContent='Archivo JSON generado.';});
  $('exportCsv').addEventListener('click',()=>{
    const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
    const rows=[['Nombre','CWS','SKU','Código en rueda','HEX','Subtono','Valor','Chroma'],...exportData().pigments.map(p=>[p.name,p.cws,p.sku,p.wheel_code,p.hex,p.undertone,p.value,p.chroma])];
    download('\uFEFF'+rows.map(row=>row.map(quote).join(',')).join('\r\n'),'BURDO_CHROMA_paleta.csv','text/csv;charset=utf-8');$('status').textContent='Archivo CSV generado.';
  });
  $('exportSvg').addEventListener('click',()=>{
    const count=palette.length,w=920,tile=w/count;let str='<svg xmlns="http://www.w3.org/2000/svg" width="920" height="350" viewBox="0 0 920 350"><rect width="920" height="350" fill="#0d1113"/><text x="28" y="40" font-family="Arial,sans-serif" font-size="23" font-weight="bold" fill="white">BURDO CHROMA STUDIO</text><text x="28" y="64" font-family="Arial,sans-serif" font-size="12" fill="#b8c4c4">PALETA CWS / ETERNAL INK 2022</text>';
    palette.forEach((p,i)=>{const x=i*tile;str+='<rect x="'+x+'" y="90" width="'+tile+'" height="166" fill="'+hex(p.rgb)+'"/><text x="'+(x+8)+'" y="285" font-family="Arial,sans-serif" font-size="12" fill="white">'+escape(p.name)+'</text><text x="'+(x+8)+'" y="304" font-family="Arial,sans-serif" font-size="11" fill="#aebbbf">'+escape(p.cws)+' / '+escape(p.sku)+'</text>';});
    str+='</svg>';download(str,'BURDO_CHROMA_paleta.svg','image/svg+xml');$('status').textContent='Archivo SVG generado.';
  });
  $('styles').innerHTML=stylePresets.map((preset,i)=>{
    const colors=preset.names.map(n=>D.find(p=>p.name===n)).filter(Boolean);
    return '<button type="button" class="style-card" data-style="'+i+'"><strong>'+escape(preset.title)+'</strong><small>'+escape(preset.description)+'</small><span class="style-chips">'+colors.map(p=>'<i style="background:'+hex(p.rgb)+'"></i>').join('')+'</span></button>';
  }).join('');
  $('styles').addEventListener('click',e=>{
    const b=e.target.closest('[data-style]');if(!b)return;const preset=stylePresets[Number(b.dataset.style)];
    const selections=preset.names.map(n=>D.find(p=>p.name===n)).filter(Boolean);
    if(!selections.length)return;
    artistMode=false;active=selections[0];presetPalette=selections;$('mode').value=preset.mode;
    ['search','family','value','chroma','undertone'].forEach(id=>$(id).value='');
    render();$('status').textContent='Estilo seleccionado: '+preset.title+'. Puedes guardar o exportar la paleta.';
    document.getElementById('harm-title').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});
  });
  const artistSets=[{"artist":"Andrea Afferni","title":"Portrait","total":10,"ids":[3,4,9,10,16,88,127,133,134,285]},{"artist":"Bryan Sánchez M.","title":"Watercolor","total":12,"ids":[0,22,35,40,113,193,199,219,235,246,261,272]},{"artist":"Dan Henk","title":"Zombie Colors","total":12,"ids":[2,17,46,57,63,99,102,118,144,183,210,229]},{"artist":"Frank La Natra","title":"Atmospheric Landscapes","total":12,"ids":[51,59,89,108,156,158,173,192,204,218,221,225]},{"artist":"Goran Micic","title":"Signature","total":8,"ids":[1,42,81,128,169,227,273,302]},{"artist":"Halo","title":"Fifth Dimension","total":12,"ids":[60,77,95,137,138,148,155,163,171,184,237,245]},{"artist":"Jess Yen","title":"Oriental","total":22,"ids":[13,39,73,80,83,93,105,143,151,176,181,186,197,206,251,263,274,276,278,281,287,305]},{"artist":"Kelly Doty","title":"Resurrection","total":4,"ids":[135,222,240,257]},{"artist":"Liz Cook","title":"Signature Series","total":12,"ids":[78,164,165,166,170,174,230,239,242,243,248,252]},{"artist":"Marshall Bennett","title":"Gray Wash","total":4,"ids":[290,291,298,300]},{"artist":"Myke Chambers","title":"Signature Series","total":12,"ids":[7,29,50,67,76,167,175,179,211,212,258,267]},{"artist":"Rember Orellana","title":"Signature Series","total":10,"ids":[11,48,65,110,123,124,136,139,205,270]},{"artist":"Ron Russo","title":"Portrait Skin Tones","total":null,"ids":[58,90,92,98,100,101,116,120,121,125,232,266]},{"artist":"Mike DeVries","title":"Perfect Storm","total":6,"ids":[53,70,71,162,208,231]},{"artist":"Rich Pineda","title":"Flesh to Death","total":12,"ids":[8,27,28,45,72,103,107,109,119,130,265,271]},{"artist":"Mike DeVries & Mario Rosenau","title":"M Series","total":12,"ids":[44,54,69,106,146,191,195,202,238,244,293,304]},{"artist":"Gia Rose","title":"Nightshades","total":null,"ids":[]},{"artist":"Russell Van Schaick","title":"Anime Inspiration","total":null,"ids":[]}];
  let artistMode=false;
  const artistSelect=$('artistSelect');
  artistSets.forEach((set,i)=>artistSelect.add(new Option(set.artist+' — '+set.title,String(i))));
  function showArtist(){const set=artistSets[Number(artistSelect.value)];if(!set)return;const colors=set.ids.map(i=>D[i]);$('artistInfo').textContent=colors.length+' pigmentos localizados en CWS 2022'+(set.total?' / '+set.total+' de referencia':'')+(colors.length?' · composición según referencias del catálogo; verificar edición comercial.':' · composición pendiente de verificar.');$('artistColors').innerHTML=colors.map(p=>swatch(p,'palette-item')).join('');}
  function activateArtist(p){const set=artistSets[Number(artistSelect.value)];if(!set||!set.ids.length)return;artistMode=true;active=p||D[set.ids[0]];presetPalette=set.ids.map(i=>D[i]);['search','family','value','chroma','undertone'].forEach(id=>$(id).value='');$('display').value='dim';render();$('wheelInfo').textContent=set.artist+' · '+active.name+' · '+active.cws+' · '+active.sku;canvas.scrollIntoView({block:'center',behavior:'smooth'});}
  artistSelect.addEventListener('change',()=>{showArtist();activateArtist();});
  $('artistShow').addEventListener('click',()=>activateArtist());
  $('artistColors').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)activateArtist(D[Number(b.dataset.id)]);});
  showArtist();
  showSaved();render();
})();