import test from 'node:test';
import assert from 'node:assert/strict';
import {ByteCache,sha256} from './v925e-data.mjs';
test('default fetch respects browser Window receiver',async()=>{const prior=globalThis.fetch,raw=Uint8Array.of(1,2,3);globalThis.fetch=function(){assert.equal(this,globalThis);return Promise.resolve(new Response(raw))};try{const c=new ByteCache();const b=await c.get('https://example.invalid/data',3,await sha256(raw));assert.deepEqual(new Uint8Array(b),raw)}finally{globalThis.fetch=prior}});
