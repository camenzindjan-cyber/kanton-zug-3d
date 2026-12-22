import * as T from 'three';
import {stageFullBuildings} from './v925ig-visual.mjs';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {DataAdapter} from './v925e-data.mjs';
import {TerrainStream} from './v925g-stream.mjs';
import {BuildingStream} from './v925i-buildings.mjs';
import {TerrainRenderer} from './v925h-renderer.mjs';
import {createNearCamera} from './v925h-near-camera.mjs';
import {installMapTouch} from './v925h-map-touch.mjs';
const status=document.getElementById('status'),url=p=>new URL(p,document.baseURI).href;
const json=async p=>{const r=await fetch(url(p));if(!r.ok)throw Error('HTTP '+r.status+' '+p);return r.json()};
let renderer,bridge,stream,buildings,buildingBridge,material,closed=false,frameId=0,timer=0,token=0;
try{
 const [b,t]=await Promise.all([json('data/buildings/manifest.json'),json('data/terrain/manifest.json')]);
 const adapter=new DataAdapter(b,t,{buildingBase:url('data/buildings/'),terrainBase:url('data/terrain/'),maxBytes:32*1024*1024,fetcher:globalThis.fetch.bind(globalThis)});
 const scene=new T.Scene();scene.background=new T.Color(0xdce3e7);const camera=new T.PerspectiveCamera(45,innerWidth/innerHeight,1,80000);
 const mobile=matchMedia('(pointer:coarse)').matches;renderer=new T.WebGLRenderer({antialias:!mobile,powerPreference:mobile?'low-power':'default'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.5:1.5));renderer.setSize(innerWidth,innerHeight);document.body.append(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minDistance=10;controls.maxDistance=45000;controls.maxPolarAngle=Math.PI/2;
 camera.position.set(-1300,1100,1100);controls.target.set(-1800,0,600);controls.update();
 scene.add(new T.HemisphereLight(0xffffff,0x777766,2));const sun=new T.DirectionalLight(0xffffff,1);sun.position.set(1000,3000,2000);scene.add(sun);
 const margin=()=>Math.max(.28,camera.near*Math.hypot(1,Math.tan(camera.fov*Math.PI/360),Math.tan(camera.fov*Math.PI/360)*camera.aspect))+.015;
 bridge=new TerrainRenderer(T,renderer,scene,camera,{precommit(next){
  if(!stream?.current)return;
  const p=camera.position,h=next.height(p.x,p.z);
  if(near.mode==='orbit'){if(h!==null&&p.y<h+1.7)throw Error('Terrain replacement intersects camera');return}
  const q=controls.target;
  for(const v of near.mode==='ground'?[p]:[p,q]){
   const before=stream.height(v.x,v.z),after=next.height(v.x,v.z);
   if(before===null||after===null||Math.abs(before-after)>.0005)throw Error('Close camera: defer terrain replacement until safe');
  }
 }});
 stream=new TerrainStream(adapter,{onSwap:e=>bridge.swap(e)});
 material=new T.MeshStandardMaterial({color:0xd4c7b5,roughness:1,side:T.DoubleSide});
 buildingBridge=new TerrainRenderer(T,renderer,scene,camera,{material,precommit(next){
  if(!next.collision){if(next.objects!==24708||next.batches.size!==371)throw Error('Incomplete visual stage');return}
  const p=camera.position, r=20;
  if(buildings.coverage.missing([p.x-r,p.x+r,-Infinity,Infinity,p.z-r,p.z+r],next.batches).length)throw Error('Camera moved outside staged coverage');
  if(!next.collision.sweep(p.toArray(),p.toArray(),margin()))throw Error('Staged buildings intersect camera');
  if(near.mode==='ground'&&!next.collision.safe(p.x,p.z,(x,z)=>stream.height(x,z),true))throw Error('Staged buildings invalidate ground pose');
 }});
 buildingBridge.group.name='Source buildings';
 buildings=new BuildingStream(adapter,{onSwap:e=>buildingBridge.precommit(e.next,e.previous)});
 const near=createNearCamera(T,camera,controls,renderer.domElement,{height:(x,z)=>stream.height(x,z),collision:buildings.collision,onState:mode=>status.dataset.cameraMode=mode});
 controls.enabled=false;
 const nativeRatio=Math.min(devicePixelRatio,1.5);let interactive=false,qualityTimer=0;
 const setQuality=active=>{interactive=active;const ratio=active?Math.min(nativeRatio,1):nativeRatio;if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)};
 const frustum=new T.Frustum(),projection=new T.Matrix4(),worldBox=new T.Box3();let culled=0,lastProjection=null;const worldBoxes=new Map();
 const updateVisibility=()=>{camera.updateMatrixWorld(true);projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);if(lastProjection?.equals(projection))return;lastProjection=projection.clone();frustum.setFromProjectionMatrix(projection);culled=0;for(const mesh of buildingBridge.meshes.values()){let bounds=worldBoxes.get(mesh);if(!bounds){mesh.updateWorldMatrix(true,false);bounds=worldBox.copy(mesh.geometry.boundingBox).expandByScalar(.001).applyMatrix4(mesh.matrixWorld).clone();worldBoxes.set(mesh,bounds)}mesh.visible=frustum.intersectsBox(bounds);if(!mesh.visible)culled++}};
 const render=()=>{if(frameId)cancelAnimationFrame(frameId);frameId=0;if(closed||document.hidden)return;updateVisibility();renderer.render(scene,camera);status.dataset.calls=String(renderer.info.render.calls);status.dataset.triangles=String(renderer.info.render.triangles)};
 const invalidate=()=>{if(!closed&&!frameId)frameId=requestAnimationFrame(render)};
 function updateStatus(){status.dataset.detail=stream.active.join(',');status.dataset.meshes=String(bridge.meshes.size);status.dataset.buildingMeshes=String(buildingBridge.meshes.size);status.textContent='V9.25-I-G · '+visual.objects+' Gebäude · Diagnose';status.dataset.ready='true'}
 const cameraFocus=()=>{const p=near.mode==='ground'?camera.position:controls.target;return {x:p.x,z:p.z,distance:near.mode==='ground'?0:camera.position.distanceTo(controls.target)}};
 async function focus(f){
  const id=++token;status.dataset.stream='loading';
  const b=await buildings.request({...f,cameraX:camera.position.x,cameraZ:camera.position.z});
  if(closed||id!==token)return {building:b,terrain:{status:'superseded'}};
  const r=await stream.request(f);
  if(closed||id!==token)return {building:b,terrain:r};
  status.dataset.stream=b.status+'/'+r.status;
  if(r.status==='committed'&&near.mode!=='orbit'&&!near.refresh())status.dataset.stream='camera-refresh-blocked';
  updateStatus();invalidate();return {building:b,terrain:r};
 }
 let last='';
 const schedule=()=>{setQuality(true);clearTimeout(qualityTimer);qualityTimer=setTimeout(()=>{if(!closed){setQuality(false);invalidate()}},220);invalidate();if(timer)return;timer=setTimeout(()=>{timer=0;const f=cameraFocus(),p=camera.position,k=[f.x,f.z,p.x,p.z].map(v=>Math.floor(v/50)).join(':')+':'+Math.floor(Math.log2(Math.max(1,f.distance)));if(k===last)return;last=k;focus(f).then(r=>{if(r.building.status==='error'||r.terrain.status==='error')last=''}).catch(e=>{status.dataset.error=e.message})},150)};
 await stream.init();const visual=await stageFullBuildings(adapter);buildings.visualBatches=visual.batches;buildingBridge.swap({next:visual,previous:null,added:[...visual.batches.values()],removed:[]});const initial=await focus(cameraFocus());if(!buildings.current||initial.building.status==='error'||initial.terrain.status==='error')throw Error('Initial stream failed: '+JSON.stringify(initial));controls.enabled=true;updateStatus();invalidate();
 controls.addEventListener('change',schedule);
 installMapTouch(T,camera,controls,renderer.domElement,schedule,{near,onEnd:schedule});
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);invalidate()});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();status.dataset.error='WebGL context lost';dispose()});
 function dispose(){if(closed)return;closed=true;clearTimeout(timer);clearTimeout(qualityTimer);cancelAnimationFrame(frameId);controls.dispose();stream.close();buildings.close();bridge.close();buildingBridge.close();worldBoxes.clear();material.dispose();renderer.dispose();status.dataset.closed='true'}
 addEventListener('pagehide',dispose,{once:true});
 // Only diagnostic/test API, no public release UI.
 window.zug3dIG={renderer,scene,camera,controls,near,stream,bridge,buildings,buildingBridge,adapter,focus,render,dispose,get quality(){return {interactive,ratio:renderer.getPixelRatio(),nativeRatio}},
  setView(x,z,d){const h=stream.height(x,z);if(h===null)throw Error('View outside terrain');controls.target.set(x,h,z);camera.position.set(x+d*.5,h+d*.70710678,z+d*.5);camera.lookAt(controls.target);controls.update();clearTimeout(timer);timer=0;invalidate()},
  get stats(){return {culled,terrain:bridge.stats(),buildings:buildingBridge.stats(),objects:buildings.current?.objects,collision:buildings.collision.stats(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,active:[...stream.active],mode:near.mode}},
  sample(){return stream.height(camera.position.x,camera.position.z)}
 };
}catch(e){status.textContent='Streaming-Diagnose fehlgeschlagen';status.dataset.error=String(e.message??e);stream?.close();buildings?.close();bridge?.close();buildingBridge?.close();material?.dispose();renderer?.dispose();console.error(e)}
