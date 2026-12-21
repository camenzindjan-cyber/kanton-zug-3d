"""Patch verified V9.8.1 into isolated V9.9 five-candidate profile. No measurement edits."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1])
manifest=Path(sys.argv[2]) if len(sys.argv)>2 else Path(__file__).resolve().parents[1]/'docs/v9.8-diagnosis-files.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
baseline=json.loads(manifest.read_text())
baseline['index.html']='f57a290f35a6dc81265a661a9987e5fd7a3d1143e64d46ac3ca41b4f9529270a'
assert inventory()==baseline,'V9.8.1 baseline mismatch'
p=root/'v9-building-overlay.mjs';s=p.read_text()
start=s.index('  // Separate opt-in hypotheses.');end=s.index('  const active=new Set();',start)
s=s[:start]+'''  // V9.9 isolated profile: only exact-support candidates are instantiated.
  // Surface-altering hypotheses are intentionally unavailable, including through the API.
  const exactIds=['1135','1179','1519','1830','3135'];
  if(candidates.size!==exactIds.length||exactIds.some(id=>!candidates.has(id)))throw Error('Unexpected exact-support profile');
'''+s[end:]
s=s.replace('five existing and four review-only variants independently switchable.','only the five exact-support variants independently switchable.')
s=s.replace('hypothesisIds:hypothesisError?[]:hypothesisIds,hypothesisError','hypothesisIds:[],hypothesisError:null')
needle='    reset(){for(const [id,m] of meshes)m.geometry=originals.get(id);active.clear();}'
assert s.count(needle)==1
s=s.replace(needle,'''    setExactProfile(enabled){if(typeof enabled!=='boolean')throw Error('Invalid profile state');for(const id of exactIds){meshes.get(id).geometry=enabled?candidates.get(id):originals.get(id);}active.clear();if(enabled)for(const id of exactIds)active.add(id);},
'''+needle)
p.write_text(s)
p=root/'index.html';s=p.read_text()
assert s.count('V9.8.1')==3;s=s.replace('V9.8.1','V9.9')
s=s.replace('V9.9-DIAG','V9.9-PROFIL')
s=s.replace('Reparaturdiagnose V9.9','Reparaturprofil V9.9')
start=s.index("function syncRepair()");end=s.index('document.body.append(panel);',start)
s=s[:start]+'''function syncRepair(){const ids=overlay.getActiveIds();panel.dataset.active=ids.join(',');panel.dataset.profile=ids.length===5?'all':ids.length?'partial':'original';activeText.textContent=ids.length?'Aktive Testvarianten: '+ids.join(', '):'Alle Gebäude im Originalzustand';boxes.forEach(b=>b.checked=ids.includes(b.dataset.fid));activate.disabled=ids.length===5;reset.disabled=ids.length===0;}
panel.append(activeText);
const activate=document.createElement('button');activate.id='repair-profile-enable';activate.textContent='5 geprüfte Reparaturen aktivieren';activate.onclick=()=>{overlay.setExactProfile(true);syncRepair();invalidate();};panel.append(activate);
const reset=document.createElement('button');reset.id='repair-profile-reset';reset.textContent='Originale wiederherstellen';reset.onclick=()=>{overlay.setExactProfile(false);syncRepair();invalidate();};panel.append(reset);
const field=document.createElement('fieldset');field.style.cssText='margin:6px 0;padding:5px 8px;border:1px solid #bbb';const legend=document.createElement('legend');legend.textContent='Einzelprüfung – flächenerhaltende Varianten';field.append(legend);
for(const id of overlay.ids){const label=document.createElement('label'),b=document.createElement('input');label.style.cssText='display:flex;align-items:center;min-height:44px;gap:8px';b.type='checkbox';b.dataset.fid=id;label.append(b,'FID '+id);field.append(label);boxes.push(b);b.onchange=()=>{overlay.setEnabled(id,b.checked);syncRepair();invalidate();};}panel.append(field);
const blocked=document.createElement('p');blocked.textContent='FID 129, 1871, 2741, 3124, 1727 und 3313 sind in diesem Profil gesperrt.';panel.append(blocked);syncRepair();'''+s[end:]
p.write_text(s)
after=inventory();assert set(after)==set(baseline)
assert {n for n in baseline if baseline[n]!=after[n]}=={'index.html','v9-building-overlay.mjs'}
print('V9.9 verified: 116 files unchanged, 2 display/control files changed')
