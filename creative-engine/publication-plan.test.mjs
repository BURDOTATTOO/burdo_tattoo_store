import test from 'node:test';import assert from 'node:assert/strict';import {plan,publish,PAGE,IG} from './publication-plan.mjs';
const input={images:['a','b','c'].map(x=>'https://www.burdotattoo.com/'+x+'.jpg'),caption:'Arte en tu piel / Art on your skin',slot:'morning'};
test('plan local sin publicar',()=>{const p=plan(input);assert.equal(p.published,false);assert.deepEqual(p.targets.map(x=>x.id),[PAGE,IG]);});
test('rechaza imágenes externas',()=>assert.throws(()=>plan({...input,images:['https://example.com/a',...input.images.slice(1)]})));
test('rechaza duplicados',()=>assert.throws(()=>plan({...input,images:[input.images[0],input.images[0],input.images[2]]})));
test('publicación bloqueada',async()=>assert.rejects(publish()));
