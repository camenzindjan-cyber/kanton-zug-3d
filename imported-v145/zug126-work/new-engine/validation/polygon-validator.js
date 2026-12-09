/* Deterministische 2D-Ringpruefung; veraendert niemals Eingabekoordinaten. */
(function (root) {
  'use strict';
  var EPS = 1e-7;
  function cross(a, b, c) { return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]); }
  function dist2(a, b) { var x=a[0]-b[0], y=a[1]-b[1]; return x*x+y*y; }
  function onSegment(a,b,p) {
    return Math.abs(cross(a,b,p)) <= EPS && p[0] >= Math.min(a[0],b[0])-EPS && p[0] <= Math.max(a[0],b[0])+EPS && p[1] >= Math.min(a[1],b[1])-EPS && p[1] <= Math.max(a[1],b[1])+EPS;
  }
  function relation(a,b,c,d) {
    var o1=cross(a,b,c), o2=cross(a,b,d), o3=cross(c,d,a), o4=cross(c,d,b);
    if (((o1>EPS&&o2< -EPS)||(o1< -EPS&&o2>EPS)) && ((o3>EPS&&o4< -EPS)||(o3< -EPS&&o4>EPS))) return 'kreuzung';
    var hits=[];
    if (Math.abs(o1)<=EPS && onSegment(a,b,c)) hits.push(c);
    if (Math.abs(o2)<=EPS && onSegment(a,b,d)) hits.push(d);
    if (Math.abs(o3)<=EPS && onSegment(c,d,a)) hits.push(a);
    if (Math.abs(o4)<=EPS && onSegment(c,d,b)) hits.push(b);
    if (!hits.length) return 'getrennt';
    var unique=[]; hits.forEach(function(p){ if(!unique.some(function(q){return dist2(p,q)<=EPS*EPS;})) unique.push(p); });
    if (Math.abs(o1)<=EPS && Math.abs(o2)<=EPS && Math.abs(o3)<=EPS && Math.abs(o4)<=EPS) return unique.length>1 ? 'kollinear_ueberlappung' : 'kollinear_kontakt';
    return unique.length>1 ? 'mehrfachkontakt' : 't_kontakt';
  }
  function area(r) { var s=0; for(var i=0;i<r.length;i++){var a=r[i],b=r[(i+1)%r.length];s+=a[0]*b[1]-b[0]*a[1];} return s/2; }
  function validate(ring) {
    var issues=[], n=Array.isArray(ring)?ring.length:0, i,j;
    if (!Array.isArray(ring) || n<3) return {valid:false,status:'geometrisch_ungueltig',issues:['weniger_als_drei_punkte'],pointCount:n,area:0,relations:{}};
    for(i=0;i<n;i++) if(!Array.isArray(ring[i])||ring[i].length<2||!Number.isFinite(Number(ring[i][0]))||!Number.isFinite(Number(ring[i][1]))) issues.push({type:'ungueltige_koordinate',vertex:i});
    if(issues.length) return {valid:false,status:'geometrisch_ungueltig',issues:issues,pointCount:n,area:null,relations:{}};
    var seen=new Map();
    for(i=0;i<n;i++){
      var key=Number(ring[i][0]).toPrecision(12)+','+Number(ring[i][1]).toPrecision(12);
      if(seen.has(key)) issues.push({type:'doppelter_punkt',first:seen.get(key),second:i}); else seen.set(key,i);
      if(dist2(ring[i],ring[(i+1)%n])<=EPS*EPS) issues.push({type:'nullkante',edge:i});
    }
    var counts={kreuzung:0,t_kontakt:0,kollinear_kontakt:0,kollinear_ueberlappung:0,mehrfachkontakt:0};
    for(i=0;i<n;i++) for(j=i+1;j<n;j++){
      if(j===i+1 || (i===0&&j===n-1)) continue;
      var rel=relation(ring[i],ring[(i+1)%n],ring[j],ring[(j+1)%n]);
      if(rel!=='getrennt'){counts[rel]=(counts[rel]||0)+1;issues.push({type:rel,edgeA:i,edgeB:j});}
    }
    var a=area(ring);
    if(Math.abs(a)<=EPS) issues.push({type:'flaeche_null_oder_zu_klein'});
    return {valid:issues.length===0,status:issues.length?'geometrisch_ungueltig':'geometrisch_gueltig',issues:issues,pointCount:n,area:a,orientation:a>0?'gegen_uhrzeigersinn':(a<0?'im_uhrzeigersinn':'undefiniert'),relations:counts,epsilon:EPS};
  }
  root.ZUG_NEW_ENGINE = root.ZUG_NEW_ENGINE || {};
  root.ZUG_NEW_ENGINE.polygonValidator = { validate:validate, segmentRelation:relation, signedArea:area, epsilon:EPS };
})(typeof window !== 'undefined' ? window : globalThis);
