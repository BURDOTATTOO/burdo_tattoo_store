export const PAGE='887346924745190', IG='17841402539928335';
export function plan({images,caption,slot}){
 if(!Array.isArray(images)||images.length!==3||new Set(images).size!==3)throw Error('Se requieren tres imágenes distintas');
 for(const image of images){const u=new URL(image);if(u.protocol!=='https:'||u.hostname!=='www.burdotattoo.com'||u.username||u.password||u.search||u.hash)throw Error('Imagen fuera del dominio autorizado');}
 if(typeof caption!=='string'||!caption.trim()||caption.length>2200)throw Error('Texto inválido');
 if(!['morning','afternoon','evening'].includes(slot))throw Error('Turno inválido');
 return {mode:'dry-run',slot,images,caption,targets:[{platform:'facebook',id:PAGE},{platform:'instagram',id:IG}],published:false};
}
export async function publish(){throw Error('Publicación real bloqueada durante pruebas');}
