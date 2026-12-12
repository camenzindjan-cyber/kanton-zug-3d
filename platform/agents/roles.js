'use strict';
const ROLES=Object.freeze({
 coordinator:{capabilities:['task.dispatch','task.observe'],maxInputBytes:16384},
 engine:{capabilities:['code.read','code.propose'],maxInputBytes:32768},
 geometry:{capabilities:['geometry.read','geometry.analyze','report.write'],maxInputBytes:32768},
 facade:{capabilities:['geometry.read','geometry.analyze','code.propose','report.write'],maxInputBytes:32768},
 roof:{capabilities:['geometry.read','geometry.analyze','code.propose','report.write'],maxInputBytes:32768},
 performance:{capabilities:['metrics.read','code.propose','report.write'],maxInputBytes:16384},
 browser:{capabilities:['browser.test','report.write'],maxInputBytes:16384},
 database:{capabilities:['database.read','database.migrate.propose','report.write'],maxInputBytes:16384},
 qa:{capabilities:['test.run','report.write','change.review'],maxInputBytes:32768}
});
function getRole(name){const role=ROLES[name];if(!role)throw new Error('Unknown agent role: '+name);return role;}
function assertCapabilities(name,requested){const allowed=new Set(getRole(name).capabilities);const denied=(requested||[]).filter(x=>!allowed.has(x));if(denied.length)throw new Error('Capability denied for '+name+': '+denied.join(', '));return true;}
module.exports={ROLES,getRole,assertCapabilities};
