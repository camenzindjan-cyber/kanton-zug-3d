'use strict';
const ENDPOINTS=Object.freeze({openai:'https://api.openai.com/v1/chat/completions'});
function createProvider({provider='openai',apiKey,model,fetchImpl=globalThis.fetch,timeoutMs=30000}={}){
 const endpoint=ENDPOINTS[provider];if(!endpoint)throw new Error('Unsupported AI provider');
 if(typeof apiKey!=='string'||!apiKey.trim())throw new Error('AI provider API key is not configured');
 if(typeof model!=='string'||!model.trim())throw new Error('AI model is not configured');
 if(typeof fetchImpl!=='function')throw new TypeError('Fetch implementation required');
 return Object.freeze({provider,model,async generate({system,user,maxOutputTokens=1200}={}){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{const response=await fetchImpl(endpoint,{method:'POST',headers:{authorization:'Bearer '+apiKey,'content-type':'application/json'},signal:controller.signal,
   body:JSON.stringify({model,messages:[{role:'system',content:String(system||'')},{role:'user',content:String(user||'')}],max_tokens:maxOutputTokens,response_format:{type:'json_object'}})});
   if(!response.ok)throw new Error('AI provider request failed with HTTP '+response.status);
   const data=await response.json(),content=data&&data.choices&&data.choices[0]&&data.choices[0].message&&data.choices[0].message.content;
   if(typeof content!=='string'||!content.trim())throw new Error('AI provider returned no content');
   try{return JSON.parse(content);}catch(_){throw new Error('AI provider returned invalid JSON');}
  }catch(e){if(e&&e.name==='AbortError')throw new Error('AI provider request timed out');throw e;}finally{clearTimeout(timer);}
 }});
}
module.exports={createProvider,ENDPOINTS};
