import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {DataAdapter} from './v925e-data.mjs';
import {TerrainStream} from './v925g-stream.mjs';
import {TerrainRenderer} from './v925h-renderer.mjs';
import {createNearCamera} from './v925h-near-camera.mjs';
import {installMapTouch} from './v925h-map-touch.mjs';
const status=document.getElementById('status'),url=p=>new URL(p,document.baseURI).href;
const json=async p=>{const r=await fetch(url(p));if(!r.ok)throw Error('HTTP '+r.status+' '+p);return r.json()};
let renderer,bridge,stream,closed=false,frameId=0,timer=0,token=0;
try{
 const [b,t]=await Promise.all([json('data/buildings/manifest.json'),json('data/terrain/manifest.json')]);
 const adapter=new DataAdapter(b,t,{buildingBase:url('data/buildings/'),terrainBase:url('data/terrain/'),maxBytes:32*1024*1024,fetcher:globalThis.fetch.bind(globalThis)});
 const scene=new T.Scene();scene.background=new T.Color(0xdce3e7);const camera=new T.PerspectiveCamera(45,innerWidth/innerHeight,1,80000);
 const mobile=matchMedia('(pointer:coarse)').matches;renderer=new T.WebGLRenderer({antialias:!mobile,powerPreference:mobile?'low-power':'default'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.5:1.5));renderer.setSize(innerWidth,innerHeight);document.body.append(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minDistance=10;controls.maxDistance=45000;controls.maxPolarAngle=Math.PI/2;
 camera.position.set(7000,11000,10000);controls.target.set(0,0,0);controls.update();
 scene.add(new T.HemisphereLight(0xffffff,0x777766,2));const sun=new T.DirectionalLight(0xffffff,1);sun.position.set(1000,3000,2000);scene.add(sun);
 bridge=new TerrainRenderer(T,renderer,scene,camera,{precommit(next){
  if(stream?.current&&near.mode!=='orbit'){
   const h=next.height(camera.position.x,camera.position.z);
   if(h===null)throw Error('New terrain lacks camera support');
  }
 }});
 stream=new TerrainStream(adapter,{onSwap:e=>bridge.swap(e)});
 const near=createNearCamera(T,camera,controls,renderer.domElement,{height:(x,z)=>stream.height(x,z),onState:mode=>status.dataset.cameraMode=mode});
 const render=()=>{frameId=0;if(closed||document.hidden)return;renderer.render(scene,camera);status.dataset.calls=String(renderer.info.render.calls);status.dataset.triangles=String(renderer.info.render.triangles)};
 const invalidate=()=>{if(!closed&&!frameId)frameId=requestAnimationFrame(render)};
 function updateStatus(){status.dataset.detail=stream.active.join(',');status.dataset.meshes=String(bridge.meshes.size);status.textContent='V9.25-H · Gelände-Diagnose (ohne Gebäude)';status.dataset.ready='true'}
 async function focus(f){
  const id=++token;status.dataset.stream='loading';const r=await stream.request(f);
  if(closed||id!==token)return r;
  status.dataset.stream=r.status;
  if(r.status==='committed'){if(near.mode!=='orbit')near.refresh();else{const h=stream.height(camera.position.x,camera.position.z);if(h!==null&&camera.position.y<h+1.7){camera.position.y=h+1.7;controls.update()}}}
  updateStatus();invalidate();return r
 }
 const cameraFocus=()=>{const pos=near.mode==='ground'?camera.position:controls.target;return {x:pos.x,z:pos.z,distance:near.mode==='ground'?0:camera.position.distanceTo(controls.target)}};
 const schedule=()=>{invalidate();clearTimeout(timer);timer=setTimeout(()=>focus(cameraFocus()).catch(e=>{status.dataset.error=e.message}),180)};
 await stream.init();updateStatus();invalidate();
 controls.addEventListener('change',schedule);
 installMapTouch(T,camera,controls,renderer.domElement,schedule,{near,onEnd:schedule});
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);invalidate()});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();status.dataset.error='WebGL context lost';dispose()});
 function dispose(){if(closed)return;closed=true;clearTimeout(timer);cancelAnimationFrame(frameId);controls.dispose();stream.close();bridge.close();renderer.dispose();status.dataset.closed='true'}
 addEventListener('pagehide',dispose,{once:true});
 // Only diagnostic/test API, no public release UI.
 window.zug3dH={renderer,scene,camera,controls,near,stream,bridge,adapter,focus,render,dispose,
  setView(x,z,d){const h=stream.height(x,z);if(h===null)throw Error('View outside terrain');controls.target.set(x,h,z);camera.position.set(x+d*.5,h+d*.70710678,z+d*.5);camera.lookAt(controls.target);controls.update();clearTimeout(timer);invalidate()},
  get stats(){return {...bridge.stats(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,active:[...stream.active],mode:near.mode}},
  sample(){return stream.height(camera.position.x,camera.position.z)}
 };
}catch(e){status.textContent='Gelände-Diagnose fehlgeschlagen';status.dataset.error=String(e.message??e);stream?.close();bridge?.close();renderer?.dispose();console.error(e)}
