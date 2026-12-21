"""Integrate the tested V9 overlay into the existing V8 streaming build."""
import re,sys
from pathlib import Path
p=Path(sys.argv[1]);s=p.read_text()
pattern=r"meshBuffer\(await unpack\('[A-Za-z0-9+/=]+'\)[^;]*\);"
matches=list(re.finditer(pattern,s))
assert len(matches)==1,'Unexpected building call count'
s=s[:matches[0].start()]+"""const overlay=await loadBuildingOverlay(T);scene.add(overlay.group);"""+s[matches[0].end():]
s=s.replace("import {TerrainStore,", "import {loadBuildingOverlay} from './v9-building-overlay.mjs';\nimport {TerrainStore,",1)
assert s.count("const overlay=await loadBuildingOverlay(T)")==1
assert s.count("function invalidate()")==1
s=s.replace("await updateGround();", """await updateGround();const panel=document.createElement('details');panel.style.cssText='position:absolute;top:100px;left:12px;background:white;padding:8px;z-index:2';panel.innerHTML='<summary>Reparaturdiagnose V9</summary>';const boxes=[];for(const id of overlay.ids){const label=document.createElement('label'),b=document.createElement('input');b.type='checkbox';b.dataset.fid=id;label.append(b,' FID '+id);panel.append(label,document.createElement('br'));boxes.push(b);b.onchange=()=>{overlay.setEnabled(id,b.checked);invalidate();};}const reset=document.createElement('button');reset.textContent='Originale wiederherstellen';reset.onclick=()=>{overlay.reset();boxes.forEach(b=>b.checked=false);invalidate();};panel.append(reset);document.body.append(panel);""",1)
p.write_text(s)
