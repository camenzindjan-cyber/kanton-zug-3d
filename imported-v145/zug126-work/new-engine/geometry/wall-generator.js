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
  function validateGeometry(geometry, epsilon) {
    epsilon = Number.isFinite(epsilon) && epsilon > 0 ? epsilon : 1e-7;
    if (!geometry) return {valid:false,reason:'geometry_missing'};
    var attr = typeof geometry.getAttribute === 'function' ? geometry.getAttribute('position') : geometry.attributes && geometry.attributes.position;
    if (!attr || !attr.array || attr.itemSize !== 3) return {valid:false,reason:'position_attribute_missing_or_invalid'};
    var values = attr.array, index = geometry.index && (geometry.index.array || geometry.index), vertexCount = Math.floor(values.length / 3);
    var triangleCount = index ? Math.floor(index.length / 3) : Math.floor(vertexCount / 3);
    var invalidCoordinates = 0, degenerateTriangles = 0, duplicateFaces = 0, nonFiniteNormals = 0;
    var vertices = new Map(), faces = new Set(), edges = new Map();
    function vertex(i) {
      var x=Number(values[i*3]), y=Number(values[i*3+1]), z=Number(values[i*3+2]);
      if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z)) { invalidCoordinates++; return null; }
      var key=[Math.round(x/epsilon),Math.round(y/epsilon),Math.round(z/epsilon)].join(',');
      vertices.set(key,true);
      return {x:x,y:y,z:z,key:key};
    }
    function edge(a,b) { var key=a.key<b.key?a.key+'|'+b.key:b.key+'|'+a.key; edges.set(key,(edges.get(key)||0)+1); }
    for(var t=0;t<triangleCount;t++) {
      var ia=index?Number(index[t*3]):t*3, ib=index?Number(index[t*3+1]):t*3+1, ic=index?Number(index[t*3+2]):t*3+2;
      var a=vertex(ia), b=vertex(ib), d=vertex(ic);
      if(!a||!b||!d) continue;
      if(a.key===b.key||b.key===d.key||d.key===a.key) { degenerateTriangles++; continue; }
      var ux=b.x-a.x, uy=b.y-a.y, uz=b.z-a.z, vx=d.x-a.x, vy=d.y-a.y, vz=d.z-a.z;
      var cx=uy*vz-uz*vy, cy=uz*vx-ux*vz, cz=ux*vy-uy*vx;
      if((cx*cx+cy*cy+cz*cz) <= epsilon*epsilon) degenerateTriangles++;
      var face=[a.key,b.key,d.key].sort().join('|');
      if(faces.has(face)) duplicateFaces++; else faces.add(face);
      edge(a,b); edge(b,d); edge(d,a);
    }
    var boundaryEdges=0, nonManifoldEdges=0;
    edges.forEach(function(n){if(n===1)boundaryEdges++;else if(n>2)nonManifoldEdges++;});
    var normalAttr=typeof geometry.getAttribute==='function'?geometry.getAttribute('normal'):geometry.attributes&&geometry.attributes.normal;
    if(normalAttr&&normalAttr.array) for(var n=0;n<normalAttr.array.length;n++) if(!Number.isFinite(Number(normalAttr.array[n]))) nonFiniteNormals++;
    return {
      valid:invalidCoordinates===0&&degenerateTriangles===0&&duplicateFaces===0&&nonManifoldEdges===0&&nonFiniteNormals===0,
      vertexCount:vertexCount,uniqueVertexCount:vertices.size,triangleCount:triangleCount,
      invalidCoordinates:invalidCoordinates,degenerateTriangles:degenerateTriangles,duplicateFaces:duplicateFaces,
      boundaryEdges:boundaryEdges,nonManifoldEdges:nonManifoldEdges,nonFiniteNormals:nonFiniteNormals,
      closedManifold:boundaryEdges===0&&nonManifoldEdges===0,epsilon:epsilon,
      boundaryNote:'Offene obere und untere Wandkanten sind bei diesem isolierten Fassadenkandidaten konstruktionsbedingt; Dach und Bodenabschluss fehlen absichtlich.'
    };
  }
  root.ZUG_NEW_ENGINE = root.ZUG_NEW_ENGINE || {};
  root.ZUG_NEW_ENGINE.wallGenerator = { buildCandidate:build, validateGeometry:validateGeometry };
})(typeof window !== 'undefined' ? window : globalThis);
