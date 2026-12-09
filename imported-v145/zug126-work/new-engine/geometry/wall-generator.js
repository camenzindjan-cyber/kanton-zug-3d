/* Fassaden-Kandidat ohne Einbau in die Hauptszene. Nur bei validem Ring. */
(function (root) {
  'use strict';
  function build(record, groundAt, THREE) {
    if (!THREE || !THREE.BufferGeometry || !THREE.Float32BufferAttribute) throw new Error('Three.js BufferGeometry fehlt.');
    var check=root.ZUG_NEW_ENGINE.polygonValidator.validate(record.footprint);
    if(!check.valid) return {ok:false,status:'geometrisch_ungueltig',validation:check,geometry:null};
    var eaveDm=Number(record.sourceAttributes[0]);
    if(!Number.isFinite(eaveDm)||eaveDm<=0) return {ok:false,status:'daten_unvollstaendig',reason:'Traufhoehe fehlt oder ist ungueltig.',validation:check,geometry:null};
    if(typeof groundAt!=='function') return {ok:false,status:'daten_unvollstaendig',reason:'Terrain-Hoehenfunktion fehlt.',validation:check,geometry:null};
    var ring=record.footprint, n=ring.length, cx=0,cz=0,positions=[],indices=[];
    ring.forEach(function(p){cx+=p[0]/n;cz+=p[1]/n;});
    var bottom=[],top=[];
    for(var i=0;i<n;i++){
      var h=Number(groundAt(ring[i][0],ring[i][1]));
      if(!Number.isFinite(h)) return {ok:false,status:'daten_unvollstaendig',reason:'Terrain-Hoehe nicht verfuegbar bei Vertex '+i,validation:check,geometry:null};
      bottom.push([ring[i][0]-cx,h,ring[i][1]-cz]);
      top.push([ring[i][0]-cx,h+eaveDm/10,ring[i][1]-cz]);
    }
    // Jede Wandflaeche wird separat als zwei Dreiecke erzeugt. Keine Dach- oder Bodenflaeche.
    for(i=0;i<n;i++){
      var k=(i+1)%n, a=bottom[i],b=bottom[k],c=top[k],d=top[i];
      positions.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2], a[0],a[1],a[2], c[0],c[1],c[2], d[0],d[1],d[2]);
    }
    var g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.computeVertexNormals();
    g.computeBoundingBox();
    return {ok:true,status:'kandidat_nicht_freigegeben',geometry:g,validation:check,metadata:{buildingId:record.id,wallSegments:n,triangles:n*2,roofIncluded:false,groundCapIncluded:false,insertedIntoMainScene:false,sourceMutated:false,origin:[cx,cz],eaveHeightMeters:eaveDm/10}};
  }
  root.ZUG_NEW_ENGINE = root.ZUG_NEW_ENGINE || {};
  root.ZUG_NEW_ENGINE.wallGenerator = { buildCandidate:build };
})(typeof window !== 'undefined' ? window : globalThis);
