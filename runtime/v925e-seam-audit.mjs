import assert from 'node:assert/strict';
import {seamStrip} from './v925e-data.mjs';
export function auditStrip(a,b){
 const tris=seamStrip(a,b),edges=new Map();let area=0;const edge=(p,q)=>[p.join(','),q.join(',')].sort().join('|');const put=(p,q)=>{const k=edge(p,q);edges.set(k,(edges.get(k)||0)+1)};
 for(const [p,q,r] of tris){const z=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);assert.ok(z>0);area+=z/2;put(p,q);put(q,r);put(r,p)}
 assert.equal(area,1996);assert.equal(tris.length,a.length+b.length-2);const expected=new Set([edge(a[0],b[0]),edge(a.at(-1),b.at(-1))]);for(const line of [a,b])for(let i=1;i<line.length;i++)expected.add(edge(line[i-1],line[i]));
 for(const [k,count] of edges)assert.equal(count,expected.has(k)?1:2);
 for(const k of expected)assert.equal(edges.get(k),1);
 return tris.length
}
