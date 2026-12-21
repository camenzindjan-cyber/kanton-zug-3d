// Render-only terrain batches; keep native positions, topology, and globally computed normals.
export function terrainRenderMeshes(T,geometry,material,cellSize=250){
 const pos=geometry.attributes.position,normal=geometry.attributes.normal,source=geometry.index.array,xyz=pos.array;
 const buckets=new Map(),a=new T.Vector3(),box=new T.Box3();
 for(let i=0;i<source.length;i+=3){
  const p=source[i]*3,q=source[i+1]*3,r=source[i+2]*3;
  const x=Math.floor((xyz[p]+xyz[q]+xyz[r])/(3*cellSize)),z=Math.floor((xyz[p+2]+xyz[q+2]+xyz[r+2])/(3*cellSize)),key=x+':'+z;
  let b=buckets.get(key);if(!b){b=[];buckets.set(key,b);}b.push(source[i],source[i+1],source[i+2]);
 }
 const meshes=[];
 for(const [key,indices] of buckets){
  const g=new T.BufferGeometry();g.setAttribute('position',pos);g.setAttribute('normal',normal);g.setIndex(new T.BufferAttribute(Uint32Array.from(indices),1));
  box.makeEmpty();for(const i of indices)box.expandByPoint(a.fromBufferAttribute(pos,i));
  // Sphere from referenced vertices, not the full shared position attribute.
  const center=box.getCenter(new T.Vector3());let radiusSq=0;
  for(const i of indices)radiusSq=Math.max(radiusSq,center.distanceToSquared(a.fromBufferAttribute(pos,i)));
  g.boundingSphere=new T.Sphere(center,Math.sqrt(radiusSq)+1e-5);g.boundingBox=box.clone();
  const mesh=new T.Mesh(g,material);mesh.name='terrain-chunk:'+key;meshes.push(mesh);
 }
 return meshes;
}
