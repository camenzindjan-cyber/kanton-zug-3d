"""Produce V9.8.1 on a hash-verified V9.8 diagnostic package (index-only)."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1])
manifest=Path(sys.argv[2]) if len(sys.argv)>2 else Path(__file__).resolve().parents[1]/'docs/v9.8-diagnosis-files.json'
def inventory(): return {p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in root.rglob('*') if p.is_file()}
old=json.loads(manifest.read_text())
assert inventory()==old,'Unexpected baseline; no changes made'
p=root/'index.html'
s=p.read_text()
def replace(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a))
    s=s.replace(a,b)
replace('ZUG3D V9.8-DIAG Mobile','ZUG3D V9.8.1-DIAG Mobile')
replace('V9.8-DIAG · 3459','V9.8.1-DIAG · 3459')
replace('Reparaturdiagnose V9.8</summary>','Reparaturdiagnose V9.8.1</summary>')
replace('import {TerrainStore, TerrainLoadError, loadTerrainBlock}', 'import {TerrainStore, TerrainLoadError, loadTerrainBlock, axis}')
replace("status.dataset.staleBuilds='0';", "let lastGeometryKey='';status.dataset.meshBuilds='0';status.dataset.meshReuses='0';status.dataset.staleBuilds='0';")
replace('  retryButton.hidden=true;status.dataset.streamState=\'loading\';', '''  // Identical native sample axes generate byte-identical positions and indices.
  // Include LOD band in the key; retain exact edge axes (2499 is not divisible by 10).
  const geometryKey=[t.band,axis(t.x,t.d).join(','),axis(t.y,t.d).join(',')].join('|');
  if(geometryKey===lastGeometryKey&&lastKey){
    lastKey=t.key;status.dataset.meshKey=t.key;
    status.dataset.meshReuses=String(Number(status.dataset.meshReuses)+1);
    blockedKey='';status.dataset.streamState='ready';status.textContent='Diagnoseansicht – kein Release';retryButton.hidden=true;return;
  }
  status.dataset.meshBuilds=String(Number(status.dataset.meshBuilds)+1);
  retryButton.hidden=true;status.dataset.streamState='loading';''')
replace('    lastKey=t.key;status.dataset.meshKey=t.key;status.dataset.lod=', '    lastGeometryKey=geometryKey;lastKey=t.key;status.dataset.meshKey=t.key;status.dataset.lod=')
p.write_text(s)
new=inventory()
assert set(old)==set(new) and [n for n in old if old[n]!=new[n]]==['index.html']
print('V9.8.1 verified: only index.html changed; all 117 other files unchanged')
