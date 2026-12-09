const fs=require('fs'),vm=require('vm');
const ctx={String,Array,Object,JSON};ctx.globalThis=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../automation/../report-exporter.js'),'utf8'),ctx);
const e=ctx.ZUG_NEW_ENGINE.reportExporter;let fail=0;
function check(n,v){console.log((v?'PASS ':'FAIL ')+n);if(!v)fail++;}
const r={engine:'NE-003',projectVersion:146,summary:{total:1,valid:0,invalid:1,notAssessed:0,issues:1,sourceMutated:false},issues:[{buildingId:7,status:'ungueltig',pointCount:4,issueCount:1,issues:[{type:'<script>alert(1)</script>'}],visualStatus:'visuell_nicht_geprueft',sourceMutated:false}]};
const c=e.toCSV(r),h=e.toHTML(r);
check('CSV header and semicolon delimiter',c.startsWith('"buildingId";"status"'));
check('CSV quotes and escapes values',c.includes('""')&&c.includes('script'));
check('HTML report contains audit summary',h.includes('NE-003')&&h.includes('Gebäude'));
check('HTML escapes untrusted issue content',!h.includes('<script>')&&h.includes('&lt;script&gt;'));
check('empty reports export valid empty table',e.toHTML({}).includes('<tbody></tbody>')&&e.toCSV({}).split('\r\n').length===1);
if(fail)process.exit(1);console.log('Report exporter tests passed: 5.');
