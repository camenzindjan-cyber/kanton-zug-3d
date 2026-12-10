/* NE-003: non-destructive repair candidates. Source records are never mutated. */
(function(root){'use strict';
  function clone(r){return r.map(function(p){return [Number(p[0]),Number(p[1])];});}
  function same(a,b){return a&&b&&a[0]===b[0]&&a[1]===b[1];}
  function propose(record,validator){
    var original=clone(record.footprint),candidate=clone(original),removed=[],i;
    // Only exact consecutive duplicate vertices (including duplicated closing vertex)
    // are mechanically unambiguous. Never remove non-adjacent repeats or alter T contacts.
    for(i=candidate.length-1;i>0;i--){if(same(candidate[i],candidate[i-1])){removed.push({index:i,coordinate:candidate[i].slice(),reason:'exakte_aufeinanderfolgende_doppelkoordinate'});candidate.splice(i,1);}}
    if(candidate.length>1&&same(candidate[0],candidate[candidate.length-1])){removed.push({index:candidate.length-1,coordinate:candidate[candidate.length-1].slice(),reason:'doppelter_schlusspunkt'});candidate.pop();}
    if(!removed.length)return {buildingId:record.id,status:'keine_sichere_korrektur',sourceMutated:false,applied:false,originalPointCount:original.length};
    var after=validator.validate(candidate),before=validator.validate(original);
    return {buildingId:record.id,status:after.valid?'sicherer_kandidat_nicht_uebernommen':'kandidat_bleibt_ungueltig',sourceMutated:false,applied:false,originalPointCount:original.length,candidatePointCount:candidate.length,removedVertices:removed,before:{status:before.status,issueCount:before.issues.length},after:{status:after.status,issueCount:after.issues.length,issues:after.issues},candidateRing:candidate};
  }
  root.ZUG_NEW_ENGINE=root.ZUG_NEW_ENGINE||{};root.ZUG_NEW_ENGINE.safeCandidates={propose:propose};
})(typeof window!=='undefined'?window:globalThis);
