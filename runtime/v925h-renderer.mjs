// V9.25-H: Three.js resource adapter for immutable TerrainStream snapshots.
// Stage and render new geometry into a 1x1 offscreen target before scene swap.
const check=(c,m)=>{if(!c)throw Error(m)};
export class TerrainRenderer{
 constructor(T,renderer,scene,camera,{material=null,precommit=()=>{}}={}){
  this.T=T;this.renderer=renderer;this.scene=scene;this.camera=camera;this.precommit=precommit;this.ownMaterial=!material;
  this.material=material??new T.MeshStandardMaterial({color:0x879e72,roughness:1,side:T.FrontSide});
  this.group=new T.Group();this.group.name='V9.25-H Terrain';scene.add(this.group);
  this.stageScene=new T.Scene();this.stageScene.add(new T.HemisphereLight(0xffffff,0x777766,2));
  const sun=new T.DirectionalLight(0xffffff,1);sun.position.set(1000,3000,2000);this.stageScene.add(sun);
  this.target=new T.WebGLRenderTarget(1,1,{depthBuffer:true});this.meshes=new Map();this.closed=false;this.created=0;this.disposed=0;this.swaps=0;this.rejected=0;this.preflightCalls=0;
 }
 mesh(batch){
  const T=this.T,g=new T.BufferGeometry();
  try{
   check(batch.positions instanceof Float32Array&&batch.normals instanceof Float32Array&&batch.positions.length===batch.normals.length&&batch.positions.length%3===0&&batch.indices instanceof Uint32Array&&batch.indices.length%3===0,'Invalid terrain buffer');
   for(let i=0;i<batch.positions.length;i+=3)check(Number.isFinite(batch.positions[i])&&Number.isFinite(batch.positions[i+1])&&Number.isFinite(batch.positions[i+2])&&Number.isFinite(batch.normals[i])&&Number.isFinite(batch.normals[i+1])&&Number.isFinite(batch.normals[i+2]),'Nonfinite mesh buffer');
   for(const i of batch.indices)check(i<batch.positions.length/3,'Terrain index out of range');
   g.setAttribute('position',new T.BufferAttribute(batch.positions,3));g.setAttribute('normal',new T.BufferAttribute(batch.normals,3));g.setIndex(new T.BufferAttribute(batch.indices,1));
   g.computeBoundingBox();g.computeBoundingSphere();check(!g.boundingBox.isEmpty()&&Number.isFinite(g.boundingSphere.radius),'Invalid terrain bounding volume');
   const mesh=new T.Mesh(g,this.material);mesh.name=batch.key;mesh.position.fromArray(batch.translation);mesh.frustumCulled=true;mesh.updateMatrixWorld(true);this.created++;return mesh;
  }catch(e){g.dispose();throw e}
 }
 destroy(mesh){mesh.removeFromParent();mesh.geometry.dispose();this.disposed++}
 preflight(staged){
  const r=this.renderer,gl=r.getContext();
  check(!gl.isContextLost(),'Lost WebGL context');check(gl.getError()===gl.NO_ERROR,'Existing WebGL error');
  const prior=r.getRenderTarget(),oldAuto=r.autoClear,viewport=r.getViewport(new this.T.Vector4()),scissor=r.getScissor(new this.T.Vector4()),scissorTest=r.getScissorTest();
  try{
   for(const mesh of staged){mesh.frustumCulled=false;this.stageScene.add(mesh)}
   r.setRenderTarget(this.target);r.setViewport(0,0,1,1);r.setScissorTest(false);r.autoClear=true;r.render(this.stageScene,this.camera);this.preflightCalls++;
   check(!gl.isContextLost()&&gl.getError()===gl.NO_ERROR,'Terrain staging WebGL error');
  }finally{
   for(const mesh of staged){mesh.removeFromParent();mesh.frustumCulled=true}
   r.setRenderTarget(prior);r.setViewport(viewport);r.setScissor(scissor);r.setScissorTest(scissorTest);r.autoClear=oldAuto;r.renderLists.dispose();
  }
 }
 swap(event){
  check(!this.closed,'Terrain renderer closed');const {next,previous,added,removed}=event,staged=new Map();
  try{
   check(this.meshes.size===(previous?.batches.size??0),'Renderer stream state mismatch');
   for(const b of removed)check(this.meshes.has(b.key)&&previous?.batches.get(b.key)===b,'Unknown removed batch');
   for(const b of added){check(!staged.has(b.key)&&next.batches.get(b.key)===b,'Unknown added batch');staged.set(b.key,this.mesh(b))}
   this.precommit(next,previous);
   if(staged.size)this.preflight([...staged.values()]);
   // All potentially failing validation/upload occurs before committing visible mesh set.
   for(const b of removed){const m=this.meshes.get(b.key);this.meshes.delete(b.key);this.destroy(m)}
   for(const [k,m] of staged){this.meshes.set(k,m);this.group.add(m)}
   this.swaps++;
  }catch(e){for(const m of staged.values())this.destroy(m);this.rejected++;throw e}
 }
 stats(){return {meshes:this.meshes.size,created:this.created,disposed:this.disposed,swaps:this.swaps,rejected:this.rejected,preflightCalls:this.preflightCalls,rendererGeometries:this.renderer.info.memory.geometries}}
 close(){if(this.closed)return;this.closed=true;for(const m of this.meshes.values())this.destroy(m);this.meshes.clear();this.group.removeFromParent();this.target.dispose();if(this.ownMaterial)this.material.dispose();this.renderer.renderLists.dispose()}
}
