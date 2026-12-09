/* Stable source fingerprints include footprint, source attributes and provenance flags. */
(function(root){'use strict';
 function hash(record){
  var flags=record.sourceFlags||{}, attrs=record.sourceAttributes||[];
  var s=JSON.stringify({id:record.id,sourceVersion:record.sourceVersion,footprint:record.footprint,sourceAttributes:attrs,sourceFlags:flags}),h=2166136261;
  for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}
  return ('00000000'+(h>>>0).toString(16)).slice(-8);
 }
 root.ZUG_NEW_ENGINE=root.ZUG_NEW_ENGINE||{};root.ZUG_NEW_ENGINE.fingerprint={hash:hash};
})(typeof window!=='undefined'?window:globalThis);
