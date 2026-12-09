/* V145 browser/release pipeline configuration tests. */
const fs=require('fs'),path=require('path');
let failed=0,passed=0;
function check(name,ok){console.log((ok?'PASS ':'FAIL ')+name);if(ok)passed++;else failed++;}
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const workflow=read('.github/workflows/browser-release-gate.yml');
const runner=read('tests/browser/run_browser_matrix.py');
const auditRunner=read('new-engine/automation/audit-runner.js');
const gate=read('scripts/release-gate.sh');
const pkg=JSON.parse(read('package.json'));
check('Playwright pinned dependency declared',read('requirements-test.txt').includes('playwright==1.57.0'));
check('browser runner uses local HTTP server',runner.includes('ThreadingHTTPServer')&&runner.includes('http://127.0.0.1'));
check('browser matrix covers Chromium Firefox WebKit',workflow.includes('chromium firefox webkit')&&runner.includes('chromium,firefox,webkit'));
check('smartphone and tablet touch profiles configured',runner.includes('has_touch')&&runner.includes('touchscreen.tap')&&runner.includes('tablet-touch')&&runner.includes('1180'));
check('WebGL and frame-rate telemetry configured',runner.includes('webgl2')&&runner.includes('requestAnimationFrame')&&runner.includes('fps'));
check('screenshots and runtime error logs configured',runner.includes('page.screenshot')&&runner.includes('pageErrors')&&runner.includes('consoleErrors'));
check('release gate invokes browser matrix',gate.includes('run_browser_matrix.py')&&pkg.scripts['release:gate']);
check('CI release job blocks failed browser matrix',workflow.includes('RELEASE BLOCKED')&&workflow.includes('needs.browser-matrix.result'));
check('CI workflow has no itch.io publish action',!workflow.toLowerCase().includes('itchio')&&!workflow.toLowerCase().includes('butler'));
check('V145 uses separate audit database namespace',read('new-engine/storage/audit-store.js').includes('zug3d-audit-v145'));
check('browser policy diagnosis is recorded',fs.existsSync(path.join(root,'new-engine/reports/V145-BROWSER-URSACHENANALYSE.json')));
check('real 21,573-building NE-003 scan is asserted',runner.includes('adapterCount')&&runner.includes('scanned')&&runner.includes('21573'));
check('facade candidate mesh topology is validated',runner.includes('facade_mesh_sample')&&runner.includes('validateGeometry'));
check('roof measurement and UV coverage is reported',runner.includes('roofDataCoverageSample')&&auditRunner.includes('roofMeasurementBuildings')&&auditRunner.includes('roofUVBuildings'));
if(failed){console.error(`${failed} failed, ${passed} passed`);process.exit(1);}console.log(`V145 tests passed: ${passed}.`);
