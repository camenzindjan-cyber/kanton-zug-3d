'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{createProvider}=require('../agents/provider');
test('provider keeps key in authorization header and parses JSON',async()=>{let req;const p=createProvider({apiKey:'secret-test',model:'model-test',fetchImpl:async(url,options)=>{req={url,options};return {ok:true,json:async()=>({choices:[{message:{content:'{"summary":"ok"}'}}]})};}});
 const out=await p.generate({system:'s',user:'u'});assert.equal(out.summary,'ok');assert.equal(req.options.headers.authorization,'Bearer secret-test');assert.equal(req.options.body.includes('secret-test'),false);});
test('provider rejects missing credentials and malformed JSON',async()=>{assert.throws(()=>createProvider({model:'m'}),/API key/);const p=createProvider({apiKey:'x',model:'m',fetchImpl:async()=>({ok:true,json:async()=>({choices:[{message:{content:'bad'}}]})})});await assert.rejects(()=>p.generate({}),/invalid JSON/);});
