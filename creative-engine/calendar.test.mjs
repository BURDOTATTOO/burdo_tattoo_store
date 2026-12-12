import test from 'node:test';import assert from 'node:assert/strict';import {dailyCalendar} from './calendar.mjs';
const items=Array.from({length:3},(_,i)=>({images:[1,2,3].map(j=>'https://www.burdotattoo.com/'+i+j+'.jpg'),caption:'Arte / Art'}));
test('tres turnos Colombia sin publicar',()=>{const p=dailyCalendar('2026-12-12',items);assert.equal(p.length,3);assert.equal(p[2].scheduledAt,'2026-12-12T19:00:00-05:00');assert.ok(p.every(x=>!x.published));});
test('rechaza fecha inválida',()=>assert.throws(()=>dailyCalendar('2026-02-30',items)));
