// Three targeted native 2m cells. Adjacent cells stitch exactly the same native
// edge nodes, preserving all other edges, and retain their existing diagonal/fan.
export const localCellIds=Object.freeze([18285,24933,28689]);
export function localCellId(x0,y0,x1,y1){
 const i=Math.floor(x0/10),j=Math.floor(y0/10),id=j*250+i;
 return x1<=i*10+10&&y1<=j*10+10&&localCellIds.includes(id)?id:null;
}
export function localTriangles(x0,y0,x1,y1){
 const t=[];for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
 const a=[x,y],b=[x,y+1],c=[x+1,y],d=[x+1,y+1];t.push([a,b,c],[c,b,d]);}return t;
}
const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
export function localPlan(x0,y0,x1,y1,fan=false){
 const id=localCellId(x0,y0,x1,y1);if(id!==null)return x1-x0===1&&y1-y0===1?null:localTriangles(x0,y0,x1,y1);
 const i=Math.floor(x0/10),j=Math.floor(y0/10),cid=j*250+i;
 const left=x0===i*10&&i>0&&localCellIds.includes(cid-1)&&y1-y0>1,bottom=y1===(j+1)*10&&j<249&&localCellIds.includes(cid+250)&&x1-x0>1,right=x1===(i+1)*10&&i<249&&localCellIds.includes(cid+1)&&y1-y0>1,top=y0===j*10&&j>0&&localCellIds.includes(cid-250)&&x1-x0>1;
 if(!left&&!bottom&&!right&&!top)return null;
 const a=[x0,y0],b=[x0,y1],c=[x1,y0],d=[x1,y1],m=[Math.floor((x0+x1)/2),Math.floor((y0+y1)/2)];
 const edge=[
  [a,b,left],
  [b,d,bottom],
  [d,c,right],
  [c,a,top]
 ].filter(([A,B,on])=>on&&Math.abs(A[0]-B[0])+Math.abs(A[1]-B[1])>1);
 if(!edge.length)return null;
 let t=fan?[[a,b,m],[b,d,m],[d,c,m],[c,a,m]]:[[a,b,c],[c,b,d]];
 for(const [A,B] of edge){
  const n=Math.abs(A[0]-B[0])+Math.abs(A[1]-B[1]),dx=Math.sign(B[0]-A[0]),dy=Math.sign(B[1]-A[1]);let found=false;
  for(let k=0;k<t.length;k++){const T=t[k];for(let q=0;q<3;q++)if(eq(T[q],A)&&eq(T[(q+1)%3],B)){
   const C=T[(q+2)%3],pieces=[];for(let s=0;s<n;s++)pieces.push([[A[0]+s*dx,A[1]+s*dy],[A[0]+(s+1)*dx,A[1]+(s+1)*dy],C]);t.splice(k,1,...pieces);found=true;break;
  }if(found)break;}if(!found)throw Error('Missing shared edge');
 }
 return t;
}
export function localSampleCell(x,y){for(const id of localCellIds){const i=id%250*10,j=Math.floor(id/250)*10;if(x>=i&&x<=i+10&&y>=j&&y<=j+10)return id;}return null;}
