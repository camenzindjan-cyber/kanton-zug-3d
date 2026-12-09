/* Stable compact fingerprints for source-ring regression tracking. */
(function(root){'use strict';
 function hash(record){var s=String(record.id)+'|'+record.footprint.map(function(p){return Number(p[0]).toString()+','+Number(p[1]).toString();}).join(';'),h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return ('00000000'+(h>>>0).toString(16)).slice(-8);}
 root.ZUG_NEW_ENGINE=root.ZUG_NEW_ENGINE||{};root.ZUG_NEW_ENGINE.fingerprint={hash:hash};
})(typeof window!=='undefined'?window:globalThis);
