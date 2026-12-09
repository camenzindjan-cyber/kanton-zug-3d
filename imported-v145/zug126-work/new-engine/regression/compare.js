/* Compare scan fingerprints against the previous immutable source baseline. */
(function(root){'use strict';
 function compare(current,previous){var added=[],changed=[],missing=[],ids=Object.keys(current);if(!previous)return {status:'baseline_initialisiert',added:ids.length,changed:0,missing:0,regressions:[],baselineCreated:true};ids.forEach(function(id){if(!(id in previous))added.push(Number(id));else if(previous[id]!==current[id])changed.push(Number(id));});Object.keys(previous).forEach(function(id){if(!(id in current))missing.push(Number(id));});return {status:changed.length||missing.length?'quellabweichung':'keine_quellabweichung',added:added.length,changed:changed.length,missing:missing.length,regressions:changed.concat(missing),baselineCreated:false};}
 root.ZUG_NEW_ENGINE=root.ZUG_NEW_ENGINE||{};root.ZUG_NEW_ENGINE.regression={compare:compare};
})(typeof window!=='undefined'?window:globalThis);
