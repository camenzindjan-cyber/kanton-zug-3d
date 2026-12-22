import test from 'node:test';import assert from 'node:assert/strict';import {clippedClearance} from './v925ib-contact.mjs';
const ground=[[0,0,0],[0,0,10],[10,0,0]];
test('vertical gap preserved across overlap including cut vertices',()=>{const r=clippedClearance([[-5,5,1],[5,5,1],[5,5,5]],ground);assert.equal(r.min,5);assert.equal(r.max,5);assert.ok(r.covered>0)});
test('terrain slope and vertical measured wall',()=>{const r=clippedClearance([[2,-1,2],[2,6,2],[2,6,5]],[[0,0,0],[0,0,10],[10,10,0]]);assert.equal(r.min,-3);assert.equal(r.max,4);assert.equal(r.covered,0)});
test('no overlap gives no evidence',()=>assert.equal(clippedClearance([[30,2,30],[31,2,30],[30,2,31]],ground),null));
test('same projected triangle area and different winding',()=>{for(const g of [ground,[...ground].reverse()]){const r=clippedClearance(ground.map(p=>[p[0],1,p[2]]),g);assert.equal(r.covered,50);assert.equal(r.min,1)}});
